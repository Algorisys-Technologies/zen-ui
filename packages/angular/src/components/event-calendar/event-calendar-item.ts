import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { formatEventTime, keyboardEditSpan } from "@algorisys/zen-ui-core/event-calendar";
import { startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { Icon } from "../icon/icon";
import {
  CalendarContext,
  type CalendarEvent,
  type CalendarEventVariant,
  customColorStyle,
  DOT_CLASS,
  isRtl,
  STATE_CLASS,
} from "./event-calendar-model";

const NO_CALLOUT = { "user-select": "none", "-webkit-touch-callout": "none" };

/**
 * One event, in any view: its box, the task checkbox beside the event button
 * (never inside it: a control inside a button is not reachable and not
 * announced), the content, and the resize handle. React's
 * `CalendarEventItem`; internal, on the `<div>` React renders, so the views
 * place it with `class` / `boxStyle` exactly as React's `className` / `style`.
 */
@Component({
  selector: "div[zenCalendarEventItem]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NgTemplateOutlet],
  host: {
    "[attr.data-cal-event]": "event().id",
    "[class]": "classes()",
    "[style]": "styles()",
  },
  template: `
    @if (isTask()) {
      <button
        type="button"
        role="checkbox"
        [attr.aria-checked]="!!event().done"
        [attr.aria-label]="ctx.loc.t(event().done ? 'eventCalendar.markNotDone' : 'eventCalendar.markDone', { title: event().title })"
        [disabled]="!ctx.taskToggleable()"
        (click)="ctx.toggleTask(event())"
        [class]="checkboxClasses()"
      >
        @if (event().done) {
          <svg zenIcon name="check" [size]="10" class="zen-text-zen-background" aria-hidden="true"></svg>
        }
      </button>
    }

    @if (variant() === "chip" && !isTask()) {
      <span aria-hidden="true" [class]="dotClasses()" [style.background-color]="event().color ?? null"></span>
    }

    <!-- A link when the event has an href, so middle-click, Ctrl+click and
         "open in new tab" work. Not draggable natively (the gesture owns the
         drag), and the click that ends a drag is swallowed by the gesture. -->
    @if (event().href) {
      <a
        [attr.href]="event().href"
        draggable="false"
        data-cal-event-main=""
        [attr.aria-describedby]="editable() ? ctx.hintId : null"
        (click)="ctx.openEvent(event())"
        (pointerdown)="begin($event, 'move')"
        (keydown)="onKeyDown($event)"
        [style]="editable() ? noCallout : null"
        [class]="mainClasses()"
      ><ng-container [ngTemplateOutlet]="body" /></a>
    } @else {
      <button
        type="button"
        data-cal-event-main=""
        [attr.aria-describedby]="editable() ? ctx.hintId : null"
        (click)="ctx.openEvent(event())"
        (pointerdown)="begin($event, 'move')"
        (keydown)="onKeyDown($event)"
        [style]="editable() ? noCallout : null"
        [class]="mainClasses()"
      ><ng-container [ngTemplateOutlet]="body" /></button>
    }

    @if (resizable() && editable()) {
      <div aria-hidden="true" data-cal-resize="" (pointerdown)="begin($event, 'resize')" [style]="noCallout" [class]="resizeClasses()">
        <!-- Centred with auto margins, not a 50% offset and a translate: the
             translate is physical and pushed the grip off-centre under RTL. -->
        <span [class]="gripClasses()"></span>
      </div>
    }

    <ng-template #body>
      @if (ctx.renderEvent(); as tpl) {
        <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="renderContext()" />
      } @else if (variant() === "chip") {
        <!-- The start only: a month cell is too narrow for a range. The range is in the accessible name. -->
        <span class="zen-min-w-0 zen-shrink-[3] zen-truncate zen-tabular-nums zen-text-zen-muted-fg">{{ chipTime() }}</span>
        <ng-container [ngTemplateOutlet]="titleTpl" />
        <ng-container [ngTemplateOutlet]="marks" />
      } @else if (variant() === "bar" || variant() === "row" || compact()) {
        <ng-container [ngTemplateOutlet]="titleTpl" />
        @if (variant() === "block") {
          <span class="zen-min-w-0 zen-shrink-[4] zen-truncate zen-tabular-nums zen-opacity-80">{{ timeLabel() }}</span>
        }
        @if (variant() === "row" && event().location) {
          <span class="zen-flex zen-min-w-0 zen-items-center zen-gap-1 zen-text-zen-muted-fg">
            <svg zenIcon name="map-pin" [size]="11" class="zen-shrink-0" aria-hidden="true"></svg>
            <span class="zen-truncate">{{ event().location }}</span>
          </span>
        }
        <ng-container [ngTemplateOutlet]="marks" />
      } @else {
        <span class="zen-flex zen-min-w-0 zen-flex-col zen-items-start">
          <span class="zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1">
            <ng-container [ngTemplateOutlet]="titleTpl" />
            <ng-container [ngTemplateOutlet]="marks" />
          </span>
          <span class="zen-truncate zen-tabular-nums zen-opacity-80">{{ timeLabel() }}</span>
          @if (event().location) {
            <span class="zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1 zen-opacity-80">
              <svg zenIcon name="map-pin" [size]="11" class="zen-shrink-0" aria-hidden="true"></svg>
              <span class="zen-truncate">{{ event().location }}</span>
            </span>
          }
        </span>
      }
      @if (srExtra()) {
        <span class="zen-sr-only">{{ srExtra() }}</span>
      }
    </ng-template>

    <ng-template #titleTpl><span [class]="titleClasses()">{{ event().title }}</span></ng-template>

    <ng-template #marks>
      @if (event().recurring) {
        <svg zenIcon name="repeat" [size]="11" class="zen-shrink-0 zen-opacity-80" aria-hidden="true"></svg>
        <span class="zen-sr-only">{{ ctx.loc.t("eventCalendar.repeats") }}</span>
      }
      @if (event().reminders?.length) {
        <svg zenIcon name="bell" [size]="11" class="zen-shrink-0 zen-opacity-80" aria-hidden="true"></svg>
        <span class="zen-sr-only">{{ ctx.loc.t("eventCalendar.reminders", { count: event().reminders!.length }) }}</span>
      }
    </ng-template>
  `,
})
export class CalendarEventItem {
  protected readonly ctx = inject(CalendarContext);

  readonly event = input.required<CalendarEvent>();
  readonly variant = input.required<CalendarEventVariant>();
  /** Where it can be dragged: "time" in a time grid, "day" in a month or the all-day strip, none in lists. */
  readonly surface = input<"time" | "day">();
  /** The month, where Up and Down move by a week. */
  readonly weekRows = input(false, { transform: booleanAttribute });
  /** Not tall enough for a second line. */
  readonly compact = input(false, { transform: booleanAttribute });
  readonly continuesBefore = input(false, { transform: booleanAttribute });
  readonly continuesAfter = input(false, { transform: booleanAttribute });
  /** Offer a resize handle (at the bottom in a time grid, at the inline end of an all-day bar). */
  readonly resizable = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** Placement from the view (React's `style` on the item). */
  readonly boxStyle = input<Record<string, string>>({});

  protected readonly noCallout = NO_CALLOUT;
  protected readonly isTask = computed(() => this.event().kind === "task");
  protected readonly editable = computed(() => this.surface() !== undefined && this.ctx.editable(this.event()));
  protected readonly timeLabel = computed(() => this.ctx.timeLabel(this.event()));
  protected readonly chipTime = computed(() => formatEventTime(this.event().start, this.ctx.loc.locale()));
  private readonly moving = computed(() => this.ctx.preview()?.eventId === this.event().id);

  protected readonly renderContext = computed(() => ({
    $implicit: this.event(),
    view: this.ctx.currentView(),
    variant: this.variant(),
    timeLabel: this.timeLabel(),
    compact: this.compact(),
  }));

  protected readonly classes = computed(() => {
    const variant = this.variant();
    const event = this.event();
    const boxed = variant === "block" || variant === "bar";
    return cn(
      "zen-group zen-relative zen-flex zen-min-w-0 zen-items-stretch zen-text-xs",
      boxed && "zen-overflow-hidden zen-rounded-zen-sm zen-border",
      boxed && !event.color && STATE_CLASS[event.state ?? "default"],
      variant === "block" && "zen-shadow-zen-sm",
      variant === "chip" && "zen-rounded-zen-sm hover:zen-bg-zen-muted",
      variant === "row" && "zen-rounded-zen-sm",
      this.continuesBefore() && "zen-rounded-s-none zen-border-s-0",
      this.continuesAfter() && "zen-rounded-e-none zen-border-e-0",
      this.moving() && "zen-opacity-40",
      this.ctx.eventClass()?.(event),
      this.userClass(),
    );
  });

  protected readonly styles = computed(() => ({ ...customColorStyle(this.event().color, this.variant()), ...this.boxStyle() }));

  protected readonly checkboxClasses = computed(() =>
    cn(
      "zen-ms-1 zen-flex zen-h-3.5 zen-w-3.5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-current",
      this.variant() === "block" && !this.compact() ? "zen-mt-1 zen-self-start" : "zen-self-center",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-cursor-default",
      this.event().done && "zen-bg-current",
    ),
  );

  protected readonly dotClasses = computed(() =>
    cn(
      "zen-ms-1 zen-h-2 zen-w-2 zen-shrink-0 zen-self-center zen-rounded-zen-full",
      !this.event().color && DOT_CLASS[this.event().state ?? "default"],
    ),
  );

  protected readonly mainClasses = computed(() =>
    cn(
      "zen-flex zen-min-w-0 zen-flex-1 zen-gap-1 zen-overflow-hidden zen-text-start",
      this.variant() === "block" && !this.compact() ? "zen-items-start zen-px-1.5 zen-py-0.5" : "zen-items-center zen-px-1.5",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
      this.editable() ? "zen-cursor-grab active:zen-cursor-grabbing" : "zen-cursor-pointer",
    ),
  );

  protected readonly titleClasses = computed(() =>
    cn(
      "zen-truncate zen-font-medium",
      // In a narrow month cell the title keeps a few letters and the time gives way.
      this.variant() === "chip" && "zen-min-w-[3ch]",
      this.isTask() && this.event().done && "zen-line-through zen-opacity-70",
    ),
  );

  protected readonly resizeClasses = computed(() =>
    cn(
      "zen-absolute zen-opacity-0 group-hover:zen-opacity-100",
      this.surface() === "time"
        ? "zen-inset-x-0 zen-bottom-0 zen-h-1.5 zen-cursor-ns-resize"
        : "zen-inset-y-0 zen-end-0 zen-w-1.5 zen-cursor-ew-resize",
    ),
  );

  protected readonly gripClasses = computed(() =>
    cn(
      "zen-absolute zen-rounded-zen-full zen-bg-current zen-opacity-60",
      this.surface() === "time"
        ? "zen-inset-x-0 zen-bottom-0.5 zen-mx-auto zen-h-0.5 zen-w-4"
        : "zen-inset-y-0 zen-end-0.5 zen-my-auto zen-h-3 zen-w-0.5",
    ),
  );

  /* What a reader cannot get from the box's position: its time (where the
     visible content does not say it), that it is cut at the view's edge, and
     that a task is done. Listed the locale's way, after a separator the
     translation owns. */
  protected readonly srExtra = computed(() => {
    const { loc } = this.ctx;
    const parts: string[] = [];
    if (this.variant() !== "block" || this.ctx.renderEvent()) parts.push(this.timeLabel());
    if (this.continuesBefore() || this.continuesAfter()) parts.push(loc.t("eventCalendar.continues"));
    if (this.isTask() && this.event().done) parts.push(loc.t("eventCalendar.done"));
    if (parts.length === 0) return "";
    return loc.t("eventCalendar.details", {
      details: new Intl.ListFormat(loc.locale(), { type: "unit", style: "short" }).format(parts),
    });
  });

  protected begin(e: PointerEvent, kind: "move" | "resize"): void {
    const surface = this.surface();
    if (!this.editable() || !surface) return;
    e.stopPropagation();
    const event = this.event();
    const root = this.ctx.root();
    startCalendarGesture({
      event: e,
      target: e.currentTarget as Element,
      root,
      kind,
      surface,
      span: event,
      snap: this.ctx.snap(),
      newEventMinutes: 0,
      scroller: root.querySelector<HTMLElement>("[data-cal-scroller]"),
      onPreview: (span) => this.ctx.setPreview(span ? { kind, surface, eventId: event.id, span } : null),
      onCommit: (span) => this.ctx.propose(event, span, kind, false),
    });
  }

  protected onKeyDown(e: KeyboardEvent): void {
    const surface = this.surface();
    if (!e.altKey || !this.editable() || !surface) return;
    const event = this.event();
    const span = keyboardEditSpan(event, e.key, {
      shift: e.shiftKey,
      rtl: isRtl(e.currentTarget as Element),
      surface,
      snap: this.ctx.snap(),
      weekRows: this.weekRows(),
    });
    if (!span) return;
    e.preventDefault();
    e.stopPropagation();
    this.ctx.propose(event, span, e.shiftKey ? "resize" : "move", true);
  }
}

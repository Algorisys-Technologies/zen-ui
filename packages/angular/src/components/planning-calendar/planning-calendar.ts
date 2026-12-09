import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  type TemplateRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { calendarLanePx, type Density } from "@algorisys/zen-ui-core/density";
import type { IconName } from "@algorisys/zen-ui-core/icons";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import {
  formatTimeRange,
  layoutLanes,
  nowPct,
  placeAppointment,
  planningAxis,
  planningColumns,
  planningKeyboardMove,
  planningRange,
  planningRangeLabel,
  shiftPlanningAnchor,
  type PlanningPlacement,
  type PlanningView,
} from "@algorisys/zen-ui-core/planning";
import type { Weekday } from "@algorisys/zen-ui-core/event-calendar";
import { startPlanningGesture, type PlanningProposedMove } from "@algorisys/zen-ui-core/planning-gesture";
import { calendarFollow, type PendingFollow } from "@algorisys/zen-ui-core/calendar-follow";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { injectClock } from "../../lib/clock";
import { isListened } from "../../lib/listened";
import { projectedContent } from "../../lib/projected";

export type { PlanningView };

export type PlanningAppointmentState = "default" | "info" | "success" | "warning" | "error";

export interface PlanningAppointment {
  id: string;
  start: Date;
  end: Date;
  title: string;
  /** Second line, when the block is wide enough to show it. */
  subtitle?: string;
  state?: PlanningAppointmentState;
  icon?: IconName;
  /**
   * A save is in flight (an optimistic move, say). The block is dimmed,
   * announced as busy, and cannot be moved again until it clears.
   */
  busy?: boolean;
}

/** A move the calendar proposes. Nothing has changed until you apply it. */
export interface PlanningAppointmentChange {
  appointment: PlanningAppointment;
  /** The row it is in now. */
  row: PlanningRow;
  /** The row it would move to: `row` unless `allowRowChange` let it cross. */
  toRow: PlanningRow;
  start: Date;
  end: Date;
  /** How it was proposed. A keyboard move fires once per key press. */
  source: "pointer" | "keyboard";
}

export interface PlanningAppointmentRenderContext {
  row: PlanningRow;
  /** Too narrow for text (under ~3% of the axis): render a mark, not a label. */
  compact: boolean;
  /** "09:00 – 10:30", the same text the block's accessible name carries. */
  timeLabel: string;
}

/** The context a `renderAppointment` template gets: the appointment as `$implicit`, then React's render context. */
export interface PlanningAppointmentRenderTemplateContext extends PlanningAppointmentRenderContext {
  $implicit: PlanningAppointment;
}

export interface PlanningRow {
  id: string;
  /** The resource: a person, a room, a machine. */
  title: string;
  subtitle?: string;
  appointments: PlanningAppointment[];
}

const BLOCK_CLASS: Record<PlanningAppointmentState, string> = {
  default: "zen-bg-zen-muted zen-text-zen-foreground zen-border-zen-border",
  info: "zen-bg-zen-info-soft zen-text-zen-info zen-border-zen-info",
  success: "zen-bg-zen-success-soft zen-text-zen-success zen-border-zen-success",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning zen-border-zen-warning",
  error: "zen-bg-zen-error-soft zen-text-zen-error zen-border-zen-error",
};

const VIEW_LABEL: Record<PlanningView, MessageKey> = {
  day: "planningCalendar.views.day",
  week: "planningCalendar.views.week",
  month: "planningCalendar.views.month",
};

const ALL_VIEWS: PlanningView[] = ["day", "week", "month"];

/**
 * Below this width, a block renders no text at all: a 90-minute meeting is
 * 0.9% of a week, and a label at that size is an empty bordered pill. Under the
 * threshold the block is an occupancy mark, its name and time still in the
 * accessible name and the tooltip.
 */
const TEXT_MIN_WIDTH_PCT = 3;

interface Block {
  appointment: PlanningAppointment;
  placement: PlanningPlacement;
  lane: number;
  canEdit: boolean;
  compact: boolean;
  timeLabel: string;
  classes: string;
  style: Record<string, string>;
}

/**
 * PlanningCalendar — the Angular port of React's `<PlanningCalendar>`: who is
 * busy, and when.
 *
 *   <zen-planning-calendar [rows]="people" defaultView="week" />
 *
 * A resource-by-time grid: one row per person, room or machine, one axis of
 * time, appointments as blocks on it. A month is one long axis of 31 columns,
 * not a 6×7 page: the comparison is ACROSS rows. All the arithmetic is core's
 * planning module, shared with every binding.
 *
 * It PROPOSES moves and never applies them. Bind `(appointmentChange)` and an
 * appointment can be dragged along its row (touch: long press), or moved with
 * Alt+Left / Alt+Right; `allowRowChange` lets it cross rows (Alt+Up /
 * Alt+Down). Unbound, nothing moves — React's "was the callback passed?".
 *
 * React's two-argument `onAppointmentClick(appointment, row)` is
 * `(appointmentClick)` emitting `{ appointment, row }`. `renderAppointment` is
 * a `TemplateRef` given the appointment as `$implicit` and React's render
 * context; `appointmentClass` is React's `appointmentClassName`;
 * `toolbarActions` is a content slot (`<div toolbarActions>…</div>`).
 */
@Component({
  selector: "zen-planning-calendar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Icon, NgTemplateOutlet],
  host: {
    "[class]": "classes()",
    // Static inputs Angular would also write to the root as attributes.
    "[attr.defaultView]": "null",
    "[attr.density]": "null",
    "[attr.emptyMessage]": "null",
    "[attr.hideToolbar]": "null",
    "[attr.allowRowChange]": "null",
  },
  template: `
    <!-- The toolbar is gated on there being rows, not only on hideToolbar:
         with no resources and nothing of the caller's in it, Previous / Today /
         Next cannot change anything the user can see. With toolbarActions it
         stays: those are the caller's controls, and they usually decide the
         rows. Same as React. -->
    @if (!hideToolbar()) {
      <div [class]="toolbarClasses()">
        <button zenButton variant="outline" size="sm" [attr.aria-label]="loc.t('planningCalendar.previous')" (click)="page(-1)">
          <!-- Logical, not physical: under RTL the axis runs the other way. -->
          <svg zenIcon name="chevron-left" [size]="14" class="rtl:zen-rotate-180"></svg>
        </button>
        <button zenButton variant="outline" size="sm" (click)="navigate(nowDate())">{{ loc.t("planningCalendar.today") }}</button>
        <button zenButton variant="outline" size="sm" [attr.aria-label]="loc.t('planningCalendar.next')" (click)="page(1)">
          <svg zenIcon name="chevron-right" [size]="14" class="rtl:zen-rotate-180"></svg>
        </button>

        <span class="zen-mx-1 zen-text-sm zen-font-medium zen-text-zen-foreground">{{ rangeLabel() }}</span>

        <div class="zen-ms-auto zen-flex zen-gap-1" role="group" [attr.aria-label]="loc.t('planningCalendar.view')">
          @for (v of viewList(); track v) {
            <button
              zenButton
              [variant]="currentView() === v ? 'solid' : 'outline'"
              size="sm"
              [attr.aria-pressed]="currentView() === v"
              (click)="setView(v)"
            >{{ loc.t(viewLabel[v]) }}</button>
          }
        </div>
        <div #actions class="zen-flex zen-flex-wrap zen-items-center zen-gap-2 empty:zen-hidden">
          <ng-content select="[toolbarActions]" />
        </div>
      </div>
    }

    @if (laidOut().length === 0) {
      <p class="zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{
        emptyMessage() ?? loc.t("planningCalendar.noResources")
      }}</p>
    } @else {
      <!-- One horizontal scroller holding the header and every row, so the time
           axis and the blocks under it cannot scroll out of alignment. -->
      <div #scroller class="zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border">
        <div class="zen-min-w-[45rem]">
          <div class="zen-flex zen-border-b zen-border-zen-border zen-bg-zen-muted">
            <div class="zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2 zen-text-xs zen-font-semibold zen-text-zen-muted-fg">{{
              loc.t("planningCalendar.resource")
            }}</div>
            <div class="zen-flex zen-flex-1">
              @for (column of columns(); track column.start.getTime()) {
                <div [class]="headerColumnClasses(column)">
                  <div class="zen-text-xs zen-font-medium zen-text-zen-foreground">{{ column.label }}</div>
                  @if (column.sublabel) {
                    <div class="zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">{{ column.sublabel }}</div>
                  }
                </div>
              }
            </div>
          </div>

          @for (entry of laidOut(); track entry.row.id) {
            <div class="zen-flex zen-border-b zen-border-zen-border last:zen-border-b-0">
              <div class="zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2">
                <div class="zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground">{{ entry.row.title }}</div>
                @if (entry.row.subtitle) {
                  <div class="zen-truncate zen-text-xs zen-text-zen-muted-fg">{{ entry.row.subtitle }}</div>
                }
              </div>

              <!-- The lane is the drop target: the gesture hit-tests
                   data-plan-lane under the pointer. -->
              <div [attr.data-plan-lane]="entry.row.id" class="zen-relative zen-flex-1" [style.min-height.px]="entry.laneCount * lanePx() + 8">
                <!-- The column rules, drawn as a background layer rather than as
                     parents of the blocks: a block spanning four hours cannot
                     live inside one column's box. -->
                <div aria-hidden="true" class="zen-absolute zen-inset-0 zen-flex">
                  @for (column of columns(); track column.start.getTime()) {
                    <div [class]="laneColumnClasses(column)"></div>
                  }
                </div>

                @if (marker() !== null) {
                  <div aria-hidden="true" class="zen-absolute zen-top-0 zen-bottom-0 zen-w-px zen-bg-zen-error" [style.inset-inline-start.%]="marker()"></div>
                }

                @for (block of entry.blocks; track block.appointment.id) {
                  <!-- A button whether or not a handler is bound: these are the
                       only things in the grid worth reaching by keyboard. -->
                  <button
                    type="button"
                    [attr.data-plan-appointment]="block.appointment.id"
                    (click)="onClick(block.appointment, entry.row)"
                    (pointerdown)="beginDrag($event, block.appointment, entry.row)"
                    (keydown)="onBlockKeyDown($event, block.appointment, entry.row)"
                    [attr.aria-describedby]="block.canEdit ? hintId : null"
                    [attr.aria-keyshortcuts]="block.canEdit ? keyShortcuts() : null"
                    [attr.aria-busy]="block.appointment.busy || null"
                    [class]="block.classes"
                    [style]="block.style"
                    [title]="block.appointment.title + ' · ' + block.timeLabel"
                  >
                    <!-- The time is in the accessible name, not only the title attribute. -->
                    <span class="zen-sr-only">{{ block.timeLabel }}</span>
                    @if (block.appointment.busy) {
                      <span class="zen-sr-only">{{ loc.t("planningCalendar.busy") }}</span>
                    }
                    @if (renderAppointment(); as tpl) {
                      <ng-container
                        [ngTemplateOutlet]="tpl"
                        [ngTemplateOutletContext]="{ $implicit: block.appointment, row: entry.row, compact: block.compact, timeLabel: block.timeLabel }"
                      />
                    } @else if (!block.compact) {
                      @if (block.appointment.icon) {
                        <svg zenIcon [name]="block.appointment.icon" [size]="12" class="zen-shrink-0"></svg>
                      }
                      <span class="zen-truncate zen-font-medium">{{ block.appointment.title }}</span>
                      @if (block.appointment.subtitle) {
                        <span class="zen-truncate zen-opacity-70">{{ block.appointment.subtitle }}</span>
                      }
                    }
                  </button>
                }

                <!-- Where the move would land. pointer-events: none, or it
                     becomes the element under the pointer and the gesture's
                     hit-test finds no lane. -->
                @if (ghostFor(entry.row.id); as ghost) {
                  <div
                    aria-hidden="true"
                    data-plan-ghost=""
                    class="zen-pointer-events-none zen-absolute zen-z-10 zen-flex zen-items-center zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-text-xs zen-font-medium zen-text-zen-foreground"
                    [style.inset-inline-start.%]="ghost.placement.startPct"
                    [style.width.%]="ghost.placement.widthPct"
                    style="top: 4px"
                    [style.height.px]="lanePx() - 6"
                  >
                    <span class="zen-truncate">{{ ghost.label }}</span>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </div>
    }

    <span [id]="hintId" class="zen-sr-only">{{ loc.t(allowRowChange() ? "planningCalendar.editHintRows" : "planningCalendar.editHint") }}</span>
    <div class="zen-sr-only" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
})
export class PlanningCalendar implements OnInit {
  protected readonly loc = injectLocale();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild<ElementRef<HTMLElement>>("scroller");
  private readonly actions = viewChild<ElementRef<HTMLElement>>("actions");

  readonly rows = input<PlanningRow[]>([]);
  /** Uncontrolled starting view. Default "week". */
  readonly defaultView = input<PlanningView>();
  /** Two-way: `[(view)]`. */
  readonly view = model<PlanningView | undefined>(undefined);
  /** Which views the switcher offers. Default all three. */
  readonly views = input<PlanningView[]>();
  /** Any date inside the range to open on. Default today. */
  readonly defaultDate = input<Date>();
  /** Two-way: `[(date)]`, the anchor date. */
  readonly date = model<Date | undefined>(undefined);
  /** Reference "now" for the marker and today highlight. Injectable for tests. */
  readonly now = input<Date>();
  /** Hide the toolbar when your page already has one. */
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  /** Message when there are no resources. */
  readonly emptyMessage = input<string>();
  /** Per-appointment gate. A blocked one is not draggable at all, rather than refused on drop. Default: all. */
  readonly canEditAppointment = input<(appointment: PlanningAppointment, row: PlanningRow) => boolean>();
  /** Let a move land in another row (re-assign, re-status). Default false. */
  readonly allowRowChange = input(false, { transform: booleanAttribute });
  /** Minutes a move snaps to in the day view. Default 15. Week and month move by whole days. */
  readonly snapMinutes = input<number>();
  /** Replace a block's content. The calendar keeps the box, its placement, colour and controls. */
  readonly renderAppointment = input<TemplateRef<PlanningAppointmentRenderTemplateContext>>();
  /** Extra classes on a block (React's `appointmentClassName`). */
  readonly appointmentClass = input<(appointment: PlanningAppointment, row: PlanningRow) => string | undefined>();
  /** First column of a week view (0 = Sunday). Default 1, Monday. */
  readonly weekStartsOn = input<Weekday>(1);
  /** First hour the day view draws. Default 0. */
  readonly dayStartHour = input<number>();
  /** Hour the day view stops at (exclusive). Default 24. */
  readonly dayEndHour = input<number>();
  /** Hours per column in the day view. Default 1. */
  readonly hourStep = input<number>();
  /** [from, to) hours drawn unshaded in the day view. Default [9, 18]. */
  readonly workingHours = input<[number, number]>();
  /** Days shaded as non-working (0 = Sunday). Default [0, 6]. */
  readonly nonWorkingDays = input<number[]>();
  /** Height of one lane in px. Default 30. */
  readonly laneHeight = input<number>();
  /** "compact", "comfortable" (default) or "touch" (48px targets). Opt-in; `laneHeight` wins. */
  readonly density = input<Density>();
  readonly userClass = input<string>("", { alias: "class" });

  readonly appointmentClick = output<{ appointment: PlanningAppointment; row: PlanningRow }>();
  /** Propose a move. Bound, appointments can be dragged and moved with Alt+arrow keys; you apply it. */
  readonly appointmentChange = output<PlanningAppointmentChange>();

  protected readonly hintId = uniqueId("zen-plan-hint");
  protected readonly viewLabel = VIEW_LABEL;
  protected readonly viewList = computed(() => this.views() ?? ALL_VIEWS);
  protected readonly currentView = linkedSignal<PlanningView>(() => this.view() ?? this.defaultView() ?? "week");
  private readonly startDate = new Date();
  private readonly anchor = linkedSignal<Date>(() => this.date() ?? this.defaultDate() ?? this.startDate);
  private readonly clock = injectClock(60_000, () => this.now() === undefined);
  protected readonly nowDate = computed(() => this.now() ?? new Date(this.clock()));
  private readonly snap = computed(() => Math.max(1, this.snapMinutes() ?? 15));
  // Never so short that a block (lane − 6px) has no height.
  protected readonly lanePx = computed(() => Math.max(14, calendarLanePx(this.density(), this.laneHeight())));
  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));

  private readonly hasActions = projectedContent(() => this.actions()?.nativeElement);
  private readonly changeBound = signal(false);
  private readonly clickBound = signal(false);

  protected readonly columns = computed(() =>
    planningColumns(this.currentView(), this.anchor(), {
      now: this.nowDate(),
      weekStartsOn: this.weekStartsOn(),
      dayStartHour: this.dayStartHour(),
      dayEndHour: this.dayEndHour(),
      hourStep: this.hourStep(),
      workingHours: this.workingHours(),
      nonWorkingDays: this.nonWorkingDays(),
    }),
  );
  /* What the lanes DRAW, which is not the view's range once the day view is
     trimmed to working hours. */
  private readonly axis = computed(() =>
    planningAxis(this.columns(), planningRange(this.currentView(), this.anchor(), this.weekStartsOn())),
  );
  protected readonly marker = computed(() => nowPct(this.axis(), this.nowDate()));
  protected readonly rangeLabel = computed(() => planningRangeLabel(this.currentView(), this.anchor(), this.weekStartsOn()));
  protected readonly keyShortcuts = computed(() =>
    this.allowRowChange() ? "Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown" : "Alt+ArrowLeft Alt+ArrowRight",
  );

  /** The ghost of a move in progress: where it would land, drawn while dragging. */
  private readonly preview = signal<{ id: string; move: PlanningProposedMove } | null>(null);
  protected readonly announcement = signal("");
  /** A keyboard move proposed and not yet seen applied (core's calendarFollow decides). */
  private pending: PendingFollow | null = null;

  /* Placement and lanes once per row rather than inside the block loop,
     which would re-run the lane assignment for every appointment. */
  protected readonly laidOut = computed(() => {
    const axis = this.axis();
    const lanePx = this.lanePx();
    const previewId = this.preview()?.id;
    return (this.rows() ?? []).map((row) => {
      const visible = row.appointments
        .map((appointment) => ({ appointment, placement: placeAppointment(appointment, axis) }))
        .filter((entry): entry is { appointment: PlanningAppointment; placement: PlanningPlacement } => entry.placement !== null);
      const { lanes, laneCount } = layoutLanes(visible.map((v) => v.appointment));
      const blocks: Block[] = visible.map(({ appointment, placement }, i) => {
        const canEdit = this.editable(appointment, row);
        return {
          appointment,
          placement,
          lane: lanes[i],
          canEdit,
          compact: placement.widthPct < TEXT_MIN_WIDTH_PCT,
          timeLabel: formatTimeRange(appointment.start, appointment.end),
          classes: cn(
            "zen-absolute zen-flex zen-items-center zen-gap-1 zen-overflow-hidden zen-rounded-zen-sm zen-border zen-px-1.5 zen-text-start zen-text-xs",
            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
            BLOCK_CLASS[appointment.state ?? "default"],
            /* Square off the cut edge so a block continuing past the view
               does not look like it ends there. */
            placement.clippedStart && "zen-rounded-s-none zen-border-s-0",
            placement.clippedEnd && "zen-rounded-e-none zen-border-e-0",
            this.clickBound() && "hover:zen-brightness-95",
            canEdit && "zen-cursor-grab",
            appointment.busy && "zen-cursor-wait zen-opacity-60",
            previewId === appointment.id && "zen-opacity-40",
            this.appointmentClass()?.(appointment, row),
          ),
          style: {
            "inset-inline-start": `${placement.startPct}%`,
            width: `${placement.widthPct}%`,
            top: `${lanes[i] * lanePx + 4}px`,
            height: `${lanePx - 6}px`,
            /* A long press starts a touch drag, so it must not select text or
               open the iOS callout. */
            ...(canEdit ? { "user-select": "none", "-webkit-touch-callout": "none" } : {}),
          },
        };
      });
      return { row, blocks, laneCount: Math.max(laneCount, 1) };
    });
  });

  protected readonly toolbarClasses = computed(() =>
    cn("zen-flex zen-flex-wrap zen-items-center zen-gap-2", this.laidOut().length === 0 && !this.hasActions() && "zen-hidden"),
  );

  constructor() {
    effect(() => {
      const rows = this.rows() ?? [];
      untracked(() => {
        const p = this.pending;
        if (!p) return;
        const decision = calendarFollow(p, rows.flatMap((r) => r.appointments), this.axis());
        if (!decision.done) return;
        this.pending = null;
        if (decision.date) {
          this.setDate(decision.date);
          this.refocus(p.id);
        }
      });
    });
  }

  ngOnInit(): void {
    this.changeBound.set(isListened(this.appointmentChange));
    this.clickBound.set(isListened(this.appointmentClick));
  }

  protected headerColumnClasses(column: { nonWorking: boolean; today: boolean }): string {
    return cn(
      "zen-flex-1 zen-border-e zen-border-zen-border zen-px-1 zen-py-2 zen-text-center last:zen-border-e-0",
      column.nonWorking && "zen-bg-zen-muted",
      column.today && "zen-bg-zen-primary-soft",
    );
  }

  protected laneColumnClasses(column: { nonWorking: boolean; today: boolean }): string {
    return cn(
      "zen-flex-1 zen-border-e zen-border-zen-border last:zen-border-e-0",
      column.nonWorking && "zen-bg-zen-muted",
      column.today && "zen-bg-zen-primary-soft",
    );
  }

  private editable(appointment: PlanningAppointment, row: PlanningRow): boolean {
    return this.changeBound() && !appointment.busy && (this.canEditAppointment()?.(appointment, row) ?? true);
  }

  protected setView(next: PlanningView): void {
    this.pending = null;
    this.currentView.set(next);
    this.view.set(next);
  }

  private setDate(next: Date): void {
    this.anchor.set(next);
    this.date.set(next);
  }

  /* The user navigating is a decision too: an old keyboard move must not pull
     the view away later. */
  protected navigate(next: Date): void {
    this.pending = null;
    this.setDate(next);
  }

  protected page(step: -1 | 1): void {
    this.navigate(shiftPlanningAnchor(this.currentView(), this.anchor(), step, this.weekStartsOn()));
  }

  protected onClick(appointment: PlanningAppointment, row: PlanningRow): void {
    this.appointmentClick.emit({ appointment, row });
  }

  /* After the caller applies a change the block may re-render in another row
     (a new element); put focus back on it. Retries a few frames, since a
     caller may hand back new `rows` a little later than the same tick. */
  private refocus(id: string): void {
    let tries = 0;
    const attempt = () => {
      const root = this.host;
      const target = root.querySelector<HTMLElement>(`[data-plan-appointment="${CSS.escape(id)}"]`);
      const active = root.ownerDocument.activeElement;
      if (target && active === target) return;
      if (active && active !== root.ownerDocument.body && !root.contains(active)) return;
      if (target) {
        target.focus();
        return;
      }
      if (++tries < 6) requestAnimationFrame(attempt);
    };
    requestAnimationFrame(attempt);
  }

  private propose(appointment: PlanningAppointment, row: PlanningRow, move: PlanningProposedMove, source: "pointer" | "keyboard"): void {
    const toRow = (this.rows() ?? []).find((r) => r.id === move.rowId) ?? row;
    /* A keyboard move past the edge of the view takes the view with it — but
       only once the caller has APPLIED it (core's calendarFollow, when the next
       rows arrive). Recorded BEFORE the output: a caller that applies
       synchronously hands back new rows inside it. Same as React. */
    this.pending = source === "keyboard" ? { id: appointment.id, from: appointment.start.getTime() } : null;
    this.appointmentChange.emit({ appointment, row, toRow, start: move.start, end: move.end, source });
    const time = formatTimeRange(move.start, move.end);
    this.announcement.set(
      toRow.id === row.id
        ? this.loc.t("planningCalendar.proposed", { title: appointment.title, time })
        : this.loc.t("planningCalendar.proposedRow", { title: appointment.title, row: toRow.title, time }),
    );
    if (source === "keyboard") this.refocus(appointment.id);
  }

  protected beginDrag(e: PointerEvent, appointment: PlanningAppointment, row: PlanningRow): void {
    if (!this.editable(appointment, row)) return;
    startPlanningGesture({
      event: e,
      target: e.currentTarget as Element,
      root: this.host,
      axis: this.axis(),
      view: this.currentView(),
      snapMinutes: this.snap(),
      appointment,
      rowId: row.id,
      allowRowChange: this.allowRowChange(),
      scroller: this.scroller()?.nativeElement ?? null,
      onPreview: (move) => this.preview.set(move ? { id: appointment.id, move } : null),
      onCommit: (move) => this.propose(appointment, row, move, "pointer"),
    });
  }

  protected onBlockKeyDown(e: KeyboardEvent, appointment: PlanningAppointment, row: PlanningRow): void {
    if (!e.altKey || e.ctrlKey || e.metaKey || !this.editable(appointment, row)) return;
    let move: PlanningProposedMove | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!this.allowRowChange()) return;
      const list = this.rows() ?? [];
      const next = list[list.findIndex((r) => r.id === row.id) + (e.key === "ArrowDown" ? 1 : -1)];
      if (!next) return;
      move = { start: appointment.start, end: appointment.end, rowId: next.id };
    } else {
      const rtl = getComputedStyle(e.currentTarget as Element).direction === "rtl";
      const at = planningKeyboardMove(appointment, e.key, { view: this.currentView(), rtl, snapMinutes: this.snap() });
      if (!at) return;
      move = { ...at, rowId: row.id };
    }
    e.preventDefault();
    e.stopPropagation();
    this.propose(appointment, row, move, "keyboard");
  }

  protected ghostFor(rowId: string): { placement: PlanningPlacement; label: string } | null {
    const preview = this.preview();
    if (!preview || preview.move.rowId !== rowId) return null;
    const placement = placeAppointment(preview.move, this.axis());
    return placement ? { placement, label: formatTimeRange(preview.move.start, preview.move.end) } : null;
  }
}

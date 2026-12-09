import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  type TemplateRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { eventHourPx, eventRowPx, type Density } from "@algorisys/zen-ui-core/density";
import {
  eventCalendarRange,
  eventCalendarTitle,
  formatEventTimeRange,
  shiftEventCalendarAnchor,
  type CalendarProposedSpan,
  type EventCalendarOptions,
  type EventCalendarView,
  type Weekday,
} from "@algorisys/zen-ui-core/event-calendar";
import { refocusCalendarEvent } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { calendarFollow, type PendingFollow } from "@algorisys/zen-ui-core/calendar-follow";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { CALENDAR_MESSAGES } from "@algorisys/zen-ui-core/messages-calendar";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { injectClock } from "../../lib/clock";
import { isListened } from "../../lib/listened";
import { CalendarAgenda } from "./event-calendar-agenda";
import { CalendarMonth } from "./event-calendar-month";
import { CalendarTimeGrid } from "./event-calendar-time-grid";
import {
  CalendarContext,
  type CalendarEvent,
  type CalendarEventChange,
  type CalendarEventRenderTemplateContext,
  type CalendarPreview,
  type CalendarSlot,
} from "./event-calendar-model";

export type {
  CalendarEvent,
  CalendarEventChange,
  CalendarEventRenderContext,
  CalendarEventRenderTemplateContext,
  CalendarEventState,
  CalendarEventVariant,
  CalendarSlot,
} from "./event-calendar-model";
export type { EventCalendarView, Weekday };

const VIEW_LABEL: Record<EventCalendarView, MessageKey> = {
  month: "eventCalendar.views.month",
  week: "eventCalendar.views.week",
  workWeek: "eventCalendar.views.workWeek",
  day: "eventCalendar.views.day",
  agenda: "eventCalendar.views.agenda",
};

const DEFAULT_VIEWS: EventCalendarView[] = ["month", "week", "day", "agenda"];

/**
 * EventCalendar — the Angular port of React's `<EventCalendar>`: one person's
 * or one team's calendar — a month page, week and day time grids, and an
 * agenda.
 *
 *   <zen-event-calendar [events]="events()" (eventClick)="open($event)"
 *     (slotSelect)="create($event)" (eventChange)="save($event)" />
 *
 * It renders and it proposes; it never edits. A click on empty time emits
 * `(slotSelect)` with the slot, a drag (or Alt+arrow) on an event emits
 * `(eventChange)` with where it would go, and nothing moves until you pass
 * back new `events`. Leave `(eventChange)` unbound and the calendar is
 * read-only; leave `(slotSelect)` unbound and empty time is not interactive —
 * React's "was the callback passed?", read when the component starts.
 *
 * React's two-argument `onTaskToggle(event, done)` is `(taskToggle)` emitting
 * `{ event, done }`. `view` / `date` are models (`[(view)]`, `[(date)]`).
 * `renderEvent` is a `TemplateRef` given the event as `$implicit` and React's
 * render context (`let-timeLabel="timeLabel"`); `eventClass` / `dayClass` /
 * `headerClass` are React's `eventClassName` / `dayClassName` /
 * `headerClassName`; `toolbarActions` is a content slot
 * (`<div toolbarActions>…</div>`). The maths and the gesture are core's,
 * shared with every binding.
 */
@Component({
  selector: "zen-event-calendar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Icon, CalendarAgenda, CalendarMonth, CalendarTimeGrid],
  providers: [{ provide: CalendarContext, useExisting: forwardRef(() => EventCalendar) }],
  host: {
    role: "region",
    "[attr.aria-label]": "loc.t('eventCalendar.calendar')",
    "[class]": "classes()",
    // Static inputs Angular would also write to the region as attributes.
    "[attr.defaultView]": "null",
    "[attr.density]": "null",
    "[attr.emptyMessage]": "null",
    "[attr.hideToolbar]": "null",
    "[attr.headerClass]": "null",
  },
  template: `
    @if (!hideToolbar()) {
      <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
        <button zenButton variant="outline" size="sm" [attr.aria-label]="loc.t('eventCalendar.previous')" (click)="page(-1)">
          <svg zenIcon name="chevron-left" [size]="14" class="rtl:zen-rotate-180"></svg>
        </button>
        <button zenButton variant="outline" size="sm" (click)="setDate(nowDate())">{{ loc.t("eventCalendar.today") }}</button>
        <button zenButton variant="outline" size="sm" [attr.aria-label]="loc.t('eventCalendar.next')" (click)="page(1)">
          <svg zenIcon name="chevron-right" [size]="14" class="rtl:zen-rotate-180"></svg>
        </button>
        <!-- Announced, so a screen reader hears where Previous / Next landed. Not a
             heading: the page decides its own heading levels. -->
        <span class="zen-mx-1 zen-text-base zen-font-semibold zen-text-zen-foreground" aria-live="polite">{{ title() }}</span>
        <div class="zen-ms-auto zen-flex zen-flex-wrap zen-items-center zen-gap-2">
          <ng-content select="[toolbarActions]" />
          @if (viewList().length > 1) {
            <div class="zen-flex zen-gap-1" role="group" [attr.aria-label]="loc.t('eventCalendar.view')">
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
          }
        </div>
      </div>
    }

    @if (currentView() === "month") {
      <zen-event-calendar-month />
    } @else if (currentView() === "agenda") {
      <zen-event-calendar-agenda />
    } @else {
      <zen-event-calendar-time-grid />
    }

    <span [id]="hintId" class="zen-sr-only">{{ loc.t("eventCalendar.editHint") }}</span>
    <span [id]="hintId + '-slot'" class="zen-sr-only">{{ loc.t("eventCalendar.slotHint") }}</span>
    <div class="zen-sr-only" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
  `,
})
export class EventCalendar extends CalendarContext implements OnInit {
  readonly loc = injectLocale();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly events = input<CalendarEvent[]>([]);
  /** Uncontrolled starting view. Default "week" (or the first of `views` when week is not offered). */
  readonly defaultView = input<EventCalendarView>();
  /** Two-way: `[(view)]`. */
  readonly view = model<EventCalendarView | undefined>(undefined);
  /** Which views the switcher offers, in order. Default month, week, day, agenda. */
  readonly views = input<EventCalendarView[]>();
  /** Any date inside the range to open on. Default today. */
  readonly defaultDate = input<Date>();
  /** Two-way: `[(date)]`, the anchor date. */
  readonly date = model<Date | undefined>(undefined);
  /** Reference "now" for today and the now line. Injectable for tests and demos. */
  readonly now = input<Date>();
  /** First column of a week. Default 1 (Monday). */
  readonly weekStartsOn = input<Weekday>();
  /** Shaded, and left out of the work-week view. Default [0, 6]. */
  readonly nonWorkingDays = input<number[]>();
  /** [from, to) hours drawn unshaded in the time grid. Default [9, 18]. */
  readonly workingHours = input<[number, number]>();
  /** Days shown by the agenda. Default 14. */
  readonly agendaDays = input<number>();
  /** Hour scrolled to the top of the time grid when it opens. Default 8. */
  readonly scrollToHour = input<number>();
  /** Pixels per hour in the time grid. Wins over `density`. */
  readonly hourHeight = input<number>();
  /** "compact", "comfortable" (default) or "touch" (44px rows, 64px hours). */
  readonly density = input<Density>();
  /** Height of the time grid's scrolling area in px. Default 576. */
  readonly height = input<number>();
  /** Minutes a drag snaps to, and a keyboard step. Default 15. */
  readonly snapMinutes = input<number>();
  /** Length of the slot a single click selects. Default 60. */
  readonly newEventMinutes = input<number>();
  /** Rows of events in a month cell before "+N more". Default 3. */
  readonly maxEventsPerDay = input<number>();
  /** Per-event gate for editing. A blocked event is not draggable at all, rather than refused on drop. */
  readonly canEditEvent = input<(event: CalendarEvent) => boolean>();
  /** Replace an event's content. The calendar keeps the box, the colour and the controls. */
  readonly renderEvent = input<TemplateRef<CalendarEventRenderTemplateContext>>();
  /** Extra classes on an event's box (React's `eventClassName`). */
  readonly eventClass = input<(event: CalendarEvent) => string | undefined>();
  /** Extra classes on a day: a month cell, a time-grid column and its header (React's `dayClassName`). */
  readonly dayClass = input<(date: Date) => string | undefined>();
  /** Extra classes on the row of day headers (React's `headerClassName`). */
  readonly headerClass = input<string>();
  /** Hide the toolbar when your page already has one (drive `view` and `date` yourself). */
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  /** What the agenda says when nothing is on. */
  readonly emptyMessage = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  readonly eventClick = output<CalendarEvent>();
  /** Empty time was clicked or dragged across. Unbound, empty time is not interactive. */
  readonly slotSelect = output<CalendarSlot>();
  /** A move or resize, proposed. Nothing changes until you pass back new `events`. Unbound, the calendar is read-only. */
  readonly eventChange = output<CalendarEventChange>();
  /** A task's checkbox was toggled. Unbound, the checkbox is shown but disabled. */
  readonly taskToggle = output<{ event: CalendarEvent; done: boolean }>();

  readonly hintId = uniqueId("zen-cal-hint");
  protected readonly viewLabel = VIEW_LABEL;
  protected readonly viewList = computed(() => {
    const v = this.views();
    return v?.length ? v : DEFAULT_VIEWS;
  });
  /* Week unless the caller left week out of `views`, in which case the first
     view they did offer: opening on a view the switcher cannot show leaves no
     button pressed and no way back to it. */
  readonly currentView = linkedSignal<EventCalendarView>(
    () => this.view() ?? this.defaultView() ?? (this.viewList().includes("week") ? "week" : this.viewList()[0]),
  );
  private readonly startDate = new Date();
  readonly anchor = linkedSignal<Date>(() => this.date() ?? this.defaultDate() ?? this.startDate);

  /* The real clock, ticking once a minute, so the now line moves on a page
     left open. Not when the caller pins `now`. */
  private readonly clock = injectClock(60_000, () => this.now() === undefined);
  readonly nowDate = computed(() => this.now() ?? new Date(this.clock()));
  readonly options = computed<EventCalendarOptions>(() => ({
    weekStartsOn: this.weekStartsOn(),
    nonWorkingDays: this.nonWorkingDays(),
    agendaDays: this.agendaDays(),
    locale: this.loc.locale(),
  }));
  readonly hourPx = computed(() => Math.max(24, eventHourPx(this.density(), this.hourHeight())));
  readonly rowPx = computed(() => eventRowPx(this.density()));
  readonly snap = computed(() => Math.max(1, this.snapMinutes() ?? 15));
  readonly canGoToDay = computed(() => this.viewList().includes("day"));
  protected readonly title = computed(() => eventCalendarTitle(this.currentView(), this.anchor(), this.options()));
  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));

  readonly preview = signal<CalendarPreview | null>(null);
  protected readonly announcement = signal("");
  /* React's "was the callback passed?", read once the template's listeners exist. */
  private readonly changeBound = signal(false);
  private readonly slotBound = signal(false);
  private readonly taskBound = signal(false);
  readonly selectable = this.slotBound.asReadonly();
  readonly taskToggleable = this.taskBound.asReadonly();

  /* A keyboard move proposed and not yet seen applied (see `propose`). Any
     navigation by the user cancels it, so an old move never pulls the view
     away later; the follow itself uses `moveTo`, which leaves it alone. */
  private pending: PendingFollow | null = null;

  constructor() {
    super();
    // This component's words live outside the base catalogue (see message-registry).
    registerMessages(CALENDAR_MESSAGES);
    effect(() => {
      const events = this.events();
      untracked(() => {
        const p = this.pending;
        if (!p) return;
        const view = this.currentView();
        // The agenda is a list from a date, not a range to leave: it never follows.
        if (view === "agenda") {
          this.pending = null;
          return;
        }
        const decision = calendarFollow(p, events, eventCalendarRange(view, this.anchor(), this.options()));
        if (!decision.done) return;
        this.pending = null;
        if (decision.date) {
          this.moveTo(decision.date);
          refocusCalendarEvent(this.host, p.id);
        }
      });
    });
  }

  ngOnInit(): void {
    this.changeBound.set(isListened(this.eventChange));
    this.slotBound.set(isListened(this.slotSelect));
    this.taskBound.set(isListened(this.taskToggle));
  }

  root(): HTMLElement {
    return this.host;
  }

  setPreview(preview: CalendarPreview | null): void {
    this.preview.set(preview);
  }

  editable(event: CalendarEvent): boolean {
    return this.changeBound() && !event.readOnly && (this.canEditEvent()?.(event) ?? true);
  }

  protected setView(next: EventCalendarView): void {
    this.pending = null;
    this.currentView.set(next);
    this.view.set(next);
  }

  private moveTo(next: Date): void {
    this.anchor.set(next);
    this.date.set(next);
  }

  setDate(next: Date): void {
    this.pending = null;
    this.moveTo(next);
  }

  protected page(step: -1 | 1): void {
    this.setDate(shiftEventCalendarAnchor(this.currentView(), this.anchor(), step, this.options()));
  }

  goToDay(date: Date): void {
    this.setDate(date);
    this.setView("day");
  }

  openEvent(event: CalendarEvent): void {
    this.eventClick.emit(event);
  }

  toggleTask(event: CalendarEvent): void {
    this.taskToggle.emit({ event, done: !event.done });
    refocusCalendarEvent(this.host, event.id, "checkbox");
  }

  selectSlot(slot: CalendarSlot): void {
    this.slotSelect.emit(slot);
    this.announce(this.loc.t("eventCalendar.newEvent", { time: this.timeLabel(slot) }));
  }

  propose(event: CalendarEvent, span: CalendarProposedSpan, kind: "move" | "resize", fromKeyboard: boolean): void {
    /* A keyboard move past the edge of the view should take the view with
       it, or the event vanishes and focus with it. But only once the caller
       has APPLIED it — decided by core's calendarFollow when the next
       `events` arrive. Recorded BEFORE the output: a caller that applies
       synchronously hands back new `events` inside it. Same as React. */
    this.pending = fromKeyboard ? { id: event.id, from: event.start.getTime() } : null;
    this.eventChange.emit({
      event,
      start: span.start,
      end: span.end,
      allDay: span.allDay,
      kind,
      source: fromKeyboard ? "keyboard" : "pointer",
    });
    this.announce(this.loc.t("eventCalendar.proposed", { title: event.title, time: this.timeLabel(span) }));
    if (fromKeyboard) refocusCalendarEvent(this.host, event.id);
  }

  timeLabel(span: { start: Date; end: Date; allDay?: boolean }): string {
    return span.allDay ? this.loc.t("eventCalendar.allDay") : formatEventTimeRange(span.start, span.end, this.loc.locale());
  }

  announce(text: string): void {
    // Cleared first so the same words twice in a row are still announced.
    this.announcement.set("");
    requestAnimationFrame(() => this.announcement.set(text));
  }
}

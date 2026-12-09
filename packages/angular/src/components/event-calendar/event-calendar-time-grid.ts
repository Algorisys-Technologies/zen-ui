import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  eventCalendarDays,
  eventDayRange,
  formatHourLabel,
  isSpanning,
  layoutTimedDay,
  minutesToDate,
  moveSlotCursor,
  sameTimeDaysLater,
  segmentSpanning,
  wallMinutes,
  weekdayLabels,
  type SlotCursor,
} from "@algorisys/zen-ui-core/event-calendar";
import { calendarDayKey, startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { CalendarEventItem } from "./event-calendar-item";
import { CalendarContext, isRtl, sameDay } from "./event-calendar-model";

const GUTTER_PX = 56;
const MIN_COLUMN_PX = 88;
const MINUTES = 1440;

/**
 * Week, work week and day: an all-day strip over a scrolling grid of hours.
 * React's `CalendarTimeGrid`.
 *
 * Positions inside a column are wall-clock minutes (see core), so one hour
 * gutter serves every column, clock-change days included. Every block is placed
 * in percent of the day, so nothing is measured on resize.
 *
 * Events are tracked by id, so an update to `events` keeps their elements: a
 * ticked task keeps focus, and a drag in progress keeps its element.
 */
@Component({
  selector: "zen-event-calendar-time-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalendarEventItem],
  host: { class: "zen-block zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border" },
  template: `
    <div [style.min-width.px]="minWidth()">
      <!-- Header and all-day strip reserve the scrollbar's width the way the
           scroller below does, so the columns line up whether or not the
           platform draws a scrollbar. -->
      <div [class]="headerClasses()" [style.grid-template-columns]="template()">
        <div></div>
        @for (day of days(); track $index) {
          <div [class]="headerCellClasses(day)">
            <span class="zen-text-xs zen-text-zen-muted-fg">{{ weekday(day) }}</span>
            @if (ctx.canGoToDay() && ctx.currentView() !== "day") {
              <button
                type="button"
                [attr.aria-label]="ctx.loc.t('eventCalendar.goToDay', { date: longDay(day) })"
                [attr.aria-current]="isToday(day) ? 'date' : null"
                (click)="ctx.goToDay(day)"
                [class]="numberClasses(day, true)"
              >{{ day.getDate() }}</button>
            } @else {
              <span [class]="numberClasses(day, false)">{{ day.getDate() }}</span>
            }
          </div>
        }
      </div>

      <div
        role="group"
        [attr.aria-label]="ctx.loc.t('eventCalendar.allDayEvents')"
        class="zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-[scrollbar-gutter:stable]"
        [style.grid-template-columns]="template()"
      >
        <div class="zen-flex zen-items-center zen-justify-end zen-pe-2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">{{
          ctx.loc.t("eventCalendar.allDay")
        }}</div>
        <div
          class="zen-relative zen-grid zen-gap-y-0.5 zen-py-0.5"
          [style.grid-column]="'2 / span ' + days().length"
          [style.grid-template-columns]="'repeat(' + days().length + ', minmax(0, 1fr))'"
          [style.grid-template-rows]="'repeat(' + stripRows() + ', ' + ctx.rowPx() + 'px)'"
        >
          @for (day of days(); track $index; let i = $index) {
            <div
              [attr.data-cal-cell]="key(day)"
              (pointerdown)="startSelect($event, 'day')"
              [class]="stripCellClasses(day)"
              [style.grid-column]="'' + (i + 1)"
              style="grid-row: 1 / -1"
            ></div>
          }
          @for (s of stripSegments(); track s.key) {
            <div
              zenCalendarEventItem
              [event]="s.event"
              variant="bar"
              surface="day"
              [resizable]="!!s.event.allDay && !s.segment.continuesAfter"
              [continuesBefore]="s.segment.continuesBefore"
              [continuesAfter]="s.segment.continuesAfter"
              class="zen-mx-0.5"
              [boxStyle]="{ 'grid-column': s.segment.startCol + 1 + ' / ' + (s.segment.endCol + 1), 'grid-row': '' + (s.segment.slot + 1) }"
            ></div>
          }
        </div>
      </div>

      <div #scroller data-cal-scroller="" class="zen-relative zen-overflow-y-auto zen-[scrollbar-gutter:stable]" [style.height.px]="ctx.height() ?? 576">
        <div
          role="group"
          [attr.aria-label]="ctx.loc.t('eventCalendar.timeGrid')"
          class="zen-relative zen-grid"
          [style.grid-template-columns]="template()"
          [style.height.px]="24 * ctx.hourPx()"
        >
          <div aria-hidden="true" class="zen-relative">
            @for (hour of hours; track hour) {
              <span
                class="zen-absolute zen-end-2 -zen-translate-y-1/2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-tabular-nums zen-text-zen-muted-fg"
                [style.top.px]="hour * ctx.hourPx()"
              >{{ hourLabel(hour) }}</span>
            }
          </div>

          <!-- The keyboard cursor sits over the columns as one element that
               moves, rather than one per column, so moving between days does
               not re-mount it and drop focus. -->
          @if (ctx.selectable()) {
            <div class="zen-pointer-events-none zen-absolute zen-inset-y-0 zen-z-20" [style.inset-inline-start.px]="gutter" style="inset-inline-end: 0">
              <button
                #cursorButton
                type="button"
                data-cal-cursor=""
                [attr.aria-label]="cursorLabel()"
                [attr.aria-describedby]="ctx.hintId + '-slot'"
                (keydown)="onCursorKey($event)"
                (click)="selectCursor(false)"
                class="zen-absolute zen-rounded-zen-sm zen-opacity-0 focus-visible:zen-opacity-100 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-bg-zen-primary-soft"
                [style.inset-inline-start.%]="(cursorCol() / days().length) * 100"
                [style.width.%]="100 / days().length"
                [style.top.%]="(cursor().from / minutes) * 100"
                [style.height.%]="((cursor().to - cursor().from) / minutes) * 100"
              ></button>
            </div>
          }

          @for (column of columns(); track $index) {
            <div [attr.data-cal-col]="key(column.day)" (pointerdown)="startSelect($event, 'time')" [class]="columnClasses(column.day)">
              <!-- Outside working hours, then the hour rules over it. -->
              <div aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-top-0 zen-bg-zen-muted" [style.height.%]="(working()[0] / 24) * 100"></div>
              <div aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-bottom-0 zen-bg-zen-muted" [style.height.%]="((24 - working()[1]) / 24) * 100"></div>
              <div
                aria-hidden="true"
                class="zen-pointer-events-none zen-absolute zen-inset-0"
                style="background-image: linear-gradient(to bottom, var(--zen-color-border) 1px, transparent 1px)"
                [style.background-size]="'100% ' + ctx.hourPx() + 'px'"
              ></div>

              @for (b of column.blocks; track b.event.id) {
                <div
                  zenCalendarEventItem
                  [event]="b.event"
                  variant="block"
                  surface="time"
                  [compact]="b.compact"
                  [resizable]="!b.placement.clippedEnd"
                  [class]="b.classes"
                  [boxStyle]="b.style"
                ></div>
              }

              @if (ghostIn(column.day); as ghost) {
                <div
                  aria-hidden="true"
                  data-cal-ghost=""
                  class="zen-pointer-events-none zen-absolute zen-inset-x-0.5 zen-z-10 zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-py-0.5 zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-primary-soft-fg"
                  [style.top.%]="(ghost.top / minutes) * 100"
                  [style.height.%]="((ghost.bottom - ghost.top) / minutes) * 100"
                >{{ ghost.label }}</div>
              }

              @if (isToday(column.day)) {
                <div
                  aria-hidden="true"
                  data-cal-now=""
                  class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-z-10 zen-h-0.5 zen-bg-zen-error"
                  [style.top.%]="nowPct()"
                >
                  <span class="zen-absolute -zen-start-1 -zen-top-[3px] zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-error"></span>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class CalendarTimeGrid {
  protected readonly ctx = inject(CalendarContext);
  protected readonly gutter = GUTTER_PX;
  protected readonly minutes = MINUTES;
  protected readonly hours = Array.from({ length: 23 }, (_, h) => h + 1);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>("scroller");
  private readonly cursorButton = viewChild<ElementRef<HTMLButtonElement>>("cursorButton");

  protected readonly days = computed(() =>
    eventCalendarDays(this.ctx.currentView() as "week" | "workWeek" | "day", this.ctx.anchor(), this.ctx.options()),
  );
  private readonly timed = computed(() => this.ctx.events().filter((e) => !isSpanning(e)));
  private readonly spanning = computed(() => this.ctx.events().filter((e) => isSpanning(e)));
  private readonly strip = computed(() => segmentSpanning(this.spanning(), this.days()));
  protected readonly stripRows = computed(() => Math.max(1, this.strip().slotCount));
  protected readonly stripSegments = computed(() =>
    this.strip().segments.map((segment) => {
      const event = this.spanning()[segment.index];
      return { key: `${event.id}:${segment.startCol}`, segment, event };
    }),
  );
  /* A block is at least 20px tall, whatever the hour height, so a 5-minute
     event still has a line of text and a target. */
  private readonly minMinutes = computed(() => Math.ceil((20 / this.ctx.hourPx()) * 60));
  protected readonly columns = computed(() => {
    const timed = this.timed();
    const hourPx = this.ctx.hourPx();
    const minMinutes = this.minMinutes();
    return this.days().map((day) => ({
      day,
      blocks: layoutTimedDay(timed, day, { minMinutes })
        .sort((a, b) => a.top - b.top || a.column - b.column)
        .map((placement) => ({
          placement,
          event: timed[placement.index],
          compact: ((placement.bottom - placement.top) / 60) * hourPx < 40,
          classes: cn(
            "zen-absolute",
            placement.clippedStart && "zen-rounded-t-none zen-border-t-0",
            placement.clippedEnd && "zen-rounded-b-none zen-border-b-0",
          ),
          style: {
            top: `${(placement.top / MINUTES) * 100}%`,
            height: `${((placement.bottom - placement.top) / MINUTES) * 100}%`,
            "inset-inline-start": `${(placement.column / placement.columns) * 100}%`,
            width: `calc(${(placement.span / placement.columns) * 100}% - 3px)`,
          },
        })),
    }));
  });
  protected readonly template = computed(() => `${GUTTER_PX}px repeat(${this.days().length}, minmax(0, 1fr))`); // i18n-ignore (CSS grid value)
  protected readonly minWidth = computed(() => GUTTER_PX + this.days().length * MIN_COLUMN_PX);
  private readonly weekdayNames = computed(() => weekdayLabels(0, this.ctx.loc.locale(), "short"));
  private readonly longFormat = computed(
    () => new Intl.DateTimeFormat(this.ctx.loc.locale(), { weekday: "long", day: "numeric", month: "long" }),
  );
  protected readonly working = computed(() => this.ctx.workingHours() ?? [9, 18]);
  private readonly nonWorkingDays = computed(() => this.ctx.options().nonWorkingDays ?? [0, 6]);
  private readonly scrollToHour = computed(() => this.ctx.scrollToHour() ?? 8);
  private readonly newEventMinutes = computed(() => this.ctx.newEventMinutes() ?? 60);
  protected readonly headerClasses = computed(() =>
    cn(
      "zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-bg-zen-muted zen-[scrollbar-gutter:stable]",
      this.ctx.headerClass(),
    ),
  );
  protected readonly nowPct = computed(() => (wallMinutes(this.ctx.nowDate()) / MINUTES) * 100);

  /* By the surface the drag happens on, not by allDay: a three-day timed
     event dragged along the all-day strip is a day-surface preview, and
     drawing it as a time ghost filled every column it touched top to bottom. */
  private readonly timePreview = computed(() => {
    const p = this.ctx.preview();
    return p && p.surface === "time" ? p : null;
  });
  private readonly dayRange = computed(() => {
    const p = this.ctx.preview();
    return p && p.surface === "day" ? eventDayRange(p.span) : null;
  });

  /* The keyboard's way into empty time: one tab stop that walks the grid. It
     exists only when selecting a slot does something. */
  protected readonly cursor = signal<SlotCursor>(
    untracked(() => {
      const todayCol = this.days().findIndex((d) => sameDay(d, this.ctx.nowDate()));
      const from = Math.min(MINUTES - this.ctx.snap(), this.scrollToHour() * 60);
      return { col: Math.max(0, todayCol), from, to: Math.min(MINUTES, from + this.newEventMinutes()) };
    }),
  );
  protected readonly cursorCol = computed(() => Math.min(this.cursor().col, this.days().length - 1));
  private readonly cursorSlot = computed(() => {
    const day = this.days()[this.cursorCol()] ?? this.days()[0];
    return { day, start: minutesToDate(day, this.cursor().from), end: minutesToDate(day, this.cursor().to) };
  });
  protected readonly cursorLabel = computed(() => this.labelFor(this.cursorSlot()));

  constructor() {
    /* Scroll to the working morning when the grid opens or the view changes,
       not on every render: a user who scrolled to the evening keeps the
       evening while they page through weeks. */
    afterRenderEffect({
      write: () => {
        this.ctx.currentView();
        const el = this.scroller()?.nativeElement;
        if (el) untracked(() => (el.scrollTop = Math.max(0, this.scrollToHour() * this.ctx.hourPx())));
      },
    });
  }

  protected key(d: Date): string {
    return calendarDayKey(d);
  }

  protected weekday(d: Date): string {
    return this.weekdayNames()[d.getDay()];
  }

  protected longDay(d: Date): string {
    return this.longFormat().format(d);
  }

  protected hourLabel(hour: number): string {
    return formatHourLabel(hour, this.ctx.loc.locale());
  }

  protected isToday(d: Date): boolean {
    return sameDay(d, this.ctx.nowDate());
  }

  protected headerCellClasses(day: Date): string {
    return cn(
      "zen-flex zen-flex-col zen-items-center zen-gap-0.5 zen-border-s zen-border-zen-border zen-py-1.5",
      this.ctx.dayClass()?.(day),
    );
  }

  protected numberClasses(day: Date, button: boolean): string {
    const today = this.isToday(day);
    return cn(
      "zen-flex zen-h-7 zen-min-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-sm zen-font-semibold",
      today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-text-zen-foreground",
      button && "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      button && !today && "hover:zen-bg-zen-background",
    );
  }

  protected stripCellClasses(day: Date): string {
    const range = this.dayRange();
    return cn(
      "zen-border-s zen-border-zen-border",
      this.nonWorkingDays().includes(day.getDay()) && "zen-bg-zen-muted",
      range !== null && day >= range.start && day < range.end && "zen-bg-zen-primary-soft",
      this.ctx.selectable() && "zen-cursor-cell",
    );
  }

  protected columnClasses(day: Date): string {
    return cn(
      "zen-relative zen-border-s zen-border-zen-border",
      this.nonWorkingDays().includes(day.getDay()) && "zen-bg-zen-muted",
      this.ctx.selectable() && "zen-cursor-cell zen-select-none",
      this.ctx.dayClass()?.(day),
    );
  }

  protected ghostIn(day: Date): { top: number; bottom: number; label: string } | null {
    const p = this.timePreview();
    if (!p) return null;
    const placement = layoutTimedDay([p.span], day, { minMinutes: this.minMinutes() })[0];
    return placement ? { top: placement.top, bottom: placement.bottom, label: this.ctx.timeLabel(p.span) } : null;
  }

  protected startSelect(e: PointerEvent, surface: "time" | "day"): void {
    if (!this.ctx.selectable()) return;
    if ((e.target as Element).closest("[data-cal-event]")) return;
    startCalendarGesture({
      event: e,
      target: e.currentTarget as Element,
      root: this.ctx.root(),
      kind: "select",
      surface,
      snap: this.ctx.snap(),
      newEventMinutes: this.newEventMinutes(),
      scroller: this.scroller()?.nativeElement ?? null,
      onPreview: (span) => this.ctx.setPreview(span ? { kind: "select", surface, span } : null),
      onCommit: (span) => this.ctx.selectSlot(span),
      onClick: (span) => span && this.ctx.selectSlot(span),
    });
  }

  private labelFor(slot: { day: Date; start: Date; end: Date }): string {
    return this.ctx.loc.t("eventCalendar.slot", {
      date: new Intl.DateTimeFormat(this.ctx.loc.locale(), { weekday: "long", day: "numeric", month: "long" }).format(slot.day),
      time: this.ctx.timeLabel(slot),
    });
  }

  protected selectCursor(allDay: boolean): void {
    const slot = this.cursorSlot();
    this.ctx.selectSlot(
      allDay ? { start: slot.day, end: sameTimeDaysLater(slot.day, 1), allDay: true } : { start: slot.start, end: slot.end, allDay: false },
    );
  }

  protected onCursorKey(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      e.preventDefault();
      this.selectCursor(e.shiftKey);
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const days = this.days();
    const next = moveSlotCursor({ ...this.cursor(), col: this.cursorCol() }, e.key, {
      shift: e.shiftKey,
      rtl: isRtl(e.currentTarget as Element),
      snap: this.ctx.snap(),
      columns: days.length,
    });
    this.cursor.set(next);
    const day = days[next.col];
    this.ctx.announce(this.labelFor({ day, start: minutesToDate(day, next.from), end: minutesToDate(day, next.to) }));
    requestAnimationFrame(() => this.cursorButton()?.nativeElement.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }
}

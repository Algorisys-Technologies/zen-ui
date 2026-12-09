import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  agendaGroups,
  calendarDayDiff,
  eventCalendarRange,
  eventDayRange,
  isSpanning,
  monthGrid,
  sameTimeDaysLater,
  segmentSpanning,
  weekdayLabels,
  type MonthCell,
} from "@algorisys/zen-ui-core/event-calendar";
import { calendarDayKey, startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { CalendarDayList } from "./event-calendar-agenda";
import { CalendarEventItem } from "./event-calendar-item";
import { CalendarContext, isRtl } from "./event-calendar-model";

/** Height of the row holding the day number, above the event rows. */
const DATE_ROW_PX = 28;

/**
 * The month page: six weeks of seven days, events as rows inside the cells.
 * React's `CalendarMonth`.
 *
 * Every cell has the same number of event rows (`maxEventsPerDay`), so every
 * week is the same height and the page does not reflow as you page through
 * months. Multi-day events are bars that line up across the cells; a day with
 * more than fits shows "+N more", which opens that day's list.
 *
 * Keyboard: the day numbers are one tab stop with arrow keys between them
 * (Home / End for the week, Page Up / Page Down for the month). Enter opens the
 * day; events are their own tab stops.
 */
@Component({
  selector: "zen-event-calendar-month",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalendarEventItem, CalendarDayList, Popover, PopoverTrigger, PopoverContent],
  host: { class: "zen-block zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border" },
  template: `
    <div class="zen-min-w-[560px]">
      <div [class]="headerClasses()">
        @for (label of weekdays(); track $index) {
          <div class="zen-px-2 zen-py-1.5 zen-text-center zen-text-xs zen-font-medium zen-text-zen-muted-fg">{{ label }}</div>
        }
      </div>

      @for (row of rows(); track $index; let rowIndex = $index, lastRow = $last) {
        <!-- The divider is the row's own bottom border, which the last row
             does not have; it gets that pixel back so all six weeks have the
             same room inside. -->
        <div class="zen-relative zen-border-b zen-border-zen-border last:zen-border-b-0" [style.height.px]="rowHeight() + (lastRow ? 0 : 1)">
          <div class="zen-absolute zen-inset-0 zen-grid zen-grid-cols-7">
            @for (cell of row.week; track $index) {
              <div
                [attr.data-cal-cell]="key(cell.date)"
                data-cal-month-cell=""
                (pointerdown)="startSelect($event)"
                [class]="cellClasses(cell)"
              >
                @if (dayAction()) {
                  <button
                    type="button"
                    data-cal-daynum=""
                    [tabIndex]="isFocused(cell.date) ? 0 : -1"
                    [attr.aria-label]="dayLabel(cell.date)"
                    [attr.aria-current]="cell.today ? 'date' : null"
                    (click)="focused.set(cell.date); activate(cell.date)"
                    (keydown)="onDayKey($event, cell.date)"
                    [class]="dayNumberClasses(cell, true)"
                  >{{ cell.date.getDate() }}</button>
                } @else {
                  <span [class]="dayNumberClasses(cell, false)">{{ cell.date.getDate() }}</span>
                }
              </div>
            }
          </div>

          <!-- Events over the cells. The layer lets pointer events through to
               the cells (so empty space still selects a day); the events
               themselves take them back. -->
          <div
            class="zen-pointer-events-none zen-absolute zen-inset-0 zen-grid zen-grid-cols-7 zen-gap-y-0.5 zen-px-px"
            [style.grid-template-rows]="gridRows()"
          >
            @for (s of row.segments; track s.key) {
              <div
                zenCalendarEventItem
                [event]="s.event"
                [variant]="s.bar ? 'bar' : 'chip'"
                surface="day"
                weekRows
                [resizable]="!!s.event.allDay && !s.segment.continuesAfter"
                [continuesBefore]="s.segment.continuesBefore"
                [continuesAfter]="s.segment.continuesAfter"
                class="zen-pointer-events-auto zen-mx-0.5"
                [boxStyle]="{ 'grid-column': s.segment.startCol + 1 + ' / ' + (s.segment.endCol + 1), 'grid-row': '' + (s.segment.slot + 2) }"
              ></div>
            }
            @for (count of row.hidden; track $index; let i = $index) {
              @if (count > 0) {
                <zen-popover>
                  <button
                    type="button"
                    zenPopoverTrigger
                    data-cal-more=""
                    [attr.aria-label]="ctx.loc.t('eventCalendar.moreLabel', { count, date: longDate(row.week[i].date) })"
                    class="zen-pointer-events-auto zen-mx-0.5 zen-truncate zen-rounded-zen-sm zen-px-1.5 zen-text-start zen-text-xs zen-font-medium zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                    [style.grid-column]="'' + (i + 1)"
                    [style.grid-row]="'' + (maxSlots() + 1)"
                  >{{ ctx.loc.t("eventCalendar.more", { count }) }}</button>
                  <ng-template zenPopoverContent panelClass="zen-w-80 zen-p-2" (openAutoFocus)="labelPanel($event, row.week[i].date)">
                    <p class="zen-m-0 zen-mb-1 zen-px-1.5 zen-text-sm zen-font-semibold zen-text-zen-foreground">{{ longDate(row.week[i].date) }}</p>
                    <ul zenCalendarDayList [events]="ctx.events()" [items]="dayItems(row.week[i].date)"></ul>
                  </ng-template>
                </zen-popover>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class CalendarMonth {
  protected readonly ctx = inject(CalendarContext);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly maxSlots = computed(() => Math.max(1, this.ctx.maxEventsPerDay() ?? 3));
  private readonly grid = computed(() => monthGrid(this.ctx.anchor(), { ...this.ctx.options(), now: this.ctx.nowDate() }));
  protected readonly rows = computed(() => {
    const events = this.ctx.events();
    const maxSlots = this.maxSlots();
    return this.grid().map((week) => {
      const layout = segmentSpanning(events, week.map((c) => c.date), { maxSlots });
      return {
        week,
        hidden: layout.hidden,
        segments: layout.segments
          .filter((s) => s.visible)
          .map((segment) => {
            const event = events[segment.index];
            return {
              key: `${event.id}:${segment.startCol}`,
              segment,
              event,
              // A timed event that crosses midnight covers two cells: a bar, like any multi-day event.
              bar: isSpanning(event) || segment.endCol - segment.startCol > 1 || segment.continuesBefore || segment.continuesAfter,
            };
          }),
      };
    });
  });
  protected readonly weekdays = computed(() => weekdayLabels(this.ctx.options().weekStartsOn ?? 1, this.ctx.loc.locale(), "short"));
  protected readonly rowHeight = computed(() => DATE_ROW_PX + this.maxSlots() * (this.ctx.rowPx() + 2) + 4);
  protected readonly gridRows = computed(() => `${DATE_ROW_PX}px repeat(${this.maxSlots()}, ${this.ctx.rowPx()}px)`); // i18n-ignore (CSS grid value)
  protected readonly headerClasses = computed(() =>
    cn("zen-grid zen-grid-cols-7 zen-border-b zen-border-zen-border zen-bg-zen-muted", this.ctx.headerClass()),
  );
  private readonly longFormat = computed(
    () => new Intl.DateTimeFormat(this.ctx.loc.locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  );
  private readonly page = computed(() => eventCalendarRange("month", this.ctx.anchor(), this.ctx.options()));

  /* The roving day. Paging moves it with the page, to the same place in the
     new month (React's effect keyed on the anchor's month). */
  protected readonly focused = linkedSignal<Date, Date>({
    source: () => this.ctx.anchor(),
    computation: (anchor, prev) => {
      const f = prev?.value;
      if (!f) return anchor;
      if (f.getMonth() === anchor.getMonth() && f.getFullYear() === anchor.getFullYear()) return f;
      const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
      return new Date(anchor.getFullYear(), anchor.getMonth(), Math.min(f.getDate(), last));
    },
  });

  protected readonly dayAction = computed(() => (this.ctx.canGoToDay() ? "day" : this.ctx.selectable() ? "select" : null));

  private readonly lit = computed(() => {
    const p = this.ctx.preview();
    return p && p.surface === "day" ? eventDayRange(p.span) : null;
  });

  protected key(d: Date): string {
    return calendarDayKey(d);
  }

  protected longDate(d: Date): string {
    return this.longFormat().format(d);
  }

  protected isFocused(d: Date): boolean {
    return calendarDayDiff(d, this.focused()) === 0;
  }

  protected dayLabel(d: Date): string {
    return this.dayAction() === "day"
      ? this.ctx.loc.t("eventCalendar.goToDay", { date: this.longDate(d) })
      : this.ctx.loc.t("eventCalendar.newEvent", { time: this.longDate(d) });
  }

  protected cellClasses(cell: MonthCell): string {
    const lit = this.lit();
    return cn(
      "zen-flex zen-items-start zen-justify-end zen-border-s zen-border-zen-border zen-p-1 first:zen-border-s-0",
      cell.nonWorking && "zen-bg-zen-muted",
      lit !== null && cell.date >= lit.start && cell.date < lit.end && "zen-bg-zen-primary-soft",
      this.ctx.selectable() && "zen-cursor-cell",
      this.ctx.dayClass()?.(cell.date),
    );
  }

  protected dayNumberClasses(cell: MonthCell, button: boolean): string {
    return cn(
      "zen-flex zen-h-6 zen-min-w-6 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-xs zen-font-medium",
      cell.today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : cell.inMonth ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg",
      button && "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      button && !cell.today && "hover:zen-bg-zen-muted",
    );
  }

  protected dayItems(d: Date) {
    return agendaGroups(this.ctx.events(), { start: d, end: sameTimeDaysLater(d, 1) })[0]?.items ?? [];
  }

  /** Radix names the panel from PopoverContent's aria-label; the Angular panel takes it here. */
  protected labelPanel(e: Event, d: Date): void {
    (e.target as HTMLElement).setAttribute("aria-label", this.ctx.loc.t("eventCalendar.eventsOn", { date: this.longDate(d) }));
  }

  protected activate(d: Date): void {
    const action = this.dayAction();
    if (action === "day") this.ctx.goToDay(d);
    else if (action === "select") this.ctx.selectSlot({ start: d, end: sameTimeDaysLater(d, 1), allDay: true });
  }

  protected onDayKey(e: KeyboardEvent, d: Date): void {
    const rtl = isRtl(e.currentTarget as Element);
    const weekStart = this.ctx.options().weekStartsOn ?? 1;
    let next: Date | null = null;
    if (e.key === "ArrowRight") next = sameTimeDaysLater(d, rtl ? -1 : 1);
    else if (e.key === "ArrowLeft") next = sameTimeDaysLater(d, rtl ? 1 : -1);
    else if (e.key === "ArrowDown") next = sameTimeDaysLater(d, 7);
    else if (e.key === "ArrowUp") next = sameTimeDaysLater(d, -7);
    else if (e.key === "Home") next = sameTimeDaysLater(d, -((d.getDay() - weekStart + 7) % 7));
    else if (e.key === "End") next = sameTimeDaysLater(d, 6 - ((d.getDay() - weekStart + 7) % 7));
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const target = new Date(d.getFullYear(), d.getMonth() + (e.key === "PageDown" ? 1 : -1), 1);
      const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      next = new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
    }
    if (!next) return;
    e.preventDefault();
    const page = this.page();
    const leaves = next.getMonth() !== this.ctx.anchor().getMonth() || !(next >= page.start && next < page.end);
    if (leaves) this.ctx.setDate(next);
    this.focused.set(next);
    /* Focus moves at once when the day is already drawn, so a key typed
       straight after lands on it; after the render when the page turned. */
    const selector = `[data-cal-cell="${calendarDayKey(next)}"] [data-cal-daynum]`;
    const now = this.host.querySelector<HTMLElement>(selector);
    if (now && !leaves) now.focus();
    else afterNextRender(() => this.host.querySelector<HTMLElement>(selector)?.focus(), { injector: this.injector });
  }

  protected startSelect(e: PointerEvent): void {
    if (!this.ctx.selectable()) return;
    const target = e.target as Element;
    if (target.closest("[data-cal-event]") || target.closest("button")) return;
    startCalendarGesture({
      event: e,
      target: e.currentTarget as Element,
      root: this.ctx.root(),
      kind: "select",
      surface: "day",
      snap: this.ctx.snap(),
      newEventMinutes: this.ctx.newEventMinutes() ?? 60,
      onPreview: (span) => this.ctx.setPreview(span ? { kind: "select", surface: "day", span } : null),
      onCommit: (span) => this.ctx.selectSlot(span),
      onClick: (span) => span && this.ctx.selectSlot(span),
    });
  }
}

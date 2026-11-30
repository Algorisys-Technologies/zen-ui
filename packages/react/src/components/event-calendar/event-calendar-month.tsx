import * as React from "react";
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
} from "@algorisys/zen-ui-core/event-calendar";
import { calendarDayKey, startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { cn } from "../../lib/cn";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { CalendarDayList } from "./event-calendar-agenda";
import { CalendarEventItem } from "./event-calendar-item";
import { type CalendarContext, isRtl, NO_EVENTS } from "./event-calendar-model";

/** Height of the row holding the day number, above the event rows. */
const DATE_ROW_PX = 28;

/**
 * The month page: six weeks of seven days, events as rows inside the cells.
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
export function CalendarMonth({ cal }: { cal: CalendarContext }) {
  const { loc, props } = cal;
  const events = props.events ?? NO_EVENTS;
  const maxSlots = Math.max(1, props.maxEventsPerDay ?? 3);
  const grid = React.useMemo(
    () => monthGrid(cal.anchor, { ...cal.options, now: cal.now }),
    [cal.anchor, cal.options, cal.now],
  );
  const rows = React.useMemo(
    () => grid.map((week) => ({ week, layout: segmentSpanning(events, week.map((c) => c.date), { maxSlots }) })),
    [grid, events, maxSlots],
  );
  const weekdays = React.useMemo(() => weekdayLabels(cal.options.weekStartsOn ?? 1, loc.locale, "short"), [cal.options.weekStartsOn, loc.locale]);
  const rowHeight = DATE_ROW_PX + maxSlots * (cal.rowPx + 2) + 4;
  const longDate = (d: Date) =>
    new Intl.DateTimeFormat(loc.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const page = eventCalendarRange("month", cal.anchor, cal.options);
  const inPage = (d: Date) => d >= page.start && d < page.end;

  const [focused, setFocused] = React.useState<Date>(cal.anchor);
  // Paging moves the cursor with it, to the same place in the new month.
  const anchorMonth = `${cal.anchor.getFullYear()}-${cal.anchor.getMonth()}`;
  React.useEffect(() => {
    setFocused((f) => {
      if (f.getMonth() === cal.anchor.getMonth() && f.getFullYear() === cal.anchor.getFullYear()) return f;
      const last = new Date(cal.anchor.getFullYear(), cal.anchor.getMonth() + 1, 0).getDate();
      return new Date(cal.anchor.getFullYear(), cal.anchor.getMonth(), Math.min(f.getDate(), last));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the month, not the Date object
  }, [anchorMonth]);

  const dayAction = cal.canGoToDay ? "day" : cal.selectable ? "select" : null;
  const activate = (d: Date) => {
    if (dayAction === "day") cal.goToDay(d);
    else if (dayAction === "select") cal.selectSlot({ start: d, end: sameTimeDaysLater(d, 1), allDay: true });
  };

  const onDayKey = (e: React.KeyboardEvent<HTMLButtonElement>, d: Date) => {
    const rtl = isRtl(e.currentTarget);
    const weekStart = cal.options.weekStartsOn ?? 1;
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
    setFocused(next);
    if (next.getMonth() !== cal.anchor.getMonth() || !inPage(next)) cal.setDate(next);
    const key = calendarDayKey(next);
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-cal-cell="${key}"] [data-cal-daynum]`)?.focus());
  };

  const startSelect = (e: React.PointerEvent<HTMLElement>) => {
    const root = cal.root();
    if (!root || !cal.selectable) return;
    const target = e.target as Element;
    if (target.closest("[data-cal-event]") || target.closest("button")) return;
    startCalendarGesture({
      event: e.nativeEvent,
      target: e.currentTarget,
      root,
      kind: "select",
      surface: "day",
      snap: cal.snap,
      newEventMinutes: props.newEventMinutes ?? 60,
      onPreview: (span) => cal.setPreview(span ? { kind: "select", surface: "day", span } : null),
      onCommit: (span) => cal.selectSlot(span),
      onClick: (span) => span && cal.selectSlot(span),
    });
  };

  const lit = cal.preview && cal.preview.surface === "day" ? eventDayRange(cal.preview.span) : null;
  const covers = (d: Date) => lit !== null && d >= lit.start && d < lit.end;

  return (
    <div ref={rootRef} className="zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border">
      <div className="zen-min-w-[560px]">
        <div className={cn("zen-grid zen-grid-cols-7 zen-border-b zen-border-zen-border zen-bg-zen-muted", props.headerClassName)}>
          {weekdays.map((label, i) => (
            <div key={i} className="zen-px-2 zen-py-1.5 zen-text-center zen-text-xs zen-font-medium zen-text-zen-muted-fg">
              {label}
            </div>
          ))}
        </div>

        {rows.map((row, rowIndex) => (
          /* The divider is the row's own bottom border, which the last row
             does not have; it gets that pixel back so all six weeks have the
             same room inside. */
          <div
            key={rowIndex}
            className="zen-relative zen-border-b zen-border-zen-border last:zen-border-b-0"
            style={{ height: `${rowHeight + (rowIndex < rows.length - 1 ? 1 : 0)}px` }}
          >
            <div className="zen-absolute zen-inset-0 zen-grid zen-grid-cols-7">
              {row.week.map((cell, i) => {
                const number = cn(
                  "zen-flex zen-h-6 zen-min-w-6 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-xs zen-font-medium",
                  cell.today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : cell.inMonth ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg",
                );
                return (
                  <div
                    key={i}
                    data-cal-cell={calendarDayKey(cell.date)}
                    data-cal-month-cell=""
                    onPointerDown={startSelect}
                    className={cn(
                      "zen-flex zen-items-start zen-justify-end zen-border-s zen-border-zen-border zen-p-1 first:zen-border-s-0",
                      cell.nonWorking && "zen-bg-zen-muted",
                      covers(cell.date) && "zen-bg-zen-primary-soft",
                      cal.selectable && "zen-cursor-cell",
                      props.dayClassName?.(cell.date),
                    )}
                  >
                    {dayAction ? (
                      <button
                        type="button"
                        data-cal-daynum=""
                        tabIndex={calendarDayDiff(cell.date, focused) === 0 ? 0 : -1}
                        aria-label={
                          dayAction === "day"
                            ? loc.t("eventCalendar.goToDay", { date: longDate(cell.date) })
                            : loc.t("eventCalendar.newEvent", { time: longDate(cell.date) })
                        }
                        aria-current={cell.today ? "date" : undefined}
                        onClick={() => {
                          setFocused(cell.date);
                          activate(cell.date);
                        }}
                        onKeyDown={(e) => onDayKey(e, cell.date)}
                        className={cn(
                          number,
                          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                          !cell.today && "hover:zen-bg-zen-muted",
                        )}
                      >
                        {cell.date.getDate()}
                      </button>
                    ) : (
                      <span className={number}>{cell.date.getDate()}</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Events over the cells. The layer lets pointer events through to
                the cells (so empty space still selects a day); the events
                themselves take them back. */}
            <div
              className="zen-pointer-events-none zen-absolute zen-inset-0 zen-grid zen-grid-cols-7 zen-gap-y-0.5 zen-px-px"
              style={{ gridTemplateRows: `${DATE_ROW_PX}px repeat(${maxSlots}, ${cal.rowPx}px)` }} // i18n-ignore (CSS grid value)
            >
              {row.layout.segments
                .filter((s) => s.visible)
                .map((segment) => {
                  const event = events[segment.index];
                  // A timed event that crosses midnight covers two cells: a bar, like any multi-day event.
                  const bar =
                    isSpanning(event) || segment.endCol - segment.startCol > 1 || segment.continuesBefore || segment.continuesAfter;
                  return (
                    <CalendarEventItem
                      key={`${event.id}:${segment.startCol}`}
                      cal={cal}
                      event={event}
                      variant={bar ? "bar" : "chip"}
                      surface="day"
                      weekRows
                      resizable={Boolean(event.allDay) && !segment.continuesAfter}
                      continuesBefore={segment.continuesBefore}
                      continuesAfter={segment.continuesAfter}
                      className="zen-pointer-events-auto zen-mx-0.5"
                      style={{ gridColumn: `${segment.startCol + 1} / ${segment.endCol + 1}`, gridRow: `${segment.slot + 2}` }}
                    />
                  );
                })}
              {row.layout.hidden.map((count, i) =>
                count > 0 ? (
                  <Popover key={`more-${i}`}>
                    <PopoverTrigger
                      data-cal-more=""
                      aria-label={loc.t("eventCalendar.moreLabel", { count, date: longDate(row.week[i].date) })}
                      className="zen-pointer-events-auto zen-mx-0.5 zen-truncate zen-rounded-zen-sm zen-px-1.5 zen-text-start zen-text-xs zen-font-medium zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                      style={{ gridColumn: `${i + 1}`, gridRow: `${maxSlots + 1}` }}
                    >
                      {loc.t("eventCalendar.more", { count })}
                    </PopoverTrigger>
                    <PopoverContent className="zen-w-80 zen-p-2" aria-label={loc.t("eventCalendar.eventsOn", { date: longDate(row.week[i].date) })}>
                      <p className="zen-m-0 zen-mb-1 zen-px-1.5 zen-text-sm zen-font-semibold zen-text-zen-foreground">{longDate(row.week[i].date)}</p>
                      <CalendarDayList
                        cal={cal}
                        events={events}
                        items={agendaGroups(events, { start: row.week[i].date, end: sameTimeDaysLater(row.week[i].date, 1) })[0]?.items ?? []}
                      />
                    </PopoverContent>
                  </Popover>
                ) : null,
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

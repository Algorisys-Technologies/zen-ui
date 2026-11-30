import * as React from "react";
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
import { cn } from "../../lib/cn";
import { CalendarEventItem } from "./event-calendar-item";
import { type CalendarContext, isRtl, NO_EVENTS, sameDay } from "./event-calendar-model";

const GUTTER_PX = 56;
const MIN_COLUMN_PX = 88;
const MINUTES = 1440;
const HOURS = Array.from({ length: 23 }, (_, h) => h + 1);

/**
 * Week, work week and day: an all-day strip over a scrolling grid of hours.
 *
 * Positions inside a column are wall-clock minutes (see core), so one hour
 * gutter serves every column, clock-change days included. Every block is placed
 * in percent of the day, so nothing is measured on resize.
 *
 * Events are keyed by id, so an update to `events` keeps their elements: a
 * ticked task keeps focus, and a drag in progress keeps its element.
 */
export function CalendarTimeGrid({ cal }: { cal: CalendarContext }) {
  const { loc, props } = cal;
  const viewName = cal.view as "week" | "workWeek" | "day";
  const days = React.useMemo(
    () => eventCalendarDays(viewName, cal.anchor, cal.options),
    [viewName, cal.anchor, cal.options],
  );
  const events = props.events ?? NO_EVENTS;
  const timed = React.useMemo(() => events.filter((e) => !isSpanning(e)), [events]);
  const spanning = React.useMemo(() => events.filter((e) => isSpanning(e)), [events]);
  const strip = React.useMemo(() => segmentSpanning(spanning, days), [spanning, days]);
  /* A block is at least 20px tall, whatever the hour height, so a 5-minute
     event still has a line of text and a target. */
  const minMinutes = Math.ceil((20 / cal.hourPx) * 60);
  const columns = React.useMemo(
    () =>
      days.map((day) => ({
        day,
        placements: layoutTimedDay(timed, day, { minMinutes }).sort((a, b) => a.top - b.top || a.column - b.column),
      })),
    [days, timed, minMinutes],
  );
  const template = `${GUTTER_PX}px repeat(${days.length}, minmax(0, 1fr))`; // i18n-ignore (CSS grid value)
  const weekday = React.useMemo(() => {
    const labels = weekdayLabels(0, loc.locale, "short");
    return (d: Date) => labels[d.getDay()];
  }, [loc.locale]);
  const working = props.workingHours ?? [9, 18];
  const nonWorkingDays = cal.options.nonWorkingDays ?? [0, 6];
  const scrollToHour = props.scrollToHour ?? 8;
  const newEventMinutes = props.newEventMinutes ?? 60;

  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const cursorRef = React.useRef<HTMLButtonElement>(null);

  /* Scroll to the working morning when the grid opens or the view changes, not
     on every render: a user who scrolled to the evening keeps the evening
     while they page through weeks. */
  React.useEffect(() => {
    if (scrollerRef.current) scrollerRef.current.scrollTop = Math.max(0, scrollToHour * cal.hourPx);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a view change, by design (see above)
  }, [cal.view]);

  /* By the surface the drag happens on, not by allDay: a three-day timed
     event dragged along the all-day strip is a day-surface preview, and
     drawing it as a time ghost filled every column it touched top to bottom. */
  const timePreview = cal.preview && cal.preview.surface === "time" ? cal.preview : null;
  const dayRange = cal.preview && cal.preview.surface === "day" ? eventDayRange(cal.preview.span) : null;
  const dayLit = (d: Date) => dayRange !== null && d >= dayRange.start && d < dayRange.end;
  const ghostIn = (day: Date) => (timePreview ? (layoutTimedDay([timePreview.span], day, { minMinutes })[0] ?? null) : null);

  const startSelect = (e: React.PointerEvent<HTMLElement>, surface: "time" | "day") => {
    const root = cal.root();
    if (!root || !cal.selectable) return;
    if ((e.target as Element).closest("[data-cal-event]")) return;
    startCalendarGesture({
      event: e.nativeEvent,
      target: e.currentTarget,
      root,
      kind: "select",
      surface,
      snap: cal.snap,
      newEventMinutes,
      scroller: scrollerRef.current,
      onPreview: (span) => cal.setPreview(span ? { kind: "select", surface, span } : null),
      onCommit: (span) => cal.selectSlot(span),
      onClick: (span) => span && cal.selectSlot(span),
    });
  };

  /* The keyboard's way into empty time: one tab stop that walks the grid. It
     exists only when selecting a slot does something. */
  const [cursor, setCursor] = React.useState<SlotCursor>(() => {
    const todayCol = days.findIndex((d) => sameDay(d, cal.now));
    const from = Math.min(MINUTES - cal.snap, scrollToHour * 60);
    return { col: Math.max(0, todayCol), from, to: Math.min(MINUTES, from + newEventMinutes) };
  });
  const col = Math.min(cursor.col, days.length - 1);
  const cursorDay = days[col] ?? days[0];
  const cursorSlot = { day: cursorDay, start: minutesToDate(cursorDay, cursor.from), end: minutesToDate(cursorDay, cursor.to) };
  const labelFor = (slot: typeof cursorSlot) =>
    loc.t("eventCalendar.slot", {
      date: new Intl.DateTimeFormat(loc.locale, { weekday: "long", day: "numeric", month: "long" }).format(slot.day),
      time: cal.timeLabel(slot),
    });
  const onCursorKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      cal.selectSlot(
        e.shiftKey
          ? { start: cursorSlot.day, end: sameTimeDaysLater(cursorSlot.day, 1), allDay: true }
          : { start: cursorSlot.start, end: cursorSlot.end, allDay: false },
      );
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const next = moveSlotCursor({ ...cursor, col }, e.key, {
      shift: e.shiftKey,
      rtl: isRtl(cursorRef.current),
      snap: cal.snap,
      columns: days.length,
    });
    setCursor(next);
    const day = days[next.col];
    cal.announce(labelFor({ day, start: minutesToDate(day, next.from), end: minutesToDate(day, next.to) }));
    requestAnimationFrame(() => cursorRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  };

  const longDay = (d: Date) => new Intl.DateTimeFormat(loc.locale, { weekday: "long", day: "numeric", month: "long" }).format(d);

  return (
    <div className="zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border">
      <div style={{ minWidth: `${GUTTER_PX + days.length * MIN_COLUMN_PX}px` }}>
        {/* Header and all-day strip reserve the scrollbar's width the way the
            scroller below does, so the columns line up whether or not the
            platform draws a scrollbar. */}
        <div
          className={cn(
            "zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-bg-zen-muted zen-[scrollbar-gutter:stable]",
            props.headerClassName,
          )}
          style={{ gridTemplateColumns: template }}
        >
          <div />
          {days.map((day, i) => {
            const today = sameDay(day, cal.now);
            const number = cn(
              "zen-flex zen-h-7 zen-min-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-sm zen-font-semibold",
              today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-text-zen-foreground",
            );
            return (
              <div
                key={i}
                className={cn(
                  "zen-flex zen-flex-col zen-items-center zen-gap-0.5 zen-border-s zen-border-zen-border zen-py-1.5",
                  props.dayClassName?.(day),
                )}
              >
                <span className="zen-text-xs zen-text-zen-muted-fg">{weekday(day)}</span>
                {cal.canGoToDay && cal.view !== "day" ? (
                  <button
                    type="button"
                    aria-label={loc.t("eventCalendar.goToDay", { date: longDay(day) })}
                    aria-current={today ? "date" : undefined}
                    onClick={() => cal.goToDay(day)}
                    className={cn(
                      number,
                      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                      !today && "hover:zen-bg-zen-background",
                    )}
                  >
                    {day.getDate()}
                  </button>
                ) : (
                  <span className={number}>{day.getDate()}</span>
                )}
              </div>
            );
          })}
        </div>

        <div
          role="group"
          aria-label={loc.t("eventCalendar.allDayEvents")}
          className="zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-[scrollbar-gutter:stable]"
          style={{ gridTemplateColumns: template }}
        >
          <div className="zen-flex zen-items-center zen-justify-end zen-pe-2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">
            {loc.t("eventCalendar.allDay")}
          </div>
          <div
            className="zen-relative zen-grid zen-gap-y-0.5 zen-py-0.5"
            style={{
              gridColumn: `2 / span ${days.length}`, // i18n-ignore (CSS grid value)
              gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${Math.max(1, strip.slotCount)}, ${cal.rowPx}px)`,
            }}
          >
            {days.map((day, i) => (
              <div
                key={i}
                data-cal-cell={calendarDayKey(day)}
                onPointerDown={(e) => startSelect(e, "day")}
                className={cn(
                  "zen-border-s zen-border-zen-border",
                  nonWorkingDays.includes(day.getDay()) && "zen-bg-zen-muted",
                  dayLit(day) && "zen-bg-zen-primary-soft",
                  cal.selectable && "zen-cursor-cell",
                )}
                style={{ gridColumn: `${i + 1}`, gridRow: "1 / -1" }}
              />
            ))}
            {strip.segments.map((segment) => {
              const event = spanning[segment.index];
              return (
                <CalendarEventItem
                  key={`${event.id}:${segment.startCol}`}
                  cal={cal}
                  event={event}
                  variant="bar"
                  surface="day"
                  resizable={Boolean(event.allDay) && !segment.continuesAfter}
                  continuesBefore={segment.continuesBefore}
                  continuesAfter={segment.continuesAfter}
                  className="zen-mx-0.5"
                  style={{ gridColumn: `${segment.startCol + 1} / ${segment.endCol + 1}`, gridRow: `${segment.slot + 1}` }}
                />
              );
            })}
          </div>
        </div>

        <div
          ref={scrollerRef}
          data-cal-scroller=""
          className="zen-relative zen-overflow-y-auto zen-[scrollbar-gutter:stable]"
          style={{ height: `${props.height ?? 576}px` }}
        >
          <div
            role="group"
            aria-label={loc.t("eventCalendar.timeGrid")}
            className="zen-relative zen-grid"
            style={{ gridTemplateColumns: template, height: `${24 * cal.hourPx}px` }}
          >
            <div aria-hidden="true" className="zen-relative">
              {HOURS.map((hour) => (
                <span
                  key={hour}
                  className="zen-absolute zen-end-2 -zen-translate-y-1/2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-tabular-nums zen-text-zen-muted-fg"
                  style={{ top: `${hour * cal.hourPx}px` }}
                >
                  {formatHourLabel(hour, loc.locale)}
                </span>
              ))}
            </div>

            {/* The keyboard cursor sits over the columns as one element that
                moves, rather than one per column, so moving between days does
                not re-mount it and drop focus. */}
            {cal.selectable && (
              <div
                className="zen-pointer-events-none zen-absolute zen-inset-y-0 zen-z-20"
                style={{ insetInlineStart: `${GUTTER_PX}px`, insetInlineEnd: 0 }}
              >
                <button
                  ref={cursorRef}
                  type="button"
                  data-cal-cursor=""
                  aria-label={labelFor(cursorSlot)}
                  aria-describedby={`${cal.hintId}-slot`}
                  onKeyDown={onCursorKey}
                  onClick={() => cal.selectSlot({ start: cursorSlot.start, end: cursorSlot.end, allDay: false })}
                  className="zen-absolute zen-rounded-zen-sm zen-opacity-0 focus-visible:zen-opacity-100 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-bg-zen-primary-soft"
                  style={{
                    insetInlineStart: `${(col / days.length) * 100}%`,
                    width: `${100 / days.length}%`,
                    top: `${(cursor.from / MINUTES) * 100}%`,
                    height: `${((cursor.to - cursor.from) / MINUTES) * 100}%`,
                  }}
                />
              </div>
            )}

            {columns.map((column, i) => {
              const ghost = ghostIn(column.day);
              return (
                <div
                  key={i}
                  data-cal-col={calendarDayKey(column.day)}
                  onPointerDown={(e) => startSelect(e, "time")}
                  className={cn(
                    "zen-relative zen-border-s zen-border-zen-border",
                    nonWorkingDays.includes(column.day.getDay()) && "zen-bg-zen-muted",
                    cal.selectable && "zen-cursor-cell zen-select-none",
                    props.dayClassName?.(column.day),
                  )}
                >
                  {/* Outside working hours, then the hour rules over it. */}
                  <div aria-hidden="true" className="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-top-0 zen-bg-zen-muted" style={{ height: `${(working[0] / 24) * 100}%` }} />
                  <div aria-hidden="true" className="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-bottom-0 zen-bg-zen-muted" style={{ height: `${((24 - working[1]) / 24) * 100}%` }} />
                  <div
                    aria-hidden="true"
                    className="zen-pointer-events-none zen-absolute zen-inset-0"
                    style={{
                      backgroundImage: "linear-gradient(to bottom, var(--zen-color-border) 1px, transparent 1px)",
                      backgroundSize: `100% ${cal.hourPx}px`,
                    }}
                  />

                  {column.placements.map((placement) => {
                    const event = timed[placement.index];
                    const heightPx = ((placement.bottom - placement.top) / 60) * cal.hourPx;
                    return (
                      <CalendarEventItem
                        key={event.id}
                        cal={cal}
                        event={event}
                        variant="block"
                        surface="time"
                        compact={heightPx < 40}
                        resizable={!placement.clippedEnd}
                        className={cn(
                          "zen-absolute",
                          placement.clippedStart && "zen-rounded-t-none zen-border-t-0",
                          placement.clippedEnd && "zen-rounded-b-none zen-border-b-0",
                        )}
                        style={{
                          top: `${(placement.top / MINUTES) * 100}%`,
                          height: `${((placement.bottom - placement.top) / MINUTES) * 100}%`,
                          insetInlineStart: `${(placement.column / placement.columns) * 100}%`,
                          width: `calc(${(placement.span / placement.columns) * 100}% - 3px)`,
                        }}
                      />
                    );
                  })}

                  {ghost && timePreview && (
                    <div
                      aria-hidden="true"
                      data-cal-ghost=""
                      className="zen-pointer-events-none zen-absolute zen-inset-x-0.5 zen-z-10 zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-py-0.5 zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-primary-soft-fg"
                      style={{ top: `${(ghost.top / MINUTES) * 100}%`, height: `${((ghost.bottom - ghost.top) / MINUTES) * 100}%` }}
                    >
                      {cal.timeLabel(timePreview.span)}
                    </div>
                  )}

                  {sameDay(column.day, cal.now) && (
                    <div
                      aria-hidden="true"
                      data-cal-now=""
                      className="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-z-10 zen-h-0.5 zen-bg-zen-error"
                      style={{ top: `${(wallMinutes(cal.now) / MINUTES) * 100}%` }}
                    >
                      <span className="zen-absolute -zen-start-1 -zen-top-[3px] zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-error" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

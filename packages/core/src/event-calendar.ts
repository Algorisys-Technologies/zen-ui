/**
 * The maths behind EventCalendar: which days a view shows, where an event sits
 * in them, how events that collide share the space, and which dates a
 * recurring event falls on. No DOM, no framework.
 *
 * It lives here because four renderers must not each re-derive it. Every
 * mistake in it is silent: a block an hour low, a meeting hidden behind
 * another, an all-day bar that stops a day early. Pinned by
 * scripts/check-event-calendar.ts, which runs in two time zones.
 *
 * TIME ZONES: everything is read from the caller's `Date`s in local time and
 * nothing is converted, the same as planning.ts. If your data is UTC, convert
 * it before you pass it.
 *
 * WALL CLOCK, NOT ELAPSED TIME, inside a day. A time grid has one hour gutter
 * shared by every day column, so 10:00 has to be at the same height in a
 * 23-hour clock-change day as in a normal one. Positions inside a day are
 * therefore minutes on the wall clock (0–1440). Durations between days are
 * still real time: a one-hour meeting moved across a clock change stays one
 * hour long.
 */

export type EventCalendarView = "month" | "week" | "workWeek" | "day" | "agenda";

/** 0 = Sunday … 6 = Saturday, as `Date.getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CalendarSpanInput {
  start: Date;
  /** Exclusive. For an all-day event, the first day NOT included (iCalendar's DTEND). */
  end: Date;
  allDay?: boolean;
}

export interface CalendarRange {
  start: Date;
  /** Exclusive. */
  end: Date;
}

export interface EventCalendarOptions {
  /** First column of a week. Default 1 (Monday). */
  weekStartsOn?: Weekday;
  /** Shaded, and left out of the work-week view. Default Saturday and Sunday. */
  nonWorkingDays?: number[];
  /** Length of the agenda view, in days. Default 14. */
  agendaDays?: number;
  /** BCP 47 locale for labels. Default: the runtime's. */
  locale?: string;
}

const MINUTES_PER_DAY = 1440;
const DEFAULT_WEEK_START: Weekday = 1;
const DEFAULT_NON_WORKING = [0, 6];
const DEFAULT_AGENDA_DAYS = 14;

/** Local midnight of `d`'s day (its first instant, where that midnight does not exist). */
export const calendarDayStart = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfDay = calendarDayStart;

/**
 * The start of the day `n` calendar days after `d`'s, never 24-hour steps.
 *
 * Built from the date parts every time rather than by carrying `d`'s time: in a
 * zone whose clocks change AT midnight (Chile, Lebanon) one midnight does not
 * exist and `new Date(y, m, d)` gives 01:00, and a loop that kept the time
 * would drift every day after it to 01:00 too.
 */
const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** The same wall-clock time `n` calendar days later (not n × 24 hours). */
export const sameTimeDaysLater = (d: Date, n: number): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());

const sameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Whole calendar days from `a` to `b`, immune to 23- and 25-hour days. */
export const calendarDayDiff = (a: Date, b: Date): number =>
  Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000,
  );

/**
 * The first day of the week containing `d`, at midnight.
 *
 * `(getDay() - weekStartsOn + 7) % 7` days back. The tempting
 * `d - getDay() + weekStartsOn` sends a Sunday FORWARD into next week whenever
 * the week starts on Monday, because Sunday is 0.
 */
export function calendarWeekStart(d: Date, weekStartsOn: Weekday = DEFAULT_WEEK_START): Date {
  const back = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(d, -back);
}

const weekDays = (anchor: Date, weekStartsOn: Weekday): Date[] => {
  const first = calendarWeekStart(anchor, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
};

/**
 * The day columns of a time-grid view, each at local midnight.
 *
 * A work week is the week minus `nonWorkingDays`, so it need not be contiguous:
 * a Friday–Saturday weekend in a Monday-first week leaves Mon–Thu and Sun. A
 * week with no working days at all shows all seven, because an empty view is a
 * worse answer than an unfiltered one.
 */
export function eventCalendarDays(
  view: Exclude<EventCalendarView, "month" | "agenda">,
  anchor: Date,
  options: EventCalendarOptions = {},
): Date[] {
  if (view === "day") return [startOfDay(anchor)];
  const days = weekDays(anchor, options.weekStartsOn ?? DEFAULT_WEEK_START);
  if (view === "week") return days;
  const nonWorking = options.nonWorkingDays ?? DEFAULT_NON_WORKING;
  const working = days.filter((d) => !nonWorking.includes(d.getDay()));
  return working.length > 0 ? working : days;
}

/**
 * The half-open interval a view shows, which is also what a caller should
 * fetch.
 *
 * For a month that is the whole six-week page, not the month: the leading and
 * trailing days are drawn, and a page whose edge days are empty because they
 * were never fetched reads as "nothing on", which is a lie.
 */
export function eventCalendarRange(view: EventCalendarView, anchor: Date, options: EventCalendarOptions = {}): CalendarRange {
  const weekStartsOn = options.weekStartsOn ?? DEFAULT_WEEK_START;
  if (view === "month") {
    const start = calendarWeekStart(new Date(anchor.getFullYear(), anchor.getMonth(), 1), weekStartsOn);
    return { start, end: addDays(start, 42) };
  }
  if (view === "agenda") {
    const start = startOfDay(anchor);
    return { start, end: addDays(start, Math.max(1, options.agendaDays ?? DEFAULT_AGENDA_DAYS)) };
  }
  const days = eventCalendarDays(view, anchor, options);
  return { start: days[0], end: addDays(days[days.length - 1], 1) };
}

/** Move the anchor by `delta` views. */
export function shiftEventCalendarAnchor(
  view: EventCalendarView,
  anchor: Date,
  delta: number,
  options: EventCalendarOptions = {},
): Date {
  if (view === "month") {
    // Through day 1, so 31 January + 1 month cannot overflow into March.
    return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
  }
  if (view === "day") return addDays(anchor, delta);
  if (view === "agenda") return addDays(anchor, delta * Math.max(1, options.agendaDays ?? DEFAULT_AGENDA_DAYS));
  return addDays(calendarWeekStart(anchor, options.weekStartsOn ?? DEFAULT_WEEK_START), delta * 7);
}

export interface MonthCell {
  date: Date;
  /** False for the leading and trailing days from the neighbouring months. */
  inMonth: boolean;
  today: boolean;
  nonWorking: boolean;
}

/**
 * The month page: always six weeks of seven days.
 *
 * Always six, even when the month fits in four or five. A page whose height
 * changes from month to month makes the whole layout jump on every press of
 * "next", and the trailing week is cheap to draw.
 */
export function monthGrid(anchor: Date, options: EventCalendarOptions & { now?: Date } = {}): MonthCell[][] {
  const { start } = eventCalendarRange("month", anchor, options);
  const month = anchor.getMonth();
  const now = options.now ?? new Date();
  const nonWorking = options.nonWorkingDays ?? DEFAULT_NON_WORKING;
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      return {
        date,
        inMonth: date.getMonth() === month,
        today: sameDay(date, now),
        nonWorking: nonWorking.includes(date.getDay()),
      };
    }),
  );
}

/* ------------------------------------------------------------------------ *
 * Labels. Intl, with the caller's locale, so a calendar in French says
 * "lundi" without the app translating weekday names.
 * ------------------------------------------------------------------------ */

/** A known Sunday, so weekday N is this date + N. */
const REFERENCE_SUNDAY = new Date(2026, 0, 4);

export function weekdayLabels(
  weekStartsOn: Weekday = DEFAULT_WEEK_START,
  locale?: string,
  width: "narrow" | "short" | "long" = "short",
): string[] {
  const format = new Intl.DateTimeFormat(locale, { weekday: width });
  return Array.from({ length: 7 }, (_, i) => format.format(addDays(REFERENCE_SUNDAY, (weekStartsOn + i) % 7)));
}

/** "09:00" or "9:00 AM", as the locale writes the hour. */
export function formatHourLabel(hour: number, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(2026, 0, 5, hour, 0));
}

type RangeFormat = Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string };

const formatRange = (options: Intl.DateTimeFormatOptions, a: Date, b: Date, locale?: string): string => {
  const format = new Intl.DateTimeFormat(locale, options) as RangeFormat;
  return typeof format.formatRange === "function"
    ? format.formatRange(a, b)
    : `${format.format(a)} – ${format.format(b)}`; // i18n-ignore (fallback separator only)
};

/** A single time, "09:00" or "9:00 AM": the start of an event in a month cell. */
export function formatEventTime(d: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(d);
}

/** "09:00 – 10:30"; the dates are named when the event crosses one. */
export function formatEventTimeRange(start: Date, end: Date, locale?: string): string {
  const options: Intl.DateTimeFormatOptions = sameDay(start, end)
    ? { hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" };
  return formatRange(options, start, end, locale);
}

/** The toolbar heading: "July 2026", "20 – 26 Jul 2026", "Tuesday 21 July 2026". */
export function eventCalendarTitle(view: EventCalendarView, anchor: Date, options: EventCalendarOptions = {}): string {
  const { locale } = options;
  if (view === "month") {
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(anchor);
  }
  if (view === "day") {
    return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(anchor);
  }
  const { start, end } = eventCalendarRange(view, anchor, options);
  return formatRange({ day: "numeric", month: "short", year: "numeric" }, start, addDays(end, -1), locale);
}

/* ------------------------------------------------------------------------ *
 * Which days an event covers, and which events belong in the all-day strip.
 * ------------------------------------------------------------------------ */

/**
 * An all-day event as whole dates: midnight to the midnight after its last day.
 *
 * DATE semantics. Times inside an all-day event mean nothing, an end equal to
 * the start is still one day (not zero), and an end part-way into a day
 * includes that day.
 */
export function normalizeAllDay(span: CalendarSpanInput): CalendarRange {
  const start = startOfDay(span.start);
  const endDay = startOfDay(span.end);
  const end = span.end.getTime() === endDay.getTime() ? endDay : addDays(endDay, 1);
  return { start, end: end.getTime() > start.getTime() ? end : addDays(start, 1) };
}

/**
 * Whether an event belongs in the all-day strip (and as a bar in the month)
 * rather than as a block in the time grid.
 *
 * All-day, or at least one CALENDAR day long, measured on the wall clock, so
 * midnight to midnight on a 23-hour day still counts. A 22:00–02:00 shift does
 * not: it is a timed event that the grid splits across midnight.
 */
export function isSpanning(span: CalendarSpanInput): boolean {
  if (span.allDay) return true;
  if (span.end.getTime() >= sameTimeDaysLater(span.start, 1).getTime()) return true;
  // From the very start of a day to the next one, where the day's first
  // instant is not 00:00 because that midnight did not exist (Beirut, Santiago).
  return span.start.getTime() === startOfDay(span.start).getTime() && span.end.getTime() >= addDays(span.start, 1).getTime();
}

/** The whole days an event touches, as a half-open range of midnights. */
export function eventDayRange(span: CalendarSpanInput): CalendarRange {
  if (span.allDay) return normalizeAllDay(span);
  const from = span.start.getTime() <= span.end.getTime() ? span.start : span.end;
  const to = span.start.getTime() <= span.end.getTime() ? span.end : span.start;
  const start = startOfDay(from);
  const endDay = startOfDay(to);
  // Ending exactly at midnight does not touch the next day. A zero-length
  // event at midnight still has its own day.
  const end = to.getTime() === endDay.getTime() && to.getTime() > from.getTime() ? endDay : addDays(endDay, 1);
  return { start, end };
}

export interface SpanningSegment {
  /** Index into the input array. */
  index: number;
  /** First column, inclusive. */
  startCol: number;
  /** Last column, exclusive. */
  endCol: number;
  /** Row inside the strip or the month cell, from the top. */
  slot: number;
  /** The event started before this piece: square off and flag the leading edge. */
  continuesBefore: boolean;
  continuesAfter: boolean;
  /** False when it is folded into the day's "+N more". */
  visible: boolean;
}

/**
 * Lay events out as horizontal bars over a row of day columns: the all-day
 * strip of a week, or one week of a month page.
 *
 * The columns need not be consecutive dates (a work week can skip a weekend in
 * the middle), so a bar is cut wherever the next column is not the next day.
 * Drawing one bar across a gap would say the event runs on days not shown.
 *
 * Order: earlier first column, then longer first, then all-day before timed,
 * then by start. Multi-day bars go on top so they line up across cells; a
 * single day's timed events then fill in under them by time.
 *
 * `maxSlots` caps the rows. A day with more than that shows `maxSlots - 1` and
 * leaves the last row for "+N more", so the overflow line never sits on top of
 * an event. A bar is shown only if it fits in EVERY day it crosses, and
 * `hidden[col]` counts what each day folded away.
 */
export function segmentSpanning(
  spans: CalendarSpanInput[],
  days: Date[],
  options: { maxSlots?: number } = {},
): { segments: SpanningSegment[]; slotCount: number; hidden: number[] } {
  type Piece = Omit<SpanningSegment, "slot" | "visible"> & { sortStart: number; allDay: boolean };
  const pieces: Piece[] = [];

  spans.forEach((span, index) => {
    const range = eventDayRange(span);
    const covers = days.map((d) => d.getTime() >= range.start.getTime() && d.getTime() < range.end.getTime());
    let col = 0;
    while (col < days.length) {
      if (!covers[col]) {
        col++;
        continue;
      }
      const first = col;
      while (col + 1 < days.length && covers[col + 1] && calendarDayDiff(days[col], days[col + 1]) === 1) col++;
      pieces.push({
        index,
        startCol: first,
        endCol: col + 1,
        continuesBefore: range.start.getTime() < days[first].getTime(),
        continuesAfter: range.end.getTime() > addDays(days[col], 1).getTime(),
        sortStart: Math.min(span.start.getTime(), span.end.getTime()),
        allDay: Boolean(span.allDay),
      });
      col++;
    }
  });

  pieces.sort(
    (a, b) =>
      a.startCol - b.startCol ||
      b.endCol - b.startCol - (a.endCol - a.startCol) ||
      Number(b.allDay) - Number(a.allDay) ||
      a.sortStart - b.sortStart ||
      a.index - b.index,
  );

  const taken: boolean[][] = [];
  const placed = pieces.map((piece) => {
    let slot = 0;
    while (true) {
      const row = (taken[slot] ??= []);
      let free = true;
      for (let c = piece.startCol; c < piece.endCol; c++) if (row[c]) free = false;
      if (free) {
        for (let c = piece.startCol; c < piece.endCol; c++) row[c] = true;
        break;
      }
      slot++;
    }
    return { piece, slot };
  });

  const count = days.map((_, c) => placed.filter(({ piece }) => c >= piece.startCol && c < piece.endCol).length);
  const max = options.maxSlots;
  const limit = count.map((n) => (max === undefined ? Infinity : n > max ? Math.max(0, max - 1) : max));
  const hidden = days.map(() => 0);

  const segments = placed.map(({ piece, slot }) => {
    let visible = true;
    for (let c = piece.startCol; c < piece.endCol; c++) if (slot >= limit[c]) visible = false;
    if (!visible) for (let c = piece.startCol; c < piece.endCol; c++) hidden[c]++;
    const { sortStart: _s, allDay: _a, ...segment } = piece;
    return { ...segment, slot, visible };
  });

  return { segments, slotCount: taken.length, hidden };
}

/* ------------------------------------------------------------------------ *
 * Timed events inside one day column.
 * ------------------------------------------------------------------------ */

/** Minutes since midnight on the wall clock. */
export const wallMinutes = (d: Date): number => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;

export interface TimedPlacement {
  /** Index into the input array. */
  index: number;
  /** Wall-clock minutes from midnight to the top of the drawn block. */
  top: number;
  /** …to its bottom. At least `minMinutes` below `top`. */
  bottom: number;
  /** Started on an earlier day. */
  clippedStart: boolean;
  /** Ends on a later day. */
  clippedEnd: boolean;
  /** Column inside its overlap cluster, from the inline start. */
  column: number;
  /** How many columns its cluster needs. */
  columns: number;
  /** How many columns it is drawn across (it widens into free ones on its inline end). */
  span: number;
}

/**
 * Place the events that fall on `day` in a time-grid column, side by side
 * where they overlap.
 *
 * Overlap is resolved per CLUSTER, a run of events each overlapping the next.
 * It is transitive on purpose: if A overlaps B and B overlaps C, all three get
 * B's narrower width even though A and C never meet, because otherwise C would
 * be drawn across B. Inside a cluster, columns are assigned greedily by start
 * (longer first on a tie), then each event widens into columns on its inline
 * end that nothing it overlaps is using.
 *
 * Short events collide at their DRAWN size. A zero-length event is drawn
 * `minMinutes` tall, and two of them at 14:00 must sit side by side, not one on
 * top of the other.
 *
 * Returns only events on this day, in input order.
 */
export function layoutTimedDay(
  spans: CalendarSpanInput[],
  day: Date,
  options: { minMinutes?: number } = {},
): TimedPlacement[] {
  const minMinutes = Math.max(1, options.minMinutes ?? 20);
  const dayStart = startOfDay(day).getTime();
  const nextDay = addDays(day, 1).getTime();

  type Box = { index: number; top: number; bottom: number; clippedStart: boolean; clippedEnd: boolean };
  const boxes: Box[] = [];
  spans.forEach((span, index) => {
    const from = Math.min(span.start.getTime(), span.end.getTime());
    const to = Math.max(span.start.getTime(), span.end.getTime());
    const onDay = to === from ? from >= dayStart && from < nextDay : to > dayStart && from < nextDay;
    if (!onDay) return;
    const clippedStart = from < dayStart;
    const clippedEnd = to > nextDay;
    let top = clippedStart ? 0 : wallMinutes(new Date(from));
    let bottom = to >= nextDay ? MINUTES_PER_DAY : wallMinutes(new Date(to));
    // On the night the clocks go back, 01:30 (second time) can read earlier
    // than 01:15 (first time). Never a negative height.
    if (bottom < top) bottom = top;
    bottom = Math.max(bottom, top + minMinutes);
    if (bottom > MINUTES_PER_DAY) {
      bottom = MINUTES_PER_DAY;
      top = Math.max(0, Math.min(top, MINUTES_PER_DAY - minMinutes));
    }
    boxes.push({ index, top, bottom, clippedStart, clippedEnd });
  });

  const order = [...boxes].sort((a, b) => a.top - b.top || b.bottom - b.top - (a.bottom - a.top) || a.index - b.index);
  const placement = new Map<number, { column: number; cluster: number }>();
  const clusters: Box[][] = [];
  let current: Box[] = [];
  let clusterBottom = -1;
  let columnEnds: number[] = [];

  for (const box of order) {
    if (current.length > 0 && box.top >= clusterBottom) {
      clusters.push(current);
      current = [];
      columnEnds = [];
    }
    let column = columnEnds.findIndex((end) => end <= box.top);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(box.bottom);
    } else {
      columnEnds[column] = box.bottom;
    }
    current.push(box);
    clusterBottom = current.length === 1 ? box.bottom : Math.max(clusterBottom, box.bottom);
    placement.set(box.index, { column, cluster: clusters.length });
  }
  if (current.length > 0) clusters.push(current);

  const overlaps = (a: Box, b: Box) => a.top < b.bottom && b.top < a.bottom;

  return boxes.map((box) => {
    const { column, cluster } = placement.get(box.index)!;
    const members = clusters[cluster];
    const columns = Math.max(...members.map((m) => placement.get(m.index)!.column)) + 1;
    let span = 1;
    for (let c = column + 1; c < columns; c++) {
      const blocked = members.some((m) => m !== box && placement.get(m.index)!.column === c && overlaps(m, box));
      if (blocked) break;
      span++;
    }
    return { ...box, column, columns, span };
  });
}

/** Round to the nearest `step` minutes, kept inside one day. */
export function snapMinutes(minutes: number, step: number): number {
  const snapped = step > 0 ? Math.round(minutes / step) * step : minutes;
  return Math.min(MINUTES_PER_DAY, Math.max(0, snapped));
}

/** The instant `minutes` after midnight on `day`, by the wall clock. 1440 is the next midnight. */
export function minutesToDate(day: Date, minutes: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
}

/* ------------------------------------------------------------------------ *
 * Edits. These return the span a move or resize WOULD produce. Nothing here
 * applies anything: the calendar proposes and the caller decides, the same
 * rule as reschedule.ts.
 * ------------------------------------------------------------------------ */

/**
 * The event moved to start at `start`, keeping its length.
 *
 * A timed event keeps its elapsed duration, so a one-hour meeting moved across
 * a clock change is still an hour. An all-day event keeps its DAY count and
 * stays on midnights.
 */
export function moveSpan(span: CalendarSpanInput, start: Date): CalendarRange {
  if (span.allDay) {
    const days = normalizeAllDay(span);
    const from = startOfDay(start);
    return { start: from, end: addDays(from, calendarDayDiff(days.start, days.end)) };
  }
  const duration = Math.max(0, span.end.getTime() - span.start.getTime());
  return { start, end: new Date(start.getTime() + duration) };
}

/** The event with its end moved to `end`, never shorter than `minMinutes`. */
export function resizeSpan(span: CalendarSpanInput, end: Date, minMinutes = 15): CalendarRange {
  const floor = span.start.getTime() + minMinutes * 60_000;
  return { start: span.start, end: new Date(Math.max(end.getTime(), floor)) };
}

export interface CalendarProposedSpan {
  start: Date;
  end: Date;
  allDay: boolean;
}

export type CalendarArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

/**
 * What Alt+arrow (move) and Alt+Shift+arrow (resize) propose for a focused
 * event. The keyboard path to every pointer edit, and not optional: a
 * drag-only edit is unreachable without a mouse.
 *
 * On a time surface (week / day grid): Up and Down move by `snap` minutes,
 * Shift+Up and Shift+Down move the end, Left and Right move a day. On a day
 * surface (month, all-day strip): Left and Right move a day, Up and Down a
 * week where `weekRows` is set (the month), Shift+Left and Shift+Right move an
 * all-day event's last day. Left and Right swap under RTL, because the day
 * that is "next" is drawn on the left there. Anything else returns null.
 */
export function keyboardEditSpan(
  span: CalendarSpanInput,
  key: string,
  options: { shift: boolean; rtl: boolean; surface: "time" | "day"; snap: number; weekRows?: boolean },
): CalendarProposedSpan | null {
  const horizontal = key === "ArrowLeft" || key === "ArrowRight";
  const vertical = key === "ArrowUp" || key === "ArrowDown";
  if (!horizontal && !vertical) return null;
  const forward = horizontal ? (key === "ArrowRight") !== options.rtl : key === "ArrowDown";
  const sign = forward ? 1 : -1;
  const allDay = Boolean(span.allDay);

  if (options.surface === "time" && !allDay) {
    if (vertical && options.shift) {
      return { ...resizeSpan(span, new Date(span.end.getTime() + sign * options.snap * 60_000), options.snap), allDay: false };
    }
    if (options.shift) return null;
    const start = vertical
      ? new Date(span.start.getTime() + sign * options.snap * 60_000)
      : sameTimeDaysLater(span.start, sign);
    return { ...moveSpan(span, start), allDay: false };
  }

  if (vertical && !options.weekRows) return null;
  const days = vertical ? 7 * sign : sign;
  if (options.shift) {
    if (vertical || !allDay) return null;
    const range = normalizeAllDay(span);
    const end = addDays(range.end, sign);
    return { start: range.start, end: end > range.start ? end : range.end, allDay: true };
  }
  return { ...moveSpan(span, sameTimeDaysLater(span.start, days)), allDay };
}

/** The keyboard's slot cursor in a time grid: a column, and a span of minutes in it. */
export interface SlotCursor {
  col: number;
  from: number;
  to: number;
}

/**
 * Move the slot cursor. Up and Down step it by `snap` minutes keeping its
 * length, Shift+Up and Shift+Down move its end (never below one step), Left and
 * Right change column (swapped under RTL). It stops at the edges of the day and
 * of the visible columns rather than wrapping, so a held key cannot fling the
 * cursor into a week nobody is looking at.
 */
export function moveSlotCursor(
  cursor: SlotCursor,
  key: string,
  options: { shift: boolean; rtl: boolean; snap: number; columns: number },
): SlotCursor {
  const { snap } = options;
  const length = Math.max(snap, cursor.to - cursor.from);
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const step = (key === "ArrowRight") !== options.rtl ? 1 : -1;
    return { ...cursor, col: Math.min(options.columns - 1, Math.max(0, cursor.col + step)) };
  }
  if (key !== "ArrowUp" && key !== "ArrowDown") return cursor;
  const sign = key === "ArrowDown" ? 1 : -1;
  if (options.shift) {
    const to = Math.min(MINUTES_PER_DAY, Math.max(cursor.from + snap, cursor.to + sign * snap));
    return { ...cursor, to };
  }
  const from = Math.min(MINUTES_PER_DAY - length, Math.max(0, cursor.from + sign * snap));
  return { ...cursor, from, to: from + length };
}

/* ------------------------------------------------------------------------ *
 * Agenda.
 * ------------------------------------------------------------------------ */

export interface AgendaItem {
  index: number;
  /** Drawn as "All day" rather than a time: all-day, or covering this whole day. */
  allDay: boolean;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

export interface AgendaGroup {
  date: Date;
  items: AgendaItem[];
}

/**
 * Events grouped by the days of `range` they touch, days with nothing dropped.
 *
 * A multi-day event is listed on every day it covers, flagged, as a printed
 * diary would. All-day entries first, then by start time.
 */
export function agendaGroups(spans: CalendarSpanInput[], range: CalendarRange): AgendaGroup[] {
  const covered = spans.map(eventDayRange);
  const groups: AgendaGroup[] = [];
  for (let d = startOfDay(range.start); d.getTime() < range.end.getTime(); d = addDays(d, 1)) {
    const next = addDays(d, 1);
    const items = spans
      .map((span, index) => ({ span, index, days: covered[index] }))
      .filter(({ days }) => days.start.getTime() <= d.getTime() && days.end.getTime() > d.getTime())
      .map(({ span, index, days }) => {
        const wholeDay =
          Boolean(span.allDay) || (span.start.getTime() <= d.getTime() && span.end.getTime() >= next.getTime());
        return {
          index,
          allDay: wholeDay,
          continuesBefore: days.start.getTime() < d.getTime(),
          continuesAfter: days.end.getTime() > next.getTime(),
          sortStart: span.start.getTime(),
        };
      })
      .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.sortStart - b.sortStart || a.index - b.index)
      .map(({ sortStart: _s, ...item }) => item);
    if (items.length > 0) groups.push({ date: d, items });
  }
  return groups;
}

/* ------------------------------------------------------------------------ *
 * Recurrence: a subset of RFC 5545 RRULE.
 *
 * Supported: FREQ DAILY | WEEKLY | MONTHLY | YEARLY, INTERVAL, COUNT, UNTIL,
 * WKST, BYDAY (with an ordinal like 2TU or -1FR in MONTHLY, and in YEARLY with
 * BYMONTH), BYMONTHDAY (MONTHLY, and YEARLY with BYMONTH), BYMONTH (YEARLY).
 *
 * Everything else THROWS a RecurrenceError rather than being ignored. A rule
 * with a dropped BYSETPOS expands to the wrong dates and looks fine doing it;
 * an error is the honest answer, and the caller can expand that rule on the
 * server instead.
 * ------------------------------------------------------------------------ */

export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface RecurrenceByDay {
  weekday: Weekday;
  /** 1 = first, -1 = last. Only in MONTHLY, or YEARLY with byMonth. */
  nth?: number;
}

export interface RecurrenceRule {
  freq: RecurrenceFrequency;
  /** Default 1. */
  interval?: number;
  /** Total occurrences, counted from the first. Not with `until`. */
  count?: number;
  /** Last possible start, inclusive. Not with `count`. */
  until?: Date;
  byDay?: RecurrenceByDay[];
  /** Days of the month; negative counts from the end (-1 = last). */
  byMonthDay?: number[];
  /** Months, 1–12. YEARLY only. */
  byMonth?: number[];
  /** First day of the week for WEEKLY with an interval. Default Monday. */
  weekStart?: Weekday;
}

export class RecurrenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RecurrenceError";
  }
}

const DAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;
const FREQUENCIES: RecurrenceFrequency[] = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];

const parseWeekday = (code: string): Weekday => {
  const index = DAY_CODES.indexOf(code as (typeof DAY_CODES)[number]);
  if (index < 0) throw new RecurrenceError(`Unknown weekday "${code}"`);
  return index as Weekday;
};

const parseInteger = (value: string, part: string): number => {
  if (!/^[+-]?\d+$/.test(value)) throw new RecurrenceError(`${part} must be a whole number, got "${value}"`);
  return Number(value);
};

const parseUntil = (value: string): Date => {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/.exec(value);
  if (!m) throw new RecurrenceError(`UNTIL must be YYYYMMDD or YYYYMMDDTHHMMSS[Z], got "${value}"`);
  const [, y, mo, d, h, mi, s, z] = m;
  // A DATE until includes that whole day.
  if (h === undefined) return new Date(Number(y), Number(mo) - 1, Number(d), 23, 59, 59, 999);
  return z
    ? new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)))
    : new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
};

/** Parse an RRULE ("FREQ=WEEKLY;BYDAY=MO,WE", with or without the "RRULE:" prefix). */
export function parseRRule(text: string): RecurrenceRule {
  const body = text.trim().replace(/^RRULE:/i, "");
  const parts = new Map<string, string>();
  for (const pair of body.split(";")) {
    if (!pair) continue;
    const eq = pair.indexOf("=");
    if (eq < 1) throw new RecurrenceError(`Malformed part "${pair}"`);
    parts.set(pair.slice(0, eq).toUpperCase(), pair.slice(eq + 1).toUpperCase());
  }

  const known = new Set(["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "WKST"]);
  for (const key of parts.keys()) {
    if (!known.has(key)) throw new RecurrenceError(`${key} is not supported`);
  }

  const freq = parts.get("FREQ") as RecurrenceFrequency | undefined;
  if (!freq || !FREQUENCIES.includes(freq)) {
    throw new RecurrenceError(`FREQ must be one of ${FREQUENCIES.join(", ")}`);
  }

  const rule: RecurrenceRule = { freq };
  if (parts.has("INTERVAL")) rule.interval = parseInteger(parts.get("INTERVAL")!, "INTERVAL");
  if (parts.has("COUNT")) rule.count = parseInteger(parts.get("COUNT")!, "COUNT");
  if (parts.has("UNTIL")) rule.until = parseUntil(parts.get("UNTIL")!);
  if (parts.has("BYDAY")) {
    rule.byDay = parts
      .get("BYDAY")!
      .split(",")
      .map((token) => {
        const m = /^([+-]?\d{1,2})?([A-Z]{2})$/.exec(token);
        if (!m) throw new RecurrenceError(`Malformed BYDAY "${token}"`);
        const entry: RecurrenceByDay = { weekday: parseWeekday(m[2]) };
        if (m[1] !== undefined) entry.nth = Number(m[1]);
        return entry;
      });
  }
  if (parts.has("BYMONTHDAY")) {
    rule.byMonthDay = parts.get("BYMONTHDAY")!.split(",").map((v) => parseInteger(v, "BYMONTHDAY"));
  }
  if (parts.has("BYMONTH")) rule.byMonth = parts.get("BYMONTH")!.split(",").map((v) => parseInteger(v, "BYMONTH"));
  if (parts.has("WKST")) rule.weekStart = parseWeekday(parts.get("WKST")!);

  validateRule(rule);
  return rule;
}

function validateRule(rule: RecurrenceRule): void {
  if (!FREQUENCIES.includes(rule.freq)) throw new RecurrenceError(`Unsupported FREQ "${rule.freq}"`);
  if (rule.interval !== undefined && (!Number.isInteger(rule.interval) || rule.interval < 1)) {
    throw new RecurrenceError("INTERVAL must be a positive whole number");
  }
  if (rule.count !== undefined && (!Number.isInteger(rule.count) || rule.count < 1)) {
    throw new RecurrenceError("COUNT must be a positive whole number");
  }
  if (rule.count !== undefined && rule.until !== undefined) {
    throw new RecurrenceError("COUNT and UNTIL cannot both be set");
  }
  const ordinals = (rule.byDay ?? []).some((d) => d.nth !== undefined);
  for (const d of rule.byDay ?? []) {
    if (d.nth !== undefined && (d.nth === 0 || Math.abs(d.nth) > 5)) throw new RecurrenceError(`BYDAY ordinal ${d.nth} is out of range`);
  }
  for (const v of rule.byMonthDay ?? []) {
    if (v === 0 || Math.abs(v) > 31) throw new RecurrenceError(`BYMONTHDAY ${v} is out of range`);
  }
  for (const v of rule.byMonth ?? []) {
    if (v < 1 || v > 12) throw new RecurrenceError(`BYMONTH ${v} is out of range`);
  }
  if ((rule.freq === "DAILY" || rule.freq === "WEEKLY") && ordinals) {
    throw new RecurrenceError(`An ordinal BYDAY (like 2TU) needs FREQ=MONTHLY or YEARLY`);
  }
  if ((rule.freq === "DAILY" || rule.freq === "WEEKLY") && rule.byMonthDay) {
    throw new RecurrenceError(`BYMONTHDAY needs FREQ=MONTHLY or YEARLY`);
  }
  if (rule.freq !== "YEARLY" && rule.byMonth) throw new RecurrenceError(`BYMONTH is supported with FREQ=YEARLY only`);
  if (rule.freq === "YEARLY" && !rule.byMonth && (rule.byDay || rule.byMonthDay)) {
    throw new RecurrenceError(`With FREQ=YEARLY, BYDAY and BYMONTHDAY need BYMONTH`);
  }
}

/**
 * UNTIL as text. A date-only UNTIL parses to 23:59:59.999 local on that day,
 * and is written back as a DATE, because RFC 5545 wants UNTIL to have the same
 * value type as DTSTART: an all-day rule that came in as UNTIL=20260731 must not
 * go out as a UTC date-time.
 */
const formatUntil = (d: Date): string => {
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  if (d.getHours() === 23 && d.getMinutes() === 59 && d.getSeconds() === 59 && d.getMilliseconds() === 999) {
    return `${p(d.getFullYear(), 4)}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  }
  return `${p(d.getUTCFullYear(), 4)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
};

/** Write a rule back as an RRULE value (no "RRULE:" prefix). */
export function formatRRule(rule: RecurrenceRule): string {
  validateRule(rule);
  const out = [`FREQ=${rule.freq}`];
  if (rule.interval !== undefined && rule.interval !== 1) out.push(`INTERVAL=${rule.interval}`);
  if (rule.count !== undefined) out.push(`COUNT=${rule.count}`);
  if (rule.until !== undefined) out.push(`UNTIL=${formatUntil(rule.until)}`);
  if (rule.byMonth?.length) out.push(`BYMONTH=${rule.byMonth.join(",")}`);
  if (rule.byMonthDay?.length) out.push(`BYMONTHDAY=${rule.byMonthDay.join(",")}`);
  if (rule.byDay?.length) out.push(`BYDAY=${rule.byDay.map((d) => `${d.nth ?? ""}${DAY_CODES[d.weekday]}`).join(",")}`);
  if (rule.weekStart !== undefined) out.push(`WKST=${DAY_CODES[rule.weekStart]}`);
  return out.join(";");
}

const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/** The days of one month a MONTHLY (or YEARLY-in-this-month) rule picks, ascending. */
function monthDays(year: number, month: number, rule: RecurrenceRule, fallbackDay: number): number[] {
  const dim = daysInMonth(year, month);
  let fromMonthDay: Set<number> | null = null;
  if (rule.byMonthDay?.length) {
    fromMonthDay = new Set();
    for (const v of rule.byMonthDay) {
      const d = v > 0 ? v : dim + 1 + v;
      // The 31st of a 30-day month does not happen. Rolling it into the 1st of
      // the next month would invent an occurrence.
      if (d >= 1 && d <= dim) fromMonthDay.add(d);
    }
  }
  let fromByDay: Set<number> | null = null;
  if (rule.byDay?.length) {
    fromByDay = new Set();
    for (const { weekday, nth } of rule.byDay) {
      const firstDow = new Date(year, month, 1).getDay();
      const first = 1 + ((weekday - firstDow + 7) % 7);
      const all: number[] = [];
      for (let d = first; d <= dim; d += 7) all.push(d);
      if (nth === undefined) all.forEach((d) => fromByDay!.add(d));
      else {
        const pick = nth > 0 ? all[nth - 1] : all[all.length + nth];
        if (pick !== undefined) fromByDay.add(pick);
      }
    }
  }
  let days: number[];
  if (fromMonthDay && fromByDay) days = [...fromMonthDay].filter((d) => fromByDay!.has(d));
  else if (fromMonthDay) days = [...fromMonthDay];
  else if (fromByDay) days = [...fromByDay];
  else days = fallbackDay <= dim ? [fallbackDay] : [];
  return days.sort((a, b) => a - b);
}

export interface Occurrence {
  start: Date;
  end: Date;
}

/**
 * The occurrences of a recurring event that touch `range`.
 *
 * Each occurrence starts at the master's WALL-CLOCK time on its date, so a
 * 09:00 stand-up is at 09:00 after the clocks change. A timed occurrence keeps
 * the master's elapsed duration; an all-day one keeps its day count.
 *
 * Dates before the master's start are never produced. A master whose own date
 * the rule does not pick (a Tuesday start for BYDAY=MO,WE) is NOT counted as an
 * occurrence: RFC 5545 calls that case undefined, and this module follows the
 * rule, not the start. Make the master the first occurrence. COUNT counts from the master, not
 * from the window, and EXDATEs are removed after counting (they still use up
 * the count). An all-day EXDATE matches on the date alone.
 *
 * An open-ended rule jumps straight to the window instead of walking from its
 * start, so a daily rule from 1990 costs the same as one from last week. A rule
 * with COUNT cannot jump (it has to count), and one that cannot reach the
 * window inside `maxIterations` periods throws rather than hanging.
 */
export function expandRecurrence(
  master: CalendarSpanInput,
  rule: RecurrenceRule | string,
  range: CalendarRange,
  options: { exdates?: Date[]; maxIterations?: number } = {},
): Occurrence[] {
  const r = typeof rule === "string" ? parseRRule(rule) : rule;
  if (typeof rule !== "string") validateRule(r);
  const interval = r.interval ?? 1;
  const maxIterations = options.maxIterations ?? 100_000;

  const dtstart = master.allDay ? startOfDay(master.start) : master.start;
  const allDayLength = master.allDay ? calendarDayDiff(normalizeAllDay(master).start, normalizeAllDay(master).end) : 0;
  const duration = Math.max(0, master.end.getTime() - master.start.getTime());
  const rangeStart = range.start.getTime();
  const rangeEnd = range.end.getTime();

  const exTimes = new Set((options.exdates ?? []).map((d) => d.getTime()));
  const exDays = new Set((options.exdates ?? []).map((d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`));
  const excluded = (start: Date) =>
    master.allDay ? exDays.has(`${start.getFullYear()}-${start.getMonth()}-${start.getDate()}`) : exTimes.has(start.getTime());

  /* An all-day occurrence is a DATE: built from the date parts alone. Copying
     the master's time would carry a 01:00 (the first instant of a day whose
     midnight does not exist, in Santiago or Beirut) onto every later date. */
  const at = (y: number, m: number, d: number) =>
    master.allDay
      ? new Date(y, m, d)
      : new Date(y, m, d, dtstart.getHours(), dtstart.getMinutes(), dtstart.getSeconds(), dtstart.getMilliseconds());
  const endOf = (start: Date) =>
    master.allDay ? addDays(start, allDayLength) : new Date(start.getTime() + duration);

  const dayFilter: Set<number> | null = r.byDay?.length ? new Set(r.byDay.map((d) => d.weekday)) : null;
  const weekStart = r.weekStart ?? DEFAULT_WEEK_START;
  const firstWeek = calendarWeekStart(dtstart, weekStart);

  /** One period's candidate starts, ascending, plus the period's own first instant. */
  const period = (k: number): { begins: Date; candidates: Date[] } => {
    if (r.freq === "DAILY") {
      const d = addDays(dtstart, k * interval);
      const ok = !dayFilter || dayFilter.has(d.getDay());
      return { begins: d, candidates: ok ? [at(d.getFullYear(), d.getMonth(), d.getDate())] : [] };
    }
    if (r.freq === "WEEKLY") {
      const begins = addDays(firstWeek, k * interval * 7);
      const wanted: Set<number> = dayFilter ?? new Set([dtstart.getDay()]);
      const candidates: Date[] = [];
      for (let i = 0; i < 7; i++) {
        const d = addDays(begins, i);
        if (wanted.has(d.getDay())) candidates.push(at(d.getFullYear(), d.getMonth(), d.getDate()));
      }
      return { begins, candidates };
    }
    if (r.freq === "MONTHLY") {
      const begins = new Date(dtstart.getFullYear(), dtstart.getMonth() + k * interval, 1);
      const y = begins.getFullYear();
      const m = begins.getMonth();
      return { begins, candidates: monthDays(y, m, r, dtstart.getDate()).map((d) => at(y, m, d)) };
    }
    const y = dtstart.getFullYear() + k * interval;
    const months = r.byMonth ? [...r.byMonth].sort((a, b) => a - b).map((m) => m - 1) : [dtstart.getMonth()];
    const candidates = months.flatMap((m) => monthDays(y, m, r, dtstart.getDate()).map((d) => at(y, m, d)));
    return { begins: new Date(y, 0, 1), candidates };
  };

  /* Where an open-ended rule can start looking: a period or so before the
     first one whose occurrences could still overlap the window. */
  let k = 0;
  if (r.count === undefined) {
    const target = new Date(rangeStart - duration - (master.allDay ? allDayLength * 86_400_000 : 0));
    if (target.getTime() > dtstart.getTime()) {
      if (r.freq === "DAILY") k = Math.floor(calendarDayDiff(dtstart, target) / interval) - 1;
      else if (r.freq === "WEEKLY") k = Math.floor(calendarDayDiff(firstWeek, target) / (7 * interval)) - 1;
      else if (r.freq === "MONTHLY") {
        k = Math.floor(((target.getFullYear() - dtstart.getFullYear()) * 12 + target.getMonth() - dtstart.getMonth()) / interval) - 1;
      } else k = Math.floor((target.getFullYear() - dtstart.getFullYear()) / interval) - 1;
      k = Math.max(0, k);
    }
  }

  const out: Occurrence[] = [];
  let counted = 0;
  for (let iterations = 0; ; iterations++, k++) {
    if (iterations >= maxIterations) {
      throw new RecurrenceError(`Gave up after ${maxIterations} periods without reaching the requested range`);
    }
    const { begins, candidates } = period(k);
    if (begins.getTime() >= rangeEnd) return out;
    for (const start of candidates) {
      if (start.getTime() < dtstart.getTime()) continue;
      if (r.until && start.getTime() > r.until.getTime()) return out;
      counted++;
      if (r.count !== undefined && counted > r.count) return out;
      if (start.getTime() >= rangeEnd) return out;
      if (excluded(start)) continue;
      const end = endOf(start);
      const inRange =
        end.getTime() === start.getTime()
          ? start.getTime() >= rangeStart
          : end.getTime() > rangeStart;
      if (inRange) out.push({ start, end });
    }
  }
}

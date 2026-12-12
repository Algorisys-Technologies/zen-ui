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
/** Local midnight of `d`'s day (its first instant, where that midnight does not exist). */
export declare const calendarDayStart: (d: Date) => Date;
/** The same wall-clock time `n` calendar days later (not n × 24 hours). */
export declare const sameTimeDaysLater: (d: Date, n: number) => Date;
/** Whole calendar days from `a` to `b`, immune to 23- and 25-hour days. */
export declare const calendarDayDiff: (a: Date, b: Date) => number;
/**
 * The first day of the week containing `d`, at midnight.
 *
 * `(getDay() - weekStartsOn + 7) % 7` days back. The tempting
 * `d - getDay() + weekStartsOn` sends a Sunday FORWARD into next week whenever
 * the week starts on Monday, because Sunday is 0.
 */
export declare function calendarWeekStart(d: Date, weekStartsOn?: Weekday): Date;
/**
 * The day columns of a time-grid view, each at local midnight.
 *
 * A work week is the week minus `nonWorkingDays`, so it need not be contiguous:
 * a Friday–Saturday weekend in a Monday-first week leaves Mon–Thu and Sun. A
 * week with no working days at all shows all seven, because an empty view is a
 * worse answer than an unfiltered one.
 */
export declare function eventCalendarDays(view: Exclude<EventCalendarView, "month" | "agenda">, anchor: Date, options?: EventCalendarOptions): Date[];
/**
 * The half-open interval a view shows, which is also what a caller should
 * fetch.
 *
 * For a month that is the whole six-week page, not the month: the leading and
 * trailing days are drawn, and a page whose edge days are empty because they
 * were never fetched reads as "nothing on", which is a lie.
 */
export declare function eventCalendarRange(view: EventCalendarView, anchor: Date, options?: EventCalendarOptions): CalendarRange;
/** Move the anchor by `delta` views. */
export declare function shiftEventCalendarAnchor(view: EventCalendarView, anchor: Date, delta: number, options?: EventCalendarOptions): Date;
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
export declare function monthGrid(anchor: Date, options?: EventCalendarOptions & {
    now?: Date;
}): MonthCell[][];
export declare function weekdayLabels(weekStartsOn?: Weekday, locale?: string, width?: "narrow" | "short" | "long"): string[];
/** "09:00" or "9:00 AM", as the locale writes the hour. */
export declare function formatHourLabel(hour: number, locale?: string): string;
/** A single time, "09:00" or "9:00 AM": the start of an event in a month cell. */
export declare function formatEventTime(d: Date, locale?: string): string;
/** "09:00 – 10:30"; the dates are named when the event crosses one. */
export declare function formatEventTimeRange(start: Date, end: Date, locale?: string): string;
/** The toolbar heading: "July 2026", "20 – 26 Jul 2026", "Tuesday 21 July 2026". */
export declare function eventCalendarTitle(view: EventCalendarView, anchor: Date, options?: EventCalendarOptions): string;
/**
 * An all-day event as whole dates: midnight to the midnight after its last day.
 *
 * DATE semantics. Times inside an all-day event mean nothing, an end equal to
 * the start is still one day (not zero), and an end part-way into a day
 * includes that day.
 */
export declare function normalizeAllDay(span: CalendarSpanInput): CalendarRange;
/**
 * Whether an event belongs in the all-day strip (and as a bar in the month)
 * rather than as a block in the time grid.
 *
 * All-day, or at least one CALENDAR day long, measured on the wall clock, so
 * midnight to midnight on a 23-hour day still counts. A 22:00–02:00 shift does
 * not: it is a timed event that the grid splits across midnight.
 */
export declare function isSpanning(span: CalendarSpanInput): boolean;
/** The whole days an event touches, as a half-open range of midnights. */
export declare function eventDayRange(span: CalendarSpanInput): CalendarRange;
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
export declare function segmentSpanning(spans: CalendarSpanInput[], days: Date[], options?: {
    maxSlots?: number;
}): {
    segments: SpanningSegment[];
    slotCount: number;
    hidden: number[];
};
/** Minutes since midnight on the wall clock. */
export declare const wallMinutes: (d: Date) => number;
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
export declare function layoutTimedDay(spans: CalendarSpanInput[], day: Date, options?: {
    minMinutes?: number;
}): TimedPlacement[];
/** Round to the nearest `step` minutes, kept inside one day. */
export declare function snapMinutes(minutes: number, step: number): number;
/** The instant `minutes` after midnight on `day`, by the wall clock. 1440 is the next midnight. */
export declare function minutesToDate(day: Date, minutes: number): Date;
/**
 * The event moved to start at `start`, keeping its length.
 *
 * A timed event keeps its elapsed duration, so a one-hour meeting moved across
 * a clock change is still an hour. An all-day event keeps its DAY count and
 * stays on midnights.
 */
export declare function moveSpan(span: CalendarSpanInput, start: Date): CalendarRange;
/** The event with its end moved to `end`, never shorter than `minMinutes`. */
export declare function resizeSpan(span: CalendarSpanInput, end: Date, minMinutes?: number): CalendarRange;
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
export declare function keyboardEditSpan(span: CalendarSpanInput, key: string, options: {
    shift: boolean;
    rtl: boolean;
    surface: "time" | "day";
    snap: number;
    weekRows?: boolean;
}): CalendarProposedSpan | null;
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
export declare function moveSlotCursor(cursor: SlotCursor, key: string, options: {
    shift: boolean;
    rtl: boolean;
    snap: number;
    columns: number;
}): SlotCursor;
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
export declare function agendaGroups(spans: CalendarSpanInput[], range: CalendarRange): AgendaGroup[];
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
export declare class RecurrenceError extends Error {
    constructor(message: string);
}
/** Parse an RRULE ("FREQ=WEEKLY;BYDAY=MO,WE", with or without the "RRULE:" prefix). */
export declare function parseRRule(text: string): RecurrenceRule;
/** Write a rule back as an RRULE value (no "RRULE:" prefix). */
export declare function formatRRule(rule: RecurrenceRule): string;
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
export declare function expandRecurrence(master: CalendarSpanInput, rule: RecurrenceRule | string, range: CalendarRange, options?: {
    exdates?: Date[];
    maxIterations?: number;
}): Occurrence[];

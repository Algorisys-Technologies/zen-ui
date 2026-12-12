/**
 * Layout maths for a resource-by-time grid — the arithmetic behind
 * PlanningCalendar, with no DOM and no framework in it.
 *
 * A planning calendar is four calculations wearing a component: which columns a
 * view shows, where an appointment sits along that axis, which appointments
 * collide and therefore need stacking, and where "now" is. Every one of them
 * fails silently when wrong — a block lands half a column left, an overlap hides
 * a meeting behind another, a bar for "now" sits at 3pm on a Tuesday you are not
 * looking at. None of it throws.
 *
 * It lives here rather than in a binding because four renderers must not each
 * re-derive it; that is how two calendars end up disagreeing about where a
 * 09:30 meeting starts. Pinned by scripts/check-planning.ts.
 *
 * TIME ZONES: everything is computed from the caller's `Date` objects in local
 * time, deliberately. A calendar that converted would have to be told which zone
 * to convert TO, and getting that wrong moves every appointment by hours without
 * anything looking broken. If your data is UTC, convert before you pass it.
 */
import { type Weekday } from "./event-calendar";
export type PlanningView = "day" | "week" | "month";
export interface PlanningColumn {
    /** Inclusive start of the column. */
    start: Date;
    /** Exclusive end. `end` of column n is `start` of column n+1, exactly. */
    end: Date;
    /** "09:00", "Mon 21", "21" — what the header shows. */
    label: string;
    /** Second line of the header: the weekday for a month view, "" otherwise. */
    sublabel: string;
    /** Saturday/Sunday in day-column views, or outside working hours in a day view. */
    nonWorking: boolean;
    /** Contains the reference "now". */
    today: boolean;
}
export interface PlanningRange {
    start: Date;
    /** Exclusive. */
    end: Date;
}
export interface PlanningAppointmentInput {
    start: Date;
    end: Date;
}
/** Where a block sits on the axis, as percentages of the whole range. */
export interface PlanningPlacement {
    /** 0–100, from the range start. */
    startPct: number;
    /** >0, never taking startPct+widthPct past 100. */
    widthPct: number;
    /** The appointment begins before the visible range and is cut at the left. */
    clippedStart: boolean;
    /** …and at the right. */
    clippedEnd: boolean;
}
/**
 * Monday by default, not Sunday.
 *
 * A week view whose first column is Sunday puts the weekend at both ends and
 * splits the working week in two, which is the one thing the view exists to show
 * whole. It is an explicit option (`weekStartsOn`, 0 = Sunday) rather than a
 * locale lookup: the alternative is a calendar whose columns move when the
 * browser language changes. Same option, same default, as EventCalendar.
 *
 * `(getDay() - weekStartsOn + 7) % 7` days back: the tempting
 * `d - getDay() + weekStartsOn` sends a Sunday FORWARD into next week whenever
 * the week starts on Monday, because Sunday is 0.
 */
export declare function startOfWeek(d: Date, weekStartsOn?: Weekday): Date;
export declare function startOfMonth(d: Date): Date;
/**
 * The half-open interval a view covers, normalised from any date inside it.
 *
 * Half-open — `end` is the first instant NOT shown — because the alternative is
 * 23:59:59.999 arithmetic, where an appointment ending exactly at midnight
 * belongs to two days and gets drawn twice.
 */
export declare function planningRange(view: PlanningView, anchor: Date, weekStartsOn?: Weekday): PlanningRange;
/** Move the anchor one view forward or back. `delta` is in views, not days. */
export declare function shiftPlanningAnchor(view: PlanningView, anchor: Date, delta: number, weekStartsOn?: Weekday): Date;
export interface PlanningColumnOptions {
    /** Hours per column in the day view. Default 1. */
    hourStep?: number;
    /** Inclusive first hour of the day view. Default 0. */
    dayStartHour?: number;
    /** Exclusive last hour of the day view. Default 24. */
    dayEndHour?: number;
    /** Marks columns outside it non-working in the day view. Default 9–18. */
    workingHours?: [number, number];
    /** Day indexes (0 = Sunday) that count as non-working. Default Sat + Sun. */
    nonWorkingDays?: number[];
    /** First day of a week view (0 = Sunday). Default 1, Monday. */
    weekStartsOn?: Weekday;
    /** What counts as "today". Defaults to the real clock. */
    now?: Date;
}
/**
 * The columns a view shows.
 *
 * A day view is hours; a week and a month are days. The month view is
 * deliberately NOT a 6×7 page grid: this is a resource-by-time chart, so a month
 * is one long axis of 28–31 columns that scrolls, and every row stays a single
 * timeline. Wrapping it into weeks would give each resource six separate rows
 * and lose the one comparison the component exists to make.
 */
export declare function planningColumns(view: PlanningView, anchor: Date, options?: PlanningColumnOptions): PlanningColumn[];
/** A heading for the whole range — what the toolbar shows between the arrows. */
export declare function planningRangeLabel(view: PlanningView, anchor: Date, weekStartsOn?: Weekday): string;
/**
 * Where a block sits on the axis, or `null` when it is not in view at all.
 *
 * Percentages rather than pixels, so the same numbers drive a 400px column and a
 * 2,000px one and nothing has to be measured or re-measured on resize.
 *
 * A zero-length appointment gets a real, if small, width. A block of 0% is
 * invisible and unclickable, which reads as data that did not load rather than a
 * milestone at 14:00.
 */
export declare function placeAppointment(appointment: PlanningAppointmentInput, range: PlanningRange, minWidthPct?: number): PlanningPlacement | null;
/**
 * Assign each appointment a lane so that overlapping ones stack instead of
 * hiding each other.
 *
 * Greedy by start time into the first lane whose last block has ended — the
 * standard interval-partitioning result, which uses exactly as many lanes as the
 * busiest instant needs. Returns one lane index per input, IN INPUT ORDER, plus
 * the total; the caller keys on its own ids and must not be handed a re-sorted
 * array it did not ask for.
 *
 * Touching is not overlapping: 10:00–11:00 and 11:00–12:00 share a lane. Half-
 * open again, and the reason a back-to-back day does not stack into a staircase.
 */
export declare function layoutLanes(appointments: PlanningAppointmentInput[]): {
    lanes: number[];
    laneCount: number;
};
/**
 * Where "now" sits in the range, as a percentage, or `null` when it is outside.
 *
 * Null rather than a clamped 0 or 100: a line pinned to the left edge of next
 * week reads as "it is Monday morning", which is a worse answer than no line.
 */
export declare function nowPct(range: PlanningRange, now?: Date): number | null;
/** "09:00 – 10:30", for an appointment's accessible name and tooltip. */
export declare function formatTimeRange(start: Date, end: Date): string;
/**
 * The span the time axis actually draws: the first column's start to the last
 * column's end.
 *
 * Not `planningRange`. A day view trimmed to 08:00–20:00 draws twelve columns,
 * and placing blocks against the whole 24-hour range would put 09:00 a third of
 * the way across a grid whose left edge says 08:00. For a week or a month the
 * two are the same. Falls back to the view's range when there are no columns
 * (a day view whose start hour is not before its end hour).
 */
export declare function planningAxis(columns: PlanningColumn[], fallback: PlanningRange): PlanningRange;
export interface PlanningMoveOptions {
    view: PlanningView;
    /** Minutes a move snaps to in the day view. Default 15. Week and month move whole days. */
    snapMinutes?: number;
}
/**
 * The same appointment `days` calendar days later (or earlier), keeping its
 * wall-clock start and end.
 *
 * Calendar days, not 24-hour steps: a 10:00 meeting moved across a clock change
 * is still at 10:00, and an all-day project ending at 23:59 still ends at 23:59.
 */
export declare function moveAppointmentByDays(appointment: PlanningAppointmentInput, days: number): PlanningAppointmentInput;
/**
 * Move by `deltaMs` of elapsed time and snap the START to the wall-clock grid
 * of `snap` minutes, keeping the duration.
 *
 * Snapping the start rather than the delta is what lands a dragged 10:07
 * meeting on 10:15 instead of on 10:22.
 */
export declare function moveAppointmentInDay(appointment: PlanningAppointmentInput, deltaMs: number, snap: number): PlanningAppointmentInput;
/**
 * Where a pointer drag proposes the appointment goes: grabbed at `from`,
 * released over `to` (both instants on the axis).
 *
 * Week and month move by whole calendar days between the two, so a project
 * dragged from Monday to Thursday keeps its times. The day view moves by the
 * elapsed time and snaps.
 */
export declare function planningPointerMove(appointment: PlanningAppointmentInput, from: Date, to: Date, options: PlanningMoveOptions): PlanningAppointmentInput;
/**
 * What Alt+ArrowLeft / Alt+ArrowRight propose for a focused appointment: one
 * day in a week or month, `snapMinutes` in a day. Left and Right swap under RTL,
 * where the later time is drawn on the left. Anything else returns null; rows
 * (Up / Down) are the component's business, since only it knows the row order.
 */
export declare function planningKeyboardMove(appointment: PlanningAppointmentInput, key: string, options: PlanningMoveOptions & {
    rtl: boolean;
}): PlanningAppointmentInput | null;
/**
 * The instant under a pointer at `fraction` (0–1) across the axis, measured
 * from its START edge: the caller flips it under RTL. Clamped to the axis, so a
 * drag past either end lands on the edge instead of in a week nobody sees.
 */
export declare function planningTimeAt(axis: PlanningRange, fraction: number): Date;

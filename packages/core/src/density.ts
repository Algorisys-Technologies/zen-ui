/**
 * Component density — the opt-in `density` prop on the schedules,
 * PlanningCalendar, SpreadsheetGrid and Tree.
 *
 *   bun run check:density
 *
 * The same three names as the `data-density` tokens (tokens.css). This is a
 * PROP rather than a reading of that attribute on purpose: these components
 * never followed data-density, and starting to would reflow every app that
 * already sets data-density="touch" for its controls. A prop changes only the
 * component it is set on.
 *
 * "comfortable" is the default and is exactly the size each component always
 * drew. "touch" reaches 48px targets, like data-density="touch" for controls.
 * An explicit size (rowHeight, laneHeight) wins over density. The classes for
 * SpreadsheetGrid and Tree live in variants.ts, which Uno scans.
 */

export type Density = "compact" | "comfortable" | "touch";
export const DENSITIES: readonly Density[] = ["compact", "comfortable", "touch"];

const SCHEDULE_ROW: Record<Density, number> = { compact: 28, comfortable: 36, touch: 48 };
const GANTT_BAR: Record<Density, number> = { compact: 14, comfortable: 18, touch: 32 };
const LANE_BAR: Record<Density, number> = { compact: 12, comfortable: 16, touch: 32 };
// A calendar block is its lane less 6px: touch's 54 makes a 48px block.
const CALENDAR_LANE: Record<Density, number> = { compact: 24, comfortable: 30, touch: 54 };
// EventCalendar: one hour of the time grid, and one row of a month cell or the
// all-day strip. Touch's row is 44, the smallest target WCAG's AAA level allows,
// rather than 48: a month cell must still fit several of them.
const EVENT_HOUR: Record<Density, number> = { compact: 36, comfortable: 48, touch: 64 };
const EVENT_ROW: Record<Density, number> = { compact: 20, comfortable: 24, touch: 44 };

/** A Gantt row, or ProductionSchedule's least row height. */
export const scheduleRowPx = (density: Density = "comfortable", explicit?: number): number =>
  explicit ?? SCHEDULE_ROW[density];
/** A Gantt bar's height. */
export const ganttBarPx = (density: Density = "comfortable"): number => GANTT_BAR[density];
/** One lane's bar in ProductionSchedule. */
export const laneBarPx = (density: Density = "comfortable"): number => LANE_BAR[density];
/** A PlanningCalendar lane. */
export const calendarLanePx = (density: Density = "comfortable", explicit?: number): number =>
  explicit ?? CALENDAR_LANE[density];
/** One hour of EventCalendar's time grid. */
export const eventHourPx = (density: Density = "comfortable", explicit?: number): number =>
  explicit ?? EVENT_HOUR[density];
/** One event row in an EventCalendar month cell or all-day strip. */
export const eventRowPx = (density: Density = "comfortable"): number => EVENT_ROW[density];

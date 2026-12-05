import * as React from "react";
import { type CalendarContext } from "./event-calendar-model";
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
export declare function CalendarTimeGrid({ cal }: {
    cal: CalendarContext;
}): React.JSX.Element;
//# sourceMappingURL=event-calendar-time-grid.d.ts.map
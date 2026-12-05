import * as React from "react";
import { type CalendarContext } from "./event-calendar-model";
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
export declare function CalendarMonth({ cal }: {
    cal: CalendarContext;
}): React.JSX.Element;
//# sourceMappingURL=event-calendar-month.d.ts.map
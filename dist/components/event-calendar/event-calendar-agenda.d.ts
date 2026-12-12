import * as React from "react";
import { type AgendaItem } from "../../_core/event-calendar";
import { type CalendarContext, type CalendarEvent } from "./event-calendar-model";
/** One day's events as a list: the agenda's rows, and the month's "+N more" panel. */
export declare function CalendarDayList({ cal, events, items }: {
    cal: CalendarContext;
    events: CalendarEvent[];
    items: AgendaItem[];
}): React.JSX.Element;
export declare function CalendarAgenda({ cal }: {
    cal: CalendarContext;
}): React.JSX.Element;
//# sourceMappingURL=event-calendar-agenda.d.ts.map
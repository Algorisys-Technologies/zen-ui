import * as React from "react";
import { type CalendarContext, type CalendarEvent, type CalendarEventVariant } from "./event-calendar-model";
export interface CalendarEventItemProps {
    cal: CalendarContext;
    event: CalendarEvent;
    variant: CalendarEventVariant;
    /** Where it can be dragged: "time" in a time grid, "day" in a month or the all-day strip, none in lists. */
    surface?: "time" | "day";
    /** The month, where Up and Down move by a week. */
    weekRows?: boolean;
    /** Not tall enough for a second line. */
    compact?: boolean;
    continuesBefore?: boolean;
    continuesAfter?: boolean;
    /** Offer a resize handle (at the bottom in a time grid, at the inline end of an all-day bar). */
    resizable?: boolean;
    className?: string;
    style?: React.CSSProperties;
}
/**
 * One event, in any view: its box, the task checkbox beside the event button
 * (never inside it: a control inside a button is not reachable and not
 * announced), the content, and the resize handle.
 */
export declare function CalendarEventItem({ cal, event, variant, surface, weekRows, compact, continuesBefore, continuesAfter, resizable, className, style, }: CalendarEventItemProps): React.JSX.Element;
//# sourceMappingURL=event-calendar-item.d.ts.map
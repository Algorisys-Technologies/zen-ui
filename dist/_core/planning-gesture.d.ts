import { type PlanningAppointmentInput, type PlanningRange, type PlanningView } from "./planning";
export interface PlanningProposedMove {
    start: Date;
    end: Date;
    /** The row it would land in: the one it started in unless row changes are allowed. */
    rowId: string;
}
export interface PlanningGestureOptions {
    /** The pointerdown that starts it. Ignored unless it is the primary button. */
    event: PointerEvent;
    /** The pressed element, which takes pointer capture. Default: the event's currentTarget. */
    target?: Element;
    /** Hit-testing is limited to this element, so two calendars cannot steal each other's drags. */
    root: HTMLElement;
    /** What the time lanes draw, start edge to end edge (planningAxis). */
    axis: PlanningRange;
    view: PlanningView;
    /** Minutes a day-view move snaps to. */
    snapMinutes: number;
    appointment: PlanningAppointmentInput;
    /** The row the appointment is in. */
    rowId: string;
    /** Whether the drag may land in another row. */
    allowRowChange: boolean;
    /** Scrolled sideways while the pointer is near its start or end edge. */
    scroller?: HTMLElement | null;
    onPreview: (move: PlanningProposedMove | null) => void;
    onCommit: (move: PlanningProposedMove) => void;
}
/** Start a move from a pointerdown. Returns false when it did not start (wrong button, not over a lane). */
export declare function startPlanningGesture(options: PlanningGestureOptions): boolean;

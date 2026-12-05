/**
 * The pointer half of EventCalendar's editing: dragging an event to move it,
 * dragging its end to resize it, and dragging across empty time to select a
 * slot. Plain DOM, so every binding wires the same gesture instead of
 * re-deriving one (they would drift on the threshold, the snapping and the
 * click that follows a drag, and none of those drifts throws).
 *
 * It PROPOSES. `onPreview` is called with the span the gesture would produce
 * while it runs, and `onCommit` once on release. Nothing here touches an event:
 * the binding draws the preview and hands the commit to the caller, who decides
 * whether anything moves.
 *
 * Hit-testing goes through the DOM, not through stored geometry. A time column
 * is any element with `data-cal-col="YYYY-MM-DD"`, a day cell any element with
 * `data-cal-cell="YYYY-MM-DD"`. Reading the element under the pointer on every
 * move makes RTL, page scroll, the grid's own scroll and a resize during the
 * drag all correct for free; measuring once at pointerdown gets all four wrong.
 * The binding must keep its preview ghost `pointer-events: none`, or the ghost
 * becomes the element under the pointer.
 *
 * TOUCH starts on a long press: hold still for LONG_PRESS_MS and the gesture
 * begins; move first and it is a scroll, which is what a finger on a calendar
 * usually means. Once it has begun, a non-passive touchmove listener stops the
 * page from panning for that gesture only, and the long-press context menu is
 * suppressed. A tap is unchanged: it selects a slot or opens an event.
 */
import { type CalendarProposedSpan, type CalendarSpanInput } from "./event-calendar";
export type CalendarGestureKind = "move" | "resize" | "select";
export type CalendarGestureSurface = "time" | "day";
export interface CalendarGestureOptions {
    /** The pointerdown that starts it. Ignored unless it is the primary button. */
    event: PointerEvent;
    /**
     * The element that was pressed, which takes pointer capture. Default: the
     * event's currentTarget. React must pass it: its synthetic event's native
     * currentTarget is React's root, not the element.
     */
    target?: Element;
    /** Hit-testing is limited to this element, so two calendars on a page cannot steal each other's drags. */
    root: HTMLElement;
    kind: CalendarGestureKind;
    /** "time": columns with minutes (`data-cal-col`). "day": whole days (`data-cal-cell`). */
    surface: CalendarGestureSurface;
    /** The event being moved or resized. Not used for "select". */
    span?: CalendarSpanInput;
    /** Minutes to snap to on a time surface. */
    snap: number;
    /** Length of the slot a plain click selects on a time surface. */
    newEventMinutes: number;
    /** Scrolled while the pointer is near its top or bottom edge. */
    scroller?: HTMLElement | null;
    onPreview: (span: CalendarProposedSpan | null) => void;
    onCommit: (span: CalendarProposedSpan) => void;
    /** A press and release that never moved past the threshold. */
    onClick?: (span: CalendarProposedSpan | null) => void;
}
/** How long a finger must rest before a touch becomes a drag. */
export declare const LONG_PRESS_MS = 450;
/** "2026-07-21", the value of `data-cal-col` / `data-cal-cell`. */
export declare function calendarDayKey(d: Date): string;
export declare function parseCalendarDayKey(key: string): Date | null;
/** Start a gesture from a pointerdown. Returns false when it did not start (wrong button, nothing under the pointer). */
export declare function startCalendarGesture(options: CalendarGestureOptions): boolean;
/**
 * Put focus back on an event after the caller re-rendered it. `part` is the
 * control inside the event that had focus: its button, or a task's checkbox.
 *
 * It checks WHICH event holds focus, not just that something in the calendar
 * does: list items update in place, so after a move the focused element can be
 * showing a different event. It retries for a few frames because a caller may
 * pass the new `events` back a little later than the same tick.
 */
export declare function refocusCalendarEvent(root: HTMLElement | undefined, id: string, part?: "main" | "checkbox"): void;

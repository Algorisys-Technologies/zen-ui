/**
 * When a keyboard move should take the view with it — for PlanningCalendar and
 * EventCalendar alike.
 *
 * Alt+arrow on an item at the edge of the view proposes a time outside it. The
 * calendars used to move the view to the proposal AT ONCE. But they only
 * propose: the caller may confirm, refuse, or ask first. A refused move left
 * the user looking at a week the item never went to (measured in a CRM with a
 * confirm dialog: Cancel, and the view was a week away from the project).
 *
 * So the view follows the item only once the caller has APPLIED the move,
 * which is visible the only way the calendar can see it: the item's start in
 * the next `rows` / `events` is no longer where it was when the move was
 * proposed. It then follows to where the item ACTUALLY is, which may differ
 * from the proposal if the caller adjusted it (a server snapping to a slot).
 *
 * Pure, so four renderers make the same call. Pinned by scripts/check-planning.ts.
 */

/** A keyboard move proposed and not yet seen applied. */
export interface PendingFollow {
  id: string;
  /** The item's start, in ms, when the move was proposed. */
  from: number;
}

export interface CalendarFollowRange {
  start: Date;
  /** Exclusive. */
  end: Date;
}

export interface CalendarFollowDecision {
  /** The move has been applied (or can no longer be): forget the pending follow. */
  done: boolean;
  /** Move the view here. Null: stay — not applied yet, or applied inside the view. */
  date: Date | null;
}

export function calendarFollow(
  pending: PendingFollow,
  items: readonly { id: string; start: Date }[],
  range: CalendarFollowRange,
): CalendarFollowDecision {
  const item = items.find((i) => i.id === pending.id);
  // Gone (deleted, or filtered out): there is nothing to follow, now or later.
  if (!item) return { done: true, date: null };
  const at = item.start.getTime();
  // Still where it was: not applied yet. A confirm dialog may still be open.
  if (at === pending.from) return { done: false, date: null };
  const outside = at < range.start.getTime() || at >= range.end.getTime();
  return { done: true, date: outside ? item.start : null };
}

# Editing in the calendars: what your app and server provide

`PlanningCalendar` and `EventCalendar` can move, resize and create items. They
**propose** each change and never apply it. Nothing on screen changes until
your app passes new `rows` or `events` back. Your app and your server decide
whether a change is allowed, save it, and undo it if the save fails.

This guide covers the part that is yours. It was written while moving a
production CRM onto these components, and each trap below happened there.

Examples are in Solid. React, vanilla and web components take the same props
(vanilla: `appointmentClass` and `update({ rows })`; web components: listen
for `zen-appointment-change` or `zen-event-change` and set `el.rows` or
`el.events`).

## Who does what

| | zen-ui | Your app | Your server |
|---|---|---|---|
| Drag, long-press, Alt+arrow keys | ✓ | | |
| The ghost, snapping, keeping the duration | ✓ | | |
| Is this change allowed for this user? | asks you (`canEdit…`) | decides | **enforces** |
| Confirm dialog | | ✓ | |
| Saving | | calls the API | an endpoint per kind of change |
| Showing the save in progress | draws `busy` | sets `busy` | |
| Undoing a failed save | | puts the old `rows` back | returns an error |
| Clashes (double-booking, stage rules) | | | decides and rejects |

Hiding a control is not security. `canEditAppointment` or `canEditEvent` keeps
a user from *starting* a change. The server must still check every request
against the same rule.

## The endpoints you need

Turn on only what your server supports. A calendar with no change handler is
read-only, and a user cannot start something that cannot be saved.

| You pass | The user can | Your server needs |
|---|---|---|
| `PlanningCalendar` `onAppointmentChange` | move an item in time | an update of the item's start and end |
| …with `allowRowChange` | move an item to another row | an update of whatever the row *means*. See [Rows](#moving-to-another-row) |
| `EventCalendar` `onEventChange` | move and resize events | an update of start, end and all-day |
| `EventCalendar` `onSlotSelect` | drag across empty time | usually nothing yet: open your "new event" form with the time filled in |
| `EventCalendar` `onTaskToggle` | tick a task | an update of done or not done |

## The save loop

Each change is one round trip: propose, confirm if you want, mark busy, save,
then either clear busy or undo.

```tsx
const [rows, setRows] = createSignal(initialRows);

<PlanningCalendar
  rows={rows()}
  canEditAppointment={(a, row) => user().can("move", a)}   // same rule the server checks
  onAppointmentChange={async ({ appointment, toRow, start, end }) => {
    if (!(await confirm(`Move "${appointment.title}"?`))) return;
    const before = rows();
    // Optimistic: draw it moved and busy at once.
    setRows(moveIn(before, appointment.id, toRow.id, start, end, { busy: true }));
    const ok = await api.reschedule(appointment.id, start, end);
    // Clear busy, or put everything back exactly as it was.
    setRows(ok ? setBusy(rows(), appointment.id, false) : before);
    if (!ok) toast.error("Couldn't move it");
  }}
/>
```

- **Set `busy` while the save is in flight.** The block is dimmed, announced as
  busy, and cannot be moved again, so a quick second drag cannot race the
  first save.
- **Undo by restoring the rows you had,** not by applying the opposite move.
  The server may have changed other fields in the meantime.
- **Fetch errors count as failures.** If your API client can throw on a network
  error, catch it and take the same undo path. Otherwise the block stays busy
  forever.

## Keyboard moves fire one proposal per key press

Alt+Right moves an item one day, or one `snapMinutes` step in a day view, and
proposes at once. Pressing it five times gives five proposals. If you confirm
each change with a dialog, that is five dialogs. Choose one of these:

- Keep the dialog for every proposal. It is simple and explicit.
- Apply keyboard moves without a dialog and keep the dialog for drags.
  `PlanningCalendar`'s change tells you which it is:
  `source: "keyboard" | "pointer"`. `EventCalendar`'s change does not say yet.
  It has `kind: "move" | "resize"`, but no `source`.

When a keyboard move goes past the edge of the view, the view follows the item
**only once you apply the move**, which the calendar sees as the item's start
changing in the next `rows` or `events`. It goes to where the item actually is,
even if you adjusted the time. If you refuse the move, or the user cancels your
dialog, the view stays where it was. If the user navigates first, the pending
follow is dropped, so an old move never pulls the view away later. (Fixed in
the release after solid 13.11.2, react 14.0.1, vanilla 13.11.1 and
web-components 13.12.1. Before it, the view moved as soon as the move was
proposed.)

## Items stored as dates, not times

Projects, tasks and leave are often stored as dates and drawn from 00:00 on the
first day to 23:59:59.999 on the last. A move in the day view snaps to minutes.
Drag such an item an hour later, and its *end* crosses midnight while its
start stays on the same day.

Do not compare the proposed start and end with the stored ones separately. If
you do, that one-hour drag stretches the item by a day. Instead, work out how
many calendar days the **start** moved, and shift **both** stored dates by that
amount. Zero days means no move:

```ts
// Calendar days, not 24-hour steps, so a 23- or 25-hour daylight-saving day
// still counts as one day.
const calendarDayDiff = (a: Date, b: Date) =>
  Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000,
  );
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function rescheduleDates(proposed: { start: Date }, stored: { start: Date; end: Date }) {
  const days = calendarDayDiff(stored.start, proposed.start);
  if (days === 0) return null;                                  // no dialog, no save
  return { start: addDays(stored.start, days), end: addDays(stored.end, days) };
}
```

If date-only items should never move by less than a day, you can also offer
only `views={["week", "month"]}`.

## Moving to another row

`allowRowChange` lets a drag (or Alt+Up / Alt+Down) land in another row. The
proposal's `toRow` then differs from `row`. What that means depends entirely
on what your rows are:

| Rows are | Moving between rows means | Advice |
|---|---|---|
| A status or stage | change the status | Often useful. Use the same endpoint and stage rules as your kanban board |
| People | reassign the work | A real decision: notifications, workload, permissions. Consider a form instead |
| Rooms or machines | rebook the resource | Fine if the server checks capacity and clashes |
| Groups or teams | change who can see the item | Usually too much for a drag. Leave it off |
| The items themselves (one row per item) | nothing | Never turn it on |

You can switch it per grouping:
`allowRowChange={groupBy() === "status"}`.

## Rows that depend on the visible range or a filter

If you load rows per month, or a "Group by" or filter decides them, an empty
calendar is not a dead end. The user needs Previous, Next and your controls to
get back. Pass your controls in `toolbarActions` (needs solid 13.11.2, react
14.0.1, vanilla 13.11.1, web-components 13.12.1 or later). The toolbar then
stays when there are no rows. Before those versions it disappeared with the
rows, and took your Group by switch with it.

## Clashes

zen-ui reports what the user asked for and never refuses a move on the
server's behalf. Double-bookings, working-hour limits and stage rules belong in
the server. Reject the request there, and let the save loop above undo it. If
you want to block a move before it starts, use `canEditAppointment` or
`canEditEvent`. They decide whether an item can be moved at all, not where it
can go.

## Times and time zones

The calendars use your `Date` objects in the browser's local time and never
convert them. If your API sends UTC, convert it before passing it in, and
convert proposals back before saving.

## Checklist

- [ ] A change handler is passed only where the server can save that kind of change.
- [ ] `canEdit…` matches the server's permission rule, and the server enforces it too.
- [ ] `busy` is set during the save and cleared after it, including after a failure or a network error.
- [ ] A failed save restores the previous `rows` or `events` and tells the user.
- [ ] Date-only items shift both dates by the start's change in days.
- [ ] `allowRowChange` is on only for groupings where a row change means something you can save.
- [ ] Controls that decide the rows are in `toolbarActions`, on a version that keeps them visible.
- [ ] You have decided what keyboard moves do with your confirm dialog.

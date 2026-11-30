# EventCalendar — scope

Status: **shipped in solid 13.9.0 (2026-11-30)**, phases 1 and 2 plus the RRULE expansion and tasks. `RecurrencePicker` and `ReminderPicker` are not built yet. React, vanilla and web-components follow.

## The gap

zen-ui can show time three ways, and none of them is a personal calendar:

- `PlanningCalendar` puts resources in rows and time along one axis. Its month
  view is deliberately one axis of 28–31 columns, not a page (`todo.md:1481`).
  It is also read-only.
- `Calendar` is a date picker. Its cells cannot hold events.
- `Gantt` and `ProductionSchedule` are for projects and shop floors.

The missing piece is the Google / Outlook calendar that one person or one team
uses. It has a **month page** with events in the cells and a **day/week time
grid** with hours running down the side. The Fiori gap analysis lists it as
`SinglePlanningCalendar` (`docs/fiori-gap-analysis.md:203`).

## What zen-ui owns, and what the app owns

This is the main decision. It follows the line `ProductionSchedule` already
draws in `packages/core/src/reschedule.ts`: **the component proposes, the
caller applies.**

| zen-ui (rendering + maths) | The app (one-erp etc.) |
|---|---|
| Month, week, work-week, day and agenda views | Storing events and tasks |
| Laying out overlapping events, splitting multi-day bars across weeks | Syncing (Google, CalDAV, Exchange) |
| Selecting a slot: "the user wants an event from 10:00 to 11:30" | The create/edit dialog (built from `Dialog` + `DateTimePicker` + `Select`, shown as a demo recipe) |
| Move and resize, emitted as a **proposal** | Accepting the proposal, conflict policy, undo, permissions |
| Expanding recurrence for the visible range (core helper, optional) | Storing recurrence rules and exceptions; "this / this and following / all" edits |
| Showing that an event has a reminder (bell + "10 min before") | **Firing** reminders: scheduling, push, service worker, email |
| Tasks: a due-date chip with a checkbox, `onTaskToggle` | Task storage, assignment, completion rules |

Reminders are where people expect the most and where a UI library can do the
least. A reminder that fires needs a clock running when the page is closed,
which means a server or a service worker. zen-ui can render one and
`ReminderPicker` could pick one (see Phase 3); it cannot deliver one.

## API sketch (React is the API reference; Solid is built first)

```tsx
<EventCalendar
  events={events}                 // CalendarEvent[], already expanded
  view="week"                     // "month" | "week" | "workWeek" | "day" | "agenda"
  onViewChange={setView}
  date={anchor}
  onDateChange={setAnchor}
  weekStartsOn={1}                // 0–6; default from locale, else Monday
  dayStartHour={7}                // first hour scrolled into view, not a clip
  workingHours={{ start: 9, end: 18 }}
  now={new Date()}
  onEventClick={(event) => …}
  onSlotSelect={({ start, end, allDay }) => openCreateDialog(start, end)}
  // Phase 2. Leave it out and the calendar stays read-only, like ProductionSchedule.
  onEventChange={(proposal) => …} // { event, start, end, kind: "move" | "resize" }
  canEditEvent={(event) => !event.readOnly}
  // Phase 3
  onTaskToggle={(task, done) => …}
  renderEvent={(event) => …}      // escape hatch for the event block's content
  density="comfortable"
/>

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;                      // exclusive, as in planning.ts
  allDay?: boolean;
  state?: "default" | "info" | "success" | "warning" | "error"; // same tokens as PlanningCalendar
  calendarId?: string;            // for a legend or filtering; colour comes from the caller's map
  location?: string;
  reminders?: number[];           // minutes before; only rendered
  recurring?: boolean;            // only shows the ⟳ mark; expansion happens before this
  kind?: "event" | "task";
  done?: boolean;                 // tasks
  readOnly?: boolean;
}
```

The name is `EventCalendar`; nothing in any binding or doc uses it.
`SinglePlanningCalendar` is Fiori's name, and a consumer reaching for "a calendar
with events" will not look for it.

## Phases. Each one is a minor release, additive only.

### Phase 1: read + select (solid 13.9.0)

Views:

- **Month.** A 6×7 page. Multi-day and all-day events become bars split at
  week boundaries. Timed events become one-line chips. When a cell overflows it
  shows a "+N more" button that opens a `Popover` listing the day.
- **Week, work week and day.** An all-day strip on top. Below it, an hour grid
  in which overlapping events are placed side by side as columns, like Google
  does. That is a **different algorithm** from PlanningCalendar's stacked
  lanes. Also a now line and shaded non-working hours.
- **Agenda.** A grouped list of days with an empty state. This view is also the
  accessible fallback for everything else.
- Toolbar: today, prev/next and a view switcher. Reuse PlanningCalendar's, or
  pull it out so both share it.
- `onEventClick`, plus `onSlotSelect` by click or by dragging across empty
  time. The keyboard gets a way to do the same: Enter on a focused slot, and
  Shift+arrow to extend.
- Keyboard: one tab stop and APG grid navigation, the model `schedule-grid.tsx`
  already uses. Events are reachable as focusable items within a cell.
- RTL, `density`, and i18n strings through `messages.ts`.

The new core module is `packages/core/src/event-calendar.ts`, pinned by
`scripts/check-event-calendar.ts` in `bun run check`. It should reuse
`startOfWeek` / `startOfMonth` / `nowPct` from `planning.ts` (after fixing
`startOfWeek`, which is hard-coded to Monday) and add:

- `monthGrid(anchor, weekStartsOn)`: always 42 cells, flagged as outside the
  month or today.
- `segmentMultiDay(events, weekRows)`: bars cut at week edges, with "continues"
  flags and row slots so bars do not collide.
- `layoutDayColumns(events, day)`: overlap clusters, column index and column
  span (an event widens into free columns to its right).
- `snapToSlot(date, minutes)`, and `slotFromPoint` maths kept free of the DOM.

These are the cases the check must pin. Every one of them fails silently:

- DST days that are 23 h and 25 h long. An hour grid assumes 24, and a block
  lands an hour off after the change.
- An event ending at midnight must not draw a sliver on the next day. That
  needs the half-open rule `planning.ts` already uses.
- All-day events use **date** semantics. An all-day event "on the 5th" built in
  UTC lands on the 4th west of Greenwich. Say so in the docs and normalise to
  the local date.
- Zero-length events and tasks still need a visible block, so give them a
  minimum height.
- `weekStartsOn` = 0 vs 1 at the month's first and last rows. See the existing
  Sunday trap in `todo.md:1494`.
- 31 Jan + 1 month must not overflow into March (also known).
- Overlap clusters are transitive: A overlaps B and B overlaps C, but A does not
  overlap C. All three still share a column width.

Time zones work the same as `planning.ts`: the caller's `Date`s are read in
local time and nothing is converted.

### Phase 2: move and resize (solid 13.10.0)

- Drag to move, including from one day to another and from the all-day strip
  to a timed slot. Drag the bottom edge to resize. Snapping is 15 minutes by
  default.
- The result is a **proposal**, never a mutation. The caller hands back a new
  `events` array or does not. This copies `reschedule.ts`'s three rules: it
  proposes and never applies, the proposal says exactly what will be persisted,
  and conflicts are reported but never enforced.
- A keyboard way to do the same is required, not optional: a grab mode, arrows
  to move, Shift+arrows to resize, Enter to commit and Esc to cancel, with each
  step announced through a live region.
- Pointer work reuses what ProductionSchedule's drag already settled: pointer
  capture, a ghost block, and auto-scroll near the edges.

### Phase 3: recurrence, tasks, reminder field (solid 13.11.0)

- `expandRecurrence(rule, range)` in core. It takes an **RRULE subset**: FREQ
  DAILY/WEEKLY/MONTHLY/YEARLY, INTERVAL, BYDAY (including "2nd Tuesday"),
  BYMONTHDAY, COUNT, UNTIL, plus EXDATE. It is optional, and callers with
  `rrule` or a server that expands can ignore it. Building our own instead of
  depending on `rrule.js` is a bundle-budget call (see
  [schedule-bundle-at-budget]); check that with `check:size` before deciding.
- `RecurrencePicker`: a form field for "Every 2 weeks on Mon, Wed, until …"
  that produces an RRULE string and reads it back. Most of the value of
  recurrence for a consumer is here.
- `ReminderPicker`: a small multi-select field ("10 min before", "1 day
  before", custom) that produces `number[]`.
- Tasks render as checkbox chips. Timed tasks sit in the grid and undated ones
  do not appear. `onTaskToggle` proposes like everything else.

### Explicitly out of scope

Sync with Google, CalDAV or Exchange. Delivering notifications. Attendees and
RSVP. Showing several time zones side by side. Resource booking (that is
PlanningCalendar). A year view. Printing.

## Verification (beyond `bun run check`)

- **`check:calendar-dom`**, modelled on `check:schedule-dom`. It has a binding
  argument and NOT PORTED counts as neither pass nor failure. It asserts: one
  tab stop per calendar, no page-level horizontal scroll, month cells of equal
  height, side-by-side events that do not overlap, the now line inside the
  today column, and RTL. **It reports the number of events examined**, because
  an overlap check that finds no events passes.
- `visual-check` on `/event-calendar` in every binding.
- `check:size`: a new `EventCalendar` budget entry. Measure it, then set it. Do
  not borrow the schedule budget.
- Route snapshots are not needed. Nothing that exists changes, except
  `startOfWeek` gaining an optional parameter (re-run `check-planning`).

## Build order and parity

Solid first. Each phase ships in Solid, then gets a `port-queue.mjs` entry
listing React, vanilla and web-components, and is ported one binding at a time.
The vanilla/WC API is data-driven by nature (`events` is already an array), so
the main cost of the port is the renderer. WC has the known JSON-has-no-Date
problem (`todo.md:1499`), so attributes take ISO strings and properties take
`Date`, the same as PlanningCalendar.

## Size, relative to things already shipped

| Phase | Comparable to | Notes |
|---|---|---|
| 1 | Bigger than PlanningCalendar (~375 lines Solid + 335 core) | Three layouts plus agenda, and the month segmentation is new maths |
| 2 | ProductionSchedule's drag work | The prior art exists; keyboard grab mode is the expensive part |
| 3 | Two form fields + one core module | `RecurrencePicker` UX is where the time goes, not the expansion |

## Decisions to make before Phase 1 starts

1. **The name.** `EventCalendar` (recommended) or `SinglePlanningCalendar`.
2. **Does one-erp need this, and which phase first?** If the ERP needs
   drag-to-reschedule before recurrence, Phases 2 and 3 can swap places.
3. **Should slot selection by drag go in Phase 1 or wait for Phase 2?**
   Recommended: Phase 1. It is the create flow, and without it the calendar is
   only a report.
4. **Recurrence: our own subset, or `rrule` as an optional peer?**
   Recommended: our own subset, decided by a `check:size` measurement.

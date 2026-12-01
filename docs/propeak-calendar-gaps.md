# Calendars: why propeak-omniflow forked them, and what zen-ui needs

Reviewed 2026-12-01 against propeak-omniflow (`webapp/`) and zen-ui `dev`
(solid 13.10.1). The CRM installs `@algorisys/zen-ui-solid` from the dev
tarball, but its `node_modules` holds **12.8.4**. It also vendors zen-ui
*source* into `src/components/zen/`, because the dist once failed under SSR.
Its `app.config.ts` now says `ssr: false`, so that reason may no longer
apply. Recheck before keeping the vendored folder.

## The four files (corrected paths)

All of them are under `webapp/src/components/`:

| Screen | File | Built on |
|---|---|---|
| Projects calendar | `projects/calendar-view.tsx` (754 lines) | the local PlanningCalendar fork |
| Tasks calendar | `project-tasks/task-calendar.tsx` (916) | the local PlanningCalendar fork |
| Meetings calendar | `activity-calendar.tsx` (222) | a hand-built month/week/day grid, `~/lib/calendar-grid.ts` |
| Shared | `zen/planning-calendar.tsx` (584) | a copy of zen-ui's Solid PlanningCalendar with local changes |

## Why zen-ui could not be used as is

### Projects and Tasks: the PlanningCalendar fork

The two screens share one pattern. Rows are a grouping the user picks
(status, assignee, group or project; for tasks: status, assignee, priority or
task). Bars span start to due date. Dragging a bar to a day reschedules it
after a confirm dialog. Saving is optimistic and rolls back on failure. These
are the fork's additions, and why it needed each one:

1. **Rescheduling by drag: the main reason.** zen-ui's PlanningCalendar does
   not edit, by design (its doc comment: "no drag-to-move … `onAppointmentClick`
   hands you the appointment and you open your own editor"). The fork adds
   `draggable`, `onDragStart` and `onDragEnd` per appointment, plus
   `onColumnDrop`, `onColumnDragOver`, `onColumnDragLeave` and
   `dragOverColumnIndex` on the grid. The fork's version is weak in ways a zen-ui
   version must not be:
   - The **drop target is only the header cell**: the row lanes are
     `pointer-events-none`, so dropping a bar on its own row does nothing.
   - It uses HTML5 drag and drop, so **touch and keyboard users cannot move
     anything**.
   - Duration is preserved in caller code, written twice: the projects screen
     counts whole days, the tasks screen keeps milliseconds.
   - You **cannot move a bar to another row**, so dragging cannot reassign a
     task.
2. **Controls in the toolbar.** Both screens put a Group-by switcher and a
   count there through `headerExtra`. zen-ui's PlanningCalendar has only
   `hideToolbar`. EventCalendar already has this slot as `toolbarActions`.
3. **Marks on a bar.** `dotClass` (a status or overdue dot from
   `projectDotClass`) and `saving` (spinner and dimming during the optimistic
   save). zen-ui offers five `state` colours and an `icon`, and no way to put
   your own content in a bar.
4. **Day-view hours.** The fork hard-codes 08:00 to 20:00, with working hours
   9 to 18. zen-ui's day view always draws 00:00 to 24:00. Core's
   `planningColumns` already accepts `dayStartHour`, `dayEndHour`,
   `workingHours`, `hourStep` and `nonWorkingDays`, but the component never
   passes them through. Weeks start on Monday in core, with no option.
5. **Brand colour.** The fork layers Tailwind `slate-*` and `brand` classes
   over the zen classes. That is a theming question, not a gap: set
   `--zen-primary` and its siblings once for the app. Doubling every class is
   what makes the fork costly to resync.

What the fork **lost** by copying: i18n ("Resource", "Day", "Today", the empty
message are hard-coded English), `density` and `laneHeight`, and every upstream
fix since 12.8.4.

### Meetings: ActivityCalendar

This was written on 2026-08-26, when zen-ui had no EventCalendar (that arrived
in 13.9.0). Today EventCalendar covers almost all of it:

| ActivityCalendar | EventCalendar (13.10) |
|---|---|
| month / week / day | month / week / workWeek / day / agenda |
| a task shows no clock | `kind: "task"`, or `allDay: true` for due-by-day |
| overdue tone, meeting/task tones | `state`, `color`, `eventClassName` |
| legend that doubles as a kind filter | the caller filters `events` and puts the legend in `toolbarActions` |
| "N undated" footer | the caller's (it knows what it could not place) |
| chips are `<a href>`: middle-click and open in a new tab work | **gap**: events are buttons; `onEventClick` + `navigate` loses "open in new tab" |

The only real gap is links.

## What zen-ui should change

**Status 2026-12-01: items 1–5 shipped in solid 13.11.0 and are ported to
React (unreleased; React's next release is 14.0.0).** Vanilla and web
components are queued in `scripts/port-queue.mjs`.

All of these are additive: new optional props, so a minor bump. Build Solid
first, then React, vanilla and web components, with the gaps listed in
`scripts/port-queue.mjs` while the ports land. Ordered by what unblocks the
CRM fork:

1. **PlanningCalendar: an editing contract** ("it proposes, you apply",
   EventCalendar's model).
   - `onAppointmentChange({ appointment, row, start, end, toRow })` fires when
     a move is proposed. The caller confirms, saves and rolls back, as the CRM
     does now.
   - `canEditAppointment(appointment)` decides per bar. A blocked bar is not
     draggable at all.
   - Moving keeps the duration and snaps to a column (one day in week and
     month views, `hourStep` in the day view). The drop target is the lane
     under the pointer, not the header.
   - Pointer gestures through core's `event-calendar-gesture`, so touch works,
     and a keyboard route (arrow keys on a focused bar, Enter to commit, Esc
     to cancel), as EventCalendar has.
   - Moving to another row (`toRow`) is opt-in, with an `allowRowChange`-style
     flag, because a row can be a status, a person or a priority, and only the
     caller knows whether that is a valid change.
   - The component doc says it does not edit, deliberately. This item
     **reverses that decision**, so it needs the owner's yes. EventCalendar is
     the precedent: it edits by proposing and leaves applying to the caller.
2. **PlanningCalendar `toolbarActions`**: the same name and placement as
   EventCalendar's, so not the fork's `headerExtra`.
3. **PlanningCalendar `renderAppointment` and `appointmentClassName`**,
   mirroring EventCalendar's `renderEvent` and `eventClassName`. The calendar
   keeps the box, placement and controls, and the caller supplies the content
   (a status dot, a second line). Plus a `busy` flag on an appointment:
   `aria-busy`, dimmed, not draggable. This is for the optimistic save, which
   every app that edits will need.
4. **PlanningCalendar hours and week**: pass through `dayStartHour`,
   `dayEndHour`, `workingHours`, `hourStep` and `nonWorkingDays`, and add
   `weekStartsOn` to core planning (EventCalendar has it; planning hard-codes
   Monday). Defaults stay as they are.
5. **EventCalendar `href` on CalendarEvent** (optional, small). An event with
   `href` renders as a link, so middle-click and "open in new tab" work. That
   is what ActivityCalendar's chips do today.

## What the CRM should change (not zen-ui)

- Upgrade from 12.8.4 to the current Solid release. Recheck whether vendoring
  is still needed now that SSR is off and zen-ui ships a server build.
- Once items 1 to 4 ship, delete `zen/planning-calendar.tsx` and pass the
  grouping switcher in `toolbarActions`.
- Move Meetings to EventCalendar, using `allDay` tasks and `href` (item 5).
- Brand through `--zen-*` tokens, not Tailwind classes on zen elements.
- The task and project detail popups are hand-built `fixed inset-0` overlays
  with `role="dialog"` but no focus trap. zen-ui's Dialog does this already.

<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# event-calendar-event-calendar — API (React, the parity reference)

Exports: `EventCalendar`, `CalendarEvent`, `CalendarEventChange`, `CalendarEventRenderContext`, `CalendarEventState`, `CalendarEventVariant`, `CalendarSlot`, `EventCalendarProps`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-event-calendar-event-calendar>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### EventCalendar

- `events: CalendarEvent[]`
- `defaultView?: EventCalendarView | undefined` — Uncontrolled starting view. Default "week" (or the first of `views` when week is not offered).
- `view?: EventCalendarView | undefined` — Controlled view; pair with `onViewChange`.
- `onViewChange?: ((view: EventCalendarView) => void) | undefined`
- `views?: EventCalendarView[] | undefined` — Which views the switcher offers, in order. Default month, week, day, agenda.
- `defaultDate?: Date | undefined` — Any date inside the range to open on. Default today.
- `date?: Date | undefined` — Controlled anchor date; pair with `onDateChange`.
- `onDateChange?: ((date: Date) => void) | undefined`
- `now?: Date | undefined` — Reference "now" for today and the now line. Injectable for tests and demos.
- `weekStartsOn?: import("packages/core/src/event-calendar").Weekday | undefined` — First column of a week. Default 1 (Monday).
- `nonWorkingDays?: number[] | undefined` — Shaded, and left out of the work-week view. Default [0, 6].
- `workingHours?: [number, number] | undefined` — [from, to) hours drawn unshaded in the time grid. Default [9, 18].
- `agendaDays?: number | undefined` — Days shown by the agenda. Default 14.
- `scrollToHour?: number | undefined` — Hour scrolled to the top of the time grid when it opens. Default 8.
- `hourHeight?: number | undefined` — Pixels per hour in the time grid. Wins over `density`.
- `density?: import("packages/core/src/density").Density | undefined` — "compact", "comfortable" (default) or "touch" (44px rows, 64px hours).
- `height?: number | undefined` — Height of the time grid's scrolling area in px. Default 576.
- `snapMinutes?: number | undefined` — Minutes a drag snaps to, and a keyboard step. Default 15.
- `newEventMinutes?: number | undefined` — Length of the slot a single click selects. Default 60.
- `maxEventsPerDay?: number | undefined` — Rows of events in a month cell before "+N more". Default 3.
- `onEventClick?: ((event: CalendarEvent) => void) | undefined`
- `onSlotSelect?: ((slot: CalendarSlot) => void) | undefined` — Empty time was clicked or dragged across. Without it, empty time is not interactive.
- `onEventChange?: ((change: import("packages/react/src/index").CalendarEventChange) => void) | undefined` — A move or resize, proposed. Nothing changes until you pass back new `events`. Without it the calendar is read-only.
- `canEditEvent?: ((event: CalendarEvent) => boolean) | undefined` — Per-event gate for editing. A blocked event is not draggable at all, rather than refused on drop.
- `onTaskToggle?: ((event: CalendarEvent, done: boolean) => void) | undefined` — A task's checkbox was toggled. Without it the checkbox is shown but disabled.
- `renderEvent?: ((event: CalendarEvent, context: import("packages/react/src/index").CalendarEventRenderContext) => React.ReactNode) | undefined` — Replace an event's content (title, time, marks). The calendar keeps the box, the colour and the controls.
- `eventClassName?: ((event: CalendarEvent) => string | undefined) | undefined` — Extra classes on an event's box.
- `dayClassName?: ((date: Date) => string | undefined) | undefined` — Extra classes on a day: a month cell, a time-grid column and its header. Holidays, closures.
- `headerClassName?: string | undefined` — Extra classes on the row of day headers.
- `toolbarActions?: React.ReactNode` — Your own controls, at the end of the toolbar.
- `hideToolbar?: boolean | undefined` — Hide the toolbar when your page already has one (drive `view` and `date` yourself).
- `emptyMessage?: React.ReactNode` — What the agenda says when nothing is on.
- `className?: string | undefined`
- `style?: React.CSSProperties | undefined`

### CalendarEvent (type)

- `id: string`
- `title: string`
- `start: Date`
- `end: Date` — Exclusive. For an all-day event, the first day NOT included (or the same day for a one-day event).
- `allDay?: boolean | undefined`
- `state?: CalendarEventState | undefined` — Token colour. "default" is the primary tint.
- `color?: string | undefined` — Any CSS colour; wins over `state`. For a per-calendar colour from your own map.
- `location?: string | undefined`
- `reminders?: number[] | undefined` — Minutes before the start. Shown as a mark; zen-ui does not fire reminders.
- `recurring?: boolean | undefined` — Shown as a mark. Expand the occurrences before passing them (see `expandRecurrence`).
- `kind?: "event" | "task" | undefined` — "task" draws a checkbox; `done` strikes it through.
- `done?: boolean | undefined`
- `readOnly?: boolean | undefined` — Never offered for moving or resizing, whatever `canEditEvent` says.
- `href?: string | undefined` — Render the event as a link to this URL, so middle-click and "open in new tab" work. `onEventClick` still fires on a plain click; the browser then follows the link (a client-side router intercepts it as usual).

### CalendarEventChange (type)

- `event: CalendarEvent` — The event as you passed it.
- `start: Date`
- `end: Date`
- `allDay: boolean`
- `kind: "move" | "resize"`
- `source: "pointer" | "keyboard"` — How it was proposed: a drag (or a long press on touch), or Alt+arrow keys. A keyboard move fires once per key press, so an app that confirms each change may want to skip the dialog for "keyboard". Same as PlanningCalendar.

### CalendarEventRenderContext (type)

- `view: EventCalendarView`
- `variant: CalendarEventVariant` — "block" in a time grid, "bar" for multi-day and all-day, "chip" for a timed event in a month cell, "row" in lists.
- `timeLabel: string` — "09:00 – 10:30" or the localised "All day".
- `compact: boolean` — Too short for a second line.

### CalendarSlot (type)

- `start: Date`
- `end: Date` — Exclusive.
- `allDay: boolean`

### Other exports

- `CalendarEventState` = `"info" | "error" | "default" | "success" | "warning"`
- `CalendarEventVariant` = `"row" | "block" | "bar" | "chip"`

### Types

- `EventCalendarProps` — type (see the component above)

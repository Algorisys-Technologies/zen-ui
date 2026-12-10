<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# planning-calendar — API (React, the parity reference)

Exports: `PlanningCalendar`, `PlanningCalendarProps`, `PlanningRow`, `PlanningAppointment`, `PlanningAppointmentState`, `PlanningAppointmentChange`, `PlanningAppointmentRenderContext`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-planning-calendar>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### PlanningCalendar

- `rows: PlanningRow[]`
- `defaultView?: PlanningView | undefined` — Uncontrolled starting view.
- `view?: PlanningView | undefined` — Controlled view; pair with `onViewChange`.
- `onViewChange?: ((view: PlanningView) => void) | undefined`
- `views?: PlanningView[] | undefined` — Which views the switcher offers. Default all three.
- `defaultDate?: Date | undefined` — Any date inside the range to open on. Default today.
- `date?: Date | undefined` — Controlled anchor date; pair with `onDateChange`.
- `onDateChange?: ((date: Date) => void) | undefined`
- `onAppointmentClick?: ((appointment: PlanningAppointment, row: PlanningRow) => void) | undefined`
- `now?: Date | undefined` — Reference "now" for the marker and today highlight. Injectable for tests.
- `hideToolbar?: boolean | undefined` — Hide the toolbar when your page already has one.
- `emptyMessage?: React.ReactNode` — Message when there are no resources.
- `toolbarActions?: React.ReactNode` — Your own controls, at the end of the toolbar: a group-by switch, a count. With them, the toolbar stays when there are no rows, so a control that emptied the calendar can also bring the rows back.
- `onAppointmentChange?: ((change: PlanningAppointmentChange) => void) | undefined` — Propose a move. With it, appointments can be dragged (touch: long press) and moved with Alt+arrow keys; without it, nothing moves. You apply it: update `rows`, or don't.
- `canEditAppointment?: ((appointment: PlanningAppointment, row: PlanningRow) => boolean) | undefined` — Per-appointment gate. A blocked one is not draggable at all, rather than refused on drop. Default: all.
- `allowRowChange?: boolean | undefined` — Let a move land in another row (re-assign, re-status). Default false: moves stay in their row.
- `snapMinutes?: number | undefined` — Minutes a move snaps to in the day view. Default 15. Week and month move by whole days.
- `renderAppointment?: ((appointment: PlanningAppointment, context: PlanningAppointmentRenderContext) => React.ReactNode) | undefined` — Replace a block's content. The calendar keeps the box, its placement, colour and controls.
- `appointmentClassName?: ((appointment: PlanningAppointment, row: PlanningRow) => string | undefined) | undefined` — Extra classes on a block, e.g. a status colour of your own.
- `weekStartsOn?: Weekday | undefined` — First column of a week view (0 = Sunday). Default 1, Monday.
- `dayStartHour?: number | undefined` — First hour the day view draws. Default 0.
- `dayEndHour?: number | undefined` — Hour the day view stops at (exclusive). Default 24.
- `hourStep?: number | undefined` — Hours per column in the day view. Default 1.
- `workingHours?: [number, number] | undefined` — [from, to) hours drawn unshaded in the day view. Default [9, 18].
- `nonWorkingDays?: number[] | undefined` — Days shaded as non-working (0 = Sunday). Default [0, 6].
- `laneHeight?: number | undefined` — Height of one lane in px (appointments stack in lanes inside a row). Default 30.
- `density?: Density | undefined` — How much room a lane takes: "compact", "comfortable" (the default, and the size it always was) or "touch" (48px targets, for shop-floor tablets). Opt-in: it does not follow data-density, so setting that on a page moves nothing here. An explicit size prop wins over it.
- `className?: string | undefined`

### PlanningRow (type)

- `id: string`
- `title: string` — The resource: a person, a room, a machine.
- `subtitle?: string | undefined`
- `appointments: PlanningAppointment[]`

### PlanningAppointment (type)

- `id: string`
- `start: Date`
- `end: Date`
- `title: string`
- `subtitle?: string | undefined` — Second line, when the block is wide enough to show it.
- `state?: PlanningAppointmentState | undefined`
- `icon?: "file" | "search" | "filter" | "user" | "chevron-down" | "chevron-up" | "chevron-right" | "chevron-left" | "chevrons-up-down" | "arrow-right" | "arrow-left" | "arrow-up" | "arrow-down" | "external-link" | "menu" | "more" | "more-vertical" | "home" | "check" | "check-circle" | "x" | "x-circle" | "info" | "warn" | "error" | "dash" | "dot" | "pin" | "plus" | "minus" | "bell" | "calendar" | "clock" | …`
- `busy?: boolean | undefined` — A save is in flight (an optimistic move, say). The block is dimmed, announced as busy, and cannot be moved again until it clears.

### PlanningAppointmentChange (type)

- `appointment: PlanningAppointment`
- `row: PlanningRow` — The row it is in now.
- `toRow: PlanningRow` — The row it would move to: `row` unless `allowRowChange` let it cross.
- `start: Date`
- `end: Date`
- `source: "pointer" | "keyboard"` — How it was proposed. A keyboard move fires once per key press.

### PlanningAppointmentRenderContext (type)

- `row: PlanningRow`
- `compact: boolean` — Too narrow for text (under ~3% of the axis): render a mark, not a label.
- `timeLabel: string` — "09:00 – 10:30", the same text the block's accessible name carries.

### Other exports

- `PlanningAppointmentState` = `"info" | "error" | "default" | "success" | "warning"`

### Types

- `PlanningCalendarProps` — type (see the component above)

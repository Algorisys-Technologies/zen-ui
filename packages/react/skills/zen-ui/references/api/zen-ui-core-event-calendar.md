<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# zen-ui-core-event-calendar — API (React, the parity reference)

Exports: `expandRecurrence`, `parseRRule`, `formatRRule`, `RecurrenceError`, `eventCalendarRange`, `EventCalendarView`, `Weekday`, `RecurrenceRule`, `RecurrenceByDay`, `RecurrenceFrequency`, `Occurrence`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-zen-ui-core-event-calendar>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### RecurrenceRule (type)

- `freq: RecurrenceFrequency`
- `interval?: number | undefined` — Default 1.
- `count?: number | undefined` — Total occurrences, counted from the first. Not with `until`.
- `until?: Date | undefined` — Last possible start, inclusive. Not with `count`.
- `byDay?: RecurrenceByDay[] | undefined`
- `byMonthDay?: number[] | undefined` — Days of the month; negative counts from the end (-1 = last).
- `byMonth?: number[] | undefined` — Months, 1–12. YEARLY only.
- `weekStart?: Weekday | undefined` — First day of the week for WEEKLY with an interval. Default Monday.

### RecurrenceByDay (type)

- `weekday: Weekday`
- `nth?: number | undefined` — 1 = first, -1 = last. Only in MONTHLY, or YEARLY with byMonth.

### Occurrence (type)

- `start: Date`
- `end: Date`

### Other exports

- `expandRecurrence(master: CalendarSpanInput, rule: RecurrenceRule | string, range: CalendarRange, options?: { exdates?: Date[]; maxIterations?: number; }): Occurrence[]`
- `parseRRule(text: string): RecurrenceRule`
- `formatRRule(rule: RecurrenceRule): string`
- `RecurrenceError: typeof RecurrenceError`
- `eventCalendarRange(view: EventCalendarView, anchor: Date, options?: EventCalendarOptions): CalendarRange`
- `EventCalendarView` = `"month" | "week" | "day" | "workWeek" | "agenda"`
- `Weekday` = `0 | 5 | 1 | 4 | 2 | 3 | 6`
- `RecurrenceFrequency` = `"DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY"`

<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# recurrence-picker — API (React, the parity reference)

Exports: `RecurrencePicker`, `RecurrencePickerProps`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-recurrence-picker>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### RecurrencePicker

- `start: Date` — The first occurrence: what weekly, monthly and yearly are measured from.
- `value?: string | null | undefined` — Controlled RRULE, or null for "does not repeat".
- `defaultValue?: string | null | undefined`
- `onChange?: ((rule: string | null) => void) | undefined`
- `label?: string | undefined` — The field's name. Default "Repeat".
- `disabled?: boolean | undefined`
- `weekStartsOn?: Weekday | undefined` — Order of the weekday buttons. Default 1 (Monday).
- `className?: string | undefined`

### Types

- `RecurrencePickerProps` — type (see the component above)

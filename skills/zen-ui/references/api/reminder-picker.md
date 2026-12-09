<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# reminder-picker — API (React, the parity reference)

Exports: `ReminderPicker`, `ReminderPickerProps`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-reminder-picker>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### ReminderPicker

- `value?: number[] | undefined` — Controlled list, in minutes before the start.
- `defaultValue?: number[] | undefined`
- `onChange?: ((minutes: number[]) => void) | undefined`
- `presets?: number[] | undefined` — What the Add list offers, in minutes. Default 0, 5, 10, 15, 30 minutes, 1 and 2 hours, 1 and 2 days, 1 week.
- `max?: number | undefined` — Most reminders allowed; Add disappears at the limit. Default 5.
- `label?: string | undefined` — The field's name. Default "Reminders".
- `disabled?: boolean | undefined`
- `className?: string | undefined`

### Types

- `ReminderPickerProps` — type (see the component above)

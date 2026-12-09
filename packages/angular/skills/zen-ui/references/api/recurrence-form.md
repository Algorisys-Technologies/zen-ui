<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# recurrence-form — API (React, the parity reference)

Exports: `describeRecurrence`, `describeReminder`, `REMINDER_PRESETS`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-recurrence-form>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### Other exports

- `describeRecurrence(text: string | null | undefined, start: Date, options: { locale?: string; t: Translate; }): string`
- `describeReminder(minutes: number, t: Translate): string`
- `REMINDER_PRESETS: readonly number[]`

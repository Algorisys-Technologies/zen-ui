<!-- GENERATED FILE: do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# date-range-picker API (React, the parity reference)

Exports: `DateRangePicker`, `DateRangePickerProps`, `DateRange`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-date-range-picker>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### DateRangePicker

- `value?: DateRange | undefined`
- `defaultValue?: DateRange | undefined`
- `onValueChange?: ((range: DateRange | undefined) => void) | undefined`
- `placeholder?: string | undefined`
- `disabled?: import("react-day-picker/dist/esm/index").Matcher | import("react-day-picker/dist/esm/index").Matcher[] | undefined`
- `className?: string | undefined`
- `numberOfMonths?: number | undefined`: How many months to show side-by-side. Default 2.
- `formatDate?: ((date: Date) => string) | undefined`: Format used in the trigger label for each side. Defaults to toLocaleDateString().
- `cancelLabel?: string | undefined`: Label for the cancel action in the popover footer.
- `doneLabel?: string | undefined`: Label for the apply action in the popover footer.
- `captionLayout?: "label" | "dropdown" | undefined`: "dropdown" puts a month and a year select in the calendar header, for a date far from today. "label" (default, as before): the month as text.
- `startMonth?: Date | undefined`: The earliest month the user can reach. With captionLayout="dropdown" it defaults to January 100 years ago; otherwise there is no limit.
- `endMonth?: Date | undefined`: The latest month the user can reach. With captionLayout="dropdown" it defaults to December of the current year; otherwise there is no limit.

### DateRange (type)

- from `react-day-picker`: `from`, `to?`

### Types

- `DateRangePickerProps` (type, see the component above)

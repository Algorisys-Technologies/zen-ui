<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# table — API (React, the parity reference)

Exports: `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableHead`, `TableRow`, `TableCell`, `TableCaption`, `TableProps`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-table>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### Table

- `containerClassName?: string | undefined`
- `containerStyle?: React.CSSProperties | undefined`
- …plus the underlying element's standard props (280 inherited).

### TableHeader

- …plus the underlying element's standard props (280 inherited).

### TableBody

- …plus the underlying element's standard props (280 inherited).

### TableFooter

- …plus the underlying element's standard props (280 inherited).

### TableHead

- …plus the underlying element's standard props (286 inherited).

### TableRow

- …plus the underlying element's standard props (280 inherited).

### TableCell

- …plus the underlying element's standard props (289 inherited).

### TableCaption

- …plus the underlying element's standard props (280 inherited).

### Types

- `TableProps` — type (see the component above)

<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# checkbox — API (React, the parity reference)

Exports: `Checkbox`, `CheckboxProps`, `CheckboxSize`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-checkbox>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### Checkbox

- `size?: CheckboxSize | undefined`
- from `@radix-ui/react-checkbox`: `checked?`, `required?`, `defaultChecked?`, `onCheckedChange?`
- from `@radix-ui/react-primitive`: `asChild?`
- …plus the underlying element's standard props (289 inherited).

### Other exports

- `CheckboxSize` = `"sm" | "md" | "lg"`

### Types

- `CheckboxProps` — type (see the component above)

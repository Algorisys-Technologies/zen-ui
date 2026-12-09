<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# empty-state — API (React, the parity reference)

Exports: `EmptyState`, `EmptyStateIcon`, `EmptyStateTitle`, `EmptyStateDescription`, `EmptyStateActions`, `emptyStateVariants`, `EmptyStateProps`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-empty-state>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### EmptyState

- `size?: "sm" | "md" | "lg" | null | undefined`
- `bordered?: boolean | null | undefined`
- …plus the underlying element's standard props (280 inherited).

### EmptyStateIcon

- …plus the underlying element's standard props (280 inherited).

### EmptyStateTitle

- …plus the underlying element's standard props (280 inherited).

### EmptyStateDescription

- …plus the underlying element's standard props (280 inherited).

### EmptyStateActions

- …plus the underlying element's standard props (280 inherited).

### Other exports

- `emptyStateVariants(props?: ({ size?: "sm" | "md" | "lg" | null | undefined; bordered?: boolean | null | undefined; } & import("class-variance-authority/dist/types").ClassProp) | undefined): string`

### Types

- `EmptyStateProps` — type (see the component above)

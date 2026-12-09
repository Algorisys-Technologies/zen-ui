<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# scroll-area — API (React, the parity reference)

Exports: `ScrollArea`, `ScrollBar`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-scroll-area>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### ScrollArea

- from `@radix-ui/react-scroll-area`: `type?`, `dir?`, `scrollHideDelay?`
- from `@radix-ui/react-primitive`: `asChild?`
- …plus the underlying element's standard props (279 inherited).

### ScrollBar

- from `@radix-ui/react-primitive`: `asChild?`
- from `@radix-ui/react-scroll-area`: `forceMount?`, `orientation?`
- …plus the underlying element's standard props (280 inherited).

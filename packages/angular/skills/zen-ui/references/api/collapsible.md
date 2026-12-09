<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# collapsible — API (React, the parity reference)

Exports: `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-collapsible>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### Collapsible

- from `@radix-ui/react-collapsible`: `defaultOpen?`, `open?`, `disabled?`, `onOpenChange?`
- from `@radix-ui/react-primitive`: `asChild?`
- …plus the underlying element's standard props (280 inherited).

### CollapsibleTrigger

- from `@radix-ui/react-primitive`: `asChild?`
- …plus the underlying element's standard props (290 inherited).

### CollapsibleContent

- from `@radix-ui/react-primitive`: `asChild?`
- from `@radix-ui/react-collapsible`: `forceMount?`
- …plus the underlying element's standard props (280 inherited).

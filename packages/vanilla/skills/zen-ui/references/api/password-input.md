<!-- GENERATED FILE — do not edit by hand.
     Source: packages/react/src types (via scripts/gen-skill-api.ts)
     Regenerate: bun run gen:skill-api  (checked by `bun run check`) -->

# password-input — API (React, the parity reference)

Exports: `PasswordInput`, `PasswordInputProps`

Solid mirrors these props. Vanilla takes the same props as a factory argument
(handle out, `.el` is the node); web-components as `<zen-password-input>`-style
attributes/properties; Angular as the same-named signal inputs and outputs
(`onChange` becomes a `(change)`-style output, and a node prop an
`<ng-template>`). Divergences (Select, Toast, data-driven families) are in
SKILL.md.

### PasswordInput

- `showLabel?: string | undefined` — Label for the reveal toggle, announced with its pressed state.
- `hideLabel?: string | undefined`
- `autoHideMs?: number | undefined` — Re-mask the password this many milliseconds after it is revealed, so it cannot be left on screen in plain text. Unset (or 0) keeps it until toggled.
- …plus the underlying element's standard props (309 inherited).

### Types

- `PasswordInputProps` — type (see the component above)

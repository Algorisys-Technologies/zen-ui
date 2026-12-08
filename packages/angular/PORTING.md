# Porting to Angular — the idiom map

React is the API reference (`scripts/bindings.mjs`). This file is how a React
component becomes an Angular one here, so every port makes the same choices
(LOOPS XXXVI: write the mapping down). Add to it when a port settles a new case.

## Shape

| React | Angular here | Why |
|---|---|---|
| `export const Button` | `export class Button` (standalone, OnPush) | Same export name, so `check:parity` compares names as-is. Angular's v20+ style guide dropped the `Component` suffix. |
| Component rendering ONE native element (`<button>`, `<input>`, `<a>`, `<label>`, `<textarea>`) | **attribute selector on that element**: `button[zenButton], a[zenButton]` | The host IS the native element, so `type`, `form`, `routerLink`, focus and validation are the platform's. No wrapper element to forward attributes through. |
| Everything else | element selector `zen-<kebab>` (`<zen-tabs>`, `<zen-dialog-content>`) | Do not load `@algorisys/zen-ui-web-components` in the same app; its tags use the same names. |
| `asChild` (Radix Slot) | not ported — put the attribute directive on the element you want | An attribute selector already is "render onto my child". |
| `className` | `class` input aliased to `userClass`, merged through `cn()` into a host `[class]` binding | A caller's `class="zen-w-full"` overrides the variant's width instead of racing it in stylesheet order. Tested in `button.spec.ts`. |
| props | `input()` (booleans with `booleanAttribute`), `model()` for two-way | Signal inputs; `<button zenButton loading>` works as a bare attribute. |
| `onX` callbacks | `output()` named like React minus `on`: `onCheckedChange` → `(checkedChange)` | Angular's event-binding convention; `[(checked)]` falls out of `model()`. |
| compound parts via context | separate standalone components; children `inject()` the parent's token | DI is Angular's context. |
| `ReactNode` slots (`iconLeft`) | content projection with an attribute: `<svg iconLeft>` → `<ng-content select="[iconLeft]">` | |
| render-prop / cell renderer | `ng-template` + `TemplateRef` input | |
| Radix data attributes | emit React's vocabulary: `data-state="open|closed|checked|active"` | Shared variant tables and `tokens.css` key off them. |

## Forms

Every value-bearing control implements `ControlValueAccessor` (reactive and
template forms, what existing ERP code uses) AND is a signal-forms control
(`value`/`checked` as `model()`).

## Build (Phase 0 findings)

- **TypeScript 6.0.** Angular 22 requires `>=6.0 <6.1`; the repo is on 5.9. The
  package pins its own and bun nests it in `packages/angular/node_modules`.
- **ng-packagr externalises every bare specifier**, core included, and core is
  private — never installed. `scripts/inline-core.mjs` re-bundles the FESM with
  esbuild, inlining core and tailwind-merge. It must run with `charset: "utf8"`:
  esbuild otherwise escapes `ɵɵngDeclareComponent` to `ɵɵ…`.
- **Types** go through the shared `scripts/vendor-core-types.mjs` like every
  other binding (into `dist/_core`).
- **CSS**: ng-packagr runs no Uno. The library stylesheet comes from the UnoCSS
  CLI (`cli.entry` in `uno.config.ts`, components only) with `tokens.css`
  prepended. The demo gets Uno through `@unocss/postcss` (`postcss.config.json`),
  which reads `content.filesystem` instead.
- **The publishable root is `dist/`**, not the package directory: ng-packagr
  writes `dist/package.json` with its own `exports`, merging the `./styles` and
  `./preflight` entries from the source `package.json`. It also STRIPS
  `scripts`, so the `prepublishOnly` guard does not survive into `dist/` — the
  release scripts must account for that.
- **Tests**: `ng test` (`@angular/build:unit-test`, Vitest 5, jsdom) plus
  `@testing-library/angular` and `jest-dom` matchers. Specs live beside each
  component.

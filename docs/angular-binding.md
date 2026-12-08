# Angular binding — tracker

`@algorisys/zen-ui-angular`, the fifth binding: native Angular 22 standalone
signal components on Angular CDK, mirroring React's API. This file is the
branch's state on disk (LOOPS XXV/XXX): read it first when resuming.

- **Branch:** `angular`, cut from `dev` on 2026-12-09. Merge `dev` in; do not
  rebase. It reaches `dev` at full parity.
- **Why:** ERP clients asked for Angular. They need almost the whole
  catalogue, plus ERP components still to be agreed. Those go Solid-first like
  any other new component, then get ported here.
- **Owner decisions:** native (not wrappers over vanilla); full parity with
  React's catalogue before the first Angular release; tests for every
  component.
- **Demo/doc site:** the Angular demo is the SAME site as React's and Solid's
  (owner, 2026-12-09): same shell (sidebar from `nav.ts`, theme switcher,
  search, release-notes chip, New/Updated marks, view-code link), same routes,
  same sections per page, same code examples — written in Angular.
- **Idiom map and build traps:** [packages/angular/PORTING.md](../packages/angular/PORTING.md).

## Status

| Phase | What | State |
|---|---|---|
| 0 | Spike: toolchain on Button, Checkbox, Tabs, Dialog, DataTable | **done** |
| 1 | Demo site identical to React/Solid; register in `scripts/bindings.mjs`; make the Vite-assuming and hardcoded scripts drive Angular | **in progress** — demo shell done, wiring next |
| 2 | Primitives and overlays (~35) | — |
| 3 | Inputs and forms (~35) | — |
| 4 | Shell and navigation (~20) | — |
| 5 | Data (~15), incl. the rest of DataTable's ~70 props | — |
| 6 | Scheduling and manufacturing (~25) | — |
| 7 | Specialist and heavy (~20) | — |
| 8 | Release readiness | — |

Ported so far: Button, Checkbox (+ name/value/defaultChecked), Tabs (4 parts),
Dialog (9 parts), AlertDialog (9 parts), Input, Badge, Separator, Icon, Link,
Search, LocaleProvider, Table (8 parts), DataTable (basic: data, columns,
sorting, manual and controlled sorting, getRowId, emptyMessage, loading).
Tests: **79** in 12 files, 0 unhandled errors, `bun run --cwd packages/angular
test`, headless Chromium.

Demo pages with React's sections, section for section (measured in a browser,
0 page/console errors): Welcome, Button 17, Link 4, Separator 4, Checkbox 7,
Badge 6, Search 4, Dialog 4, Tabs 6, Icon 6. DataTable and Localization have
components but no page yet, so they are not in `nav.ts`.

## Phase 0 — results (2026-12-09)

All six gates passed:

1. `ng-packagr` partial build. `scripts/inline-core.mjs` leaves **0** core
   imports and keeps **75/75** `ɵɵngDeclare*` calls.
2. Types are vendored by the shared `scripts/vendor-core-types.mjs`: 0
   sibling specifiers across 75 declarations. A consumer with
   `skipLibCheck: false` builds clean.
3. A fresh `ng new` (Angular 22, zoneless) app installs the packed tarball.
   `LICENSE`, `COMMERCIAL.md` and `style.css` are in it. Driven in Chromium:
   - Button: a caller's class overrides the variant.
   - Checkbox: a `<label for>` toggles it, and the value reaches a `FormControl`.
   - Dialog: opens over a styled backdrop, closes on Esc, and returns focus to
     the trigger.
   - Tabs: arrow keys select, and the inactive panel computes `display: none`.
   - DataTable: sorts on click and sets `aria-sort`.
4. `dist/style.css` holds the tokens, the CDK overlay CSS and the utilities.
   Checked with grep, and with computed styles in the browser.
5. Tests fail when they should. Each deliberate break failed exactly the tests
   covering it:
   - default button type → 1 test;
   - dropping the caller's class → 1 test;
   - removing Checkbox's value accessor → 1 test;
   - removing the sorted row model → 3 tests.
6. The demo builds under `/builder-angular/` and renders styled. Deep links
   through the 404 bounce are Phase 1 (`deploy.sh`).

Decisions the spike settled (details in PORTING.md):

- **Selectors.** Use attribute selectors where React renders one native
  element: `button[zenButton]`, `button[zenCheckbox]`, `tr[zenTableRow]`. Use
  `zen-*` element selectors otherwise.
- **Checkbox state.** `[(checked)]` takes a boolean, and `indeterminate` is a
  separate input. Signal forms require a boolean `checked`.
- **Dialog content** is an `<ng-template zenDialogContent>`, so nothing is
  instantiated while the dialog is closed. Panel classes go in `panelClass`,
  because Angular drops a static `class` on `<ng-template>`.
- **DataTable** uses TanStack **v8** (`@tanstack/angular-table@^8.21.3`), the
  same table-core major as React and Solid, so their `ColumnDef[]` values are
  interchangeable. The Angular adapter's current release is v9; move all three
  bindings together if that changes.
- **Tests** run in Vitest browser mode, not jsdom, because CDK's focus trap
  needs layout. Keys that CDK listens for on the document (Esc, Tab inside a
  trap) need `userEvent` from `vitest/browser`.
- **TypeScript.** The package uses TypeScript 6.0 (nested), because Angular 22
  requires it. The repo stays on 5.9.

Temporary code to remove in Phase 1: the `angular` fallback in
`scripts/vendor-core-types.mjs`, which goes once the registry entry exists.

## Phase 1 — the demo site (2026-12-09)

The owner asked for the Angular demo to be the same site as React's and
Solid's. It is:

- `src/app.ts` is the shell — header, collapsible sidebar from `nav.ts` with
  the Search filter, All demos / View code links, theme select, error panel,
  footer with the licence link and the release-notes chip. `app.css`,
  `index.css` and `demos/demo-helpers.css` are copied VERBATIM from Solid
  (identical to React's), so nothing is restyled.
- `src/nav.ts` is React's shape (`to`, `label`, `description`, `source`,
  `since`, `updated`), in React's group order, with entries only for pages
  that exist. Descriptions say what the Angular component is.
- `src/app.routes.ts` imports each demo statically, one line each, so
  `check:nav` can read it.
- `demos/demo-helpers.ts` is `<zen-code-example>` with React's class names.
  Code samples live in a `CODE` object in TS and bind with `[code]` — a
  template would interpret their `{{`, `@` and `<`.
- `ReleaseBinding` gains `"angular"` (core). New/Updated marks expire against
  `latestVersionFor("angular")`.
- The theme switcher is a native `<select>`, as Solid's. React's is a
  DropdownMenu; switch when DropdownMenu is ported.
- Deep links: `deploy.sh` already injects the `?p=` shim into every app's
  `index.html`, so the Angular app carries no copy.

Measured against the React demo build in the same browser: the AlertDialog
panel lands on the same rect (384,343 512×214), opens focused on Cancel, ignores
an outside click, closes on Esc and restores focus to the trigger — in both.

## Phase 1 — the wiring list

From the exploration of every place that would need changing to add a binding
(2026-12-09):

**Registry.** Add an `angular` entry to `scripts/bindings.mjs` with
`npm: false`, a small `divergent` list (the `DialogPortal` and
`DialogOverlay` parts, the `Form` family, `useLocale`), and fields for
whatever is currently hardcoded to Vite: `devCmd`, `buildDemoCmd`, `demoOut`,
`previewCmd`.

**Scripts that assume Vite:**
- `deploy.sh`, around lines 140 and 160;
- `scripts/demos.mjs` and `scripts/dev-all.mjs`;
- `visual-check.mjs`, `gen-previews.mjs`, `snapshot-routes.mjs`;
- `check-package-artifacts.mjs`, which assumes `vite.config.lib.ts` and
  `preserveModules`;
- `check-bundle-size.mjs`, which needs an Angular consumer case;
- `publish-npm.sh` and `pack-dist-pkg.sh`. The publish root is `dist/`, and
  ng-packagr strips the `prepublishOnly` guard from it.

**Hardcoded binding lists:**
- `packages/core/src/release-notes.ts` (`ReleaseBinding`);
- `check-props.ts`, which needs an `input()` extractor or a reasoned exclusion;
- `check-strings.ts`;
- `gen-agent-guide.ts`;
- `apps/landing/src/App.tsx`;
- the root `package.json` aliases;
- `tsconfig.uno.json`;
- the `PORTS` maps in the `check-*-dom` scripts.

**Parity and the demo:**
- `check-parity.ts` reads `export { … }` only. Angular's `src/index.ts` keeps
  to named re-exports.
- The demo needs `src/nav.ts` and an `app.routes.ts` that `check-nav`'s
  `routeRe` and `importRe` can read.
- `scripts/port-queue.mjs` lists every unported component for `angular`.
- Lint: `angular-eslint`, with a baseline of 0 problems.

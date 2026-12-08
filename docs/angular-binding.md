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
- **Idiom map and build traps:** [packages/angular/PORTING.md](../packages/angular/PORTING.md).

## Status

| Phase | What | State |
|---|---|---|
| 0 | Spike: toolchain on Button, Checkbox, Tabs, Dialog, DataTable | **done** |
| 1 | Register in `scripts/bindings.mjs`; make the Vite-assuming and hardcoded scripts drive Angular | next |
| 2 | Primitives and overlays (~35) | — |
| 3 | Inputs and forms (~35) | — |
| 4 | Shell and navigation (~20) | — |
| 5 | Data (~15), incl. the rest of DataTable's ~70 props | — |
| 6 | Scheduling and manufacturing (~25) | — |
| 7 | Specialist and heavy (~20) | — |
| 8 | Release readiness | — |

Ported so far: Button, Checkbox, Tabs (4 parts), Dialog (9 parts),
LocaleProvider, Table (8 parts), DataTable (basic: data, columns, sorting,
manual and controlled sorting, getRowId, emptyMessage, loading).
Tests: **51**, `bun run --cwd packages/angular test`, headless Chromium.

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

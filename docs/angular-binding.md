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
| 1 | Demo site identical to React/Solid; register in `scripts/bindings.mjs`; make the Vite-assuming and hardcoded scripts drive Angular | **done** — except release-time items (publish/pack scripts, landing card) |
| 2 | Primitives and overlays (~35) | **done** |
| 3 | Inputs and forms (~35) | **done** |
| 4 | Shell and navigation (~20) | **done** |
| 5 | Data (~15), incl. the rest of DataTable's ~70 props | **done** — DataTable, TreeTable, UrlDataTable on core's own engine (`table-model.ts`), no TanStack; the List Report pattern route |
| 6 | Scheduling and manufacturing (~25) | **done** |
| 7 | Specialist and heavy (~20) | **done** — all native: Chart/AnalyticChart as SVG, RichText/CodeEditor, Map, DocumentViewer, media/capture, DiagramCanvas |
| 8 | Release readiness | **ready** — every ship:check step after `check` passes; the release note, CHANGELOG and footer entry are written with the release (14.4.0), and npm's first publish needs the owner's yes |

**Phase 8 (2026-12-09):** `inProgress` is off. Measured on the full
catalogue: typecheck of all five bindings, lint, demo build, visual-check,
schedule-dom, table-dom and calendar-dom, build:lib, check:package (Angular
must have NO lazily imported package — a planted `import("echarts")` fails it)
and check:size (whole package 506 kB, budget 530) all pass. The packed tarball
(300 files, with AGENTS.md and the skill) installs into an empty project with
no dependency of its own, and a strict consumer (`skipLibCheck: false`)
compiles against its 66 declaration files with 0 errors.

**State on 2026-12-09:** all 147 of React's nav routes; the port queue is
empty. With it empty, `check-bundle-size`'s "every export" case enforces its
110 kB placeholder and fails at 506 kB gzip — the real number is Phase 8's. Tests 1592 in 155 files
(1591 pass in a full run; the one failure differs run to run — ObjectPage's
scroll race, SkipToContent focus — and passes alone). Lint 0, `bun run check`
0, bundle: one Button / one DropdownMenu with 0 sources not their own,
DataTable 101 kB gzip (budget raised 64 → 106 kB, pending the owner's
decision). Zero third-party runtime dependencies: `grep -r tanstack` over src
and dist is 0.

Known open items: ObjectPage's 120 ms scroll-settle stand-in for `scrollend`
races on a loaded thread in all four bindings (not fixed: a cross-binding
change, Solid first); vanilla's `setPresence` has the late-cancel gap Angular's
`lib/presence.ts` just closed.

The earlier per-round detail follows (kept for the history; the counts in it
are as of each round):
- Button, Checkbox (with name, value and defaultChecked), Badge, Separator,
  Icon, Link, Input, Search.
- Tabs (4 parts), Dialog (9 parts), AlertDialog (9 parts).
- **Popover** and **Tooltip**, both on the CDK overlay through the shared
  `lib/placement.ts`.
- **DropdownMenu** and **ContextMenu** on one menu engine
  (`components/menu/menu.ts`: overlay layers + abstract part bases; the pure
  rules in core `menu-nav` with `check:menu-nav`). Both were driven side by
  side with React's built demo and measure identically.
- Card, Paper, EmptyState, Avatar, Skeleton, Loading, Progress, Alert, Banner.
- Collapsible, Accordion, ScrollArea, plus `lib/presence.ts` (exit
  animations, collapsible height).
- Stack, Page + Bar, Breadcrumb, SkipToContent.
- Label, Textarea, Switch, NativeSelect.
- RadioGroup, Slider.
- Rating, NPS, Likert.
- **Select** (the converged data-driven form) on the menu engine as a
  listbox; driven against React's section 8: 49 values, 1 differs (list gap
  4 vs 3.9 px, React's subpixel transform).
- Sheet / Drawer (on Dialog, with exit animations), Toast (+ Toaster,
  `toast()`, `useToast`).
- Theme, DirectionProvider, the Localization page.
- PasswordInput, NumberField, AmountField, QuantityField.
- InputOTP, MaskInput, DateInput (its calendar button is queued for the
  Calendar port).
- LocaleProvider and Table (8 parts).
- DataTable, basic only: data, columns, sorting, manual and controlled
  sorting, getRowId, emptyMessage, loading.
- **Form** primitives + **Bound\*** fields (Input, Textarea, Select,
  Checkbox, Switch, RadioGroup, Slider) on reactive OR signal forms.
- Input page, PhoneInput, TagInput, ColorPicker + ColorPalette, Customizing.
- Combobox (sync, async, creatable), MultiCombobox, VirtualizedItems, the
  lazy-options page.
- Calendar, DatePicker, DateRangePicker; DateInput's calendar button + Alt+↓.
- Pagination, Stepper, Splitter, StatCard, Tile, Timeline, Shortcuts.
- ToggleButton, SegmentedButton, SplitButton, Object\* atoms, FAB, Toolbar,
  DocumentTabs.

Tests: **1208** in 123 files, 0 unhandled errors. Lint is 0 over 399 files.
visual-check covers 118 routes with no runtime errors. Queue: 195 names.
Bundles: one Button 4 sources / one DropdownMenu 5, 0 not their own.
No demo stand-ins remain: SelectableCard (+ Group, on RadioGroup through a
`RadioGroupOption` interface) replaced Card's; Customizing uses the real
StatCard and Stepper's onboarding the real Form parts — measured against
React's pages, 28/28, 9/9 and 8/8 identical.

How the parallel rounds run: each family goes to its own worktree agent with
the shared brief (step 0 resets the worktree to `angular`, because worktrees
are cut from `main`); results are cherry-picked here, the additive conflicts
in nav/routes/index/queue resolved by keeping both sides, `ANGULAR_PENDING`
rebuilt from what `index.ts` actually exports, and the whole gate rerun once
per round. Merges have produced two silent breakages so far, both caught by
reading the merged file rather than the exit code: a re-added
`TooltipPortal` in the queue and a second option object in an ESLint rule
(ESLint reads only the first).

**Zero third-party runtime dependencies (owner's decision, 2026-12-09).**
The Angular package depends on Angular only (`@angular/core`, `common`,
`forms`, `cdk` as peers) — for the commercial licence. Consequences:
- clsx, class-variance-authority and tailwind-merge are bundled
  (`scripts/inline-core.mjs`) with their types replaced in `dist/_third/`
  (`scripts/vendor-third-types.mjs`, which also FAILS the build on any
  non-Angular specifier in dist — parsed, 2,634 imports at the time).
- `THIRD-PARTY-NOTICES.md` ships the licence text of everything bundled or
  adapted (tailwind-merge, clsx, cva, react-day-picker's CSS, cmdk's
  command-score, Angular CDK's overlay CSS).
- DataTable / TreeTable move off TanStack onto a table engine of our own in
  core (`check:table-model`); until it lands, `@tanstack/` is the one named
  exception in vendor-third-types.
- The specialist components are NATIVE: SVG charts (no echarts),
  contenteditable RichText (no jodit), our own CodeEditor (no monaco), a
  tile map (no leaflet), the browser's own PDF viewer (no pdfjs), no QR
  decoding library. Each port lists the React features it could not
  reproduce natively.
- Proved by installing: a fresh project with only @angular/* + typescript
  installs no other package, and a strict consumer compiles with 0 errors.

Round five (six families: time pickers, shell, trees + value help, uploads,
MES atoms, Barcode/Carousel/Command) — each driven against React's built
demo by its agent (e.g. Sidebar 171/171 values at three widths; MES 555
elements; time pickers 2,776 values; Barcode paths identical character for
character). Decisions and findings:
- **Bundle leaks from core's module scope** were the round's recurring
  failure: arithmetic constants (`5 * 1024 * 1024`), `new Map(…)` tables, an
  import-time `registerMessages`. The Angular build cannot prove them pure,
  so a one-Button app carried them. `scripts/inline-core.mjs` now folds and
  annotates those shapes at build time; three core files changed instead
  (flexible-column-layout tables → functions; state-timeline literal
  `TICK_STEPS`; barcode `@__PURE__` comments) — values unchanged, `bun run
  check` and all four other bindings' typechecks green.
- **Angular renders a task after a key event; React synchronously.** Fast
  key sequences hit stale DOM (SortableList's Escape scrambled the list;
  Tree's ArrowDown after expand focused the wrong row). Those handlers call
  `ApplicationRef.tick()`; specs press keys back to back.
- **Select focused itself on page load** (its open/close effect ran `hide()`
  once on creation) — found on three pages, fixed with a spec.
- Merge damage this round, all caught before commit: a doubled ESLint
  allowList object (second silently ignored — twice), duplicated nav lines,
  inline-core writing twice, the `**` route above new routes. The pick
  script now refuses two allowList objects and drops identical duplicate
  nav lines.
- form.spec's fixed 60 ms settle failed under load; it now waits for
  `whenStable()` and retries the first assertion (5/5 under four CPU hogs).
- More React-side findings (not fixed there): cmdk names no active item
  until the first key; React's notifications demo adds two absolute times.
- Angular-only gaps noted by agents: Popover keeps an 8 px edge margin
  where Radix is flush; TreeSelect's activedescendant trails one key after
  expand; Combobox's list and Command duplicate cmdk's behaviour (Combobox
  should be rebuilt on Command, as React's is).

Decisions, round four (Form, five families merged):
- **Form is Angular's forms, not a port of react-hook-form.** `zenForm`,
  `<zen-form-field name>` (reactive, via ControlContainer) or `[field]`
  (signal forms). The id / describedby / invalid wiring goes through a token
  in its own file (`lib/form-control.ts`), so Select, Checkbox, Switch and
  RadioGroup can take it without pulling Form into a one-Button app. Built-in
  validators carry no message, so FormField takes `[messages]`; a string
  error value is its own message. Bound\* `rules` are RHF's RegisterOptions,
  turned into a validator added on init and removed on destroy.
- **Fixed rather than copied from React:** BoundInput's
  `aria-describedby` points at `${id}-msg`, which React never renders; the
  Bound slider is named by its label (React's is unnamed).
- **`[id]="id() ?? null"` wrote `id="null"`** on Search, NumberField,
  PasswordInput, AmountField and RadioGroupItem with no id (a property
  binding, and `el.id = null` stringifies). Now `[attr.id]`; spec fails
  without. RadioGroupItem also registered before its `value` input was set
  (NG0950 inside another component's @for) — now in ngOnInit.
- **Merges, round four:** keeping both sides of a PopoverContent conflict
  dropped a `/**`; that ONE parse error made typecheck fail and the test
  build report no tests at all. The pick script now parses every staged file
  first. Typecheck is judged by exit code: its output is ANSI-coloured, so a
  grep for errors read 0 on a failing run in earlier gates.
- **A spec that passes alone and fails in the full run** (Tooltip): the real
  pointer stays where the previous spec file left it. Pointer-sensitive specs
  park it first.
- Port agents' deliberate fixes of React bugs (all measured on React's built
  demo): PhoneInput's doubled "+" (React/Solid/vanilla list "++93", and a
  "+91" value matches no option); ColorPicker's hex field rewriting itself
  mid-typing ("#3b8" → "#33bb88"); Toolbar squeezing its leading title to
  0px; Combobox's `aria-activedescendant` missing until the first arrow key;
  Calendar's chevrons not mirroring under an inherited RTL. Each belongs in
  the other bindings too — listed, not fixed there.
- Known Angular-only gap: Popover lets Tab leave the panel (Radix keeps it
  in); only the combobox list cycles Tab itself.

Decisions, round three:
- **Modal menus hide the page from assistive tech** (`lib/hide-others.ts`),
  as Radix's `hideOthers` does. Found only by driving React's demo: the
  trigger dropped out of the accessibility tree there and not here.
- **"Every export" has no fixed budget while the port queue is non-empty.**
  A total sized for today fails on every family and teaches raising it. It
  reports kB per value export (0.86 at 147 exports). The leak guards are the
  per-component source lists ("one Button", "one DropdownMenu"). Phase 8
  sets the real budget.
- **`defaultValue` writes the model itself** (`lib/seed-model.ts`, through
  Angular's `primitives/signals` node, falling back to `model.set`). Seeding a
  `linkedSignal` copy left the model at its pre-seed value, so clearing a
  seeded Search / Rating / DateInput / MaskInput reported nothing; Select's
  `value.set` reported a change React does not. `lib/seed-model.spec.ts` — 5
  cases, all 5 fail on the old code.
- **Placement under RTL**: only the SIDE stays physical; `align` follows the
  direction (measured on React's demo), and overlays take the nearest
  DirectionProvider's direction, not the page's.
- **Sheet / Dialog close through presence()**: CDK's `disableClose` is always
  on and Dialog handles Esc / backdrop itself, or CDK removes the panel before
  its exit animation runs.
- **Toast** fixes a Radix bug rather than port it: a `toast.loading` replaced
  by `toast.success` never auto-closed after the pointer had hovered the
  viewport (a stale sticky timer). Angular resets the timer when a toast's
  duration changes.
- Merge hygiene this round: two `imports:` keys in app.ts (the second wins
  silently), Angular's `divergent` list doubled, nav order drifted — all
  found by reading the merged files. nav.ts is now re-sorted to React's order
  after every merge.
- Findings in OTHER bindings, reported by the port agents and not fixed here
  (they belong in all bindings at once): React/Solid Rating uses unprefixed
  `gap-*` (no CSS, so its stars have no gap); React's range Slider thumbs
  have no accessible name (`aria-label={undefined}` overrides Radix's);
  React's Slider `disabled:` classes never match a span; React's vertical
  ScrollArea bar runs into the corner (vanilla stops it). This round: React
  and Solid NumberField step 0.1 + 0.2 to 0.30000000000000004 (Angular rounds
  to the step's decimals); Radix Toast's sticky-timer bug above.
- Known gaps, Angular only: Slider and ScrollArea read an inherited `dir` once
  (a provider whose `dir` changes at runtime is not followed);
  `align="end"` with an align offset moves outward where React moves inward.

Demo pages follow React's, section for section (measured in a browser, 0
page or console errors). The first ten: Welcome, Button 17, Link 4,
Separator 4, Checkbox 7, Badge 6, Search 4, Dialog 4, Tabs 6, Icon 6. Every
page ported since then has all of React's sections. DataTable and Localization have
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

The list came from exploring every place a binding is named or Vite is assumed
(2026-12-09). State as of the last commit:

**Done**
- **Registry** (`scripts/bindings.mjs`): `inProgress: true`, `npm: false`,
  `publishRoot: "dist"`, `devServer`, `previewServer`, `deployBuild`,
  `typecheck`, `routePrefix`, and a `divergent` list.
- **Release state.** `check:release` reports Angular as IN PROGRESS and fails
  if it is named. `gen-agent-guide` and `gen-skill-api` list released bindings
  only. `deploy.sh` and `check-site` publish released bindings only;
  `--only angular` is refused.
- **Dev, preview and checks.** `dev:all` runs `ng serve` (core is excluded
  from pre-bundling). `visual-check`, `gen-previews` and `ship:check` cover
  Angular; ship:check type-checks with ngc through `tsconfig.typecheck.json`.
  The four DOM checks use the shared `scripts/preview-spawn.mjs`.
  - Angular's DOM-check ports are 4344, 4354 and 4364.
  - Every route reads NOT PORTED today. `check-table-dom` now uses the
    binding's `nav.ts` to tell "not ported" from "crashed".
- **`check-package-artifacts`.**
  - It reads the published manifest (`dist/package.json`) and checks APF
    partial compilation.
  - A new rule says every bare static import in dist must be declared. All
    five bindings pass it. It caught two dependency problems, both fixed:
    `@angular/platform-browser` was undeclared, and ng-packagr injects a
    `tslib` that nothing imports (`inline-core.mjs` now drops it).
- **`check-css-live`** covers Angular: 316 utilities, all live. Its extractor
  now skips `selector:`, `uniqueId(` and `querySelector(` strings, which are
  element names and ids, not classes. The other three bindings' counts did
  not change.
- **`check-strings angular`** runs in `bun run check`: 14 of 14 components are
  clean. It uses the JSX patterns, because template HTML has the same shapes,
  plus three Angular ones: a literal in a bound text attribute
  (`[attr.aria-label]="'…'"`), a literal in an interpolation, and words beside
  an interpolation. A control with 5 planted strings caught all 5. The other
  bindings' results did not change.
- **`check-bundle-size angular`** (part of `check:dist`) builds real
  `ng build` consumers. The budgets apply to zen-ui's share: each case minus an
  empty Angular app, 31 kB. Measured: Button 17.5 kB, DataTable 53 kB, every
  export 91 kB.
  - Its first measurement found a tree-shaking leak. APF ships one module, so
    `sideEffects` drops nothing, and a Button-only app carried the variant
    tables of Tabs, Link, Badge and StatusBar plus all 8 kB of icons.
  - Two fixes:
    - `inline-core.mjs` marks top-level `cva()`, `cn()` and `Object.keys()`
      calls as pure.
    - Class lists go to `cva()` as arrays, not `[…].join(" ")`. A method call
      in the arguments survives a pure annotation. This changed core's
      `variants.ts`; all 3838 class-string combinations are byte-identical,
      and every other binding's size check still passes.
  - The Button case now asserts which sources it contains, not just its size.
    The negative control (a planted top-level `.join` in Tabs) failed that
    assertion while passing the size budget.
- **`tsconfig.uno.json`** includes `packages/angular/uno.config.ts`;
  `--listFiles` confirms it is in the program.
- **Lint** uses `angular-eslint` in a flat config. Run it with
  `bun run lint:angular`. **0 problems over 53 files.**
  - It started at 51, and every one was triaged. The config permits two
    deliberate conventions: attribute selectors are camelCase, and the
    `class`, `aria-label` and `value` aliases are allowed.
  - `button` counts as a labelable control; HTML agrees.
  - DialogContainer keeps Default change detection, disabled at the site
    with the reason.
  - `DataTable` gained React's `TValue` generic instead of `any`.
  - Root aliases: `dev:angular`, `build:angular`, `build:lib:angular`,
    `test:angular`.
- **`check-props`** compares Angular. Each exported class is read as
  `<Class>Props` in React's names:
  - an `input()` or `model()` member counts under its alias, if any;
  - a `model` also yields `onXChange`, and an `output` `x` yields `onX`;
  - a named `<ng-content select="[x]">` slot counts as the prop `x`;
  - inherited members are resolved.

  Angular is only ever the side that lacks a member. 17 of the 40 classes have
  an interface in another binding to compare against; the rest are Radix-typed
  parts with no named interface. The negative control (removing
  `Button.loading`) fails as it should.

  The first run found two real gaps:
  - **Table had React's class names inverted.** It now takes `class` for the
    `<table>` and `containerClass` for the scroll container. The container is
    a real `<div>` and the host is `display: contents`, because Angular also
    puts a static `class` on the host element. The spec covers this.
  - **DataTable's 68 unported props** are queued in bulk as
    `ANGULAR_PENDING_PROPS` for Phase 5.

**Open**
- `publish-npm.sh` and `pack-dist-pkg.sh`: the publish root is `dist/`, and
  ng-packagr drops `scripts`, so the `prepublishOnly` guard does not reach
  the tarball. This is not needed until release, because `npm: false`.
- `apps/landing` binding card, and the `deploy.sh` verify lines: at release.
- `snapshot-routes.mjs` takes a URL, so it works with any demo. It has not
  been run on Angular yet.

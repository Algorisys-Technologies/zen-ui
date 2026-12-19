# zen-ui

An accessible component suite built once and shipped as five framework
bindings (**React, Solid, Angular, vanilla JS, and native Web Components**)
that share a single design core. One set of design tokens, one visual
language, one API shape; pick the binding that fits your stack.

**[Live demo →](https://algorisys-technologies.github.io/zen-ui/)**: every component in every binding: [Solid](https://algorisys-technologies.github.io/zen-ui/builder-solid/) · [React](https://algorisys-technologies.github.io/zen-ui/builder/) · [vanilla](https://algorisys-technologies.github.io/zen-ui/builder-vanilla/) · [Web Components](https://algorisys-technologies.github.io/zen-ui/builder-wc/) · [Angular](https://algorisys-technologies.github.io/zen-ui/builder-angular/)

| Package | For | npm |
|---|---|---|
| `@algorisys/zen-ui-solid` | SolidJS apps (Kobalte-backed), the lead binding | [![npm](https://img.shields.io/npm/v/@algorisys/zen-ui-solid)](https://www.npmjs.com/package/@algorisys/zen-ui-solid) |
| `@algorisys/zen-ui-react` | React apps (Radix-backed) | [![npm](https://img.shields.io/npm/v/@algorisys/zen-ui-react)](https://www.npmjs.com/package/@algorisys/zen-ui-react) |
| `@algorisys/zen-ui-vanilla` | No framework: data-driven factories into the light DOM | [![npm](https://img.shields.io/npm/v/@algorisys/zen-ui-vanilla)](https://www.npmjs.com/package/@algorisys/zen-ui-vanilla) |
| `@algorisys/zen-ui-web-components` | Native custom elements (`<zen-button>`, …) usable anywhere | [![npm](https://img.shields.io/npm/v/@algorisys/zen-ui-web-components)](https://www.npmjs.com/package/@algorisys/zen-ui-web-components) |
| `@algorisys/zen-ui-angular` | Angular 22 apps: standalone components on Angular and its CDK only | [![npm](https://img.shields.io/npm/v/@algorisys/zen-ui-angular)](https://www.npmjs.com/package/@algorisys/zen-ui-angular) |

> **Beta: in active development and internal testing.** zen-ui is used in
> production in our own applications, but it is not yet a stable public release.
> Expect frequent releases while it gets there: components are added and refined
> quickly, and the docs can trail the code. Breaking changes are never slipped
> into a minor. They get a major version and an upgrade note in
> [release-notes/](release-notes/). Even so, pin an exact version rather than a range
> until this notice comes off.
>
> **One version for every binding.** Since 14.2.0 all zen-ui packages ship
> together at the same version: `14.4.0` of one binding is the same release as
> `14.4.0` of every other.

> **Every binding is on npm**: `npm i @algorisys/zen-ui-solid`,
> `npm i @algorisys/zen-ui-react`, `npm i @algorisys/zen-ui-vanilla`,
> `npm i @algorisys/zen-ui-web-components` or `npm i @algorisys/zen-ui-angular`. A [prebuilt tarball](#distribution--sharing-this-library-with-other-projects)
> of each also works with no registry at all.

> **Source-available, free for noncommercial use.** zen-ui is licensed under
> the [PolyForm Noncommercial License 1.0.0](LICENSE). It is free for personal
> projects, learning, research, schools and nonprofits; **commercial use needs
> a separate license**, which is easy to get: ask through the
> [contact form](https://algorisys.com/contact/), or see [COMMERCIAL.md](COMMERCIAL.md).
> This is deliberately *not* an open source license. See
> [Licence](#licence) below.

Accessibility is a property of the whole suite, not one binding: React
sits on Radix UI, Solid on Kobalte (both keyboard, focus and ARIA
primitives), and the vanilla and Web Components bindings carry the same
roles and semantics through to the light DOM.

```tsx
// React
import {
  Button,
  Dialog,
  DataTable,
  Combobox,
  Form, FormField, FormItem, FormLabel, FormControl, FormMessage,
} from "@algorisys/zen-ui-react";

import "@algorisys/zen-ui-react/styles";   // tokens + utility classes
```

```html
<!-- Web Components: register the elements once, then use them as markup -->
<zen-button variant="primary">Save</zen-button>
```

Every binding mirrors the same component set and behaviour; React is the
reference the others are built to match. See the demos (`/builder/`
for React, `/builder-solid/` for Solid, `/builder-vanilla/` for vanilla and
`/builder-wc/` for Web Components) for live examples of every component.

---

## Repository layout

This repo is a [bun workspaces](https://bun.sh/docs/install/workspaces)
monorepo. A shared core plus one publishable package per framework
binding, all under `packages/`:

```
zen-ui/
├── package.json                # workspace root (private)
├── bun.lock
├── packages/
│   ├── core/                   # @algorisys/zen-ui-core (framework-agnostic)
│   │   ├── src/                # cn, theme primitives, UnoCSS preset
│   │   └── styles/             # tokens.css, preflight.css
│   ├── react/                  # @algorisys/zen-ui-react (Radix-backed) + demo
│   ├── solid/                  # @algorisys/zen-ui-solid (Kobalte-backed) + demo
│   ├── vanilla/                # @algorisys/zen-ui-vanilla (no framework) + demo
│   └── web-components/         # @algorisys/zen-ui-web-components + demo
├── apps/
│   └── landing/                # marketing page (depends on core only)
├── docs/
├── README.md
└── todo.md
```

`@algorisys/zen-ui-core` holds everything that is genuinely
framework-agnostic: design tokens (`tokens.css`), the preflight
reset, the `cn` helper, the UnoCSS theme + rem-rescale postprocess,
and the pure DOM-level theme primitives (`THEMES`, `applyTheme`,
`getInitialTheme`). Every binding depends on it via `workspace:*`, so
all five render from the same tokens and stay visually identical.

The five bindings render the same design in five different ways:

- **React** (`@algorisys/zen-ui-react`) wraps Radix UI primitives and
  is the **reference implementation** of the API. Where two bindings
  disagree about what a prop or component should be, React wins.
- **Solid** (`@algorisys/zen-ui-solid`) wraps Kobalte and mirrors the
  React API; it also ships a server (SSR) build alongside the DOM one.
- **Vanilla** (`@algorisys/zen-ui-vanilla`) needs no framework at all:
  data-driven factories render into the light DOM. Data-driven
  families take an `items` array rather than compound children.
- **Web Components** (`@algorisys/zen-ui-web-components`) is a
  declarative custom-element layer (`<zen-button>`, `<zen-dialog>`, …)
  over the vanilla factories, re-exporting their surface verbatim.
- **Angular** (`@algorisys/zen-ui-angular`) is native Angular 22:
  standalone components and directives with signal inputs, on Angular
  and its CDK only, with no third-party runtime code. Where React renders one
  native element, Angular puts a directive on it (`button[zenButton]`);
  where React takes a render prop, Angular takes an `<ng-template>`.

Parity between bindings is enforced, not aspirational: a component that
exists in one binding and not the others is treated as a bug. React and
Solid are the primary demo targets; vanilla and Web Components carry the
same component set.

---

## Status

- **Beta.** In active development and internal testing; see the note at the top.
- **Each binding has its own version** (since 13.8.0). Solid is the lead binding
  and is often ahead; the others are brought to parity behind it. The version is
  in each package's `package.json` and in its demo's footer, and the release notes
  say which binding a release is for.
- The same component set ships in every binding: primitives (Button,
  Tooltip, DropdownMenu, Switch, Checkbox, RadioGroup, Select, Slider,
  Input, DatePicker, and more) plus higher-level pieces: `Form`
  (validated), `DataTable` (sortable / filterable / editable /
  virtualized), `Combobox`, `Alert`, `Popover`. See each demo for the
  full, current list.
- 3 built-in themes: **default** (Algorisys brand), **zen-theme**
  (Algorisys Zen palette), **dark**. Theme switcher in every demo shell.

See [todo.md](./todo.md) for the deferred-work list.

---

## Theming

Theming is one surface for all five bindings, because it lives in
`core`. All visual properties (colours, radii, shadows, spacing) are
CSS custom properties prefixed `--zen-*`, declared in
[`packages/core/styles/tokens.css`](./packages/core/styles/tokens.css). Components reference
the tokens via UnoCSS utility classes like `bg-zen-primary`,
`rounded-zen-md`, `shadow-zen-sm`. Override the `--zen-*` variables once
and every binding follows; the theme primitives shown below
(`useTheme` here, and the framework-agnostic `applyTheme` /
`getInitialTheme` / `THEMES`) are re-exported by each binding.

### Built-in themes

| Theme | `data-theme` value | Notes |
|---|---|---|
| Default | `default` (or unset) | Algorisys brand palette: blue `#1C43B9`, red `#CE1010` |
| Zen | `zen-theme` | Algorisys Zen palette: full 10-step shade scales per role |
| Dark | `dark` | Inverted surfaces; falls out of the same mechanism |

Switch the active theme at runtime:

```tsx
import { useTheme } from "@algorisys/zen-ui-react";

function MyHeader() {
  const { theme, setTheme, themes } = useTheme();
  return (
    <select value={theme} onChange={(e) => setTheme(e.target.value as any)}>
      {themes.map((t) => (
        <option key={t.name} value={t.name}>{t.label}</option>
      ))}
    </select>
  );
}
```

Or set the attribute directly on `<html>`:

```html
<html data-theme="zen-theme">
```

The choice is persisted to `localStorage` under the key `zen-ui-theme`.
For SSR-safe initial paint, apply the persisted theme **before** React
renders:

```tsx
// main.tsx
import { applyTheme, getInitialTheme } from "@algorisys/zen-ui-react";
applyTheme(getInitialTheme());

createRoot(document.getElementById("root")!).render(<App />);
```

### Creating a new theme

A theme is a single CSS block that re-binds the `--zen-*` variables on
a `:root[data-theme="<name>"]` selector. **No component code changes
are needed.** Components only read the tokens.

#### Step 1: pick a name

The name shows up in the URL-like attribute (`data-theme="..."`) and in
the `ThemeName` union type. Use a short, slug-style identifier.

```
sapphire    /* good */
my-new      /* good */
"Pretty"    /* avoid spaces and capitals */
```

#### Step 2: add a CSS block to `packages/core/styles/tokens.css`

Copy the structure of an existing theme (default or zen-theme) and override
every token. The full token list:

```css
:root[data-theme="sapphire"] {
  /* Brand & status palette ----------------------------------------- */
  --zen-color-primary:        #1E40AF;
  --zen-color-primary-fg:     #ffffff;
  --zen-color-primary-soft:   #DBEAFE;
  --zen-color-primary-soft-fg: #1E40AF;

  --zen-color-neutral:        #1F2937;
  --zen-color-neutral-fg:     #ffffff;
  --zen-color-neutral-soft:   #F3F4F6;
  --zen-color-neutral-soft-fg: #1F2937;

  --zen-color-info:           #0369A1;
  --zen-color-info-fg:        #ffffff;
  --zen-color-info-soft:      #E0F2FE;
  --zen-color-info-soft-fg:   #075985;

  --zen-color-success:        #16A34A;
  --zen-color-success-fg:     #ffffff;
  --zen-color-success-soft:   #DCFCE7;
  --zen-color-success-soft-fg: #166534;

  --zen-color-warning:        #D97706;
  --zen-color-warning-fg:     #1F2937;
  --zen-color-warning-soft:   #FEF3C7;
  --zen-color-warning-soft-fg: #92400E;

  --zen-color-error:          #DC2626;
  --zen-color-error-fg:       #ffffff;
  --zen-color-error-soft:     #FEE2E2;
  --zen-color-error-soft-fg:  #991B1B;

  /* Surface & border ------------------------------------------------ */
  --zen-color-background:     #ffffff;
  --zen-color-foreground:     #1F2937;
  --zen-color-muted:          #F9FAFB;
  --zen-color-muted-fg:       #6B7280;
  --zen-color-border:         #E5E7EB;
  --zen-color-ring:           #1E40AF;

  /* Status indicators (used by Avatar etc.) ------------------------ */
  --zen-status-online:        #16A34A;
  --zen-status-offline:       #6B7280;
  --zen-status-away:          #D97706;
  --zen-status-busy:          #DC2626;

  /* (Optional) full shade scales if you want to expose them ---------
   * The zen-theme exposes --zen-color-primary-{20,50,…,900} etc. so
   * consumers can pick a specific shade. The role-based aliases
   * above are the minimum required set. */
}
```

#### Step 3: register the theme in `packages/core/src/theme.ts`

Add an entry to the `THEMES` array so it appears in the switcher and
becomes a valid value for `ThemeName`. The React binding's
`packages/react/src/lib/theme.ts` re-exports these, so every binding
picks up the new theme automatically:

```ts
export type ThemeName = "default" | "zen-theme" | "dark" | "sapphire";

export const THEMES: ThemeDescriptor[] = [
  // ... existing themes
  {
    name: "sapphire",
    label: "Sapphire",
    description: "Deep blue + warm accents",
    preview: ["#1E40AF", "#DC2626", "#F3F4F6"],   // 3 swatch hexes
  },
];
```

That's it. The dropdown picks it up automatically.

#### Step 4: verify contrast

Run the demo and switch to your new theme. Visit a handful of pages,
especially `/button-new`, `/alert`, `/data-table` and `/form-new`, and
check that:
- Text on every soft-bg variant is readable (aim for WCAG AA: 4.5:1
  for body text, 3:1 for ≥14 pt bold).
- Focus rings (`--zen-color-ring`) are visible on hover / keyboard
  focus.
- Status dots on Avatar look distinct from each other.

For a quick sanity check use a contrast-ratio tool like
[`whocanuse.com`](https://www.whocanuse.com).

#### Step 5 (optional): override tokens at a sub-tree

`data-theme` doesn't have to live on `<html>`. Set it on any ancestor
to scope a theme to part of the tree:

```tsx
<main data-theme="default">…</main>
<aside data-theme="dark">…</aside>
```

Both panes use `--zen-*` tokens; CSS variable inheritance handles the
rest.

### Token reference

| Family | Tokens | Where it's used |
|---|---|---|
| Colour roles | `--zen-color-{primary, neutral, info, success, warning, error}` (+ `-fg`, `-soft`, `-soft-fg`) | Buttons, badges, alerts, switches, etc. |
| Surfaces | `--zen-color-{background, foreground, muted, muted-fg, border, ring}` | Cards, inputs, popovers, table rows |
| Control boundary (opt-in) | `--zen-color-control-border` (unset by default) | React and Solid: the unchecked outline of Checkbox, RadioGroupItem and Likert, and the unchecked Switch track. Unset, they use `--zen-color-border` and `--zen-color-muted`, which are about 1.5:1 and 1.1:1 on white; WCAG 1.4.11 asks 3:1 for a control's boundary. `#8A8A8A` meets it on the light themes (3.4:1), `#64748B` on `dark` (3.7:1) |
| Status indicators | `--zen-status-{online, offline, away, busy}` | Avatar status dot |
| Chart series | `--zen-chart-{1…8}` (categorical, stepped per theme; the order is colour-blind-validated, so re-check before reordering); optional `--zen-chart-{positive, negative}` (default: success / error) | AnalyticChart series, slices and tiles; waterfall up / down steps |
| Radii | `--zen-radius-{sm, md, lg, full}` | `rounded-zen-*` utility |
| Layering | `--zen-z-overlay` (default 50) | z-index of every overlay surface in React and Solid: dialogs, sheets, popovers, tooltips, menus, Select, Combobox. Raise it above a host's own modals. Vanilla, web-components and Angular use a fixed 50 for now |
| Shadows | `--zen-shadow-{xs, sm, md, lg, xl, 2xl}` | `shadow-zen-*` utility |
| Spacing | `--zen-space-{0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16}` | Reserved; not yet used by primitives |
| Zen-only scales | `--zen-color-<role>-{20, 50, 100, …, 900}` | Available for direct lookup when `data-theme="zen-theme"` |
| Andon / reasons | `--zen-andon-tile-min-width`, `--zen-reason-min-width` | Column width for AndonBoard tiles and ReasonCodePicker buttons |
| Machine state | `--zen-state-{running, down, setup, planned, idle, unknown}` and `-soft` / `-soft-fg` | StatePill, StateTimeline, AndonTile; each aliases a semantic colour by default |
| Sidebar guide | `--zen-sidebar-guide`, `--zen-sidebar-guide-width`, `--zen-sidebar-guide-current`, `--zen-sidebar-guide-current-width` | The line down a group's open list in the Sidebar, and a mark on it beside the active row. The mark is transparent (off) until `--zen-sidebar-guide-current` is given a colour; the rail's flyout never draws it |
| Density | `--zen-control-height`, `--zen-control-padding-x`, `--zen-table-head-height`, `--zen-table-cell-padding-y`, `--zen-section-padding-{x, y}`, `--zen-anchor-bar-height`, `--zen-bar-padding-y`, `--zen-card-padding`, `--zen-menu-item-padding-y` | Inputs, selects, md buttons, table rows, menu items, object page, filter bar, cards. `data-density="compact"` on any element tightens them for its subtree, `data-density="touch"` takes them to 48px for shop-floor tablets; utilities `h-zen-control`, `px-zen-control-x`, `py-zen-cell-y`, … |

---

## Component overview

The same components ship in every binding. See the demos for live
examples: `/builder/` (React), `/builder-solid/` (Solid),
`/builder-vanilla/` (vanilla) and `/builder-wc/` (Web Components).
The list below names the React exports; the other bindings mirror them,
with two deliberate divergences noted where a data-driven or
framework-native API reads better (e.g. vanilla and Web Components take
an `items` array instead of compound children).

### Primitives

- Button · Tooltip · DropdownMenu · Separator · Switch · Checkbox
- RadioGroup · Progress · Avatar · Badge · Skeleton · Loading
- Select · Slider · ScrollArea · Input + Textarea · NumberField
- DatePicker · InputOTP · PhoneInput · FAB · Popover

### Higher-level primitives

- **Form**: react-hook-form + Zod with FormField / FormItem / FormLabel
  / FormControl / FormDescription / FormMessage. `/form-new` demo.
- **DataTable**: TanStack Table + Virtual. Big primitive with ~30
  opt-in capabilities (`/data-table` demo, 23 sections):
  - **Layout**: sorting / multi-sort, client + server pagination,
    column visibility / ordering / resizing / pinning (incl. virt),
    column separators, sticky header, virtualization to ~2 000 rows.
  - **Filtering**: global filter, per-column filter row with
    `meta.filterVariant` (text / number / numberRange / select /
    boolean) and operator menus, active-filter chips + clear-all,
    `manualFiltering`.
  - **Editing**: inline cell editing via `meta.editable` +
    `onCellEdit`; text / number / select editors with Enter / Esc /
    blur semantics.
  - **Selection**: row selection, bulk-action bar with selected count
    + dismiss + "Select all N matching" affordance.
  - **Hierarchy**: expandable rows via `renderSubRow`, row grouping
    with aggregations (`aggregationFn` + `aggregatedCell`).
  - **Hooks**: `rowClassName` for per-row tinting, `getRowId` for
    stable identity, `renderBulkActions`, `persistKey` for
    localStorage snapshot of column state.
  - **A11y**: aria-sort / aria-colcount / aria-busy / aria-live count.
  - **Server-driven**: `manualPagination` / `manualSorting` /
    `manualFiltering` all compose.
  - **Export**: CSV / JSON, filtered or selected rows.
- **Combobox**: cmdk-backed; sync (`options`) or async (`onSearch`).
  `/combobox` demo.
- **VirtualizedItems**: drop-in windowing for huge option lists inside
  `SelectContent` / `DropdownMenuContent`. `/lazy-options` demo.
- **Alert**: Zen-theme-spec banner; compound API (Icon / Title /
  Description / Actions / Close). `/alert` demo.

### Theme + utility exports

- `useTheme()` / `applyTheme()` / `getInitialTheme()` / `THEMES`
- `cn(...)`: `clsx + tailwind-merge`

---

## Distribution: sharing this library with other projects

**npm.** All five bindings are on the public npm registry under `@algorisys`,
no auth needed:

```bash
npm i @algorisys/zen-ui-solid           # + solid-js
npm i @algorisys/zen-ui-react           # + react react-dom
npm i @algorisys/zen-ui-vanilla         # no framework
npm i @algorisys/zen-ui-web-components  # custom elements, no framework
npm i @algorisys/zen-ui-angular         # + @angular/cdk (Angular 22)
```

Web components can be loaded one element at a time:
`import "@algorisys/zen-ui-web-components/elements/button"` registers
`<zen-button>` alone (about 34 kB gzip), where the package root registers all
of them (about 1.4 MB). The package's `AGENTS.md` lists the few tags whose
module is not named after them.

**No registry: a prebuilt tarball.** Every binding is packed and committed on
`dev` under [`dist-pkg/`](dist-pkg/), so a project can install it straight from
GitHub, with no registry, no auth and no build. They are the very files published to
npm:

```bash
npm i https://raw.githubusercontent.com/Algorisys-Technologies/zen-ui/refs/heads/dev/dist-pkg/zen-ui-web-components.tgz
```

`refs/heads/dev` follows the latest pack. To stay on one release, replace it with
the commit hash that packed that release. All bindings share one
version; see [Status](#status).

For anything else, pick the channel that matches the stage of adoption:

| You want to…                                  | Use                                |
| --------------------------------------------- | ---------------------------------- |
| Install any binding in any project            | [npm](#3-public-npm)               |
| Hand a tarball to one team for a quick spike  | [`npm pack`](#1-tarball)           |
| Two repos open side-by-side, live reload      | [`npm link`](#4-local-dev-cross-project) |
| A submodule or sibling checkout, no install   | [bundler alias](#5-bundler-alias--submodule-or-sibling-checkout) |

Every binding publishes the same way. The steps below use the React
package as the example. For the others, swap in the package you want
(`packages/solid`, `packages/vanilla`, `packages/web-components`) and its
`build:lib:*` script. All five publish to public npm under the
`@algorisys` scope (`packages/<binding>/package.json` → `publishConfig`, and
`npm: true` in `scripts/bindings.mjs`). `files` is
`["LICENSE", "COMMERCIAL.md", "dist", "AGENTS.md", "skills"]`: the built
output plus the licence and the agent guide, never source.

**One thing to know before picking a route, because it silently broke every
one of them until it was fixed.** `@algorisys/zen-ui-core` is a `workspace:*`
dependency, and that protocol resolves only inside this monorepo. An
installer outside it fails hard (`npm`: `EUNSUPPORTEDPROTOCOL Unsupported URL
Type "workspace:"`; `bun`: `failed to resolve`). Since no binding externalises
core, rollup inlines it and the built `dist/index.js` imports nothing from it
(measured: 0 sibling imports in all four entries), so it is a **build-time**
dependency and now sits in `devDependencies` where installers ignore it. Keep
it there. If you ever add core to `dependencies`, or add it to a binding's
`rollupOptions.external`, every route below breaks at once and no check in this
repo will catch it: `check:package` verifies that declared paths exist, not
that the dependency graph resolves outside the workspace.

Measured status of each route, so nobody has to rediscover it:

| Route | npm | bun |
|---|---|---|
| tarball (`npm pack` → install the `.tgz`) | works | works |
| `file:` a package directory | works | **fails**: bun installs a directory dep's `devDependencies`, npm does not |
| bundler alias at `dist` | works | works |
| submodule listed in the consumer's `workspaces` | works | works |
| git URL to a subdirectory (`…/zen-ui/packages/react`) | **unsupported** | **unsupported** |

The last row is not a zen-ui limitation and cannot be fixed here: neither
installer supports a subdirectory in a git dependency. npm reads the path as
part of the repo name (`… /packages/react is not a valid repository name`) and
bun 404s on the tarball API. Use a tarball or an alias.

### 1. Tarball

Fastest way to share with one team without registry plumbing.

```bash
cd packages/react
bun run build:lib
npm pack
# → algorisys-zen-ui-react-<version>.tgz in packages/react/
```

Share the `.tgz` (Slack, internal artifact store, a GitHub release
attachment). Consumers install it directly:

```bash
npm install /absolute/path/to/algorisys-zen-ui-react-<version>.tgz
# or from a URL:
npm install https://github.com/Algorisys-Technologies/zen-ui/releases/download/v<version>/algorisys-zen-ui-react-<version>.tgz
```

Then in their app:

```tsx
import { Button, DataTable, Form } from "@algorisys/zen-ui-react";
import "@algorisys/zen-ui-react/styles";
```

Trade-off: no auto-updates. Every new version is a fresh tarball.
Best for short-lived spikes; use npm once a team commits
to the library.

### 2. GitHub Packages (retired)

Every binding used to be configured for the GitHub Packages registry, which
needed a personal access token on every consuming machine and in CI. That
configuration is gone: every binding is on public npm (below), which needs no
auth.

### 3. Public npm

`@algorisys/zen-ui-solid`, `@algorisys/zen-ui-react`,
`@algorisys/zen-ui-vanilla`, `@algorisys/zen-ui-web-components` and
`@algorisys/zen-ui-angular` are on the public registry. Anyone can install them with no auth:

```bash
npm i @algorisys/zen-ui-solid
npm i @algorisys/zen-ui-react
npm i @algorisys/zen-ui-vanilla
npm i @algorisys/zen-ui-web-components
npm i @algorisys/zen-ui-angular
```

Angular publishes ng-packagr's output (`packages/angular/dist`, its own
manifest) rather than its package folder: `build:lib` there writes the
publishable package, and `pack-dist-pkg.sh` packs from `publishRoot` in
`scripts/bindings.mjs`.

**Every released version stays on npm**, so a project can pin one and upgrade
when it chooses. Pin an exact version while the library is in beta (see the
notice at the top):

```bash
npm view @algorisys/zen-ui-solid versions          # every published version
npm view @algorisys/zen-ui-solid dist-tags         # what `latest` points at
npm i @algorisys/zen-ui-solid@13.8.1 --save-exact  # pin one
```

`versions` also lists a `0.0.0-stage`: a two-file stub npm itself created while
it reviewed each package's first upload ("temporary package placeholder for
staged publishing"). It contains no code; never install it.

The bindings are versioned independently and Solid usually leads, so their
numbers can differ. What changed in each version is in
[`release-notes/<binding>/`](release-notes/) (versions up to 13.8.0, released
for every binding at once, are in [`release-notes/`](release-notes/)), and on
the package pages: [zen-ui-solid](https://www.npmjs.com/package/@algorisys/zen-ui-solid) ·
[zen-ui-react](https://www.npmjs.com/package/@algorisys/zen-ui-react) ·
[zen-ui-vanilla](https://www.npmjs.com/package/@algorisys/zen-ui-vanilla) ·
[zen-ui-web-components](https://www.npmjs.com/package/@algorisys/zen-ui-web-components).

**Publishing (maintainer side):** never `npm publish` from a package directory;
a `prepublishOnly` guard refuses it. Publish the checked tarball instead:

```bash
./scripts/pack-dist-pkg.sh solid           # build, pack and assert the tarball
git add dist-pkg && git commit             # the script refuses a dirty tree
./scripts/publish-npm.sh solid             # dry run: every check, no upload
./scripts/publish-npm.sh solid --publish   # the real thing (npm may ask for an OTP)
```

A version on npm can never be published again (`unpublish` works only within
72 hours), so the script refuses one that is already there. Bump first.
`packages/core` stays `private: true`: it is inlined into each binding at build
time, so a consumer never needs it.

### 4. Local dev, cross-project

When you're iterating on both zen-ui and a consuming app at the same
time, skip the publish loop entirely:

```bash
# In the zen-ui clone:
cd packages/react
bun run build:lib
npm link

# In the consuming app:
npm link @algorisys/zen-ui-react
```

`node_modules/@algorisys/zen-ui-react` in the consuming app becomes a
symlink to your local `packages/react/` working copy. Re-run
`bun run build:lib` whenever you change a component; the consuming
app picks up the new build on its next dev-server refresh.

To detach:

```bash
# In the consuming app:
npm unlink @algorisys/zen-ui-react
npm install                 # restores the published version
```

### 5. Bundler alias: submodule or sibling checkout

The route to reach for when zen-ui lives beside the app as a git submodule or
a sibling clone, and you would rather not install it at all. Nothing is copied
into `node_modules`, so a rebuild in zen-ui is picked up on the next dev-server
refresh with no re-link step. It is what
[erpnext](https://github.com/Algorisys-Technologies) does today, and it works
precisely because the built `dist` is self-contained.

```ts
// vite.config.ts in the consuming app
const zenDist = resolve(here, "../vendor/zen-ui/packages/solid/dist");

export default defineConfig({
  // A single framework instance across the package boundary, or reactivity
  // breaks in ways that look like your bug rather than a duplicated runtime.
  resolve: {
    dedupe: ["solid-js"],                 // "react", "react-dom" for the React binding
    alias: [
      { find: "@algorisys/zen-ui-solid/preflight", replacement: `${zenDist}/preflight.css` },
      { find: "@algorisys/zen-ui-solid/styles",    replacement: `${zenDist}/style.css` },
      { find: "@algorisys/zen-ui-solid",           replacement: `${zenDist}/index.js` },
    ],
  },
  // Vite refuses to read outside the project root without this.
  server: { fs: { allow: [here, zenDist] } },
});
```

```jsonc
// tsconfig.json in the consuming app, so the types come from the same dist
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@algorisys/zen-ui-solid": ["../vendor/zen-ui/packages/solid/dist/index.d.ts"]
    },
    "skipLibCheck": true
  }
}
```

Four things about this route are load-bearing:

- **Order the aliases longest-first.** A string `find` matches the bare
  specifier *and* its subpaths, so the bare `@algorisys/zen-ui-solid` entry also
  matches `@algorisys/zen-ui-solid/styles`. Listed first, it wins and rewrites
  the stylesheet import to `…/index.js/styles`. Put the two subpath aliases
  above it, as in the snippet. It is the same prefix trap as `dev:all`'s proxy table,
  where `/builder` swallowed `/builder-solid`.
- **`dedupe` is not optional.** Two copies of solid-js (or React) across the
  boundary breaks reactivity/hooks, and the symptom looks like a component bug.
- **`skipLibCheck` is no longer load-bearing for zen-ui's sake.** The emitted
  `.d.ts` used to reference `@algorisys/zen-ui-core/*`, which the alias above does
  not map, so `skipLibCheck: false` broke. The published declarations are now
  self-contained (core's types are vendored into `dist/_core/` and referenced
  relatively), and a strict consumer reports **0 errors** against them. You may
  still want it on for unrelated reasons: `@kobalte/core` ships 27 errors of its
  own and `solid-toast` wants `@types/node`.
- **You must rebuild zen-ui after changing it.** The alias points at `dist`,
  not `src`, so `bun run build:lib:solid` is the step that makes an edit visible.

### Versioning conventions

`core` and all five bindings carry **one shared version** and are
released together, so a given version number means the same thing across
the whole suite. You never have to reconcile a React version against a
Solid one.

- Patch (`x.y.Z`): bug fixes, internal refactors, demo-only changes
  that don't affect the published surface.
- Minor (`x.Y.0`): new components, new exports, new props with
  default values that preserve existing behaviour.
- Major (`X.0.0`): removed exports, renamed props, breaking changes to
  a component's default rendering or behaviour. A visual change that
  reflows a consumer's page counts as breaking.

Consuming teams pinning with a caret (`^`) pick up everything up to the
next major safely.

---

## Guides

- **`docs/calendar-editing.md`**: editing in `PlanningCalendar` and
  `EventCalendar`: the components propose, your app and server apply. Which
  endpoints you need, permissions, the save / busy / undo loop, keyboard
  moves and confirm dialogs, date-only items, moving between rows, clashes.
- **`docs/css-interop.md`**: using zen-ui next to your own CSS: the
  stylesheet contract, overriding a component's classes, theming with
  `--zen-*` tokens.

## Architecture references

- **`docs/rp-review-1.md`**: initial library review (pre-refactor).
- **`docs/rp-shadcn-radix-gap.md`**: the migration rubric: shadcn /
  Radix patterns + how each component maps.
- **`docs/fiori-gap-analysis.md`**: component gap analysis against the SAP
  Fiori for Web design system; tiered by value, with a build shortlist.
- **`todo.md`**: deferred-work tracker (Phase 2 + release housekeeping).

---

## Local development

This repo uses bun workspaces. Run from the workspace root:

```bash
bun install
bun run dev:all      # every demo behind one URL -> localhost:5170
bun run dev          # React demo app, served at /builder/
bun run build:lib    # build packages/react/ to packages/react/dist/
bun run lint
```

> [!IMPORTANT]
> **Use bun for all repo tooling:** `bun install`, `bun run <script>`, `bun
> --filter <pkg> <script>`. The workspace is bun-only (`bun.lock`, root
> `workspaces`); there is no `package-lock.json`, `pnpm-workspace.yaml` or
> `yarn.lock`, and the scripts assume a bun shell. `npm`/`npx`/`pnpm`/`yarn`
> here either fail (no lockfile, missing `npx` in a bun shell) or drift a second
> dependency tree. The only `npm` commands that belong in this repo are the
> **publishing** ones (`npm pack`, `npm publish`, `npm link`) in
> [Distribution](#distribution--sharing-this-library-with-other-projects), which
> talk to a registry rather than the workspace.

### One URL for every demo

`bun run dev:all` is the one to reach for when comparing the bindings. It
starts everything and puts it behind a single page:

```
zen-ui demos  ->  http://localhost:5170/

  React         http://localhost:5170/builder/
  Solid         http://localhost:5170/builder-solid/
  Landing page  http://localhost:34063/     (own port; see below)
```

React and Solid cannot share one vite server (the two JSX transforms fight
over the same files), so `dev:all` runs a child server per app and proxies each
binding's base path to its child. You open one port; the split stays an
implementation detail. Child ports are OS-assigned rather than pinned, so
nothing collides with a `bun run dev` you already have on vite's default 5173.
`Ctrl-C` takes the whole tree down with it.

The **landing page** is the exception: its base is `/`, the same path the hub
itself occupies, so it cannot be mounted under a sub-path without breaking every
absolute asset URL it serves. It runs alongside the rest and its card (marked
`↗`) links straight to its own port.

Adding a framework is one entry in
[`scripts/demos.mjs`](scripts/demos.mjs): the proxy table and the
spawned servers all derive from it. If 5170 is taken, `ZEN_HUB_PORT=5180 bun run
dev:all`.

By default the workspace scripts target the **React** binding: `bun
run dev` forwards into `packages/react/` and serves the React demo. The
**Solid** binding has its own `:solid`-suffixed scripts:

```bash
bun run dev:solid        # Solid demo app
bun run build:solid      # build the Solid demo
bun run build:lib:solid  # build packages/solid/ to packages/solid/dist/
bun run lint:solid
```

Each script forwards into the matching package via `bun --filter`. If
you prefer to run inside a package directly:

```bash
cd packages/react      # or packages/solid
bun run dev
bun run build:lib
```

Typecheck: `bun --filter '@algorisys/zen-ui-react' exec tsc -b`. Tests: not
yet wired up; see `todo.md`.

---

## Repo map (repograph)

This workspace ships a committed, always-current **repo map** under
`.repograph/`: a compact `path | lang | lines | symbols` index of every
source file plus a human-readable `map.md`. It's generated by
[repograph](https://github.com/algorisys-oss/repograph) (a dev dependency)
and is handy for orienting in the codebase or feeding an LLM, since reading
the map costs a fraction of the tokens of reading the source.

Reading the map needs nothing. Just open the files:

```bash
.repograph/index.txt   # terse one-line-per-file index (cheapest)
.repograph/map.md      # human-readable map with clickable path#Lnn links
.repograph/graph.json  # structured graph + incremental cache
```

The map is **scoped to `packages/*`** (excluding tests) and refreshes
automatically: `repograph init` installed a tracked `.githooks/pre-commit`
that regenerates `.repograph/` and `git add`s it on every commit, with
`core.hooksPath` pointed at `.githooks`. Refreshing needs Python 3.8+ on
PATH; the hook no-ops cleanly if repograph isn't installed, so it never
blocks a commit.

After a fresh clone, activate the hook once (or add the `prepare` script
below so it activates automatically on `bun install`):

```bash
git config core.hooksPath .githooks
```

```json
// package.json
"scripts": { "prepare": "git config core.hooksPath .githooks" }
```

To regenerate manually, or to re-scope the map (the globs are baked into the
hook at init time):

```bash
bunx repograph . --init --include 'packages/*' --exclude '*test*'
```

---

## Licence

zen-ui is copyright **Algorisys Technologies Pvt. Ltd**, authored by Rajesh Pillai, and
released under the [PolyForm Noncommercial License 1.0.0](LICENSE)
(SPDX: `PolyForm-Noncommercial-1.0.0`).

**Free, no permission needed:** personal projects, hobby work, learning,
experiments, research, and use by schools, universities, registered charities,
public research bodies and government institutions. The license names all of
these explicitly, and does so regardless of how the organisation is funded.

**Needs a license first:** anything commercial. That includes internal tools at
a for-profit company, client work, and a free product that exists to support a
paid one. Asking takes a minute: use the
[contact form](https://algorisys.com/contact/), or email if you prefer, and the
answer is usually yes. [COMMERCIAL.md](COMMERCIAL.md) says what to include.

**This is source-available, not open source**, and the distinction is worth
being precise about rather than blurring. The Open Source Definition forbids
restricting the field of use, so a noncommercial condition disqualifies a
license from being open source no matter how freely the source is published.
Please don't describe zen-ui as open source, including in a post, a talk, or a
dependency list.

What the license does **not** restrict: reading the code, forking it, modifying
it, or redistributing your changes for any permitted purpose. Your own project
does not have to be free or open. Whatever fair-use rights the law gives you are
untouched. The license says so in as many words.

Contributions are welcome; see the note at the end of
[COMMERCIAL.md](COMMERCIAL.md) for what opening a pull request implies about
copyright, and the alternative if it doesn't suit you.

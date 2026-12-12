---
name: zen-ui
description: Build UI with the zen-ui design system (@algorisys/zen-ui-react, -solid, -vanilla, -web-components, -angular). Use when adding or modifying ANY user interface in a project that depends on a zen-ui package (forms, dialogs, tables, date/time pickers, navigation, dashboards, app shells), or when theming or styling such a project. Covers picking the right component, required style imports, theming via --zen-* tokens, and the API differences between the five bindings.
---

<!-- GENERATED FILE: do not edit by hand.
     Source: packages/react/src/nav.ts (via scripts/gen-agent-guide.ts)
     Regenerate: bun run gen:agent-guide  (checked by `bun run check`) -->

# Building UI with zen-ui

zen-ui is one shadcn/Radix-style design system shipped as five framework
bindings that share one design core. A component present in one binding exists
in all of them. There are roughly 80 families, from primitives (Button, Dialog, Select)
through data-heavy surfaces (DataTable, TreeTable, Pivot, PlanningCalendar) to
a full app frame (ShellBar, Sidebar, FlexibleColumnLayout, DynamicPage).

## Licence: check this before adding a zen-ui dependency

zen-ui is copyright **Algorisys Technologies Pvt. Ltd** and **source-available, not open
source**:
[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)
(SPDX `PolyForm-Noncommercial-1.0.0`).

- **Free, no permission needed:** personal and hobby projects, learning,
  experiments, research, and use by schools, universities, registered charities,
  public research bodies and government institutions.
- **Needs a licence first:** anything commercial. That **includes internal
  tools at a for-profit company** and client work; "not sold to anyone" is not
  the same as noncommercial. A licence is granted by Algorisys Technologies Pvt. Ltd and
  asked for through the contact form at <https://algorisys.com/contact/> (or by
  email, <pillai.rajesh@gmail.com>); see `COMMERCIAL.md`, shipped in each
  package and at
  <https://github.com/Algorisys-Technologies/zen-ui/blob/main/COMMERCIAL.md>.

If you are working on a commercial project, surface this to the user before
adding the dependency rather than after. Do not describe zen-ui as open source:
the Open Source Definition forbids restricting the field of use, so a
noncommercial condition disqualifies it regardless of the source being public.

## Workflow

1. **Identify the binding** from the project's `package.json`:

   | Dependency | Binding | Idiom |
   |---|---|---|
   | `@algorisys/zen-ui-react` | React | JSX components (Radix-backed). The reference API. |
   | `@algorisys/zen-ui-solid` | Solid | JSX components (Kobalte-backed). Mirrors the React API. |
   | `@algorisys/zen-ui-vanilla` | Vanilla | Factories: props object in, handle out; `handle.el` is the DOM node. |
   | `@algorisys/zen-ui-web-components` | Web Components | `<zen-*>` custom elements; importing the package registers all of them, `/elements/<name>` registers one. |
   | `@algorisys/zen-ui-angular` | Angular | Standalone components and directives; attribute selectors on native elements (`button[zenButton]`), `<ng-template>` where React takes a render prop. |

2. **Check the catalogue before building anything by hand.** Read
   [references/catalogue.md](references/catalogue.md) and match the task to a
   component's description. If zen-ui has it, use it. Do not compose a
   date-range picker out of two inputs when `DateRangePicker` exists, and do
   not reach for raw shadcn/Radix alongside it.

3. **Read the component's API file before writing props.** Each family has
   [references/api/](references/api/)`<family>.md` with the real props,
   types and docs, extracted from the React source by the TypeScript compiler.
   [references/api/index.md](references/api/index.md) maps every export to its
   file. Do not guess prop names or variant values; guessed props fail
   silently as unknown attributes.

4. **Verify the setup rules below.** The failure they prevent is silent:
   the build passes and the page renders wrong.

## Setup rules (every binding)

- **The stylesheet import is mandatory.** Once, at the app entry:
  `import "<pkg>/styles";`. Without it components render completely unstyled.
  Nothing errors, and the build stays green.
- **The element reset is opt-in and separate**: `import "<pkg>/preflight";`.
  Do not add it to an app that has its own reset. **If you import both, preflight
  goes FIRST.** It sets `background-color: transparent` on `[type="button"]`,
  which ties with `.zen-bg-zen-primary` on specificity, so importing it second
  makes it win and every solid `<Button>` renders invisible.
- **Heavy components need an optional peer dep**, lazy-loaded on use:
  Chart → `recharts`, RichText → jodit, Map → `leaflet` (+ `react-leaflet`
  in React), Camera → `react-webcam`. Install the dep when you use the
  component; without it the component has nothing to load.

## Binding divergences an agent must know

The bindings are one API with five renderers, but three differences are
structural. Reaching for the React shape in another binding is a bug, not a
missing export:

- **Compound parts exist only in React, Solid and Angular.** `DialogContent`,
  `TabsList`, `AccordionItem`, `SelectTrigger` and the like are child
  components you compose (in **Angular** they are directives and
  `<ng-template>`s: `<ng-template zenDialogContent>`). The **vanilla** and **web-components** bindings expose
  each family as ONE factory (or one `<zen-*>` element) that takes data. There
  is nothing to name the parts. Do not import `DialogContent` from
  `@algorisys/zen-ui-vanilla`; it does not exist by design.
- **Select.** Every binding takes the data-driven form:
  `<Select options={…} label placeholder onChange />`, where `onChange` gets the
  value string or null. Write that; it runs anywhere. React ALSO exports the
  Radix compound parts (`SelectTrigger`, `SelectContent`, `SelectItem`, …),
  which exist only there.
- **Toast.** Every binding takes the Solid binding's calls: `toast("Saved")`,
  `toast.success`, `toast.error`, `toast.loading` (pass its id to
  `toast.success(msg, { id })` to replace it), `toast.promise`,
  `toast.dismiss(id)`, plus a `<Toaster position>`. Write those. React and
  vanilla also take `toast({ title, description, variant })`, which Solid
  does not.
- **All bindings share one version** (since 14.2.0): `14.3.0` of every
  package is the same release. Rarely, a component new in
  `@algorisys/zen-ui-solid` reaches the other bindings a release later; check
  the installed package's exports before using a very recent addition outside
  Solid.

Same component, all five idioms:

```tsx
// React / Solid
import { Button } from "@algorisys/zen-ui-react"; // or -solid
import "@algorisys/zen-ui-react/styles";
<Button variant="solid" color="primary">Save</Button>;
```

```ts
// Vanilla
import { Button } from "@algorisys/zen-ui-vanilla";
import "@algorisys/zen-ui-vanilla/styles";
const btn = Button({ variant: "solid", color: "primary", children: "Save" });
document.body.append(btn.el);
```

```html
<!-- Web Components (import "@algorisys/zen-ui-web-components" once) -->
<zen-button variant="solid" color="primary">Save</zen-button>
```

```ts
// Angular (stylesheet listed once in angular.json "styles")
import { Button } from "@algorisys/zen-ui-angular";
@Component({ imports: [Button], template: `<button zenButton variant="solid" color="primary">Save</button>` })
```

## Theming and styling

- **Theming is `--zen-*` custom properties. That is the whole public
  surface.** Override them in the consuming app's CSS. Five built-in themes
  switch via `data-theme` on any ancestor: `default`, `zen-theme`, `dark`,
  `paper`, `blue`.
  Do not fork component source or patch generated CSS to restyle.
- **zen-ui's utilities are prefixed `zen-`** (`zen-p-4`,
  `hover:zen-bg-zen-primary`). The consuming app's Tailwind/UnoCSS does NOT
  generate these, so writing new `zen-*` classes in app code produces nothing.
  To adjust a component: pass `className`/`class` with the app's own
  utilities, or override `--zen-*` tokens.
- A dark panel inside a light page (or vice versa) is the `Theme` component /
  a nested `data-theme`, not manual color overrides.

## Pitfalls that fail silently

| Symptom | Cause |
|---|---|
| Everything renders unstyled, no errors | Missing `import "<pkg>/styles"` |
| Import error: `DialogContent` not exported (vanilla/wc) | Compound parts exist only in React, Solid and Angular. Use the family's single factory/element |
| Chart / RichText / Map / Camera renders nothing | Optional peer dep not installed |
| A `zen-*` class you wrote has no effect | Consumer builds don't generate prefixed utilities. Use tokens or your own classes |
| Select code from a React example fails in Solid | It used React-only compound parts. Use `<Select options={…} />`, which every binding takes |
| `toast({ title })` does nothing in Solid | The object form is React/vanilla-only. Use `toast("…")` / `toast.success("…")` |

## References

- [references/catalogue.md](references/catalogue.md): the full component
  catalogue, every family, grouped, with a one-line "what it is for". Read it
  whenever choosing a component.
- [references/api/](references/api/): one file per family with the real
  props (names, types, variant unions, JSDoc), generated from the React
  source types. `index.md` there maps every export to its file. Read the
  file for a component BEFORE using it; the props you remember from shadcn
  or Radix are not always the props here.
- Each installed package also ships `AGENTS.md` at its root (in
  `node_modules/@algorisys/zen-ui-<binding>/AGENTS.md`) with the same
  catalogue plus that binding's idiom.

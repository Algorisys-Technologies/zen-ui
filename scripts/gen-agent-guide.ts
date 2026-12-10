/**
 * Generates AGENTS.md — the guide an LLM coding agent reads when it CONSUMES
 * zen-ui, so it picks the right component and the right binding instead of
 * inventing one or reaching for a divergent name.
 *
 * Why generated, not hand-written: the catalogue is exactly the "which
 * component is right" map, and its single source of truth already exists —
 * `packages/react/src/nav.ts`, whose `description` field is the reference
 * binding's one-line "what it is for". A hand-kept second copy would drift the
 * way the landing page once drifted 16 entries from the sidebar. So this reads
 * nav.ts (the reference binding wins, per scripts/bindings.mjs) and re-emits
 * the guide; nothing is typed twice.
 *
 * It writes FIFTEEN files from that one source:
 *   - AGENTS.md at the repo root — for an agent working in this repo, and the
 *     canonical copy.
 *   - packages/<binding>/AGENTS.md — one per binding, so a consumer's agent
 *     finds it in node_modules. Each carries that binding's own consume-idiom
 *     header (JSX vs factory vs custom element) above the shared catalogue.
 *     These are in each package's `files` allowlist, so they publish.
 *   - skills/zen-ui/SKILL.md + references/catalogue.md — the same content as a
 *     Claude Code skill. AGENTS.md is the passive layer (read if the agent
 *     looks in node_modules); the skill is the active one — its description
 *     triggers loading whenever the agent builds UI in a consuming project.
 *     One skill for all five bindings: picking the binding is step 1 inside it.
 *     The catalogue is a lazy-loaded reference so SKILL.md stays token-cheap.
 *   - packages/<binding>/skills/zen-ui/* — the SAME two skill files, copied
 *     into each binding so they publish (each package's `files` lists
 *     `skills`). Identical on purpose: it is one skill that begins by picking
 *     the binding, so a consumer installs it from whichever package they have
 *     (`cp -r node_modules/@algorisys/zen-ui-<b>/skills/zen-ui .claude/skills/`)
 *     and gets the same thing four ways.
 *
 * Usage:
 *   bun run scripts/gen-agent-guide.ts            # write the files
 *   bun run scripts/gen-agent-guide.ts --check    # assert they are in sync (CI)
 *
 * The --check mode is wired into `bun run check`. It regenerates in memory and
 * diffs against disk, so a component added to nav.ts without regenerating this
 * fails the same gate as any other drift — that is the "kept updated" contract.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { NAV, type NavGroup } from "../packages/react/src/nav.ts";
import { BINDINGS as ALL_BINDINGS } from "./bindings.mjs";

/**
 * Only RELEASED bindings. A binding still being ported (`inProgress` in
 * bindings.mjs) is not in a consumer's agent guide: an agent told it exists
 * would recommend a package nobody can install.
 */
const BINDINGS = ALL_BINDINGS.filter((b) => !(b as { inProgress?: boolean }).inProgress);

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * How each binding is actually consumed. React is the reference; the others are
 * one design system with a different renderer. The example is the SAME Button,
 * so a reader sees precisely what changes between bindings and nothing else.
 */
const IDIOM: Record<string, { renderer: string; example: string }> = {
  react: {
    renderer: "JSX components (Radix-backed). This is the reference API.",
    example: `import { Button } from "@algorisys/zen-ui-react";
import "@algorisys/zen-ui-react/styles";

<Button variant="solid" color="primary">Save</Button>;`,
  },
  solid: {
    renderer: "JSX components (Kobalte-backed). Mirrors the React API.",
    example: `import { Button } from "@algorisys/zen-ui-solid";
import "@algorisys/zen-ui-solid/styles";

<Button variant="solid" color="primary">Save</Button>;`,
  },
  vanilla: {
    renderer:
      "Framework-free factories. Each factory takes a props object and returns a handle whose `.el` is the DOM node. No JSX and no compound child components: a family is one data-driven factory.",
    example: `import { Button } from "@algorisys/zen-ui-vanilla";
import "@algorisys/zen-ui-vanilla/styles";

const btn = Button({ variant: "solid", color: "primary", children: "Save" });
document.body.append(btn.el);`,
  },
  "web-components": {
    renderer:
      "Native custom elements over the vanilla factories. Importing the package registers every <zen-*> element as a side effect (about 1.4 MB gzip) and re-exports the vanilla factories; importing `@algorisys/zen-ui-web-components/elements/<name>` registers just that element (a button is about 34 kB). Prefer the per-element import in an app that uses a few elements.",
    example: `import "@algorisys/zen-ui-web-components/elements/button";  // registers <zen-button> only
import "@algorisys/zen-ui-web-components/styles";
// or: import "@algorisys/zen-ui-web-components";             // registers every <zen-*> element

<zen-button variant="solid" color="primary">Save</zen-button>`,
  },
  angular: {
    renderer:
      "Native Angular 22 standalone components and directives (signal inputs, zoneless-ready). Depends on Angular and its CDK only. Where React renders one native element, Angular uses an attribute selector on that element (`button[zenButton]`); where React takes a render prop, Angular takes an `<ng-template>`.",
    example: `// angular.json → "styles": ["node_modules/@algorisys/zen-ui-angular/style.css", "src/styles.css"]
import { Component } from "@angular/core";
import { Button } from "@algorisys/zen-ui-angular";

@Component({
  selector: "app-save",
  imports: [Button],
  template: \`<button zenButton variant="solid" color="primary">Save</button>\`,
})
export class SaveButton {}`,
  },
};

/** Groups that describe components a consumer picks from. `catalogue: false` is
 *  sidebar-only chrome (Getting started); we skip it. Patterns stay in — they
 *  are compositions, and an agent choosing "how do I build a list report" wants
 *  them — but are flagged so nobody imports one as a component. */
const catalogueGroups = (): NavGroup[] => NAV.filter((g) => g.catalogue !== false);

const renderCatalogue = (): string => {
  const parts: string[] = [];
  for (const group of catalogueGroups()) {
    const composed = group.components === false;
    parts.push(`### ${group.title}${composed ? " (compositions, not exported components)" : ""}`);
    parts.push("");
    for (const item of group.items) {
      // Getting-started aside: items without a description are routes, not
      // components (Welcome, Customizing). They live in a skipped group anyway.
      if (!item.description) continue;
      parts.push(`- **${item.label}**: ${item.description}`);
    }
    parts.push("");
  }
  return parts.join("\n").trimEnd();
};

const DIVERGENCES = `## Binding divergences an agent must know

The bindings are one API with five renderers, but three differences are
structural. Reaching for the React shape in another binding is a bug, not a
missing export:

- **Compound parts exist only in React, Solid and Angular.** \`DialogContent\`,
  \`TabsList\`, \`AccordionItem\`, \`SelectTrigger\` and the like are child
  components you compose (in **Angular** they are directives and
  \`<ng-template>\`s: \`<ng-template zenDialogContent>\`). The **vanilla** and **web-components** bindings expose
  each family as ONE factory (or one \`<zen-*>\` element) that takes data. There
  is nothing to name the parts. Do not import \`DialogContent\` from
  \`@algorisys/zen-ui-vanilla\`; it does not exist by design.
- **Select.** Every binding takes the data-driven form:
  \`<Select options={…} label placeholder onChange />\`, where \`onChange\` gets the
  value string or null. Write that; it runs anywhere. React ALSO exports the
  Radix compound parts (\`SelectTrigger\`, \`SelectContent\`, \`SelectItem\`, …),
  which exist only there.
- **Toast.** Every binding takes the Solid binding's calls: \`toast("Saved")\`,
  \`toast.success\`, \`toast.error\`, \`toast.loading\` (pass its id to
  \`toast.success(msg, { id })\` to replace it), \`toast.promise\`,
  \`toast.dismiss(id)\`, plus a \`<Toaster position>\`. Write those. React and
  vanilla also take \`toast({ title, description, variant })\`, which Solid
  does not.
- **All bindings share one version** (since 14.2.0): \`14.3.0\` of every
  package is the same release. Rarely, a component new in
  \`@algorisys/zen-ui-solid\` reaches the other bindings a release later; check
  the installed package's exports before using a very recent addition outside
  Solid.`;

/**
 * The licence, stated where an agent will actually read it.
 *
 * These guides are what a consumer's agent reads BEFORE it recommends zen-ui,
 * and they said nothing about the terms — so an agent would cheerfully add a
 * zen-ui dependency to a for-profit product it is not licensed for, and call it
 * open source in the PR description. Neither is a code mistake, which is why no
 * other check in the repo can catch it.
 *
 * Deliberately short, and deliberately not folded into RULES: everything there
 * is about making a component render, and a reader skimming for API facts
 * should not have to parse permission facts to get at them. The two lines that
 * earn their place are the ones this class of licence gets wrong — that
 * "noncommercial" still excludes internal tools at a for-profit company, and
 * that source-available is not open source.
 */
const LICENSING = `## Licence: check this before adding a zen-ui dependency

zen-ui is copyright **Algorisys Technologies Pvt. Ltd** and **source-available, not open
source**:
[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)
(SPDX \`PolyForm-Noncommercial-1.0.0\`).

- **Free, no permission needed:** personal and hobby projects, learning,
  experiments, research, and use by schools, universities, registered charities,
  public research bodies and government institutions.
- **Needs a licence first:** anything commercial. That **includes internal
  tools at a for-profit company** and client work; "not sold to anyone" is not
  the same as noncommercial. A licence is granted by Algorisys Technologies Pvt. Ltd and
  asked for through the contact form at <https://algorisys.com/contact/> (or by
  email, <pillai.rajesh@gmail.com>); see \`COMMERCIAL.md\`, shipped in each
  package and at
  <https://github.com/Algorisys-Technologies/zen-ui/blob/main/COMMERCIAL.md>.

If you are working on a commercial project, surface this to the user before
adding the dependency rather than after. Do not describe zen-ui as open source:
the Open Source Definition forbids restricting the field of use, so a
noncommercial condition disqualifies it regardless of the source being public.`;

const RULES = `## Rules that apply in every binding

- **You must import the stylesheet.** \`import "<pkg>/styles";\` once at your
  app entry. Without it, components render unstyled, because utilities resolve to
  nothing. An optional element reset is a separate opt-in: \`import "<pkg>/preflight";\`.
- **If you import both, preflight goes FIRST.** The reset sets
  \`background-color: transparent\` on \`[type="button"]\`. That is an attribute selector,
  so it has the same specificity as \`.zen-bg-zen-primary\`. A tie is broken by source
  order, so importing preflight SECOND makes it win and every solid \`<Button>\`
  renders invisible. Nothing errors and the build stays green.
- **Utilities are prefixed \`zen-\`; variants sit outside the prefix**:
  \`hover:zen-bg-zen-primary\`, \`data-[state=open]:zen-p-4\`, \`!zen-p-4\`. You
  rarely write these as a consumer, but if you extend a component's class, keep
  the prefix.
- **Theming is \`--zen-*\` custom properties. That is the whole public surface.**
  Override them in your own CSS. Five built-in themes switch via
  \`data-theme\`: \`default\`, \`zen-theme\`, \`dark\`, \`paper\`, \`blue\`.
- **Heavy components need an optional peer dep.** Chart wants \`recharts\`,
  RichText wants jodit, Map wants \`leaflet\`, Camera wants \`react-webcam\`. They
  lazy-load it; install it when you use one.`;

/**
 * The Claude Code skill. Same source of truth, different activation: the
 * `description` frontmatter makes an agent load this on its own whenever it
 * builds UI in a project that depends on a zen-ui package — no wiring in the
 * consumer's CLAUDE.md needed. The body is workflow-shaped (what to check, in
 * what order, what fails silently) rather than catalogue-shaped; the catalogue
 * itself is a reference file the agent reads only when choosing a component.
 *
 * The generated-file notice sits AFTER the frontmatter — an HTML comment above
 * the opening `---` would stop the frontmatter parsing as frontmatter.
 */
const skillDoc = (): string => `---
name: zen-ui
description: Build UI with the zen-ui design system (@algorisys/zen-ui-react, -solid, -vanilla, -web-components, -angular). Use when adding or modifying ANY user interface in a project that depends on a zen-ui package (forms, dialogs, tables, date/time pickers, navigation, dashboards, app shells), or when theming or styling such a project. Covers picking the right component, required style imports, theming via --zen-* tokens, and the API differences between the five bindings.
---

${GENERATED_NOTICE("packages/react/src/nav.ts (via scripts/gen-agent-guide.ts)")}

# Building UI with zen-ui

zen-ui is one shadcn/Radix-style design system shipped as five framework
bindings that share one design core. A component present in one binding exists
in all of them. There are roughly 80 families, from primitives (Button, Dialog, Select)
through data-heavy surfaces (DataTable, TreeTable, Pivot, PlanningCalendar) to
a full app frame (ShellBar, Sidebar, FlexibleColumnLayout, DynamicPage).

${LICENSING}

## Workflow

1. **Identify the binding** from the project's \`package.json\`:

   | Dependency | Binding | Idiom |
   |---|---|---|
   | \`@algorisys/zen-ui-react\` | React | JSX components (Radix-backed). The reference API. |
   | \`@algorisys/zen-ui-solid\` | Solid | JSX components (Kobalte-backed). Mirrors the React API. |
   | \`@algorisys/zen-ui-vanilla\` | Vanilla | Factories: props object in, handle out; \`handle.el\` is the DOM node. |
   | \`@algorisys/zen-ui-web-components\` | Web Components | \`<zen-*>\` custom elements; importing the package registers all of them, \`/elements/<name>\` registers one. |
   | \`@algorisys/zen-ui-angular\` | Angular | Standalone components and directives; attribute selectors on native elements (\`button[zenButton]\`), \`<ng-template>\` where React takes a render prop. |

2. **Check the catalogue before building anything by hand.** Read
   [references/catalogue.md](references/catalogue.md) and match the task to a
   component's description. If zen-ui has it, use it. Do not compose a
   date-range picker out of two inputs when \`DateRangePicker\` exists, and do
   not reach for raw shadcn/Radix alongside it.

3. **Read the component's API file before writing props.** Each family has
   [references/api/](references/api/)\`<family>.md\` with the real props,
   types and docs, extracted from the React source by the TypeScript compiler.
   [references/api/index.md](references/api/index.md) maps every export to its
   file. Do not guess prop names or variant values; guessed props fail
   silently as unknown attributes.

4. **Verify the setup rules below.** The failure they prevent is silent:
   the build passes and the page renders wrong.

## Setup rules (every binding)

- **The stylesheet import is mandatory.** Once, at the app entry:
  \`import "<pkg>/styles";\`. Without it components render completely unstyled.
  Nothing errors, and the build stays green.
- **The element reset is opt-in and separate**: \`import "<pkg>/preflight";\`.
  Do not add it to an app that has its own reset. **If you import both, preflight
  goes FIRST.** It sets \`background-color: transparent\` on \`[type="button"]\`,
  which ties with \`.zen-bg-zen-primary\` on specificity, so importing it second
  makes it win and every solid \`<Button>\` renders invisible.
- **Heavy components need an optional peer dep**, lazy-loaded on use:
  Chart → \`recharts\`, RichText → jodit, Map → \`leaflet\` (+ \`react-leaflet\`
  in React), Camera → \`react-webcam\`. Install the dep when you use the
  component; without it the component has nothing to load.

${DIVERGENCES}

Same component, all five idioms:

\`\`\`tsx
// React / Solid
import { Button } from "@algorisys/zen-ui-react"; // or -solid
import "@algorisys/zen-ui-react/styles";
<Button variant="solid" color="primary">Save</Button>;
\`\`\`

\`\`\`ts
// Vanilla
import { Button } from "@algorisys/zen-ui-vanilla";
import "@algorisys/zen-ui-vanilla/styles";
const btn = Button({ variant: "solid", color: "primary", children: "Save" });
document.body.append(btn.el);
\`\`\`

\`\`\`html
<!-- Web Components (import "@algorisys/zen-ui-web-components" once) -->
<zen-button variant="solid" color="primary">Save</zen-button>
\`\`\`

\`\`\`ts
// Angular (stylesheet listed once in angular.json "styles")
import { Button } from "@algorisys/zen-ui-angular";
@Component({ imports: [Button], template: \`<button zenButton variant="solid" color="primary">Save</button>\` })
\`\`\`

## Theming and styling

- **Theming is \`--zen-*\` custom properties. That is the whole public
  surface.** Override them in the consuming app's CSS. Five built-in themes
  switch via \`data-theme\` on any ancestor: \`default\`, \`zen-theme\`, \`dark\`,
  \`paper\`, \`blue\`.
  Do not fork component source or patch generated CSS to restyle.
- **zen-ui's utilities are prefixed \`zen-\`** (\`zen-p-4\`,
  \`hover:zen-bg-zen-primary\`). The consuming app's Tailwind/UnoCSS does NOT
  generate these, so writing new \`zen-*\` classes in app code produces nothing.
  To adjust a component: pass \`className\`/\`class\` with the app's own
  utilities, or override \`--zen-*\` tokens.
- A dark panel inside a light page (or vice versa) is the \`Theme\` component /
  a nested \`data-theme\`, not manual color overrides.

## Pitfalls that fail silently

| Symptom | Cause |
|---|---|
| Everything renders unstyled, no errors | Missing \`import "<pkg>/styles"\` |
| Import error: \`DialogContent\` not exported (vanilla/wc) | Compound parts exist only in React, Solid and Angular. Use the family's single factory/element |
| Chart / RichText / Map / Camera renders nothing | Optional peer dep not installed |
| A \`zen-*\` class you wrote has no effect | Consumer builds don't generate prefixed utilities. Use tokens or your own classes |
| Select code from a React example fails in Solid | It used React-only compound parts. Use \`<Select options={…} />\`, which every binding takes |
| \`toast({ title })\` does nothing in Solid | The object form is React/vanilla-only. Use \`toast("…")\` / \`toast.success("…")\` |

## References

- [references/catalogue.md](references/catalogue.md): the full component
  catalogue, every family, grouped, with a one-line "what it is for". Read it
  whenever choosing a component.
- [references/api/](references/api/): one file per family with the real
  props (names, types, variant unions, JSDoc), generated from the React
  source types. \`index.md\` there maps every export to its file. Read the
  file for a component BEFORE using it; the props you remember from shadcn
  or Radix are not always the props here.
- Each installed package also ships \`AGENTS.md\` at its root (in
  \`node_modules/@algorisys/zen-ui-<binding>/AGENTS.md\`) with the same
  catalogue plus that binding's idiom.
`;

/** The skill's lazy-loaded catalogue reference — nav.ts descriptions, same as
 *  the AGENTS.md catalogue, kept out of SKILL.md so the always-loaded part
 *  stays small. */
const catalogueDoc = (): string => `${GENERATED_NOTICE("packages/react/src/nav.ts (via scripts/gen-agent-guide.ts)")}

# zen-ui component catalogue

Each entry is the component's name and what it is *for*. Match the task to the
description, then import the name from your binding's package.

${renderCatalogue()}
`;

/**
 * Styling guidance. It is here rather than only in docs/ because the mistake it
 * prevents is one an AGENT makes at scale: bulk-rewriting an app's styles into
 * `zen-*` utilities, which silently produce no CSS, and then concluding the
 * preset is missing a spacing scale. That happened to a real consumer, who
 * reverted two-thirds of their styles to inline `style` attributes to work
 * around a problem that was not there.
 */
const STYLING = `## Styling your own markup: do not write \`zen-\` classes by default

The stylesheet you import (\`<pkg>/styles\`) is a **closed set**: UnoCSS generated
it by scanning zen-ui's own source, so it contains exactly the utilities zen-ui's
components use and nothing else. It never saw your app.

A \`zen-\` class you write in your own markup therefore produces **no CSS** unless
zen-ui already uses that identical class. It fails silently: no error, no
warning, a green build and an unstyled element.

**Use your app's own styling system for your own markup.** Plain Tailwind or
UnoCSS utilities, CSS modules, whatever you already have. The \`zen-\` prefix
exists so zen-ui cannot collide with your CSS; it is not a vocabulary offered to
you.

If you genuinely want to author \`zen-\` utilities, run UnoCSS over your own
source with zen-ui's preset:

\`\`\`ts
// uno.config.ts, in YOUR app
import { defineConfig, presetUno } from "unocss";
import { ZEN_PREFIX, zenUnoTheme, zenAnimationsPreset } from "@algorisys/zen-ui-core/uno-preset";

export default defineConfig({
  presets: [presetUno({ prefix: ZEN_PREFIX }), zenAnimationsPreset],
  theme: zenUnoTheme,
});
\`\`\`

Two things NOT to conclude when a \`zen-\` class does nothing:

- **Not "the preset has no spacing scale."** It does. \`zen-p-7\`, \`zen-p-9\`,
  \`zen-p-0.5\`, \`zen-py-3.5\`, \`zen-gap-1.5\` and arbitrary values like
  \`zen-p-[10px]\`, \`zen-text-[0.7rem]\`, \`zen-grid-cols-[1fr_1fr]\` all generate
  when UnoCSS is actually run over the file that uses them.
- **Not "the token is missing."** Check the spelling first. \`muted-fg\`, not
  \`muted-foreground\`; there is no \`card\` colour, so use \`background\`.

To restyle zen-ui's OWN components, override \`--zen-*\` custom properties. That
is the supported theming surface and it needs no build step.
`;

/** The shared body every copy carries: licence + catalogue + divergences + rules.
 *  Licence first, because it is the only part that can make the rest moot, and
 *  because the catalogue below it is ~80 entries of scrolling. */
const body = (): string => `${LICENSING}

## How to choose a component

Each entry is the component's name and what it is *for*. Match the task to the
description, then import the name from your binding's package.

${renderCatalogue()}

${DIVERGENCES}

${STYLING}

${RULES}
`;

const GENERATED_NOTICE = (from: string) =>
  `<!-- GENERATED FILE: do not edit by hand.
     Source: ${from}
     Regenerate: bun run gen:agent-guide  (checked by \`bun run check\`) -->`;

/** The repo-root copy: all five bindings, for an agent working in this repo. */
const rootDoc = (): string => {
  const bindingRows = BINDINGS.map(
    (b) => `| **${b.label}** | \`${b.pkg}\` | ${IDIOM[b.id]?.renderer ?? ""} |`,
  ).join("\n");
  const examples = BINDINGS.map(
    (b) => `**${b.label}**\n\n\`\`\`${b.id === "web-components" ? "tsx" : b.id === "react" || b.id === "solid" ? "tsx" : "ts"}\n${IDIOM[b.id]?.example ?? ""}\n\`\`\``,
  ).join("\n\n");

  return `${GENERATED_NOTICE("packages/react/src/nav.ts (via scripts/gen-agent-guide.ts)")}

# zen-ui for AI coding agents

zen-ui is one shadcn/Radix-style design system shipped as five framework
bindings that share one design core. A component present in one binding exists
in all of them. Pick the binding that matches your app, then pick the
component from the catalogue below.

## Pick your binding

| Binding | Package | How you consume it |
|---|---|---|
${bindingRows}

${examples}

${body()}`;
};

/**
 * Web components only: which `elements/<module>` registers a tag, for the tags
 * whose module is not named after them. Read from the element sources at
 * generation time, so check:agent-guide fails when an element moves and this
 * table does not. A tag in a module named after it (`zen-button` ->
 * `elements/button`) or after its family (`zen-alert-title` -> `elements/alert`)
 * is left out: that rule is stated, and listing 200 obvious rows would bury the
 * 34 that are not.
 */
const wcElementModules = (): string => {
  const dir = resolve(root, "packages/web-components/src/elements");
  const rows: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts").sort()) {
    const mod = file.slice(0, -3);
    const src = readFileSync(resolve(dir, file), "utf8");
    for (const [, tag] of src.matchAll(/tag:\s*"zen-([a-z0-9-]+)"/g)) {
      if (tag === mod || tag.startsWith(`${mod}-`)) continue;
      rows.push(`| \`<zen-${tag}>\` | \`elements/${mod}\` |`);
    }
  }
  return `## Importing one element

\`import "@algorisys/zen-ui-web-components/elements/<module>"\` registers only
the elements that module defines, so a page pays for what it uses rather than
the whole package. The module is named after the tag without \`zen-\`
(\`<zen-event-calendar>\` -> \`elements/event-calendar\`), and a family's parts
come with the family (\`<zen-alert-title>\` -> \`elements/alert\`). These are
the exceptions:

| Tag | Module |
|---|---|
${rows.join("\n")}

Import \`@algorisys/zen-ui-web-components/styles\` once either way. With
\`<zen-locale-provider>\`, import \`elements/locale-provider\` first, so the
provider is defined before the elements inside it are built. Importing the
package root still registers every element, as before.
`;
};

/** A per-binding copy: that binding's idiom on top, then the shared body. */
const bindingDoc = (b: (typeof BINDINGS)[number]): string => {
  const idiom = IDIOM[b.id];
  const lang = b.id === "vanilla" || b.id === "angular" ? "ts" : "tsx";
  return `${GENERATED_NOTICE("../../packages/react/src/nav.ts (via scripts/gen-agent-guide.ts)")}

# ${b.pkg} for AI coding agents

The **${b.label}** binding of zen-ui. ${idiom?.renderer ?? ""}

zen-ui ships five bindings that share one API and one design core; this file is
for agents targeting **${b.label}**. The other bindings,
${BINDINGS.filter((o) => o.id !== b.id)
  .map((o) => `\`${o.pkg}\``)
  .join(", ")}, expose the same catalogue with their own idiom.

\`\`\`${lang}
${idiom?.example ?? ""}
\`\`\`

> This package also ships the same guidance as a Claude Code **skill** that
> loads itself whenever an agent builds UI here. Install it once per project:
> \`cp -r node_modules/${b.pkg}/skills/zen-ui .claude/skills/\`

${b.id === "web-components" ? `${wcElementModules()}\n` : ""}${body()}`;
};

/** Every file this generator owns: path on disk -> desired contents. */
const targets = (): Array<{ path: string; content: string }> => {
  const files: Array<{ path: string; content: string }> = [
    { path: resolve(root, "AGENTS.md"), content: rootDoc() },
    { path: resolve(root, "skills/zen-ui/SKILL.md"), content: skillDoc() },
    { path: resolve(root, "skills/zen-ui/references/catalogue.md"), content: catalogueDoc() },
  ];
  for (const b of BINDINGS) {
    files.push({ path: resolve(root, b.dir, "AGENTS.md"), content: bindingDoc(b) });
    // The published copy of the skill — identical per binding, see header.
    files.push({ path: resolve(root, b.dir, "skills/zen-ui/SKILL.md"), content: skillDoc() });
    files.push({
      path: resolve(root, b.dir, "skills/zen-ui/references/catalogue.md"),
      content: catalogueDoc(),
    });
  }
  return files;
};

const check = process.argv.includes("--check");
let drift = 0;

for (const { path, content } of targets()) {
  const rel = path.replace(`${root}/`, "");
  if (check) {
    let current = "";
    try {
      current = readFileSync(path, "utf8");
    } catch {
      current = "";
    }
    const ok = current === content;
    if (!ok) drift++;
    console.log(`  ${ok ? "ok  " : "FAIL"} ${rel}${ok ? "" : "  (stale — run `bun run gen:agent-guide`)"}`);
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    console.log(`  wrote ${rel}`);
  }
}

if (check) {
  console.log(drift ? `\n${drift} FILE(S) STALE\n` : "\nall agent guides in sync\n");
  process.exit(drift ? 1 : 0);
}

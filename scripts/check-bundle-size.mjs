/**
 * What a consumer actually ships.
 *
 * The number on disk is not the answer: dist/index.js is ~1.1 MB because vite
 * deliberately keeps whitespace in lib+ES mode to preserve ~1600 @__PURE__
 * annotations. The consumer's bundler minifies and tree-shakes it. The only
 * honest measurement is to BE a consumer, so this builds three real apps against
 * the built dist and weighs the output.
 *
 * It exists because "how big is zen-ui" had a bad answer for a long time: a
 * single <Button> cost 151 kB gzipped — 59% of the entire library — and
 * importing nine components added 330 BYTES on top. Tree-shaking was not
 * happening at all. Two settings fix it and NEITHER WORKS ALONE:
 *
 *   - vite.config.lib.ts  preserveModules: true   (one file per module)
 *   - package.json        sideEffects: [...css]   (modules are droppable)
 *
 * Bundled into one module, sideEffects is all-or-nothing and the blob is used.
 * Split into modules without sideEffects, rollup assumes each might do something
 * on import and keeps them all. Together: 151 kB -> 17 kB for a Button.
 *
 * The budgets below are ceilings with headroom, not targets. If one trips, run
 * with --report to see what got pulled in. Do not raise a budget to make it pass
 * without knowing which import chain grew — that is the failure this catches.
 *
 * Usage: node scripts/check-bundle-size.mjs [--report]
 * Usage: node scripts/check-bundle-size.mjs solid   # one binding's cases only
 * Usage: node scripts/check-bundle-size.mjs angular # Angular: real `ng build` consumers
 * Requires: bun run build:lib && bun run build:lib:solid
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, resolve } from "node:path";
import { ANGULAR_PENDING } from "./port-queue.mjs";

const REPORT = process.argv.includes("--report");
// `node scripts/check-bundle-size.mjs solid` weighs one binding's cases only — a
// binding-only release ("ship solid") rebuilt just that dist. No argument: all.
const ONLY = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ROOT = resolve(import.meta.dirname, "..");

// Drive vite through the runtime already running this script + the locally
// installed vite CLI, not `npx vite`. `npx` is not guaranteed on PATH (a node
// install without npm, or a bun-only shell), and when it is missing every case
// dies with "Executable not found in $PATH: npx" and reports as "build failed" —
// which reads exactly like a size regression and is not one. process.execPath is
// always present and vite is a workspace dependency, so this path always resolves.
// Same fix as scripts/dev-all.mjs.
const VITE_BIN = resolve(ROOT, "node_modules/vite/bin/vite.js");

/** gzipped KB is what crosses the wire; that is the number worth budgeting. */
const CASES = [
  {
    binding: "react",
    name: "one Button",
    budgetKB: 30, // was 151 before tree-shaking worked
    code: `import { Button } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")).render(<Button>Hi</Button>);`,
  },
  {
    binding: "react",
    name: "nine components",
    budgetKB: 80, // was 151 — indistinguishable from one Button, which was the tell
    code: `import { Button, Input, Card, Dialog, DialogContent, Select, Checkbox, Badge, Tabs } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")).render(<Card><Button>a</Button><Input /><Checkbox /><Badge>b</Badge><Tabs /><Select /><Dialog><DialogContent>x</DialogContent></Dialog></Card>);`,
  },
  /* The two schedule components, and the pair together.
   *
   * The PAIR is the one with teeth. They share ~750 lines of renderer
   * (gantt/schedule-grid.tsx) and a core module, so importing both costs 5 kB
   * more than importing one. Duplicate that renderer — the obvious thing a
   * future change does when the seam gets awkward — and the pair goes to about
   * 108 kB, which this budget catches and nothing else in the repo would.
   * Measured 2026-07-31: 55 / 53 / 60.
   *
   * Raised by 10 kB each for 12.3.0, by decision and with the cause measured:
   * every translated component imports the message catalogue as one object
   * (722 messages, 9.3 kB gzip minified), so a bundler cannot keep only the
   * keys a page uses. Measured 2026-11-05: 66 / 70 / 76. Splitting the
   * catalogue per namespace would give it back (todo.md); a duplicated
   * renderer still lands near 118 kB, well over these.
   *
   * The PAIR raised 85 -> 90 for 13.5.0, the same way. It had no headroom left
   * to trip honestly with: measured at 13.4.1 it was 87,076 bytes, 85.04 kB,
   * passing a ceiling of 85 only because the figure is rounded. The axis
   * scrollbar then added 862 bytes to schedule-grid.tsx and to nothing else
   * (Gantt 75,151 -> 76,055, ProductionSchedule 79,482 -> 80,332, the pair
   * 87,076 -> 87,938): no import chain grew, the shared renderer got longer.
   * Measured 2026-11-20: 74 / 78 / 86. The two singles keep their 80; watch
   * ProductionSchedule, which is the next one out of room. */
  {
    binding: "react",
    name: "Gantt",
    budgetKB: 80,
    code: `import { Gantt } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.body).render(<Gantt tasks={[]} />);`,
  },
  {
    binding: "react",
    name: "ProductionSchedule",
    budgetKB: 80,
    code: `import { ProductionSchedule } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.body).render(<ProductionSchedule resources={[]} operations={[]} />);`,
  },
  /* Back to 90 after the catalogue split (2026-12-01): 91,884 B, down from
   * 92,854 B. It was raised to 92 for react 13.10.0 because every translated
   * component carried the calendar and picker strings; message-registry.ts now
   * keeps those in a group only the calendar family loads.
   * Raised to 92 for react 14.11.0 (2026-12-19, the owner's call: features are
   * still being added): 93,270 B. The schedules use Tooltip, which now carries
   * core/scroll-mark (the focus-scroll fix) and a TooltipTrigger wrapper. */
  {
    binding: "react",
    name: "both schedules (shared renderer)",
    budgetKB: 92,
    code: `import { Gantt, ProductionSchedule } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.body).render(<><Gantt tasks={[]} /><ProductionSchedule resources={[]} operations={[]} /></>);`,
  },
  /* DataTable. Measured 2026-11-26 (13.8.0): 153,387 B gzip, 150 kB — 11 kB over
   * Solid's 139 because React's row/column drag uses @dnd-kit (61K source) where
   * Solid's does not. The rest is the same as Solid's: the component, tailwind-merge,
   * @tanstack/table-core, the message catalogue, @tanstack/virtual, Radix's menu
   * in place of Kobalte's. ~5 kB headroom; --report shows which chunk grew. */
  /* Measured 2026-11-30 (react 13.9.0): 75,332 B gzip. Solid's is 71,867; the
   * gap is Radix's popover against Kobalte's. Same shared tax as Solid's (the
   * message catalogue and tailwind-merge). */
  {
    binding: "react",
    name: "EventCalendar",
    budgetKB: 78,
    code: `import { EventCalendar } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.body).render(<EventCalendar events={[]} />);`,
  },
  {
    binding: "react",
    name: "DataTable",
    budgetKB: 155,
    code: `import { DataTable } from "@algorisys/zen-ui-react";
import { createRoot } from "react-dom/client";
createRoot(document.body).render(<DataTable data={[]} columns={[]} />);`,
  },
  {
    binding: "solid",
    name: "one Button",
    budgetKB: 30, // was 83
    code: `import { Button } from "@algorisys/zen-ui-solid";
import { render } from "solid-js/web";
render(() => <Button>Hi</Button>, document.getElementById("root"));`,
  },
  /* Solid's heavy components — the binding in production had only "one Button"
   * here until 13.8.0, so a Solid-only release (ship:check solid) weighed nothing
   * that is actually heavy. Same cases and the same reasoning as React's above:
   * the PAIR is the one with teeth, since the two schedules share
   * gantt/schedule-grid.tsx and a core module — import both and pay 88 kB, not
   * the 137 kB two copies of the renderer would cost.
   *
   * Measured 2026-11-26 (13.8.0), gzip bytes: Gantt 78,030; ProductionSchedule
   * 62,130; the pair 90,117; DataTable 142,358. Budgets sit ~4 kB over each.
   * Solid's ProductionSchedule is 17 kB under React's, so it gets its own,
   * tighter ceiling rather than inheriting React's 80.
   *
   * DataTable's 139 kB is real, not a duplication: by source size it is the
   * component itself (122K), tailwind-merge (80K, cn(), paid by every component),
   * @tanstack/table-core (76K), the message catalogue (44K), @tanstack/virtual
   * (31K) and Kobalte's menu (28K). If it trips, --report shows which chunk grew. */
  {
    binding: "solid",
    name: "Gantt",
    budgetKB: 80,
    code: `import { Gantt } from "@algorisys/zen-ui-solid";
import { render } from "solid-js/web";
render(() => <Gantt tasks={[]} />, document.body);`,
  },
  {
    binding: "solid",
    name: "ProductionSchedule",
    budgetKB: 65,
    code: `import { ProductionSchedule } from "@algorisys/zen-ui-solid";
import { render } from "solid-js/web";
render(() => <ProductionSchedule resources={[]} operations={[]} />, document.body);`,
  },
  {
    binding: "solid",
    name: "both schedules (shared renderer)",
    budgetKB: 94,
    code: `import { Gantt, ProductionSchedule } from "@algorisys/zen-ui-solid";
import { render } from "solid-js/web";
render(() => <><Gantt tasks={[]} /><ProductionSchedule resources={[]} operations={[]} /></>, document.body);`,
  },
  /* Measured 2026-11-30 (solid 13.9.0): 71,867 B gzip. By minified size, the
   * message catalogue (41K) and tailwind-merge (28K) are the shared tax every
   * translated component pays; the calendar's own views, item and core maths
   * are ~35K, the icon table 8K, Kobalte's popover the rest. */
  {
    binding: "solid",
    name: "EventCalendar",
    budgetKB: 74,
    code: `import { EventCalendar } from "@algorisys/zen-ui-solid";
import { render } from "solid-js/web";
render(() => <EventCalendar events={[]} />, document.body);`,
  },
  {
    binding: "solid",
    name: "DataTable",
    budgetKB: 145,
    code: `import { DataTable } from "@algorisys/zen-ui-solid";
import { render } from "solid-js/web";
render(() => <DataTable data={[]} columns={[]} />, document.body);`,
  },
  {
    binding: "vanilla",
    name: "one Button",
    /**
     * 30, the same as the other two, because the measured number is the same: 17 kB.
     *
     * That is worth knowing rather than assuming. A binding with no framework
     * "obviously" ought to be smaller, and it is not — measured, 81 kB of the 92 kB
     * raw payload is tailwind-merge, which `cn()` requires. React and Solid pay the
     * identical bill and externalise their frameworks, so all three land at ~17 kB.
     * The framework was never the weight; the design system is.
     *
     * So this budget guards the same thing theirs do: if it trips, something got
     * pulled in that should not have been. Run with --report and find the chain.
     * Do not raise it to make it pass.
     */
    budgetKB: 30,
    code: `import { Button } from "@algorisys/zen-ui-vanilla";
document.getElementById("root").append(Button({ children: "Hi" }).el);`,
  },
  /* Measured 2026-11-30 (vanilla 13.9.0): 51,952 B gzip, 20 kB under the
   * framework bindings: no framework runtime and no popover primitive library. */
  {
    binding: "vanilla",
    name: "EventCalendar",
    budgetKB: 55,
    code: `import { EventCalendar } from "@algorisys/zen-ui-vanilla";
document.getElementById("root").append(EventCalendar({ events: [] }).el);`,
  },
  /* web-components had no case at all, so `ship:check web-components` stopped
   * at this step with "no size cases" (the zero-denominator refusal above). Its
   * one entry registers every element as a side effect, by design: it is a
   * declarative layer, and an element that is not registered does nothing. So
   * the honest case is the whole package, and the budget guards it against
   * growth nobody meant.
   *
   * Measured 2026-11-30 (web-components 13.9.0): 1,425,219 B gzip. That is
   * every element AND the optional peers its elements import (charts, rich
   * text, maps, code editor), because the package import reaches all of them.
   * It is the cost today, recorded so it cannot grow unseen, not a number
   * anyone chose. */
  {
    binding: "web-components",
    name: "every element (the package import)",
    budgetKB: 1440,
    code: `import "@algorisys/zen-ui-web-components";
document.getElementById("root").append(document.createElement("zen-event-calendar"));`,
  },
  /* The answer to the case above (web-components 13.11.0): one element's own
   * module, through the `./elements/*` subpath, registers that element and
   * nothing else. These two guard that it STAYS one element — an element file
   * that starts importing the barrel, or a shared module that grows a side
   * effect pulling in the rest, shows up here as a jump to ~1.4 MB.
   *
   * Measured 2026-12-01: zen-button 35,175 B (vanilla's one Button is 19 kB;
   * the rest is the element layer: define, coerce, children), zen-event-calendar
   * 56,551 B (vanilla's EventCalendar is 53 kB). Budgets are those plus ~2 kB. */
  {
    binding: "web-components",
    name: "one element (zen-button)",
    budgetKB: 36,
    code: `import "@algorisys/zen-ui-web-components/elements/button";
document.getElementById("root").append(document.createElement("zen-button"));`,
  },
  {
    binding: "web-components",
    name: "one element (zen-event-calendar)",
    budgetKB: 58,
    code: `import "@algorisys/zen-ui-web-components/elements/event-calendar";
document.getElementById("root").append(document.createElement("zen-event-calendar"));`,
  },
  /* Angular: a real `ng build` consumer (see buildNg below). The number is zen-ui's
     SHARE — the case minus an empty Angular app built in the same run — because an
     Angular app cannot externalise its framework the way the vite cases do. */
  {
    binding: "angular",
    name: "one Button",
    budgetKB: 22, // measured 17.6 (2026-12-09), after the pure-annotation fix; was 20.7
    ng: { imports: "Button", template: "<button zenButton>hi</button>" },
    /* The guard that matters more than the number. APF ships ONE module, so
       `sideEffects` cannot drop anything and any non-pure top-level statement in
       ANY component lands in every app. That shipped: a Button-only app carried
       Tabs, Link, Badge and StatusBar variant tables and all 8 kB of icons. A
       budget with headroom could not see it; this list can. */
    onlySources: ["components/button/button.ts", "core/src/variants.ts", "core/src/cn.ts", "core/src/uno-preset.ts"],
  },
  {
    binding: "angular",
    name: "DataTable",
    /* Measured 2026-12-09: 103,592 B gzip, 101 kB — the FULL DataTable on core's
       own table engine, no TanStack. Was 64 for the Phase 0 spike (data, columns,
       sorting, loading on @tanstack/angular-table, 54.9). By minified source:
       the component 77 kB, the shared message catalogue 41, table-model.ts 21,
       the menu engine 16, Select 13. React's is 155 and Solid's 142 for the same
       surface. ~5 kB headroom; --report shows which source grew. */
    budgetKB: 106,
    ng: { imports: "DataTable", template: `<zen-data-table [data]="[]" [columns]="[]" />` },
  },
  {
    binding: "angular",
    name: "one DropdownMenu",
    budgetKB: 46, // measured 41.1 (2026-12-09): ~18 kB zen-ui (menu engine 8.9) + ~23 kB CDK overlay/a11y
    ng: {
      imports: "DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem",
      template: `<zen-dropdown-menu><button zenDropdownMenuTrigger>m</button><ng-template zenDropdownMenuContent><zen-dropdown-menu-item>a</zen-dropdown-menu-item></ng-template></zen-dropdown-menu>`,
    },
    /* The menu engine is shared with ContextMenu and holds a dozen part bases;
       none of them may drag in another component. */
    onlySources: [
      "components/dropdown-menu/dropdown-menu.ts",
      "components/menu/menu.ts",
      "lib/id.ts",
      "lib/placement.ts",
      "core/src/menu-nav.ts",
      "core/src/cn.ts",
      "core/src/uno-preset.ts",
    ],
  },
  {
    binding: "angular",
    name: "every export (the package import)",
    /* Set from the full catalogue (Phase 8, owner-approved 2026-12-09):
       measured 506 kB gzip, 517,753 B, at full parity with React — ~5%
       headroom, as the other budgets carry. History: 91 kB at 72 exports,
       113 kB at ~110; the 110 placeholder only reported while the port queue
       was non-empty (`reportOnlyWhilePorting`, which still exists for a future
       port). If it trips, `--report` prints kB per root export: find the
       family that grew rather than raising the number. */
    budgetKB: 530,
    ng: { namespace: true },
  },
];

const EXTERNAL = {
  react: ["react", "react-dom", "react-dom/client", "react/jsx-runtime"],
  solid: ["solid-js", "solid-js/web", "solid-js/store"],
  // Empty on purpose, and it is the whole point of this binding: there is no
  // framework runtime to keep single-instance and no primitive library to
  // externalise. If this list ever grows, "zero runtime dependencies" has quietly
  // stopped being true and the number below stops meaning what it says.
  vanilla: [],
  // The same, for the same reason: web components wrap vanilla and bring no runtime.
  "web-components": [],
};

const PLUGIN = {
  react: `import react from "@vitejs/plugin-react";\nconst plugins = [react()];`,
  solid: `import solid from "vite-plugin-solid";\nconst plugins = [solid()];`,
  // No JSX, so no transform — but `plugins` must still EXIST, because the
  // generated config references it unconditionally. Omitting this key threw
  // "ReferenceError: plugins is not defined" and reported it as "build failed",
  // which reads exactly like a size problem and is not one.
  vanilla: `const plugins = [];`,
  "web-components": `const plugins = [];`,
};

// Every binding under test must have a built dist, named from the CASES rather
// than hardcoded — a case for a binding nobody built reports a bundling error
// instead of the truth.
const RUN = ONLY.length ? CASES.filter((c) => ONLY.includes(c.binding)) : CASES;
if (RUN.length === 0) {
  // A filter that matches nothing is a zero-denominator pass — refuse it.
  console.error(`no size cases for: ${ONLY.join(", ")}`);
  process.exit(2);
}
for (const b of [...new Set(RUN.map((c) => c.binding))]) {
  // ng-packagr writes an APF tree (dist/fesm2022/*.mjs), not dist/index.js.
  const built = b === "angular" ? `packages/${b}/dist/package.json` : `packages/${b}/dist/index.js`;
  if (!existsSync(join(ROOT, built))) {
    console.error(`\n  packages/${b}/dist is missing — run: bun run build:lib for ${b}\n`);
    process.exit(1);
  }
}

let f = 0;
// Scratch lives INSIDE the repo, not /tmp: the generated config imports
// @vitejs/plugin-react, and node resolves that from the config file's location.
// From /tmp it is ERR_MODULE_NOT_FOUND and every case "fails" for a reason that
// has nothing to do with bundle size. Gitignored via .zen-size-*.
const dir = mkdtempSync(join(ROOT, ".zen-size-"));
console.log("");

for (const [i, c] of RUN.entries()) {
  if (c.ng) continue; // built by buildNg below
  // .jsx for the JSX bindings; the vanilla case is plain JS and esbuild would
  // still parse .jsx fine, but naming it honestly keeps the failure legible.
  const entry = join(dir, `e${i}.${c.binding === "vanilla" || c.binding === "web-components" ? "js" : "jsx"}`);
  writeFileSync(entry, c.code);
  const out = join(dir, `o${i}`);
  const cfg = join(dir, `v${i}.mjs`);
  writeFileSync(
    cfg,
    `${PLUGIN[c.binding]}
import { defineConfig } from "vite";
export default defineConfig({
  root: ${JSON.stringify(ROOT)},
  logLevel: "silent",
  plugins,
  build: {
    minify: "esbuild",
    lib: { entry: ${JSON.stringify(entry)}, formats: ["es"], fileName: "out" },
    rollupOptions: { external: ${JSON.stringify(EXTERNAL[c.binding])} },
    outDir: ${JSON.stringify(out)}, emptyOutDir: true, sourcemap: ${REPORT},
  },
});`,
  );

  try {
    execFileSync(process.execPath, [VITE_BIN, "build", "--config", cfg], { cwd: ROOT, stdio: "pipe" });
  } catch (e) {
    // Print stderr, not stdout — vite writes config-load failures to stderr and
    // a "build failed" with no reason is how this script wasted its first run.
    console.log(`  FAIL ${c.binding}/${c.name}: build failed`);
    const why = String(e.stderr ?? "") || String(e.stdout ?? e);
    console.log(
      why
        .split("\n")
        .filter((l) => l.trim())
        .slice(0, 4)
        .map((l) => `       ${l}`)
        .join("\n"),
    );
    f++;
    continue;
  }

  const js = join(out, "out.js");
  /* EVERY emitted chunk, not just out.js. A build can split the entry into a
     stub that only imports a chunk: web-components' did, and out.js weighed
     26 bytes while the real 300 kB sat beside it, a pass that measured nothing.
     A case that emits one file weighs exactly what it did before. */
  const chunks = readdirSync(out).filter((name) => name.endsWith(".js")).sort();
  // Bytes as well as kB: a rounded figure once passed a ceiling of 85 at 85.04 kB,
  // which hid that the pair had no headroom left.
  const bytes = gzipSync(Buffer.concat(chunks.map((name) => readFileSync(join(out, name))))).length;
  const gz = Math.round(bytes / 1024);
  const ok = gz <= c.budgetKB;
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${`${c.binding}: ${c.name}`.padEnd(30)} ${String(gz).padStart(4)} kB gzip  (budget ${c.budgetKB}; ${bytes.toLocaleString("en")} B)`);

  if (REPORT && existsSync(js + ".map")) {
    const m = JSON.parse(readFileSync(js + ".map", "utf8"));
    const by = {};
    m.sources.forEach((s, k) => {
      const dep = s.match(/node_modules\/((@[^/]+\/)?[^/]+)/);
      const key = dep ? dep[1] : "zen-ui";
      by[key] = (by[key] ?? 0) + (m.sourcesContent?.[k]?.length ?? 0);
    });
    console.log(`       ${m.sources.length} modules; heaviest:`);
    Object.entries(by)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .forEach(([k, n]) => console.log(`         ${String(Math.round(n / 1024)).padStart(5)}K  ${k}`));
  }
}

rmSync(dir, { recursive: true, force: true });

/* ---- Angular: a real `ng build` consumer ------------------------------------
 * The dist is partially compiled (ɵɵngDeclare*): only the Angular linker turns it
 * into runnable code, and Angular's static component fields only tree-shake under
 * the CLI's own optimizer. A vite consumer would measure neither, so this builds
 * what an Angular app builds: @angular/build:application, optimisation on.
 * The scratch app lives in packages/angular so it resolves that package's
 * TypeScript 6 and @angular/build (the root has TS 5.9, which Angular 22 refuses).
 * The library is reached through a tsconfig path to dist/, the published root. */
const NG = RUN.filter((c) => c.ng);
if (NG.length) {
  const ngDir = mkdtempSync(join(ROOT, "packages/angular/.zen-size-"));
  const NG_BIN = join(ROOT, "packages/angular/node_modules/@angular/cli/bin/ng.js");
  writeFileSync(
    join(ngDir, "angular.json"),
    JSON.stringify({
      version: 1,
      newProjectRoot: ".",
      projects: {
        c: {
          projectType: "application",
          root: "",
          sourceRoot: "src",
          architect: {
            build: {
              builder: "@angular/build:application",
              options: {
                browser: "src/main.ts", tsConfig: "tsconfig.json", outputPath: "out", index: false,
                optimization: true, sourceMap: true, outputHashing: "none", extractLicenses: false, budgets: [],
              },
            },
          },
        },
      },
    }),
  );
  writeFileSync(
    join(ngDir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022", module: "ES2022", moduleResolution: "bundler", strict: true, skipLibCheck: true,
        paths: { "@algorisys/zen-ui-angular": ["../dist"] },
      },
      files: ["src/main.ts"],
    }),
  );
  const app = ({ imports, template, namespace } = {}) =>
    `import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
${namespace ? `import * as Z from "@algorisys/zen-ui-angular";` : imports ? `import { ${imports} } from "@algorisys/zen-ui-angular";` : ""}
@Component({ selector: "app-root", ${imports ? `imports: [${imports}], ` : ""}template: \`${template ?? "<p>x</p>"}\` })
class App { ${namespace ? "all = Z;" : ""} }
bootstrapApplication(App);
`;
  /** Build one app; returns { bytes (gzip, all chunks), by (minified bytes per zen-ui source) } or null. */
  const buildNg = async (spec) => {
    rmSync(join(ngDir, "src"), { recursive: true, force: true });
    rmSync(join(ngDir, "out"), { recursive: true, force: true });
    mkdirSync(join(ngDir, "src"));
    writeFileSync(join(ngDir, "src/main.ts"), app(spec));
    try {
      execFileSync(process.execPath, [NG_BIN, "build"], { cwd: ngDir, stdio: "pipe", env: { ...process.env, NG_CLI_ANALYTICS: "false" } });
    } catch (e) {
      console.log(`  FAIL angular build failed`);
      console.log(String(e.stdout ?? "").split("\n").filter((l) => /error|Error/.test(l)).slice(0, 6).map((l) => `       ${l}`).join("\n"));
      return null;
    }
    const out = join(ngDir, "out/browser");
    const chunks = readdirSync(out).filter((n) => n.endsWith(".js")).sort();
    const bytes = gzipSync(Buffer.concat(chunks.map((n) => readFileSync(join(out, n))))).length;
    // Attribute minified bytes to sources by walking the mappings: a source map
    // LISTS a module even when 0 bytes of it survive, so the list alone proves nothing.
    const { SourceMapConsumer } = await import("source-map-js");
    const by = {};
    for (const n of chunks) {
      const code = readFileSync(join(out, n), "utf8").split("\n");
      const map = new SourceMapConsumer(JSON.parse(readFileSync(join(out, `${n}.map`), "utf8")));
      let prev = null;
      map.eachMapping((e) => {
        if (prev && prev.s && /src\/components\/|core\/src\//.test(prev.s)) {
          const len = (e.generatedLine === prev.l ? e.generatedColumn : code[prev.l - 1].length) - prev.c;
          const k = prev.s.replace(/^.*?((?:components|core\/src)\/)/, "$1");
          by[k] = (by[k] ?? 0) + Math.max(0, len);
        }
        prev = { l: e.generatedLine, c: e.generatedColumn, s: e.source };
      });
    }
    return { bytes, by };
  };

  console.log("");
  const base = await buildNg({});
  if (!base) f++;
  else {
    console.log(`  info angular: empty app (the baseline)  ${String(Math.round(base.bytes / 1024)).padStart(4)} kB gzip  (${base.bytes.toLocaleString("en")} B)`);
    for (const c of NG) {
      const r = await buildNg(c.ng);
      if (!r) { f++; continue; }
      const share = r.bytes - base.bytes;
      const gz = Math.round(share / 1024);
      if (c.reportOnlyWhilePorting && ANGULAR_PENDING.length > 0) {
        const idx = readFileSync(resolve(ROOT, "packages/angular/src/index.ts"), "utf8");
        const exportsN = [...idx.matchAll(/export \{([^}]*)\}/g)].flatMap((m) => m[1].split(",").map((x) => x.trim()).filter(Boolean)).length;
        console.log(
          `  info ${`${c.binding}: ${c.name}`.padEnd(30)} ${String(gz).padStart(4)} kB gzip over the baseline  (${share.toLocaleString("en")} B; ${exportsN} value exports, ${(share / 1024 / Math.max(exportsN, 1)).toFixed(2)} kB each) — no budget until the port queue is empty (${ANGULAR_PENDING.length} queued)`,
        );
        continue;
      }
      const ok = gz <= c.budgetKB;
      if (!ok) f++;
      console.log(`  ${ok ? "ok  " : "FAIL"} ${`${c.binding}: ${c.name}`.padEnd(30)} ${String(gz).padStart(4)} kB gzip over the baseline  (budget ${c.budgetKB}; ${share.toLocaleString("en")} B)`);
      const zen = Object.entries(r.by).filter(([, n]) => n > 0);
      if (c.onlySources) {
        const extra = zen.filter(([k]) => !c.onlySources.includes(k));
        if (extra.length) f++;
        console.log(
          `  ${extra.length ? "FAIL" : "ok  "} ${`${c.binding}: ${c.name}`.padEnd(30)} ${zen.length} zen-ui source(s), ${extra.length} not its own${extra.length ? `: ${extra.map(([k, n]) => `${k} (${n} B)`).join(", ")}` : ""}`,
        );
        // A zero denominator: the attribution found nothing, so it checked nothing.
        if (zen.length === 0) { f++; console.log("  FAIL attributed 0 bytes to zen-ui — the source-map walk is broken"); }
      }
      if (REPORT) zen.sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, n]) => console.log(`         ${String(n).padStart(7)} B  ${k}`));
    }
  }
  rmSync(ngDir, { recursive: true, force: true });
}

console.log(f ? `\n${f} FAILED\n` : "\nall passed\n");
process.exit(f ? 1 : 0);

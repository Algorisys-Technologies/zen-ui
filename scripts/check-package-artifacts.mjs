/**
 * Every path a package.json promises must exist in dist.
 *
 * This exists because both bindings shipped `"types": "./dist/index.d.ts"` while
 * tsc emitted to `dist/src/index.d.ts` — so consumers installed the library and
 * got no TypeScript at all. It survived review, a release, and a published site
 * because `emptyOutDir: false` kept a stale index.d.ts alive on any machine that
 * had built the old layout once. A fresh clone never had one, and nothing looked
 * wrong until you cleaned dist.
 *
 * A package.json field pointing at a file that does not exist is not a typo, it
 * is a broken install. Nothing else in the repo checks this.
 *
 * Run AFTER build:lib and build:lib:solid, against a clean dist.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { BINDINGS } from "./bindings.mjs";
import { dirname, join } from "node:path";

/* Runtime dependencies no shipped file uses, kept on purpose. EMPTY, and it
   should stay that way: 14.2.2 removed uuid and listed eight more here, 14.2.3
   removed those. A ledger that may only shrink — a new unused dependency
   fails, and so does a line whose package is used again or has been removed.
   Shape: { react: ["pkg", …] }. Demo-only packages go in devDependencies. */
const UNUSED_DEPS_KNOWN = {};

let f = 0;
const t = (ok, name, detail = "") => {
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(46)} ${ok ? "" : detail}`);
};

/** Collect every string in an exports subtree — conditions nest arbitrarily. */
const paths = (node, acc = []) => {
  if (typeof node === "string") acc.push(node);
  else if (node && typeof node === "object") for (const v of Object.values(node)) paths(v, acc);
  return acc;
};

// Every binding, from scripts/bindings.mjs. Both bindings once shipped a "types"
// path the build never wrote, and it survived a release because a stale file kept
// it alive locally — so a third binding checked by nobody is not hypothetical.
// `node scripts/check-package-artifacts.mjs solid` checks one binding — what a
// binding-only release ("ship solid") runs, since only its dist was rebuilt.
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const unknownIds = only.filter((id) => !BINDINGS.some((b) => b.id === id));
if (unknownIds.length) {
  console.error(`unknown binding(s): ${unknownIds.join(", ")}`);
  process.exit(2);
}
const targets = only.length ? BINDINGS.filter((b) => only.includes(b.id)) : BINDINGS;
for (const { id: pkg, dir: base, publishRoot } of targets) {
  // What a consumer installs. Most bindings publish their package folder; an
  // ng-packagr build publishes dist/ with a manifest of its own, whose paths are
  // relative to dist/ — checking the source manifest instead would test a file
  // nobody receives.
  const root = publishRoot ? join(base, publishRoot) : base;
  const json = JSON.parse(readFileSync(`${root}/package.json`, "utf8"));

  console.log(`\n${pkg}: every declared path resolves${publishRoot ? ` (published from ${publishRoot}/)` : ""}`);
  for (const field of ["main", "module", "types", "typings"]) {
    const rel = json[field];
    if (rel) t(existsSync(join(root, rel)), `${field} -> ${rel}`, "file does not exist");
  }
  for (const rel of new Set(paths(json.exports))) {
    if (!rel.includes("*")) t(existsSync(join(root, rel)), `exports -> ${rel}`, "file does not exist");
  }
  /* A subpath PATTERN ("./elements/*") names no file, so existsSync cannot check
     it. What can go wrong is the same outage at a different grain: a pattern
     that matches nothing, or one whose `import` matches a module that has no
     `types` beside it (an import that works with no TypeScript). So: expand each
     condition's pattern, require at least one match, and require every
     condition of one subpath to match the same names. The count is printed —
     a pattern check with a zero denominator is not a pass. */
  const expand = (rel) => {
    const [pre, post] = rel.split("*");
    if (post.includes("/")) return []; // only a file-name wildcard is used here
    const dir = join(root, dirname(pre + "x"));
    const stem = pre.slice(pre.lastIndexOf("/") + 1);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((n) => n.startsWith(stem) && n.endsWith(post))
      .map((n) => n.slice(stem.length, n.length - post.length))
      .sort();
  };
  for (const [key, node] of Object.entries(json.exports ?? {})) {
    if (!key.includes("*")) continue;
    const conds = typeof node === "string" ? { default: node } : node;
    const sets = Object.entries(conds).map(([c, rel]) => [c, rel, expand(rel)]);
    for (const [c, rel, names] of sets) t(names.length > 0, `exports ${key} (${c}) -> ${names.length} files`, `${rel} matches nothing`);
    const [, , first] = sets[0];
    for (const [c, , names] of sets.slice(1)) {
      const missing = first.filter((n) => !names.includes(n)).concat(names.filter((n) => !first.includes(n)));
      t(missing.length === 0, `exports ${key}: ${sets[0][0]} and ${c} agree`, `differ on ${missing.slice(0, 5).join(", ")}`);
    }
  }

  /* Every subpath needs a `types` condition. `./preflight` shipped as a bare
     string through 14.2.1, so `import "@algorisys/zen-ui-<b>/preflight"` was
     TS2307 for any consumer with `noUncheckedSideEffectImports` (TS 5.6+) —
     `./styles`, declared beside it, was fine. The file existing is not enough:
     TypeScript needs a condition that points it at a declaration. */
  const subpaths = Object.entries(json.exports ?? {});
  t(subpaths.length > 0, `exports declares ${subpaths.length} subpath(s)`, "no exports map");
  for (const [key, node] of subpaths) {
    // ng-packagr exports "./package.json" itself; a JSON file has no types.
    if (key === "./package.json") continue;
    t(
      typeof node === "object" && node !== null && typeof node.types === "string",
      `exports ${key} has a types condition`,
      "bare string or no `types` — TypeScript consumers cannot resolve it",
    );
  }

  /* Every runtime dependency must be referenced by what ships. `uuid@^9` sat in
     react's and solid's `dependencies` through 14.2.1 with no importer anywhere,
     so every consumer installed it and every `npm audit` flagged it. Types count
     as a reference: clsx and class-variance-authority are inlined in the JS but
     imported by the vendored `_core/*.d.ts`. So do dependencies the build
     INLINES (no `external` entry) — their code ships as `indexNNN.js`, and the
     sourcemaps still name `node_modules/<pkg>/`. */
  console.log(`${pkg}: every dependency is used by dist`);
  const shipped = [];
  const walkAll = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const x = join(dir, e.name);
      if (e.isDirectory()) walkAll(x);
      else if (/\.(m?js|d\.ts|m?js\.map)$/.test(e.name)) shipped.push(x);
    }
  };
  walkAll(join(base, "dist"));
  const referenced = new Set();
  const pkgName = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
  for (const file of shipped) {
    const src = readFileSync(file, "utf8");
    if (file.endsWith(".map")) {
      for (const s of JSON.parse(src).sources ?? []) {
        const m = s.match(/node_modules\/((?:@[^/]+\/)?[^/]+)\//g);
        if (m) referenced.add(m.at(-1).slice("node_modules/".length, -1));
      }
      continue;
    }
    for (const m of src.matchAll(/(?:from\s*|import\s*\(?\s*|require\(\s*)["']([^"'.\/$][^"']*)["']/g)) {
      referenced.add(pkgName(m[1]));
    }
  }
  const deps = Object.keys(json.dependencies ?? {});
  t(shipped.length > 0, `scanned ${shipped.length} dist files for ${deps.length} dependencies`, "scanned nothing");
  const known = UNUSED_DEPS_KNOWN[pkg] ?? [];
  for (const name of deps.sort()) {
    if (known.includes(name)) {
      // Listed: must still be unused AND still declared, or the line is stale.
      t(!referenced.has(name), `${name} unused (KNOWN — kept for now)`, "now used by dist — delete its UNUSED_DEPS_KNOWN line");
      continue;
    }
    t(referenced.has(name), `${name} is imported or inlined by dist`, "never imported — remove it, consumers install and audit it for nothing");
  }
  for (const name of known) {
    if (!deps.includes(name)) t(false, `${name} is still a dependency`, "removed — delete its UNUSED_DEPS_KNOWN line");
  }

  console.log(`${pkg}: the entry declaration is real`);
  const types = (json.types ?? json.typings) && join(root, json.types ?? json.typings);
  if (types && existsSync(types)) {
    const src = readFileSync(types, "utf8");
    // A .d.ts that exists but declares nothing is the same outage, quieter.
    t(/export\s/.test(src), "types file actually declares exports", "no export statements");
    t(src.length > 1000, "types file is not a stub", `${src.length} bytes`);
  }

  console.log(`${pkg}: tree-shaking prerequisites`);
  // These two only work together — see vite.config.lib.ts. Asserting both here
  // so a future edit cannot quietly drop one and undo the win.
  t(Array.isArray(json.sideEffects), "package.json declares sideEffects", "missing — barrel will not shake");
  t(
    JSON.stringify(json.sideEffects ?? []).includes(".css"),
    "sideEffects keeps CSS side-effectful",
    "a blanket false lets bundlers shake the stylesheet out",
  );
  if (existsSync(`${base}/vite.config.lib.ts`)) {
    const vite = readFileSync(`${base}/vite.config.lib.ts`, "utf8");
    t(/preserveModules:\s*true/.test(vite), "vite emits one file per module", "preserveModules is not true");
  } else {
    // Angular Package Format (ng-packagr): one FESM bundle per entry, compiled in
    // PARTIAL mode — the ɵɵngDeclare* calls a consumer's Angular compiler links.
    // A full-mode (ɵɵdefine*) build would pin consumers to this exact Angular.
    const fesm = existsSync(join(base, "dist/fesm2022")) ? readdirSync(join(base, "dist/fesm2022")).filter((n) => n.endsWith(".mjs")) : [];
    t(fesm.length > 0, `APF: ${fesm.length} FESM bundle(s) in dist/fesm2022`, "no fesm2022 bundle — not an ng-packagr build");
    const code = fesm.map((n) => readFileSync(join(base, "dist/fesm2022", n), "utf8")).join("\n");
    const partial = (code.match(/ɵɵngDeclare\w+/g) ?? []).length;
    t(partial > 0 && !/ɵɵdefineComponent/.test(code), `APF: partial compilation (${partial} ɵɵngDeclare calls)`, "full-mode output, or none");
  }

  /* Every package dist imports lazily — import("leaflet"), import("jodit") — must
     be declared: a dependency, or a peer. Vite stubs an unresolvable import of a
     declared OPTIONAL peer (it throws only if that code runs), but an UNDECLARED
     one fails the consumer's build outright, even an app that never renders the
     component: the root barrel puts every module in the graph and the bundler
     resolves before it tree-shakes. Solid 13.11.0 shipped exactly that with
     leaflet: a fresh app importing only PlanningCalendar failed with "Rolldown
     failed to resolve import "leaflet"". Nothing inside the monorepo could see
     it, because the workspace has leaflet installed. Pinned by scanning the
     built files, which is what a consumer's bundler reads. */
  console.log(`${pkg}: every lazily imported package is declared`);
  const declared = new Set([
    ...Object.keys(json.dependencies ?? {}),
    ...Object.keys(json.peerDependencies ?? {}),
  ]);
  const jsFiles = [];
  const walkJs = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const x = join(dir, e.name);
      if (e.isDirectory()) walkJs(x);
      else if (/\.m?js$/.test(e.name)) jsFiles.push(x);
    }
  };
  walkJs(join(base, "dist"));
  const lazy = new Set();
  for (const file of jsFiles) {
    for (const m of readFileSync(file, "utf8").matchAll(/import\(\s*["']([^"'.\/$][^"']*)["']\s*\)/g)) {
      const spec = m[1];
      lazy.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
    }
  }
  // A zero denominator is not a pass: a binding that wraps third-party
  // libraries lazy-loads some of them. A binding still being ported
  // (bindings.mjs `inProgress`) may not have reached its heavy components yet
  // — it still needs dist files to have been scanned. A binding that depends
  // on its framework alone (`noLazyImports`, Angular) is held to the opposite:
  // it must have NONE, so a third-party import that creeps in fails here.
  const entry = BINDINGS.find((b) => b.dir === base);
  const inProgress = entry?.inProgress;
  if (entry?.noLazyImports) {
    t(
      lazy.size === 0 && jsFiles.length > 0,
      `no lazily imported package in ${jsFiles.length} dist files (framework-only binding)`,
      jsFiles.length === 0 ? "scanned nothing" : `found ${[...lazy].join(", ")}`,
    );
  } else {
    t(
      lazy.size > 0 || (inProgress && jsFiles.length > 0),
      `found ${lazy.size} lazily imported package(s) in ${jsFiles.length} dist files${lazy.size === 0 && inProgress ? " (in progress)" : ""}`,
      "scanned nothing",
    );
  }

  /* The STATIC imports too. The lazy rule above was the only import rule, so a
     bare `import … from "x"` that package.json does not declare went unseen —
     measured on the Angular binding, which imported @angular/platform-browser
     (Icon's DomSanitizer) without declaring it. A consumer app has it by
     accident; a declared peer is what makes that a contract. */
  console.log(`${pkg}: every statically imported package is declared`);
  const staticSpecs = new Set();
  for (const file of jsFiles) {
    for (const m of readFileSync(file, "utf8").matchAll(/(?:^|[;\n}])\s*(?:import|export)\b[^;"']*?from\s*["']([^"'.\/$][^"']*)["']/g)) {
      const spec = m[1];
      staticSpecs.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
    }
    for (const m of readFileSync(file, "utf8").matchAll(/(?:^|[;\n])\s*import\s*["']([^"'.\/$][^"']*)["']/g)) {
      const spec = m[1];
      staticSpecs.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
    }
  }
  // The denominator is the FILES scanned: a fully self-contained build (vanilla,
  // web-components) legitimately imports no package statically. Statement-
  // anchored, so a package name inside a string — vanilla's pdf.js error message
  // quotes an import line — is not read as an import.
  t(jsFiles.length > 0, `scanned ${jsFiles.length} dist files: ${staticSpecs.size} statically imported package(s)`, "scanned nothing");
  for (const name of [...staticSpecs].sort()) {
    t(declared.has(name) || name.startsWith("node:"), `${name} is declared (static import)`, "undeclared: add it as a dependency or peer");
  }
  for (const name of [...lazy].sort()) {
    const optional = json.peerDependenciesMeta?.[name]?.optional;
    t(
      declared.has(name),
      `${name} is declared${!declared.has(name) ? "" : json.peerDependencies?.[name] ? (optional ? " (optional peer)" : " (peer)") : " (dependency)"}`,
      "undeclared: a consumer without it cannot build — add it as an optional peer",
    );
  }
}

console.log(f ? `\n${f} FAILED\n` : "\nall passed\n");
process.exit(f ? 1 : 0);

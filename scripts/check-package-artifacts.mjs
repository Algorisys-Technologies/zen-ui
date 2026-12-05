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

/* Runtime dependencies no shipped file uses, kept for now by the owner's
   decision (14.2.2 removed only uuid). A ledger that may only shrink: a NEW
   unused dependency fails, and so does a line here whose package is used again
   or has been removed. The demo-only ones belong in devDependencies. */
const UNUSED_DEPS_KNOWN = {
  react: [
    "react-hot-toast", // imported nowhere
    "use-deep-compare-effect", // imported nowhere
    "@hookform/resolvers", // demo only
    "react-router-dom", // demo only
    "zod", // demo only
  ],
  solid: [
    "date-fns", // imported nowhere
    "zod", // imported nowhere
    "@solidjs/router", // demo only
  ],
};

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
for (const { id: pkg, dir: base } of targets) {
  const json = JSON.parse(readFileSync(`${base}/package.json`, "utf8"));

  console.log(`\n${pkg}: every declared path resolves`);
  for (const field of ["main", "module", "types"]) {
    const rel = json[field];
    if (rel) t(existsSync(join(base, rel)), `${field} -> ${rel}`, "file does not exist");
  }
  for (const rel of new Set(paths(json.exports))) {
    if (!rel.includes("*")) t(existsSync(join(base, rel)), `exports -> ${rel}`, "file does not exist");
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
    const dir = join(base, dirname(pre + "x"));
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
      else if (/\.(js|d\.ts|js\.map)$/.test(e.name)) shipped.push(x);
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
  const types = json.types && join(base, json.types);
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
  const vite = readFileSync(`${base}/vite.config.lib.ts`, "utf8");
  t(/preserveModules:\s*true/.test(vite), "vite emits one file per module", "preserveModules is not true");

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
      else if (e.name.endsWith(".js")) jsFiles.push(x);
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
  // A zero denominator is not a pass: every binding lazy-loads something.
  t(lazy.size > 0, `found ${lazy.size} lazily imported package(s) in ${jsFiles.length} dist files`, "scanned nothing");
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

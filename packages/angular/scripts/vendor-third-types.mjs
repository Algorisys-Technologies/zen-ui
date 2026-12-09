/**
 * The Angular package has ZERO third-party runtime dependencies (the owner's
 * decision, 2026-12-09, for the commercial licence): only Angular itself.
 *
 * clsx, class-variance-authority and tailwind-merge are inlined into the FESM
 * by inline-core.mjs, but the emitted declarations still NAME two of them:
 * `import { type ClassValue } from "clsx"` (core's cn.d.ts),
 * `import { VariantProps } from "class-variance-authority"` and tsc's inline
 * `import("class-variance-authority/types").ClassProp` on every `xxxVariants`
 * export. A consumer has neither package, so under `skipLibCheck: false` every
 * one of those is an error (the same disease CLAUDE.md records for core).
 *
 * So the three types are declared here, in `dist/_third/`, and every specifier
 * is rewritten to a relative path. Then it asserts its own result: no
 * declaration or module in dist names a third-party package, only Angular —
 * reporting the counts, because a pass over 0 files is not one.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";

const dist = resolve(import.meta.dirname, "../dist");
const third = join(dist, "_third");
mkdirSync(third, { recursive: true });

// The shapes callers see — what `cn()` accepts and what a `xxxVariants()`
// function takes — written for this package.
writeFileSync(
  join(third, "class-value.d.ts"),
  `/** Anything cn() accepts: strings, numbers, falsy values, { class: condition } maps, nested arrays. */
export type ClassDictionary = Record<string, any>;
export type ClassArray = ClassValue[];
export type ClassValue = ClassArray | ClassDictionary | string | number | bigint | null | boolean | undefined;
`,
);
writeFileSync(
  join(third, "variants.d.ts"),
  `import type { ClassValue } from "./class-value";
/** The extra class a variants function merges in last. */
export type ClassProp = { class?: ClassValue; className?: never } | { class?: never; className?: ClassValue };
type OmitUndefined<T> = T extends undefined ? never : T;
/** The variant options a \`xxxVariants\` function takes, without the class. */
export type VariantProps<Component extends (...args: any) => any> = Omit<OmitUndefined<Parameters<Component>[0]>, "class" | "className">;
`,
);

const files = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.d\.ts$|\.mjs$/.test(n)) files.push(p);
  }
};
walk(dist);

const rel = (from, to) => {
  const r = relative(dirname(from), to).replace(/\\/g, "/");
  return r.startsWith(".") ? r : `./${r}`;
};
let rewritten = 0;
for (const f of files) {
  if (f.startsWith(third)) continue;
  const src = readFileSync(f, "utf8");
  const cls = rel(f, join(third, "class-value"));
  const vars = rel(f, join(third, "variants"));
  // Subpath before bare: `class-variance-authority` is a prefix of `…/types`.
  const out = src
    .replace(/(["'])class-variance-authority\/types\1/g, `"${vars}"`)
    .replace(/(["'])class-variance-authority\1/g, `"${vars}"`)
    .replace(/(["'])clsx\1/g, `"${cls}"`);
  if (out !== src) {
    rewritten++;
    writeFileSync(f, out);
  }
}

// Every bare specifier left in dist must be Angular's (or a relative path).
// TEMPORARY, and the only exception: TanStack is being replaced by our own
// table engine (DataTable round, 2026-12-09). Delete this line when it lands;
// an empty list is the goal state.
const PENDING_REMOVAL = ["@tanstack/"];
/** Every module specifier a file really imports — parsed, not grepped (prose says "from" too). */
const specifiers = (file) => {
  const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const out = [];
  const visit = (n) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier))
      out.push(n.moduleSpecifier.text);
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal))
      out.push(n.argument.literal.text);
    else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0]))
      out.push(n.arguments[0].text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
};
// tsc names the package itself in inline `import("@algorisys/zen-ui-angular").X` types; that resolves for any consumer.
const SELF = JSON.parse(readFileSync(resolve(import.meta.dirname, "../package.json"), "utf8")).name;
const leaks = [];
let scanned = 0;
let imports = 0;
for (const f of files) {
  scanned++;
  for (const spec of specifiers(f)) {
    imports++;
    if (spec.startsWith(".") || /^@angular\//.test(spec) || spec === SELF || spec.startsWith(`${SELF}/`) || PENDING_REMOVAL.some((p) => spec.startsWith(p))) continue;
    leaks.push(`${relative(dist, f)}: ${spec}`);
  }
}
if (scanned === 0) {
  console.error("  FAIL vendor-third-types: no .d.ts / .mjs files under dist — nothing was checked");
  process.exit(1);
}
if (leaks.length) {
  console.error(`  FAIL vendor-third-types: ${leaks.length} non-Angular specifier(s) in dist:`);
  for (const l of [...new Set(leaks)].slice(0, 20)) console.error(`       ${l}`);
  process.exit(1);
}
console.log(`  ok   vendor-third-types: ${rewritten} file(s) rewritten; ${scanned} files / ${imports} imports scanned, 0 non-Angular specifiers`);

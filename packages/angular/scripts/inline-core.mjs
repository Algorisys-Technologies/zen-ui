/**
 * Inline @algorisys/zen-ui-core into the Angular FESM bundle.
 *
 * ng-packagr externalises EVERY bare specifier, so its output imports
 * `@algorisys/zen-ui-core/cn` — a package that is `private: true`, never
 * published, and therefore absent from every consumer's node_modules. The other
 * bindings never hit this because Vite/rollup inline core (CLAUDE.md, "Neither
 * of them checks that the package can actually be INSTALLED").
 *
 * So after ng-packagr, re-bundle each FESM file with esbuild: core (and
 * tailwind-merge, which core's cn() uses and no binding declares as a
 * dependency) are pulled in; everything else stays external exactly as
 * ng-packagr left it. No minify and no renaming of the Angular partial
 * declarations — the consumer's Angular linker reads `ɵɵngDeclare*` calls off
 * this file, so it must stay plain ESM.
 *
 * Asserts its own result: 0 core specifiers left, and the partial declarations
 * still present — reporting the counts, because a pass over 0 files is not one.
 */
import { build } from "esbuild";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const pkg = resolve(import.meta.dirname, "..");
const fesm = join(pkg, "dist/fesm2022");
// Zero third-party runtime dependencies (the owner's decision, 2026-12-09):
// core's cn() helpers clsx + tailwind-merge and the variants' cva are bundled
// in, so a consumer installs Angular and nothing else. Their licences ship in
// THIRD-PARTY-NOTICES.md; vendor-third-types.mjs fixes the declarations.
const INLINE = /^(@algorisys\/zen-ui-core(\/.*)?|tailwind-merge|clsx|class-variance-authority)$/;

const files = readdirSync(fesm).filter((f) => f.endsWith(".mjs"));
let failed = 0;
for (const f of files) {
  const file = join(fesm, f);
  const declsBefore = (readFileSync(file, "utf8").match(/ɵɵngDeclare\w+/g) ?? []).length;
  await build({
    entryPoints: [file],
    outfile: file,
    allowOverwrite: true,
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    sourcemap: true,
    legalComments: "inline",
    // esbuild escapes non-ASCII by default, turning `ɵɵngDeclareComponent` into
    // `\u0275\u0275ngDeclareComponent` — keep the file byte-for-byte what the linker
    // (and this script's own assertion) look for.
    charset: "utf8",
    // APF ships ONE module per entry point, so package.json `sideEffects` cannot
    // drop anything (it works per module) and every top-level call survives into
    // every app: measured, a Button-only consumer carried Tabs', Link's and
    // StatusBar's variant tables and all 8 kB of icons (`Object.keys(ZEN_ICONS)`).
    // These are pure; saying so lets the consumer's optimizer drop the unused ones.
    // check-bundle-size's Angular Button case asserts nothing else gets in.
    // esbuild's `pure` covers globals only — the imported cva/cn are annotated by
    // the text pass below.
    // Array.from builds gantt.ts's GANTT_CALENDAR_24_7 week (136 B of gantt.ts
    // in a Button-only app, measured, once the schedule charts were ported).
    pure: ["Object.keys", "Object.entries", "Object.fromEntries", "Array.from"],
    // Resolve core the way the workspace does (its exports point at src/*.ts).
    conditions: ["import", "default"],
    mainFields: ["module", "main"],
    plugins: [
      {
        name: "externalise-all-but-core",
        setup(b) {
          b.onResolve({ filter: /^[^./]/ }, (args) =>
            INLINE.test(args.path) ? undefined : { path: args.path, external: true },
          );
        },
      },
    ],
    logLevel: "warning",
  });
  // Top-level `var x = cva(…)` / `var x = cn(…)` — or `cva2(`, esbuild's rename
  // when two modules import the same name. esbuild prints module scope at
  // column 0, so the anchor cannot match a call inside a function body.
  let out = readFileSync(file, "utf8");
  let annotated = 0;
  out = out.replace(/^(var [\w$]+ = )((?:cva|cn)\d*)\(/gm, (_, decl, fn) => (annotated++, `${decl}/* @__PURE__ */ ${fn}(`));
  // A top-level `var X = 5 * 1024 * 1024` (core's DEFAULT_CHUNK_SIZE) survives
  // the consumer's optimiser in every app, used or not: arithmetic is not
  // provably side-effect free to it. Fold literal-only products/sums to the
  // number, which it drops. Measured: 19 B of chunk-upload.ts in a Button-only app.
  // A term may also name an EARLIER top-level number: planning.ts's `MS_HOUR =
  // 60 * MS_MIN` (measured: 29 B of planning.ts in a Button-only app).
  let folded = 0;
  const numbers = new Map();
  const numberOf = (t) => (/^\d+(?:\.\d+)?(?:e\d+)?$/.test(t) ? Number(t) : numbers.get(t));
  out = out.replace(/^(var ([\w$]+) = )([\w$.]+(?:\s*[*+]\s*[\w$.]+)*);$/gm, (line, decl, name, expr) => {
    const terms = expr.split("+").map((term) => term.split("*").map((n) => numberOf(n.trim())));
    if (terms.flat().some((n) => n === undefined)) return line;
    const value = terms.reduce((sum, factors) => sum + factors.reduce((p, n) => p * n, 1), 0);
    numbers.set(name, value);
    if (!/[*+]/.test(expr)) return line;
    folded++;
  // A term is a numeric literal (`1e3`, `6e4` too — esbuild prints 1000 that
  // way) or a constant this pass already folded, so the time-unit chains in
  // gantt.ts and planning.ts (`MS_HOUR = 60 * MS_MIN`) fold in source order.
  // Measured: 200 B of gantt.ts + planning.ts in a Button-only app before this.
  let folded = 0;
  const constants = new Map();
  const term = String.raw`(?:\d+(?:\.\d+)?(?:e\d+)?|[A-Za-z_$][\w$]*)`;
  const product = new RegExp(String.raw`^(var ([\w$]+) = )(${term}(?:\s*[*+]\s*${term})*);$`, "gm");
  const valueOf = (t) => (/^\d/.test(t) ? Number(t) : constants.get(t));
  out = out.replace(product, (whole, decl, name, expr) => {
    const terms = expr.split(/\s*[*+]\s*/);
    if (terms.some((t) => valueOf(t) === undefined)) return whole;
    // A bare literal is already droppable; it is only remembered for later chains.
    if (terms.length === 1) {
      if (/^\d/.test(terms[0])) constants.set(name, Number(terms[0]));
      return whole;
    }
    folded++;
    const value = expr.split("+").reduce((sum, part) => sum + part.split("*").reduce((p, t) => p * valueOf(t.trim()), 1), 0);
    constants.set(name, value);
    return `${decl}${value};`;
  });
  // The same arithmetic as a property of a module-scope object literal keeps
  // the whole object: gantt.ts's `UNIT_MS = { week: 7 * 864e5, … }` was 60 B in a
  // Button-only app (measured). Two-space indent is module scope: esbuild prints
  // a function body's object one level deeper. Literal products only.
  const num = String.raw`\d+(?:\.\d+)?(?:e\d+)?`;
  out = out.replace(new RegExp(String.raw`^(  [\w$"-]+: )(${num}(?:\s*\*\s*${num})+)(,?)$`, "gm"), (_, key, expr, comma) => {
    folded++;
    return `${key}${expr.split("*").reduce((p, t) => p * Number(t.trim()), 1)}${comma}`;
  });
  // Core's module-scope lookup tables and constant dates: `var META = new
  // Map(DATE_RANGE_OPERATORS.map(…))` (date-range), `new Set(…)`, `new
  // Date(2026, 0, 4)` (event-calendar, recurrence-form). A constructor call with
  // a call in its arguments is not provably pure, so a Button-only app carried
  // date-range's whole operator table (measured: 2.6 kB of check-bundle-size's
  // "not its own"). Each is a value built from literals, read only through the
  // functions that use it. The ARGUMENT's call chain (`OPS.filter(…).map(…)`) is
  // annotated too: esbuild drops an unused pure `new` but still evaluates its
  // arguments, which kept the operator table alive (measured with esbuild: the
  // annotated `new Map(OPS.map(…))` survived, `new Set(/* pure */ OPS.filter(…).map(…))` did not).
  let tables = 0;
  out = out.replace(
    /^(var [\w$]+ = )new (Map|Set|Date)\((\s*)(?=([A-Za-z_$][\w$]*\.)?)/gm,
    (_, decl, ctor, gap, chain) => (tables++, `${decl}/* @__PURE__ */ new ${ctor}(${gap}${chain ? "/* @__PURE__ */ " : ""}`),
  );
  // `registerMessages(CALENDAR_MESSAGES)` at recurrence-form's module scope is a
  // real side effect, and in ONE module it is kept by every app: 4 kB of
  // calendar words in a Button-only bundle (measured). In this binding a
  // component registers the words it needs in its constructor (RecurrencePicker,
  // ReminderPicker), and the exported describe* functions are wrappers that do
  // too, so the import-time call is marked droppable.
  let registrations = 0;
  out = out.replace(/^(registerMessages\d*)\(/gm, (_, fn) => (registrations++, `/* @__PURE__ */ ${fn}(`));
  writeFileSync(file, out);
  console.log(
    `  ok   ${f}: ${annotated} top-level cva()/cn() call(s), ${tables} new Map/Set/Date table(s), ${registrations} import-time registerMessages() marked pure; ${folded} constant expression(s) folded`,
  );
  const leaks = out.match(/from\s*["']@algorisys\/zen-ui-core[^"']*["']|import\(["']@algorisys\/zen-ui-core/g) ?? [];
  const declsAfter = (out.match(/ɵɵngDeclare\w+/g) ?? []).length;
  const ok = leaks.length === 0 && declsAfter === declsBefore && declsAfter > 0;
  if (!ok) failed++;
  console.log(
    `  ${ok ? "ok  " : "FAIL"} ${f}: ${leaks.length} core import(s) left, ${declsAfter}/${declsBefore} partial declarations kept`,
  );
}
if (files.length === 0) {
  console.log("  FAIL no FESM files found — did ng-packagr run?");
  failed++;
}

// ng-packagr writes `tslib` into the PUBLISHED manifest (dist/package.json) on
// its own, whatever the source declares. Nothing here imports it — Angular
// compiles decorators away and the target is ES2022 — so consumers would
// install and audit it for nothing (check-package-artifacts fails exactly that).
// Drop it, but only after proving no bundle imports it.
{
  const manifest = join(pkg, "dist/package.json");
  const json = JSON.parse(readFileSync(manifest, "utf8"));
  const usesTslib = files.some((f) => /from\s*["']tslib["']|import\(["']tslib["']\)/.test(readFileSync(join(fesm, f), "utf8")));
  if (usesTslib) {
    console.log("  ok   tslib is imported by dist — kept in dist/package.json");
  } else if (json.dependencies?.tslib) {
    delete json.dependencies.tslib;
    writeFileSync(manifest, `${JSON.stringify(json, null, 2)}\n`);
    console.log("  ok   tslib: never imported — dropped from dist/package.json (ng-packagr adds it)");
  }
}
process.exit(failed ? 1 : 0);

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
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const pkg = resolve(import.meta.dirname, "..");
const fesm = join(pkg, "dist/fesm2022");
const INLINE = /^(@algorisys\/zen-ui-core(\/.*)?|tailwind-merge)$/;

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
  const out = readFileSync(file, "utf8");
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
process.exit(failed ? 1 : 0);

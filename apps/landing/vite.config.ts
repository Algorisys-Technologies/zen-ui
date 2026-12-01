import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import UnoCSS from "unocss/vite";
import { BINDINGS, LEAD } from "../../scripts/bindings.mjs";

// The version the footer shows: the LEAD binding's (scripts/bindings.mjs), since
// each binding is versioned independently from 13.8.0 and core is frozen there.
// Read rather than typed into the page:
// it was hardcoded "v0.1" and stayed there through 3.0.0, so the most public
// page in the repo advertised a version two majors old. A string a human must
// remember to update is a string that is wrong.
//
// Resolved against THIS FILE, not process.cwd(). `bun run build:landing` enters
// apps/landing first, so a relative "../../packages/core" reads correctly and
// every local build passes; deploy.sh runs vite from the repo root, where the
// same string points at a file that does not exist and the config throws before
// the build starts. The bug is invisible until the one command that publishes.
const leadPkg = fileURLToPath(new URL(`../../${LEAD.dir}/package.json`, import.meta.url));
const version = JSON.parse(readFileSync(leadPkg, "utf8")).version;

// Every binding's own version, keyed by package name, for the binding cards.
// Same reasoning as the footer: read at build time, never typed into the page.
// Since 13.8.0 the bindings differ (solid 13.10.1, web-components 13.11.0), so a
// single number on every card would be wrong for most of them.
const versions = Object.fromEntries(
  BINDINGS.map((b) => [
    b.pkg,
    JSON.parse(readFileSync(fileURLToPath(new URL(`../../${b.dir}/package.json`, import.meta.url)), "utf8")).version,
  ]),
);

// Landing app — served at the repo root path. When deployed to GH-Pages
// alongside the per-binding demos, this is the entry point at `/zen-ui/`,
// with `/zen-ui/builder/` and `/zen-ui/builder-solid/` linked from cards.
export default defineConfig({
  base: "/",
  define: { __ZEN_VERSION__: JSON.stringify(version), __ZEN_VERSIONS__: JSON.stringify(versions) },
  plugins: [solid(), UnoCSS()],
  build: {
    copyPublicDir: true,
    outDir: "dist",
  },
});

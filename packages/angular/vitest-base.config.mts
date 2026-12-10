import { defineConfig } from "vitest/config";

/**
 * Loaded by the unit-test builder (`runnerConfig` in angular.json) for one
 * setting: never pre-bundle core.
 *
 * Vitest's dependency optimizer treats `@algorisys/zen-ui-core` as a package —
 * it is reached through node_modules — and caches a bundled copy of each
 * subpath under node_modules/.vite/vitest/<hash>/deps. The hash follows the
 * lockfile, not core's source, so an edit to core never reached these tests:
 * they ran the copy from the first run, while everything else in the repo saw
 * the edit. Measured 2026-12-10 on scroll-settle.ts: the spec kept running a
 * version two edits old. The dev server excludes core from prebundling for the
 * same reason (angular.json, serve.options.prebundle).
 *
 * The builder hands Vite an explicit `include` of every external subpath it
 * saw (`@algorisys/zen-ui-core/cn`, …), and `optimizeDeps.exclude` does not
 * win against it — measured with a canary throw in core, under both a bare
 * "@algorisys/zen-ui-core" and the full subpath list: the spec still passed
 * on the cached copy. `force` re-bundles on every run instead, so the copy can
 * never be older than the source. It costs a second or two per run.
 */
export default defineConfig({
  optimizeDeps: {
    force: true,
  },
});

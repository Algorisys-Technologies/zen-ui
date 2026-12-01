/// <reference types="vite/client" />

/**
 * The lead binding's version (scripts/bindings.mjs, `lead`), injected by vite.
 * See vite.config.ts — the footer used to hardcode this and went stale.
 */
declare const __ZEN_VERSION__: string;

/** Every binding's version, keyed by package name (vite.config.ts). */
declare const __ZEN_VERSIONS__: Record<string, string>;

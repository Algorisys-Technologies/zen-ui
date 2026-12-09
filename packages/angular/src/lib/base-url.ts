/**
 * The base the demo is served under ("/builder-angular/" in dev:all,
 * "/zen-ui/builder-angular/" on Pages) — Angular's equivalent of Vite's
 * `import.meta.env.BASE_URL`. It comes from <base href>, which deploy.sh
 * rewrites, so nothing hardcodes it twice.
 */
export const BASE_URL = typeof document === "undefined" ? "/" : new URL(document.baseURI).pathname;

// Explicit named re-exports only — check:parity reads `export { … }` and cannot
// see `export *`.
export { Button, buttonVariants } from "./components/button/button";
export type { ButtonVariantProps } from "./components/button/button";

import js from "@eslint/js";
import globals from "globals";
import angular from "angular-eslint";
import tseslint from "typescript-eslint";

/**
 * Mirrors packages/react and packages/solid's configs, with angular-eslint in
 * place of the framework plugins: its TS rules on components and directives,
 * and its template rules — including the accessibility ones — on the inline
 * templates, which angular-eslint extracts and lints as HTML.
 *
 * The baseline is 0 problems, as for every binding (CLAUDE.md). A finding is
 * fixed, or disabled AT THE SITE with the reason.
 */
export default tseslint.config(
  { ignores: ["dist", "dist-demo", ".angular", "out-tsc"] },
  {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    rules: {
      "@angular-eslint/directive-selector": ["error", { type: "attribute", prefix: "zen", style: "camelCase" }],
      // A component that IS one native element (Button, Checkbox, Link, Icon,
      // TabsTrigger) is an attribute on that element, as React renders exactly
      // one <button>/<a>/<svg> — so attributes are camelCase (`zenButton`),
      // elements kebab-case (`zen-tabs`). PORTING.md, "selectors".
      "@angular-eslint/component-selector": [
        "error",
        [
          { type: "element", prefix: "zen", style: "kebab-case" },
          { type: "attribute", prefix: "zen", style: "camelCase" },
        ],
      ],
      // Aliases ARE the API here, not drift: `class` is React's `className`
      // (merged through cn()), `aria-label` and a checkbox's submitted `value`
      // are the DOM names a consumer already writes. Any other alias still fails.
      "@angular-eslint/no-input-rename": ["error", { allowedNames: ["class", "aria-label", "value"] }],
      // Same marker as the other bindings: `_x` is declared-but-unused on purpose.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["**/*.html"],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      // `<label><button zenCheckbox>` is how a zen checkbox is labelled — the
      // same pattern as React's demos. A <button> IS a labelable element in HTML
      // (the rule's default list omits it), and the checkbox spec asserts the
      // label names and toggles it. Matched by tag name, which is all the rule
      // reads; zen-search wraps a native <input> of its own.
      "@angular-eslint/template/label-has-associated-control": [
        "error",
        { controlComponents: ["button", "zen-search"] },
      ],
      // A zenCheckbox / zenSwitch button renders its own indicator (thumb) and
      // takes its name from the wrapping label; it is never empty in the DOM. zenAlertClose and
      // zenBannerClose render their own ✕ and localised aria-label (their specs
      // assert the accessible name). zenSkipToContent renders its localised
      // "Skip to main content" as ng-content fallback (spec asserts the name).
      "@angular-eslint/template/elements-content": [
        "error",
        { allowList: ["zenCheckbox", "zenAlertClose", "zenBannerClose", "zenSkipToContent"] },
        { allowList: ["zenCheckbox", "zenSwitch", "zenAlertClose", "zenBannerClose"] },
      ],
    },
  },
);

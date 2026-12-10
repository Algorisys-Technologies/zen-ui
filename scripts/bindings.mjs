/**
 * The binding registry — the single source of truth for what a zen-ui binding IS.
 *
 * CLAUDE.md says "adding a framework is one entry in scripts/demos.mjs". That was
 * true for `dev:all` and nothing else: deploy.sh, check-release, check-parity,
 * check-nav, check-package-artifacts, check-bundle-size, check-site and
 * visual-check each hardcoded exactly two bindings, so a third one was eight
 * silent edits away from being checked at all. Adding vanilla is what proved it.
 *
 * `demos.mjs` builds its proxy table from this plus the landing page, so the two
 * cannot drift.
 *
 * REACT IS THE REFERENCE. Where bindings disagree, it wins, and checks that
 * compare bindings compare each one against it rather than pairwise.
 */
/**
 * The divergent set shared by every data-driven, no-framework-primitive binding.
 *
 * vanilla and web-components have the SAME public surface (web-components
 * re-exports vanilla's exports verbatim and adds only a declarative custom-element
 * layer over the same factories), so they diverge from React in exactly the same
 * way. Kept as one const so the two cannot drift: update it once when the surface
 * moves. See the note on the vanilla entry for what each name is and why.
 */
const DATA_DRIVEN_DIVERGENT = [
  "AccordionContent", "AccordionItem", "AccordionItemSpec", "AccordionTrigger", "AlertClose", "AlertDialogAction",
  "AlertDialogCancel", "AlertDialogContent", "AlertDialogDescription", "AlertDialogFooter", "AlertDialogHandle", "AlertDialogHeader",
  "AlertDialogOverlay", "AlertDialogPortal", "AlertDialogTitle", "AlertDialogTrigger", "BAR_DESIGN", "BannerClose",
  "BannerDescription", "BannerTitle", "CalendarMode", "CalendarSelected", "CameraHandle", "CheckboxHandle",
  "CheckedState", "Child", "CollapsibleContent", "CollapsibleTrigger", "Command", "CommandEmpty", "CommandGroup", "CommandInput",
  "CommandItem", "CommandList", "CommandLoading", "CommandSeparator", "DEFAULT_EMAIL_DOMAINS", "DataTableCellContext",
  // DataTableColumnMeta is the vanilla column's `meta` (React types its ColumnDef meta by
  // augmenting TanStack's ColumnMeta, which a hand-written column has no TanStack to augment).
  "DataTableColumn", "DataTableColumnMeta", "DateTimePickerHandle", "DialogClose", "DialogContent", "DialogDescription", "DialogFooter",
  "DialogHandle", "DialogHeader", "DialogOverlay", "DialogPortal", "DialogTitle", "DialogTrigger",
  "DropdownMenuActionItem", "DropdownMenuAlign", "DropdownMenuCheckboxItem", "DropdownMenuCheckboxItemSpec", "DropdownMenuContent", "DropdownMenuGroup",
  "DropdownMenuHandle", "DropdownMenuItem", "DropdownMenuItemSpec", "DropdownMenuLabel", "DropdownMenuLabelItem", "DropdownMenuPortal",
  "DropdownMenuRadioGroup", "DropdownMenuRadioGroupSpec", "DropdownMenuRadioItem", "DropdownMenuRadioOption", "DropdownMenuSeparator", "DropdownMenuSeparatorItem",
  "DropdownMenuShortcut", "DropdownMenuSide", "DropdownMenuSub", "DropdownMenuSubContent", "DropdownMenuSubSpec", "DropdownMenuSubTrigger",
  "DropdownMenuTrigger", "FieldApi", "FieldState", "Form", "FormControl", "FormController",
  // ContextMenu (parity A3), same decision as DropdownMenu above and for the same
  // reason: React's compound parts are wired through context, and with no
  // framework there is none, so ContextMenu takes the SAME `items` specs as
  // DropdownMenu (one renderer, one look). Its `el` is React's ContextMenuTrigger;
  // the rest are rows of data, and `ContextMenuHandle` is the returned handle.
  "ContextMenuCheckboxItem", "ContextMenuContent", "ContextMenuGroup", "ContextMenuHandle", "ContextMenuItem",
  "ContextMenuLabel", "ContextMenuPortal", "ContextMenuRadioGroup", "ContextMenuRadioItem", "ContextMenuSeparator",
  "ContextMenuShortcut", "ContextMenuSub", "ContextMenuSubContent", "ContextMenuSubTrigger", "ContextMenuTrigger",
  "FormErrors", "FormFieldConfig", "FormOptions", "FormSchema", "INPUT_CLASS", "IconHandle",
  "NATIVE_SELECT_CLASS", "NativeSelectOption",
  "InputHandle", "InputOTPGroup", "InputOTPSeparator", "InputOTPSlot", "MaskInputHandle", "NotificationsInboxHandle",
  // AmountField / QuantityField return a handle like NumberField's (parity A1).
  "AmountFieldHandle", "QuantityFieldHandle",
  // LocaleProvider's settings without its children (unit S): what provideLocale()
  // takes, which <zen-locale-provider> is built on. React and Solid have a
  // context, so a provider never needs to be an element they hand a setting to.
  "LocaleSettings",
  "ShortcutHelpHandle", "ShortcutRegistry",
  "NumberFieldHandle", "PasswordInputHandle", "PopoverAlign", "PopoverAnchor", "PopoverContent", "PopoverHandle", "PopoverSide",
  "PopoverTrigger", "RatingSize", "SearchHandle", "SelectDialogHandle", "SelectableCard", "SelectableCardItemSpec", "SheetClose",
  "SheetContent", "SheetDescription", "SheetFooter", "SheetHandle", "SheetHeader", "SheetOverlay",
  "SheetPortal", "SheetSide", "SheetTitle", "SheetTrigger", "SidebarContextValue", "SidebarProviderHandle",
  "SkipToContentHandle",
  // Splitter and SortableList, same decision as every family above: React registers
  // compound children through a context, and with no framework there is none, so the
  // panels and the rows are DATA. `SplitterPanelSpec` / `SortableItemSpec` are what
  // replace `SplitterPanel` / `SortableListItem`, and the dividers and grab handles
  // are implied — n panels can only ever have n-1 dividers. `CountdownCore` is the
  // shared clock props, named here because a factory takes one object where React
  // spreads props across two components.
  "CountdownCore", "SortableItemSpec", "SortableListHandle", "SortableListItem",
  "SplitterHandle", "SplitterPanel", "SplitterPanelSpec",
  "SortingColumn", "SortingState", "SplitButtonMenuItem", "StepperApi", "StepperHandle", "StepperList",
  "StepperNavigation", "StepperNavigationOptions", "StepperPanel", "TEXTAREA_CLASS", "TabSpec", "TabsContent",
  "TabsList", "TabsTrigger", "TextareaHandle", "TimePickerHandle", "ToastVariant", "TooltipContent",
  "TooltipHandle", "TooltipPortal", "TooltipSide", "TooltipTrigger", "TreeTableCellContext",
  "TreeTableColumn", "ValidationMode", "Validator",
  "ValueHelpItem", "ViewManagerHandle", "ViewSettingsDialogHandle", "ZenComponent",
];


export const BINDINGS = [
  {
    id: "react",
    label: "React",
    pkg: "@algorisys/zen-ui-react",
    dir: "packages/react",
    base: "/builder",
    /** The reference implementation of the API. Exactly one binding may say true. */
    reference: true,
    /** Published to npm (see `npm` on the solid entry). */
    npm: true,
    /** Where the router lives, and how its routes are spelled. check-nav re-derives
     *  route -> component -> file from this rather than trusting nav.ts. */
    router: "packages/react/src/App.tsx",
    routeRe: /<Route\s+path="([^"]+)"\s+element=\{<(\w+)\s*\/>\}/g,
    navKey: "to",
    navRe: /\{[^{}\n]*to:\s*"([^"]+)"[^{}\n]*\}/g,
    importRe: /import\s+(\w+)\s+from\s+"(\.\/demos\/[^"]+)"/g,
    /** The demo title, asserted by check-site against the built tree. */
    title: "Zen UI Component Library",
  },
  {
    id: "solid",
    label: "Solid",
    pkg: "@algorisys/zen-ui-solid",
    dir: "packages/solid",
    base: "/builder-solid",
    /**
     * The LEAD binding: the one in production, which ships first and on its own
     * schedule (since 13.8.0 each binding is versioned independently). The landing
     * page shows its version, and the others are brought to parity behind it via
     * scripts/port-queue.mjs. Not the same thing as `reference` — React still
     * decides what an API should BE. Exactly one binding may say true.
     */
    lead: true,
    /**
     * Published to the public npm registry as `pkg`, by scripts/publish-npm.sh,
     * which refuses any binding without this flag. React and Solid since
     * 2026-11-26, vanilla since 13.8.2 (2026-11-27), web-components since
     * 13.11.0 (2026-12-01). A version on npm can never be republished.
     */
    npm: true,
    router: "packages/solid/src/main.tsx",
    routeRe: /<Route\s+path="([^"]+)"\s+component=\{(\w+)\}/g,
    navKey: "path",
    navRe: /\{[^{}\n]*path:\s*"([^"]+)"[^{}\n]*\}/g,
    importRe: /import\s+(\w+)\s+from\s+"(\.\/demos\/[^"]+)"/g,
    title: "Zen UI · Solid",
  },
  {
    id: "vanilla",
    label: "Vanilla",
    pkg: "@algorisys/zen-ui-vanilla",
    dir: "packages/vanilla",
    base: "/builder-vanilla",
    /** Published to npm (see `npm` on the solid entry). Since 13.8.2. */
    npm: true,
    // A full binding now — every public React component has a vanilla port, so it
    // is held to the same parity rule as Solid: a component that exists only in
    // React (or only in vanilla) is a bug, not a roadmap item. It was `partial`
    // while it was an 8-component slice; that flag is gone.
    router: "packages/vanilla/src/main.ts",
    // No JSX: the routes are an object literal, so the "route -> component" pair
    // is a property rather than an element.
    routeRe: /"([^"]+)":\s*(\w+),/g,
    navKey: "to",
    navRe: /\{[^{}\n]*to:\s*"([^"]+)"[^{}\n]*\}/g,
    importRe: /import\s+(\w+)\s+from\s+"(\.\/demos\/[^"]+)"/g,
    title: "Zen UI · Vanilla",
    /**
     * vanilla's OWN divergences from React, unioned with check-parity's global
     * DIVERGENT set. Every family is ported — these are the two structural
     * consequences of being data-driven with no framework, not missing work:
     *
     *  1. React's compound sub-parts have no twin. `AccordionContent`,
     *     `DialogContent`, `TabsList`, the cmdk `Command*` primitives behind
     *     Combobox — vanilla exposes each family as ONE factory taking data, so
     *     there is nothing to name the parts. Same class as Solid's `options`
     *     Select, already in DIVERGENT.
     *  2. vanilla's handle/spec vocabulary has no twin the other way. `*Handle`
     *     is the object every factory returns (PORTING.md's ZenComponent); `*Spec`
     *     is a row of data a factory renders; the rest are the config/enum types a
     *     data-driven API needs where React defers to a child element.
     *
     * Enumerated, not suffix-matched: a real missing component must FAIL here, and
     * a wildcard on `*Handle` would hide one that was genuinely dropped. Shared
     * with web-components (identical surface) via DATA_DRIVEN_DIVERGENT above;
     * regenerate with check-parity's own logic if the surface moves.
     */
    divergent: DATA_DRIVEN_DIVERGENT,
  },
  {
    id: "web-components",
    label: "Web Components",
    pkg: "@algorisys/zen-ui-web-components",
    dir: "packages/web-components",
    base: "/builder-wc",
    /** Published to npm (see `npm` on the solid entry). Since 13.11.0. */
    npm: true,
    // A declarative custom-element layer OVER the vanilla factories: each <zen-*>
    // element wraps the matching factory and renders it in the light DOM. It
    // re-exports vanilla's entire public surface verbatim, so its export names —
    // and therefore its divergence from React — are identical to vanilla's.
    router: "packages/web-components/src/main.ts",
    // No JSX: the routes are an object literal, same shape as vanilla.
    routeRe: /"([^"]+)":\s*(\w+),/g,
    navKey: "to",
    navRe: /\{[^{}\n]*to:\s*"([^"]+)"[^{}\n]*\}/g,
    importRe: /import\s+(\w+)\s+from\s+"(\.\/demos\/[^"]+)"/g,
    title: "Zen UI · Web Components",
    // vanilla's divergences, plus the two public types unique to this binding's
    // custom-element layer (the descriptor shape a consumer uses to define their
    // own <zen-*> element). Both are capitalised non-Props types, so check-parity
    // reads them as "a component only Web Components has" without this.
    divergent: [...DATA_DRIVEN_DIVERGENT, "ElementDef", "AttrType"],
  },
  {
    id: "angular",
    label: "Angular",
    pkg: "@algorisys/zen-ui-angular",
    dir: "packages/angular",
    base: "/builder-angular",
    /*
     * Released at 14.3.0. It was `inProgress` through the port, which kept it
     * out of releases, the agent guides, the landing page and the deploy; the
     * readers of that flag still exist for the next binding.
     */
    /**
     * Angular and its CDK only, by the owner's decision (licence): no
     * third-party runtime code, so nothing to lazy-load. check:package asserts
     * the dist has NO dynamic import of a package.
     */
    noLazyImports: true,
    /** On npm since 14.4.0 (the owner's decision, 2026-12-09). */
    npm: true,
    /**
     * ng-packagr publishes dist/, with its own generated package.json (paths
     * relative to dist/). Everything that reads "the published manifest" reads
     * it here; the other bindings publish their package folder.
     */
    publishRoot: "dist",
    // Angular's router config: one `{ path, component }` line per demo, with
    // static imports so this can be read without running the app. Paths carry
    // no leading slash; `routePrefix` puts it back to compare with nav.ts.
    router: "packages/angular/src/app.routes.ts",
    routeRe: /\{\s*path:\s*"([^"]*)",\s*component:\s*(\w+)/g,
    routePrefix: "/",
    navKey: "to",
    navRe: /\{[^{}\n]*to:\s*"([^"]+)"[^{}\n]*\}/g,
    importRe: /import\s+(\w+)\s+from\s+"(\.\/demos\/[^"]+)"/g,
    title: "Zen UI · Angular",
    /**
     * Not vite: dev-all spawns the Angular CLI's dev server for this demo. It
     * serves under the base itself (--serve-path), as vite's `base` does, so the
     * hub proxies the path through unchanged.
     */
    devServer: (port) => ({
      bin: "node_modules/@angular/cli/bin/ng.js",
      args: ["serve", "--port", String(port), "--serve-path", "/builder-angular/"],
      env: { NG_CLI_ANALYTICS: "false" },
    }),
    /**
     * The package script ship:check runs to type-check this binding, in place of
     * `tsc -b`: tsc cannot see Angular templates, and Angular 22 needs the
     * TypeScript 6 nested in this package, not the root's 5.9.
     */
    typecheck: "typecheck",
    /**
     * deploy.sh's demo build, as a shell command run in `dir`: `ng build` takes
     * the deploy base as --base-href where vite takes --base. It writes to
     * `out` (an absolute path deploy.sh owns), never to dist-demo, so a deploy
     * leaves the local demo build alone. A plain-string --output-path puts the
     * files under `out/browser/` (angular.json's `browser: ""` only applies to
     * its own object form), so they are moved up one level.
     */
    deployBuild: (base, out) =>
      `NG_CLI_ANALYTICS=false node node_modules/@angular/cli/bin/ng.js build --base-href ${base} --output-path ${out}` +
      ` && cp -R ${out}/browser/. ${out}/ && rm -rf ${out}/browser`,
    /** `ng build` has no preview server; this serves dist-demo the way `vite preview` does. */
    previewServer: (port) => ({
      bin: "scripts/serve-demo.mjs",
      args: ["packages/angular", "/builder-angular", String(port)],
      cwd: "../..", // the repo root, relative to dir; bin and args are relative to it
    }),
    /**
     * Angular's own divergences — structural, not missing work:
     *  - React's DialogPortal / DialogOverlay (and AlertDialog's and Sheet's) have no part:
     *    the content always renders in a CDK portal over a CDK backdrop.
     *    TooltipPortal, DropdownMenuPortal and ContextMenuPortal likewise: that content is always
     *    in a CDK overlay.
     *  - DialogContainer is that portal's container (a CdkDialogContainer).
     *  - ZEN_LOCALE is the injection token that stands where React's context
     *    does; LocaleSettings is what provideLocale() takes (vanilla has it too).
     *  - TabsListVariant / TabsOrientation / DialogContentVariant / LinkSize /
     *    PopoverSide / PopoverAlign:
     *    an Angular input needs its union named; React spells the same union
     *    inline through VariantProps<typeof …>.
     *  - ColumnDef, Row, Column, CellContext, HeaderContext, the table state
     *    types (SortingState …) and DataTableApi: React's DataTable takes these
     *    from @tanstack/react-table, which its consumers import directly. Angular
     *    has no third-party table library (the owner's rule), so the binding's
     *    own engine (core table-model.ts) types them, and a consumer needs them
     *    from the package. Renderable / DataTableCell / DataTableBulkContext /
     *    TreeTableLoadError name shapes React spells inline (ReactNode, the
     *    bulk-actions render prop's argument, onLoadChildrenError's two params).
     *  - EChartsOption: React's AnalyticChart draws with ECharts and takes a raw
     *    option to merge last. Angular has no chart library at all (the owner's
     *    zero-third-party rule), so there is no ECharts option to type or merge.
     *  - ChartScene / SceneContext / SceneMark / ScenePoint / SceneTooltip: what
     *    a natively drawn ChartKind returns instead of React's EChartsOption.
     */
    divergent: [
      "DialogPortal", "DialogOverlay", "AlertDialogPortal", "AlertDialogOverlay", "SheetPortal", "SheetOverlay", "DialogContainer",
      "TooltipPortal", "DropdownMenuPortal", "ContextMenuPortal",
      "ZEN_LOCALE", "LocaleSettings",
      "TabsListVariant", "TabsOrientation", "DialogContentVariant", "LinkSize",
      "PopoverSide", "PopoverAlign",
      "CellContext", "Column", "ColumnDef", "ColumnFilter", "ColumnFiltersState", "ColumnMeta", "ColumnOrderState",
      "ColumnPinningState", "ColumnSizingState", "ColumnSort", "DataTableApi", "DataTableBulkContext", "DataTableCell",
      "ExpandedState", "GroupingState", "HeaderContext", "PaginationState", "Renderable", "Row", "RowPinningState",
      "RowSelectionState", "SortingState", "TreeTableLoadError", "Updater", "VisibilityState",
      "EChartsOption", "ChartScene", "SceneContext", "SceneMark", "ScenePoint", "SceneTooltip",
    ],
  },
];

/** The reference binding. Throws rather than guess if the registry is malformed. */
export const REFERENCE = (() => {
  const refs = BINDINGS.filter((b) => b.reference);
  if (refs.length !== 1) {
    throw new Error(`exactly one binding must be the reference; found ${refs.length}`);
  }
  return refs[0];
})();

/** The lead binding — see the `lead` flag. Throws rather than guess. */
export const LEAD = (() => {
  const leads = BINDINGS.filter((b) => b.lead);
  if (leads.length !== 1) {
    throw new Error(`exactly one binding must be the lead; found ${leads.length}`);
  }
  return leads[0];
})();

export const byId = (id) => BINDINGS.find((b) => b.id === id);

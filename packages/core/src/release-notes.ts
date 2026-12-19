/**
 * End-user-readable release notes, newest first. Shown by the version chip in
 * each demo's footer.
 *
 * Deliberately NOT generated from CHANGELOG.md. That file is written for the
 * people who maintain zen-ui — it names tailwind-merge's radius group and
 * argues about `experimentalParseClassName`. These are for the people who USE
 * it: what changed, why it matters to them, and nothing about how it was done.
 * The two want different words, so they get different words. CHANGELOG.md stays
 * the complete record; this is the readable summary, and the dialog links to it.
 *
 * ONE copy, in core, because this is pure data and there is exactly one set of
 * notes for one design system. It used to live in each binding, and its own header
 * said "keep this in sync with the Solid binding's copy" — by hand, with nothing
 * checking. They had not drifted (measured), but only because someone copied
 * correctly every time; a third binding would have made it three copies and three
 * chances to forget. Each binding re-exports this file so its existing imports are
 * unchanged.
 */

export type ReleaseNoteKind = "new" | "improved" | "fixed" | "breaking";

/**
 * The bindings a note can be scoped to. Mirrors the ids in scripts/bindings.mjs
 * (core cannot import a build script, so the union is spelled out here).
 */
export type ReleaseBinding = "react" | "solid" | "vanilla" | "web-components" | "angular";

export type ReleaseNote = {
  version: string;
  /** ISO date of the release. */
  date: string;
  kind: ReleaseNoteKind;
  /** One line. What changed, in the user's terms. */
  title: string;
  /** Optional — why it matters, when that is not obvious from the title. */
  detail?: string;
  /**
   * The bindings this release belongs to. Absent means every binding.
   *
   * Since 13.8.0 each binding carries its own version: Solid is in production
   * and ships on its own schedule, and the others catch up to parity later. So
   * "13.9.0" is a Solid version and means nothing to React's footer. Every note
   * before the split is unscoped — those releases really were all four — and a
   * note shipped by one binding must name it, or it would show up in, and expire
   * the New/Updated marks of, a binding that never released it.
   */
  bindings?: ReleaseBinding[];
};

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: "14.11.0",
    date: "2026-12-19",
    kind: "new",
    title: "Slider getAriaValueText: a screen reader says the word, not the number",
    detail: "Each thumb's aria-valuetext becomes your text: Sometimes, not 3.",
    bindings: ["react"],
  },
  {
    version: "14.11.0",
    date: "2026-12-19",
    kind: "new",
    title: "Sidebar rows name themselves on the icon rail",
    detail: "tooltip on SidebarMenuButton and SidebarMenuSub, on hover and focus, only while collapsed.",
    bindings: ["react"],
  },
  {
    version: "14.11.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "A tooltip reached by Tab no longer closes on its own scroll",
    detail: "Tabbing to a trigger out of view scrolled it into view, and that scroll closed the tip.",
    bindings: ["react"],
  },
  {
    version: "14.11.0",
    date: "2026-12-19",
    kind: "new",
    title: "Slider getAriaValueText: a screen reader says the word, not the number",
    detail: "Each thumb's aria-valuetext becomes your text: Sometimes, not 3.",
    bindings: ["solid"],
  },
  {
    version: "14.11.0",
    date: "2026-12-19",
    kind: "new",
    title: "Sidebar rows name themselves on the icon rail",
    detail: "tooltip on SidebarMenuButton and SidebarMenuSub, on hover and focus, only while collapsed.",
    bindings: ["solid"],
  },
  {
    version: "14.11.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "A tooltip reached by Tab no longer closes on its own scroll",
    detail: "Tabbing to a trigger out of view scrolled it into view, and that scroll closed the tip.",
    bindings: ["solid"],
  },
  {
    version: "14.10.0",
    date: "2026-12-19",
    kind: "new",
    title: "Slider getAriaValueText: a screen reader says the word, not the number",
    detail: "Each thumb's aria-valuetext becomes your text: Sometimes, not 3.",
    bindings: ["vanilla"],
  },
  {
    version: "14.10.0",
    date: "2026-12-19",
    kind: "new",
    title: "Sidebar rows name themselves on the icon rail",
    detail: "tooltip on SidebarMenuButton and SidebarMenuSub, on hover and focus, only while collapsed.",
    bindings: ["vanilla"],
  },
  {
    version: "14.10.0",
    date: "2026-12-19",
    kind: "new",
    title: "Slider getAriaValueText: a screen reader says the word, not the number",
    detail: "Each thumb's aria-valuetext becomes your text: Sometimes, not 3.",
    bindings: ["web-components"],
  },
  {
    version: "14.10.0",
    date: "2026-12-19",
    kind: "new",
    title: "Sidebar rows name themselves on the icon rail",
    detail: "tooltip on SidebarMenuButton and SidebarMenuSub, on hover and focus, only while collapsed.",
    bindings: ["web-components"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "Slider getAriaValueText: a screen reader says the word, not the number",
    detail: "Each thumb's aria-valuetext becomes your text: Sometimes, not 3.",
    bindings: ["angular"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "Sidebar rows name themselves on the icon rail",
    detail: "tooltip on SidebarMenuButton and SidebarMenuSub, on hover and focus, only while collapsed.",
    bindings: ["angular"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Tooltips close when a scrolling panel around them scrolls",
    detail: "Not only the page; and the scroll that Tab causes to reach a trigger no longer closes it.",
    bindings: ["angular"],
  },
  {
    version: "14.8.1",
    date: "2026-12-19",
    kind: "fixed",
    title: "DataTable: fast typing in a cell no longer loses the edit",
    detail: "Keys typed before the editor had opened went to the cell, and Enter saved nothing.",
    bindings: ["angular"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-color-control-border makes unchecked controls easier to see",
    detail: "Opt-in. Checkbox, Radio and Likert outlines and the Switch off-track take it; unset, nothing changes.",
    bindings: ["vanilla"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-z-overlay lifts every overlay above a host app's own layers",
    detail: "Plus a preflight-layered stylesheet that loses to a host framework's rules, and Dialog overlayClass.",
    bindings: ["vanilla"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Likert focus follows the arrow keys; Checkbox and AlertDescription fixed",
    detail: "Likert also takes aria-labelledby, and Combobox takes aria-describedby.",
    bindings: ["vanilla"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-color-control-border makes unchecked controls easier to see",
    detail: "Opt-in. Checkbox, Radio and Likert outlines and the Switch off-track take it; unset, nothing changes.",
    bindings: ["web-components"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-z-overlay lifts every overlay above a host app's own layers",
    detail: "Plus a preflight-layered stylesheet that loses to a host framework's rules, and Dialog overlayClass.",
    bindings: ["web-components"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Likert focus follows the arrow keys; Checkbox and AlertDescription fixed",
    detail: "Likert also takes aria-labelledby, and Combobox takes aria-describedby.",
    bindings: ["web-components"],
  },
  {
    version: "14.8.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-color-control-border makes unchecked controls easier to see",
    detail: "Opt-in. Checkbox, Radio and Likert outlines and the Switch off-track take it; unset, nothing changes.",
    bindings: ["angular"],
  },
  {
    version: "14.8.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-z-overlay sets the CDK overlay container",
    detail: "Default stays 1000. Plus a preflight-layered stylesheet, and DialogContent showCloseButton, overlayClass and focus outputs.",
    bindings: ["angular"],
  },
  {
    version: "14.8.0",
    date: "2026-12-19",
    kind: "new",
    title: "Likert takes aria-labelledby and id; Combobox takes aria-describedby",
    detail: "Both land on the control, not the host element.",
    bindings: ["angular"],
  },
  {
    version: "14.10.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-color-control-border makes unchecked controls easier to see",
    detail: "Opt-in. Checkbox, Radio and Likert outlines and the Switch off-track take it; unset, nothing changes.",
    bindings: ["solid"],
  },
  {
    version: "14.10.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-color-control-border makes unchecked controls easier to see",
    detail: "Opt-in. Checkbox, Radio and Likert outlines and the Switch off-track take it; unset, nothing changes.",
    bindings: ["react"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Focus returns to where it was when a dialog opened without a trigger closes",
    detail: "Dialog, AlertDialog and Sheet opened from state sent focus to the top of the page.",
    bindings: ["solid"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-z-overlay lifts every overlay above a host app's own layers",
    detail: "Plus a preflight-layered stylesheet that loses to a host framework's rules, and DialogContent overlayClass.",
    bindings: ["solid"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Likert focus follows the arrow keys; AlertDescription can hold a list",
    detail: "Likert also takes id and aria-labelledby, and Combobox takes aria-describedby.",
    bindings: ["solid"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "A Tooltip without a TooltipProvider no longer crashes the page",
    detail: "It threw, which is a 500 for a server-rendered page. A bare Tooltip now brings its own provider.",
    bindings: ["react"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Focus returns to where it was when a dialog opened without a trigger closes",
    detail: "Dialog, AlertDialog and Sheet opened from state sent focus to the top of the page.",
    bindings: ["react"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "React 18: inert and server-render warnings fixed",
    detail: "Sidebar and DynamicPage collapsed content stayed focusable, and fourteen components warned about useLayoutEffect on the server.",
    bindings: ["react"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "new",
    title: "--zen-z-overlay lifts every overlay above a host app's own layers",
    detail: "Plus a preflight-layered stylesheet that loses to a host framework's rules, and DialogContent showCloseButton / overlayClassName.",
    bindings: ["react"],
  },
  {
    version: "14.9.0",
    date: "2026-12-19",
    kind: "fixed",
    title: "Likert focus follows the arrow keys; menu links, Checkbox and AlertDescription fixed",
    detail: "Likert also takes id and aria-labelledby, and Combobox takes aria-describedby.",
    bindings: ["react"],
  },
  {
    version: "14.8.0",
    date: "2026-12-15",
    kind: "fixed",
    title: "DataTable: an edit no longer rebuilds the whole table",
    detail: "Editing one cell threw away the table and drew every row again. Now only the rows that changed are updated, and in them only the cells that can differ.",
    bindings: ["vanilla", "web-components"],
  },
  {
    version: "14.8.0",
    date: "2026-12-15",
    kind: "new",
    title: "Icons: key, grid, list and image",
    detail: "Four new icons. grid and list are drawn as a pair, for a switch between a gallery view and a table view.",
    bindings: ["vanilla", "web-components"],
  },
  {
    version: "14.8.2",
    date: "2026-12-15",
    kind: "fixed",
    title: "DataTable: an edit keeps your page and your open groups",
    detail: "Editing a cell sent a paginated table back to page 1 and closed every open group. Now the table stays where you were; a new sort, filter or grouping still starts at page 1.",
    bindings: ["solid"],
  },
  {
    version: "14.8.0",
    date: "2026-12-15",
    kind: "fixed",
    title: "DataTable: an edit keeps your page and your open groups",
    detail: "Editing a cell sent a paginated table back to page 1 and closed every open group. Now the table stays where you were; a new sort, filter or grouping still starts at page 1.",
    bindings: ["react"],
  },
  {
    version: "14.8.0",
    date: "2026-12-15",
    kind: "new",
    title: "Icons: key, grid, list and image",
    detail: "Four new icons. grid and list are drawn as a pair, for a switch between a gallery view and a table view.",
    bindings: ["react"],
  },
  {
    version: "14.7.2",
    date: "2026-12-15",
    kind: "fixed",
    title: "DataTable: a sort, filter or grouping starts at page 1",
    detail: "A sort kept you on page 3 of a different order, and Group by from page 2 showed an empty \"Page 2 of 1\". Rows deleted from the last page now fall back to the last page left.",
    bindings: ["angular"],
  },
  {
    version: "14.8.1",
    date: "2026-12-14",
    kind: "fixed",
    title: "Select, Combobox, Tooltip and more inside a Sheet or Dialog: screen readers can reach them",
    detail: "Select, Combobox, MultiCombobox, LookupField, TreeSelect, Tooltip and the Pivot filter menu were hidden from screen readers when opened inside a Sheet or Dialog, as Popover was until 14.8.0.",
    bindings: ["solid"],
  },
  {
    version: "14.8.1",
    date: "2026-12-14",
    kind: "fixed",
    title: "DataTable: editing a cell keeps its row",
    detail: "The edited row was rebuilt with every cell in it. It stays now, and cells drawn by the default renderer keep their DOM while their value is the same.",
    bindings: ["solid"],
  },
  {
    version: "14.7.1",
    date: "2026-12-14",
    kind: "fixed",
    title: "DataTable: typing into a number cell no longer throws",
    detail: "Starting an edit by typing on a number cell threw a setSelectionRange error on every first key.",
    bindings: ["angular"],
  },
  {
    version: "14.7.1",
    date: "2026-12-14",
    kind: "new",
    title: "Icons: key, grid, list and image",
    detail: "grid and list are a pair for a gallery or table view switcher.",
    bindings: ["angular"],
  },
  {
    version: "14.8.0",
    date: "2026-12-14",
    kind: "fixed",
    title: "Popover inside a Sheet or Dialog: screen readers can reach it",
    detail: "An open Sheet or Dialog hid everything added to the page after it, and a popover opened inside one was added after it. Its whole panel was hidden from screen readers. It is not hidden now.",
    bindings: ["solid"],
  },
  {
    version: "14.8.0",
    date: "2026-12-14",
    kind: "new",
    title: "Icons: key, grid, list and image",
    detail: "grid and list are a pair for a gallery or table view switcher.",
    bindings: ["solid"],
  },
  {
    version: "14.7.0",
    date: "2026-12-12",
    kind: "new",
    title: "Calendar and date pickers: month and year selects",
    detail: "A dropdown caption puts a month and a year select in the header, so a date of birth is two picks. startMonth and endMonth limit how far the arrows, keys and selects can go.",
    bindings: ["react", "vanilla", "web-components", "angular"],
  },
  {
    version: "14.7.0",
    date: "2026-12-12",
    kind: "new",
    title: "Calendar and date pickers: month and year selects",
    detail: "captionLayout=\"dropdown\" puts a month and a year select in the header, so a date of birth is two picks. startMonth and endMonth limit how far the arrows, keys and selects can go.",
    bindings: ["solid"],
  },
  {
    version: "14.6.1",
    date: "2026-12-10",
    kind: "fixed",
    title: "Toast and Alert: close button hover",
    detail: "Hovering a close or dismiss button filled it with solid text colour and hid the X. It now gets a light tint. The toast action button's border is light again too.",
    bindings: ["react", "vanilla", "web-components", "angular"],
  },
  {
    version: "14.6.1",
    date: "2026-12-10",
    kind: "fixed",
    title: "Toast and Alert: close button hover",
    detail: "Hovering the close button filled it with solid text colour and hid the X. It now gets a light tint and the X stays visible.",
    bindings: ["solid"],
  },
  {
    version: "14.6.0",
    date: "2026-12-10",
    kind: "new",
    title: "MultiCombobox: search a server as you type",
    detail: "onSearch and debounceMs, as in Combobox. Chips keep their labels and selections when the result page changes. Also maxDisplayed (\"+N more\") and showClearAll.",
    bindings: ["solid"],
  },
  {
    version: "14.6.0",
    date: "2026-12-10",
    kind: "new",
    title: "NotificationsInbox: align",
    detail: "Line the panel up with the bell's start, centre or end. align=\"end\" keeps a bell at the right edge of a header from opening off the page.",
    bindings: ["solid"],
  },
  {
    version: "14.6.0",
    date: "2026-12-10",
    kind: "improved",
    title: "Agent guide: five bindings, five themes",
    detail: "AGENTS.md and the bundled skill now list Angular and the blue theme, which they had left out.",
  },
  {
    version: "14.5.0",
    date: "2026-12-10",
    kind: "fixed",
    title: "ObjectPage: jumping to a section reports only that section",
    detail: "On a busy page the anchor bar flickered through every section a jump passed, and onSelectedSectionChange fired for them. It now waits until the scroll arrives.",
  },
  {
    version: "14.5.0",
    date: "2026-12-10",
    kind: "new",
    title: "Icon: user, one person",
    detail: "Next to users, for lists that mix people and groups: <Icon name=\"user\" />.",
  },
  {
    version: "14.5.0",
    date: "2026-12-10",
    kind: "fixed",
    title: "AlertDialogCancel and AlertDialogAction are named by their text",
    detail: "A \"Cancel\" button was announced as \"Dismiss\". Pass aria-label only if you want a different name.",
    bindings: ["solid"],
  },
  {
    version: "14.4.0",
    date: "2026-12-09",
    kind: "new",
    title: "zen-ui for Angular: the first release",
    detail: "Every component, native Angular 22 (standalone, signals, zoneless), on Angular and its CDK only. npm i @algorisys/zen-ui-angular.",
    bindings: ["angular"],
  },
  {
    version: "14.4.0",
    date: "2026-12-09",
    kind: "new",
    title: "A fifth binding: Angular",
    detail: "@algorisys/zen-ui-angular ships at this version. Nothing in this package's code changed.",
    bindings: ["solid", "react", "vanilla", "web-components"],
  },
  {
    version: "14.4.0",
    date: "2026-12-09",
    kind: "improved",
    title: "Commercial licences: ask through algorisys.com/contact",
    detail: "The contact form is the first way to ask; email still works. See COMMERCIAL.md.",
  },
  {
    version: "14.3.0",
    date: "2026-12-09",
    kind: "new",
    title: "ColumnMapper: make a new field from any column",
    detail: "With allowNewFields, each column's select offers \"New field: <header>\". isNewFieldTarget() tells those targets from your own fields.",
  },
  {
    version: "14.3.0",
    date: "2026-12-09",
    kind: "fixed",
    title: "ColumnMapper: two columns with the same header no longer clash",
    detail: "The second \"Qty\" is keyed Qty#2 and maps, validates and previews on its own. Files without repeated headers map as before.",
  },
  {
    version: "14.3.0",
    date: "2026-12-09",
    kind: "fixed",
    title: "DataTable: a data change redraws only the rows that changed",
    detail: "Editing one cell used to rebuild every visible row, losing focus and any open menu inside them.",
    bindings: ["solid"],
  },
  {
    version: "14.3.0",
    date: "2026-12-09",
    kind: "fixed",
    title: "DataTable: key presses no longer leak reactive computations",
    detail: "Each key press logged a createRoot warning and left a computation that was never cleaned up.",
    bindings: ["solid"],
  },
  {
    version: "14.2.4",
    date: "2026-12-07",
    kind: "improved",
    title: "DataTable: row dragging no longer switches off keyboard and cell navigation",
    detail: "With enableRowOrdering, enableCellNavigation and enableKeyboardNavigation now work as described: Tab stops on the active row or cell, typing edits, Delete clears the selected cells. Drop the navigation prop to keep the old behaviour.",
    bindings: ["solid", "react"],
  },
  {
    version: "14.2.4",
    date: "2026-12-07",
    kind: "fixed",
    title: "DataTable: the right-click menu opens on tables whose rows can be dragged",
    detail: "With enableRowOrdering, contextMenu opened the browser's own menu instead of yours.",
    bindings: ["solid", "react"],
  },
  {
    version: "14.2.4",
    date: "2026-12-07",
    kind: "fixed",
    title: "DataTable: double-click editing works with cell navigation",
    detail: "With enableCellNavigation, a double-click opened the editor and closed it again at once.",
    bindings: ["solid"],
  },
  {
    version: "14.2.4",
    date: "2026-12-07",
    kind: "fixed",
    title: "DataTable: header menus stay open when the data changes",
    detail: "A prop computed from your data redrew every header on each change, closing any menu open in one.",
    bindings: ["solid"],
  },
  {
    version: "14.2.4",
    date: "2026-12-07",
    kind: "improved",
    title: "Version bump only: nothing in this package changed",
    detail: "All four zen-ui packages share one version. This release fixes the Solid and React DataTable; this one never had those bugs.",
    bindings: ["vanilla", "web-components"],
  },
  {
    version: "14.2.3",
    date: "2026-12-05",
    kind: "fixed",
    title: "React and Solid no longer install packages they never use",
    detail: "Five unused dependencies are gone from React and three from Solid. If your app imports one of them, make sure it is in your own package.json.",
    bindings: ["solid", "react"],
  },
  {
    version: "14.2.3",
    date: "2026-12-05",
    kind: "improved",
    title: "Version bump only: nothing in this package changed",
    detail: "All four zen-ui packages share one version. This release removes unused dependencies from the React and Solid packages; this one had none.",
    bindings: ["vanilla"],
  },
  {
    version: "14.2.3",
    date: "2026-12-05",
    kind: "improved",
    title: "Version bump only: nothing in this package changed",
    detail: "All four zen-ui packages share one version. This release removes unused dependencies from the React and Solid packages; this one had none.",
    bindings: ["web-components"],
  },
  {
    version: "14.2.2",
    date: "2026-12-05",
    kind: "fixed",
    title: "The preflight import type-checks, and the unused uuid dependency is gone",
    detail: "import \".../preflight\" no longer fails with TS2307 under noUncheckedSideEffectImports. React and Solid no longer depend on uuid@^9, which they never imported and npm audit flags.",
    bindings: ["solid", "react", "vanilla", "web-components"],
  },
  {
    version: "14.2.1",
    date: "2026-12-03",
    kind: "fixed",
    title: "NumberField lets you type a number below its minimum on the way to a valid one",
    detail: "With a minimum of 70, typing \"18\" used to turn the \"1\" into 70 straight away. The field now keeps what you type and corrects it when you leave the field or press Enter.",
    bindings: ["solid", "react", "vanilla", "web-components"],
  },
  {
    version: "14.2.0",
    date: "2026-12-02",
    kind: "improved",
    title: "Every toast has a close button",
    detail: "A toast closes when you click its ✕, including loading toasts, which used to stay on screen until their work finished.",
    bindings: ["solid"],
  },
  {
    version: "14.2.0",
    date: "2026-12-02",
    kind: "improved",
    title: "All four zen-ui packages now share one version",
    detail: "Solid, React, vanilla and web components are all 14.2.0, so matching packages have matching numbers. The jump is a number only.",
    bindings: ["solid"],
  },
  {
    version: "14.2.0",
    date: "2026-12-02",
    kind: "improved",
    title: "All four zen-ui packages now share one version",
    detail: "Solid, React, vanilla and web components are all 14.2.0, so matching packages have matching numbers. The jump is a number only.",
    bindings: ["react"],
  },
  {
    version: "14.2.0",
    date: "2026-12-02",
    kind: "improved",
    title: "All four zen-ui packages now share one version",
    detail: "Solid, React, vanilla and web components are all 14.2.0, so matching packages have matching numbers. The jump is a number only.",
    bindings: ["vanilla"],
  },
  {
    version: "14.2.0",
    date: "2026-12-02",
    kind: "improved",
    title: "All four zen-ui packages now share one version",
    detail: "Solid, React, vanilla and web components are all 14.2.0, so matching packages have matching numbers. The jump is a number only.",
    bindings: ["web-components"],
  },
  {
    version: "13.12.0",
    date: "2026-12-02",
    kind: "new",
    title: "EventCalendar changes say how they were made",
    detail: "Each change carries source: \"pointer\" for a drag, \"keyboard\" for Alt+arrows, so you can confirm one and not the other.",
    bindings: ["solid"],
  },
  {
    version: "14.1.0",
    date: "2026-12-02",
    kind: "new",
    title: "EventCalendar changes say how they were made",
    detail: "Each change carries source: \"pointer\" for a drag, \"keyboard\" for Alt+arrows, so you can confirm one and not the other.",
    bindings: ["react"],
  },
  {
    version: "13.12.0",
    date: "2026-12-02",
    kind: "new",
    title: "EventCalendar changes say how they were made",
    detail: "Each change carries source: \"pointer\" for a drag, \"keyboard\" for Alt+arrows, so you can confirm one and not the other.",
    bindings: ["vanilla"],
  },
  {
    version: "13.13.0",
    date: "2026-12-02",
    kind: "new",
    title: "EventCalendar changes say how they were made",
    detail: "Each change carries source: \"pointer\" for a drag, \"keyboard\" for Alt+arrows, so you can confirm one and not the other.",
    bindings: ["web-components"],
  },
  {
    version: "13.11.3",
    date: "2026-12-01",
    kind: "fixed",
    title: "Calendars follow a keyboard move only once applied",
    detail: "A refused or cancelled Alt+arrow move at the edge of the week no longer moves the view; an applied one still follows.",
    bindings: ["solid"],
  },
  {
    version: "14.0.2",
    date: "2026-12-01",
    kind: "fixed",
    title: "Calendars follow a keyboard move only once applied",
    detail: "A refused or cancelled Alt+arrow move at the edge of the week no longer moves the view; an applied one still follows.",
    bindings: ["react"],
  },
  {
    version: "13.11.2",
    date: "2026-12-01",
    kind: "fixed",
    title: "Calendars follow a keyboard move only once applied",
    detail: "A refused or cancelled Alt+arrow move at the edge of the week no longer moves the view; an applied one still follows.",
    bindings: ["vanilla"],
  },
  {
    version: "13.12.2",
    date: "2026-12-01",
    kind: "fixed",
    title: "Calendars follow a keyboard move only once applied",
    detail: "A refused or cancelled Alt+arrow move at the edge of the week no longer moves the view; an applied one still follows.",
    bindings: ["web-components"],
  },
  {
    version: "13.11.2",
    date: "2026-12-01",
    kind: "fixed",
    title: "PlanningCalendar keeps your controls when empty",
    detail: "With toolbarActions, the toolbar stays when there are no rows, so a Group by switch that emptied the calendar can bring the rows back.",
    bindings: ["solid"],
  },
  {
    version: "14.0.1",
    date: "2026-12-01",
    kind: "fixed",
    title: "PlanningCalendar keeps your controls when empty",
    detail: "With toolbarActions, the toolbar stays when there are no rows, so a Group by switch that emptied the calendar can bring the rows back.",
    bindings: ["react"],
  },
  {
    version: "13.11.1",
    date: "2026-12-01",
    kind: "fixed",
    title: "PlanningCalendar keeps your controls when empty",
    detail: "With toolbarActions, the toolbar stays when there are no rows, so a Group by switch that emptied the calendar can bring the rows back.",
    bindings: ["vanilla"],
  },
  {
    version: "13.12.1",
    date: "2026-12-01",
    kind: "fixed",
    title: "PlanningCalendar keeps your controls when empty",
    detail: "With toolbarActions, the toolbar stays when there are no rows, so a Group by switch that emptied the calendar can bring the rows back.",
    bindings: ["web-components"],
  },
  {
    version: "13.11.1",
    date: "2026-12-01",
    kind: "fixed",
    title: "Apps build without leaflet installed",
    detail: "leaflet is declared as an optional peer, so a Vite app that never uses Map no longer fails to build; remove any external workaround.",
    bindings: ["solid"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar reschedules",
    detail: "Drag a block along its row, long-press on touch, or Alt+arrow keys; the calendar proposes the move and you apply it. Optionally across rows.",
    bindings: ["vanilla"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar fits your app",
    detail: "toolbarActions, renderAppointment, appointmentClass, busy appointments, working hours in the day view, and the week's first day.",
    bindings: ["vanilla"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "EventCalendar events can be links",
    detail: "An event with href renders as a link, so middle-click and open in new tab work.",
    bindings: ["vanilla"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "DataTable's Columns menu stays open",
    detail: "With pinning on, Show column and the pin choice no longer close the menu.",
    bindings: ["vanilla"],
  },
  {
    version: "13.12.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "EventCalendar no longer crashes when you listen",
    detail: "Events given as a JSON attribute broke on the first zen-event-change listener; dates are now converted on every update.",
    bindings: ["web-components"],
  },
  {
    version: "13.12.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar reschedules",
    detail: "Drag a block along its row, long-press on touch, or Alt+arrow keys; the calendar proposes the move and you apply it. Optionally across rows.",
    bindings: ["web-components"],
  },
  {
    version: "13.12.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar fits your app",
    detail: "toolbarActions, renderAppointment, appointmentClass, busy appointments, working hours in the day view, and the week's first day.",
    bindings: ["web-components"],
  },
  {
    version: "13.12.0",
    date: "2026-12-01",
    kind: "new",
    title: "EventCalendar events can be links",
    detail: "An event with href renders as a link, so middle-click and open in new tab work.",
    bindings: ["web-components"],
  },
  {
    version: "13.12.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "DataTable's Columns menu stays open",
    detail: "With pinning on, Show column and the pin choice no longer close the menu.",
    bindings: ["web-components"],
  },
  {
    version: "14.0.0",
    date: "2026-12-01",
    kind: "breaking",
    title: "RichText uses the free jodit, not Jodit PRO",
    detail: "npm uninstall jodit-pro-react && npm install jodit, and import jodit/es2021/jodit.min.css once. Same props; about 20 fewer toolbar buttons.",
    bindings: ["react"],
  },
  {
    version: "14.0.0",
    date: "2026-12-01",
    kind: "breaking",
    title: "KaTeX is no longer bundled",
    detail: "Apps using RichText math or renderMath install katex themselves; it was always a declared peer.",
    bindings: ["react"],
  },
  {
    version: "14.0.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar reschedules",
    detail: "Drag a block along its row, long-press on touch, or Alt+arrow keys; the calendar proposes the move and you apply it. Optionally across rows.",
    bindings: ["react"],
  },
  {
    version: "14.0.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar fits your app",
    detail: "toolbarActions, renderAppointment, appointmentClassName, busy appointments, working hours in the day view, and the week's first day.",
    bindings: ["react"],
  },
  {
    version: "14.0.0",
    date: "2026-12-01",
    kind: "new",
    title: "EventCalendar events can be links",
    detail: "An event with href renders as a link, so middle-click and open in new tab work.",
    bindings: ["react"],
  },
  {
    version: "14.0.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "DataTable's Columns menu stays open",
    detail: "Toggle several columns, or set a pin, in one visit; it used to close after every choice.",
    bindings: ["react"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar reschedules",
    detail: "Drag a block along its row, long-press on touch, or Alt+arrow keys; the calendar proposes the move and you apply it. Optionally across rows.",
    bindings: ["solid"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "PlanningCalendar fits your app",
    detail: "toolbarActions, renderAppointment, appointmentClassName, busy appointments, working hours in the day view, and the week's first day.",
    bindings: ["solid"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "EventCalendar events can be links",
    detail: "An event with href renders as a link, so middle-click and open in new tab work.",
    bindings: ["solid"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "PlanningCalendar keeps keyboard focus",
    detail: "Focus was lost whenever rows changed, for example when another appointment's save came back.",
    bindings: ["solid"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "Import one element at a time",
    detail: "import \"@algorisys/zen-ui-web-components/elements/button\" registers <zen-button> alone, about 34 kB instead of 1.4 MB for every element.",
    bindings: ["web-components"],
  },
  {
    version: "13.11.0",
    date: "2026-12-01",
    kind: "new",
    title: "Web components on npm",
    detail: "npm i @algorisys/zen-ui-web-components, like the other three bindings.",
    bindings: ["web-components"],
  },
  {
    version: "13.10.1",
    date: "2026-12-01",
    kind: "improved",
    title: "Smaller bundles without the calendar",
    detail: "The calendar's and the pickers' words now load only with those components, instead of with every component that shows text.",
    bindings: ["solid"],
  },
  {
    version: "13.10.1",
    date: "2026-12-01",
    kind: "improved",
    title: "Smaller bundles without the calendar",
    detail: "The calendar's and the pickers' words now load only with those components, instead of with every component that shows text.",
    bindings: ["react"],
  },
  {
    version: "13.10.1",
    date: "2026-12-01",
    kind: "improved",
    title: "Smaller bundles without the calendar",
    detail: "The calendar's and the pickers' words now load only with those components, instead of with every component that shows text.",
    bindings: ["vanilla"],
  },
  {
    version: "13.10.1",
    date: "2026-12-01",
    kind: "improved",
    title: "Smaller bundles without the calendar",
    detail: "The calendar's and the pickers' words now load only with those components, instead of with every component that shows text.",
    bindings: ["web-components"],
  },
  {
    version: "13.10.0",
    date: "2026-12-01",
    kind: "new",
    title: "Drag calendar events by touch",
    detail:
      "Press and hold an event to move or resize it, or hold empty time to create one. A quick swipe still scrolls.",
    bindings: ["react"],
  },
  {
    version: "13.10.0",
    date: "2026-12-01",
    kind: "new",
    title: "RecurrencePicker and ReminderPicker",
    detail:
      "Form fields for how an event repeats and when to be reminded. A repeat rule the picker cannot show is kept as it is, never rewritten.",
    bindings: ["react"],
  },
  {
    version: "13.10.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "Month cells show an event's title again",
    detail: "In a narrow month cell a timed event showed only its time. The time now gives way first.",
    bindings: ["react"],
  },
  {
    version: "13.10.0",
    date: "2026-12-01",
    kind: "new",
    title: "Drag calendar events by touch",
    detail: "Press and hold an event to move or resize it, or hold empty time to create one. A quick swipe still scrolls.",
    bindings: ["web-components"],
  },
  {
    version: "13.10.0",
    date: "2026-12-01",
    kind: "new",
    title: "<zen-recurrence-picker> and <zen-reminder-picker>",
    detail:
      "Form fields for how an event repeats and when to be reminded. A repeat rule the picker cannot show is kept as it is, never rewritten.",
    bindings: ["web-components"],
  },
  {
    version: "13.10.0",
    date: "2026-12-01",
    kind: "fixed",
    title: "Radio groups show only the chosen option's dot",
    detail:
      "Without the optional preflight reset, every option in a radio group showed a dot. The chosen value was always right; now it also looks right.",
    bindings: ["web-components"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "new",
    title: "Drag calendar events by touch",
    detail:
      "Press and hold an event to move or resize it, or hold empty time to create one. A quick swipe still scrolls.",
    bindings: ["vanilla"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "new",
    title: "RecurrencePicker and ReminderPicker",
    detail:
      "Form fields for how an event repeats and when to be reminded. A repeat rule the picker cannot show is kept as it is, never rewritten.",
    bindings: ["vanilla"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "fixed",
    title: "Month cells show an event's title again",
    detail: "In a narrow month cell a timed event showed only its time. The time now gives way first.",
    bindings: ["vanilla"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "fixed",
    title: "RadioGroup shows only the chosen option's dot",
    detail:
      "Without the optional preflight reset, every option in a radio group showed a dot. The chosen value was always right; now it also looks right.",
    bindings: ["vanilla"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "new",
    title: "Drag calendar events by touch",
    detail:
      "Press and hold an event to move or resize it, or hold empty time to create one. A quick swipe still scrolls.",
    bindings: ["solid"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "new",
    title: "RecurrencePicker and ReminderPicker",
    detail:
      "Form fields for how an event repeats and when to be reminded. A repeat rule the picker cannot show is kept as it is, never rewritten.",
    bindings: ["solid"],
  },
  {
    version: "13.10.0",
    date: "2026-11-30",
    kind: "fixed",
    title: "Month cells show an event's title again",
    detail: "In a narrow month cell a timed event showed only its time. The time now gives way first.",
    bindings: ["solid"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "<zen-event-calendar>: month, week, day and agenda",
    detail:
      "A calendar for one person or one team. Drag to move or resize, drag across empty time to create, all from the keyboard too. It fires events with what changed and you decide whether to save it.",
    bindings: ["web-components"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "Recurring events with expandRecurrence",
    detail:
      "Store an iCalendar repeat rule such as every weekday, the second Tuesday or the last day of the month, and expand it for the dates on screen. Times stay put when the clocks change.",
    bindings: ["web-components"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "fixed",
    title: "KaTeX 0.18.2 and later can be installed beside zen-ui",
    detail:
      "The maths rendering in RichText asked for KaTeX 0.16, whose versions before 0.18.2 have a prototype-pollution flaw. Any KaTeX from 0.16 to 0.19 is accepted now.",
    bindings: ["web-components"],
  },
  {
    version: "13.9.1",
    date: "2026-11-30",
    kind: "fixed",
    title: "EventCalendar opens on the working morning again",
    detail:
      "A calendar built before it was added to the page opened its week and day views at midnight, and stayed there after every update. It opens at 08:00 (scrollToHour) now.",
    bindings: ["vanilla"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "EventCalendar: month, week, day and agenda",
    detail:
      "A calendar for one person or one team. Drag to move or resize, drag across empty time to create, all from the keyboard too. It tells you what changed and you decide whether to save it.",
    bindings: ["vanilla"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "Recurring events with expandRecurrence",
    detail:
      "Store an iCalendar repeat rule such as every weekday, the second Tuesday or the last day of the month, and expand it for the dates on screen. Times stay put when the clocks change.",
    bindings: ["vanilla"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "EventCalendar: month, week, day and agenda",
    detail:
      "A calendar for one person or one team. Drag to move or resize, drag across empty time to create, all from the keyboard too. It tells you what changed and you decide whether to save it.",
    bindings: ["react"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "Recurring events with expandRecurrence",
    detail:
      "Store an iCalendar repeat rule such as every weekday, the second Tuesday or the last day of the month, and expand it for the dates on screen. Times stay put when the clocks change.",
    bindings: ["react"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "EventCalendar: month, week, day and agenda",
    detail:
      "A calendar for one person or one team. Drag to move or resize, drag across empty time to create, all from the keyboard too. It tells you what changed and you decide whether to save it.",
    bindings: ["solid"],
  },
  {
    version: "13.9.0",
    date: "2026-11-30",
    kind: "new",
    title: "Recurring events with expandRecurrence",
    detail:
      "Store an iCalendar repeat rule such as every weekday, the second Tuesday or the last day of the month, and expand it for the dates on screen. Times stay put when the clocks change.",
    bindings: ["solid"],
  },
  {
    version: "13.8.2",
    date: "2026-11-27",
    kind: "new",
    title: "Install from npm",
    detail:
      "npm i @algorisys/zen-ui-vanilla — no tarball URL, no registry setup. zen-ui is in beta: pin an exact version.",
    bindings: ["vanilla"],
  },
  {
    version: "13.8.2",
    date: "2026-11-27",
    kind: "fixed",
    title: "KaTeX 0.18.2 and later can be installed beside zen-ui",
    detail:
      "The maths rendering in RichText asked for KaTeX 0.16, whose versions before 0.18.2 have a prototype-pollution flaw. Any KaTeX from 0.16 to 0.19 is accepted now.",
    bindings: ["vanilla"],
  },
  {
    version: "13.8.2",
    date: "2026-11-27",
    kind: "improved",
    title: "The npm page links to this demo site",
    detail:
      "The package's homepage used to be the GitHub repository. It is the live demo now, and the README starts with a link to it.",
    bindings: ["vanilla"],
  },
  {
    version: "13.8.2",
    date: "2026-11-27",
    kind: "fixed",
    title: "KaTeX 0.18.2 and later can be installed beside zen-ui",
    detail:
      "The maths rendering in RichText asked for KaTeX 0.16, whose versions before 0.18.2 have a prototype-pollution flaw. Any KaTeX from 0.16 to 0.19 is accepted now.",
    bindings: ["react"],
  },
  {
    version: "13.8.2",
    date: "2026-11-27",
    kind: "improved",
    title: "The npm page links to this demo site",
    detail:
      "Homepage on npm used to open the GitHub repository. It opens the live demo now, and the README starts with a link to it.",
    bindings: ["react"],
  },
  {
    version: "13.8.3",
    date: "2026-11-27",
    kind: "improved",
    title: "The npm page links to this demo site",
    detail:
      "Homepage on npm used to open the GitHub repository. It opens the live demo now, and the README starts with a link to it.",
    bindings: ["solid"],
  },
  {
    version: "13.8.2",
    date: "2026-11-26",
    kind: "fixed",
    title: "KaTeX 0.18.2 and later can be installed beside zen-ui",
    detail:
      "The maths rendering in RichText asked for KaTeX 0.16, whose versions before 0.18.2 have a prototype-pollution flaw. Any KaTeX from 0.16 to 0.19 is accepted now.",
    bindings: ["solid"],
  },
  {
    version: "13.8.1",
    date: "2026-11-26",
    kind: "new",
    title: "Install from npm",
    detail:
      "npm i @algorisys/zen-ui-solid or npm i @algorisys/zen-ui-react — no tarball URL, no registry setup. zen-ui is in beta: pin an exact version.",
    bindings: ["solid", "react"],
  },
  {
    version: "13.8.1",
    date: "2026-11-26",
    kind: "fixed",
    title: "Screen readers now announce a checkbox, switch or radio by the aria-label you give it",
    detail:
      "The label landed on a wrapper around the control, so a screen reader announced an unnamed checkbox — every aria-labelled row checkbox in a table read that way. It now names the control itself. A visible label and <label for> keep working.",
    bindings: ["solid", "web-components"],
  },
  {
    version: "13.8.1",
    date: "2026-11-26",
    kind: "fixed",
    title: "Screen readers now announce a slider by the aria-label you give it",
    detail:
      "The label named the slider's container, not the thumb a screen reader lands on. Each thumb carries it now, both thumbs of a range slider included.",
  },
  {
    version: "13.8.1",
    date: "2026-11-26",
    kind: "fixed",
    title: "<zen-*> elements now work in a bundled app",
    detail:
      "Importing the package from Vite, Rollup or webpack registered no elements at all — the bundler dropped the whole package — so every <zen-*> tag rendered as an empty unknown element. Script-tag and demo use were never affected.",
    bindings: ["web-components"],
  },
  {
    version: "13.8.0",
    date: "2026-11-25",
    kind: "new",
    title: "Gantt milestones show when they were actually reached",
    detail: "Give a milestone actualEnd and a small diamond marks the date it was reached beneath the planned one. It counts as complete, and the variance shows how late it was.",
  },
  {
    version: "13.7.0",
    date: "2026-11-25",
    kind: "new",
    title: "Select and Toast are written the same way in every binding",
    detail: "<Select options> and toast(\"Saved\"), toast.success, toast.loading and toast.promise now work in React, vanilla and web components as they do in Solid. The old forms keep working.",
  },
  {
    version: "13.7.0",
    date: "2026-11-25",
    kind: "new",
    title: "Gantt can make the actual bar the main one",
    detail: "actualLayout=\"primary\" draws when the work really ran as the main bar, with the status and the arrows, and the plan as a dashed outline beneath.",
  },
  {
    version: "13.6.0",
    date: "2026-11-25",
    kind: "new",
    title: "Gantt shows the plan and what actually happened",
    detail: "Give a task actualStart and actualEnd and a second bar shows when the work really ran. Late starts, overruns and work that never started are visible at a glance.",
  },
  {
    version: "13.6.0",
    date: "2026-11-25",
    kind: "new",
    title: "Gantt bar labels, your own statuses and a legend",
    detail: "Put text on the bars, show progress on the actual bar, colour statuses like On hold your own way, add a key, and show the month in weeks.",
  },
  {
    version: "13.5.1",
    date: "2026-11-25",
    kind: "fixed",
    title: "Solid dropdown lists sit flush with their panel",
    detail: "Select, Combobox and MultiCombobox lists in Solid were pushed about 40px in from the left, with empty space above and below. That space is gone.",
  },
  {
    version: "13.5.0",
    date: "2026-11-20",
    kind: "improved",
    title: "The schedules' sideways scrollbar stays under the timeline",
    detail: "On Gantt and ProductionSchedule the horizontal scrollbar now starts where the frozen columns end, instead of running under them.",
  },
  {
    version: "13.5.0",
    date: "2026-11-20",
    kind: "fixed",
    title: "Dependency lines no longer cross the frozen columns",
    detail: "Scrolled sideways, a Gantt arrow running along a row boundary showed through the task columns. It now stays under them.",
  },
  {
    version: "13.4.1",
    date: "2026-11-19",
    kind: "fixed",
    title: "barAccent marks Gantt milestones",
    detail: "A milestone now shows your accent colour as a border inside its diamond, as a bar shows it as a stripe.",
  },
  {
    version: "13.4.0",
    date: "2026-11-18",
    kind: "new",
    title: "Gantt milestones",
    detail: "Mark a task milestone: true and it is drawn as a diamond on its date, coloured by status, with dependency arrows meeting its points.",
  },
  {
    version: "13.3.0",
    date: "2026-11-18",
    kind: "new",
    title: "The four bindings behave alike",
    detail: "Every option one binding lacked was added: CodeEditor loading/loaderConfig, RichText math/onImageUpload, PivotFilterMenu sorting, TreeTable controlled state. Every binding's demo has the same pages at the same addresses.",
  },
  {
    version: "13.3.0",
    date: "2026-11-18",
    kind: "fixed",
    title: "Rich text: React image uploads, and Solid and vanilla's full editor",
    detail: "React's onImageUpload never ran. Solid and vanilla editors lacked most of the toolbar, and vanilla's showed an empty box.",
  },
  {
    version: "13.3.0",
    date: "2026-11-18",
    kind: "fixed",
    title: "Date-range Clear, filter-bar dropdowns, web-component popovers",
    detail: "Date ranges clear every time; a Combobox or Select in a filter bar reopens; a popover on a zen trigger opens under it, not in the corner; vanilla's style option applies.",
  },
  {
    version: "13.2.1",
    date: "2026-11-18",
    kind: "improved",
    title: "Demo pages reorganised; nothing changes for your app",
    detail: "Each binding's demo pages moved to src/demos/, one lowercase file per component. The published packages never contained them.",
  },
  {
    version: "13.2.0",
    date: "2026-11-18",
    kind: "new",
    title: "One continuous, scrolling timeline for Gantt and ProductionSchedule",
    detail: "continuous turns the whole plan into one timeline you scroll sideways; Day, Week and Month set the zoom, and no bar is cut off at a week's edge.",
  },
  {
    version: "13.1.0",
    date: "2026-11-18",
    kind: "new",
    title: "A date row above the Gantt and ProductionSchedule timeline",
    detail: "headerGroups names the date, month or year above the columns and keeps it in view while you scroll sideways, so you can follow an order across weeks.",
  },
  {
    version: "13.1.0",
    date: "2026-11-18",
    kind: "fixed",
    title: "Day view on the days the clocks change",
    detail: "It showed an hour belonging to the next day and labelled the hours after the change an hour off. It now follows the wall clock: 23 or 25 hours.",
  },
  {
    version: "13.0.0",
    date: "2026-11-18",
    kind: "breaking",
    title: "An opacity modifier on a zen colour now fades",
    detail: "A muted background \"at 40%\" is really 40% now; it used to render solid. zen-ui's components look the same. If your app generates zen- classes with the preset and wrote one, drop the modifier to keep the solid look.",
  },
  {
    version: "12.15.1",
    date: "2026-11-17",
    kind: "fixed",
    title: "Removed opacity classes that never worked; nothing you see changes",
    detail: "A muted background \"at 40%\" and the like rendered solid all along: zen colours are CSS variables, which the generator cannot fade. Use color-mix for real translucency.",
  },
  {
    version: "12.15.0",
    date: "2026-11-17",
    kind: "new",
    title: "Colour Gantt and ProductionSchedule by your own data, in every binding",
    detail: "barAccent and dependencyStyle reach React, vanilla and web components (as element properties there), with the see-through weekend shading on tinted rows. Solid had them in 12.14.0.",
  },
  {
    version: "12.14.0",
    date: "2026-11-17",
    kind: "new",
    title: "Solid: colour Gantt and ProductionSchedule by your own data",
    detail: "barAccent draws a stripe in your colour (a shift, a line) without hiding the on-time / delayed fill; a dependency's kind plus dependencyStyle gives each kind of link its own colour and dash. React, vanilla and web components follow next release.",
  },
  {
    version: "12.14.0",
    date: "2026-11-17",
    kind: "fixed",
    title: "Solid: a row tint no longer stops at weekends and today",
    detail: "The shading of those columns was drawn solid over a rowClassName band. Rows without a tint look exactly as before.",
  },
  {
    version: "12.13.0",
    date: "2026-11-17",
    kind: "new",
    title: "Compact and touch density for schedules, calendar, sheet and tree",
    detail: "density=\"touch\" gives 48px rows, appointments, cells and tree rows for shop-floor tablets; compact fits more on screen. Opt-in per component: data-density does not change them.",
  },
  {
    version: "12.13.0",
    date: "2026-11-17",
    kind: "new",
    title: "Header styling for schedules and pivots, and a pivot you can unfreeze",
    detail: "headerClassName on Gantt and ProductionSchedule; headerClassName and rowHeaderClassName on PivotGrid, with stickyHeader and stickyRowHeaders to let its headers scroll away.",
  },
  {
    version: "12.13.0",
    date: "2026-11-17",
    kind: "fixed",
    title: "Vanilla: pinning in the older virtualized table, and a footer in line",
    detail: "Pinned columns now stick in enableVirtualization's grid, whose header now scrolls with its rows; a footer without totals no longer sits one column out with row selection.",
  },
  {
    version: "12.12.0",
    date: "2026-11-16",
    kind: "new",
    title: "Frozen rows, pivot totals and styling hooks in React, vanilla and web components",
    detail: "12.11.0's Solid options, with the same names: DataTable row pinning and stickyFooter, column and cell classes, PivotGrid totals and height, and schedule row height, chart height and row and bar classes.",
  },
  {
    version: "12.12.0",
    date: "2026-11-16",
    kind: "fixed",
    title: "Pinned columns and pivots read right to left everywhere",
    detail: "React and vanilla now pin to the start edge in RTL and draw a pivot past its first screen there; React's Columns menu pins from the keyboard, and its pinned totals stay with their column.",
  },
  {
    version: "12.11.0",
    date: "2026-11-16",
    kind: "new",
    title: "Frozen rows, pivot totals, and styling by column, row and cell (Solid)",
    detail: "DataTable pins rows and keeps a footer in view; a column's className can style one cell at a time; PivotGrid draws grand totals; schedules take a row height, a chart height and row and bar classes. The other bindings follow next release.",
  },
  {
    version: "12.11.0",
    date: "2026-11-16",
    kind: "fixed",
    title: "Pinned columns and pivots read right to left (Solid)",
    detail: "Pinned columns stick to the start edge in RTL pages, a pivot draws past its first screen there, a pinned column's total stays with it, and the Columns menu pins from the keyboard.",
  },
  {
    version: "12.11.0",
    date: "2026-11-16",
    kind: "new",
    title: "StatusBar in React, vanilla and web components",
    detail: "The same props as Solid's; <zen-status-bar> for web components.",
  },
  {
    version: "12.10.0",
    date: "2026-11-16",
    kind: "new",
    title: "StatusBar, in Solid first",
    detail: "The strip along the bottom of an app: text and buttons on two sides, coloured chips for problems, and the least important items giving way first when it is narrow. React, vanilla and web components follow in the next release.",
  },
  {
    version: "12.9.0",
    date: "2026-11-13",
    kind: "new",
    title: "Shop-floor components, in every binding",
    detail: "StatePill, OeeGauge, StateTimeline, AndonBoard, ReasonCodePicker, ScanInput, ProductionProgress, MeasurementInput, StepRunner, LiveIndicator, ShiftNavigator, PlannedVsActual, RateBars, LineCard, CapacityHeatmap, ColumnMapper, GenealogyGraph and RoutingGraph — a manufacturing screen's parts, over one shared core.",
  },
  {
    version: "12.9.0",
    date: "2026-11-13",
    kind: "new",
    title: "Drag work from a backlog onto the schedule; late jobs flagged",
    detail: "ScheduleBacklog and ProductionSchedule's onPlace propose a placement and never apply it, so undo stays yours. An operation with a due date shows when it ends late.",
  },
  {
    version: "12.9.0",
    date: "2026-11-13",
    kind: "new",
    title: "Touch density, Pareto charts, sidebar headings and a current-page mark",
    detail: "data-density=\"touch\" takes controls to 48px for tablets; AnalyticChart draws pareto; SidebarMenuSubLabel heads rows inside a group, and --zen-sidebar-guide-current marks the current page.",
  },
  {
    version: "12.9.0",
    date: "2026-11-13",
    kind: "fixed",
    title: "Outlines that never drew now do",
    detail: "DataTable's selected row and focused cell, SpreadsheetGrid's selected cell and MediaTimeline's focus ring were meant to be outlined and were not.",
  },
  {
    version: "12.9.0",
    date: "2026-11-13",
    kind: "fixed",
    title: "Solid Sidebar: closing a group no longer leaks memory",
    detail: "Each close left its list in memory, and collapsing to the rail no longer closes groups your app controls.",
  },
  {
    version: "12.8.4",
    date: "2026-11-09",
    kind: "fixed",
    title: "Sidebar: collapsing and expanding glide instead of jumping",
    detail: "Icons used to leap about 100px sideways, the toggle moved out from under the pointer and labels spilled over the page mid-animation. Rows now hold their place while the width moves, the overlay slides, and reduced-motion settings stop it.",
  },
  {
    version: "12.8.3",
    date: "2026-11-09",
    kind: "fixed",
    title: "Solid: server-rendered SolidStart pages hydrate instead of failing on load",
    detail: "The browser build could not pick up the server's HTML and threw \"Failed attempt to create new DOM elements during hydration\". Worker and edge runtimes now also get the server build, matching Solid itself.",
  },
  {
    version: "12.8.2",
    date: "2026-11-07",
    kind: "fixed",
    title: "Solid DateInput: a closed form of date fields no longer stays in memory",
    detail: "Each DateInput carried a whole calendar popover, open or not; a closed form could stay in memory. The calendar is now created when it opens and disposed when it closes. The button toggles it.",
  },
  {
    version: "12.8.1",
    date: "2026-11-06",
    kind: "fixed",
    title: "Solid Combobox: an async list opens when its results arrive",
    detail: "Typing into an empty async Combobox ran the search but left the list shut until the arrow was pressed. It now opens on the keystroke, and shows what onSearch returned without filtering it again by label.",
  },
  {
    version: "12.8.1",
    date: "2026-11-06",
    kind: "improved",
    title: "Async Combobox and MultiCombobox behave the same in every binding",
    detail: "\"Searching…\" from the keystroke, the previous results narrowed while a search runs, and an empty list when a search fails.",
  },
  {
    version: "12.8.0",
    date: "2026-11-06",
    kind: "fixed",
    title: "DataTable: pinned and resizable columns keep their width",
    detail: "Sized columns were squeezed to fit the screen, so pinned columns had nothing to scroll past and a widened column snapped back. They now keep their size and the table scrolls sideways.",
  },
  {
    version: "12.8.0",
    date: "2026-11-06",
    kind: "new",
    title: "DataTable: respectColumnSizes keeps any table's sized columns at their width",
  },
  {
    version: "12.7.0",
    date: "2026-11-06",
    kind: "new",
    title: "Vanilla and web-components DataTable: every React and Solid feature",
    detail: "Show, hide, move, resize and pin columns; per-column filters; server filtering and sorting; expandable rows; grouping with subtotals; CSV / JSON export and bulk actions.",
  },
  {
    version: "12.7.0",
    date: "2026-11-06",
    kind: "fixed",
    title: "Vanilla Select and NumberField: an aria-label now names the control",
    detail: "It landed on a wrapper, so screen readers announced the control without a name.",
  },
  {
    version: "12.6.0",
    date: "2026-11-05",
    kind: "new",
    title: "DataTable: put the toolbar's buttons in the pager row",
    detail: "toolbarPlacement=\"pagination\" moves Export, Group by and Columns beside the page buttons, so a one-button toolbar does not cost a row.",
  },
  {
    version: "12.6.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "DataTable: sortable headers follow the header text tokens",
    detail: "Uppercase and letter spacing set through --zen-table-head-* now reach sortable headers too, not only plain ones.",
  },
  {
    version: "12.5.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "Solid: menus no longer freeze the page when opened from the keyboard",
    detail: "Enter, Space or the down arrow on any dropdown menu's button hung the tab, DataTable's Columns, Export and Group-by menus included.",
  },
  {
    version: "12.5.0",
    date: "2026-11-05",
    kind: "new",
    title: "DataTable: resize and reorder columns from the keyboard, and Reset columns",
    detail: "Arrow keys on a header's edge resize it; Alt+↑ / Alt+↓ in the Columns menu moves a column; Reset columns restores the original layout.",
  },
  {
    version: "12.5.0",
    date: "2026-11-05",
    kind: "new",
    title: "DataTable: meta.label names a column whose header is a component",
    detail: "Used by the Columns menu, screen-reader labels and export headings instead of the column id.",
  },
  {
    version: "12.4.0",
    date: "2026-11-05",
    kind: "new",
    title: "AnalyticChart: interactive business charts in every binding",
    detail: "Bar, line, area, combo, pie, donut, waterfall, funnel, gauge, heatmap, scatter, treemap and your own types. Click to drill down or filter; a table view, CSV and PNG. Install the optional echarts package to draw.",
  },
  {
    version: "12.4.0",
    date: "2026-11-05",
    kind: "new",
    title: "Chart colours of their own: --zen-chart-1 to -8",
    detail: "Eight colour-blind-safe series colours per theme, none of them the error red, so a plain category no longer reads as bad news.",
  },
  {
    version: "12.4.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "Web components: clearing a callback property now clears it",
    detail: "el.onBack = undefined used to leave the back button showing.",
  },
  {
    version: "12.3.0",
    date: "2026-11-05",
    kind: "new",
    title: "12.2.0's components and props in React, vanilla and web components",
    detail: "AmountField, shortcuts, ContextMenu, DocumentTabs, Tile, QRCode and Barcode, DateInput, TreeSelect, LookupField, FilterBuilder, ViewManager, DataTable totals and export, Sidebar collapse modes: every binding now ships them.",
  },
  {
    version: "12.3.0",
    date: "2026-11-05",
    kind: "new",
    title: "Every built-in word can be translated, in every binding",
    detail: "LocaleProvider in React and vanilla (children as a function in vanilla); <zen-locale-provider> in web components. What you leave out stays English.",
  },
  {
    version: "12.3.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "A field marked aria-invalid now shows the error border (React, vanilla)",
    detail: "It already told screen readers the field was wrong; now it shows it too, as Solid did.",
  },
  {
    version: "12.3.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "StatCard figures back to their height before 12.2.0 (Solid)",
    detail: "12.2.0 made every figure 8px taller.",
  },
  {
    version: "12.3.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "Vanilla and web components no longer leak listeners on every opening",
    detail: "About 25 components (Combobox, TreeSelect, …) left document listeners behind after their first open; since 7.0.0.",
  },
  {
    version: "12.3.0",
    date: "2026-11-05",
    kind: "fixed",
    title: "Web components: nested elements no longer render empty",
    detail: "e.g. <zen-alert-title> inside <zen-alert>.",
  },
  {
    version: "12.2.0",
    date: "2026-11-04",
    kind: "new",
    title: "Every built-in word can be translated (Solid)",
    detail: "Wrap the app in LocaleProvider with messages for any of zen-ui's strings, in any language; what you leave out stays English. Plurals follow each language's rules. React, vanilla and web components follow in the next release.",
  },
  {
    version: "12.2.0",
    date: "2026-11-04",
    kind: "new",
    title: "Totals and server-side export for big lists (Solid DataTable)",
    detail: "meta.aggregate fills a sticky totals row (exact decimal sums, group subtotals). onExport hands your server a description of exactly what the user sees, so a ledger too large for the browser can still go to Excel or PDF.",
  },
  {
    version: "12.2.0",
    date: "2026-11-04",
    kind: "new",
    title: "Spreadsheet-style tables (Solid DataTable)",
    detail: "Cell-by-cell keys, ranges, copy and paste with Excel (enableCellNavigation); tens of thousands of rows with grouping and editing intact (enableRowVirtualization); keyboard rows and a right-click menu.",
  },
  {
    version: "12.2.0",
    date: "2026-11-04",
    kind: "new",
    title: "New ERP components (Solid)",
    detail: "FilterBuilder, ViewManager, LookupField, DateInput, AmountField, QuantityField, TreeSelect, QRCode and Barcode, keyboard shortcuts with a ? overlay, ContextMenu, DocumentTabs, Tile.",
  },
  {
    version: "12.2.0",
    date: "2026-11-04",
    kind: "new",
    title: "Compact density, in every binding",
    detail: 'data-density="compact" tightens controls to 32px and trims table, menu and section padding. Comfortable stays the default, at exactly the old sizes.',
  },
  {
    version: "12.2.0",
    date: "2026-11-04",
    kind: "fixed",
    title: "Fields no longer hide under an object page's sticky bar",
    detail: "Tabbing to a field in ObjectPageLayout now lands it below the section bar (every binding). FlexibleColumnLayout no longer leaves an empty column's space blank.",
  },
  {
    version: "12.1.1",
    date: "2026-11-02",
    kind: "fixed",
    title: "Jumping to a section no longer scrolls the page around an object page",
    detail: "Clicking an anchor in ObjectPageLayout's section bar also scrolled every scrollable box around it (the page, an app shell's panels), so an app's header could slide off screen. The jump now scrolls only the layout's own content, landing the section under the bar as before. The Solid binding's leftover debug console lines are gone too.",
  },
  {
    version: "12.1.0",
    date: "2026-11-02",
    kind: "new",
    title: "An object page can be the page's h1",
    detail:
      "ObjectPageLayout takes headingLevel (heading-level on the custom element). The title takes that level, sections one below, sub-sections two below, so the outline never skips. The default, 2, renders the same h2 / h3 / h4 as before; pass 1 when the object page is the page itself.",
  },
  {
    version: "12.1.0",
    date: "2026-11-02",
    kind: "new",
    title: "A revealed password hides itself again",
    detail:
      "PasswordInput takes autoHideMs (auto-hide-ms): a revealed password re-masks after that many milliseconds, so it is not left on screen in plain text. Each reveal restarts the countdown; unset keeps today's behaviour.",
  },
  {
    version: "12.1.0",
    date: "2026-11-02",
    kind: "new",
    title: "A fifth theme: blue",
    detail:
      "data-theme=\"blue\": an indigo-blue primary on cool slate, 6 / 8 / 12px corners and an Inter-first type stack. Listed in THEMES, so every theme switcher offers it.",
  },
  {
    version: "12.0.1",
    date: "2026-08-24",
    kind: "fixed",
    title: "Solid: opening a dropdown menu with a label in it no longer throws",
    detail:
      "A <DropdownMenuLabel> not wrapped in a <DropdownMenuGroup> threw when the menu was opened in the Solid binding — the shape both bindings' docs show — and took the subtree down through the nearest error boundary. The page loaded clean, because a menu's content does not mount until it opens. Kobalte's group label requires a menu group; Radix's, which React wraps, does not. A label inside a group still names that group; standalone it is now a plain heading, and readable to a screen reader rather than aria-hidden. React, vanilla and web-components were never affected.",
  },
  {
    version: "12.0.0",
    date: "2026-08-14",
    kind: "breaking",
    title: "The paper theme's elevation steps are now tellable apart",
    detail:
      "Every step of the paper theme's shadow scale sat within a few pixels of the next, so a raised card and a lifted one looked like the same surface. Measured against the theme's own ground, the scale ran 11/13/15/20/24/33 of 255 — six steps inside a range of 22 — and now runs 6/12/19/30/44/61, with raised-to-lifted going from 7 apart to 18. `xs` gets FAINTER rather than darker: spreading a scale means dropping the bottom so the top has room. Geometry is unchanged, and only consumers using data-theme=\"paper\" are affected. The shared scale still has the same complaint (default is 23 vs 27) and is deliberately left alone, because widening it would restyle every theme.",
  },
  {
    version: "11.0.0",
    date: "2026-08-14",
    kind: "breaking",
    title: "Dark mode gets the shadows it never had",
    detail:
      "The dark theme defined no shadow tokens, so it inherited the light theme's near-black tint — and you cannot darken an already-dark background with a dark colour. Measured as peak pixel shift against the surface behind, raised and lifted were 2 and 2 of 255 in dark, against 23 and 27 in light; they are now 22 and 27. Elevation in dark mode was not subtle, it was absent, and every step of the scale looked identical. Cards, Dialogs, Popovers, Sheets and DropdownMenus all change. Override --zen-shadow-* under [data-theme=\"dark\"] to get the flat look back.",
  },
  {
    version: "11.0.0",
    date: "2026-08-14",
    kind: "breaking",
    title: "Your arbitrary shadow overrides now actually apply",
    detail:
      "`<Card className=\"zen-shadow-[...]\">` used to do nothing: cn() emitted both your class and the component's own, and the winner fell to stylesheet order, where the component's always came later. Overriding one NAMED shadow with another already worked, which is why it survived — only named-against-arbitrary failed. If a component looks different after upgrading, check whether you had a shadow override that was previously being ignored.",
  },
  {
    version: "11.0.0",
    date: "2026-08-14",
    kind: "new",
    title: "Paper — a document surface",
    detail:
      "A sheet you read, rather than a box you put things in. Card stays the generic surface; reach for Paper when the content is prose. It brings the two things Card cannot express: a reading measure (65ch / 80ch / full, in ch because the target is a line length rather than a box) and document typography set by the component rather than inherited. `stack={1|2}` draws sheet edges behind it for a pile, and DialogContent gains variant=\"paper\" — top-anchored, because centring a long document and scrolling it inside 85vh puts the first line somewhere different on every screen.",
  },
  {
    version: "11.0.0",
    date: "2026-08-14",
    kind: "new",
    title: "A paper theme",
    detail:
      "A fourth data-theme alongside default, zen-theme and dark: warm ink-on-paper surfaces, cut corners, a contact shadow rather than a glow, and looser body leading. It pairs with Paper but neither needs the other — the theme reaches colour, radius, shadow and type, and cannot reach width or spacing, which is exactly the gap the component fills.",
  },
  {
    version: "10.8.1",
    date: "2026-08-14",
    kind: "fixed",
    title: "Virtualized TreeTable rows were never really measured (Solid)",
    detail:
      "The Solid binding kept almost every virtualized row at the rowEstimatedHeight estimate instead of the height it actually rendered at. With uniform rows that only skews the scrollbar; with rows of varying height, positions are computed from sizes that were never corrected and the drift accumulates as you scroll. Measured on a 1240-row tree with 45px rows against a 44px estimate, Solid now tracks React to within 2px. React, vanilla and web-components were never affected.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "fixed",
    title: "TreeTable could not expand at all",
    detail:
      "In React and Solid, a TreeTable without enablePagination could not be opened — not by chevron, not by keyboard, not via defaultExpanded. Every root row and every chevron rendered, so it read as a dead control rather than an error. If you turned pagination on to work around it, you can turn it back off. Paging is unchanged: a page still holds whole roots and an expanded row keeps its children with it.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "new",
    title: "UrlDataTable — a table whose state lives in the URL",
    detail:
      "Sort, filters, search and page read from `params` and write back through `onParamsChange`, so a link to a filtered, sorted, third page is just the URL. It owns no state and imports no router, so Remix, Next, TanStack Router and plain history.pushState wire in identically. The format is meant to be read: ?sort=name:asc&filters=status:active&search=acme&page=2.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "new",
    title: "NativeSelect — the platform <select>, styled to match Input",
    detail:
      "For fields whose options are plain text. It submits inside a plain <form> with no hidden input, opens as the OS picker on a phone, and costs nothing to render for a long list. Same 40px height and border as Input, so the two line up in a form.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "new",
    title: "Label and Collapsible",
    detail:
      "Two primitives that existed in no binding and were being open-coded everywhere — a bare styled <label>, and a single-item Accordion standing in for a collapsible region that has nothing to coordinate with.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "new",
    title: "Combobox rows can be richer than one line of text",
    detail:
      "A new `content` field renders the row — a name over a line of metadata, an avatar, a highlighted match — while `label` keeps every job it already had: what filtering matches, what the trigger shows, what `creatable` compares, and what a chip renders.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "new",
    title: "DataTable renders column footers",
    detail:
      "Declare `footer` on any column and the table grows a <tfoot> — the column total a financial table always needs, and which previously meant dropping out of DataTable entirely. Tables that declare none are untouched.",
  },
  {
    version: "10.8.0",
    date: "2026-08-14",
    kind: "improved",
    title: "Filter operators can be handed to the server",
    detail:
      "New enableFilterOperators (default true, so nothing changes unless you ask). The operator select is a client-side predicate, so against a server-filtered table it offered a choice nothing acted on — and made the active-filter chip read \"[object Object]\". Sort arrows also went 12px → 14px and the unsorted hint 30% → 60% opacity, which was invisible before unless you knew to look.",
  },
  {
    version: "10.7.1",
    date: "2026-08-07",
    kind: "new",
    title: "Radius scale gains xl and 2xl",
    detail:
      "The scale stopped at 8px, which is smaller than most card and panel corners want, so consumers reaching past lg hand-wrote the value. Measured in SkillsEngine across ~200 components: eleven distinct radii, every one above 8px arbitrary — 10px, 12px, 20px, 1rem — and none of them reachable by a theme override. --zen-radius-xl (12px) and --zen-radius-2xl (16px) continue the 4 → 6 → 8 progression and live in core, so every binding gets them without a per-binding change.",
  },
  {
    version: "10.7.0",
    date: "2026-08-04",
    kind: "new",
    title: "Every component now exists in every binding",
    detail:
      "vanilla and web-components gain the fifteen components React and Solid already had — the assessment set, plus DocumentViewer, DiffView, Splitter, SortableList and Timeline's collapsible body. They behave the same rather than merely looking the same: the diff, the splitter geometry, the reorder reducer, the countdown, the chunk plan and the formula evaluator are one shared implementation in core, and a binding owns only its DOM.",
  },
  {
    version: "10.7.0",
    date: "2026-08-04",
    kind: "fixed",
    title: "<zen-input-otp> rendered nothing, and took the page with it",
    detail:
      "The element declared `style` as a property, which replaced the element's own style with one that was undefined, so it threw while connecting — once per OTP field on the page. define.ts now refuses to shadow a member it reads on the host.",
  },
  {
    version: "10.6.0",
    date: "2026-08-04",
    kind: "new",
    title: "DocumentViewer, DiffView, Splitter and SortableList are now in React too",
    detail:
      "The mirror image of the last release: the four Solid-only components, ported. A scanned document or PDF viewer that renders to a canvas rather than an iframe, a diff that survives the strings a real audit column actually holds, resizable panes, and a list you can reorder entirely by keyboard. Timeline items can now be collapsible and hold the payload that changed.",
  },
  {
    version: "10.5.0",
    date: "2026-08-04",
    kind: "new",
    title: "The assessment components are now in Solid too",
    detail:
      "TimerBadge, TestCountdownBar, CodeEditor, IDEWindow, SpreadsheetGrid, SheetCalculator, ProctorStreamGrid, ProctorFlagOverlay, ChunkUploader, DiagramCanvas and ArchitectureDraw. Same props and the same behaviour, because the countdown maths, the chunk plan and the formula evaluator are one shared copy in core rather than two implementations that agree today.",
  },
  {
    version: "10.4.1",
    date: "2026-08-04",
    kind: "fixed",
    title: "DiagramCanvas: an embedded editor can now load its own assets",
    detail:
      "Sandboxing the frame without allow-same-origin gave it an opaque origin, so every asset it fetched from its own server was blocked for want of CORS headers — a blank editor the host page could not detect. draw.io hid the bug by serving its assets with CORS; YappyDraw did not, and did not work at all. Also stops the bridge probing before the frame has navigated, which filled the console with target-origin errors.",
  },
  {
    version: "10.4.0",
    date: "2026-08-04",
    kind: "new",
    title: "Seven components for assessment platforms",
    detail:
      "TimerBadge and TestCountdownBar (deadline-driven, so a throttled tab cannot gain a candidate time), CodeEditor and IDEWindow over Monaco, SpreadsheetGrid with a real formula evaluator that reports errors rather than plausible wrong numbers, ProctorStreamGrid that displays streams without detecting anything, ChunkUploader with bounded retries, and DiagramCanvas embedding either draw.io or YappyDraw. React first.",
  },
  {
    version: "10.4.0",
    date: "2026-08-04",
    kind: "improved",
    title: "RichText takes an image handler and renders maths",
    detail:
      "onImageUpload returns the URL to embed, instead of Jodit inlining a two-megabyte base64 string into the HTML you store. math renders $…$ through KaTeX, an optional peer; the editor keeps TeX source because that is the only form that survives a round trip through storage.",
  },
  {
    version: "10.3.1",
    date: "2026-08-04",
    kind: "fixed",
    title: "Splitter: clicking the divider now focuses it, so the arrows work",
    detail:
      "Clicking a divider and pressing an arrow scrolled the page instead of moving the divider. Suppressing the pointer default to stop a drag selecting text also suppressed focus-on-click, so the keys were never the splitter's to claim. Tabbing to it always worked, which is why a keyboard-only test missed it.",
  },
  {
    version: "10.3.0",
    date: "2026-08-04",
    kind: "new",
    title: "Splitter — panes you can drag apart",
    detail:
      "The editor-shaped layout every writing, diffing and preview tool wants. Sizes are percentages, so the layout survives a window resize, and it writes to no storage of its own — onSizesCommit hands you the numbers to persist wherever you keep state. A real WAI-ARIA window splitter: arrow 1%, shift 10%, Home and End exactly to the bounds, with the announced range matching the reachable one. Solid first.",
  },
  {
    version: "10.3.0",
    date: "2026-08-04",
    kind: "new",
    title: "SortableList — reorder by drag, or entirely by keyboard",
    detail:
      "Space to pick up, arrows to move, Escape to put it back exactly. Every step announced to a screen reader. The drag machinery already reordered DataTable columns and Pivot fields; this exposes it, so an app that wants reorderable chapters stops rebuilding it. Solid first.",
  },
  {
    version: "10.2.0",
    date: "2026-08-04",
    kind: "new",
    title: "DocumentViewer — put a scanned invoice on screen",
    detail:
      "Images and PDFs in one component, with zoom, fit, rotate and a page count. It does not fetch: hand it a signed URL or a Blob you already hold. PDFs draw to a canvas rather than an iframe, which is what makes the page count readable and rotation possible at all. PDF support is an optional peer dependency loaded only when a PDF appears. Solid first; the other bindings follow.",
  },
  {
    version: "10.2.0",
    date: "2026-08-04",
    kind: "new",
    title: "DiffView — what changed between two snapshots",
    detail:
      "For an audit payload or a revision. Unchanged fields drop out, because an audit entry is about what changed. It gets the awkward cases right: clearing a field to null is a change and a missing field is a removal, object key order is not a change but array order is. Kind is never colour alone, so the diff reads in greyscale. Solid first.",
  },
  {
    version: "10.2.0",
    date: "2026-08-04",
    kind: "improved",
    title: 'Alert and Banner accept color="error", like everything else',
    detail:
      "Button spelled the red slot error and Alert spelled it destructive, on a prop of the same name, so a value could not move between them. The tokens were only ever --zen-color-error, so error was already the truth. destructive still works and renders identically; it is deprecated, not removed.",
  },
  {
    version: "10.2.0",
    date: "2026-08-04",
    kind: "improved",
    title: "StatCard takes a description — a sub-line under the figure",
    detail:
      "For 'GRN completed / total' or 'Prompt + completion'. A trend could not stand in: its direction arrow is mandatory, which is wrong for a denominator. Also fixes trend.color being silently ignored in the vanilla and web-components bindings, where the shipped API docs said it worked.",
  },
  {
    version: "10.2.0",
    date: "2026-08-04",
    kind: "improved",
    title: "Timeline items can hide their body behind a disclosure",
    detail:
      "A history where every entry carries a payload is unreadable fully expanded. Set collapsible on an item and its children go behind a native <details>, so in-page search still finds text inside a collapsed row. Solid first.",
  },
  {
    version: "10.1.0",
    date: "2026-08-01",
    kind: "new",
    title: "Gantt — the project plan, and what is waiting on what",
    detail:
      "A collapsing task tree beside bars on a shared clock, with dependency arrows, percent-complete fills and slip against a baseline. Opens on a view fitted to your data rather than on this month. Give it a shift calendar and durations stop being wall-clock: six working hours from Friday 16:00 finishes on Monday, and the bar splits across the gap. One tab stop with arrow-key navigation inside.",
  },
  {
    version: "10.1.0",
    date: "2026-08-01",
    kind: "new",
    title: "ProductionSchedule — what each machine is doing, and whether it can",
    detail:
      "Work centres as rows holding many operations in lanes, changeovers drawn as time the machine is busy making nothing and counted in the load, finite capacity with overload, and a histogram of booked over available WORKING hours. Changeover cost can depend on the pair of jobs, not just the job.",
  },
  {
    version: "10.1.0",
    date: "2026-08-01",
    kind: "new",
    title: "Rescheduling that proposes rather than applies",
    detail:
      "Drag a bar or press Alt with an arrow key, and ProductionSchedule hands you what WOULD happen — the whole cascade, the operation you dragged first. It changes nothing itself, so undo stays yours and there is no pending state to fall out of step with your ERP. Conflicts and routing cycles are reported, never enforced.",
  },
  {
    version: "10.1.0",
    date: "2026-08-01",
    kind: "new",
    title: "Float, and the chain that has none",
    detail:
      "showCriticalPath gives every operation its free float (how far it slips before disturbing its successor) and its total float (before it moves the end) — different numbers, and reading one for the other is how six jobs get pushed. Measured against the schedule as it stands, not forward-scheduled from zero. Pass a due date as `until` and float can go negative, which is the plant being late.",
  },
  {
    version: "10.0.0",
    date: "2026-07-30",
    kind: "breaking",
    title: "Licensed PolyForm Noncommercial 1.0.0 — free for noncommercial use",
    detail:
      "There was no licence before, which means all rights reserved, not permissive. Free for personal, hobby, learning, research, education, charity and government use; commercial use needs a separate licence (see COMMERCIAL.md). Source-available, not open source.",
  },
  {
    version: "10.0.0",
    date: "2026-07-30",
    kind: "fixed",
    title: "The packages can actually be installed now",
    detail:
      "Every binding declared zen-ui-core as a workspace:* dependency, which only resolves inside this monorepo — so tarball, file:, GitHub Packages and git-URL installs all failed. Core is inlined into the bundle at build time, so it is a build-time dependency and now says so.",
  },
  {
    version: "10.0.0",
    date: "2026-07-30",
    kind: "fixed",
    title: "TypeScript declarations resolve without skipLibCheck",
    detail:
      "The .d.ts files referenced zen-ui-core, which a consumer does not have — 37 unresolved imports, masked by skipLibCheck: true. Core's declarations are now vendored into each package and referenced relatively; a strict consumer reports zero errors.",
  },
  {
    version: "10.0.0",
    date: "2026-07-30",
    kind: "improved",
    title: "Smaller packages — up to 36% less",
    detail:
      "dist/assets/ had been publishing stale demo bundles. Unpacked: react 9.92 to 6.36 MB, vanilla 5.82 to 4.13, web-components 5.28 to 3.54.",
  },
  {
    version: "9.10.0",
    date: "2026-07-23",
    kind: "new",
    title: "MediaTimeline rangeMode=\"independent\" — overlay-element lanes",
    detail:
      "The trim track's partition physics (sorted, non-overlapping, neighbour clamps) is now one of two modes. independent turns the ranges into free spans — the overlay lane every editor has: bars overlap (array order is z-order), drag a bar's body to move it whole (length preserved, grab point under the cursor, keyboard too), rangeLabel puts the element's text in the bar, and rangeColor takes any CSS colour and derives the fill, selection ring and handle colour from it. Clicking empty track deselects — onActiveIndexChange(-1), the DOM selectedIndex convention — and still seeks. Default stays partition; existing timelines are untouched. All four bindings.",
  },
  {
    version: "9.10.0",
    date: "2026-07-23",
    kind: "fixed",
    title: "The first track click after a drag was silently swallowed",
    detail:
      "Both MediaTimeline and Waveform armed an ignore-the-drag's-own-click flag on release that the drag's click never actually consumed, so your next real click-to-seek was eaten instead — one lost click per drag, in every binding. Fixed; the drag's own click is still correctly ignored.",
  },
  {
    version: "9.9.0",
    date: "2026-07-23",
    kind: "new",
    title: "MediaTimeline + Waveform — media editing, in all four bindings",
    detail:
      "MediaTimeline is a filmstrip trim track: draggable ranges with neighbour clamps, a playhead, hover timestamps, click-to-seek and zoom. Waveform is an audio lane: feed it a peaks array (number[] 0..1 you decode once) and get the envelope, plus an optional clip window you drag to place and edge-trim — the left edge trims in place so the tail stays put. Both are controlled-only, like DataTable: the app owns ranges, clip, zoom and playhead. The drag grammar is split for undo — onRangesInput/onClipInput per pointer move, onRangesCommit/onClipCommit once on release. A range is just a range: rangeClass decides whether it reads as cut or keep. Same duration + same zoom = lanes align to the pixel, which is the whole mechanism for stacking them into an editor. The clamp math is one contract-tested core module, so a handle stops in the same place in React, Solid, vanilla and <zen-media-timeline>.",
  },
  {
    version: "9.8.0",
    date: "2026-07-23",
    kind: "new",
    title: "The agent skill now carries the real API, not just the catalogue",
    detail:
      "The skill from 9.7.0 told your coding agent WHICH component to use; it still had to guess the props, and guessed props fail silently as unknown attributes. references/api/ now has one file per component family — 108 plus an index — extracted from the source by the TypeScript compiler: every zen-specific prop with its type and doc (including the variant unions, which are exactly what gets hallucinated), item shapes like StepperStep whose members ARE the API of a data-driven component, and the underlying primitives' escape hatches by name without 290 inherited DOM attributes drowning them. Generated and checked in CI, so a prop change cannot ship without the reference updating. If you installed the skill, refresh it: cp -r node_modules/@algorisys/zen-ui-react/skills/zen-ui .claude/skills/",
  },
  {
    version: "9.7.0",
    date: "2026-07-23",
    kind: "new",
    title: "Your AI coding agent gets a zen-ui skill",
    detail:
      "Every binding package now ships skills/zen-ui — a Claude Code skill that loads itself whenever an agent builds UI in a project depending on zen-ui. Install once per project: cp -r node_modules/@algorisys/zen-ui-react/skills/zen-ui .claude/skills/ (any binding; the skill is identical in all four and starts by picking yours). It carries the full catalogue with what each component is FOR, the setup rules that fail silently — the mandatory /styles import, the optional peer deps behind Chart, RichText, Map and Camera — the binding divergences an agent trained on React examples gets wrong in the other three, and the theming rule: override --zen-* custom properties, never patch generated CSS. Generated from the same source as the demo navigation and checked in CI, so it cannot drift from what ships. AGENTS.md still ships in every package root for agents that do not load skills.",
  },
  {
    version: "9.7.0",
    date: "2026-07-23",
    kind: "new",
    title: "Search the component catalogue in every demo",
    detail:
      "The demo sidebars have a search box now — zen-ui's own Search component, doing real work. It matches names AND what a component is for, so \"wizard\" finds Stepper. Groups with no matches drop out, and clearing the box restores the full list. Same behaviour in all four demos.",
  },
  {
    version: "9.6.0",
    date: "2026-07-21",
    kind: "new",
    title: "PlanningCalendar — who is busy, and when",
    detail:
      "One row per resource, one axis of time, appointments as blocks on it. This is the component for questions you answer by reading ACROSS rows — who is free on Thursday, which room is double-booked — so every resource shares one axis and the comparison is a vertical glance. A month is one axis of 31 columns rather than a 6x7 page: wrapping it into weeks would give every resource six separate rows and destroy exactly that comparison; for a month page with one date per cell, that is Calendar. Day, week and month views, with a toolbar you can hide or drive yourself. It shows the plan but does not edit it — no drag-to-move, no drag-to-create, no resize, because those need a conflict policy, an undo story and a permission model that belong to your app; onAppointmentClick hands you the appointment AND its row. Overlapping appointments stack into lanes so a double-booking is visible rather than hidden, while back-to-back ones share a lane; a block running past the edge is cut rather than squared off; a zero-length milestone still gets a clickable sliver; and the now line appears only when now is actually in view. Below about 3% of the width a block drops its label and becomes an occupancy mark, keeping its name and time in the tooltip and the accessible name — at 0.9% of a week a label is not clipped, it is an empty pill that reads as a failed render. Times are your own local Dates, unconverted. All four bindings.",
  },
  {
    version: "9.5.0",
    date: "2026-07-21",
    kind: "new",
    title: "Timeline and UploadCollection",
    detail:
      "Timeline is an ordered list of events — an order's history, an audit trail, a ticket's comments. Pass items rather than compound parts, because the shape is always a rail, a marker, a time and a body, and parts would only let you build one that is subtly wrong. Grouping is a string you set, not a function that derives it: you already know whether two events fall on the same day, and deriving it here would mean guessing at your timezone. density=\"compact\" DROPS the description rather than shrinking type, because in a narrow column a two-line description wraps to five and the sequence stops being scannable. UploadCollection is the list of files after they are picked — FileUpload was the input, and nothing showed the result. It renders the upload but does not run it: no url, no method, no retry policy, so you keep your own transport and write status and progress back onto the items. Every button is presence-gated — no onRemove, no delete button — because a control that sometimes does nothing costs a click to find out. Rename edits in place, committing on Enter or blur and discarding on Escape. A progress bar is drawn only where there is a real number behind it; without one the row says Uploading… or Queued. Both in all four bindings.",
  },
  {
    version: "9.4.0",
    date: "2026-07-21",
    kind: "new",
    title: "TreeTable: lazy children, pagination and windowing",
    detail:
      "Three additions, all opt-in. `loadChildren` + `hasChildren` fetch a subtree the first time it is opened, for trees too big or too remote to send whole — hasChildren is what makes an unloaded row openable at all, since otherwise it is indistinguishable from a leaf; the chevron becomes a spinner during the fetch and results cache per row id. `enablePagination` pages the ROOT rows, so pageSize counts top-level rows and a page carries each root's whole subtree — paging the flattened list would cut through a subtree and strand its children on the next page. `enableVirtualization` (with maxBodyHeight) renders only the rows near the viewport: 1,240 open rows become 16-25 in the DOM, with aria-rowcount and aria-rowindex added since the DOM no longer holds every row. Expanding a node in vanilla and web-components also got much faster — it touches only the affected subtree now rather than rebuilding the table, 49ms to 3-8ms at 1,110 rows. All four bindings.",
  },
  {
    version: "9.3.0",
    date: "2026-07-21",
    kind: "new",
    title: "TreeTable — a table whose rows nest",
    detail:
      "For data where the hierarchy is the point: a cost-centre rollup, an org chart, a bill of materials. The chevron sits INSIDE the first column and indents with depth, so the hierarchy reads down one column rather than across a gutter. Searching keeps a match's ancestors, so a hit three levels down arrives with its full path instead of orphaned. Selecting a parent selects its subtree, and a partly-selected parent shows indeterminate. Sorting reorders siblings without ever moving a child out from under its parent. It is a real treegrid — aria-level, aria-expanded, sibling positions, and roving row focus with direction-aware arrows. Turn on enableVirtualization (with maxBodyHeight) for trees you expand all of: 1,240 open rows render as 16-25. Separate from DataTable rather than a flag on it, because hierarchy and grouping cannot share one table's sub-rows. All four bindings.",
  },
  {
    version: "9.2.0",
    date: "2026-07-20",
    kind: "new",
    title: "MessagePopover — the validation summary a long form owes its user",
    detail:
      "A form with twenty fields and three errors makes people hunt. MessagePopover collects the messages into one button, counts them by severity, and takes the user to the field when they click one — give a message a targetId and activating it closes the popover, scrolls that element into view and FOCUSES it, because scrollIntoView alone leaves a keyboard user where they were. It renders messages you pass it rather than reading your form, so it works with react-hook-form, FormBuilder, modular-forms or a hand-rolled useState. All four bindings.",
  },
  {
    version: "9.1.0",
    date: "2026-07-20",
    kind: "new",
    title: "Calendar takes month, defaultMonth and onMonthChange",
    detail:
      "A calendar picks its month once and then leaves it alone, so setting `selected` to a date in another month does not move the view — the right default, but there was no way to override it in Solid or vanilla. `defaultMonth` opens on a month you choose; `month` + `onMonthChange` make the view controlled, which is how you make it follow a selection. React already had these: its Calendar is react-day-picker and forwards that library's props.",
  },
  {
    version: "9.0.4",
    date: "2026-07-20",
    kind: "fixed",
    title: "Solid: callbacks you change after render now take effect",
    detail:
      "Several Solid components bound a callback prop once, at first render, and kept that function for ever — NotificationsInbox's onMarkAllRead and onViewAll, DataTable's filter-chip remove and column-pin toggle, and FormField's Field component. DataTable also asked TanStack for its sort and resize handlers once and bound the result, which could go stale against a rebuilt table; they are looked up at click and drag time now. React, vanilla and web-components were never affected.",
  },
  {
    version: "9.0.3",
    date: "2026-07-20",
    kind: "improved",
    title: "Combobox stops rebuilding its option list on every render",
    detail:
      "Combobox and MultiCombobox derived their working list as `isAsync ? asyncResults : options ?? []`. Without `options` — the async case — that `?? []` produced a new empty array every render, so everything depending on the list redid itself each time whether or not anything had changed. No behaviour difference; fewer wasted recomputations in a component that re-renders on every keystroke.",
  },
  {
    version: "9.0.3",
    date: "2026-07-20",
    kind: "improved",
    title: "Six prop types are now type aliases rather than empty interfaces",
    detail:
      "SkeletonProps, SeparatorProps, TextareaProps, InputProps, AlertCloseProps and BannerCloseProps were `interface X extends Y {}` and are now `type X = Y`. Same name, same shape, same import. The one thing an alias cannot do is declaration merging — if you were augmenting one of these with `declare module`, that no longer applies.",
  },
  {
    version: "9.0.2",
    date: "2026-07-20",
    kind: "fixed",
    title: "Buttons and icons positioned inside components now mirror in right-to-left pages",
    detail:
      "A dialog's close button sat 13px from the physical right whichever way the page read — everything around it flipped and it stayed put. Same for the magnifier in a search field, the show/hide button in a password field, the tick on a selectable card, notification count badges and the checkmark beside a selected menu item. They now sit at the start or end of the reading direction, and the padding reserving room for them moved with them — otherwise a mirrored close button leaves the title sliding underneath it. Identical output in a left-to-right page.",
  },
  {
    version: "9.0.1",
    date: "2026-07-20",
    kind: "fixed",
    title: "Bar's title no longer sits on top of its buttons",
    detail:
      "On a narrow bar — a side panel, a split view, a phone — middleContent could be drawn straight over endContent, both readable and neither usable. When a bar now runs out of room the TITLE is the thing that gives and clips, and the start and end slots keep their size; previously the outer slots shrank, which is what caused it, because a button inside them does not shrink with them.",
  },
  {
    version: "9.0.0",
    date: "2026-07-20",
    kind: "breaking",
    title: "A `:root` override of a `--zen-*` token may start winning where it used to lose",
    detail:
      "Theme tokens moved from `:root[data-theme=\"x\"]` to `[data-theme=\"x\"]`, one specificity step lower, which is what lets a theme apply to a div rather than only the document. An override you wrote at `:root` used to lose to the theme block and silently do nothing; it now ties, so a later-loaded stylesheet of yours wins. If some of your overrides were dead, they are about to come alive.",
  },
  {
    version: "9.0.0",
    date: "2026-07-20",
    kind: "breaking",
    title: "Right-to-left pages behave differently, because they were wrong",
    detail:
      "Arrow keys now follow the reading direction: in Arabic or Hebrew, next is to the left. Sixty places treated ArrowRight as forward — the carousel, rating, NPS and Likert scales, OTP boxes, tree, colour palette, object-page anchors and slider. The carousel additionally did not move at all in RTL, because scroll position counts downwards into negative numbers there. If you built a workaround for any of this, the workaround is now the bug.",
  },
  {
    version: "9.0.0",
    date: "2026-07-20",
    kind: "new",
    title: "A theme can apply to part of a page",
    detail:
      "<Theme name=\"dark\"> themes one subtree — a dark panel in a light app, a live preview of another theme, a widget that keeps its palette whatever the host page does. It nests with no bookkeeping, and no JavaScript runs. Portalled overlays (Dialog, Popover, Sheet, Tooltip, DropdownMenu) still take the document theme.",
  },
  {
    version: "9.0.0",
    date: "2026-07-20",
    kind: "new",
    title: "DirectionProvider tells menus, tabs and sliders which way the page reads",
    detail:
      "The primitives underneath zen-ui keep direction in their own JavaScript and do not read `dir` off your page, so submenu side and arrow-key meaning were stuck left-to-right. Render <DirectionProvider> once near the root: with no props it follows <html dir> and keeps following it, so a runtime language switch works without a reload.",
  },
  {
    version: "9.0.0",
    date: "2026-07-20",
    kind: "fixed",
    title: "Table headers line up with their columns in a right-to-left page",
    detail:
      "Headers stayed left-aligned while their column data moved right. Sixty-nine places meant \"align the way this reads\" and said \"align left\".",
  },
  {
    version: "8.0.0",
    date: "2026-07-19",
    kind: "breaking",
    title: "Padded, bordered controls stop overflowing their container",
    detail:
      "The opt-in /preflight stylesheet now sets box-sizing: border-box on every element, which every sizing utility in the library already assumed. Without it Input — w-full plus padding plus a border — rendered 26px wider than the box it was told to fill, so in a flex row the fields touched and the focus ring landed on top of the neighbour. If you already load Tailwind v3's preflight you had this rule and nothing changes; if you do not, it reaches your own markup too and a layout of yours may move.",
  },
  {
    version: "7.3.0",
    date: "2026-07-19",
    kind: "new",
    title: "The Solid binding now renders on the server",
    detail:
      "@algorisys/zen-ui-solid ships a server build alongside the browser one, so SolidStart (or any Vinxi/Node server) can renderToString a page that uses zen-ui components and the browser hydrates it. Node picks it up automatically through a node export condition; you do not change how you import or use anything. Both bundles keep solid-js external, so server and client share one Solid instance.",
  },
  {
    version: "7.2.0",
    date: "2026-07-18",
    kind: "new",
    title: "A fourth binding: zen-ui as native custom elements",
    detail:
      "@algorisys/zen-ui-web-components is every component as a <zen-*> custom element — <zen-button>, <zen-tabs>, <zen-data-table>. They render in the light DOM, so the same zen-* stylesheet and --zen-* tokens style them exactly as in the other bindings, and they drop into any framework, or none. Set attributes for HTML authoring, JS properties for data, and listen for zen-value-change and friends.",
  },
  {
    version: "7.1.0",
    date: "2026-07-16",
    kind: "new",
    title: "Search — a search field as a component",
    detail:
      "Magnifier, a type=search input (role=searchbox), and a clear button that shows only when there is text. sm / md / lg, controlled or uncontrolled. zen-ui had inlined this exact affordance seven times before extracting it.",
  },
  {
    version: "7.1.0",
    date: "2026-07-16",
    kind: "new",
    title: "PasswordInput — a password field with a show/hide toggle",
    detail:
      "The toggle is a real button (keyboard reachable, labelled, aria-pressed) rather than an icon only a mouse can hit, and it never moves focus out of the field. Every native input attribute passes through.",
  },
  {
    version: "7.1.0",
    date: "2026-07-16",
    kind: "new",
    title: "SkipToContent — the keyboard bypass for the app frame",
    detail:
      "Invisible until focused; the first Tab reveals it and Enter jumps past the header and nav to the content. Now that zen-ui ships a full app frame, this is the WCAG 2.4.1 bypass it needed.",
  },
  {
    version: "7.1.0",
    date: "2026-07-16",
    kind: "improved",
    title: "Type and motion are re-themeable now",
    detail:
      "The type scale and the animations used hardcoded values no --zen-* override could reach. --zen-font-* and --zen-duration- / --zen-ease-* now back them, so you can set a brand font or retime motion. Defaults are the old values to the pixel — nothing looks different.",
  },
  {
    version: "7.1.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "Animations respect reduced motion",
    detail:
      "If a visitor's system asks for less motion, the animations now shrink to nothing. They did not before — the timings had no shared place to answer the setting.",
  },
  {
    version: "7.1.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "Solid: a standalone <label for> associates with Checkbox, RadioGroup and Select",
    detail:
      "The caller's id had landed on a wrapper the browser cannot label, so clicking the label did nothing. It now lands on the native control, which both names and toggles it.",
  },
  {
    version: "7.0.0",
    date: "2026-07-16",
    kind: "breaking",
    title: "Accordions, sheets and dialogs animate — they never did before",
    detail:
      "Twelve animations start running that had never run in any binding. Accordion sections slide instead of snapping, Sheet panels slide in from their edge, overlays fade. Nothing you call changed and no layout moves, but the output looks different, which is why this is a major bump. To opt out, use a prefers-reduced-motion rule.",
  },
  {
    version: "7.0.0",
    date: "2026-07-16",
    kind: "new",
    title: "A third binding: zen-ui with no framework",
    detail:
      "@algorisys/zen-ui-vanilla is every component with no React, no Solid and no primitive library — call a factory, get a { el, update, destroy } handle, append the node yourself. Not on npm yet; you can try it at the vanilla demo. Building it is what surfaced the animation fixes in this release.",
  },
  {
    version: "7.0.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "The animation classes generated no CSS at all",
    detail:
      "zen-anim-* were plain classes used only behind a state variant, and UnoCSS cannot build a variant of a class it does not own — so the rule that shipped matched no element on any page. They are real utilities now.",
  },
  {
    version: "7.0.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "Solid's accordion could never have animated",
    detail:
      "The shared keyframes interpolated height to a Radix-specific variable. Kobalte publishes its own name, so Solid was animating toward something unset. The keyframes now read a neutral --zen-collapsible-content-height that each binding maps its own measurement onto.",
  },
  {
    version: "7.0.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "DynamicPage's header collapsed instantly",
    detail:
      "Its transition was written against a class UnoCSS does not provide, so it did not exist. The header now animates as its own documentation always claimed.",
  },
  {
    version: "7.0.0",
    date: "2026-07-16",
    kind: "improved",
    title: "Button and Badge variants moved to core, shared by every binding",
    detail:
      "buttonVariants and badgeVariants are still exported from your binding and produce byte-identical classes — verified by diffing the published stylesheet across the move. They were duplicated per binding with nothing asserting the copies agreed.",
  },
  {
    version: "6.0.0",
    date: "2026-07-16",
    kind: "breaking",
    title: "Pivot: the Solid workbench is laid out like React's",
    detail:
      "Solid folded the toolbar into the Available Fields header and stacked Values and Rows in a fixed sidebar with Columns over the grid. It now renders React's shape: a toolbar bar, Available Fields, then Values | Rows | Columns as three equal columns. Your page will reflow, and the grid area no longer has a hardcoded height — set one on your own grid if you relied on it. No prop changed.",
  },
  {
    version: "6.0.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "Pivot: row and column counts respect your locale",
    detail:
      "Solid hardcoded Indian digit grouping, so 1234567 read as 12,34,567 for everyone. It now formats to the reader's locale, as React already did.",
  },
  {
    version: "6.0.0",
    date: "2026-07-16",
    kind: "fixed",
    title: "Pivot: warning alerts have their icon, and dead controls are gone",
    detail:
      "React's \"Value field required\" and \"Dimension required\" alerts drew an empty box where the icon belongs. In Solid, \"Clear filters\" could appear with nothing to clear, and Available fields had a remove button that moved the field to where it already was.",
  },
  {
    version: "5.0.0",
    date: "2026-07-16",
    kind: "breaking",
    title: "Pivot: available fields filter to one member at a time",
    detail:
      "React's available fields multi-selected; Solid's did not. A field in Available Fields is not placed yet, so its filter previews what is in there — one member. Placed fields (Rows, Columns, Values) still take as many as you like. The indicator is now a radio rather than a checkbox, because a square box promised a second click would add.",
  },
  {
    version: "4.0.0",
    date: "2026-07-15",
    kind: "breaking",
    title: "TypeScript types work now — and may surface real errors",
    detail:
      'package.json pointed "types" at a file the build never wrote, so every zen-ui import was silently `any`. Code that compiled against `any` now type-checks for real; errors that appear on upgrade were always there, just invisible.',
  },
  {
    version: "4.0.0",
    date: "2026-07-15",
    kind: "improved",
    title: "A Button costs 17 kB instead of 151 kB",
    detail:
      "The library was published as one bundled module and never declared sideEffects, so your bundler could drop nothing — importing one component gave you all of them. Nothing to change: rebuild and your bundle shrinks.",
  },
  {
    version: "4.0.0",
    date: "2026-07-15",
    kind: "fixed",
    title: "dist/ is one file per module",
    detail:
      "Deep paths into dist/ have changed. They were never a supported API — import from the package entry.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "DynamicDateRange — date filters that stay current",
    detail:
      'Pick "Last 7 days" or "This quarter" and the filter saves the period, not the dates. Reopen it next month and it still means the last seven days.',
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "Carousel — a swipeable strip of slides",
    detail:
      "Every child becomes a slide. Swipe, arrows, dots and the keyboard all work; it never moves on its own.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "ColorPicker — a palette, a hex field and the system picker",
    detail: "Restrict it to your brand colours, or let people type any hex.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "MaskInput — inputs that hold their shape",
    detail: "Phone numbers, dates and reference codes format themselves as you type.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "The application frame: ShellBar, DynamicPage, ObjectPage and more",
    detail:
      "The pieces a real app is built from — a global header, a collapsing page header, master-detail columns and anchored sections.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "Enterprise dialogs: FilterBar, ValueHelp, SelectDialog, ViewSettings",
    detail: "Filtering, lookups and view settings, without building them again.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "new",
    title: "StatCard and PageHeader",
    detail: "A labelled figure with a trend, and a page title with a way back.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "improved",
    title: "Combobox and MultiCombobox can create new options",
    detail: 'Type something that is not on the list and add it, without leaving the field.',
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "improved",
    title: "Half stars on Rating, marks on Slider, and a scale layout for Likert",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "fixed",
    title: "Dialogs and sheets are readable in dark mode",
    detail:
      "They painted a dark panel but left the text black. The panel now carries its own text colour, so it cannot inherit the wrong one from the page around it.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "fixed",
    title: "Rounded-corner overrides now actually apply",
    detail:
      "Passing a corner radius to a component was silently ignored in some combinations. It is not any more.",
  },
  {
    version: "3.0.0",
    date: "2026-07-15",
    kind: "breaking",
    title: "zen-ui no longer restyles the page around it",
    detail:
      "The library used to change your document's base font size. It now only styles its own elements. If you relied on the old reset, import the /preflight stylesheet.",
  },
];

/**
 * Within a version, the order a reader needs — not the order they were typed.
 * A breaking change is the one note someone cannot afford to miss, so it must
 * never be the note that falls off the end of the cap.
 */
const KIND_PRIORITY: Record<ReleaseNoteKind, number> = {
  breaking: 0,
  new: 1,
  improved: 2,
  fixed: 3,
};

/**
 * The most recent `n`. The dialog says when it is showing fewer than all.
 *
 * Versions stay in the order they are authored (newest first); only the notes
 * WITHIN a version are reordered, by how much they matter. Sorting across
 * versions would need semver comparison and would lie about chronology, and a
 * comparator that returns 0 for different versions is not transitive — so this
 * groups first and sorts inside each group instead.
 */
export const recentReleaseNotes = (n = 10, binding?: ReleaseBinding): ReleaseNote[] => {
  const byVersion = new Map<string, ReleaseNote[]>();
  for (const note of notesFor(binding)) {
    const group = byVersion.get(note.version) ?? [];
    group.push(note);
    byVersion.set(note.version, group);
  }
  // Map iterates in insertion order, so the versions keep their authored order.
  // Array.sort is stable, so notes of equal priority keep theirs too.
  return [...byVersion.values()]
    .flatMap((group) => [...group].sort((a, b) => KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind]))
    .slice(0, n);
};

/**
 * The notes that belong to `binding`, newest first. With no binding, every note —
 * which is what the pre-split callers, and anything binding-agnostic, want.
 */
export const notesFor = (binding?: ReleaseBinding): ReleaseNote[] =>
  binding ? RELEASE_NOTES.filter((n) => !n.bindings || n.bindings.includes(binding)) : RELEASE_NOTES;

/**
 * The newest version `binding` has released, by authored order. This is what a
 * demo's New/Updated marks expire against — a binding's own latest release, not
 * whichever binding shipped most recently.
 */
export const latestVersionFor = (binding?: ReleaseBinding): string =>
  notesFor(binding)[0]?.version ?? "0.0.0";

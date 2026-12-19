/**
 * The single source of truth for the sidebar and the landing-page catalogue.
 *
 * Adding a component: add it here, add its route in main.ts. Nothing else. The
 * other two bindings kept two hand-maintained lists that drifted 16 entries apart
 * before `check:nav` started re-deriving the truth from the router.
 *
 * `source` is the demo file "View code" opens, guarded by `bun run check:nav`,
 * which re-derives route -> component -> file from main.ts and compares. Left
 * alone these rot: a demo gets renamed, the link keeps working, and it opens the
 * wrong file for a visitor and nobody else.
 *
 * ONE ENTRY PER LINE, deliberately. check:nav matches an entry with
 * `\{[^{}\n]*to:\s*"…"[^{}\n]*\}` — a single-line object — which is the shape
 * React's nav.ts already uses. Reformatting these across lines does not fail the
 * check; it makes the entry invisible TO the check, which silently stops guarding
 * the source path. That is worse than a failure and is exactly what happened here
 * once already.
 */

import { latestVersionFor } from "@algorisys/zen-ui-core/release-notes";

export type NavItem = {
  to: string;
  label: string;
  /** Shown on the landing page. Omitted for non-component routes. */
  description?: string;
  /** Repo-relative path to the demo file behind this route. */
  source?: string;
  /**
   * The version this component first ships in. While that is the current
   * release's minor version or a later one, the sidebar and the catalogue mark
   * it "New"; one minor release later the mark goes by itself, so nobody has
   * to remember to take it off.
   */
  since?: string;
  /**
   * The version this component last changed in (a feature or a fix worth
   * knowing). While that is the current release's minor or later, and it is
   * not New, the sidebar and the catalogue mark it "Updated"; like New, the
   * mark goes by itself one minor release later. Set it when you change a
   * component, alongside the CHANGELOG entry.
   */
  updated?: string;
};

/** "12.2.0" -> 12002: major and minor, comparable as a number. */
const minorOf = (version: string) => {
  const [major = 0, minor = 0] = version.split(".").map(Number);
  return major * 1000 + minor;
};

/** Against THIS binding's latest release — bindings are versioned independently. */
const currentMinor = () => minorOf(latestVersionFor("web-components"));

/** Whether an entry is marked New, against this binding's latest release. */
export const isNew = (item: NavItem): boolean => !!item.since && minorOf(item.since) >= currentMinor();

/** Whether an entry is marked Updated: changed in this release line, and not New. */
export const isUpdated = (item: NavItem): boolean =>
  !isNew(item) && !!item.updated && minorOf(item.updated) >= currentMinor();

export type NavGroup = {
  title: string;
  items: NavItem[];
  /** Groups flagged `catalogue: false` are sidebar-only. */
  catalogue?: boolean;
  /** Whether the group's items count toward the header's component tally. */
  components?: boolean;
};

export const NAV: NavGroup[] = [
  {
    title: "Getting started",
    catalogue: false,
    components: false,
    items: [
      { to: "/", label: "Welcome", description: "", source: "packages/web-components/src/demos/welcome.ts" },
      { to: "/customizing", label: "Customizing", description: "", source: "packages/web-components/src/demos/customizing.ts" },
    ],
  },
  {
    title: "Components",
    items: [
      { to: "/button", label: "Button", description: "Variant × color × size × shape, polymorphic via `as`, loading state", source: "packages/web-components/src/demos/button.ts" },
      { to: "/badge", label: "Badge", description: "Styled span; the whole component is variants, cn() and the prefix", source: "packages/web-components/src/demos/badge.ts" },
      { to: "/collapsible", label: "Collapsible", description: "One region that shows and hides: the single disclosure that Accordion is too much for", source: "packages/web-components/src/demos/collapsible.ts" },
      { to: "/accordion", label: "Accordion", description: "Collapsible sections; single + multiple, keyboard nav, real height animation", source: "packages/web-components/src/demos/accordion.ts" },
      { to: "/tabs", label: "Tabs", description: "Roving focus, underline + pills, controlled and uncontrolled", source: "packages/web-components/src/demos/tabs.ts", updated: "12.3.0" },
      { to: "/label", label: "Label", description: "The <label> for a control outside a Form; required marker, sizes, peer-disabled dimming", source: "packages/web-components/src/demos/label.ts" },
      { to: "/native-select", label: "NativeSelect", description: "The platform <select>, styled to match Input. Submits with no hidden input and opens as the OS picker on a phone", source: "packages/web-components/src/demos/native-select.ts", updated: "13.3.0" },
      { to: "/input", label: "Input + MaskInput", description: "MaskInput drives core's mask engine — the same applyMask() React and Solid call", source: "packages/web-components/src/demos/input.ts", updated: "13.3.0" },
      { to: "/search", label: "Search", description: "Search field with a magnifier, a clear button and sm / md / lg sizes. The affordance zen-ui used to inline seven times", source: "packages/web-components/src/demos/search.ts" },
      { to: "/password-input", label: "PasswordInput", description: "Password field with a show / hide toggle; every native input prop passes through", source: "packages/web-components/src/demos/password-input.ts" },
      { to: "/select", label: "Select", description: "Listbox on a trigger; the known React/Solid divergence, decided here", source: "packages/web-components/src/demos/select.ts", updated: "13.7.0" },
      { to: "/combobox", label: "Combobox + Async", description: "Searchable single-select; sync `options` or async `onSearch` with debounce + abort, plus a creatable row", source: "packages/web-components/src/demos/combobox.ts", updated: "14.9.0" },
      { to: "/tree-select", label: "TreeSelect", description: "Pick one node from a hierarchy (accounts, item groups): type to search, matches shown under their ancestors", source: "packages/web-components/src/demos/tree-select.ts", since: "12.3.0" },
      { to: "/lookup-field", label: "LookupField", description: "Pick a row from a table of choices (items, customers): column headers, search across the columns in any order, server results, the chosen row returned whole; F4 opens the full search", source: "packages/web-components/src/demos/lookup-field.ts", since: "12.3.0" },
      { to: "/dialog", label: "Dialog", description: "Portal, focus trap, scroll lock, Escape and click-outside — all hand-written", source: "packages/web-components/src/demos/dialog.ts", updated: "14.9.0" },
      { to: "/shortcuts", label: "Shortcuts", description: "Kbd key caps, useShortcut with scopes, and a ? overlay listing every key: one chord string, spelled per platform", source: "packages/web-components/src/demos/shortcuts.ts", since: "12.3.0" },
      { to: "/separator", label: "Separator", description: "Radix Separator — horizontal / vertical with decorative semantics", source: "packages/web-components/src/demos/separator.ts" },
      { to: "/progress", label: "Progress", description: "Determinate progress indicator — sizes × colors, accessible value", source: "packages/web-components/src/demos/progress.ts" },
      { to: "/loading", label: "Loading", description: "Animated spinner with sr-only label, color=current for buttons", source: "packages/web-components/src/demos/loading.ts" },
      { to: "/skeleton", label: "Skeleton", description: "Animated muted-box placeholder", source: "packages/web-components/src/demos/skeleton.ts" },
      { to: "/avatar", label: "Avatar", description: "Radix Avatar — image + initials fallback + stacked group", source: "packages/web-components/src/demos/avatar.ts" },
      { to: "/link", label: "Link", description: "Styled anchor; real &lt;a&gt; always, external, inline, disabled", source: "packages/web-components/src/demos/link.ts" },
      { to: "/theme", label: "Theme", description: "Scopes a theme to a subtree: a dark panel inside a light page; nests, no JS", source: "packages/web-components/src/demos/theme.ts", updated: "12.9.0" },
      { to: "/localization", label: "Localization", description: "Translate every built-in string through LocaleProvider (any subset; the rest stays English), with plural rules per language; set the locale and currency numbers and dates use", source: "packages/web-components/src/demos/localization.ts", since: "12.3.0" },
      { to: "/message-popover", label: "MessagePopover", description: "Aggregated form validation grouped by severity; click a message to land on the field", source: "packages/web-components/src/demos/message-popover.ts" },
      { to: "/direction", label: "DirectionProvider", description: "Right-to-left support. Tells menus, tabs and sliders which way the page reads", source: "packages/web-components/src/demos/direction.ts" },
      { to: "/stack", label: "Stack", description: "Minimal flexbox layout primitive: a thin div laying children out in a row or column with configurable alignment, wrapping, gap and padding.", source: "packages/web-components/src/demos/stack.ts" },
      { to: "/stat-card", label: "StatCard", description: "A labelled figure with an icon, a delta and somewhere to go", source: "packages/web-components/src/demos/stat-card.ts", updated: "12.3.0" },
      { to: "/tile", label: "Tile", description: "A launchpad: tiles with a mark, a name and a live count, in a grid that is one tab stop with arrow keys", source: "packages/web-components/src/demos/tile.ts", since: "12.3.0" },
      { to: "/card", label: "Card", description: "Generic surface primitive with a compound Header / Content / Footer API and three variants (elevated · outlined · ghost)", source: "packages/web-components/src/demos/card.ts", updated: "13.3.0" },
      { to: "/paper", label: "Paper", description: "Document surface with a reading measure, document typography and a paper Dialog variant", source: "packages/web-components/src/demos/paper.ts" },
      { to: "/empty-state", label: "EmptyState", description: "First-run / no-data / no-results surface; icon + title + description + actions", source: "packages/web-components/src/demos/empty-state.ts" },
      { to: "/alert", label: "Alert", description: "Inline semantic callout; compound Icon / Title / Description / Actions API", source: "packages/web-components/src/demos/alert.ts", updated: "14.9.0" },
      { to: "/fab", label: "FAB", description: "Fixed-position Button wrapper for a floating action button, with speed-dial composition", source: "packages/web-components/src/demos/fab.ts" },
      { to: "/banner", label: "Banner", description: "Page-top persistent callout — verification reminders, maintenance windows, impersonation", source: "packages/web-components/src/demos/banner.ts" },
      { to: "/breadcrumb", label: "Breadcrumb", description: "Hierarchical navigation path; collapsible ellipsis for deep trees", source: "packages/web-components/src/demos/breadcrumb.ts", updated: "12.3.0" },
      { to: "/page", label: "Page + Bar", description: "The Page whole-screen container and the three-slot Bar row — the structural frame pieces", source: "packages/web-components/src/demos/page.ts" },
      { to: "/switch", label: "Switch", description: "Boolean toggle — sizes, controlled / uncontrolled, hidden-checkbox form submission", source: "packages/web-components/src/demos/switch.ts", updated: "14.9.0" },
      { to: "/number-field", label: "NumberField", description: "Number input with −/+ stepper, clamp, decimal step", source: "packages/web-components/src/demos/number-field.ts", updated: "14.2.1" },
      { to: "/amount-field", label: "AmountField and QuantityField", description: "Amounts and quantities typed the way clerks do (1,25,000, 2.5L, 1.2Cr), formatted in the locale with the currency's own precision; LocaleProvider sets locale and currency once", source: "packages/web-components/src/demos/amount-field.ts", since: "12.3.0" },
      { to: "/textarea", label: "Textarea", description: "Plain styled <textarea> primitive, all native attrs", source: "packages/web-components/src/demos/textarea.ts" },
      { to: "/slider", label: "Slider", description: "Single-thumb or multi-thumb range slider — pointer drag, keyboard control, ARIA, marks, vertical orientation", source: "packages/web-components/src/demos/slider.ts", updated: "14.10.0" },
      { to: "/checkbox", label: "Checkbox", description: "Tri-state checkbox (true / false / indeterminate) with a single prop, sizes, and native form submission", source: "packages/web-components/src/demos/checkbox.ts", updated: "14.9.0" },
      { to: "/phone-input", label: "PhoneInput", description: "Composition: Select (country) + Input (number)", source: "packages/web-components/src/demos/phone-input.ts" },
      { to: "/time-picker", label: "TimePicker", description: "Segmented HH:MM(:SS) input, 12h / 24h, AM/PM, auto-advance + arrow stepping", source: "packages/web-components/src/demos/time-picker.ts" },
      { to: "/radio-group", label: "RadioGroup", description: "Roving tabindex, arrow-key nav, form submission", source: "packages/web-components/src/demos/radio-group.ts", updated: "14.9.0" },
      { to: "/tag-input", label: "TagInput", description: "Type + Enter chip input; comma-paste splits, Backspace removes, per-tag validator, max-N", source: "packages/web-components/src/demos/tag-input.ts" },
      { to: "/pagination", label: "Pagination", description: "Page navigation with truncated ranges; paginationRange() helper", source: "packages/web-components/src/demos/pagination.ts" },
      { to: "/sheet", label: "Sheet / Drawer", description: "Slide-in side panel on hand-written portal/focus-trap/scroll-lock; right / left / top / bottom", source: "packages/web-components/src/demos/sheet.ts" },
      { to: "/otp", label: "InputOTP", description: "one input per digit, zero-dep; paste / autocomplete / a11y", source: "packages/web-components/src/demos/otp.ts" },
      { to: "/mask-input", label: "MaskInput", description: "Fixed-template input (99-9999, aa-99). The mask decides what may be typed", source: "packages/web-components/src/demos/mask-input.ts" },
      { to: "/popover", label: "Popover", description: "Anchored panel; trigger + separate anchor, side/align with collision flip", source: "packages/web-components/src/demos/popover.ts", updated: "13.3.0" },
      { to: "/tooltip", label: "Tooltip", description: "Hover/focus bubble on a trigger; hand-written portal, collision positioning, delay, and dismissal", source: "packages/web-components/src/demos/tooltip.ts", updated: "14.10.0" },
      { to: "/nps", label: "NPS", description: "Net Promoter Score 0-10 strip with detractor / passive / promoter color buckets", source: "packages/web-components/src/demos/nps.ts" },
      { to: "/likert", label: "Likert", description: "n-point attitudinal scale; segmented, stacked and scale layouts, custom option sets", source: "packages/web-components/src/demos/likert.ts", updated: "14.9.0" },
      { to: "/rating", label: "Rating", description: "5-star rating input; hover preview, arrow-key nav, sm / md / lg, customizable max", source: "packages/web-components/src/demos/rating.ts" },
      { to: "/scroll-area", label: "ScrollArea", description: "Custom scrollbars over native scrolling, both axes — hand-written, no primitive library", source: "packages/web-components/src/demos/scroll-area.ts" },
      { to: "/stepper", label: "Stepper", description: "Multi-step wizard for onboarding + journey apps (horizontal / vertical, linear / non-linear)", source: "packages/web-components/src/demos/stepper.ts", updated: "12.3.0" },
      { to: "/carousel", label: "Carousel", description: "Scroll-snap slide strip; every child is a slide, no autoplay", source: "packages/web-components/src/demos/carousel.ts" },
      { to: "/dropdown-menu", label: "DropdownMenu", description: "Action menus, sub-menus, checkbox/radio items — positioning, keyboard nav and dismissal all hand-written", source: "packages/web-components/src/demos/dropdown-menu.ts", updated: "12.3.0" },
      { to: "/context-menu", label: "ContextMenu", description: "Right-click menus at the pointer, from the keyboard (menu key, Shift+F10) and on long press", source: "packages/web-components/src/demos/context-menu.ts", since: "12.3.0" },
      { to: "/file-upload", label: "FileUpload", description: "Drag-and-drop or browse; accept / max-size / max-files validation with an inline removable file list", source: "packages/web-components/src/demos/file-upload.ts", updated: "12.3.0" },
      { to: "/color-picker", label: "ColorPicker", description: "Swatch palette + the platform picker; hex in, hex out", source: "packages/web-components/src/demos/color-picker.ts" },
      { to: "/multi-combobox", label: "MultiCombobox", description: "Multi-select Combobox with chip trigger + overflow collapse + sync / async option loading", source: "packages/web-components/src/demos/multi-combobox.ts", updated: "12.8.1" },
      { to: "/sidebar", label: "Sidebar", description: "Collapsible navigation shell; provider + trigger + grouped menu", source: "packages/web-components/src/demos/sidebar.ts", updated: "14.10.0" },
      { to: "/date-input", label: "DateInput", description: "Type a date the way clerks do (150326, t, +7) in the locale's order, with the calendar as a second way in; impossible dates are kept and flagged, never rolled over", source: "packages/web-components/src/demos/date-input.ts", since: "12.3.0" },
      { to: "/date-picker", label: "DatePicker", description: "Trigger-anchored date picker plus a from-scratch inline Calendar (single/multiple/range)", source: "packages/web-components/src/demos/date-picker.ts", updated: "14.7.0" },
      { to: "/notifications-inbox", label: "NotificationsInbox", description: "Bell icon + popover panel; day-grouped feed with unread badge + per-row actions", source: "packages/web-components/src/demos/notifications-inbox.ts" },
      { to: "/virtualized-items", label: "Virtualized items", description: "A windowed scrolling viewport that mounts only the visible rows of a huge list, from a dense array or a server-paged sparse source", source: "packages/web-components/src/demos/virtualized-items.ts" },
      { to: "/lazy-options", label: "Lazy options", description: "VirtualizedItems: drop-in windowing for huge option lists inside Combobox / Select", source: "packages/web-components/src/demos/lazy-options.ts" },
      { to: "/date-time-picker", label: "DateTimePicker", description: "Calendar + TimePicker in one Popover; preserves time-of-day on day changes", source: "packages/web-components/src/demos/date-time-picker.ts", updated: "14.7.0" },
      { to: "/date-range-picker", label: "DateRangePicker", description: "Two-month side-by-side calendar in a Popover; range anchoring, controlled / uncontrolled", source: "packages/web-components/src/demos/date-range-picker.ts", updated: "14.7.0" },
      { to: "/dynamic-date-range", label: "DynamicDateRange", description: "Semantic periods such as \"Last 7 days\" and \"This quarter\". Stores the period, not today's two dates", source: "packages/web-components/src/demos/dynamic-date-range.ts", updated: "13.3.0" },
      { to: "/toast", label: "Toast", description: "Radix-parity toasts — imperative toast() plus a Toaster() viewport; variants, actions, plus hand-written timer, hover-pause, swipe-to-dismiss and ARIA live region", source: "packages/web-components/src/demos/toast.ts", updated: "14.6.1" },
      { to: "/barcode", label: "QRCode and Barcode", description: "Draw codes as SVG for screens and print: QR (the e-invoice's signed QR, gate passes; error correction L to H), Code 128, EAN-13 and Code 39, dark on light in every theme", source: "packages/web-components/src/demos/barcode.ts", since: "12.3.0" },
      { to: "/qr-scanner", label: "QRScanner", description: "Camera-based QR / barcode scanner; native BarcodeDetector + custom-decoder escape hatch", source: "packages/web-components/src/demos/qr-scanner.ts" },
      { to: "/data-table", label: "DataTable", description: "A headless data grid — columns, sorting, pagination, row selection, and row virtualization — hand-written with no table library", source: "packages/web-components/src/demos/data-table.ts", updated: "14.8.0" },
      { to: "/tree-table", label: "TreeTable", description: "Hierarchical rows; chevron indents inside the first column, filter keeps ancestors", source: "packages/web-components/src/demos/tree-table.ts", updated: "13.3.0" },
      { to: "/micro-chart", label: "Micro charts", description: "Sparkline-sized trend marks for a table cell or card: line, bar, bullet, delta, radial", source: "packages/web-components/src/demos/micro-chart.ts", updated: "12.3.0" },
      { to: "/timeline", label: "Timeline", description: "Ordered list of events with a rail, markers, timestamps and date groups", source: "packages/web-components/src/demos/timeline.ts" },
      { to: "/upload-collection", label: "UploadCollection", description: "The list of uploaded files: progress, rename, delete, retry; the result FileUpload has no view for", source: "packages/web-components/src/demos/upload-collection.ts" },
      { to: "/recurrence-picker", label: "RecurrencePicker", description: "Edit how an event repeats: daily, weekly on chosen days, monthly on a day or the third Tuesday, yearly; every N; ends never, after N or on a date; as an iCalendar RRULE, with a readable summary, never rewriting a rule it cannot show", source: "packages/web-components/src/demos/recurrence-picker.ts", since: "13.10.0" },
      { to: "/reminder-picker", label: "ReminderPicker", description: "Edit an event's reminders as minutes before the start: presets and a custom amount, sorted and never duplicated; it edits them, it does not send them", source: "packages/web-components/src/demos/reminder-picker.ts", since: "13.10.0" },
      { to: "/event-calendar", label: "EventCalendar", description: "A person's or a team's calendar: month page, week and day time grids, agenda; drag to move and resize, drag across empty time to create, tasks, reminder and repeat marks, RRULE expansion; it proposes, you apply", source: "packages/web-components/src/demos/event-calendar.ts", since: "13.9.0", updated: "13.13.0" },
      { to: "/planning-calendar", label: "PlanningCalendar", description: "Resource-by-time grid: rows of people or rooms, appointments as blocks, day / week / month views; drag or Alt+arrow to reschedule, across rows if allowed; it proposes, you apply", source: "packages/web-components/src/demos/planning-calendar.ts", updated: "13.12.2" },
      { to: "/gantt", label: "Gantt", description: "Project schedule: a collapsing task tree beside bars on a shared clock, with percent-complete fills, slip chips, dependency arrows, milestone diamonds and planned-vs-actual bars; opens on a fit axis taken from the data, one tab stop with arrow-key grid navigation", source: "packages/web-components/src/demos/gantt.ts", updated: "13.8.0" },
      { to: "/production-schedule", label: "ProductionSchedule", description: "Shop-floor schedule: work centres as rows holding many operations in lanes, changeovers drawn as time the machine is busy making nothing, finite capacity with overload, and a load histogram of booked over available WORKING hours", source: "packages/web-components/src/demos/production-schedule.ts", updated: "13.5.0" },
      { to: "/state-pill", label: "StatePill", description: "A machine\u2019s state as a labelled pill: running, stopped, setup, planned stops and no data, from one shared vocabulary that also says how OEE counts the time", source: "packages/web-components/src/demos/state-pill.ts", since: "12.9.0" },
      { to: "/oee-gauge", label: "OeeGauge", description: "OEE as a half-circle gauge with Availability, Performance and Quality underneath. Computed from counts and times, banded against a plant\u2019s own targets, and honest about what it cannot compute", source: "packages/web-components/src/demos/oee-gauge.ts", since: "12.9.0" },
      { to: "/state-timeline", label: "StateTimeline", description: "A machine\u2019s states along a shift, every stretch exactly as wide as its duration. Holes in the record hatched as no data, clickable stops, event markers, an axis in the plant\u2019s timezone; stack them to compare machines", source: "packages/web-components/src/demos/state-timeline.ts", since: "12.9.0" },
      { to: "/andon", label: "AndonTile / AndonBoard", description: "The plant board read from across the room: one tile per machine with its state, cause and a downtime clock (never an uptime one), optional trouble-first sorting, and a board that says when its data has stopped updating", source: "packages/web-components/src/demos/andon.ts", since: "12.9.0" },
      { to: "/reason-code-picker", label: "ReasonCodePicker", description: "A touch grid for saying why a machine stopped or a part was scrapped: big targets, category chips, search by words or code, and arrow keys that never record a reason on the way past", source: "packages/web-components/src/demos/reason-code-picker.ts", since: "12.9.0" },
      { to: "/scan-input", label: "ScanInput", description: "A field for a USB barcode scanner. Tells a scan from typing by timing, can refuse typed codes, checks each code through one callback, and can catch scans made anywhere on a station page", source: "packages/web-components/src/demos/scan-input.ts", since: "12.9.0" },
      { to: "/production-progress", label: "ProductionProgress", description: "A work order\u2019s good and scrap against its target: scrap shown and never counted toward the target, over-production reported, a sliver once work starts, and optional cartons or pallets as segments", source: "packages/web-components/src/demos/production-progress.ts", since: "12.9.0" },
      { to: "/measurement-input", label: "MeasurementInput", description: "An inspection reading checked against its limits as it is typed: pass, near a limit or out in words, a scale showing the tolerance and warning bands, locale-aware decimals, one-sided specs", source: "packages/web-components/src/demos/measurement-input.ts", since: "12.9.0" },
      { to: "/step-runner", label: "StepRunner", description: "Operator work instructions one step at a time: enforced order, checklists that must all be ticked, measurements that must be in tolerance, issues that hold the line, and the reason written when a step cannot complete yet", source: "packages/web-components/src/demos/step-runner.ts", since: "12.9.0" },
      { to: "/live-indicator", label: "LiveIndicator", description: "Whether a live screen is current: \u201cUpdated 12s ago\u201d, turning to a warning when data stops arriving and to offline when the connection drops, announced to screen readers once per change", source: "packages/web-components/src/demos/live-indicator.ts", since: "12.9.0" },
      { to: "/shift-navigator", label: "ShiftNavigator", description: "Step through a plant\u2019s shifts in the plant\u2019s own timezone. Night shifts belong to the day they start, daylight-saving days keep wall-clock times, and next stops at now unless the screen plans ahead", source: "packages/web-components/src/demos/shift-navigator.ts", since: "12.9.0" },
      { to: "/planned-vs-actual", label: "PlannedVsActual", description: "Pieces made this shift against the plan: the gap in words, what was made against what was planned so far, where the pace will end up, and a chart of plan and counter readings up to now", source: "packages/web-components/src/demos/planned-vs-actual.ts", since: "12.9.0" },
      { to: "/rate-bars", label: "RateBars", description: "Output in equal time buckets, each bar coloured by what the machine was doing (a short green bar ran slow, a red stub stopped), with the rate now, the average and the target", source: "packages/web-components/src/demos/rate-bars.ts", since: "12.9.0" },
      { to: "/line-card", label: "LineCard", description: "One production line at a glance: state, the order it is running, good and scrap against target, and when it will finish or why it is not moving", source: "packages/web-components/src/demos/line-card.ts", since: "12.9.0" },
      { to: "/capacity-heatmap", label: "CapacityHeatmap", description: "Booked hours against available hours, resource by period: a real table whose wash deepens with load, with over-capacity and work booked on a closed line drawn as alarms, totals that sum hours, and a drill-down on each cell", source: "packages/web-components/src/demos/capacity-heatmap.ts", since: "12.9.0" },
      { to: "/column-mapper", label: "ColumnMapper", description: "Map a spreadsheet\u2019s columns onto your fields: matched by name, never guessed, with every problem in words and a preview of the first rows marking each cell that will not import", source: "packages/web-components/src/demos/column-mapper.ts", since: "12.9.0", updated: "14.3.0" },
      { to: "/genealogy-graph", label: "GenealogyGraph", description: "Trace a lot, order or unit both ways: what it was made from and what it went into, each step a column, click any item to trace from it, and a trace cut short says so", source: "packages/web-components/src/demos/genealogy-graph.ts", since: "12.9.0" },
      { to: "/routing-graph", label: "RoutingGraph", description: "A process\u2019s steps and which must finish before which: laid out by longest path, step status for the operator, and editing by keyboard or pointer that refuses any link closing a loop", source: "packages/web-components/src/demos/routing-graph.ts", since: "12.9.0" },
      { to: "/form", label: "Form (RHF + Zod)", description: "createForm() controller + any zod-shaped schema; FormField wires a11y/errors (React's FormControl Slot, without a Slot), plus Bound* field wrappers", source: "packages/web-components/src/demos/form.ts" },
      { to: "/pivot", label: "Pivot", description: "Drag-and-drop pivot builder; fields into zones, 2D-windowed grid", source: "packages/web-components/src/demos/pivot.ts", updated: "13.3.0" },
      { to: "/media-timeline", label: "MediaTimeline", description: "Filmstrip trim track with draggable ranges over thumbnails, a playhead, hover scrub and zoom. The app owns the state", source: "packages/web-components/src/demos/media-timeline.ts" },
      { to: "/waveform", label: "Waveform", description: "Audio peaks lane with a draggable, trimmable clip window; shares a zoom with MediaTimeline so lanes align", source: "packages/web-components/src/demos/waveform.ts" },
      { to: "/countdown", label: "TimerBadge / TestCountdownBar", description: "Exam clock that counts to a deadline, with colour thresholds, an auto-expire hook and a sticky bar", source: "packages/web-components/src/demos/countdown.ts" },
      { to: "/spreadsheet-grid", label: "SpreadsheetGrid / SheetCalculator", description: "Editable cells with a real formula evaluator; errors render as errors, never a plausible number", source: "packages/web-components/src/demos/spreadsheet-grid.ts", updated: "12.13.0" },
      { to: "/proctor", label: "ProctorStreamGrid / ProctorFlagOverlay", description: "Live candidate tiles with violation flags; displays streams, does not detect anything", source: "packages/web-components/src/demos/proctor.ts" },
      { to: "/chunk-uploader", label: "ChunkUploader", description: "Upload a large file in pieces, with bounded retries, exponential backoff, pause and resume", source: "packages/web-components/src/demos/chunk-uploader.ts" },
      { to: "/diff-view", label: "DiffView", description: "What changed between two snapshots: added, removed and changed rows for an audit payload or a revision", source: "packages/web-components/src/demos/diff-view.ts" },
      { to: "/splitter", label: "Splitter", description: "Resizable panes. Drag the divider or move it with the arrow keys; percentages, collapse, full WAI-ARIA separator", source: "packages/web-components/src/demos/splitter.ts" },
      { to: "/sortable-list", label: "SortableList", description: "Reorder a list by dragging or entirely by keyboard; the app owns the order", source: "packages/web-components/src/demos/sortable-list.ts" },
    ],
  },
  {
    title: "Heavy / optional (lazy peer deps)",
    items: [
      { to: "/rich-text", label: "RichText (jodit)", description: "Lazy-loaded WYSIWYG editor; jodit is an optional peer dep", source: "packages/web-components/src/demos/rich-text.ts", updated: "13.3.0" },
      { to: "/camera", label: "Camera (webcam)", description: "Webcam capture via getUserMedia; onCapture returns a data-URL screenshot painted from an offscreen canvas", source: "packages/web-components/src/demos/camera.ts" },
      { to: "/map", label: "Map (leaflet)", description: "Lazy-loaded map with markers; leaflet is an optional peer dep", source: "packages/web-components/src/demos/map.ts" },
      { to: "/chart", label: "Chart", description: "Line / bar / area / pie / donut; dependency-free SVG in the vanilla binding", source: "packages/web-components/src/demos/chart.ts" },
      { to: "/analytic-chart", label: "AnalyticChart", description: "Interactive business charts: bar, line, area, combo with two axes, pie, donut, waterfall, funnel, gauge, heatmap, scatter, treemap, and your own types; click to drill down or filter, a table view, PNG and CSV download", source: "packages/web-components/src/demos/analytic-chart.ts", since: "12.4.0", updated: "12.9.0" },
      { to: "/code-editor", label: "CodeEditor / IDEWindow", description: "Monaco wrapper with language, theme, read-only and a Ctrl+Enter run hook. File list beside it", source: "packages/web-components/src/demos/code-editor.ts" },
      { to: "/document-viewer", label: "DocumentViewer", description: "Show a scanned document (image or PDF) with zoom, fit, rotate and page count. The other half of FileUpload", source: "packages/web-components/src/demos/document-viewer.ts" },
      { to: "/diagram-canvas", label: "DiagramCanvas / ArchitectureDraw", description: "Embedded diagrams.net or YappyDraw editor over postMessage; draw.io XML or Yappy JSON in and out", source: "packages/web-components/src/demos/diagram-canvas.ts" },
    ],
  },
  {
    title: "Zen-shaped",
    items: [
      { to: "/icon", label: "Icon", description: "The shared zen-ui icon set, rendered straight from core's geometry", source: "packages/web-components/src/demos/icon.ts", updated: "14.8.0" },
      { to: "/object", label: "Object atoms", description: "ObjectStatus / ObjectNumber / ObjectIdentifier / ObjectMarker", source: "packages/web-components/src/demos/object.ts", updated: "12.3.0" },
      { to: "/button-family", label: "Button family", description: "ToggleButton, SegmentedButton, SplitButton", source: "packages/web-components/src/demos/button-family.ts", updated: "12.3.0" },
      { to: "/document-tabs", label: "Document tabs", description: "A workspace's open documents as closable, pinnable tabs with an all-tabs menu", source: "packages/web-components/src/demos/document-tabs.ts", since: "12.3.0" },
      { to: "/tree", label: "Tree", description: "Hierarchical expandable list with full ARIA keyboard navigation", source: "packages/web-components/src/demos/tree.ts", updated: "12.13.0" },
      { to: "/toolbar", label: "Toolbar", description: "Actions that collapse into an overflow menu when they do not fit", source: "packages/web-components/src/demos/toolbar.ts" },
    ],
  },
  {
    title: "Zen table ecosystem",
    items: [
      { to: "/filter-bar", label: "FilterBar", description: "List Report filter area with fields, Go and Adapt filters", source: "packages/web-components/src/demos/filter-bar.ts" },
      { to: "/select-dialog", label: "SelectDialog", description: "Searchable list picker. Single selection commits on click, multiple on OK", source: "packages/web-components/src/demos/select-dialog.ts" },
      { to: "/value-help", label: "ValueHelp", description: "F4 lookup dialog: the list picker plus a condition builder", source: "packages/web-components/src/demos/value-help.ts", updated: "12.3.0" },
      { to: "/view-settings", label: "ViewSettingsDialog", description: "Sort / group / filter settings; commits on OK", source: "packages/web-components/src/demos/view-settings.ts", updated: "12.3.0" },
      { to: "/filter-builder", label: "FilterBuilder", description: "Nested AND/OR conditions on any field as one serialisable object, for advanced list filters, report criteria and saved views; says in words what it filters", source: "packages/web-components/src/demos/filter-builder.ts", since: "12.3.0" },
      { to: "/view-manager", label: "ViewManager", description: "Saved views beside the page title: name, save, save as, set as default, manage and share a list screen's filters, sort and columns as one object; storage stays the app's", source: "packages/web-components/src/demos/view-manager.ts", since: "12.3.0" },
    ],
  },
  {
    title: "Zen app frame",
    items: [
      { to: "/page-header", label: "PageHeader", description: "A heading with a back affordance and one action. The light version of a page header", source: "packages/web-components/src/demos/page-header.ts" },
      { to: "/skip-to-content", label: "SkipToContent", description: "Keyboard bypass: the first Tab reveals a link that jumps past the app chrome to the content (WCAG 2.4.1)", source: "packages/web-components/src/demos/skip-to-content.ts" },
      { to: "/shellbar", label: "ShellBar", description: "Top-level app header with branding, search, actions and a profile menu", source: "packages/web-components/src/demos/shellbar.ts", updated: "12.3.0" },
      { to: "/status-bar", label: "StatusBar", description: "The strip along the bottom of an app or editor: text and clickable items on two sides, coloured chips for problems, and the least important items giving way first when it is narrow", source: "packages/web-components/src/demos/status-bar.ts", since: "12.11.0" },
      { to: "/flexible-column-layout", label: "FlexibleColumnLayout", description: "1–3 column master-detail frame with responsive collapse", source: "packages/web-components/src/demos/flexible-column-layout.ts" },
      { to: "/dynamic-page", label: "DynamicPage", description: "Title + header that snaps away on scroll; pinnable header", source: "packages/web-components/src/demos/dynamic-page.ts" },
      { to: "/object-page", label: "ObjectPageLayout", description: "Anchored sections with scroll-spy navigation", source: "packages/web-components/src/demos/object-page.ts", updated: "14.5.0" },
    ],
  },
  {
    // Screens, not components — assembled from what is already in the sidebar
    // above, so they do not count toward the component tally.
    title: "Patterns",
    components: false,
    items: [
      { to: "/list-report", label: "List Report", description: "FilterBar + DataTable: filter a set, read the result, act on a row", source: "packages/web-components/src/demos/list-report.ts" },
    ],
  },
];

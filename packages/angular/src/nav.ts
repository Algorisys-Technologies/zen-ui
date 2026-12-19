/**
 * Single source of truth for the demo's navigation AND its landing-page
 * catalogue. Both app.ts (sidebar) and demos/welcome.ts (cards) render from
 * this list, so the two cannot drift.
 *
 * Mirrors packages/react/src/nav.ts: same groups, same routes, same labels,
 * same order. Descriptions say what the ANGULAR component is. An entry is added
 * when its port (component, tests, demo page) is complete — the rest are
 * listed in scripts/port-queue.mjs. Entries stay on ONE line: check-nav and
 * check-parity read this file with a line-based regex.
 *
 * Adding a component: add it here, add its route in app.routes.ts.
 */

import { latestVersionFor } from "./release-notes";

export type NavItem = {
  to: string;
  label: string;
  /** Shown on the landing page. Omitted for non-component routes (Welcome). */
  description?: string;
  /** Repo-relative path to the demo file behind this route — what "View code" opens. Checked by check:nav. */
  source?: string;
  /** The version this component first ships in; marked "New" until one minor later. */
  since?: string;
  /** The version this component last changed in; marked "Updated" until one minor later. */
  updated?: string;
};

/** "12.2.0" -> 12002: major and minor, comparable as a number. */
const minorOf = (version: string) => {
  const [major = 0, minor = 0] = version.split(".").map(Number);
  return major * 1000 + minor;
};

const currentMinor = () => minorOf(latestVersionFor("angular"));

/** Whether an entry is marked New, against this binding's latest release. */
export const isNew = (item: NavItem): boolean => !!item.since && minorOf(item.since) >= currentMinor();

/** Whether an entry is marked Updated: changed in this release line, and not New. */
export const isUpdated = (item: NavItem): boolean =>
  !isNew(item) && !!item.updated && minorOf(item.updated) >= currentMinor();

export type NavGroup = {
  title: string;
  items: NavItem[];
  /** Groups flagged `catalogue: false` are sidebar-only (e.g. Getting started). */
  catalogue?: boolean;
  /** Whether this group's items count toward the header's component tally. Default true. */
  components?: boolean;
};

export const NAV: NavGroup[] = [
  {
    title: "Getting started",
    catalogue: false,
    items: [
      { to: "/", label: "Welcome", source: "packages/angular/src/demos/welcome.ts" },
      { to: "/customizing", label: "Customizing", source: "packages/angular/src/demos/customizing.ts" },
    ],
  },
  {
    title: "Components",
    items: [
      { to: "/button", label: "Button", description: "On the native <button>/<a>; CVA variants × colors × sizes × shapes, loading, icon slots", source: "packages/angular/src/demos/button.ts" },
      { to: "/tooltip", label: "Tooltip", description: "Hover/focus hint on the CDK overlay — Radix's delays, skip window, hoverable content, arrow", source: "packages/angular/src/demos/tooltip.ts", updated: "14.9.0" },
      { to: "/popover", label: "Popover", description: "Anchored panel on the CDK overlay; the trigger is your own element, side/align with flip, separate anchor", source: "packages/angular/src/demos/popover.ts" },
      { to: "/link", label: "Link", description: "Styled anchor on the native <a>; routerLink works as-is, external, disabled", source: "packages/angular/src/demos/link.ts" },
      { to: "/theme", label: "Theme", description: "Scopes a theme to a subtree — a dark panel inside a light page; nests, no JS", source: "packages/angular/src/demos/theme.ts" },
      { to: "/localization", label: "Localization", description: "Translate every built-in string through <zen-locale-provider> or provideLocale() (any subset; the rest stays English), with plural rules per language; set the locale and currency numbers and dates use", source: "packages/angular/src/demos/localization.ts" },
      { to: "/direction", label: "DirectionProvider", description: "Right-to-left support — dir for the DOM-reading components and CDK Directionality for overlays, so menus, tabs, sliders and tooltips agree", source: "packages/angular/src/demos/direction.ts" },
      { to: "/stack", label: "Stack", description: "Minimal flexbox layout primitive — a <zen-stack> laying children out in a row or column with configurable alignment, wrapping, gap and padding.", source: "packages/angular/src/demos/stack.ts" },
      { to: "/message-popover", label: "MessagePopover", description: "Aggregated form validation grouped by severity on the Popover; click a message to land on the field", source: "packages/angular/src/demos/message-popover.ts" },
      { to: "/page", label: "Page + Bar", description: "The Page whole-screen container and the three-slot Bar row: the structural frame pieces, header / footer / start / middle / end as named slots", source: "packages/angular/src/demos/page.ts" },
      { to: "/color-picker", label: "ColorPicker", description: "Swatch palette + the platform picker in a Popover; hex in, hex out; [(value)], reactive + signal forms", source: "packages/angular/src/demos/color-picker.ts" },
      { to: "/carousel", label: "Carousel", description: "Scroll-snap slide strip; every child element is a slide, arrows / dots / keys mirrored in RTL, no autoplay", source: "packages/angular/src/demos/carousel.ts" },
      { to: "/dropdown-menu", label: "DropdownMenu", description: "Action menus on the CDK overlay: Radix's keyboard, typeahead and submenu rules; checkbox/radio items", source: "packages/angular/src/demos/dropdown-menu.ts" },
      { to: "/context-menu", label: "ContextMenu", description: "Right-click menus at the pointer, from the keyboard (menu key, Shift+F10) and on long press; DropdownMenu's rows", source: "packages/angular/src/demos/context-menu.ts" },
      { to: "/separator", label: "Separator", description: "Horizontal / vertical rule; decorative by default, a real separator when it means something", source: "packages/angular/src/demos/separator.ts" },
      { to: "/switch", label: "Switch", description: "On the native <button role=switch>; [(checked)], sizes, Space / Enter, reactive + signal forms, native form submission", source: "packages/angular/src/demos/switch.ts", updated: "14.8.0" },
      { to: "/checkbox", label: "Checkbox", description: "On the native <button role=checkbox>; [(checked)], indeterminate, sizes, reactive + signal forms", source: "packages/angular/src/demos/checkbox.ts", updated: "14.8.0" },
      { to: "/radio-group", label: "RadioGroup", description: "Radix RadioGroup: roving tabindex, arrow nav, form submission", source: "packages/angular/src/demos/radio-group.ts", updated: "14.8.0" },
      { to: "/progress", label: "Progress", description: "Radix Progress semantics: sizes \u00d7 colors, accessible value, indeterminate", source: "packages/angular/src/demos/progress.ts" },
      { to: "/avatar", label: "Avatar", description: "Image + initials fallback with Radix Avatar's load-state behaviour + stacked group", source: "packages/angular/src/demos/avatar.ts" },
      { to: "/badge", label: "Badge", description: "Styled span with variants × colors; as an attribute on a link for clickable", source: "packages/angular/src/demos/badge.ts" },
      { to: "/skeleton", label: "Skeleton", description: "Animated muted-box placeholder", source: "packages/angular/src/demos/skeleton.ts" },
      { to: "/loading", label: "Loading", description: "Animated spinner with sr-only label, color=current for buttons", source: "packages/angular/src/demos/loading.ts" },
      { to: "/select", label: "Select", description: "Radix Select: keyboard nav, groups, form submission", source: "packages/angular/src/demos/select.ts" },
      { to: "/slider", label: "Slider", description: "Radix Slider: single + range, vertical, keyboard control", source: "packages/angular/src/demos/slider.ts", updated: "14.9.0" },
      { to: "/scroll-area", label: "ScrollArea", description: "Custom scrollbars over native scrolling, both axes; hover / scroll / auto / always", source: "packages/angular/src/demos/scroll-area.ts" },
      { to: "/input", label: "Input + Textarea", description: "Plain styled <input> / <textarea> directives on the native elements, all native attrs; Angular forms bind them as-is", source: "packages/angular/src/demos/input.ts" },
      { to: "/textarea", label: "Textarea", description: "Plain styled <textarea> directive, all native attrs; Angular forms bind it as-is", source: "packages/angular/src/demos/textarea.ts" },
      { to: "/search", label: "Search", description: "Search field — magnifier, clear button, sm / md / lg; [(value)] or any Angular form", source: "packages/angular/src/demos/search.ts" },
      { to: "/password-input", label: "PasswordInput", description: "Password field with a show / hide toggle; every native input attribute passes through", source: "packages/angular/src/demos/password-input.ts" },
      { to: "/number-field", label: "NumberField", description: "Number input with \u2212/+ stepper, clamp, decimal step", source: "packages/angular/src/demos/number-field.ts" },
      { to: "/amount-field", label: "AmountField and QuantityField", description: "Amounts and quantities typed the way clerks do (1,25,000, 2.5L, 1.2Cr), formatted in the locale with the currency's own precision; LocaleProvider sets locale and currency once", source: "packages/angular/src/demos/amount-field.ts" },
      { to: "/date-input", label: "DateInput", description: "Type a date the way clerks do (150326, t, +7) in the locale's order, with the calendar as a second way in; impossible dates are kept and flagged, never rolled over", source: "packages/angular/src/demos/date-input.ts" },
      { to: "/date-picker", label: "DatePicker", description: "Calendar in a Popover; inline Calendar too — react-day-picker's grid, keys and look", source: "packages/angular/src/demos/date-picker.ts", updated: "14.7.0" },
      { to: "/otp", label: "InputOTP", description: "one input per digit, zero-dep; paste / autocomplete / a11y; [(value)], (complete), reactive + signal forms", source: "packages/angular/src/demos/otp.ts" },
      { to: "/mask-input", label: "MaskInput", description: "Fixed-template input on the native <input> — 99-9999, aa-99; the mask decides what may be typed", source: "packages/angular/src/demos/mask-input.ts" },
      { to: "/phone-input", label: "PhoneInput", description: "Composition: Select (country) + Input (number); [(value)], reactive + signal forms", source: "packages/angular/src/demos/phone-input.ts" },
      { to: "/fab", label: "FAB", description: "Fixed-position Button wrapper + DropdownMenu for speed-dial", source: "packages/angular/src/demos/fab.ts" },
      { to: "/form", label: "Form (reactive + signal forms)", description: "Angular reactive or signal forms; FormField / FormItem / FormLabel / FormMessage wire ids, descriptions and errors", source: "packages/angular/src/demos/form.ts" },
      { to: "/data-table", label: "DataTable", description: "Own table engine + row windowing; sorting, filtering, grouping, pinning, resizing, windowing", source: "packages/angular/src/demos/data-table.ts", updated: "14.8.1" },
      { to: "/tree-table", label: "TreeTable", description: "Hierarchical rows; chevron indents inside the first column, filter keeps ancestors", source: "packages/angular/src/demos/tree-table.ts" },
      { to: "/micro-chart", label: "Micro charts", description: "Sparkline-sized trend marks for a table cell or card: line, bar, bullet, delta, radial", source: "packages/angular/src/demos/micro-chart.ts" },
      { to: "/countdown", label: "TimerBadge / TestCountdownBar", description: "Exam clock that counts to a deadline, with colour thresholds, an auto-expire hook and a sticky bar", source: "packages/angular/src/demos/countdown.ts" },
      { to: "/code-editor", label: "CodeEditor / IDEWindow", description: "Code surface with no Monaco: a textarea over core's own highlighter for 18 languages, Monaco's keys (auto-close, indent, Tab, Ctrl+/, undo by word), bracket matching, read-only, Ctrl+Enter run hook; file list beside it", source: "packages/angular/src/demos/code-editor.ts" },
      { to: "/spreadsheet-grid", label: "SpreadsheetGrid / SheetCalculator", description: "Editable cells with a real formula evaluator; errors render as errors, never a plausible number", source: "packages/angular/src/demos/spreadsheet-grid.ts" },
      { to: "/proctor", label: "ProctorStreamGrid / ProctorFlagOverlay", description: "Live candidate tiles with violation flags; displays streams, does not detect anything", source: "packages/angular/src/demos/proctor.ts" },
      { to: "/chunk-uploader", label: "ChunkUploader", description: "Upload a large file in pieces, with bounded retries, exponential backoff, pause and resume; the transport is an uploadChunk function you pass in", source: "packages/angular/src/demos/chunk-uploader.ts" },
      { to: "/diagram-canvas", label: "DiagramCanvas / ArchitectureDraw", description: "Embedded diagrams.net (or YappyDraw) editor in an <iframe> over postMessage; draw.io XML in and out", source: "packages/angular/src/demos/diagram-canvas.ts" },
      { to: "/diff-view", label: "DiffView", description: "What changed between two snapshots: added, removed and changed rows for an audit payload or a revision", source: "packages/angular/src/demos/diff-view.ts" },
      { to: "/document-viewer", label: "DocumentViewer", description: "Show a scanned document — an image, or a PDF in the browser's own viewer, with zoom, fit, rotate and page count; the other half of FileUpload", source: "packages/angular/src/demos/document-viewer.ts" },
      { to: "/splitter", label: "Splitter", description: "Resizable panes. Drag the divider or move it with the arrow keys; percentages, collapse, full WAI-ARIA separator; [(sizes)] and (sizesCommit)", source: "packages/angular/src/demos/splitter.ts" },
      { to: "/sortable-list", label: "SortableList", description: "Reorder a list by dragging or entirely by keyboard; the app owns the order", source: "packages/angular/src/demos/sortable-list.ts" },
      { to: "/timeline", label: "Timeline", description: "Ordered list of events with a rail, markers, timestamps and date groups; an item’s body is a TemplateRef", source: "packages/angular/src/demos/timeline.ts" },
      { to: "/upload-collection", label: "UploadCollection", description: "The list of uploaded files — progress, rename, delete, retry; each action appears only when its output is bound", source: "packages/angular/src/demos/upload-collection.ts" },
      { to: "/recurrence-picker", label: "RecurrencePicker", description: "Edit how an event repeats: daily, weekly on chosen days, monthly on a day or the third Tuesday, yearly; every N; ends never, after N or on a date; as an iCalendar RRULE, with a readable summary, never rewriting a rule it cannot show", source: "packages/angular/src/demos/recurrence-picker.ts" },
      { to: "/reminder-picker", label: "ReminderPicker", description: "Edit an event's reminders as minutes before the start: presets and a custom amount, sorted and never duplicated; it edits them, it does not send them", source: "packages/angular/src/demos/reminder-picker.ts" },
      { to: "/event-calendar", label: "EventCalendar", description: "A person's or a team's calendar: month page, week and day time grids, agenda; drag to move and resize, drag across empty time to create, tasks, reminder and repeat marks, RRULE expansion; it proposes, you apply", source: "packages/angular/src/demos/event-calendar.ts" },
      { to: "/planning-calendar", label: "PlanningCalendar", description: "Resource-by-time grid: rows of people or rooms, appointments as blocks, day / week / month views; drag or Alt+arrow to reschedule, across rows if allowed; it proposes, you apply", source: "packages/angular/src/demos/planning-calendar.ts" },
      { to: "/gantt", label: "Gantt", description: "Project schedule: a collapsing task tree beside bars on a shared clock, with percent-complete fills, slip chips, dependency arrows, milestone diamonds and planned-vs-actual bars; opens on a fit axis taken from the data, one tab stop with arrow-key grid navigation", source: "packages/angular/src/demos/gantt.ts" },
      { to: "/production-schedule", label: "ProductionSchedule", description: "Shop-floor schedule: work centres as rows holding many operations in lanes, changeovers drawn as time the machine is busy making nothing, finite capacity with overload, and a load histogram of booked over available WORKING hours", source: "packages/angular/src/demos/production-schedule.ts" },
      { to: "/state-pill", label: "StatePill", description: "A machine\u2019s state as a labelled pill: running, stopped, setup, planned stops and no data, from one shared vocabulary that also says how OEE counts the time", source: "packages/angular/src/demos/state-pill.ts" },
      { to: "/oee-gauge", label: "OeeGauge", description: "OEE as a half-circle gauge with Availability, Performance and Quality underneath. Computed from counts and times, banded against a plant\u2019s own targets, and honest about what it cannot compute", source: "packages/angular/src/demos/oee-gauge.ts" },
      { to: "/state-timeline", label: "StateTimeline", description: "A machine\u2019s states along a shift, every stretch exactly as wide as its duration. Holes in the record hatched as no data, clickable stops via (segmentClick), event markers, an axis in the plant\u2019s timezone; stack them to compare machines", source: "packages/angular/src/demos/state-timeline.ts" },
      { to: "/andon", label: "AndonTile / AndonBoard", description: "The plant board read from across the room: one tile per machine with its state, cause and a downtime clock (never an uptime one), optional trouble-first sorting, and a board that says when its data has stopped updating", source: "packages/angular/src/demos/andon.ts" },
      { to: "/reason-code-picker", label: "ReasonCodePicker", description: "A touch grid for saying why a machine stopped or a part was scrapped — big targets, category chips, search by words or code, and arrow keys that never record a reason on the way past", source: "packages/angular/src/demos/reason-code-picker.ts" },
      { to: "/scan-input", label: "ScanInput", description: "A field for a USB barcode scanner — tells a scan from typing by timing, can refuse typed codes, checks each code through one onScan function, and can catch scans made anywhere on a station page", source: "packages/angular/src/demos/scan-input.ts" },
      { to: "/production-progress", label: "ProductionProgress", description: "A work order\u2019s good and scrap against its target: scrap shown and never counted toward the target, over-production reported, a sliver once work starts, and optional cartons or pallets as segments", source: "packages/angular/src/demos/production-progress.ts" },
      { to: "/measurement-input", label: "MeasurementInput", description: "An inspection reading checked against its limits as it is typed — pass, near a limit or out in words, a scale showing the tolerance and warning bands, locale-aware decimals, one-sided specs", source: "packages/angular/src/demos/measurement-input.ts" },
      { to: "/step-runner", label: "StepRunner", description: "Operator work instructions one step at a time: enforced order, checklists that must all be ticked, measurements that must be in tolerance, issues that hold the line, and the reason written when a step cannot complete yet", source: "packages/angular/src/demos/step-runner.ts" },
      { to: "/live-indicator", label: "LiveIndicator", description: "Whether a live screen is current: \u201cUpdated 12s ago\u201d, turning to a warning when data stops arriving and to offline when the connection drops, announced to screen readers once per change", source: "packages/angular/src/demos/live-indicator.ts" },
      { to: "/shift-navigator", label: "ShiftNavigator", description: "Step through a plant\u2019s shifts in the plant\u2019s own timezone. Night shifts belong to the day they start, daylight-saving days keep wall-clock times, and next stops at now unless the screen plans ahead; [(value)], reactive and signal forms", source: "packages/angular/src/demos/shift-navigator.ts" },
      { to: "/planned-vs-actual", label: "PlannedVsActual", description: "Pieces made this shift against the plan: the gap in words, what was made against what was planned so far, where the pace will end up, and a chart of plan and counter readings up to now", source: "packages/angular/src/demos/planned-vs-actual.ts" },
      { to: "/rate-bars", label: "RateBars", description: "Output in equal time buckets, each bar coloured by what the machine was doing (a short green bar ran slow, a red stub stopped), with the rate now, the average and the target", source: "packages/angular/src/demos/rate-bars.ts" },
      { to: "/line-card", label: "LineCard", description: "One production line at a glance: state, the order it is running, good and scrap against target, and when it will finish or why it is not moving", source: "packages/angular/src/demos/line-card.ts" },
      { to: "/capacity-heatmap", label: "CapacityHeatmap", description: "Booked hours against available hours, resource by period: a real table whose wash deepens with load, with over-capacity and work booked on a closed line drawn as alarms, totals that sum hours, and a drill-down on each cell", source: "packages/angular/src/demos/capacity-heatmap.ts" },
      { to: "/column-mapper", label: "ColumnMapper", description: "Map a spreadsheet’s columns onto your fields — matched by name, never guessed, with every problem in words and a preview of the first rows marking each cell that will not import", source: "packages/angular/src/demos/column-mapper.ts" },
      { to: "/genealogy-graph", label: "GenealogyGraph", description: "Trace a lot, order or unit both ways: what it was made from and what it went into, each step a column, click any item to trace from it, and a trace cut short says so", source: "packages/angular/src/demos/genealogy-graph.ts" },
      { to: "/routing-graph", label: "RoutingGraph", description: "A process\u2019s steps and which must finish before which: laid out by longest path, step status for the operator, and editing by keyboard or pointer that refuses any link closing a loop", source: "packages/angular/src/demos/routing-graph.ts" },
      { to: "/pivot", label: "Pivot", description: "Drag-and-drop pivot builder; fields into zones, 2D-windowed grid", source: "packages/angular/src/demos/pivot.ts" },
      { to: "/media-timeline", label: "MediaTimeline", description: "Filmstrip trim track with draggable ranges over thumbnails, a playhead, hover scrub and zoom. The app owns the state", source: "packages/angular/src/demos/media-timeline.ts" },
      { to: "/waveform", label: "Waveform", description: "Audio peaks lane with a draggable, trimmable clip window; shares a zoom with MediaTimeline so lanes align", source: "packages/angular/src/demos/waveform.ts" },
      { to: "/lazy-options", label: "Lazy options", description: "VirtualizedItems — drop-in windowing for huge option lists inside a Popover or DropdownMenu", source: "packages/angular/src/demos/lazy-options.ts" },
      { to: "/virtualized-items", label: "Virtualized items", description: "A windowed scrolling viewport that mounts only the visible rows of a huge list, from a dense array or a server-paged sparse source", source: "packages/angular/src/demos/virtualized-items.ts" },
      { to: "/combobox", label: "Combobox + Async", description: "cmdk's fuzzy filter and keyboard on the Popover; sync `options` or async `onSearch` with debounced loading", source: "packages/angular/src/demos/combobox.ts", updated: "14.8.0" },
      { to: "/tree-select", label: "TreeSelect", description: "Pick one node from a hierarchy (accounts, item groups): type to search, matches shown under their ancestors", source: "packages/angular/src/demos/tree-select.ts" },
      { to: "/lookup-field", label: "LookupField", description: "Pick a row from a table of choices (items, customers): column headers, search across the columns in any order, server results, the chosen row returned whole; F4 opens the full search", source: "packages/angular/src/demos/lookup-field.ts" },
      { to: "/alert", label: "Alert", description: "Inline semantic callout; compound Icon / Title / Description / Actions API", source: "packages/angular/src/demos/alert.ts", updated: "14.6.1" },
      { to: "/dialog", label: "Dialog + AlertDialog", description: "CDK-backed modal surface with lazy content, plus AlertDialog for destructive confirmations", source: "packages/angular/src/demos/dialog.ts", updated: "14.8.0" },
      { to: "/shortcuts", label: "Shortcuts", description: "Kbd key caps, injectShortcut with scopes, and a ? overlay listing every key: one chord string, spelled per platform", source: "packages/angular/src/demos/shortcuts.ts" },
      { to: "/toast", label: "Toast", description: "Imperative toast() plus a Toaster viewport, Radix Toast's behaviour ported; variants and actions", source: "packages/angular/src/demos/toast.ts", updated: "14.6.1" },
      { to: "/file-upload", label: "FileUpload", description: "Drag-and-drop or browse; accept, max-size and count validation and a removable file list; a form control", source: "packages/angular/src/demos/file-upload.ts" },
      { to: "/bound-fields", label: "Bound* fields", description: "BoundInput / BoundSelect / BoundSwitch: form-wired field wrappers, no boilerplate", source: "packages/angular/src/demos/bound-fields.ts" },
      { to: "/stepper", label: "Stepper", description: "Multi-step wizard for onboarding + journey apps (horizontal / vertical, linear / non-linear); per-step validation with Angular forms", source: "packages/angular/src/demos/stepper.ts" },
      { to: "/banner", label: "Banner", description: "Page-top persistent callout — verification reminders, maintenance windows, impersonation", source: "packages/angular/src/demos/banner.ts" },
      { to: "/empty-state", label: "EmptyState", description: "First-run / no-data / no-results surface; icon + title + description + actions", source: "packages/angular/src/demos/empty-state.ts" },
      { to: "/tabs", label: "Tabs", description: "Compound tabs with one tab stop and arrow keys; underline + pills variants, horizontal / vertical", source: "packages/angular/src/demos/tabs.ts" },
      { to: "/accordion", label: "Accordion", description: "Collapsible sections with heading + region wiring and arrow keys; single + multiple expand modes", source: "packages/angular/src/demos/accordion.ts" },
      { to: "/collapsible", label: "Collapsible", description: "One region that shows and hides: the single disclosure that Accordion is too much for", source: "packages/angular/src/demos/collapsible.ts" },
      { to: "/native-select", label: "NativeSelect", description: "The platform <select>, styled to match Input. Submits with no hidden input and opens as the OS picker on a phone", source: "packages/angular/src/demos/native-select.ts" },
      { to: "/label", label: "Label", description: "The <label> for a control outside a Form; required marker, sizes, peer-disabled dimming", source: "packages/angular/src/demos/label.ts" },
      { to: "/card", label: "Card", description: "Surface primitive; opt-in header / title / description / content / footer parts, elevated / outlined / ghost", source: "packages/angular/src/demos/card.ts" },
      { to: "/paper", label: "Paper", description: "Document surface with a reading measure, document typography and a paper Dialog variant", source: "packages/angular/src/demos/paper.ts" },
      { to: "/stat-card", label: "StatCard", description: "A labelled figure with an icon, a delta and somewhere to go; on your own <a> or <button>", source: "packages/angular/src/demos/stat-card.ts" },
      { to: "/tile", label: "Tile", description: "A launchpad: tiles with a mark, a name and a live count, in a grid that is one tab stop with arrow keys", source: "packages/angular/src/demos/tile.ts" },
      { to: "/sheet", label: "Sheet / Drawer", description: "Slide-in side panel on Dialog's CDK machinery; right / left / top / bottom", source: "packages/angular/src/demos/sheet.ts", updated: "14.8.0" },
      { to: "/date-range-picker", label: "DateRangePicker", description: "Two-month side-by-side calendar in a Popover; range anchoring, controlled / uncontrolled", source: "packages/angular/src/demos/date-range-picker.ts", updated: "14.7.0" },
      { to: "/dynamic-date-range", label: "DynamicDateRange", description: "Semantic periods such as \"Last 7 days\" and \"This quarter\". Stores the period, not today's two dates", source: "packages/angular/src/demos/dynamic-date-range.ts" },
      { to: "/tag-input", label: "TagInput", description: "Type + Enter chip input; comma-paste splits, Backspace removes, per-tag validator, max-N", source: "packages/angular/src/demos/tag-input.ts" },
      { to: "/multi-combobox", label: "MultiCombobox", description: "Multi-select Combobox with chip trigger + overflow collapse + sync / async option loading", source: "packages/angular/src/demos/multi-combobox.ts" },
      { to: "/rating", label: "Rating", description: "5-star rating input; hover preview, arrow-key nav, sm / md / lg, customizable max", source: "packages/angular/src/demos/rating.ts" },
      { to: "/nps", label: "NPS", description: "Net Promoter Score 0-10 strip with detractor / passive / promoter color buckets", source: "packages/angular/src/demos/nps.ts" },
      { to: "/likert", label: "Likert", description: "n-point attitudinal scale; segmented + stacked layouts, custom option sets", source: "packages/angular/src/demos/likert.ts", updated: "14.8.0" },
      { to: "/time-picker", label: "TimePicker", description: "Segmented HH:MM(:SS) input, 12h / 24h, AM/PM, auto-advance + arrow stepping", source: "packages/angular/src/demos/time-picker.ts" },
      { to: "/date-time-picker", label: "DateTimePicker", description: "Calendar + TimePicker in one Popover; preserves time-of-day on day changes", source: "packages/angular/src/demos/date-time-picker.ts", updated: "14.7.0" },
      { to: "/barcode", label: "QRCode and Barcode", description: "Draw codes as SVG for screens and print: QR (the e-invoice's signed QR, gate passes; error correction L to H), Code 128, EAN-13 and Code 39, dark on light in every theme", source: "packages/angular/src/demos/barcode.ts" },
      { to: "/qr-scanner", label: "QRScanner", description: "Camera-based QR / barcode scanner; native BarcodeDetector + custom-decoder escape hatch", source: "packages/angular/src/demos/qr-scanner.ts" },
      { to: "/notifications-inbox", label: "NotificationsInbox", description: "Bell icon + popover panel; day-grouped feed with unread badge + per-row action templates", source: "packages/angular/src/demos/notifications-inbox.ts" },
      { to: "/breadcrumb", label: "Breadcrumb", description: "Hierarchical navigation path on the native nav / ol / li / a; collapsible ellipsis for deep trees, routerLink on the crumb", source: "packages/angular/src/demos/breadcrumb.ts" },
      { to: "/pagination", label: "Pagination", description: "Page navigation with truncated ranges on your own <nav>; [(page)], and usePaginationRange for your own markup", source: "packages/angular/src/demos/pagination.ts" },
      { to: "/sidebar", label: "Sidebar", description: "Collapsible navigation shell; provider + trigger + grouped menu, an icon rail or hidden when collapsed, and an overlay on narrow containers", source: "packages/angular/src/demos/sidebar.ts", updated: "14.9.0" },
    ],
  },
  {
    title: "Heavy / optional (lazy peer deps)",
    items: [
      { to: "/map", label: "Map", description: "A raster tile map with markers and popups, drawn by the component: drag, wheel, keys and buttons; no leaflet, no peer deps", source: "packages/angular/src/demos/map.ts" },
      { to: "/camera", label: "Camera (webcam)", description: "Camera capture via getUserMedia; no dependency, (capture) emits a data-URL screenshot", source: "packages/angular/src/demos/camera.ts" },
      { to: "/chart", label: "Chart", description: "Line / bar / area / pie / donut as native SVG, no chart library; arrow keys walk the points, and every pie carries a screen-reader table", source: "packages/angular/src/demos/chart.ts" },
      { to: "/analytic-chart", label: "AnalyticChart", description: "Interactive business charts as native SVG, no chart library: bar, line, area, combo with two axes, pie, donut, waterfall, funnel, gauge, heatmap, scatter, treemap, Pareto, and your own types; click or Enter to drill down or filter, a table view, PNG and CSV download", source: "packages/angular/src/demos/analytic-chart.ts" },
      { to: "/rich-text", label: "RichText", description: "WYSIWYG editor with no jodit and no peer dependency: a contenteditable surface, Range-based commands, an allow-list sanitiser on load, paste and output; Word / Google Docs paste cleaned, MathML maths preview, image upload hook", source: "packages/angular/src/demos/rich-text.ts" },
    ],
  },
  {
    title: "Zen-shaped",
    items: [
      { to: "/icon", label: "Icon", description: "zen-ui icon set on the native <svg>; inherits text colour, decorative by default", source: "packages/angular/src/demos/icon.ts", updated: "14.7.1" },
      { to: "/object", label: "Object atoms", description: "ObjectStatus / ObjectNumber / ObjectIdentifier / ObjectMarker", source: "packages/angular/src/demos/object.ts" },
      { to: "/button-family", label: "Button family", description: "ToggleButton, SegmentedButton, SplitButton", source: "packages/angular/src/demos/button-family.ts" },
      { to: "/document-tabs", label: "Document tabs", description: "A workspace's open documents as closable, pinnable tabs with an all-tabs menu", source: "packages/angular/src/demos/document-tabs.ts" },
      { to: "/toolbar", label: "Toolbar", description: "Actions that collapse into an overflow menu when they do not fit", source: "packages/angular/src/demos/toolbar.ts" },
      { to: "/tree", label: "Tree", description: "Hierarchical expandable list with full ARIA keyboard navigation", source: "packages/angular/src/demos/tree.ts" },
    ],
  },
  {
    title: "Zen table ecosystem",
    items: [
      { to: "/select-dialog", label: "SelectDialog", description: "Searchable list picker. Single selection commits on click, multiple on OK", source: "packages/angular/src/demos/select-dialog.ts" },
      { to: "/value-help", label: "ValueHelp", description: "F4 lookup dialog: the list picker plus a condition builder", source: "packages/angular/src/demos/value-help.ts" },
      { to: "/view-settings", label: "ViewSettingsDialog", description: "Sort / group / filter settings; commits on OK", source: "packages/angular/src/demos/view-settings.ts" },
      { to: "/filter-builder", label: "FilterBuilder", description: "Nested AND/OR conditions on any field as one serialisable object, for advanced list filters, report criteria and saved views; says in words what it filters", source: "packages/angular/src/demos/filter-builder.ts" },
      { to: "/view-manager", label: "ViewManager", description: "Saved views beside the page title: name, save, save as, set as default, manage and share a list screen's filters, sort and columns as one object; storage stays the app's", source: "packages/angular/src/demos/view-manager.ts" },
      { to: "/filter-bar", label: "FilterBar", description: "List Report filter area with fields, Go and Adapt filters", source: "packages/angular/src/demos/filter-bar.ts" },
    ],
  },
  {
    title: "Zen app frame",
    items: [
      { to: "/page-header", label: "PageHeader", description: "A heading with a back affordance and one action. The light version of a page header", source: "packages/angular/src/demos/page-header.ts" },
      { to: "/skip-to-content", label: "SkipToContent", description: "Keyboard bypass: the first Tab reveals a link that jumps past the app chrome to the content (WCAG 2.4.1); works under <base href>", source: "packages/angular/src/demos/skip-to-content.ts" },
      { to: "/shellbar", label: "ShellBar", description: "Top-level app header with branding, search, actions and a profile menu", source: "packages/angular/src/demos/shellbar.ts" },
      { to: "/status-bar", label: "StatusBar", description: "The strip along the bottom of an app or editor: text and clickable items on two sides, coloured chips for problems, and the least important items giving way first when it is narrow", source: "packages/angular/src/demos/status-bar.ts" },
      { to: "/flexible-column-layout", label: "FlexibleColumnLayout", description: "1–3 column master-detail frame with responsive collapse, measured on the container; columns are startColumn / midColumn / endColumn slots", source: "packages/angular/src/demos/flexible-column-layout.ts" },
      { to: "/dynamic-page", label: "DynamicPage", description: "Title + header that snaps away on scroll; pinnable header, floating footer", source: "packages/angular/src/demos/dynamic-page.ts" },
      { to: "/object-page", label: "ObjectPageLayout", description: "Anchored sections with scroll-spy navigation; section content is a template", source: "packages/angular/src/demos/object-page.ts", updated: "14.5.0" },
    ],
  },
  {
    // Screens, not components — assembled from what is already in the sidebar
    // above, as React's "Patterns" group is, so they do not count toward the
    // component tally.
    title: "Patterns",
    components: false,
    items: [
      { to: "/list-report", label: "List Report", description: "FilterBar + DataTable: filter a set, read the result, act on a row", source: "packages/angular/src/demos/list-report.ts" },
    ],
  },
];

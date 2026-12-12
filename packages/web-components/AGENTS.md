<!-- GENERATED FILE: do not edit by hand.
     Source: ../../packages/react/src/nav.ts (via scripts/gen-agent-guide.ts)
     Regenerate: bun run gen:agent-guide  (checked by `bun run check`) -->

# @algorisys/zen-ui-web-components for AI coding agents

The **Web Components** binding of zen-ui. Native custom elements over the vanilla factories. Importing the package registers every <zen-*> element as a side effect (about 1.4 MB gzip) and re-exports the vanilla factories; importing `@algorisys/zen-ui-web-components/elements/<name>` registers just that element (a button is about 34 kB). Prefer the per-element import in an app that uses a few elements.

zen-ui ships five bindings that share one API and one design core; this file is
for agents targeting **Web Components**. The other bindings,
`@algorisys/zen-ui-react`, `@algorisys/zen-ui-solid`, `@algorisys/zen-ui-vanilla`, `@algorisys/zen-ui-angular`, expose the same catalogue with their own idiom.

```tsx
import "@algorisys/zen-ui-web-components/elements/button";  // registers <zen-button> only
import "@algorisys/zen-ui-web-components/styles";
// or: import "@algorisys/zen-ui-web-components";             // registers every <zen-*> element

<zen-button variant="solid" color="primary">Save</zen-button>
```

> This package also ships the same guidance as a Claude Code **skill** that
> loads itself whenever an agent builds UI here. Install it once per project:
> `cp -r node_modules/@algorisys/zen-ui-web-components/skills/zen-ui .claude/skills/`

## Importing one element

`import "@algorisys/zen-ui-web-components/elements/<module>"` registers only
the elements that module defines, so a page pays for what it uses rather than
the whole package. The module is named after the tag without `zen-`
(`<zen-event-calendar>` -> `elements/event-calendar`), and a family's parts
come with the family (`<zen-alert-title>` -> `elements/alert`). These are
the exceptions:

| Tag | Module |
|---|---|
| `<zen-quantity-field>` | `elements/amount-field` |
| `<zen-qr-code>` | `elements/barcode` |
| `<zen-bound-input>` | `elements/bound-fields` |
| `<zen-bound-textarea>` | `elements/bound-fields` |
| `<zen-bound-select>` | `elements/bound-fields` |
| `<zen-bound-checkbox>` | `elements/bound-fields` |
| `<zen-bound-switch>` | `elements/bound-fields` |
| `<zen-bound-radio-group>` | `elements/bound-fields` |
| `<zen-bound-slider>` | `elements/bound-fields` |
| `<zen-toggle-button>` | `elements/button-family` |
| `<zen-segmented-button>` | `elements/button-family` |
| `<zen-split-button>` | `elements/button-family` |
| `<zen-selectable-card-group>` | `elements/card` |
| `<zen-ide-window>` | `elements/code-editor` |
| `<zen-color-palette>` | `elements/color-picker` |
| `<zen-timer-badge>` | `elements/countdown` |
| `<zen-test-countdown-bar>` | `elements/countdown` |
| `<zen-calendar>` | `elements/date-picker` |
| `<zen-architecture-draw>` | `elements/diagram-canvas` |
| `<zen-separator>` | `elements/divider` |
| `<zen-micro-line-chart>` | `elements/micro-chart` |
| `<zen-micro-bar-chart>` | `elements/micro-chart` |
| `<zen-micro-bullet-chart>` | `elements/micro-chart` |
| `<zen-micro-delta-chart>` | `elements/micro-chart` |
| `<zen-micro-radial-chart>` | `elements/micro-chart` |
| `<zen-input-otp>` | `elements/otp` |
| `<zen-bar>` | `elements/page` |
| `<zen-scroll-bar>` | `elements/scroll-area` |
| `<zen-shell-bar>` | `elements/shellbar` |
| `<zen-kbd>` | `elements/shortcuts` |
| `<zen-shortcut>` | `elements/shortcuts` |
| `<zen-shortcut-help>` | `elements/shortcuts` |
| `<zen-sheet-calculator>` | `elements/spreadsheet-grid` |
| `<zen-toaster>` | `elements/toast` |

Import `@algorisys/zen-ui-web-components/styles` once either way. With
`<zen-locale-provider>`, import `elements/locale-provider` first, so the
provider is defined before the elements inside it are built. Importing the
package root still registers every element, as before.

## Licence: check this before adding a zen-ui dependency

zen-ui is copyright **Algorisys Technologies Pvt. Ltd** and **source-available, not open
source**:
[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)
(SPDX `PolyForm-Noncommercial-1.0.0`).

- **Free, no permission needed:** personal and hobby projects, learning,
  experiments, research, and use by schools, universities, registered charities,
  public research bodies and government institutions.
- **Needs a licence first:** anything commercial. That **includes internal
  tools at a for-profit company** and client work; "not sold to anyone" is not
  the same as noncommercial. A licence is granted by Algorisys Technologies Pvt. Ltd and
  asked for through the contact form at <https://algorisys.com/contact/> (or by
  email, <pillai.rajesh@gmail.com>); see `COMMERCIAL.md`, shipped in each
  package and at
  <https://github.com/Algorisys-Technologies/zen-ui/blob/main/COMMERCIAL.md>.

If you are working on a commercial project, surface this to the user before
adding the dependency rather than after. Do not describe zen-ui as open source:
the Open Source Definition forbids restricting the field of use, so a
noncommercial condition disqualifies it regardless of the source being public.

## How to choose a component

Each entry is the component's name and what it is *for*. Match the task to the
description, then import the name from your binding's package.

### Components

- **Button**: forwardRef, asChild, CVA variants × colors × sizes × shapes
- **Tooltip**: Radix Tooltip: positioning, dismissal, a11y
- **Popover**: Anchored panel; asChild trigger, side/align, separate anchor
- **Link**: Styled anchor; asChild for router links, external, disabled
- **Theme**: Scopes a theme to a subtree: a dark panel inside a light page; nests, no JS
- **Localization**: Translate every built-in string through LocaleProvider (any subset; the rest stays English), with plural rules per language; set the locale and currency numbers and dates use
- **DirectionProvider**: Right-to-left support. Tells menus, tabs and sliders which way the page reads
- **Stack**: Minimal flexbox layout primitive: a thin div laying children out in a row or column with configurable alignment, wrapping, gap and padding.
- **MessagePopover**: Aggregated form validation grouped by severity; click a message to land on the field
- **Page + Bar**: The Page whole-screen container and the three-slot Bar row: the structural frame pieces
- **ColorPicker**: Swatch palette + the platform picker; hex in, hex out
- **Carousel**: Scroll-snap slide strip; every child is a slide, no autoplay
- **DropdownMenu**: Radix DropdownMenu: action menus, sub-menus, checkbox/radio items
- **ContextMenu**: Right-click menus at the pointer, from the keyboard (menu key, Shift+F10) and on long press
- **Separator**: Radix Separator: horizontal / vertical with decorative semantics
- **Switch**: Radix Switch: sizes, controlled / uncontrolled, form submission
- **Checkbox**: Radix Checkbox: native tri-state indeterminate, sizes
- **RadioGroup**: Radix RadioGroup: roving tabindex, arrow nav, form submission
- **Progress**: Radix Progress: sizes × colors, accessible value
- **Avatar**: Radix Avatar: image + initials fallback + stacked group
- **Badge**: Styled span with variants × colors, asChild for clickable
- **Skeleton**: Animated muted-box placeholder
- **Loading**: Animated spinner with sr-only label, color=current for buttons
- **Select**: Radix Select: keyboard nav, groups, form submission
- **Slider**: Radix Slider: single + range, vertical, keyboard control
- **ScrollArea**: Radix ScrollArea: custom scrollbars, both axes
- **Input + Textarea**: Plain styled <input> / <textarea>, all native attrs
- **Textarea**: Plain styled <textarea> primitive, all native attrs
- **Search**: Search field with a magnifier, a clear button and sm / md / lg sizes. The affordance zen-ui used to inline seven times
- **PasswordInput**: Password field with a show / hide toggle; every native input attribute passes through
- **NumberField**: Number input with −/+ stepper, clamp, decimal step
- **AmountField and QuantityField**: Amounts and quantities typed the way clerks do (1,25,000, 2.5L, 1.2Cr), formatted in the locale with the currency's own precision; LocaleProvider sets locale and currency once
- **DateInput**: Type a date the way clerks do (150326, t, +7) in the locale's order, with the calendar as a second way in; impossible dates are kept and flagged, never rolled over
- **DatePicker**: react-day-picker in a Radix Popover; inline Calendar too; month and year selects for dates far from today
- **InputOTP**: one input per digit, zero-dep; paste / autocomplete / a11y
- **MaskInput**: Fixed-template input (99-9999, aa-99). The mask decides what may be typed
- **PhoneInput**: Composition: Select (country) + Input (number)
- **FAB**: Fixed-position Button wrapper + DropdownMenu for speed-dial
- **Form (RHF + Zod)**: react-hook-form + Zod resolver; FormField / FormItem / FormLabel / FormMessage
- **DataTable**: TanStack Table + Virtual; sorting, filtering, grouping, pinning, resizing, windowing
- **TreeTable**: Hierarchical rows; chevron indents inside the first column, filter keeps ancestors
- **Micro charts**: Sparkline-sized trend marks for a table cell or card: line, bar, bullet, delta, radial
- **TimerBadge / TestCountdownBar**: Exam clock that counts to a deadline, with colour thresholds, an auto-expire hook and a sticky bar
- **CodeEditor / IDEWindow**: Monaco wrapper with language, theme, read-only and a Ctrl+Enter run hook. File list beside it
- **SpreadsheetGrid / SheetCalculator**: Editable cells with a real formula evaluator; errors render as errors, never a plausible number
- **ProctorStreamGrid / ProctorFlagOverlay**: Live candidate tiles with violation flags; displays streams, does not detect anything
- **ChunkUploader**: Upload a large file in pieces, with bounded retries, exponential backoff, pause and resume
- **DiagramCanvas / ArchitectureDraw**: Embedded diagrams.net editor over postMessage; draw.io XML in and out
- **DiffView**: What changed between two snapshots: added, removed and changed rows for an audit payload or a revision
- **DocumentViewer**: Show a scanned document (image or PDF) with zoom, fit, rotate and page count. The other half of FileUpload
- **Splitter**: Resizable panes. Drag the divider or move it with the arrow keys; percentages, collapse, full WAI-ARIA separator
- **SortableList**: Reorder a list by dragging or entirely by keyboard; the app owns the order
- **Timeline**: Ordered list of events with a rail, markers, timestamps and date groups
- **UploadCollection**: The list of uploaded files: progress, rename, delete, retry; the result FileUpload has no view for
- **RecurrencePicker**: Edit how an event repeats: daily, weekly on chosen days, monthly on a day or the third Tuesday, yearly; every N; ends never, after N or on a date; as an iCalendar RRULE, with a readable summary, never rewriting a rule it cannot show
- **ReminderPicker**: Edit an event's reminders as minutes before the start: presets and a custom amount, sorted and never duplicated; it edits them, it does not send them
- **EventCalendar**: A person's or a team's calendar: month page, week and day time grids, agenda; drag to move and resize, drag across empty time to create, tasks, reminder and repeat marks, RRULE expansion; it proposes, you apply
- **PlanningCalendar**: Resource-by-time grid: rows of people or rooms, appointments as blocks, day / week / month views; drag or Alt+arrow to reschedule, across rows if allowed; it proposes, you apply
- **Gantt**: Project schedule: a collapsing task tree beside bars on a shared clock, with percent-complete fills, slip chips, dependency arrows, milestone diamonds and planned-vs-actual bars; opens on a fit axis taken from the data, one tab stop with arrow-key grid navigation
- **ProductionSchedule**: Shop-floor schedule: work centres as rows holding many operations in lanes, changeovers drawn as time the machine is busy making nothing, finite capacity with overload, and a load histogram of booked over available WORKING hours
- **StatePill**: A machine’s state as a labelled pill: running, stopped, setup, planned stops and no data, from one shared vocabulary that also says how OEE counts the time
- **OeeGauge**: OEE as a half-circle gauge with Availability, Performance and Quality underneath. Computed from counts and times, banded against a plant’s own targets, and honest about what it cannot compute
- **StateTimeline**: A machine’s states along a shift, every stretch exactly as wide as its duration. Holes in the record hatched as no data, clickable stops, event markers, an axis in the plant’s timezone; stack them to compare machines
- **AndonTile / AndonBoard**: The plant board read from across the room: one tile per machine with its state, cause and a downtime clock (never an uptime one), optional trouble-first sorting, and a board that says when its data has stopped updating
- **ReasonCodePicker**: A touch grid for saying why a machine stopped or a part was scrapped: big targets, category chips, search by words or code, and arrow keys that never record a reason on the way past
- **ScanInput**: A field for a USB barcode scanner. Tells a scan from typing by timing, can refuse typed codes, checks each code through one callback, and can catch scans made anywhere on a station page
- **ProductionProgress**: A work order’s good and scrap against its target: scrap shown and never counted toward the target, over-production reported, a sliver once work starts, and optional cartons or pallets as segments
- **MeasurementInput**: An inspection reading checked against its limits as it is typed: pass, near a limit or out in words, a scale showing the tolerance and warning bands, locale-aware decimals, one-sided specs
- **StepRunner**: Operator work instructions one step at a time: enforced order, checklists that must all be ticked, measurements that must be in tolerance, issues that hold the line, and the reason written when a step cannot complete yet
- **LiveIndicator**: Whether a live screen is current: “Updated 12s ago”, turning to a warning when data stops arriving and to offline when the connection drops, announced to screen readers once per change
- **ShiftNavigator**: Step through a plant’s shifts in the plant’s own timezone. Night shifts belong to the day they start, daylight-saving days keep wall-clock times, and next stops at now unless the screen plans ahead
- **PlannedVsActual**: Pieces made this shift against the plan: the gap in words, what was made against what was planned so far, where the pace will end up, and a chart of plan and counter readings up to now
- **RateBars**: Output in equal time buckets, each bar coloured by what the machine was doing (a short green bar ran slow, a red stub stopped), with the rate now, the average and the target
- **LineCard**: One production line at a glance: state, the order it is running, good and scrap against target, and when it will finish or why it is not moving
- **CapacityHeatmap**: Booked hours against available hours, resource by period: a real table whose wash deepens with load, with over-capacity and work booked on a closed line drawn as alarms, totals that sum hours, and a drill-down on each cell
- **ColumnMapper**: Map a spreadsheet’s columns onto your fields: matched by name, never guessed, with every problem in words and a preview of the first rows marking each cell that will not import
- **GenealogyGraph**: Trace a lot, order or unit both ways: what it was made from and what it went into, each step a column, click any item to trace from it, and a trace cut short says so
- **RoutingGraph**: A process’s steps and which must finish before which: laid out by longest path, step status for the operator, and editing by keyboard or pointer that refuses any link closing a loop
- **Pivot**: Drag-and-drop pivot builder; fields into zones, 2D-windowed grid
- **MediaTimeline**: Filmstrip trim track with draggable ranges over thumbnails, a playhead, hover scrub and zoom. The app owns the state
- **Waveform**: Audio peaks lane with a draggable, trimmable clip window; shares a zoom with MediaTimeline so lanes align
- **Lazy options**: VirtualizedItems: drop-in windowing for huge option lists inside Combobox / Select
- **Virtualized items**: A windowed scrolling viewport that mounts only the visible rows of a huge list, from a dense array or a server-paged sparse source
- **Combobox + Async**: cmdk-backed; sync `options` or async `onSearch` with debounced loading
- **TreeSelect**: Pick one node from a hierarchy (accounts, item groups): type to search, matches shown under their ancestors
- **LookupField**: Pick a row from a table of choices (items, customers): column headers, search across the columns in any order, server results, the chosen row returned whole; F4 opens the full search
- **Alert**: Inline semantic callout; compound Icon / Title / Description / Actions API
- **Dialog + AlertDialog**: Radix Dialog modal surface, plus AlertDialog for destructive confirmations
- **Shortcuts**: Kbd key caps, useShortcut with scopes, and a ? overlay listing every key: one chord string, spelled per platform
- **Toast**: Radix Toast: imperative toast() plus a Toaster viewport; variants and actions
- **FileUpload**: Drag-and-drop or browse; accept / max-size validation with per-file progress
- **Bound* fields**: BoundInput / BoundSelect / BoundSwitch: form-wired field wrappers, no boilerplate
- **Stepper**: Multi-step wizard for onboarding + journey apps (horizontal / vertical, linear / non-linear)
- **Banner**: Page-top persistent callout: verification reminders, maintenance windows, impersonation
- **EmptyState**: First-run / no-data / no-results surface; icon + title + description + actions
- **Tabs**: Radix-backed tabbed navigation; underline + pills variants, horizontal / vertical
- **Accordion**: Radix-backed collapsible sections; single + multiple expand modes
- **Collapsible**: One region that shows and hides: the single disclosure that Accordion is too much for
- **NativeSelect**: The platform <select>, styled to match Input. Submits with no hidden input and opens as the OS picker on a phone
- **Label**: The <label> for a control outside a Form; required marker, sizes, peer-disabled dimming
- **Card**: Surface primitive + SelectableCard variant for goal pickers / plan selectors
- **Paper**: Document surface with a reading measure, document typography and a paper Dialog variant
- **StatCard**: A labelled figure with an icon, a delta and somewhere to go
- **Tile**: A launchpad: tiles with a mark, a name and a live count, in a grid that is one tab stop with arrow keys
- **Sheet / Drawer**: Slide-in side panel on Radix Dialog; right / left / top / bottom
- **DateRangePicker**: Two-month side-by-side calendar in a Popover; range anchoring, controlled / uncontrolled
- **DynamicDateRange**: Semantic periods such as "Last 7 days" and "This quarter". Stores the period, not today's two dates
- **TagInput**: Type + Enter chip input; comma-paste splits, Backspace removes, per-tag validator, max-N
- **MultiCombobox**: Multi-select Combobox with chip trigger + overflow collapse + sync / async option loading
- **Rating**: 5-star rating input; hover preview, arrow-key nav, sm / md / lg, customizable max
- **NPS**: Net Promoter Score 0-10 strip with detractor / passive / promoter color buckets
- **Likert**: n-point attitudinal scale; segmented + stacked layouts, custom option sets
- **TimePicker**: Segmented HH:MM(:SS) input, 12h / 24h, AM/PM, auto-advance + arrow stepping
- **DateTimePicker**: Calendar + TimePicker in one Popover; preserves time-of-day on day changes
- **QRCode and Barcode**: Draw codes as SVG for screens and print: QR (the e-invoice's signed QR, gate passes; error correction L to H), Code 128, EAN-13 and Code 39, dark on light in every theme
- **QRScanner**: Camera-based QR / barcode scanner; native BarcodeDetector + custom-decoder escape hatch
- **NotificationsInbox**: Bell icon + popover panel; day-grouped feed with unread badge + per-row actions
- **Breadcrumb**: Hierarchical navigation path; collapsible ellipsis for deep trees
- **Pagination**: Page navigation with truncated ranges; usePaginationRange hook
- **Sidebar**: Collapsible navigation shell; provider + trigger + grouped menu

### Heavy / optional (lazy peer deps)

- **Chart (recharts)**: Lazy-loaded line / bar / area / pie / donut; recharts is an optional peer dep
- **AnalyticChart**: Interactive business charts: bar, line, area, combo with two axes, pie, donut, waterfall, funnel, gauge, heatmap, scatter, treemap, and your own types; click to drill down or filter, a table view, PNG and CSV download
- **RichText (jodit)**: Lazy-loaded WYSIWYG editor; jodit is an optional peer dep
- **Map (leaflet)**: Lazy-loaded map with markers; leaflet + react-leaflet are optional peer deps
- **Camera (webcam)**: Lazy-loaded camera capture; react-webcam is an optional peer dep

### Zen-shaped

- **Icon**: zen-ui icon set (64 glyphs); inherits text colour, decorative by default
- **Object atoms**: ObjectStatus / ObjectNumber / ObjectIdentifier / ObjectMarker
- **Button family**: ToggleButton, SegmentedButton, SplitButton
- **Document tabs**: A workspace's open documents as closable, pinnable tabs with an all-tabs menu
- **Toolbar**: Actions that collapse into an overflow menu when they do not fit
- **Tree**: Hierarchical expandable list with full ARIA keyboard navigation

### Zen table ecosystem

- **SelectDialog**: Searchable list picker. Single selection commits on click, multiple on OK
- **ValueHelp**: F4 lookup dialog: the list picker plus a condition builder
- **ViewSettingsDialog**: Sort / group / filter settings; commits on OK
- **FilterBuilder**: Nested AND/OR conditions on any field as one serialisable object, for advanced list filters, report criteria and saved views; says in words what it filters
- **ViewManager**: Saved views beside the page title: name, save, save as, set as default, manage and share a list screen's filters, sort and columns as one object; storage stays the app's
- **FilterBar**: List Report filter area with fields, Go and Adapt filters

### Zen app frame

- **PageHeader**: A heading with a back affordance and one action. The light version of a page header
- **SkipToContent**: Keyboard bypass: the first Tab reveals a link that jumps past the app chrome to the content (WCAG 2.4.1)
- **ShellBar**: Top-level app header with branding, search, actions and a profile menu
- **StatusBar**: The strip along the bottom of an app or editor: text and clickable items on two sides, coloured chips for problems, and the least important items giving way first when it is narrow
- **FlexibleColumnLayout**: 1–3 column master-detail frame with responsive collapse
- **DynamicPage**: Title + header that snaps away on scroll; pinnable header
- **ObjectPageLayout**: Anchored sections with scroll-spy navigation

### Patterns (compositions, not exported components)

- **List Report**: FilterBar + DataTable: filter a set, read the result, act on a row

## Binding divergences an agent must know

The bindings are one API with five renderers, but three differences are
structural. Reaching for the React shape in another binding is a bug, not a
missing export:

- **Compound parts exist only in React, Solid and Angular.** `DialogContent`,
  `TabsList`, `AccordionItem`, `SelectTrigger` and the like are child
  components you compose (in **Angular** they are directives and
  `<ng-template>`s: `<ng-template zenDialogContent>`). The **vanilla** and **web-components** bindings expose
  each family as ONE factory (or one `<zen-*>` element) that takes data. There
  is nothing to name the parts. Do not import `DialogContent` from
  `@algorisys/zen-ui-vanilla`; it does not exist by design.
- **Select.** Every binding takes the data-driven form:
  `<Select options={…} label placeholder onChange />`, where `onChange` gets the
  value string or null. Write that; it runs anywhere. React ALSO exports the
  Radix compound parts (`SelectTrigger`, `SelectContent`, `SelectItem`, …),
  which exist only there.
- **Toast.** Every binding takes the Solid binding's calls: `toast("Saved")`,
  `toast.success`, `toast.error`, `toast.loading` (pass its id to
  `toast.success(msg, { id })` to replace it), `toast.promise`,
  `toast.dismiss(id)`, plus a `<Toaster position>`. Write those. React and
  vanilla also take `toast({ title, description, variant })`, which Solid
  does not.
- **All bindings share one version** (since 14.2.0): `14.3.0` of every
  package is the same release. Rarely, a component new in
  `@algorisys/zen-ui-solid` reaches the other bindings a release later; check
  the installed package's exports before using a very recent addition outside
  Solid.

## Styling your own markup: do not write `zen-` classes by default

The stylesheet you import (`<pkg>/styles`) is a **closed set**: UnoCSS generated
it by scanning zen-ui's own source, so it contains exactly the utilities zen-ui's
components use and nothing else. It never saw your app.

A `zen-` class you write in your own markup therefore produces **no CSS** unless
zen-ui already uses that identical class. It fails silently: no error, no
warning, a green build and an unstyled element.

**Use your app's own styling system for your own markup.** Plain Tailwind or
UnoCSS utilities, CSS modules, whatever you already have. The `zen-` prefix
exists so zen-ui cannot collide with your CSS; it is not a vocabulary offered to
you.

If you genuinely want to author `zen-` utilities, run UnoCSS over your own
source with zen-ui's preset:

```ts
// uno.config.ts, in YOUR app
import { defineConfig, presetUno } from "unocss";
import { ZEN_PREFIX, zenUnoTheme, zenAnimationsPreset } from "@algorisys/zen-ui-core/uno-preset";

export default defineConfig({
  presets: [presetUno({ prefix: ZEN_PREFIX }), zenAnimationsPreset],
  theme: zenUnoTheme,
});
```

Two things NOT to conclude when a `zen-` class does nothing:

- **Not "the preset has no spacing scale."** It does. `zen-p-7`, `zen-p-9`,
  `zen-p-0.5`, `zen-py-3.5`, `zen-gap-1.5` and arbitrary values like
  `zen-p-[10px]`, `zen-text-[0.7rem]`, `zen-grid-cols-[1fr_1fr]` all generate
  when UnoCSS is actually run over the file that uses them.
- **Not "the token is missing."** Check the spelling first. `muted-fg`, not
  `muted-foreground`; there is no `card` colour, so use `background`.

To restyle zen-ui's OWN components, override `--zen-*` custom properties. That
is the supported theming surface and it needs no build step.


## Rules that apply in every binding

- **You must import the stylesheet.** `import "<pkg>/styles";` once at your
  app entry. Without it, components render unstyled, because utilities resolve to
  nothing. An optional element reset is a separate opt-in: `import "<pkg>/preflight";`.
- **If you import both, preflight goes FIRST.** The reset sets
  `background-color: transparent` on `[type="button"]`. That is an attribute selector,
  so it has the same specificity as `.zen-bg-zen-primary`. A tie is broken by source
  order, so importing preflight SECOND makes it win and every solid `<Button>`
  renders invisible. Nothing errors and the build stays green.
- **Utilities are prefixed `zen-`; variants sit outside the prefix**:
  `hover:zen-bg-zen-primary`, `data-[state=open]:zen-p-4`, `!zen-p-4`. You
  rarely write these as a consumer, but if you extend a component's class, keep
  the prefix.
- **Theming is `--zen-*` custom properties. That is the whole public surface.**
  Override them in your own CSS. Five built-in themes switch via
  `data-theme`: `default`, `zen-theme`, `dark`, `paper`, `blue`.
- **Heavy components need an optional peer dep.** Chart wants `recharts`,
  RichText wants jodit, Map wants `leaflet`, Camera wants `react-webcam`. They
  lazy-load it; install it when you use one.

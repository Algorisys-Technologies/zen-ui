# todo.md

Tracking work that's deliberately deferred for after the shadcn / Radix
component migration is complete. Each item should be promoted to its own
issue / PR when its turn comes.

---

## Order of work (owner, 2026-11-04)

1. **Finish Solid first.** New components and the ERPNext review items are
   built and settled in Solid only.
2. **Then parity, in this order: React, then vanilla, then web-components.**
   Every "Parity: … (Solid only)" item below is part of that pass. React stays
   the API reference: where Solid's shape would not suit React, reconcile before
   porting, not after.
3. **Publish to npm** (owner, 2026-11-04: "just like tinyfly and yappydraw",
   https://www.npmjs.com/package/@algorisys/tinyfly). **On hold in the backlog
   (owner, 2026-11-16)** — not next; start only when the owner says so. Match
   how those packages publish (scope, metadata, workflow); the tarballs already
   install cleanly (CLAUDE.md, check:package). When it is live, add it to
   "Ship it" in CLAUDE.md.

## Open after 14.2.0 (2026-12-02)

- [ ] **Solid toast: keep the ✕ out of the live region.** The close button sits
      inside solid-toast's `role="status"` message element, so some screen
      readers may read "Close" after the message. Radix excludes it in React.
      Needs the live region moved off solid-toast's element.

## Next "ship it": align all four versions (owner, 2026-12-02)

- [x] **Release every binding at one shared version.** Done in 14.2.0. Today: solid 13.12.0,
      react 14.1.0, vanilla 13.12.0, web-components 13.13.0 (react's major was
      RichText's new `jodit` peer; wc went ahead with its own 13.11.0 npm debut).
      Pick the version from the highest (react's major), e.g. all four at
      14.2.0 or 15.0.0 per what the release contains. For solid, vanilla and wc
      the jump to 14 is a number only: say so in their release notes, so nobody
      hunts for a breaking change. Decide with the owner whether versions stay
      locked after that (CLAUDE.md "Decide the version" and the
      one-binding-at-a-time memory describe independent versions).

## Open after 12.14.0 (2026-11-17)

- [x] **Port 12.14.0's data colours to React → vanilla → web-components.** Done in 12.15.0.
      Solid is the reference: `barAccent`, `dependencyStyle` (ScheduleGrid
      `connectorStyle`), translucent body shading on tinted rows only, the two
      demo sections. Remove the four Solid-first KNOWN lines in check-props.ts,
      export `GanttDependencyStyle`, and check:parity goes green again.
- [x] **UnoCSS drops `/NN` alpha on every theme colour.** 12.15.1: the no-op modifiers are rewritten to what they rendered (no visible change, proven by snapshot) and `check:theme-alpha` keeps them out. Real translucency through the preset: done on feat/theme-alpha (plain classes byte-identical; `/NN` now fades). Ship as a MAJOR: apps that wrote `/NN` with the preset change. The preset maps
      colours to bare `var(--zen-color-*)`, so `zen-bg-zen-muted/40` emits
      `background-color: var(--zen-color-muted)`, fully opaque. About 60 uses in 20
      Solid component files (overlays, borders, rings), same in every binding.
      A preset fix (color-mix, or rgb channel tokens) changes how all of them
      look, so it is a MAJOR. Measure each component before and after.

## Open after 12.12.0 (2026-11-16)

- [x] **Publish the site for 12.10–12.12** — done 2026-11-16 (gh-pages
      e720a4bd, dev@be81ee4d; all five pages verified live). Two blockers:
      the owner freed inotify watches (ENOSPC), and deploy.sh's 300s preview
      timeout was too short (react took 648s) and posed as a browser crash —
      fixed in be81ee4d (900s, gen-previews exits on SIGTERM).
- [x] **Demo section numbering drifts between bindings** — fixed 2026-11-17.
      Solid gained React's "24. Column footers" and Pivot's "4. The same
      component". Vanilla and web-components' DataTable demo was rebuilt to
      React's list: 0–32 in React's order, with the seven missing sections added
      (11 resizing, 12 ordering, 13 per-column filters, 14 CSV/JSON export, 17
      virtualization combo, 24 column footers, 25 everything together) and the
      rest renamed and reordered. One extra stays, as 7b: vanilla's "filtering
      and sorting on the server", which React has no section for. Section 17
      says pinning is not drawn in vanilla's older grid (item below).
- [x] **Vanilla footer without totals has no select-column cell** — fixed
      2026-11-17; check:table-dom asserts the footer sits under its column with
      row selection on (fails without the fix: 1 of 35).
- [x] **Styling/freezing gaps left from the 12.11 audit** — done 2026-11-17,
      all four bindings: pinning in vanilla's older div grid (and its header
      now follows the rows sideways); `headerClassName` on Gantt /
      ProductionSchedule; PivotGrid `headerClassName`, `rowHeaderClassName`,
      `stickyHeader`, `stickyRowHeaders` (web components: json attributes for
      the two switches, which default to true). check:table-dom 41 per binding.
- [x] **Opt-in density for schedules/calendar/sheet/tree** — shipped in
      12.13.0 (2026-11-17), all four bindings: `density` prop (web components:
      attribute), sizes in core/density.ts, check:density + check:table-dom.



## Found during 12.4–12.6 (2026-11-05)

- [ ] **Report the Kobalte freeze upstream.** (Owner, 2026-11-18: skip for now;
      keep the patch.) `@kobalte/utils` 0.9.2 (latest)
      `scrollIntoViewport` loops forever on a scrollable ancestor under a
      modal scroll lock; zen-ui carries `patches/@kobalte%2Futils@0.9.2.patch`
      (CHANGELOG 12.5.0). Drop the patch once upstream ships a fix, and check
      the patch still applies whenever Kobalte is bumped.
- [ ] **ContextMenu from the keyboard (Solid)**: same Kobalte menu code as the
      DropdownMenu that froze. Untested; drive the menu key / Shift+F10 and
      arrow through it.
- [x] **Columns menu with `enableColumnPinning` is not keyboard-operable**
      (React, Solid): its rows are a Checkbox and pin buttons inside the menu,
      and a menu moves focus between items only, so Tab reaches the first and
      last focusable and nothing between. Needs items, not buttons (as the
      Alt+↑/↓ reorder did). (2026-12-01: already a submenu per column in React
      and Solid; verified from the keyboard in all four bindings.)
- [x] **React closes the Columns menu on Space** (Radix CheckboxItem's default);
      Solid keeps it open to toggle several. Parity: decide which, then match.
      **Decided (owner, 2026-11-18): stay open.** Toggling several columns at
      once is why the menu is opened. React changes to match Solid and vanilla
      (prevent the CheckboxItem's close on select); nothing else moves.
      (2026-12-01: done, and the pin choice + vanilla's submenu items too.)
- [x] **CLAUDE.md "Ship it" says `git merge --ff-only dev`**, which cannot work:
      `main` has carried "Merge dev into main" commits since ~12.1.0. Releases
      12.4–12.6 used `--no-ff`. Update the procedure. Also: SSH pushes failed
      intermittently on 12.6.0 (keyring agent); push each ref separately and
      check `git ls-remote`, never trust a chained push.
      (2026-11-06: fixed in 12.8.1 — `--no-ff`, one ref per push + `ls-remote`, and
      the dist-pkg / npm-package-react routes are in the procedure now.)
- [ ] **Buttons meant to look like the text around them** (ERPNext gaps doc,
      item 13's suggested sweep): tree rows, tab triggers, menu items may drop
      text-transform / letter-spacing without the preflight, as DataTable's sort
      label did. Measure with the head tokens set, the way 12.6.0 did.

## Found while making the bindings consistent (13.3.0, 2026-11-18)

- [ ] Web components: Popover's `aria-haspopup` / `aria-expanded` /
      `aria-controls` land on the trigger HOST (`<zen-button>`), not the inner
      `<button>` a screen reader focuses.
- [ ] Web components TreeTable: clicking a row chevron may not fire
      `zen-expanded-change` (seen in an ad-hoc test, possibly the selector).
      Removing `global-filter` keeps the last search text; vanilla keeps its
      working copy on controlled -> uncontrolled.
- [ ] PivotFilterMenu sort items: the check mark is aria-hidden, so the chosen
      direction is not announced (React and Solid); use menuitemradio /
      aria-checked in both.
- [ ] Pivot grid loading skeleton bars use `zen-ml-auto` (physical) in React
      and Solid; should be `zen-ms-auto`.
- [ ] React-only demo routes: none left. `/bound-fields` is React and Solid only
      by design (react-hook-form / modular-forms adapters).
- [x] React RichText is Jodit PRO (`jodit-pro-react`, commercial) with 20 more
      toolbar buttons than the free `jodit` the other bindings use; React's lib
      bundles KaTeX while the others take it as an optional peer. Both are
      packaging choices with licence and breaking-change weight; decide
      deliberately.
      (2026-12-01, owner: no PRO. React now drives the free `jodit` like Solid,
      KaTeX externalised; React's next release is a major — see CHANGELOG.)

## Found migrating propeak-omniflow's calendars (2026-12-01)

- [x] **PlanningCalendar (and EventCalendar) follow a keyboard proposal past the
      view's edge at once**, before the caller decides. With a confirm dialog that
      the user cancels, the view is left a week away from the item, which is still
      where it was. Follow only once the move is applied: e.g. remember the
      pending id and move the view when new `rows` / `events` put it out of view.
      All four bindings; additive (no API change).
      (2026-12-01: done in all four, unreleased. Core `calendarFollow` decides;
      the pending follow is recorded BEFORE the change callback, since a caller
      that applies synchronously hands back new data inside it.)

## Roadmap: the go-to UI library for every kind of app (owner, 2026-12-01)

Goal: an app of any kind — SaaS dashboard, CRM/ERP, e-commerce, content site,
mobile web, developer tool, chat — finds what it needs here, so nobody forks or
reaches for a second library. Measured against the 147 entries in Solid's
`nav.ts` and `packages/solid/src/index.ts` on 2026-12-01; everything below was
grepped and is genuinely absent (aliases already covered are listed at the end).

**Non-negotiable for every item (no breaking changes):**
- Additive only: a new component or an opt-in prop; existing defaults, output
  and APIs do not move. Minor bumps. (Memory: additive-only plans.)
- Built Solid → React → vanilla → web-components, demo + `nav.ts` `since`,
  port queue until all four have it, AGENTS.md regenerated.
- **Accessibility by design:** name the WAI-ARIA APG pattern it follows before
  building; full keyboard map; focus management (return focus on close, roving
  tabindex in composites); visible focus; screen-reader names/states/live
  announcements; RTL; `prefers-reduced-motion`; 24px minimum targets; contrast
  on all five themes. Driven in a browser with the keyboard, not just rendered.
- **Performance by design:** tree-shakeable (own module, no barrel cost — check
  with `check:size`, add a budget per heavy component); heavy third-party code
  is a lazily imported **optional peer, declared** (`check:package` now fails
  otherwise); lists past ~200 items virtualize (`virtual-window`); no layout
  reads in render loops; pure maths in core with a `check:*` contract.

**Tier A — primitives every app expects (shadcn / Radix / MUI parity)**
- [ ] HoverCard — preview on hover/focus (APG: tooltip-like, but interactive content).
- [ ] Toggle and ToggleGroup — pressed buttons; ToggleGroup is single/multi select.
- [ ] SegmentedControl — ToggleGroup's radio-group look for view switches.
- [ ] Menubar — desktop-app menus (APG menubar).
- [ ] NavigationMenu — site header with flyout panels (APG disclosure navigation).
- [ ] CommandDialog — ⌘K palette: `Command` in a Dialog with a global shortcut.
- [ ] AspectRatio — media boxes that keep shape without layout shift.
- [ ] CopyButton — copy to clipboard with an announced "Copied".
- [ ] DescriptionList — label/value pairs for detail pages (`<dl>`), responsive columns.
- [ ] Popconfirm — confirm a small destructive action in place (APG alertdialog, non-modal).
- [ ] InlineEdit — click-to-edit text with Enter/Escape and validation.

**Tier B — data and content apps**
- [ ] InfiniteList — load-more on scroll with `aria-busy` and a keyboard "load more" fallback; virtualized.
- [ ] TransferList — move items between two lists (keyboard and multi-select).
- [ ] Cascader — hierarchical picker (country → state → city), lazy children.
- [ ] Image + Lightbox/Gallery — responsive image with placeholder, lazy load, zoom; gallery with keyboard paging.
- [ ] Masonry — variable-height grid, virtualized.
- [ ] MarkdownView and MarkdownEditor — safe render (sanitised), editor with preview.
- [ ] JsonViewer — collapsible tree, copy path, search; virtualized for large payloads.
- [ ] LogViewer — streaming, virtualized, filter/search, follow-tail.
- [ ] Kanban board — lanes and cards with keyboard moves (the CRM hand-built two; proposes, you apply).
- [ ] TableOfContents / Anchor — scroll-spy for long pages.
- [ ] AnalyticChart kinds: sankey, sunburst, radar, boxplot, candlestick (have: area, bar, funnel, gauge, heatmap, line, pie, scatter, treemap).
- [ ] CalendarHeatmap — contribution-style year grid.
- [ ] OrgChart — hierarchy chart (reuse GenealogyGraph layout where possible).
- [ ] QuickView — Fiori's hover/click business card (open item in docs/fiori-gap-analysis.md).

**Tier C — collaboration, media and input**
- [ ] Chat: MessageList (virtualized, grouped by day, live region) + Composer (attachments, mentions).
- [ ] CommentThread — threaded replies, resolve, mentions.
- [ ] Mention — @-autocomplete inside Textarea/RichText.
- [ ] EmojiPicker — searchable, keyboard grid, lazily loaded data.
- [ ] VideoPlayer / AudioPlayer — accessible controls, captions, keyboard; native media underneath.
- [ ] ImageCropper — crop/rotate with keyboard nudging.
- [ ] SignaturePad — pointer + typed fallback (a drawn signature is not keyboard-reachable).
- [ ] TimezonePicker; MonthPicker / YearPicker / QuarterPicker / WeekPicker.

**Tier D — app shell, onboarding and mobile**
- [ ] Tour / Onboarding — step-through highlights, Escape to leave, never traps focus.
- [ ] DashboardGrid — draggable, resizable widget layout with keyboard moves; layout is data.
- [ ] BottomNavigation and BottomSheet — mobile shells (Sheet covers the side drawer).
- [ ] SwipeActions and PullToRefresh — touch gestures with button equivalents.
- [ ] Affix / BackToTop — sticky helpers.
- [ ] FileManager — folder tree + grid/list of files (composes Tree, DataTable, UploadCollection).
- [ ] Terminal — xterm-style output as a lazily imported optional peer.

**Tier E — marketing and content blocks** (only if wanted: apps/landing is unprefixed on purpose)
- [ ] Hero, FeatureGrid, Pricing table, Testimonial, Footer — as composed recipes in the docs rather than components, unless a consumer needs them shipped.

**Already covered under another name — do not rebuild:** Drawer = Sheet;
Resizable = Splitter; Sparkline = Micro charts; Countdown = TimerBadge;
Statistic/KPI = StatCard; Steps/Wizard = Stepper; Spinner = Loading;
Dropzone / image upload = FileUpload + UploadCollection; Speed dial = FAB;
Chip/Pill = Badge, StatePill, TagInput; Funnel / Treemap / Heatmap / Gauge =
AnalyticChart; Command menu (inline) = Command; Kbd exists.

**Before starting any of these:** pick by consumer demand (propeak, one-erp),
write the API in Solid first, and reconcile with React before the React port.

## Calendars: propeak-omniflow forked PlanningCalendar (2026-12-01)

Full review in [docs/propeak-calendar-gaps.md](docs/propeak-calendar-gaps.md).
All additive; Solid first. (2026-12-01: all five shipped in solid 13.11.0 and
react 14.0.0; ported to vanilla and web components, unreleased.)

- [x] PlanningCalendar editing contract: `onAppointmentChange` proposing
      `{ appointment, row, start, end, toRow }`, `canEditAppointment`, drop on the
      lane, duration kept, pointer + touch + keyboard. **Reverses the
      component's "does not edit" decision: owner's call first.**
- [x] PlanningCalendar `toolbarActions` (EventCalendar's name).
- [x] PlanningCalendar `renderAppointment`, `appointmentClassName`, and a
      `busy` appointment flag for optimistic saves.
- [x] PlanningCalendar `dayStartHour` / `dayEndHour` / `workingHours` /
      `hourStep` / `nonWorkingDays` passed through; `weekStartsOn` in core planning.
- [x] EventCalendar `href` on an event, so it renders as a link.

## Prop divergences found by check:props (2026-11-05)

`scripts/check-props.ts` KNOWN lists them; each closed one is a deleted line.
- [x] RichText `math`, `onImageUpload`: React only (Solid, vanilla lack them). ✓ 13.3.0.
- [x] CodeEditor: React `loading` vs Solid `loaderConfig`; reconcile to one API ✓ 13.3.0 (both in every binding)
      (vanilla has both).
- [x] PivotFilterMenu `onSort` / `sortDirection`: Solid only. ✓ 13.3.0.
- [x] DirectionProvider `locale`: Solid only. Intentional (Kobalte needs a locale); documented in check-props.
- [x] TreeTable controlled state in vanilla (✓ 13.3.0): `expanded`, `globalFilter`,
      `onGlobalFilterChange`, `sorting`, `onSortingChange`, `rowSelection`,
      `rowClassName`.
- [x] DataTable in vanilla: docs/vanilla-data-table.md (27 props, phases 1–5). ✓ 2026-11-05: all five phases; check:props 0 DataTable gaps.

## DataTable columns: follow-ups from the vanilla port (2026-11-05)

- [x] **A column's `size` is only a hint in the regular table, in every
      binding.** ✓ 2026-11-06: `respectColumnSizes` (min-width per sized
      header), default on with pinning or resizing, opt-in elsewhere. Table layout is automatic and the table is 100% wide, so the
      browser squeezes sized columns to fit: measured in React's pinning demo
      at 1100px, Name 86 of 180px, Manager 84 of 180, and the table does not
      scroll at all, which leaves pinning nothing to do. Fix in all bindings
      together (a min-width per cell, or the table at least its total size),
      measured with the route snapshots: it changes every sized table.
- [ ] **The per-column filter row's controls are badly sized in every
      binding**: a text filter beside its operator select is squeezed to a stub
      in a narrow column (React's Name filter measures ~28px), and number
      filters use the full-height NumberField with −/+ steppers, so a range
      filter is wider than most columns. Fix together: a min width for filter
      cells, and a compact number input without steppers in the filter row.
- [ ] **Grouping in vanilla with row virtualization or the div grid**: phase 4
      grouped the regular table only. React and Solid group in both.
- [ ] **React / Solid show an always-empty "Expand" column when grouping
      without `renderSubRow`** (the group expander lives in the group cell).
      Vanilla shows the expand column only for `renderSubRow`; drop it in React
      and Solid too, measured with the route snapshots.
- [ ] **Pinning in the older div-grid body (`enableVirtualization`)**: React
      and Solid have it; vanilla's port did not reach it. Same for live width
      feedback while dragging a resize handle there (applies on release).
- [x] **Converge the Columns menu's pinning UI**: vanilla's submenu per column
      (Show column; Not pinned / Pin to left / Pin to right) is keyboard-
      reachable; React's and Solid's in-row pin buttons are not (see the
      12.4–12.6 section). Bring React and Solid to the submenu. (Done before
      2026-12-01; still open: Alt+↑/↓ reorder is not wired on the submenu
      trigger, so with pinning AND ordering there is no keyboard reorder in the
      menu, in any binding.)

## Message catalogue: split per namespace (owner, 2026-11-05)

12.3.0 shipped the parity pass with three React size budgets raised 10 kB
(Gantt 80, ProductionSchedule 80, both 85), by decision: every translated
component imports `DEFAULT_MESSAGES` as one object (722 messages, 9.3 kB gzip
minified), so a bundler keeps all of it.

- [ ] Split the catalogue so each component imports only its own namespace's
      defaults, in core and all four bindings, keeping `DEFAULT_MESSAGES` /
      `ZenMessages` as the public union (additive). Then lower the three
      budgets back (measured before: 56 / 60 / 66).
## Raw rem literals in DataTable's edit-cell (found 2026-11-05)

- [x] `edit-cell` in Solid, React and vanilla uses `zen-m-[-0.5rem]
      zen-p-[0.4rem]`, against CLAUDE.md's "no raw rem literals". ✓ 2026-11-18:
      `-zen-m-2 zen-p-1.6`, the spacing-scale utilities of the same size: the
      generator emits the identical declarations (margin:-0.5rem,
      padding:0.4rem), and all three built stylesheets carry the new rules and
      none of the old. Replace with
      utilities or tokens of the SAME computed size (0.4rem is 6.4px: no
      standard step), measured identical, in all three at once.

## Vanilla DataTable: the features it never had (found 2026-11-05)

- [x] Grouping (and so group subtotals), per-column filters (and so
      `enableFilterOperators`), expandable rows (`renderSubRow`), column
      visibility / pinning / resizing / ordering. ✓ 2026-11-05: the vanilla port. React and Solid have them;
      the parity pass ported only 12.2.0's additions. check:parity cannot see
      a missing PROP, which is how this stayed hidden.

## Latent: Label's `leading-none` is dropped by its own size class (found 2026-11-05)

- [ ] Solid Label (`form/label/label.tsx`) writes `cn("… zen-leading-none …",
      SIZES[size])`, and `cn()` treats a later font-size as also setting
      line-height, so `leading-none` never applies; React's `labelVariants`
      (cva + cn) likely the same. Long-standing (before 12.1.1), so labels
      have always rendered at the size's own line-height: fixing it changes
      every label's height, which is a breaking visual change. Decide for the
      next major; the same trap bit StatCard in 12.2.0 (fixed, see CHANGELOG).

## Parity: Gantt planned vs actual (Solid only, 2026-11-25)

Core is shared and done: `actualStart`/`actualEnd` on `GanttTaskNode`,
`ganttActual` (own or rolled up; open = running to now), `GanttRow.actual`,
`ganttTaskStatus(…, actual)`, `flattenGanttTasks({ deriveFromActuals })`,
`ganttFitRange({ now })`, `ganttActualLayout(rowHeight, barPx, layout)` and the
`gantt.actualSpan` / `gantt.actualRunning` messages. Pinned in check-gantt.ts.

- [x] **Port to React, then vanilla, then web-components** (13.6.0), from Solid's
      `GanttTrack`: props `actualLayout` ("strip" | "split"), `deriveFromActuals`,
      `actualBarClassName`, `actualBarColor`; pass `now` to `ganttFitRange` and
      `deriveFromActuals` to `flattenGanttTasks`; the planned bar's top/height
      from `ganttActualLayout` (strip leaves it where it was — arrows route at the
      row middle); the actual bar a SIBLING of the planned one (`data-gantt-actual`,
      `data-gantt-actual-open`, aria-hidden, status FILL unless a colour is given,
      end squared while open), its dates appended to the planned bar's sr-only
      name and title, and to the no-dates fallback. Milestones draw no actual bar.
      Demo section "19. Planned vs actual" (two charts: strip with the variance
      column, split with a colour). Then drop the four KNOWN lines in
      check-props.ts.
- [x] **check:schedule-dom**: assert the actual bar stays inside its row and
      below the planned one, in every binding, once ported (13.6.0).
- [ ] Later, if asked: an actual marker for milestones; a "primary" layout
      (actual as the main bar, plan as a ghost) — that one moves the arrows.

## Parity: DataTable `enableRowVirtualization` (Solid only, 2026-11-04)

- [x] **Port to React, then vanilla, then web-components**, from the Solid
      DataTable (`VirtualRows` and the `virtualize` path of `BodyTable`): spacer
      rows around the mounted window, the expanded panel as an item of its own,
      `getItemKey` / `rangeExtractor` returned as NEW functions when what they
      read changes (the virtualizer recomputes only on identity), the tab stop
      and the editing row kept mounted, focus restored when a list update moved
      the focused row (a moved node drops focus), the estimate learned from the
      first measured row, `keepInView` nudging the scroller only. Bring the
      group-row fix with it (a grouped row never opens `renderSubRow`). Add the
      "6b. Row virtualization" demo section to each, then regenerate the skill
      API docs (they are built from the React types).
      Also port the row drag (BodyTable `startDrag`: drop index from the
      virtualizer's layout, edge autoscroll, Esc, the dragged row kept mounted,
      every window listener removed on drop and on unmount), the de-duplicated
      kept rows (a row both focused and edited was mounted twice), and
      `RowMoveContext` (an editor ignores the blur a DOM move causes).
- [x] **Port this round's Solid DataTable fixes**: the inline number editor
      takes focus (React has the same bug); the select editor opens at once
      (React already does); sort priority only for 2+ sorted columns and no
      `zen-text-[1rem]` (React shows it always; vanilla has the size only).
      Solid gained `enableFilterOperators` from React.
- [ ] **Reconcile UrlDataTable's filter operators.** React turns them off (the
      server owns the predicate, and its chip showed "[object Object]"); Solid
      keeps them and writes `id:op:value` to the URL, with no such bug. React is
      the reference, but switching Solid off removes a working control: decide.
      **Decided (owner, 2026-11-18): keep the operators.** Port Solid's working
      `id:op:value` URL form to React (and fix its chip), rather than remove a
      working control from Solid. Additive, so a minor.
- [ ] **Keyboard reordering of rows** (both bodies): the drag handle has no (2026-11-05: partly — React unvirtualized rows reorder by keyboard (dnd-kit); virtualized and Solid do not.)
      keyboard path yet.

## Parity: DataTable `enableCellNavigation` (Solid only, 2026-11-04)

- [x] **Port to React, then vanilla, then web-components**, from the Solid
      BodyTable's "cell navigation" section: one capture-phase keydown and one
      pointerdown / copy / paste / dblclick listener on the table (not per
      cell), the active cell as the tab stop, Shift extends from the active
      cell, the far corner scrolled to, RTL swapping ← →, Enter/Tab/Esc out of
      an editor handled after the editor (a task later, since editors'
      handlers are delegated), `keepCellInView` clear of the sticky header and
      pinned columns. Core's `grid-range` is shared already. Also: the typed
      seed (`EditingState.seed`), `EditableCell` `navigable`, `onCellsEdit`,
      editors that end once (React: check whether Esc saves there too), focus
      restored after a row rebuild (for keyboard rows as well), and
      `overflow-anchor: none` on the virtualized scroller. Add the "6c" demo.
- [ ] **Fill handle and row adding** in cell mode (drag a cell's corner to copy
      down; Ctrl+Insert to add a row, as the ERP's ChildGrid does), then move
      ChildGrid onto DataTable.

## Parity: ContextMenu and DataTable `contextMenu` (Solid only, 2026-11-04)

- [x] **Port to React (Radix `@radix-ui/react-context-menu`, the shadcn parts),
      then vanilla, then web-components.** From Solid's
      `context-menu/context-menu.tsx`: the menu key and Shift+F10 open it at the
      focused element's corner (a dispatched contextmenu; the browser's own
      keyboard contextmenu suppressed only while the key is held, never a
      button-2 one), the first item focused when opened by key, focus returned
      to what it was opened on. DataTable: `contextMenu(target)`, `data-row-id`
      / `data-column` only when set, a right-click focuses the row or cell,
      `DataTableMenuTarget` exported. Add the /context-menu demo and "6d".
- [ ] **Never pass `a && b` or `a ? b : c` as a child component's prop when it
      can be read from a native handler.** Solid compiles them into a memo per
      read; read outside an owner, each leaks a computation. Pass an accessor
      call. Found and fixed in DataTable's BodyTable props (2026-11-04); worth a
      sweep of the other components' native handlers.

## Parity: Shortcuts (Solid only, 2026-11-04)

- [x] Port Kbd, the provider and hook (React: a context + useEffect; vanilla and
      WC: a registry object and an element), ShortcutHelp, keyshortcut() and
      shortcutLabel(), on core's `keys` (shared already). Demo /shortcuts.
      ERPNext review A2.
- [ ] Then let components name their keys: a `shortcut` prop on Button, menu
      items (DropdownMenuShortcut / ContextMenuShortcut from a chord) and Tooltip,
      so the label, aria-keyshortcuts and the registered key cannot disagree.
- [ ] F6 pane cycling (review A3) can be one more registration on this.

## Parity: DataTable server-side export (onExport, ExportRequest) (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `export-request` (shared already).
      The request must be identical across bindings (same column order, same
      inferred formats, same filter shapes) — a server is written once.
      Selected ids come from the selection STATE (ids), not loaded rows.
- [ ] Not in this cut: an "export the current page" scope; a progress
      indicator for a background-job export (onExport could return a handle);
      a client-side .xlsx writer for small offline tables (owner: export is the
      server's; revisit only if asked).

## Parity: DataTable totals (meta.aggregate) and the no-variant filter fix (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `aggregate` (shared already). In
      Solid a footer function must RETURN A GETTER: flexRender mounts it as a
      component, whose body runs once, so a computed value never followed a
      filter (measured). The "Total" label is chosen at render time (first
      visible column without a total), because grouping moves columns. Check
      React's DataTable for the no-variant filter bug too: an `{ op, value }`
      filter on a column with TanStack's auto filterFn matches nothing.
- [ ] Not in this cut: a totals row for selected rows only; totals in (2026-11-05: partly — export request carries totals; client CSV does not; no selected-only totals.)
      the CSV / Excel export (C4 will want them).

## B1: translatable strings — batches 2 and 3 (2026-11-04)

- [x] Batch 2: tables and data (DataTable, url-data-table, tree-table,
      Pagination, Pivot*, SpreadsheetGrid, Chart, MicroChart).
- [x] Batch 3: everything else on check:strings' NOT_YET_SWEPT list, plus
      words generated in CORE (FilterBuilder's operator words and summary
      sentence from core filter.ts; DynamicDateRange's period names from core
      date-range.ts; Barcode/QR error reasons from core barcode.ts). Core
      functions take English today; give them a message lookup (same keys), so
      describeFilter etc. translate too. Done: optional `t` on
      formatDateRangeValue / operatorLabel / describeFilter, barcode error
      `code` + `values`; NOT_YET_SWEPT is empty (135 of 135 clean).
- [x] Combobox takes `id` and `aria-label` (on its input): `<label for>` names
      and focuses it (measured).
- [x] Each batch: route snapshots must be identical to the baseline for every
      pre-existing route (see "Regression proof" above). Batches 1, 2 and 3
      measured: 120 of 120 identical after batch 3.
- [x] Parity: React / vanilla / web-components read the same core catalogue;
      check:strings to be extended to each binding in the parity pass.

## Parity: AmountField, QuantityField, LocaleProvider, ObjectNumber number= (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `number-format` (shared already).
      LocaleProvider is OPTIONAL everywhere: a component reads its own prop,
      then the provider, then the old behaviour. Demo /amount-field.
      ERPNext review B2.
- [x] The field hints moved to the message catalogue (B1 batch 1).
- [ ] Not in this cut: a DataTable amount column / cell editor on AmountField;
      ↑↓ stepping in AmountField (NumberField has it).

## Regression proof for sweeping changes: route snapshots (2026-11-04)

The owner's rule: existing code must not break. For a change that touches
many components (B1's strings), snapshot every demo route's accessibility
tree before and after; every pre-existing route must be identical. Scripts
(session scratchpad, worth promoting to scripts/): snapshot-routes.mjs (fixed
clock and Math.random, masked generated ids) and compare-snaps.mjs. Two runs of
unchanged code agree on 117 of 118 routes; the welcome page's lazy preview
images are the only noise (bare "- img" lines, ignored). B2 measured: 117/118
identical, the welcome catalogue the only change (the new entry).

## Parity: ViewManager (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `views` (shared already). Kobalte
      behaviours it had to work round, all found by driving it: radio items in
      a menu stay open by default (closeOnSelect for a picker); a dialog opened
      through `open` gets no onOpenChange (reset state in an effect on open);
      replacing the focused button inside a dialog lets the focus trap move
      focus, so a two-step delete is ONE button that changes in place. Check
      each against Radix. Demo /view-manager (localStorage; a ?view= link).
      ERPNext review B3.
- [ ] Put it in FilterBar's `variant` slot in a List Report demo, with a
      DataTable's sort/columns state, once the parity pass reaches FilterBar.

## Parity: FilterBuilder (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `filter` (shared already). Three
      Solid traps it hit, all measured: rows must be keyed by node ID (each edit
      builds a new tree; keying by object re-creates the row being typed into);
      the value editor must depend on the field's TYPE, memoised (reading the
      field re-ran it on every edit); and Select option lists must be stable
      and handlers must ignore a "change" to the current value (Kobalte reports
      the selection again when options change identity: a stack overflow).
      React will not have the first two, but check the third against Radix.
      Demo /filter-builder. ERPNext review C5.
- [ ] Not in this cut: drag to reorder conditions; a "relative date" value
      (this month, last 7 days, as DynamicDateRange has); a server-side
      translator (filter -> SQL / Frappe filters) is the consumer's.

## Parity: QRCode and Barcode (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `barcode` (shared already, with
      `qrPath`): SVG, crispEdges, quiet zone drawn, dark on light via
      --zen-code-dark/--zen-code-light, the reason shown in place of a code that
      cannot be encoded. Demo /barcode. ERPNext review C6. Verify by decoding the
      RENDERED page with zxing-cpp at whole pixels per module (the Solid drive
      script rasterises the SVG in the page and reads its pixels).
- [ ] Not in this cut: GS1-128 (FNC1 and application identifiers), EAN-8 /
      UPC-A, a logo over the QR's middle (needs level H), a QR "Kanji" mode.
- [ ] Do not test QR detection with ZXing-js: its detector misses ~1 large
      symbol in 8 from ANY encoder (bit-identical grids from the qrcode package
      failed on the same 27 of 203); zxing-cpp finds all.

## Parity: LookupField (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `lookup` (shared already). The list
      is ONE grid with the header and rows as subgrids (separate grids per row
      could only align fixed widths: the flexible column was squeezed to "H…"
      while an alignment check passed); its placement is Solid's
      lib/anchored.ts (portal, flip, follow scroll, kept on screen). The field
      never keeps text that is not a row; Tab picks only after a search; Esc
      closes, then undoes; onSearch is debounced and aborts the stale request.
      Demo /lookup-field. ERPNext review C2.
- [ ] A LookupField cell editor for DataTable (the invoice-line item column).
- [ ] React check: does Radix Tabs inside a Dialog swallow Esc as Kobalte's did
      (fixed in Solid's TabsList, 2026-11-04)? Test ValueHelp there before porting.

## Parity: DateInput (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `date-input` (shared already): the
      field reads on Enter / blur and keeps invalid text marked (never
      rewritten); Esc reverts; ↑ ↓ a day, Shift a month, within min / max /
      isDateDisabled; Alt+↓ opens the calendar FOCUSED ON THE CHOSEN DAY (else
      today), and closing returns focus to the field, not the calendar button
      (which is tabIndex -1). Demo /date-input. ERPNext review C1.
- [ ] The same typed reading for DateRangePicker and DateTimePicker, and a
      DataTable date editor built on it.
- [x] **Closed:** DatePicker `initialFocus="selected"` (opt-in; the default
      stays "first" until the next major), and the Calendar's days now take the
      arrow keys (← → ↑ ↓, Home / End, PageUp / PageDown, Shift for a year),
      which did nothing before. Original note:
      Solid's Calendar opens focused on "Previous month" (DatePicker too);
      DateInput works round it with onOpenAutoFocus. Fix it in Calendar itself
      once the owner agrees the change of focus is not breaking.

## Parity: TreeSelect (Solid only, 2026-11-04)

- [x] Port with the parity pass, on core's `tree-select` (shared already):
      combobox + role="tree" popup with aria-activedescendant; typing into the
      closed field starts a fresh search; the first pickable match active; ← →
      are the text's while there is text; only a key scrolls the list (hover
      would slide it under the pointer); groups in leavesOnly are operable, not
      aria-disabled. Demo /tree-select. ERPNext review B4.
- [ ] A tree mode for ValueHelp (B4's second half), and async children for big
      trees.

## Parity: Tile and TileGrid (Solid only, 2026-11-04)

- [x] Port with the parity pass: tiles as links / buttons / plain elements by
      what they do, `locked` (activatable), the one-tab-stop grid whose ↑↓ follow
      the laid-out columns (measured from offsetTop, so they survive a column
      dropping), `--zen-tile-min-width`, and the grid being full width. Demo
      /tile. Gaps report item 4.

## Parity: the gaps-report batch (Solid only, 2026-11-04)

- [x] Port with the rest of the parity pass (ERPNext docs/zen-ui-component-gaps.md
      items 2–11): ShellBar `search` (with `bar.compact`); SegmentedButtonItem
      `count` (named "Paid, 4"); StatCard `size="lg"` and `chart`, and the
      card-link underline fix; MicroBarChart `baseline`; ObjectStatus `stamp`
      (soft-fg colours); the table tokens read by each binding's table
      primitives and DataTable header buttons; the ObjectPage section-title
      token; Combobox and Select `invalid`, Input's aria-invalid border, and
      Select's aria-invalid; DocumentTabs `closeLabel`; the list resets
      (Breadcrumb, Stepper, FileUpload: check each binding's own lists).

## Parity: Sidebar collapse modes and counts (Solid only, 2026-11-04)

- [x] Port `collapseMode`, `overlay` (container-width breakpoint; Esc, outside
      click and link-follow close it; focus in and back; leaving overlay restores
      the earlier state), `SidebarHeaderLabel`, `SidebarMenuBadge`,
      `SidebarMenuSub badge`, the header-on-the-rail fix, and the menu button's
      link styling to React, vanilla and web-components, with demo sections 3
      and 4. Gaps report item 1 (ERPNext docs/zen-ui-component-gaps.md).

## Decided: MicroBarChart's default baseline (2026-11-04)

- [x] **Closed (owner: no breaking changes):** the default stays as it is;
      `baseline="zero"` is the opt-in (Solid, shipped). Making it the default is
      a next-major change. Original note:
      MicroBarChart stretches the values' range over its height by default, so
      a bar's length is not its value (31 against 55 drew as a sliver against a
      full bar). Fine for a sparkline's shape, misleading for any figure read
      as an amount. `baseline="zero"` is opt-in now (Solid); making it the
      default is a visible change for every existing chart, so a major-version
      call for the owner. React's MicroBarChart likely shares the behaviour.

## Decided: warning text contrast (found 2026-11-04)

- [x] **Closed (owner: no breaking changes):** an opt-in token. Warning TEXT
      (ObjectStatus, ObjectNumber, Countdown, StatCard's trend) now reads
      `--zen-color-warning-text`, falling back to `--zen-color-warning`, so
      every page looks exactly as before (measured: 21 elements, 3 themes,
      identical computed colour); `:root { --zen-color-warning-text:
      var(--zen-color-warning-soft-fg); }` makes it 5.23:1. The default
      changes in the next major. Original note:
      `--zen-color-warning` as text on white is 1.77:1 (body text needs 4.5:1);
      `--zen-color-warning-soft-fg` is 5.23:1. ObjectStatus (plain, `state="warning"`)
      and ObjectNumber use the plain colour for text, so warning statuses are
      hard to read. The new stamp uses soft-fg. Switching the existing text to
      soft-fg is a visible change: the owner's call (a fix, or a major).

## Demo site: the "New" tag (owner, 2026-11-04)

- [x] Solid's `nav.ts` entries take `since` (the version a component first ships ✓ 2026-11-05: New/Updated marks in all four demos (12.3.0).
      in) and the sidebar and catalogue mark them **New** while that is the
      current release's minor or later, so the mark expires on its own. Mark
      every new component with `since`. Port the field and the pill to the
      React, vanilla and web-components demos with their components.
- [x] The Solid demo header and the catalogue heading disagreed: the catalogue
      counted the Patterns group (screens built from components). It counts as
      the header does now (both 117).

## ERPNext review: section C (from the commercial suites, 2026-11-04)

- [ ] Read with the owner's decisions: typed dates (DatePicker has no text (2026-11-05: partly — most of section C shipped; smart paste, AI hooks, file manager not.)
      input, confirmed), a table combobox, grid totals (DataTable already renders
      a column `footer`; missing are declarative aggregates, a sticky totals row
      and group subtotals), xlsx/PDF export, a filter builder, barcode and QR
      generation; then scheduler, smart-paste/AI hooks, hierarchy diagrams, a
      file manager. ERPNext docs/zen-ui-desktop-erp-review.md.

## Demos: two build JSX outside a root (found 2026-11-04)

- [x] `NewDiffViewDemo.tsx` (line ~35) and `NewObjectPageDemo.tsx` build ✓ 2026-11-05: both build in components now.
      components at module load, so Solid warns "computations created outside
      a `createRoot`" on every demo page. Move that JSX into the components.

## Architecture: themeless core, themes as a package (owner, 2026-11-04)

- [ ] **For discussion.** The owner wants zen-ui themeless, with themes in a
      separate package or folder: a headless use, the default theme, and
      extending a theme. Today the bindings ship styled components on
      `--zen-*` tokens, and core carries tokens.css with the five themes.

## From the ERPNext port (2026-11-04)

- [x] **BreadcrumbList's `<ol>` keeps the browser's list style**: without the ✓ 2026-11-05: fixed in all bindings (12.1.x).
      opt-in preflight every BreadcrumbSeparator `<li>` shows "1." "2." and the
      row is 44px tall instead of 20. Reset list-style, margin and padding on
      the component itself (ERPNext docs/zen-ui-component-gaps.md, item 11).
- [x] **Desktop-app gaps the ERP reported**: Sidebar that can hide completely ✓ 2026-11-05: collapseMode, counts, Tile, stamp shipped.
      when collapsed, and a narrow-screen overlay; counts on filter tabs;
      launchpad tiles; a KPI hero with a chart; a status stamp; table tokens.
      The owner is reviewing ERPNext's full report and will send it.
- [ ] **Deprecate `enableVirtualization`** at the next major, in favour of
      `enableRowVirtualization` (a visual change for its users, hence a major).

## Parity: DocumentTabs (Solid only, 2026-11-03)

- [x] **Port DocumentTabs to React, then vanilla, then web-components**, from
      `packages/solid/src/components/document-tabs/document-tabs.tsx` (the
      reference for behaviour: manual activation, Delete closes, middle-click
      closes, strip-only scrolling, per-tab ResizeObserver so a font load or a
      label change keeps the active tab in view, cleanup of refs and observers
      per tab). Then React's shape becomes the API reference (CLAUDE.md, binding
      parity), the demos match, the React nav.ts entry is added and
      `bun run gen:agent-guide` and `gen:skill-api` are rerun.
      `check:parity` stays red until all four land. Built Solid-first for
      Algorisys One's workspace (its docs/UI-DESKTOP-PLAN.md, phase 2).

## Parity: DataTable keyboard rows (Solid only, 2026-11-03)

- [x] **Port `enableKeyboardNavigation` / `onRowActivate` / `rowLabel` to React,
      then vanilla, then web-components**, from the Solid DataTable's plain
      body (`BodyTable`): roving tabindex on rows, the index clamped as rows
      change, keys from `@algorisys/zen-ui-core/row-keys` (`rowKeyTarget`,
      `ownsArrowKeys`), Alt left alone, Enter/Space/Ctrl+A on the row itself
      only, the focus-visible outline. Add the "5b. Keyboard rows" demo
      section to each. Then extend all four to the virtualized and
      row-ordering bodies, which ignore the flag today.

## Demos: DataTable `fillHeight`, ShellBar `profile.menu` (2026-11-04)

- [ ] **A demo section for each, in all four bindings.** Both shipped in every (2026-11-05: partly — fillHeight demoed in all four; ShellBar profile.menu in none.)
  binding with no demo: `fillHeight` (a list that is the page's main pane — needs
  a fixed-height frame to show anything) and `profile.menu` (a profile menu with
  radio groups). Driven in a real app (the ERPNext port) instead; add the
  sections together so the demos keep matching.

## Housekeeping / release readiness

The migration on `ui-refactor` is feature-complete but hasn't been
prepped for release. Decide each of these before any merge / publish.

- [x] **Branch strategy** — `master` is still at the initial commit. ✓ 2026-11-05: main/dev flow with release tags.
      Open a PR for `ui-refactor` → `master`, or keep as a long-lived
      branch?
- [x] **CHANGELOG.md + version bump** — this is a breaking change set ✓ 2026-11-05: long since (3.0.0).
      (new exports, legacy types renamed `Legacy*`, primary export
      shapes changed). Recommend v3.0.0 with a written migration
      guide alongside.
- [x] **README update** — current README / DEV_GUIDE.md / ✓ 2026-11-05: README documents the current packages.
      library_usage.md still describe the legacy API.
- [x] **Remote push** — stale as written. `origin` is
      `github.com:Algorisys-Technologies/zen-ui` and `dev` tracks `origin/dev`;
      pushed 2026-07-15. `main` is also on the remote, so the branch-strategy
      question above is about merging, not about publishing.
- [ ] **Unit + interaction tests** — none exist on the new components.
      Cover at minimum: keyboard nav on DropdownMenu / Select,
      indeterminate Checkbox, Switch + RadioGroup form submission
      round-trips, asChild composition through Button's Slottable.
- [x] **`Math.random()` → `React.useId()` audit** — flagged in ✓ 2026-11-05: only demo data uses Math.random.
      docs/rp-review-1.md (P1-4). Migration mostly replaced these
      organically (Radix primitives use useId internally), but a final
      grep should confirm zero remaining call sites in the new code.
- [ ] **Final tick-through of [docs/rp-review-1.md](docs/rp-review-1.md)
      P0/P1 items** — most are resolved by the migration; confirm and
      mark closed.
- [x] **Bundle size** — current Vite build emits a ~1.96 MB JS chunk. ✓ 2026-11-05: sideEffects + preserveModules; check:size.
      Code-split the library entry; split per-component imports.
- [x] **Drop heavy deps from `dependencies`** — `onnxruntime-web` ✓ 2026-11-05: none left in any package.json.
      (~10 MB), `raygun4js`, `regenerator-runtime`, `react-flags-select`
      should move to `peerDependencies` / `optionalDependencies` or be
      removed.
- [ ] **`visual-check` never opens anything, so overlay content is unverified.**
      It loads each route and screenshots it. Every overlay family — DropdownMenu,
      Select, Popover, Dialog, Sheet, Tooltip, ContextMenu — mounts its content
      only on open, so none of that markup is ever rendered during the check.
      12.0.1 is the proof: a Solid DropdownMenu threw the moment its trigger was
      clicked, and the harness reported "108 routes, no runtime errors" against
      that exact build, honestly, because it never clicked. The route count made
      it read as broad coverage. Smallest useful version: per route, click each
      element with `aria-haspopup` or a known trigger `data-` attribute, wait for
      the overlay, and fail on any page error — reporting the COUNT of triggers
      opened, so a zero denominator cannot pass (the trap already documented in
      CLAUDE.md). `check:schedule-dom` is the precedent for driving the DOM
      rather than photographing it.

---

## Phase 2 — Component behaviours (after all components are migrated)

Once the migration is complete, the library needs to add capabilities
that are common to data-heavy UIs but are not part of the headless
primitives themselves. Treat these as **per-component opt-ins**, not as
a global concern.

### Up next — in this order

1. [x] **`<DataTable>`** built on `@tanstack/react-table` +
       `@tanstack/react-virtual`. Single primitive with toggleable
       capabilities so callers compose what they need:
       - [x] `enableVirtualization` (off by default; flip on for ≥ 200 rows)
       - [x] `enablePagination` (client-side; with page-size selector)
       - [x] `manualPagination` (server-driven cursors)
       - [x] `enableSorting` (per-column toggle)
       - [x] `enableColumnFilters` (global filter)
       - [x] `enableRowSelection` (Checkbox in a select column)
       - [x] `enableColumnVisibility` (DropdownMenu of columns)
       - [x] empty state, loading state, error state

   **Follow-ups (all opt-in, separate commits):**
   - [x] `enableColumnOrdering` — drag column headers to reorder
         (@dnd-kit horizontalListSortingStrategy). `onColumnOrderChange`
         callback lets the caller persist the order (e.g. localStorage).
   - [x] `enableColumnResizing` — drag the right edge of any header.
         `columnResizeMode: "onChange"` so the body updates live.
   - [x] `enableColumnPinning` — pin columns to the left/right edge.
         `initialColumnPinning={{ left, right }}` for the common static case;
         `columnPinning` + `onColumnPinningChange` for controlled. Pinned cells
         get sticky offsets + a soft inner-edge shadow. Combines with
         `stickyHeader` for a 2-D freeze. Works in virtualized mode too
         when pinned columns have explicit `size` on the column def.
   - [x] `stickyHeader` — pin the `<thead>` to the top of the scroll viewport
         in non-virtualized mode. Body wraps in a `maxBodyHeight` container so
         sticky has a real scroll context. Virtualized mode already does this.
   - [x] `enableGrouping` — group by one or more columns with built-in
         sum/mean/count aggregations via `aggregationFn` +
         `aggregatedCell`. Toolbar `Group by` menu lists every
         groupable column. Hard-gated against `enableVirtualization`
         (would mis-display aggregates as scalars) — emits a dev-mode
         `console.error` when both are configured.
   - [x] `renderSubRow` — caller-rendered detail panel beneath each
         expanded row with a chevron toggle column. Hard-gated against
         `enableVirtualization` (variable sub-row height).
   - [x] **Per-column filters** — `enablePerColumnFilters` renders an
         Input row under each filterable header; composes with the
         global filter. Now wired in virtualized mode too.
   - [x] **Per-column filter operators** — `meta.filterVariant` picks
         text / number / numberRange / select / boolean inputs and
         auto-attaches the matching `filterFn`. Text/number variants
         expose contains/equals/starts/ends + ≥/≤/etc. operator menus.
   - [x] **Active filter chips + clear-all** — auto-shown above the
         table when any filter is set; one chip per active filter with
         ✕, plus a Clear-all button.
   - [x] **Multi-sort** — `enableMultiSort` prop; Shift-click adds a
         secondary sort. Header shows a small priority badge.
   - [x] **CSV / JSON export** — `enableExport` adds a toolbar menu;
         exports the filtered set (or `exportOnlySelected` for the
         checked rows). Utility columns (`__select`, `__drag`) excluded.
   - [x] **Inline cell editing** — `meta.editable` on a column +
         `onCellEdit` on the table. Double-click (or Enter when focused)
         swaps the cell for the matching input (text / number / select).
         Enter + blur commit, Esc cancels.
   - [x] **Bulk-action bar** — `renderBulkActions` shows a contextual
         toolbar when ≥ 1 row is selected, with built-in selected count,
         dismiss ✕, and a "Select all N matching" affordance when the
         filter has more matches than the current page.
   - [x] **rowClassName hook** — per-row styling callback merged after
         hover / selected classes. Status-based row tinting.
   - [x] **getRowId** — exposed for stable row identity across re-renders
         (row selection / reorder / inline edit all key by row.id).
   - [x] **manualSorting / manualFiltering** — server-driven escape
         hatches matching the existing `manualPagination`. All three
         compose for a fully server-driven table.
   - [x] **persistKey** — localStorage snapshot of column order /
         sizing / visibility / pinning, versioned for shape-change
         safety.
   - [x] **a11y polish** — aria-sort on headers, aria-colcount on virt,
         aria-busy on body during loading, aria-labelledby for "Rows
         per page", aria-live count in the bulk-action bar.
   - [ ] **Excel / PDF export** — would pull in `xlsx` / `jspdf` deps; (2026-11-05: partly — server-side via onExport only; no client writer, by decision.)
         CSV + JSON cover most needs today.
   - [ ] **Tests** — none of the DataTable behaviors are unit-covered. (2026-11-05: partly — pure-logic checks exist; no behaviour tests.)

2. [x] **Lazy-loaded options for Select + DropdownMenu** —
       `<VirtualizedItems>` helper shipped under
       `src/components/listbox/`. Used by `DataTable` virtualization,
       `Lazy options` demo, and a Combobox-with-VirtualizedItems pattern.
       - Gotcha documented: Radix `<SelectValue>` reads its label from
         the mounted `<SelectItem>`. With a virtualized list the selected
         row may be unmounted, so the demo renders the label manually
         via a value→label `Map`. Consider providing a helper
         `<VirtualizedSelectValue>` that closes over the same map.
3. [x] **`<Combobox>` primitive** — cmdk-backed, single component with
       both sync (`options`) and async (`onSearch`) modes. Debounce
       (configurable), AbortController + monotonic-seq to cancel stale
       requests, loading / empty states baked in. The async mode
       supersedes the previously-planned `<AsyncSelect>` — same API.
4. [x] **`<AsyncSelect>`** — merged into Combobox's async mode
       (`onSearch` prop). No separate component needed.

### Performance — other

- [ ] **Avatar** lazy `<img>` decoding via `loading="lazy"` (Safari
      already supports this; just add the attr).
- [ ] **Skeleton** suspense-aware variant that auto-hides when its
      boundary settles.

### Async / data integration

- [ ] **Suspense / loading boundaries** at each async component. Avoid
      ad-hoc spinners; use `<Skeleton>` consistently.

### Forms

- [x] **Form primitives** — Form, FormField, FormItem, FormLabel,
      FormControl, FormDescription, FormMessage with the shadcn
      pattern on react-hook-form. Resolver-agnostic; Zod wired into
      the demo at /form-new.
- [ ] **Async / server-validated fields** — submit-handler integration
      for slow remote validations (debounced + cancelable; useTransition).

### A11y polish

- [x] **`prefers-reduced-motion`** — done, and better than this item asked for.
      Rather than gating each animation, `tokens.css:409` rebinds `--zen-duration-*`
      to `0.01ms` under `@media (prefers-reduced-motion: reduce)` — one rule, covers
      every animation that uses the tokens, and stays inside the "only set `--zen-*`"
      CSS rule. Near-zero rather than `0` so `animationend` still fires and
      components waiting on it still unmount. Carousel and ObjectPage additionally
      check `matchMedia` in JS, all four bindings, for scroll behaviour CSS cannot
      reach. Verified 2026-07-20.
- [x] **RTL audit** — ~~verify Radix's logical-property defaults render
      correctly in `dir="rtl"`.~~ **Done 2026-07-20 — see the RTL audit entry in
      the Carbon-shaped section below**, which is where the findings and the three
      remediation items live. This entry had been duplicated there; resolved to
      one place.
      The answer to the question as phrased: **Radix's defaults never get the
      chance to apply.** No binding renders a `DirectionProvider`, so the
      primitives read `ltr` internally regardless of `document.dir`.
- [ ] **High-contrast / forced-colors** — make sure focus rings and
      borders remain visible under Windows High Contrast and macOS
      Increase Contrast.

### Tooling

- [ ] **Storybook (or Ladle)** alongside the demo app so each component
      has individual stories, controls, and a11y panel.
- [ ] **Visual regression** via Chromatic / Playwright snapshots, (2026-11-05: partly — accessibility-tree snapshots exist; no pixel diffs, no CI.)
      gated on PR.
- [ ] **Unit / interaction tests** with `vitest` +
      `@testing-library/react`. Cover keyboard nav and form submission
      paths.

### Theming

- [x] **Theme switcher dropdown** in the demo shell (header).
- [x] **Default theme** (current `--zen-*` palette / Algorisys brand).
- [x] **Zen theme** — full official color spec applied (Primary,
      Neutral, Success, Info, Warning, Destructive — 10-step shade
      scales each).
- [x] **Zen theme — remaining artifacts applied** (refinement pass):
      - shadows-blur → `--zen-shadow-xs/sm/md/lg/xl/2xl`
        tokens shipped in `tokens.css` per spec (Neutral/500 base colour
        + conventional alpha; xxlarge is pure black per spec). UnoCSS
        utilities `shadow-zen-*` exposed in `uno.config.ts`. `App.css`
        sticky-header shadow adopts `--zen-shadow-xs`.
      - spacing → `--zen-space-0…16` scale in `tokens.css`
        (4-px grid; derived from layout-grid + table + alert spec
        values).
      - table → `data-table/table.tsx` matches spec:
        header is XSmall Medium + Neutral/200; cell padding 12 / 8;
        row borders Neutral/50; selected-row gets primary-tinted drop
        shadow (`0 4px 12px var(--zen-color-primary-soft)`).
      - alert → `<Alert>` primitive shipped under
        `src/components/alert/alert.tsx` — compound API (Alert / Icon /
        Content / Title / Description / Actions / Close), `color`
        (neutral / primary / info / success / warning / destructive)
        × `variant` (soft / outline). Demo at `/alert`.
- [x] **Dark theme** — shipped for free since it falls out of the same
      `data-theme` mechanism.
- [x] **Demo chrome dark-mode contrast pass** — every hardcoded hex in
      `demo-helpers.css`, `Welcome.tsx`, and the `NewXxxDemo.tsx` files
      swept to `var(--zen-color-*)` references so cards / heads /
      previews re-tint in the dark theme.
- [ ] **High-contrast theme** for forced-colors environments.
- [ ] **Token sync with the rest of Algorisys products** — consider exposing
      the palette as a small JSON / TS file consumable by other apps.

### Distribution

- [ ] **shadcn-CLI compatibility** — publish a `components.json` and
      rename the design tokens to shadcn defaults
      (`--primary`, `--background`, `--ring`, …) so consumers can
      `npx shadcn add card` and have it slot in.
- [x] **Code-split the bundle** — current Vite build emits a ~1.7 MB ✓ 2026-11-05: same as Housekeeping: check:size.
      JS chunk. Tree-shake `svg_components.tsx` (42 KB of icons) and
      split per-component entries.
- [x] **Drop `onnxruntime-web`, `raygun4js`, `regenerator-runtime`** from ✓ 2026-11-05: none left in any package.json.
      `dependencies` (or move to `peerDependencies`); they don't belong
      in a UI library.

---

## Migration status (shadcn / Radix refactor)

Tracked separately in commit history on `ui-refactor`. See
[docs/rp-shadcn-radix-gap.md](docs/rp-shadcn-radix-gap.md) for the
rubric and component-by-component plan.

Current progress (auto-updated by reviewing the branch):

- [x] Foundation (cn, tokens, preflight, CVA, Slot, UnoCSS rem postprocess)
- [x] Button
- [x] Tooltip
- [x] DropdownMenu
- [x] Separator
- [x] Switch
- [x] Checkbox
- [x] RadioGroup
- [x] Progress
- [x] Avatar
- [x] Badge
- [x] Skeleton
- [x] Loading
- [x] Select
- [x] Slider
- [x] ScrollArea
- [x] Input / Textarea
- [x] NumberField
- [x] DatePicker (Popover + react-day-picker)
- [x] OTP (InputOTP via input-otp)
- [x] PhoneInput (Select + Input composition)
- [x] FAB (Button composition)
- [x] Popover (new primitive, used by DatePicker)

**Migration complete.** Every legacy component is preserved as `Legacy*`
for back-compat; demo routes pair `(legacy)` and `(new)` side by side.
Next priorities live in this file's Phase 2 sections.

---

## Roadmap — onboarding + data-collection journey apps

Components to add to make this library a strong primary toolkit for
customer onboarding flows, KYC journeys, surveys, and form-heavy
application apps. Prioritized by ROI based on modern form / onboarding
UX research (Baymard, Stripe Elements, NNG, *Form Design Patterns*).

### Tier 1 — high-impact essentials (build first)

- [x] **Stepper / Wizard** — compound API: `Stepper` / `StepperList` /
      `StepperPanel` / `StepperNavigation` + `useStepper()` hook.
      Horizontal + vertical orientation, linear (default) +
      non-linear modes, per-step status override (`pending` /
      `current` / `completed` / `error`), `onBeforeNext` gate so
      `form.trigger()` blocks forward navigation on validation
      failure. Demo at `/stepper` wires a 4-step onboarding with
      RHF + Zod.
- [x] **Tabs** — Radix-backed compound (Tabs / TabsList / TabsTrigger /
      TabsContent). `underline` (default) + `pills` variants, both
      with horizontal + vertical orientation. Disabled triggers,
      controlled + uncontrolled. Demo at `/tabs`.
- [x] **Accordion / Collapsible** — Radix-backed (Accordion /
      AccordionItem / AccordionTrigger / AccordionContent). `single`
      + `multiple` expand modes; `single collapsible` for closeable
      one-at-a-time. Animated height transition via Radix's
      `--radix-accordion-content-height` + keyframes in tokens.css.
      Demo at `/accordion`.
- [x] **Card** — generic surface (Card / CardHeader / CardTitle /
      CardDescription / CardContent / CardFooter) with `elevated` /
      `outlined` (default) / `ghost` variants. Plus **SelectableCard**
      + **SelectableCardGroup** on top of Radix RadioGroup for the
      onboarding "pick one" pattern (goal picker, plan picker) with
      icon / title / description / badge slots and a check indicator
      when selected. Demo at `/card`.
- [x] **Drawer / Sheet** — Radix Dialog with slide-from-edge animation.
      `side` prop: right (default) / left / top / bottom. Compound API
      (Sheet / SheetTrigger / SheetContent / SheetHeader / SheetTitle
      / SheetDescription / SheetFooter / SheetClose). Built-in ✕
      (toggleable via `showCloseButton={false}`). Demo at `/sheet`.
- [x] **Empty State** — compound API (Icon / Title / Description /
      Actions). `size` sm/md/lg, optional `bordered` dashed-frame for
      drop-zones / placeholder regions. Demo at `/empty-state`.
- [x] **Banner** — compound API mirroring Alert (Icon / Content / Title
      / Description / Actions / Close); spans container width, optional
      `sticky` pin to viewport top. 6 color tokens. Demo at `/banner`.
- [ ] **Stepper-progress visualization** — numbered-dot horizontal bar
      separate from the wizard itself + "Step 2 of 5" label. Distinct
      from `<Progress>` which is a `<progress>`-style bar.

### Tier 2 — journey-specific (KYC, surveys, signups)

- [ ] **Signature pad** — canvas-based drawing → SVG / data URL. Loan
      disclosure, T&Cs, healthcare consent.
- [x] **Camera capture / Selfie** — `getUserMedia` wrapper with ✓ 2026-11-05: Camera in all four.
      front/rear toggle, capture, retake. KYC liveness + profile photo.
- [ ] **ID document upload** — specialized FileUpload variant with
      front + back slots, edge detection / glare warnings, crop,
      file-type lock.
- [ ] **Image cropper** — after upload or capture. Circle / rect modes,
      zoom, rotate. Pairs with Camera capture + Avatar uploader.
- [ ] **Address autocomplete** — Combobox + provider adapter
      (Google Places / Mapbox / OS). Single biggest checkout-time
      reducer (~30 % per Baymard).
- [x] **Rating** (5-star) — `<Rating>` with hover preview, arrow-key
      nav (radiogroup semantics), 3 sizes, customizable `max`,
      `allowClear` toggle on the active star, read-only display mode,
      optional hidden input for native form submission. Demo at
      `/rating`.
- [x] **NPS** — `<NPS>` 0–10 strip with standard detractor (0–6) /
      passive (7–8) / promoter (9–10) buckets color-coded via existing
      error/warning/success tokens. Selected score gets the saturated
      bucket fill. Anchor labels customizable, optional bucket caption
      below ("8 · Promoter"). Demo at `/nps`.
- [x] **Likert scale** — `<Likert>` n-point attitudinal scale.
      Default 5-point Strongly disagree → Strongly agree; pass
      `options` for any attitudinal scale (agreement / frequency /
      importance / ease / satisfaction). Two layouts: `segmented`
      (default — compact pill strip) and `stacked` (vertical radio
      list, more readable). Demo at `/likert`.
- [x] **Range slider** (two-handle) — already shipped. The existing
      `<Slider>` auto-renders one Radix Thumb per value in the array
      (`defaultValue={[20, 80]}`), so range is just an array-shaped
      value. Demo at `/slider-new` section 3.
- [x] **Date-range picker** — `<DateRangePicker>` built on
      react-day-picker's `mode="range"` inside a Popover. Returns the
      DateRange shape `{from?, to?}`. Default `numberOfMonths={2}` for
      the Airbnb / Booking side-by-side layout; drop to 1 for narrow
      popovers. Re-uses the existing Calendar component. Demo at
      `/date-range-picker`.
- [x] **Tag / chip input** — `<TagInput>` with type+Enter commit,
      Backspace-on-empty remove, paste-splits-on-delimiters, optional
      per-tag `validate`, `max` cap, `unique` dedupe. Chips render as
      removable pills (or via a `renderTag` override). Demo at
      `/tag-input`.
- [x] **Multi-select Combobox** — `<MultiCombobox>` sibling of
      Combobox with `value: string[]` semantics. Selected items render
      as removable chips inside the trigger with `maxDisplayed`
      collapse into "+N more". Same sync / async option-loading story
      as Combobox (debounce + AbortController + monotonic seq). Label
      cache keeps chip labels human even when the async result page
      rotates. Built-in Clear-all footer affordance. Demo at
      `/multi-combobox`.

### Tier 3 — friction reducers (move the needle on completion)

- [ ] **Inline help / hint icon** — small `?` next to a field label;
      tooltip on hover, popover on tap. Reduces support tickets.
- [ ] **AutoSaveIndicator** — "Saved 2 s ago" / "Saving…" badge.
      Auto-save is table-stakes for any form ≥ 2 minutes long.
- [ ] **RestoreDraftPrompt** — "We found unsaved work from yesterday.
      Restore?". Pairs with `useAutoSave` hook below.
- [ ] **Onboarding tour / coachmarks** — spotlight + tooltip sequence
      (Shepherd / Driver.js patterns) for post-signup product tours.
- [ ] **Confirmation-with-typing AlertDialog** — "Type DELETE to
      confirm". Variant of existing AlertDialog.
- [ ] **Field error / success border state** — auto red/green ring (2026-11-05: partly — error border via aria-invalid; no success state.)
      after blur tied to RHF state. Visual sibling of FormMessage.

### Tier 4 — specialized but high-leverage in the right vertical

- [x] **Currency input** — NumberField + locale-aware formatting + ✓ 2026-11-05: AmountField in all four.
      symbol prefix + thousand separators (₹1,00,000 vs $100,000).
- [x] **Time picker** + **DateTime picker** — scheduling /
      appointments. _Shipped: segmented HH:MM(:SS) input, 12h / 24h,
      AM/PM, auto-advance + arrow stepping; DateTimePicker composes
      Calendar + TimePicker in one Popover._
- [ ] **Country picker** — specialized Combobox with flag + ISO + dial
      code. Often paired with PhoneInput.
- [x] **QR scanner** — `getUserMedia` + jsQR. Payments, doc handoff,
      device pairing. _Shipped: native `BarcodeDetector` (Chromium /
      Safari 17+) with `decode` escape hatch for browsers without it
      so the library doesn't bundle a heavy polyfill._
- [ ] **Command palette** — `cmdk` already a dep via Combobox; surface (2026-11-05: partly — Command in React and Solid only.)
      as `<CommandPalette open shortcut="cmd+k">` for power-user apps.
- [ ] **Map / geolocation picker** — pluggable Leaflet / Mapbox; (2026-11-05: partly — Map with markers; no picking or near-me.)
      pick-a-pin or "near me" for service apps.

### Cross-cutting (patterns / hooks, not components)

- [ ] **Conditional fields** as a Form-builder pattern
      (`<BoundField visibleWhen={…}>`). Critical in journey apps where
      Q3 only appears if Q2 = X.
- [ ] **`useAutoSave(form, fn)`** — debounced save with a small state
      machine (idle / saving / saved / error). Powers
      AutoSaveIndicator + RestoreDraftPrompt.
- [ ] **`useFormFlow` / step-graph** — non-linear stepper navigation
      where the next step depends on previous answers.
- [x] **RTL + locale audit** — token system already covers the visual ✓ 2026-11-05: DirectionProvider; RTL audit ticked below.
      half; verify `dir="rtl"` works through every primitive (Radix
      handles most, but DataTable / DropdownMenu position calcs may
      need a pass).

### Recommended initial cut

If we're optimizing for "we can build a real onboarding flow tomorrow",
the smallest shipable set is:

1. Stepper / Wizard
2. Card (selection variant)
3. Drawer / Sheet
4. Address autocomplete (with a swappable provider adapter)
5. Signature pad

---

## Roadmap — CRM & ERP-class applications

The onboarding roadmap above optimises for forms-heavy linear journeys.
Building **CRM (with kanban)** and **ERP (with master + transaction
nested forms)** apps surfaces a new class of needs: long-lived record
views, drag-and-drop pipelines, line-item grids, hierarchy navigation,
and dense desktop layouts. This section captures the gap; group by
component class (primitive / compound / layout / hook) so authors can
slot work into the right tier of the library.

### Layout primitives (cross-cutting; both CRM and ERP need them)

- [x] **ResizablePanes / Splitter** — horizontal + vertical split with a ✓ 2026-11-05: Splitter in all four.
      draggable gutter; persists ratio in localStorage. Master-detail
      and side-by-side panels rely on this.
- [ ] **MasterDetailLayout** — opinionated two-pane wrapper on top of (2026-11-05: partly — FlexibleColumnLayout covers it; no MasterDetailLayout.)
      ResizablePanes (list left, detail right, mobile = stacked).
- [x] **PageHeader** — title + subtitle + breadcrumb + actions slot. ✓ 2026-11-05: PageHeader in all four.
      Every CRUD page rolls its own today; standardise.
- [x] **Toolbar** — action-bar primitive with overflow `…` menu when ✓ 2026-11-05: Toolbar in all four.
      space is tight. Useful in card-detail, line-item rows, kanban
      column headers.

### Display compound components

- [ ] **KanbanBoard** — multi-column draggable cards (@dnd-kit, already
      a dep). Drag between columns, optional WIP limits, swim lanes,
      virtualised column body for long lists. CRM-anchor component.
- [x] **Timeline / ActivityFeed** — chronological list of events with ✓ 2026-11-05: Timeline in all four.
      icon prefix + day-grouping + "load more". Deal history, customer
      interactions, audit log.
- [ ] **TreeView** — hierarchical list with expand/collapse, drag-to- (2026-11-05: partly — Tree in all four; no lazy load or drag-to-reparent.)
      reparent, lazy-load children. Chart of accounts, BOM, org tree,
      folder structures.
- [ ] **PipelineStages** — read-only horizontal stage indicator (Lead
      → Qualified → Proposal → Won). Cousin of Stepper but for display
      rather than navigation.
- [ ] **ApprovalChain** — multi-stage approval indicator with avatars +
      status per stage. ERP / workflow staple.
- [ ] **AuditTrail** — who-changed-what diff list. Shaped like Timeline (2026-11-05: partly — DiffView in Timeline; no AuditTrail component.)
      but rows are `{ field, oldValue, newValue, by, at }`.
- [x] **NotificationsInbox** — bell + dropdown panel with read/unread,
      grouping by day, action buttons inline. _Shipped: Popover-backed
      panel, auto unread-count badge with `99+` cap and override,
      day-grouped sections (Today / Yesterday / weekday / date),
      per-row actions slot, controlled open, `onItemSelect` +
      `onMarkAllRead` + optional `onViewAll` footer link._
- [ ] **UserMenu / WorkspaceSwitcher** — top-right account chip + org (2026-11-05: partly — ShellBar profile menu; no workspace switcher.)
      switcher. Universal across CRM/ERP/SaaS.

### Form / input primitives (record-detail editors)

- [ ] **InlineEdit** — standalone click-to-edit text/select/date field
      for record-detail pages. DataTable already has cell-level edit;
      this is the surface for single-record screens.
- [ ] **LookupField** — code+description autocomplete with "create (2026-11-05: partly — LookupField in all four; no create-new.)
      new on the fly" (vendor / customer / item picker). Scan-by-code
      semantics are different from MultiCombobox's filter-by-substring.
- [ ] **AddressBlock** — composite (line1 / line2 / city / state / zip
      / country) with country-aware label swaps + per-country
      validation hooks. Pairs with the Tier-4 address autocomplete.
- [ ] **TagPicker** — multi-tag with creatable + per-tag color
      management. TagInput is the input layer; this adds the color
      registry.
- [ ] **MentionsInput** — `@username` autocomplete on a Textarea.
      Cmdk-powered, similar in shape to MultiCombobox.
- [x] **ContextMenu** — right-click menu. Radix `ContextMenu` exists ✓ 2026-11-05: ContextMenu in all four.
      and is unwrapped; ~30-min wrap to land it.

### Form composition compounds (ERP master + transaction shape)

- [ ] **LineItems / RepeatingFields** — header + row pattern (invoice
      header + N line items) with add / duplicate / delete / reorder,
      RHF `useFieldArray` integration. Drives ~80 % of ERP UIs.
- [ ] **EditableGrid** — spreadsheet-feel data entry: Tab moves (2026-11-05: partly — SpreadsheetGrid + cell navigation; no copy-down.)
      cell→cell, paste-from-Excel, copy-down (Ctrl+D), formula cells.
      Distinct from DataTable's one-cell inline edit; this is the
      data-entry version. ERP-anchor component.
- [ ] **FormSection** — Accordion-shaped but form-aware: validates
      collapsed sections, shows an error-count badge on the section
      header, scrolls into view on first invalid submit.
- [ ] **CommentThread** — threaded comments with author + timestamp +
      reply layout + edit / delete + soft-deleted markers. Anchor for
      collaboration features.

### Hooks / patterns (no JSX surface)

- [ ] **useCalculatedField** — derived RHF field that recomputes from
      sibling values (line total, GST, grand total). Thin RHF helper.
- [ ] **useConditionalField** — show / hide / require based on another
      field's value. Pairs with the onboarding-roadmap entry but
      formalises it as a hook with a TypeScript-friendly predicate.

### Anchor components — build these first

Just like Stepper + Sheet anchored the onboarding tier, two components
unlock the bulk of CRM/ERP use cases:

1. **KanbanBoard** — unlocks CRM-class apps.
2. **LineItems + EditableGrid** (paired) — unlocks ERP-class apps.

The rest in this section is half-day or less per item; these two are
the 1–2-day builds where the depth investment shows up.

---

## Zen-shaped work — queued (2026-07-15, reconciled 2026-07-20)

Tracked against `docs/fiori-gap-analysis.md`. Tier numbering is that doc's.
Carbon work is tracked in its own section below — it had no home here until
2026-07-20, which is why three of its foundation items sat unnoticed for five
releases.

**Reconciled 2026-07-20 against 8.0.0**, checked against all four `index.ts`
files. Six rows were reporting open for work that had shipped. **The cost basis
also changed and nothing here was re-priced for it:** vanilla (7.0.0) and
web-components (7.2.0) mean a component family now costs three real
implementations rather than two, while `packages/core` work still costs one.

**Done, both bindings**: icon set (48), Object atoms, Button family, Tree,
Toolbar (overflow), Page, Bar, ShellBar, FlexibleColumnLayout, DynamicPage,
ObjectPageLayout, SelectDialog, ValueHelp, Sidebar sub-items + collapsed flyout.

**Tier 1 is closed** (2026-07-15). Tier 2 is roughly half and was previously
untracked here. Tier 3 is 2 of 4 dialogs. Status below is checked against
`index.ts` exports in both bindings, not against memory of what a session said it
built — Tier 1 spent a day marked done while a row was missing.

- [x] **`Page` and `Bar` demo — closed 2026-07-20, and the claim was
      over-broad.** ~~Shipped in 9aab1eb as exports only, so they violate the
      "add it to nav.ts, add its Route" rule and are invisible in both demos.~~
      Measured before fixing: **vanilla and web-components already had a full
      demo, nav entry AND route** (`components/PageDemo.ts`, `/page`). The gap
      was React and Solid only. Both now have `NewPageDemo`, and all four share
      the label "Page + Bar" and one description, so the demos match.
      Three sections: only-the-content-scrolls (with the `h-full` vs
      `min-h-full` reasoning that a real bug in this repo's own shell earned),
      Bar's three slots and why the middle does not drift, and `flush`.
      The lesson is the one this session kept re-learning: a tracked claim about
      what is missing is worth re-measuring before acting on it.
- [x] **Preview image per component in the demo catalogue — done 2026-07-20,
      React and Solid.** `bun run gen:previews` boots each demo's DEV server
      (not a build — that would need build → generate → build, since the images
      land in `public/` and are copied at build time), screenshots the first
      `.example-preview` on every catalogue route, and writes a card-sized JPEG.
      `deploy.sh` regenerates before building, so the published site always has
      them.

      **Generated, gitignored, and survivable when absent.** ~850 kB per binding
      that would be rewritten wholesale on every regeneration is not worth
      committing; the card's `<img>` removes itself on error, so a fresh clone
      shows exactly the cards it used to until someone runs the script.

      Three attempts, because the first two looked plausible and were not:
      1. shoot the full 1100px preview and let the card scale it down — a Button
         became an illegible speck at 3.5x reduction;
      2. shrink the capture VIEWPORT to card width instead — the demo shell went
         to its mobile layout and the shot was of the nav drawer, not the
         component;
      3. keep the desktop viewport and clip a card-sized window at the preview's
         top-left, so the component is captured at 1:1 and shown at 1:1 —
         cropped rather than shrunk, which is legible. That is what shipped.

  - [x] **vanilla and web-components now have the same catalogue — done
        2026-07-20.** ~~Their Welcome pages are prose with two sections~~ Both
        now render the component grid from `nav.ts` under their existing prose,
        via a shared `catalogue()` in each binding's `demo-helpers`. All four
        demos are verified to render it with loaded thumbnails (83/83/81/81
        cards). `deploy.sh` generates previews for all four.


- [x] **SKILLS.md (or similar) so coding agents can drive this library.** ✓ 2026-11-05: AGENTS.md + skills/zen-ui, generated.
      Requested 2026-07-15. Claude / Cursor / Antigravity currently have to
      infer the API from source. Wants: the `zen-` prefix rule and why variants
      sit outside it, the compound-component patterns, the parity rule (a
      component added to one binding must be added to the other), the token /
      theming surface, and per-family usage snippets. `nav.ts` + the demos are
      the obvious generation source — they already enumerate every component
      with a description. Decide: one root SKILLS.md, or a real Agent Skill
      (SKILL.md + frontmatter) that tools can auto-load.

- [ ] **Global search across the demo** (requested) — a Cmd/Ctrl-K command (2026-11-05: partly — sidebar filter only, no Cmd-K.)
      palette over every route. Natural fit: `Command` now exists in both
      bindings, and `src/nav.ts` is already the single source of truth for the
      sidebar AND the landing catalogue, so the palette can render from it with
      no third list to drift. Must land in React AND Solid per the parity rule.
- [x] **Tier 1 — app frame. Closed 2026-07-15, all 9 of the gap doc's rows.**
      Had been marked done earlier that day, but that entry scoped "app frame"
      to the four components that session happened to build while the tier's
      table has nine rows. Re-opened after checking exports, then closed
      properly: SideNavigation's real gaps (sub-items + flyout) shipped, and
      NavigationLayout deliberately not built. Two of the nine rows were
      already-shipped components the earlier entry simply had not counted.
  - [x] **SideNavigation behaviours** — done 2026-07-15, both bindings, as an
        extension of `Sidebar` rather than a second nav shell (decided with the
        gap doc's recommendation in view; two collapsible sidebars would drift).
        **The gap doc is wrong about the premise**: it says `Sidebar` has "no
        collapse-to-icons + popup-menu behavior", but collapse-to-icons was
        already there. The actual gaps were sub-items and the popup, both now
        shipped as `SidebarMenuSub` / `SidebarMenuSubItem` /
        `SidebarMenuSubButton`. The tier's `(+ Group, Item, SubItem)` maps to
        `SidebarGroup` / `SidebarMenuItem` / `SidebarMenuSubItem`.
        `SidebarMenuSub` owns the trigger, the open state and the list, so the
        same children render inline when expanded and inside a flyout Popover
        when collapsed. Diverges from shadcn, where `SidebarMenuSub` is only the
        `<ul>` — noted in the component docstring. 13 behaviours driven per
        binding (`subnav-verify.tmp.mjs`).
  - [x] **`NavigationLayout` will not be built** (decided 2026-07-15). The gap
        doc's row is "NavigationLayout + SideNavigation" and only the
        SideNavigation half exists, but the row's own note scopes the gap to
        "collapse-to-icons + popup-menu behavior", which is closed. The wrapper
        is `<ShellBar/>` above a flex row of `<Sidebar/>` and `<Page/>`: a
        component that owns no state and no behaviour, only a div. Everything
        exported is a promise, and this one would buy nothing a caller cannot
        write in four lines. Revisit only if a real layout concern shows up
        (persisted rail width, responsive collapse breakpoints).
  - [x] _Pre-existing demo cosmetic, both bindings_: `<strong>Acme</strong>` in ✓ 2026-11-05: [&>strong]:zen-sr-only in all bindings.
        the Sidebar demo's header does not hide when the rail collapses, so it
        spills over the page content. The demo's brand is caller-land, but
        `Sidebar` also has no `overflow-hidden` to contain it. Visible in
        section 1 since before this work. Left alone — changing the aside's
        overflow is a behaviour change for consumers.
  - [x] Page, Bar, Toolbar (overflow), Tree — earlier commits. Page and Bar
        still have no demo or nav entry (see the item above).
  - [x] ShellBar, FlexibleColumnLayout, DynamicPage (snapping header),
        ObjectPageLayout (scroll-spy anchors) — done 2026-07-15.
        Both bindings: component + demo + nav entry + route. Two bugs found by
        driving the demo rather than by tsc, lint or the build — all three were
        green throughout:
        - `ObjectStatus` renders its `stateAnnouncement` in an `sr-only` span,
          which is `position: absolute` with no positioned ancestor. Inside
          ObjectPageLayout's scroller it escaped to the initial containing block,
          grew the document to 3343px and let the whole app shell scroll away —
          a clipped sidebar over white space. Fixed with `zen-relative` on the
          wrapper, in both bindings.
        - React's `FlexibleColumnLayout` memoised `present` on the column
          *nodes*. Inline JSX (`startColumn={<OrderList />}`) is a new identity
          every render, so `present`/`columns`/`detail` all churned, firing the
          `[detail]` effect → `onLayoutChange` → caller setState → render. 99.6%
          idle CPU, and it starved React's queue so route changes updated the URL
          without ever committing the new page. Keyed on booleans now. Solid was
          unaffected (fine-grained reactivity).
- [ ] **Tier 2 — enterprise semantics. Roughly half.** Untracked here until (2026-11-05: partly — see its children.)
      2026-07-15: this section used to jump Tier 1 → Tier 3, so a whole tier of
      "high value, tractable to build" work was invisible. Small components that
      carry disproportionate weight in enterprise UIs — and unlike Tier 4, none
      of them assume an SAP backend, which makes this the tier most likely to
      earn its keep.
  - [x] Object atoms (ObjectStatus, ObjectNumber, ObjectIdentifier,
        ObjectMarker), Button family (SegmentedButton, SplitButton,
        ToggleButton), icon set (48).
  - [x] _Already covered by existing components_: MessageStrip → `Alert` /
        `Banner`; StepInput → `NumberField`; BusyIndicator / BusyDialog →
        `Loading`.
  - [x] **MessagePopover — built 2026-07-20, all four bindings.** Aggregated form
        validation grouped by severity, click-to-navigate-to-field. The last
        unbuilt item on the Fiori recommendation shortlist.
        Severity reuses `ObjectState` minus "none" rather than inventing a fifth
        scale, so a message reads the same as it does in Alert and ObjectStatus.
        The trigger reports the WORST severity present, not just a total, and the
        filter row appears only when more than one kind is present.
        **The navigation needed a different mechanism per binding**, which is the
        kind of thing the port-one-at-a-time rule exists to surface: React and
        Solid restore focus to the trigger on close, so the field has to be
        focused in `onCloseAutoFocus` with `preventDefault()` — a
        `requestAnimationFrame` was measurably undone a tick later. Vanilla's
        Popover restores focus synchronously in `doClose()`, so navigating right
        after `close()` is enough. Verified in all three: clicking a message
        lands `document.activeElement` on the field.
  - [x] **DynamicDateRange** — semantic relative dates ("Today", "Last 7 Days",
        "This Quarter", "From…"). Shipped, all four bindings; 32 operators, engine
        in `core/date-range`, and the value stores the PERIOD rather than the two
        dates it resolves to, so a saved filter re-resolves. Verified 2026-07-20.
  - [ ] Typography layer — ~~Link~~ / Title / Label / Text / ExpandableText (2026-11-05: partly — Link and Label done; Title, Text, ExpandableText not.)
        (show-more/less). **`Link` shipped, all four bindings.** The other four are
        still absent (verified 2026-07-20 — `Label` exists only as `FormLabel`).
        The *token* half closed separately: 17 `--zen-font-*` + 9 `--zen-line-*`
        now ship, so this is no longer "no typography primitives at all".
  - [ ] ObjectAttribute, InfoLabel / GenericTag, QuickView / QuickViewCard.
  - [x] ColorPicker / ColorPalette, MaskInput, Carousel — all shipped, all four
        bindings. Verified 2026-07-20.
  - [ ] _Upgrades to something that already exists, not new builds_: MessageBox
        (semantic presets over `AlertDialog`), IllustratedMessage (`EmptyState`
        + an illustration set), Panel (`Accordion` is partial), MenuButton
        (`DropdownMenu` composes to it), Token / Tokenizer (`TagInput` is
        close), Wizard branching + validation gating (`Stepper` lacks it).

- [ ] **Tier 3 — table ecosystem. 2 of 4 dialogs.** Persistence question settled (2026-11-05: partly — dialogs and TreeTable done; 1214 and 1414 remain.)
      2026-07-15: **build the stateless dialogs first**, defer anything that
      needs a store.
      - [x] SelectDialog — searchable list picker, single + multi select.
            Done 2026-07-15, both bindings: component + demo + nav + route,
            15 behaviours driven per binding (`sd-verify.tmp.mjs`). Single
            commits on click; multi drafts until OK and Cancel restores the
            open-time selection. `onConfirm` reports ids in **list order**, not
            tick order, matching UI5's `selectedContexts` — ids the current
            `items` no longer holds (rotated `onSearch` page) keep their draft
            order on the end rather than being dropped.
            Three bugs, none of which tsc / lint / the build could see:
            - **Kobalte clobbers its own `Dialog.Content`.** `dialog` and
              `alert-dialog` both do `Object.assign(DialogRoot, …)` on the SAME
              root function, so importing both leaves `Dialog === AlertDialog`
              and the last module evaluated owns `.Content`. Every plain Dialog
              **and Sheet** in the Solid binding was announcing
              `role="alertdialog"` to screen readers. Fixed by importing the
              per-module `Root`/`Content` named exports instead of reaching
              through the mutated namespace object. Kobalte 0.13.11 — upstream,
              so re-check on upgrade; `role-verify.tmp.mjs` guards all three
              roles.
            - **`CodeExample` mounted every demo child twice.** `props.children`
              is a getter, and it was read once to test presence and again to
              render, so each read rebuilt the caller's JSX. Invisible for a
              plain Button (the spare is never inserted) but a child that
              portals mounts anyway — /select-dialog opened two stacked dialogs
              per click. Fixed with Solid's `children()` helper. Worth a sweep:
              any Solid demo child that portals had the same duplicate.
            - Multi-select committed in tick order (see above).
      - [x] ValueHelp — the F4 field picker. Done 2026-07-15, both bindings:
            component + demo + nav + route, 15 behaviours driven per binding
            (`vh-verify.tmp.mjs`). Two tabs — **Select** (the shared list) and
            **Conditions** (include/exclude, 9 operators, `BT` revealing a second
            bound). Both halves commit together from `onConfirm`, because a real
            filter is "these three, plus anything starting with X".
            Unlike SelectDialog, a row click never commits: the Conditions tab
            needs an OK too, so OK is the only way out. Rules with no value are
            dropped on commit (and a `BT` missing either bound is not a range) —
            committing them would be a silent no-op.
            The list is shared via `select-list`, extracted in 8e7a744 rather
            than duplicated; a Dialog cannot nest inside another Dialog's tab.
            Surfaced two Solid a11y bugs, both wider than ValueHelp — see
            Known-latent below.
      - [x] ViewSettingsDialog — sort / group / filter settings. Shipped, all four
            bindings. Verified 2026-07-20.
      - [x] FilterBar — filter fields + Go / Adapt Filters, variant slot. Shipped,
            all four bindings. Verified 2026-07-20. **Tier 3's dialogs are closed.**
      - [ ] _Deferred until saved views have a home_: VariantManagement, p13n (2026-11-05: partly — ViewManager is the saved-views home; no p13n dialog.)
            dialog. Both are storage questions wearing a component costume.
      - [x] **TreeTable — DONE** (2026-07-21, all four bindings). The
            prop-vs-family question resolved to **family**, on the interaction
            the entry told us to check first: hierarchy and grouping claim the
            same three slots in a TanStack table (`subRows`, the `expanded`
            state, the chevron column), so DataTable cannot carry both, and
            adding `getSubRows` there would have needed a fifth mutual-exclusion
            gate to describe a combination nobody can use. The chevron lives
            inside the first column rather than in a gutter, which is the part
            that makes the hierarchy readable.
            Everything deferred from v1 has since landed, all four bindings:
            virtualization (spacer rows, real <table> markup kept so the
            treegrid roles survive), lazy children (`hasChildren` +
            `loadChildren`, cached on row id), and pagination — which pages the
            ROOTS via TanStack's `paginateExpandedRows: false`, so a page
            carries each root's whole subtree and `pageSize` counts top-level
            rows. Paging the flattened list was the version that orphans a
            subtree, and is the one thing here deliberately not built.
            One divergence worth knowing: the selection count keeps an ancestor
            in the set after a descendant is unticked and renders it
            indeterminate. That is TanStack's behaviour, so React is the
            reference and the other three match it — but it means a parent can
            be "selected" while not all of its subtree is.
      - [x] **Fiori Tier 4 — triaged 2026-07-21**, no longer one undecidable
            item. Smart controls, Launchpad tiles, SemanticPage, Analytical Card,
            T-Account and Calculation Builder are DROPPED on substance: they are
            metadata-driven against OData V2 annotations, and without the
            annotations a SmartTable is just DataTable. Accepted for build, in
            order: micro charts (sparklines) → Timeline → UploadCollection →
            PlanningCalendar (a release of its own). Full reasoning and the
            narrower drops are in docs/fiori-gap-analysis.md.
            - [x] **Micro charts — DONE** (2026-07-21, all four bindings). Line,
                  bar, bullet, delta, radial. Two things worth not re-deriving:
                  `zen-fill-*` / `zen-stroke-*` DO NOT GENERATE under this preset
                  (the bullet track computed black, the radial ring `none` —
                  invisible, and green on every static check), so tracks use
                  `var(--zen-color-*)` directly; and delta DERIVES its colour
                  from direction rather than taking it, because a caller
                  painting a fall green would defeat the component.
            - [x] **Timeline — DONE** (2026-07-21, all four bindings). An
                  ordered list of events. Four decisions are load-bearing rather
                  than stylistic: it is an `<ol>` because sequence is the whole
                  subject; the group heading is NOT an `<li>`, so it cannot
                  inflate the count a screen reader announces; the rail is
                  hidden on the LAST item, because a line past the final event
                  reads as "more below"; and markers are `aria-hidden`, since
                  they only repeat the title. Grouping is a `group` STRING on
                  the item, not a `groupBy` function — deriving it would mean
                  guessing at the caller's timezone and their idea of "today".
                  `density="compact"` DROPS the description rather than
                  shrinking type. Vanilla deviates in one way, deliberately: the
                  factory returns a wrapper `<div>`, because `el` is handed out
                  once and swapping the root between an `<ol>` and the empty
                  `<p>` on update() would leave the caller holding a detached
                  node.
            - [x] **UploadCollection — DONE** (2026-07-21, all four bindings).
                  The list of uploaded files, paired with FileUpload rather than
                  folded into it: the drop zone is a control the user operates,
                  the list is state the transport writes. It does NOT own the
                  upload — no `url`, no `method`, no retry policy; it takes
                  `status` and `progress` per item, and `onRetry` hands the item
                  back. Actions are presence-gated (no `onRemove`, no delete
                  button; in web-components, no `zen-remove` LISTENER). It is a
                  `<ul>`, unlike Timeline: attachments have no meaningful
                  sequence.
                  Two things worth not re-deriving. Closing the rename editor
                  removes a FOCUSED input, so the browser fires BLUR and
                  re-enters the handler mid-call: cancelling SAVED the text it
                  was discarding, and Enter committed TWICE (in vanilla it also
                  threw NotFoundError from the second replaceWith). The guard
                  must be set BEFORE the DOM is touched — `input.isConnected`
                  reads TRUE at blur time, because the node is still a child,
                  and was measured doing exactly the wrong thing. And one API
                  divergence was reconciled AT the React port rather than after
                  it: Radix renders an indeterminate Progress as an EMPTY track
                  and Kobalte as a FULL one, so a bar is drawn only where there
                  is a real number and the no-number states say "Uploading…" /
                  "Queued" in words.
            - [ ] **Progress renders `indeterminate` inconsistently** (found
                  2026-07-21 building UploadCollection). Kobalte sets no
                  `--kb-progress-fill-width` in that state, so Solid's fill spans
                  100% and a queued item reads as FINISHED; React's Radix
                  version renders translateX(-100%), an EMPTY track. Neither is
                  an indeterminate animation, and the two disagree. The Solid doc
                  comment already says `data-progress="indeterminate"` is there
                  to be targeted; nothing targets it. Left alone deliberately —
                  it is a visual change to a shipped component, so a MAJOR bump
                  and a four-binding change of its own. UploadCollection avoids
                  it by drawing a bar only where there is a number.
            - [x] **PlanningCalendar — DONE** (2026-07-21, all four bindings,
                  released as 9.6.0). Rows are resources, columns are time,
                  appointments are blocks on one shared axis. Three decisions are
                  load-bearing: a month is ONE axis of 28-31 columns rather than
                  a 6x7 page (wrapping it into weeks gives each resource six rows
                  and destroys the cross-row comparison the component exists
                  for — a month page is `Calendar`); it is READ-ONLY, because
                  drag-to-move needs a conflict policy, an undo story and a
                  permission model that belong to the caller; and below ~3% width
                  a block drops its label, since a 90-minute meeting is 0.9% of a
                  week and a label there is an empty pill that reads as a failed
                  render, not a clipped one.
                  The maths lives in `packages/core/src/planning.ts` and is
                  pinned by `scripts/check-planning.ts` (60 assertions, wired
                  into `bun run check`) — four renderers must not re-derive where
                  09:30 is. The cases worth not re-deriving are all silent:
                  Sunday belongs to the week that just ended (`getDay()` is 0, so
                  `d - getDay() + 1` sends it FORWARD); 31 Jan + 1 month must
                  anchor on the 1st or Date overflows it to 2 March; ranges are
                  half-open at BOTH ends or a midnight-ending appointment draws a
                  sliver on the next day too; touching is not overlapping;
                  `nowPct` returns null outside the range rather than clamping.
                  One web-components-only hazard: JSON HAS NO DATE TYPE, so the
                  element revives ISO strings — without it every appointment is
                  `Invalid Date`, every placement is null, and the grid renders
                  an empty axis with no error anywhere.
            - [x] _Nothing left in the accepted Tier 4 list._ Micro charts, ✓ 2026-11-05: status line, true as written.
                  Timeline, UploadCollection and PlanningCalendar are all
                  shipped; the rest of the tier was dropped on substance in the
                  2026-07-21 triage.
- [x] **Gantt — web-components deferred, and Solid/vanilla now lag by two ✓ 2026-11-05: WC element and quarter/year views exist.
      views** (2026-07-31, `feat/gantt`).
      React, Solid and vanilla are shipped and driven in a browser; the
      web-components element is NOT built, so **`check:parity` is red on that
      branch by construction** — it reports `Gantt` and its ten types as
      React-only. That is the rule working, not a break: CLAUDE.md's "a commit
      landed in that window should say so" is what this entry is.
      **A second drift landed on top.** `quarter` and `year` views — and with
      them `GanttView`, `ganttRange`, `ganttColumns`, `ganttRangeLabel`,
      `shiftGanttAnchor` and `ganttColumnWidths` — are React-only. All the maths
      is in core, so the ports are mechanical, but do NOT shortcut them by
      re-exporting `GanttView` from the Solid or vanilla index just to quiet
      `check:parity`. Those components still call `planningRange`, whose last
      branch returns a MONTH for any view it does not recognise, so `view="year"`
      would type-check and silently draw the wrong axis. The two FAIL lines
      naming `GanttView` are accurate: those bindings do not have the feature.
      **A third drift**: React's Gantt WINDOWS its rows and the other two do
      not, so they still put every row in the DOM. `ganttRowWindow` is in core
      and adds no export to any index, so `check:parity` cannot see this one at
      all — which is exactly why it is written down here. Porting it is a slice
      plus two spacer divs, but three things go with it or the port is worse
      than not doing it: the memoisation (without it, scrolling re-flattens
      every row and the window buys nothing), the `aria-rowcount` /
      `aria-rowindex` pair (a windowed grid otherwise tells a screen reader
      "row 3 of 26" in a 10,000-row plan), and the focus rescue (a focused bar
      that unmounts drops focus to `<body>` and strands the keyboard user).
      **A fourth drift, and the largest**: React's Gantt has a WORKING-TIME
      model — `GanttCalendar`, `ganttWorkingMs`, `ganttAddWorkingMs`,
      `ganttWorkingSegments`, `workingMinutes` on a task, calendar-driven column
      shading and split bars. All of it is in `packages/core/src/gantt.ts` and
      pinned by 375 assertions run under two timezones, so the ports are
      renderer work only: thread `calendar` and `hourStep` through, and draw
      `row.segments` as pieces INSIDE the existing bar button rather than as
      separate buttons — one job is one focus target however many stretches it
      is worked in. The trap that cost a fix here and will cost one again:
      piece positions are percentages of the VISIBLE, clipped bar, not of the
      whole span. Measuring against the span squashes and shifts every piece on
      any bar that starts before the range, and it is invisible until you look
      at one that does.
      **A fifth drift**: the `fit` view, the responsive frozen pane and APG
      keyboard navigation are React-only. Core carries `ganttFitRange`,
      `ganttFitUnit`, `ganttRangeColumns`, `ganttSpanLabel` and
      `ganttPaneColumns`, all pinned in check-gantt.ts, so the port is renderer
      work again. Three things go with it: **`GanttView` now includes `"fit"`
      but `GanttAnchoredView` does not** — that split is the whole reason a fit
      view cannot reach `ganttRange` and silently get a month, so port the two
      types together or not at all; the pane must shed columns only when
      shedding ACHIEVES a fit (the greedy version drops three columns and still
      scrolls, which costs the reader twice); and the keyboard's roving tabindex
      has to cooperate with windowing — moving focus to an unmounted row means
      scrolling it in, re-rendering, and focusing it on the next commit, or
      focus lands on `<body>`. Verified in a browser at 21/21 checks, LTR and
      RTL, including Ctrl+End across the window boundary.
      See [docs/production-scheduling-gap-analysis.md](docs/production-scheduling-gap-analysis.md)
      for the two decisions this sits under, **both settled 2026-07-31**:
      production scheduling becomes a SECOND component (`ProductionSchedule`)
      over one shared internal renderer, and the read-only stance is deferred
      until tier (b) exists rather than kept or dropped. The consequence for
      this entry is that the parity debt doubles once `ProductionSchedule`
      lands — six deferred entries instead of three — which is an argument for
      paying some of it down first, not for reversing the decision.
      **It has landed** (2026-07-31): `ProductionSchedule` plus
      `packages/core/src/production.ts`, React only. `check:parity`'s three
      FAIL lines now each name both components. A sixth drift for the ports,
      and the largest single one — but the maths is all in core and the
      renderer is shared with Gantt, so a binding that ports `ScheduleGrid`
      once gets most of the way to both.
      It is deferred at the user's request rather than on substance — the
      consuming app is React and wanted the import unblocked without waiting on
      a full four-binding release. Nothing is marked `divergent` in
      scripts/bindings.mjs, deliberately: check-parity.ts says that list is for
      convergence decisions and "do not use it to silence a component that is
      merely missing", which is exactly what this is.
      The remaining work is small and mechanical, because the maths is already
      in `packages/core/src/gantt.ts` and the vanilla factory it wraps is done:
      an `elements/gantt.ts` descriptor plus a demo. One hazard is already known
      from PlanningCalendar and is WORSE here — JSON HAS NO DATE TYPE, so the
      element must revive ISO strings RECURSIVELY through `children`, or a task
      three levels down is `Invalid Date`, and its bar, its parent's rollup and
      every dependency arrow touching it vanish with no error anywhere.
      - [ ] _Separate_: AnalyticalTable, spreadsheet export — extensions of (2026-11-05: partly — xlsx via onExport only; no AnalyticalTable.)
            DataTable, not dialogs around it.
- [ ] **Tier 4 — build the whole tier** (decided 2026-07-15, overriding the
      recommendation below): smart controls, micro charts, launchpad tiles,
      planning calendars, floorplans.

      The gap analysis recommends AGAINST this and that reasoning still stands
      — these encode SAP's backend, OData annotations and Launchpad rather than
      a design language, so they are the tier most likely to age badly or need
      a real SAP integration to be worth anything. Recorded here so the
      trade-off is visible rather than re-litigated: the call was made with the
      recommendation in view. Micro charts are the most defensible piece (small
      sparkline / bullet / radial charts are design-language); smart controls
      are the least (they assume annotations we do not have).

      **Re-confirm before starting (flagged 2026-07-20).** Nothing has been built
      against this decision in five releases, and it was taken when a component
      cost two implementations. At three, this tier is 40+ families × 3 — the
      largest block of declared-but-unstarted work in the repo. If it is still
      wanted, the defensible cut is micro charts alone; if it is not, deleting
      the row is worth more than leaving it as standing intent nobody is acting
      on.

## Carbon-shaped work — queued (2026-07-20)

Tracked against `docs/carbon-gap-analysis.md`. **This section did not exist until
2026-07-20**, which is the whole reason its foundation items went five releases
without being looked at: the shortlist lived only in the gap doc, and the gap doc
is not what anyone opens when picking up work.

Its thirteen-item shortlist is **8 done, 5 open**. The eight closed without ever
being tracked here — Link, Search, PasswordInput, SkipToContent, type tokens,
motion tokens (with `prefers-reduced-motion`), and ContentSwitcher (closed by
`SegmentedButton`, under Fiori's name). The five below are what is left.

- [x] **`<Theme>` subtree scoping — Phase 1 done 2026-07-20.** The three theme
      blocks in `tokens.css` are now unanchored `[data-theme="…"]`, and every
      binding exports a `<Theme name>` wrapper (`transparent` renders it
      `display: contents` so it adds no box). `applyTheme()` is unchanged; the
      document-wide switch still works exactly as before.
      Verified in a browser against the BUILT stylesheet, not the source: nesting
      resolves to the nearest themed ancestor (dark panel containing a zen-theme
      panel gives three distinct palettes), and the demo's Welcome "Themes" cards
      now render differently from each other — they had been showing one theme
      three times since they were written, because `:root[data-theme]` cannot
      match a `<div>`. That was a live bug this change fixes.
      **Do not re-anchor the `:root` blocks for fonts / motion / reduced-motion.**
      They are deliberately not per-theme, and specificity now ties at (0,1,0), so
      source order is load-bearing — comment in `tokens.css` explains it.
  - [ ] **Phase 2 — portalled content escapes the scope.** A Dialog / Popover /
        Sheet / Tooltip / DropdownMenu opened inside a `<Theme>` renders through a
        portal into `<body>` and falls back to the document theme. Measured:
        **6 components in React, 9 in Solid** (adds Combobox, MultiCombobox,
        pivot-filter-menu), and vanilla has **37** `document.body.append` sites to
        survey. The approach is decided: a context carries the theme NAME and the
        portalled content re-applies `data-theme` at the portal root — NOT
        portalling into the themed div, which would re-introduce the clipping and
        stacking problems portals exist to solve. Both APIs support either
        (Radix `container`, Solid `mount`). Deferred because there is no demand
        yet and it is most of the cost.
  - [x] **`Theme` demo + nav entry — done 2026-07-20, all four bindings.**
        Four sections: scoping, nesting, `transparent`, and an honest one on the
        portal limitation. The concrete cost of the gap, while it existed: because
        `AGENTS.md` is generated from React's `nav.ts`, `Theme` was invisible to
        every consumer's coding agent, and `check:agent-guide` passed precisely
        because the generator and `nav.ts` agreed it did not exist.
- [ ] **`Grid` / `Column` + breakpoint tokens** — zero breakpoint tokens in core;
      `Stack` is the only layout primitive. zen-ui now ships a full app frame
      (ShellBar, FlexibleColumnLayout, Page) with no layout system underneath it.
      Carbon's numbers if a scale is wanted: 320/672/1056/1312/1584px at 4/8/16/16/16
      columns.
- [x] **The Layer model — DECIDED: no. 2026-07-20.** Not deferred, not "revisit
      next quarter" — declined, with the conditions for reopening written below so
      it stops being re-discovered on every read of the gap doc.

      **The reason is not cost, it is that zen-ui already solved this problem a
      different way.** Carbon needs contextual surface tokens because Carbon
      delineates containers *by surface*: its tiles are largely borderless, so a
      card on a card is invisible unless the backgrounds differ, and `$layer` is
      the machinery that makes them differ. zen-ui delineates *by border and
      shadow*. Measured: `Card` is `zen-rounded-zen-md zen-border
      zen-bg-zen-background` and `DialogContent` is `zen-rounded-zen-md zen-border
      zen-border-zen-border zen-bg-zen-background zen-shadow-zen-lg` — so a Card
      inside a Dialog *is* white-on-white, and the boundary still reads, because
      the border draws it. The nesting problem the Layer model exists to solve is
      already handled; adopting Layer would mean either running two delineation
      strategies at once, or migrating off borders onto surfaces, which is a total
      restyle of every container in the library.

      Dark mode, where Carbon's monotonic ascent matters most, already does the
      right thing on a smaller scale: `background` #0F172A → `muted` #1F2937 →
      `border` #334155 ascends exactly as Carbon's g100 does, with two steps
      instead of four and an explicit border on top.

      Cost, for the record, since it is what the gap doc led with: ~60 component
      files per binding use the flat surface tokens (React 60, Solid 63, vanilla
      59 — ~180 files), and React alone has 152 occurrences (90 `zen-bg-zen-muted`
      + 62 `zen-bg-zen-background`). Every one becomes a contextual token. Per
      CLAUDE.md that is a major bump. **But cost is the second reason, not the
      first** — a genuinely missing capability would be worth 180 files.

      One implementation note that would matter if this is ever reopened: Carbon's
      Layer is React context, and **vanilla has no context mechanism at all**
      (imperative factories, zero `createContext`/Provider). A port would either
      need explicit level props threaded by callers in vanilla — which defeats the
      whole point, since the payoff is that authors never name a level — or a
      CSS-only implementation using descendant selectors
      (`[data-layer] [data-layer]`), which would cost one implementation in core
      rather than three. **If reopened, cost the CSS-only version first**; the gap
      doc's "~15 lines of React" framing does not survive contact with four
      bindings.

      **Reopen if any of these becomes true**, and not otherwise:
      - a borderless / surface-delineated visual direction is adopted (this is the
        real trigger — it makes Layer necessary rather than redundant);
      - a consumer reports a nesting depth where borders genuinely stop reading,
        with a screenshot rather than a hypothesis;
      - a dense enterprise surface lands that nests 3+ containers deep with
        borders suppressed for visual calm.
- [ ] **Per-component a11y documentation** — Carbon ships an `accessibility.mdx`
      per component; zen-ui ships none. The gap doc's line is the one worth keeping:
      a11y as "a stated, tooled, per-component commitment rather than a best-effort".
      The `id`-on-wrapper bug and `SkipToContent` both closed; this is the half that
      survived.
- [ ] **Small components, unranked** — `Toggletip` (the accessible middle between (2026-11-05: partly — Tile done; Toggletip, Tag, CopyButton, AspectRatio, CodeSnippet, Heading not.)
      Tooltip and Popover — content with interactive children must not live in a
      hover tooltip), `Tag` (dismissible; `Badge` is display-only and `TagInput` is
      an input, so neither covers it), `CopyButton`, `AspectRatio`, `CodeSnippet`,
      `Tile`/`TileGroup`, `Heading`/`Section` (auto-levelling headings — a
      structural a11y win; the gap doc's "nearly free if Layer lands" note is moot
      now that Layer is not landing soon). Individually cheap, collectively not, at
      three implementations each. Build on demand rather than as a batch.

### Also open, from the foundations comparison

- [x] **RTL audit — DONE 2026-07-20. Verdict: mostly works; three defect classes.**
      `scripts/visual-check.mjs` gained a `--dir` flag, so this is now re-runnable
      rather than a one-off: `node scripts/visual-check.mjs react --dir rtl`.
      RTL shots are suffixed `.rtl.png` so they never clobber the LTR baseline.

      **The good news, which was not a given:** overall layout mirrors correctly.
      Sidebar moves to the right, ShellBar contents mirror, DataTable column order
      flips, prose right-aligns. Flexbox/grid plus `dir` on `<html>` do the work,
      and no route logged a runtime error in RTL.

      **Enabling fact, verified by generating CSS rather than assuming:** every
      physical utility has a working logical counterpart under the `zen-` prefix —
      `zen-ms/me/ps/pe`, `zen-start/end`, `zen-border-s/e`, `zen-rounded-s/e`,
      `zen-text-start/end` all emit correct `*-inline-*` CSS. So remediation is
      mechanical, not a redesign.

      Scale of the review surface (NOT a defect count — many `left-0 right-0`
      pairs are symmetric and correct as they stand): **478 physical-direction
      utilities across 132 component files** — React 154/45, Solid 157/45,
      vanilla 167/42 — and **zero** logical utilities anywhere.

  - [x] **Defect 1 — FIXED 2026-07-20.** ~~`TableHead` hardcodes `zen-text-left`.~~
        `data-table/table.tsx:113`. In RTL the header label stays left-aligned
        while its column data flows right, so headers visibly do not line up with
        their own columns. Affects `Table` AND `DataTable`. Fix is
        `zen-text-left` → `zen-text-start`, which is **identical in LTR**
        (`text-align:start` resolves to `left`), so it is a zero-risk change that
        only affects the currently-broken direction. Same for the 21 other
        `zen-text-left` sites, reviewed individually. All three bindings.
  - [x] **Defect 2 — FIXED 2026-07-20, and it was bigger than this entry said.**
        ~~(library, invisible to screenshots) direction never reaches
        Radix or Kobalte.~~ No binding renders a `DirectionProvider`, and grep
        finds no `dir` passed to any primitive (the only `dir=` hits are
        Carousel's own prev/next prop). The primitives therefore default to `ltr`
        internally no matter what `document.dir` says, so submenu open direction,
        arrow-key semantics in menus/tabs/sliders, and Slider fill direction do
        not flip. **This is the most important finding and the one the screenshot
        pass cannot see** — it is interaction behaviour, not layout.
        `@radix-ui/react-direction` is already available. Needs a decision on
        surface: read `document.dir` automatically, or expose a `dir` prop on a
        provider the consumer renders. Kobalte has its own equivalent to check.

        **What shipped, and what the entry above missed.** Feeding the primitives
        was only half of it: zen-ui's OWN components decide what ArrowLeft means
        too, and none of them consulted direction — **59 sites across 3 bindings**
        (React 19/9 components, Solid 16/8, vanilla 24/11). `check:parity`
        is what caught it, by refusing a `DirectionProvider` that existed in two
        bindings only.

        Two mechanisms, because there are two problems:
        - `DirectionProvider` (per binding) for the primitives, which keep
          direction in a JS context CSS cannot reach. Solid's additionally takes
          a `locale` — a real divergence: Kobalte DERIVES direction from a locale
          rather than accepting one, so it cannot be set independently.
        - `directionOf(el)` / `arrowStep(key, el)` in **core** for zen-ui's own
          components. Reading `getComputedStyle(el).direction` gives the
          EFFECTIVE direction at that point in the tree, so it needs no provider,
          cannot go stale, and is right inside an rtl subtree of an ltr page.
          Pinned by `bun run check:direction`.

        **TimePicker is the deliberate exception** — clock notation is LTR in
        every locale, so its segment row is pinned `dir="ltr"` rather than
        flipped, which also keeps ArrowRight meaning "next segment" correct.

        **A second bug the sweep alone would have missed**, found by driving the
        carousel rather than reading it: in RTL a scroll container's `scrollLeft`
        runs from 0 at the start DOWN through negative values, so
        `scrollTo({left: +N})` scrolled the wrong way and clamped at 0 — the
        carousel did not move at all even with the keys fixed. Signed in all
        three bindings, and `onScroll` now takes `Math.abs`.
  - [x] **Defect 3 — FIXED 2026-07-20.** ~~(demo only, not shipped) code blocks render RTL.~~
        `demo-helpers.tsx:62` renders `<pre className="example-code">` with no
        `dir="ltr"`, so every code sample reverses in RTL and is unreadable. Code
        is always LTR regardless of UI direction. Library ships no code blocks, so
        this is demo-side only — but it is in all four demos.

      **Defects 1 and 3 fixed 2026-07-20; Defect 2 remains** and is deliberately
      separate, because it needs an API decision rather than a sweep.

      On Defect 1's scope: the fix was a full `zen-text-left` -> `zen-text-start`
      and `zen-text-right` -> `zen-text-end` replacement, but only after reading
      all 69 sites. Every one was reading-direction alignment — button labels,
      table headers, dialog headers, list items, numeric columns — and not one
      was a deliberate physical left. 49 files across all four bindings plus
      `core/src/variants.ts`, whose `multiline` button variant had
      `zen-justify-start` (logical) sitting next to `zen-text-left` (physical) in
      the same class string, so the flex alignment flipped in RTL and the text
      alignment did not.

  - [x] **Positioned affordances — done 2026-07-20, driven by measurement.**
        ~~Still physical, deliberately out of scope of Defect 1~~ The ones that
        sit ON something and must mirror with it are now logical: Dialog, Sheet
        and Toast close buttons; Search and PasswordInput trailing buttons with
        their input padding; the menu / select / combobox check indicator; the
        SelectableCard tick; notification count badges; the ShellBar search icon;
        the Rating fill overlay. 39 files across React, Solid and vanilla.
        `DialogHeader`'s `zen-pr-8` moved to `pe-8` with the close button it
        reserves room for — they have to flip together or the title lands under
        the button.
        Measured rather than eyeballed: the Dialog close sits 13px from the
        physical right in LTR and 13px from the physical LEFT in RTL. Before,
        it was 13px from the right in BOTH — it never mirrored at all.

  - [ ] **Deliberately left physical, with reasons** — do not "finish" these
        without re-reading why:
        - **Measurement ghosts** (`toolbar`, `shellbar`: `absolute left-0 top-0
          opacity-0`) — an offscreen scratch element used to measure overflow.
          Its position is arbitrary; making it logical would be noise.
        - **Centring** (`chart`: `left-1/2 -translate-x-1/2`) — direction-
          agnostic by construction.
        - **DataTable column-resize handles** (`absolute right-0`) — these
          probably SHOULD be `end-0`, but they interact with column pinning,
          sticky offsets and the virtualized path, all of which compute physical
          offsets in JS. Changing the handle without those would put the grip on
          the wrong edge of a pinned column. Needs its own pass with the pinning
          demo driven in RTL.
        - Remaining bare `ml/mr/pl/pr` in ordinary flow layout, which flexbox
          already mirrors. Only the ones tied to a positioned sibling mattered.
- [x] **Content density** (`cozy`/`compact`) — Fiori has a global density switch; ✓ 2026-11-05: data-density="compact".
      zen-ui is fixed-size. Token-level, so one implementation. No demand recorded
      yet — do not build speculatively.
- [ ] **Spacing scale ends** — `--zen-space-*` runs 0→64px in 11 steps. Carbon
      reaches 160px for page rhythm and 2px for hairlines, and zen-ui has neither
      end. Two tokens.

## Solid lint warnings — triaged 2026-07-20 (41 warnings, 0 errors)

Triage only: every site was read, nothing was changed. The point was to turn
"fix 41 warnings" into a costed list, because the count says nothing about how
many are real — and it turns out most are not.

**Headline: no warning here is a bug a consumer hits today.** The ones with real
substance are event-handler bindings that would only break if a caller SWAPPED a
handler function after mount, which nothing in the demos or the docs suggests
anyone does. That is worth fixing, but it is fragility, not breakage — and it
argues for doing this deliberately rather than urgently.

### A. False positive / by design — 15

Seeding a signal from props at setup, or reading a value that is fixed for the
component's life. The rule flags every one of these; Solid idiom requires them.

- `date-picker` x5 — seeds `viewMonth` from `props.selected`/`props.mode`.
  `props.selected` IS read reactively elsewhere (lines 100, 105, 114, 121, 124),
  so selection rendering updates fine.
  **One real question falls out, and it is a UX question not a reactivity one:**
  if a caller sets `selected` to a date in another month, the visible month does
  not follow. Decide whether that is wanted before "fixing" anything here.
- `date-range-picker` x2 — seeds `draft` from `committed()`; the `createEffect`
  immediately below already mirrors it while the popover is closed.
- `data-table` x2 — `persistKey` (a storage key) and `pageSize` (seeds initial
  pagination, user-controlled thereafter).
- `data-table` x4 — `createSortable(props.id)` and `props.header.column.id`. A
  drag id fixed for the row's life. **CLAUDE.md already names this exact case**
  as one where the rule is wrong; it just has no disable carrying the reason.
- `stepper` x1 — seeds `inner`, and `createMemo(() => props.value ?? inner())`
  handles the controlled case reactively.
- `pagination` x1 — "a variable should be used to capture the result of this
  function call": an analysis limitation inside a `createMemo`, not a defect.

**Action:** add disables WITH REASONS, per CLAUDE.md. That converts 15 warnings
into 15 documented decisions and makes the remaining count mean something.

### B. Genuine, low impact — 10

`onClick={props.onSomething}` binds the handler ONCE. Swap the function after
mount and the old one stays bound. Native event bindings are not reactive the
way other JSX props are.

`data-table` onRemove/onClick and four header handlers (`getResizeHandler`,
`getToggleSortingHandler`), `notifications-inbox` onMarkAllRead/onViewAll,
`App.tsx` reset (demo).

**Action:** `onClick={(e) => props.onSomething?.(e)}`. Mechanical, safe, and it
is the fix the rule is asking for. Do these first — best ratio in the list.

**DONE 2026-07-20. 41 warnings -> 30.** The TanStack cases turned out to be the
interesting ones: `onClick={header().column.getToggleSortingHandler()}` CALLS the
factory at render and binds its result, and TanStack rebuilds those handlers when
column or table state changes — so deferring the lookup to event time is not just
what the rule wanted, it is more correct.
Verified in a browser, because this class of change breaks silently if it breaks:
sorting toggles `aria-sort` none -> ascending; mark-all-read clears the unread
badge 2 -> empty; view-all fires with no page errors.

### C. Needs a definitive answer — 8

`filters` x5 and `edit-cell` x3 use `{(() => { switch (...) { return <X/> } })()}`
inside JSX. The rule reads the `return`s as a component body and warns about
early return.

**ANSWERED 2026-07-20: they are reactive. All 8 are false positives.**
Compiled the exact pattern with `babel-preset-solid` against a reactive and a
static control — compiling is definitive, because it is what actually runs:

    IIFE returning JSX from a switch:  _$insert(_el$, () => { switch (…) … })
    known-reactive `{props.variant}`:  _$insert(_el$, () => props.variant)
    static literal `{"x"}`:            (no insert call at all)

Solid hoists the IIFE body straight into the arrow it passes to `insert()` —
byte-for-byte the shape it emits for a reactive expression. The static control
producing no `insert()` is what proves the test discriminates rather than
matching everything.

Both sites now carry a scoped disable with that evidence in it.

### D. Genuine structural — 1 — FIXED 2026-07-20

`data-table:1634` — `if (header().isPlaceholder) return <TableHead />` was a real
early return in a real component, reading a signal. Now a `<Show>`.

`innerContent` became a FUNCTION in the same change, and that was the part worth
noticing: as a `const` it was built eagerly at setup, so moving the guard into
JSX would have made every placeholder header construct DOM it never shows. The
early return had been hiding that cost.

Verified rendering rather than assumed: 25 tables, 156 header cells (151 with
text), 306 body rows, sorting still toggles none -> ascending, no page errors.

### E. Individually unexamined — 6

`command:229`, `rich-text:76`, `time-picker:179`, `form-builder/form:109`
(`const F = props.Field` — captured once; the caller would have to swap the
component), `NewComboboxDemo:108` (async tracked scope, demo file). Each needs a
read; none looked like a live defect on a first pass.

### Outcome — all five categories closed 2026-07-20

**41 warnings -> 0, and 11 of them were real.**

- **B (10) fixed** — handlers bound once at setup. The TanStack ones were more
  than lint: `onClick={header().column.getToggleSortingHandler()}` calls the
  factory at render and binds the result, and TanStack rebuilds those handlers.
- **C (8) proved false** — compiled the IIFE-in-JSX pattern; Solid hoists it into
  the arrow it passes to `insert()`, the same shape it emits for `{props.x}`.
- **D (1) fixed** — early return reading a signal became a `<Show>`. Exposed that
  `innerContent` was built eagerly at setup, so the guard had been hiding a cost
  rather than avoiding it.
- **E (6)** — one real: `const F = props.Field` captured a component prop once;
  now `<Dynamic component={props.Field}>`. The other five are imperative or
  event contexts the rule misreads.
- **A (15+) documented** — each disabled individually with the reason at the
  site, not swept.

**The finding that outlived the warnings — and it was not what I first said.**
I recorded the date picker's month seeding as "a UX decision". Comparing against
React showed the real defect was next to it:

- React's Calendar IS react-day-picker, whose initial month is
  `month || defaultMonth || today` — it never looks at `selected` at all. Pass
  `selected` for March with no `defaultMonth` and React opens on TODAY.
- Solid seeds from `selected`, which is the nicer default.
- **Neither follows `selected` after mount, and that is correct** — you do not
  want the view jumping while someone is navigating.
- **But react-day-picker exposes `month` (controlled) and `defaultMonth`;
  Solid's CalendarProps had neither.** A React consumer had an escape hatch, a
  Solid consumer had none. That was the actual bug: an API gap, not a
  reactivity one.

Fixed 2026-07-20 — Solid's Calendar takes `month`, `onMonthChange` and
`defaultMonth`. Verified navigation still works (July 2026 -> August 2026).

### Suggested order (as triaged, for the record)

1. **B** — mechanical, safe, 10 warnings, real fragility removed.
2. **C** — one experiment settles 8.
3. **A** — reasoned disables, so the residual count means something.
4. **D**, then **E**.

Fixing B changes runtime behaviour, so per CLAUDE.md it wants its own commit,
and arguably its own patch release: a handler that starts updating is a
behaviour change a consumer can observe.

### Known-latent, found while porting

- [ ] **Solid: a Select inside a Dialog has its options hidden from screen
      readers.** Found 2026-07-15 while driving ValueHelp; affects any
      Select-in-Dialog, not just that component, and React/Radix is unaffected.
      Kobalte's Dialog aria-hidden's every body-level sibling to enforce
      modality, and Kobalte's Select portals its listbox to the body, so the
      dialog hides the Select's own popup. Measured on /value-help: **9
      `li[role=option]` in the DOM, 0 in the accessibility tree** (the portal's
      container div carries `aria-hidden="true"`). It looks and clicks fine, so
      only an a11y-tree query catches it. `vh-verify.tmp.mjs` drives those
      options via raw DOM and prints a note each time, so the defect stays
      visible rather than silently passing.
      Fix is not obvious: rendering the listbox inside the dialog dodges the
      sweep but DialogContent is `overflow-hidden` and carries a transform,
      which becomes the containing block for `position: fixed`. Likely upstream.
      Same family as the `Dialog.Content` clobbering fixed in 3083781.
- [x] **Solid: `<Select aria-label>` never reaches the control.** It lands on a ✓ 2026-11-05: aria-label lands on the Trigger.
      wrapper `div[role=group]`, so the trigger has no accessible name and the
      label is announced on a group instead. React puts it on the trigger. Found
      alongside the above. Same class as the Checkbox/RadioGroupItem/Select `id`
      bug below — Kobalte roots swallow attributes meant for sub-parts.

- [x] Checkbox, RadioGroupItem and Select land a caller's `id` on the wrapper ✓ 2026-11-05: id routed to the native control.
      rather than the native control, so `<label for>` will not associate —
      Kobalte derives sub-part ids from the root. Same class as the Switch bug
      already fixed.
- [x] Solid lint: 57 findings on its first-ever run (33 `solid/reactivity`, ✓ 2026-11-05: Solid lint at 0.
      4 `solid/no-destructure` in data-table). These silently break reactivity
      and are invisible to tsc and the build. Fixing them changes runtime
      behaviour, so it deserves its own commit.
- [ ] Demo section-count gap: React has ~305 code examples to Solid's 158, (2026-11-05: partly — code examples React 659 vs Solid 515.)
      because Solid's demos have genuinely fewer SECTIONS. Closing it means
      adding sections, not snippets.
- [ ] `Toast` is the last export gap: React wraps Radix Toast primitives, Solid
      uses solid-toast. A real API divergence — converge or accept it.

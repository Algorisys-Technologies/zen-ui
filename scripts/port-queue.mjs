/**
 * The port queue — what the lead binding has shipped that the others have not yet.
 *
 * Since 13.8.0 each binding is versioned on its own. Solid is in production and
 * ships first (bindings.mjs, `lead`); React, vanilla and web-components are
 * brought to parity behind it. Before the split, a component in one binding and
 * not the others turned `check:parity` red until all four had it, which made a
 * Solid fix wait on three ports. Now the gap is allowed — but only if it is
 * WRITTEN DOWN here. That is what keeps "parity later" from becoming "parity
 * never": the gap is a line in a file, printed as QUEUED on every check run.
 *
 * The rules, enforced by check-parity.ts and check-props.ts:
 *   - a gap that is not listed here still FAILS (a component that skipped a
 *     binding without anyone deciding so);
 *   - a listed entry whose gap has closed FAILS too — delete the line when the
 *     port lands, so this file stays the truth and only shrinks;
 *   - the listed bindings must be exactly the ones that lack it.
 *
 * Not for design divergences (Select, Toast, the data-driven families) — those
 * are decisions and live in check-parity's DIVERGENT and bindings.mjs. This is
 * debt with a due date: the next release of each listed binding.
 *
 * React is still the API reference. A Solid-first API is reconciled when React
 * ports it — before React's release, not after.
 */

/**
 * Exported components (check-parity): "Name" -> the bindings that lack it, and
 * the release that introduced it.
 *
 *   ProcessMap: { lacking: ["react", "vanilla", "web-components"], from: "solid 13.9.0" },
 *
 * `bulk` marks an entry generated from an in-progress binding's list (below):
 * check-parity counts those instead of printing each.
 *
 * @type {Record<string, { lacking: string[]; from: string; bulk?: boolean }>}
 */
export const QUEUED_COMPONENTS = {};

/**
 * The Angular port (bindings.mjs, `inProgress`): every React component name the
 * Angular binding does not export yet. Generated once from the measured gap
 * (2026-12-09) and only ever SHRINKS — delete a name in the commit that ports
 * it; check-parity fails a listed name Angular now exports. It is one list
 * rather than ~600 QUEUED_COMPONENTS lines so the in-progress port is one
 * summary line in every check run, not a page of noise in front of the real
 * queue. Merged into QUEUED_COMPONENTS below, so every rule above applies.
 */
export const ANGULAR_PENDING = [];

for (const name of ANGULAR_PENDING) {
  const q = (QUEUED_COMPONENTS[name] ??= { lacking: [], from: "angular port (in progress)", bulk: true });
  if (!q.lacking.includes("angular")) q.lacking.push("angular");
}

/**
 * Props (check-props): "Interface.member" -> the bindings that lack it.
 *
 *   "GanttProps.baseline": { lacking: ["react", "vanilla", "web-components"], from: "solid 13.9.0" },
 *
 * @type {Record<string, { lacking: string[]; from: string; bulk?: boolean }>}
 */
export const QUEUED_PROPS = {
  // Found 2026-12-10, when check-props learned `type` aliases: real props one
  // binding has and another lacks, invisible until then. Not regressions — each
  // predates the parser change. web-components is listed where vanilla is (it
  // re-exports vanilla's types, so check-props cannot see it).
  "FileUploadProps.accept": { lacking: ["react"], from: "check:props type aliases (2026-12-10)" },
  "FileUploadProps.name": { lacking: ["react"], from: "check:props type aliases (2026-12-10)" },
  // Solid-only: React lacks these too (its Radix-typed props are open to the
  // parser, so it is not counted), and the port is to React, vanilla, Angular.
  "CheckboxProps.label": { lacking: ["angular", "vanilla", "web-components"], from: "check:props type aliases (2026-12-10)" },
  "SwitchProps.label": { lacking: ["angular", "vanilla", "web-components"], from: "check:props type aliases (2026-12-10)" },
  "SelectableCardGroupProps.orientation": { lacking: ["vanilla", "web-components"], from: "check:props type aliases (2026-12-10)" },
  "SelectableCardGroupProps.required": { lacking: ["vanilla", "web-components"], from: "check:props type aliases (2026-12-10)" },
  "SliderProps.minStepsBetweenThumbs": { lacking: ["vanilla", "web-components"], from: "check:props type aliases (2026-12-10)" },
  "BreadcrumbProps.separator": { lacking: ["angular"], from: "check:props type aliases (2026-12-10)" },
  "ContextMenuContentProps.onCloseAutoFocus": { lacking: ["angular"], from: "check:props type aliases (2026-12-10)" },
  "DialogContentProps.showCloseButton": { lacking: ["angular"], from: "check:props type aliases (2026-12-10)" },
  "TabsProps.disabled": { lacking: ["angular"], from: "check:props type aliases (2026-12-10)" },
  // Month/year selects in the calendar header. Solid's Calendar has them too;
  // React's CalendarProps is react-day-picker's (open to the parser), whose own
  // captionLayout / startMonth / endMonth the React port maps onto.
  "DatePickerProps.captionLayout": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DatePickerProps.startMonth": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DatePickerProps.endMonth": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DateRangePickerProps.captionLayout": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DateRangePickerProps.startMonth": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DateRangePickerProps.endMonth": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DateTimePickerProps.captionLayout": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DateTimePickerProps.startMonth": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
  "DateTimePickerProps.endMonth": { lacking: ["react", "vanilla", "web-components", "angular"], from: "solid 14.7.0" },
};

/**
 * Props an Angular component lacks although the component itself is ported
 * (check-props reads Angular's input()/model()/output() members; see its
 * header). Generated into QUEUED_PROPS as `bulk`, which check-props counts
 * instead of printing each — the same treatment as ANGULAR_PENDING above. Same
 * may-only-shrink rule: delete a name as its prop lands, and the check fails if
 * a listed prop has quietly arrived.
 *
 * DataTable shipped in Phase 0 as the toolchain spike (data, columns, sorting,
 * getRowId, emptyMessage, loading); the rest is Phase 5.
 */
const ANGULAR_PENDING_PROPS = {};

for (const [iface, members] of Object.entries(ANGULAR_PENDING_PROPS)) {
  for (const m of members) {
    const q = (QUEUED_PROPS[`${iface}.${m}`] ??= { lacking: [], from: "angular port (in progress)", bulk: true });
    if (!q.lacking.includes("angular")) q.lacking.push("angular");
  }
}

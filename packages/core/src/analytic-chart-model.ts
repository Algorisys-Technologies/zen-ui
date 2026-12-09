/**
 * AnalyticChart's renderer-free runtime half, for the native SVG renderer
 * (`chart-scene.ts`, the Angular binding): formatting, the table view and its
 * CSV, selection, and the arithmetic of the kinds that have any (waterfall,
 * Pareto, gauge, heatmap). No ECharts anywhere in this file.
 *
 * WHY A SEPARATE FILE, AND WHY IT REPEATS SOME OF `analytic-chart.ts`.
 * `analytic-chart.ts` registers its ECharts kinds at module scope, each naming
 * `import("echarts/charts")`, so a bundle that imports any VALUE from it carries
 * that registration and those references. The Angular binding takes no
 * third-party package, so it cannot. `analytic-chart.ts` is shared by the four
 * ECharts bindings and is deliberately left untouched, so the runtime helpers
 * both renderers need are written again here rather than moved out of it.
 *
 * The types are declared again too: importing them, even type-only, puts
 * `analytic-chart.ts` into the Angular binding's program, whose stricter
 * compiler options reject its loosely typed ECharts options.
 *
 * The copies must agree. `bun run check:chart-scene` runs both against the same
 * specs — every table, every selection, the waterfall and Pareto arithmetic,
 * the formatters, `readableOn` / `targetStops` — and fails on any difference;
 * `bun run check:types` fails if the two declarations of a type stop being
 * the same type. Change one, change the other.
 */

export type ChartRow = Record<string, unknown>;

/** How values read: a preset, or your own function. */
export type ValueFormat = "number" | "currency" | "percent" | "compact" | ((value: number) => string);

export interface AnalyticSeries {
  /** The field in each row that holds this series' value. */
  key: string;
  /** Shown in the legend, tooltip and table header. Default: `key`. */
  label?: string;
  /** For `combo` (and to override bar / line / area per series): how this series draws. */
  kind?: "bar" | "line" | "area";
  /** `secondary` plots against a second value axis, with `secondaryFormat`. */
  axis?: "primary" | "secondary";
  /** Series sharing a stack id stack on each other. `stacked` stacks every series. */
  stack?: string;
  /** Any CSS colour, `var(--zen-…)` included. Default: the theme palette, in order. */
  color?: string;
}

export interface AnalyticChartSpec {
  /** A registered kind: bar, line, area, combo, pie, donut, waterfall, funnel, gauge, heatmap, scatter, treemap, pareto, or your own. */
  type: string;
  data: ChartRow[];
  /** The category / label field (the name of each slice, stage or tile). */
  x?: string;
  /** The value fields. Pie, donut, funnel, gauge, treemap and waterfall use the first. */
  series?: AnalyticSeries[];
  /** A second field: heatmap's row category, scatter's y when `series` is not given. */
  y?: string;
  /** Stack every bar / area series. */
  stacked?: boolean;
  /** Bars run left to right instead of bottom to top. */
  horizontal?: boolean;
  /** Waterfall: the field that marks a row as a running total (Opening, Gross profit, Closing). */
  total?: string;
  /** Gauge: the value that fills the dial. Default 100. */
  max?: number;
  /** Gauge: where the target sits, drawn as a mark on the dial. */
  target?: number;
  /** Pareto: the cumulative share that ends the vital few. Default 0.8. */
  threshold?: number;
  /** Category-axis zoom: a slider under the chart, and the wheel / pinch. */
  zoom?: boolean;
  /** Default: shown when there is more than one series. */
  legend?: boolean;
  /** The chart's accessible name, and the table view's caption. */
  title?: string;
  /** A sentence a screen reader gets with the name: what the chart shows. */
  description?: string;
}

/** The colours and type a chart draws in, read from the `--zen-*` tokens. */
export interface ChartTheme {
  palette: string[];
  foreground: string;
  /** Axis labels and other secondary text. */
  muted: string;
  /** Gridlines and axis lines. */
  border: string;
  background: string;
  /** A filled-but-empty surface: the gauge's track, a heatmap's low end. */
  surface: string;
  positive: string;
  negative: string;
  fontFamily: string;
}

/** What a kind builds with, beyond the spec. */
export interface ChartContext {
  theme: ChartTheme;
  /** Formats a value on the given axis (the primary unless said). */
  format: (value: number, axis?: "primary" | "secondary") => string;
  /** The page reads right to left. */
  rtl: boolean;
  /** BCP 47, for the few labels a kind formats itself (Pareto's percent axis). Undefined: the browser's. */
  locale?: string;
  /** The chart's width in px, when known: lets category labels wrap instead of dropping. */
  width?: number;
  /** A catalogue word (`analyticChart.*`), translated when the app supplied one. */
  t: (key: string, values?: Record<string, string | number>) => string;
}

/** What a click (on a mark or a table row) selected. */
export interface ChartSelection {
  row: ChartRow;
  /** The row's index in `data`. */
  index: number;
  seriesKey?: string;
  value?: number;
}

export interface ChartTable {
  columns: { key: string; label: string; numeric?: boolean; axis?: "primary" | "secondary" }[];
  /** One entry per table row: the cells, and the `data` row it stands for (for selection). */
  rows: { cells: (string | number | null)[]; index: number; seriesKey?: string }[];
}

/** A kind's own answer to "what did a click on mark `dataIndex` of `seriesId` select". */
export type ChartSelect = (
  spec: AnalyticChartSpec,
  params: { dataIndex: number; seriesId?: string; value?: unknown },
) => ChartSelection | undefined;

// ---------------------------------------------------------------------------
// Values and formatting

/** A cell as a number, or null when it is not one (a gap, not a zero). */
export function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** A cell as text: nothing for null / undefined. */
export const textOf = (v: unknown): string => (v === null || v === undefined ? "" : String(v));

/**
 * A formatter for one axis. `percent` takes a ratio (0.25 reads 25%), as
 * Intl does; `compact` reads 1.2M / 12 lakh by locale; `currency` needs a
 * currency (the prop's, else the provider's) and falls back to `number`.
 */
export function makeFormatter(
  format: ValueFormat | undefined,
  opts: { locale?: string; currency?: string } = {},
): (value: number) => string {
  if (typeof format === "function") return format;
  const { locale, currency } = opts;
  let nf: Intl.NumberFormat;
  try {
    nf =
      format === "currency" && currency
        ? new Intl.NumberFormat(locale, { style: "currency", currency })
        : format === "percent"
          ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 })
          : format === "compact"
            ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 })
            : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  } catch {
    // An unknown locale or currency code: still read the number.
    nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  }
  return (value) => nf.format(value);
}

/** The series a spec draws, with labels filled in. */
export function seriesOf(spec: AnalyticChartSpec): (AnalyticSeries & { label: string })[] {
  return (spec.series ?? []).map((s) => ({ ...s, label: s.label ?? s.key }));
}

/**
 * What selecting row `index` (of series `seriesKey`) means for this spec: the
 * kind's own answer (`select`, a waterfall's change), else the row and that
 * series' value. The registry-specific `selectionAt` of each renderer calls
 * this with its kind's `select`.
 */
export function selectionWith(
  select: ChartSelect | undefined,
  spec: AnalyticChartSpec,
  index: number,
  seriesKey?: string,
): ChartSelection | undefined {
  const key = seriesKey ?? spec.series?.[0]?.key;
  if (select) return select(spec, { dataIndex: index, seriesId: key });
  const row = spec.data[index];
  if (!row) return undefined;
  return { row, index, seriesKey: key, value: (key ? toNumber(row[key]) : null) ?? undefined };
}

/** The cartesian kinds' and scatter's select: the row, and the clicked series' value. */
export const seriesSelect: ChartSelect = (spec, p) => {
  const row = spec.data[p.dataIndex];
  if (!row) return undefined;
  const value = toNumber(p.seriesId ? row[p.seriesId] : undefined) ?? undefined;
  return { row, index: p.dataIndex, seriesKey: p.seriesId, value };
};

/** Pie and donut: the row, and the first series' value. */
export const firstSeriesSelect: ChartSelect = (spec, p) => {
  const row = spec.data[p.dataIndex];
  const s = spec.series?.[0];
  return row ? { row, index: p.dataIndex, seriesKey: s?.key, value: toNumber(s ? row[s.key] : undefined) ?? undefined } : undefined;
};

// ---------------------------------------------------------------------------
// Table view and CSV

/** The default table: the x field, then one column per series. */
export function defaultTable(spec: AnalyticChartSpec): ChartTable {
  const series = seriesOf(spec);
  return {
    columns: [
      ...(spec.x ? [{ key: spec.x, label: spec.x }] : []),
      ...series.map((s) => ({ key: s.key, label: s.label, numeric: true, axis: s.axis })),
    ],
    rows: spec.data.map((row, index) => ({
      index,
      cells: [...(spec.x ? [textOf(row[spec.x])] : []), ...series.map((s) => toNumber(row[s.key]))],
    })),
  };
}

/**
 * The table as CSV: RFC 4180 quoting, raw numbers (a spreadsheet formats them;
 * a pre-formatted "₹1,25,000.00" would arrive as text), CRLF line ends, and a
 * leading quote on a cell a spreadsheet would run as a formula (=, +, -, @).
 */
export function tableToCsv(table: ChartTable): string {
  const cell = (v: string | number | null): string => {
    if (v === null) return "";
    if (typeof v === "number") return String(v);
    const guarded = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",\r\n]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
  };
  return [table.columns.map((c) => cell(c.label)), ...table.rows.map((r) => r.cells.map(cell))]
    .map((line) => line.join(","))
    .join("\r\n");
}

// ---------------------------------------------------------------------------
// Waterfall

/** Waterfall arithmetic, exported for the check: per row its base, height, running total and sign. */
export function waterfallBars(spec: AnalyticChartSpec): { base: number; height: number; running: number; change: number | null; kind: "up" | "down" | "total" }[] {
  const key = spec.series?.[0]?.key;
  let running = 0;
  return spec.data.map((row) => {
    if (spec.total && row[spec.total]) {
      return { base: Math.min(0, running), height: Math.abs(running), running, change: null, kind: "total" as const };
    }
    const change = (key ? toNumber(row[key]) : null) ?? 0;
    const start = running;
    running += change;
    return { base: Math.min(start, running), height: Math.abs(change), running, change, kind: change >= 0 ? ("up" as const) : ("down" as const) };
  });
}

/** The waterfall's table: each change beside where it leaves you. */
export function waterfallTable(spec: AnalyticChartSpec, ctx: Pick<ChartContext, "t">): ChartTable {
  const bars = waterfallBars(spec);
  return {
    columns: [
      ...(spec.x ? [{ key: spec.x, label: spec.x }] : []),
      { key: "change", label: ctx.t("analyticChart.change"), numeric: true },
      { key: "running", label: ctx.t("analyticChart.runningTotal"), numeric: true },
    ],
    rows: spec.data.map((row, index) => ({
      index,
      cells: [...(spec.x ? [textOf(row[spec.x])] : []), bars[index]?.change ?? null, bars[index]?.running ?? null],
    })),
  };
}

/** A waterfall row selects its change (a total row, its running total). */
export const waterfallSelect: ChartSelect = (spec, p) => {
  const row = spec.data[p.dataIndex];
  if (!row) return undefined;
  const b = waterfallBars(spec)[p.dataIndex];
  return { row, index: p.dataIndex, seriesKey: spec.series?.[0]?.key, value: b?.change ?? b?.running };
};

// ---------------------------------------------------------------------------
// Pareto

/**
 * A Pareto's rows: largest first (zero and blank last, keeping their order),
 * with the running total and its share of the whole, and how many rows it
 * takes to reach `threshold` — the vital few. A negative value counts as 0:
 * a Pareto ranks contributions, and a cause cannot reduce the downtime of the
 * others.
 */
export function paretoRows(spec: AnalyticChartSpec): {
  rows: { index: number; label: string; value: number; cumulative: number; share: number }[];
  total: number;
  vitalCount: number;
} {
  const key = spec.series?.[0]?.key;
  const items = spec.data.map((row, index) => ({
    index,
    label: textOf(spec.x ? row[spec.x] : ""),
    value: Math.max(0, (key ? toNumber(row[key]) : null) ?? 0),
    blank: key ? toNumber(row[key]) === null : true,
  }));
  // Stable: equal values keep their order; blanks sort after real zeros.
  items.sort((a, b) => b.value - a.value || Number(a.blank) - Number(b.blank) || a.index - b.index);
  const total = items.reduce((n, r) => n + r.value, 0);
  let cumulative = 0;
  const rows = items.map((r) => {
    cumulative += r.value;
    return { index: r.index, label: r.label, value: r.value, cumulative, share: total > 0 ? cumulative / total : 0 };
  });
  const threshold = spec.threshold ?? 0.8;
  const reach = rows.findIndex((r) => r.share >= threshold - 1e-9);
  return { rows, total, vitalCount: total > 0 ? (reach < 0 ? rows.length : reach + 1) : 0 };
}

/**
 * A percent formatter in the chart's locale. Whole percents on the axis; one
 * decimal where a share is READ (tooltip, table), because 79.7% rounded to
 * "80%" claims a cause reached the threshold when it did not.
 */
export const percentFormatter = (ctx: Pick<ChartContext, "locale">, digits = 1) => {
  let nf: Intl.NumberFormat;
  try {
    nf = new Intl.NumberFormat(ctx.locale, { style: "percent", maximumFractionDigits: digits });
  } catch {
    nf = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: digits });
  }
  return (v: number) => nf.format(v);
};

/** The Pareto's table, in Pareto order, with the cumulative share. */
export function paretoTable(spec: AnalyticChartSpec, ctx: Pick<ChartContext, "t" | "locale">): ChartTable {
  const { rows } = paretoRows(spec);
  const s = seriesOf(spec)[0];
  const pct = percentFormatter(ctx);
  return {
    columns: [
      ...(spec.x ? [{ key: spec.x, label: spec.x }] : []),
      { key: s?.key ?? "value", label: s?.label ?? "", numeric: true },
      { key: "cumulative", label: ctx.t("analyticChart.cumulative"), numeric: true },
    ],
    rows: rows.map((r, position) => ({
      index: position,
      cells: [...(spec.x ? [r.label] : []), r.value, pct(r.share)],
    })),
  };
}

/**
 * A click and a table row both give the position in Pareto order; this maps
 * it back to the row in `data`, so the two cannot report different things.
 */
export const paretoSelect: ChartSelect = (spec, p) => {
  const r = paretoRows(spec).rows[p.dataIndex];
  if (!r) return undefined;
  return { row: spec.data[r.index], index: r.index, seriesKey: spec.series?.[0]?.key, value: r.value };
};

// ---------------------------------------------------------------------------
// Gauge and heatmap

/** The gauge's one-row table: label, value, maximum and (when set) the target. */
export function gaugeTable(spec: AnalyticChartSpec, ctx: Pick<ChartContext, "t">): ChartTable {
  const s = seriesOf(spec)[0];
  return {
    columns: [
      { key: "label", label: s?.label ?? "" },
      { key: "value", label: ctx.t("analyticChart.value"), numeric: true },
      { key: "max", label: ctx.t("analyticChart.max"), numeric: true },
      ...(spec.target !== undefined ? [{ key: "target", label: ctx.t("analyticChart.target"), numeric: true }] : []),
    ],
    rows: [
      {
        index: 0,
        cells: [
          s?.label ?? "",
          s ? toNumber(spec.data[0]?.[s.key]) : null,
          spec.max ?? 100,
          ...(spec.target !== undefined ? [spec.target] : []),
        ],
      },
    ],
  };
}

/** A gauge has one value: whatever was clicked selects the first row. */
export const gaugeSelect: ChartSelect = (spec) => {
  const row = spec.data[0];
  const s = spec.series?.[0];
  return row ? { row, index: 0, seriesKey: s?.key, value: toNumber(s ? row[s.key] : undefined) ?? undefined } : undefined;
};

/** Distinct values of a field, in first-seen order. */
export const distinct = (rows: ChartRow[], field: string | undefined): string[] => {
  const seen = new Set<string>();
  for (const r of rows) seen.add(textOf(field ? r[field] : ""));
  return [...seen];
};

/** The heatmap's table: both categories, then the value. */
export function heatmapTable(spec: AnalyticChartSpec): ChartTable {
  const s = seriesOf(spec)[0];
  return {
    columns: [
      ...(spec.x ? [{ key: spec.x, label: spec.x }] : []),
      ...(spec.y ? [{ key: spec.y, label: spec.y }] : []),
      ...(s ? [{ key: s.key, label: s.label, numeric: true }] : []),
    ],
    rows: spec.data.map((row, index) => ({
      index,
      cells: [
        ...(spec.x ? [textOf(row[spec.x])] : []),
        ...(spec.y ? [textOf(row[spec.y])] : []),
        ...(s ? [toNumber(row[s.key])] : []),
      ],
    })),
  };
}

// ---------------------------------------------------------------------------
// Colour

/** Treemap tiles below this share of the total draw without a label. */
export const TREEMAP_LABEL_MIN_SHARE = 0.03;

/** A colour as [r, g, b] (0–255) from #rgb, #rrggbb or rgb()/rgba(); undefined otherwise. */
export function parseRgb(colour: string): [number, number, number] | undefined {
  const hex = colour.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
  }
  const m = colour.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  return m ? ([m[1], m[2], m[3]].map(Number) as [number, number, number]) : undefined;
}

/**
 * Black or white, whichever reads on `colour` (#rgb, #rrggbb, rgb()/rgba()):
 * by relative luminance, the WCAG measure. An unparseable colour gets white.
 */
export function readableOn(colour: string): string {
  const rgb = parseRgb(colour);
  if (!rgb) return "#ffffff";
  const lin = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
  // The luminance where black and white give equal contrast.
  return lum > 0.179 ? "#111111" : "#ffffff";
}

/** Colour stops that paint only a sliver of a dial at `target`. */
export function targetStops(target: number, max: number, colour: string): [number, string][] {
  const at = Math.min(1, Math.max(0, max > 0 ? target / max : 0));
  const half = 0.006;
  return [
    [Math.max(0, at - half), "transparent"],
    [Math.min(1, at + half), colour],
    [1, "transparent"],
  ];
}

/**
 * Eight categorical colours, `--zen-chart-1` … `--zen-chart-8` (tokens.css,
 * stepped per theme). Deliberately NOT the semantic tokens: drawn from
 * error / success, a plain category read as bad or good news. The fallbacks
 * are the light set, for a page that has not loaded tokens.css. The order
 * is the colour-blind safety; see the CHART block in tokens.css.
 */
export const CHART_PALETTE_FALLBACK = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];

/** The chart's colours and type, read from the `--zen-*` tokens on (or above) `el`. */
export function readChartTheme(el: Element): ChartTheme {
  const cs = getComputedStyle(el);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  const foreground = v("--zen-color-foreground", "#343434");
  return {
    palette: CHART_PALETTE_FALLBACK.map((hex, i) => v(`--zen-chart-${i + 1}`, hex)),
    foreground,
    muted: v("--zen-color-muted-fg", foreground),
    border: v("--zen-color-border", "#D5D5D5"),
    background: v("--zen-color-background", "#ffffff"),
    surface: v("--zen-color-muted", "#F5F5F5"),
    positive: v("--zen-chart-positive", v("--zen-color-success", "#1A7A1E")),
    negative: v("--zen-chart-negative", v("--zen-color-error", "#CE1010")),
    fontFamily: v("--zen-font-sans", cs.fontFamily),
  };
}

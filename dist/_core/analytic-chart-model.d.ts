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
    columns: {
        key: string;
        label: string;
        numeric?: boolean;
        axis?: "primary" | "secondary";
    }[];
    /** One entry per table row: the cells, and the `data` row it stands for (for selection). */
    rows: {
        cells: (string | number | null)[];
        index: number;
        seriesKey?: string;
    }[];
}
/** A kind's own answer to "what did a click on mark `dataIndex` of `seriesId` select". */
export type ChartSelect = (spec: AnalyticChartSpec, params: {
    dataIndex: number;
    seriesId?: string;
    value?: unknown;
}) => ChartSelection | undefined;
/** A cell as a number, or null when it is not one (a gap, not a zero). */
export declare function toNumber(v: unknown): number | null;
/** A cell as text: nothing for null / undefined. */
export declare const textOf: (v: unknown) => string;
/**
 * A formatter for one axis. `percent` takes a ratio (0.25 reads 25%), as
 * Intl does; `compact` reads 1.2M / 12 lakh by locale; `currency` needs a
 * currency (the prop's, else the provider's) and falls back to `number`.
 */
export declare function makeFormatter(format: ValueFormat | undefined, opts?: {
    locale?: string;
    currency?: string;
}): (value: number) => string;
/** The series a spec draws, with labels filled in. */
export declare function seriesOf(spec: AnalyticChartSpec): (AnalyticSeries & {
    label: string;
})[];
/**
 * What selecting row `index` (of series `seriesKey`) means for this spec: the
 * kind's own answer (`select`, a waterfall's change), else the row and that
 * series' value. The registry-specific `selectionAt` of each renderer calls
 * this with its kind's `select`.
 */
export declare function selectionWith(select: ChartSelect | undefined, spec: AnalyticChartSpec, index: number, seriesKey?: string): ChartSelection | undefined;
/** The cartesian kinds' and scatter's select: the row, and the clicked series' value. */
export declare const seriesSelect: ChartSelect;
/** Pie and donut: the row, and the first series' value. */
export declare const firstSeriesSelect: ChartSelect;
/** The default table: the x field, then one column per series. */
export declare function defaultTable(spec: AnalyticChartSpec): ChartTable;
/**
 * The table as CSV: RFC 4180 quoting, raw numbers (a spreadsheet formats them;
 * a pre-formatted "₹1,25,000.00" would arrive as text), CRLF line ends, and a
 * leading quote on a cell a spreadsheet would run as a formula (=, +, -, @).
 */
export declare function tableToCsv(table: ChartTable): string;
/** Waterfall arithmetic, exported for the check: per row its base, height, running total and sign. */
export declare function waterfallBars(spec: AnalyticChartSpec): {
    base: number;
    height: number;
    running: number;
    change: number | null;
    kind: "up" | "down" | "total";
}[];
/** The waterfall's table: each change beside where it leaves you. */
export declare function waterfallTable(spec: AnalyticChartSpec, ctx: Pick<ChartContext, "t">): ChartTable;
/** A waterfall row selects its change (a total row, its running total). */
export declare const waterfallSelect: ChartSelect;
/**
 * A Pareto's rows: largest first (zero and blank last, keeping their order),
 * with the running total and its share of the whole, and how many rows it
 * takes to reach `threshold` — the vital few. A negative value counts as 0:
 * a Pareto ranks contributions, and a cause cannot reduce the downtime of the
 * others.
 */
export declare function paretoRows(spec: AnalyticChartSpec): {
    rows: {
        index: number;
        label: string;
        value: number;
        cumulative: number;
        share: number;
    }[];
    total: number;
    vitalCount: number;
};
/**
 * A percent formatter in the chart's locale. Whole percents on the axis; one
 * decimal where a share is READ (tooltip, table), because 79.7% rounded to
 * "80%" claims a cause reached the threshold when it did not.
 */
export declare const percentFormatter: (ctx: Pick<ChartContext, "locale">, digits?: number) => (v: number) => string;
/** The Pareto's table, in Pareto order, with the cumulative share. */
export declare function paretoTable(spec: AnalyticChartSpec, ctx: Pick<ChartContext, "t" | "locale">): ChartTable;
/**
 * A click and a table row both give the position in Pareto order; this maps
 * it back to the row in `data`, so the two cannot report different things.
 */
export declare const paretoSelect: ChartSelect;
/** The gauge's one-row table: label, value, maximum and (when set) the target. */
export declare function gaugeTable(spec: AnalyticChartSpec, ctx: Pick<ChartContext, "t">): ChartTable;
/** A gauge has one value: whatever was clicked selects the first row. */
export declare const gaugeSelect: ChartSelect;
/** Distinct values of a field, in first-seen order. */
export declare const distinct: (rows: ChartRow[], field: string | undefined) => string[];
/** The heatmap's table: both categories, then the value. */
export declare function heatmapTable(spec: AnalyticChartSpec): ChartTable;
/** Treemap tiles below this share of the total draw without a label. */
export declare const TREEMAP_LABEL_MIN_SHARE = 0.03;
/** A colour as [r, g, b] (0–255) from #rgb, #rrggbb or rgb()/rgba(); undefined otherwise. */
export declare function parseRgb(colour: string): [number, number, number] | undefined;
/**
 * Black or white, whichever reads on `colour` (#rgb, #rrggbb, rgb()/rgba()):
 * by relative luminance, the WCAG measure. An unparseable colour gets white.
 */
export declare function readableOn(colour: string): string;
/** Colour stops that paint only a sliver of a dial at `target`. */
export declare function targetStops(target: number, max: number, colour: string): [number, string][];
/**
 * Eight categorical colours, `--zen-chart-1` … `--zen-chart-8` (tokens.css,
 * stepped per theme). Deliberately NOT the semantic tokens: drawn from
 * error / success, a plain category read as bad or good news. The fallbacks
 * are the light set, for a page that has not loaded tokens.css. The order
 * is the colour-blind safety; see the CHART block in tokens.css.
 */
export declare const CHART_PALETTE_FALLBACK: string[];
/** The chart's colours and type, read from the `--zen-*` tokens on (or above) `el`. */
export declare function readChartTheme(el: Element): ChartTheme;

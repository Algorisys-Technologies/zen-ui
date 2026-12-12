import { type AnalyticChartSpec, type ChartContext, type ChartSelect, type ChartSelection, type ChartTable } from "./analytic-chart-model";
/**
 * A "nice" number near `v`: 1, 2, 3 or 5 times a power of ten. `round` picks
 * the nearest on that ladder, otherwise the next one up.
 */
export declare function niceNumber(v: number, round: boolean): number;
export interface LinearScale {
    min: number;
    max: number;
    step: number;
    ticks: number[];
}
/**
 * A value axis: the data's extent widened to whole steps, the step a nice
 * number near span / `splits`. `includeZero` (the default) is what a bar or an
 * area needs and what ECharts does for every value axis unless told `scale`.
 * `fixed` pins the ends (Pareto's 0–100%) and keeps the step nice inside them.
 */
export declare function niceScale(dataMin: number, dataMax: number, opts?: {
    splits?: number;
    includeZero?: boolean;
    fixed?: [number, number];
}): LinearScale;
/**
 * Exactly `count` ticks from a zero-anchored (when the data allows) domain, the
 * step rounded up to 1–2–…–10 × 10ⁿ in twentieths: recharts' default for a
 * number axis with `tickCount` 5, which is what React's Chart draws.
 */
export declare function fixedCountTicks(dataMin: number, dataMax: number, count?: number): number[];
/** `v` on a scale [min, max] mapped onto pixels [from, to]. */
export declare const project: (v: number, min: number, max: number, from: number, to: number) => number;
/**
 * Stacked extents: per series (outer) and row (inner), where its segment
 * starts and ends. Positive and negative values stack separately, so a
 * negative segment hangs below zero instead of eating into the positive ones
 * (ECharts' `samesign`). A null stays null: a gap, not a zero.
 */
export declare function stackValues(values: (number | null)[][]): ({
    from: number;
    to: number;
} | null)[][];
/**
 * Bar columns in one category band: each column's width and its offset from
 * the band's centre. `columns` counts stacks (a stack is one column). Gaps as
 * ECharts' defaults: 10% of a bar between columns, max(35 − 4n, 15)% of the
 * band between categories, and `maxWidth` per column.
 */
export declare function columnLayout(band: number, columns: number, opts?: {
    barGap?: number;
    categoryGap?: number;
    maxWidth?: number;
}): {
    width: number;
    offsets: number[];
};
/** A polyline through the points; a null lifts the pen (a gap, not a zero). */
export declare function linePath(points: ([number, number] | null)[]): string;
/**
 * A smooth line that never overshoots its points (a monotone cubic: the
 * tangent at each point is the harmonic-style limited slope of Steffen 1990).
 * What recharts' `type="monotone"` draws. Points must run left to right.
 */
export declare function monotonePath(points: [number, number][]): string;
/** A rectangle with its own radius per corner: [top-left, top-right, bottom-right, bottom-left]. */
export declare function roundedRectPath(x: number, y: number, w: number, h: number, radius: number | [number, number, number, number]): string;
/**
 * An open arc on a circle, for a stroked ring (the gauge's track): angles
 * from 12 o'clock, clockwise, as everywhere in core/chart.
 */
export declare function strokeArcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string;
/** Measures a string's advance width in px at a font size (and weight). */
export type TextMeasure = (text: string, fontSize: number, fontWeight?: number) => number;
/** A width guess for a measure-less environment (a check, a server render). */
export declare const approxMeasure: TextMeasure;
/**
 * Words wrapped into lines no wider than `width` (a single word longer than
 * the width breaks where it must). What a category label does when it has a
 * slot to wrap into.
 */
export declare function wrapText(text: string, width: number, measure: TextMeasure, size?: number): string[];
/** `text` cut to `width` with an ellipsis, or "" when not even the ellipsis fits. */
export declare function truncateText(text: string, width: number, measure: TextMeasure, size?: number): string;
/**
 * Percentages (0–100) rounded to `precision` decimals that still add up to
 * exactly 100: the largest-remainder method. "33.33 + 33.33 + 33.33" is a
 * pie whose slices do not make a whole.
 */
export declare function percentsWithPrecision(values: number[], precision?: number): number[];
/**
 * The colour `t` (0–1) of the way from `a` to `b`, in RGB, as `rgb(r,g,b)`.
 * Colours core cannot parse (a `var()`, `oklch()`) mix through CSS
 * `color-mix()` instead, which a browser resolves.
 */
export declare function mixColor(a: string, b: string, t: number): string;
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}
/**
 * Squarified treemap tiles for `values` (any order; non-positive values get
 * no tile) inside `box`, `gap` px apart. Rows are laid along the shorter side
 * and closed when adding a tile would make the worst aspect ratio in the row
 * worse — Bruls, Huizing and van Wijk, "Squarified Treemaps" (2000), with the
 * golden ratio as the target shape. Returns one box per input value, in input
 * order (null for a value with no tile).
 */
export declare function squarify(values: number[], box: Box, gap?: number): (Box | null)[];
/** One thing drawn. `point` names the ScenePoint a click or hover on it is about. */
export type SceneMark = {
    kind: "rect";
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    point?: number;
} | {
    kind: "path";
    d: string;
    fill: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    dash?: string;
    cap?: "round" | "butt";
    point?: number;
} | {
    kind: "circle";
    cx: number;
    cy: number;
    r: number;
    fill: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    point?: number;
} | {
    kind: "line";
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    stroke: string;
    strokeWidth?: number;
    dash?: string;
} | {
    kind: "text";
    x: number;
    y: number;
    text: string;
    anchor: "start" | "middle" | "end";
    baseline: "middle" | "hanging" | "alphabetic";
    fill: string;
    size: number;
    weight?: number;
} | {
    kind: "ramp";
    x: number;
    y: number;
    width: number;
    height: number;
    from: string;
    to: string;
};
/**
 * A tooltip's lines: a title, then label / value rows. A row without `sep` is
 * ECharts' axis row (a colour marker, the label, the value bold at the end);
 * with one it reads "label{sep}value" on one line (ECharts' "Rent: ₹4.2L",
 * recharts' "Spend : 4200"). `tint` colours the row's text with `color`.
 */
export interface SceneTooltip {
    title?: string;
    rows: {
        label?: string;
        value: string;
        note?: string;
        color?: string;
        sep?: string;
        tint?: boolean;
    }[];
}
/** Something a pointer or the keyboard can land on, and what landing on it says. */
export interface ScenePoint {
    /** The `dataIndex` a click reports to the kind's `select` (for Pareto, the position in its order). */
    index: number;
    seriesKey?: string;
    /** Where the tooltip anchors. */
    x: number;
    y: number;
    /** The box a keyboard focus ring outlines. */
    ring: Box;
    /** Position for the arrow keys: `col` along the reading axis, `row` across it. */
    col: number;
    row: number;
    /** What a screen reader hears when the point is reached. */
    label: string;
    /** Shown on hover / focus; null for a kind without one (the gauge). */
    tooltip: SceneTooltip | null;
    /** Clickable (a mark ECharts would select): false for helper marks. */
    selectable: boolean;
    /** Drawn over the point while it is active (a pie slice grows; a heatmap cell gets an edge). */
    emphasis?: SceneMark;
}
export interface SceneLegend {
    items: {
        key: string;
        label: string;
        color: string;
        hidden: boolean;
    }[];
    /** ECharts' "scroll" legend: one line that scrolls rather than wraps. */
    scroll?: boolean;
    /** ECharts' top, at the reading start (default), or recharts' bottom centre. */
    placement?: "top" | "bottom";
    /** Entries switch their series off and on, as ECharts' do. Default true. */
    toggle?: boolean;
    /** The marker: ECharts' rounded square (default), or recharts' line or square. */
    icon?: "roundRect" | "line" | "rect";
}
/** A category slot a pointer anywhere over it selects (ECharts' axis-triggered tooltip). */
export interface SceneSlot {
    /** The slot along the category axis, in px. */
    from: number;
    to: number;
    /** The `col` of the points in it. */
    col: number;
    /** The slot's centre along the axis. */
    at: number;
    tooltip: SceneTooltip;
    /** The band drawn behind the hovered slot. */
    shadow: Box;
}
export interface SceneZoom {
    /** The slider's box. */
    x: number;
    y: number;
    width: number;
    height: number;
    /** The window, 0–1 of the category axis. */
    start: number;
    end: number;
    /** The first series over every row, as a path in the slider's box. */
    shadow: string;
    /** The categories at the window's ends, for the handles' accessible values. */
    startLabel: string;
    endLabel: string;
    /** How many categories in all (a keyboard step is one). */
    count: number;
}
export interface ChartScene {
    marks: SceneMark[];
    points: ScenePoint[];
    legend?: SceneLegend;
    /**
     * Axis-triggered kinds (bar, line, area, combo, waterfall, Pareto): slots
     * along `axis`. The hovered slot draws its `shadow` band, or with `cursor:
     * "line"` a rule through the slot's centre (recharts' line cursor).
     */
    slots?: {
        axis: "x" | "y";
        items: SceneSlot[];
        cursor?: "shadow" | "line";
    };
    zoom?: SceneZoom;
    /** Which arrow keys walk `col`: left/right ("x") or up/down ("y"). */
    navAxis: "x" | "y";
}
/** What a kind draws with: the chart context, its size, and the reader's view state. */
export interface SceneContext extends ChartContext {
    width: number;
    height: number;
    measure: TextMeasure;
    /** Legend entries switched off: series keys, or slice / category names for pie. */
    hidden: ReadonlySet<string>;
    /** The zoom window, 0–1 of the category axis. */
    window: readonly [number, number];
}
/** A natively drawn chart type: how a spec becomes a scene, and (optionally) its table and selection. */
export interface SceneKind {
    id: string;
    /** The spec, in the given size, theme and view state, as a scene. Pure. */
    scene: (spec: AnalyticChartSpec, ctx: SceneContext) => ChartScene;
    /** The table view and CSV. Default: the x field, then one column per series. */
    table?: (spec: AnalyticChartSpec, ctx: ChartContext) => ChartTable;
    /** What a click on a mark selected. Default: the row at `dataIndex` and that series' value. */
    select?: ChartSelect;
}
/** Add a natively drawn chart type, or replace one: the built-ins come in through here too. */
export declare function registerSceneKind(kind: SceneKind): void;
export declare function getSceneKind(id: string): SceneKind | undefined;
/** Every registered kind's id, in registration order. */
export declare function sceneKinds(): string[];
/** The scene for a spec. Throws on an unregistered type, naming the ones that are. */
export declare function buildScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene;
/** The table view (and CSV) of a spec: its kind's own, else the x field and one column per series. */
export declare function sceneTable(spec: AnalyticChartSpec, ctx: ChartContext): ChartTable;
/** What selecting row `index` (of series `seriesKey`) means, by the natively drawn kind's rules. */
export declare function sceneSelectionAt(spec: AnalyticChartSpec, index: number, seriesKey?: string): ChartSelection | undefined;
/**
 * Points sorted into reading order, and every mark's `point` renumbered to
 * follow its point: marks are numbered as they are created, which is series
 * by series, while the keyboard walks category by category.
 */
export declare function sortPoints(marks: SceneMark[], points: ScenePoint[], by: (a: ScenePoint, b: ScenePoint) => number): void;
/** What `Chart` draws on an axis: its own props, which are React's. */
export interface SimpleChartInput {
    type: "line" | "area" | "bar";
    data: Record<string, unknown>[];
    series: {
        key: string;
        label?: string;
        color?: string;
    }[];
    xKey: string;
}
/**
 * `Chart`'s line / area / bar, laid out as recharts lays out React's: a 5px
 * margin, a 60px value axis and a 30px category axis, the legend underneath
 * (`legendHeight` px), five value ticks from zero, monotone curves, bars 10%
 * in from their band's edges and 4px apart. Right to left mirrors the
 * category axis and moves the value axis to the right (recharts does not;
 * this is the one place the native Chart is not a copy of React's).
 */
export declare function simpleChartScene(input: SimpleChartInput, ctx: {
    width: number;
    height: number;
    rtl: boolean;
    legendHeight?: number;
}): ChartScene;
/**
 * `Chart`'s pie and donut, as recharts lays out React's: centred in a 5px
 * margin, the outer radius 80% of the half-side, a donut's hole 55% of it,
 * from 12 o'clock clockwise (core/chart's `toSlices`), slices outlined in the
 * background colour. `slices` are already computed, so the legend and the
 * screen-reader table beside it share them.
 */
export declare function simplePieScene(slices: readonly {
    label: string;
    value: number;
    percent: number;
    color: string;
    startAngle: number;
    endAngle: number;
}[], ctx: {
    width: number;
    height: number;
    donut: boolean;
}): ChartScene;

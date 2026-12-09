/**
 * Charts drawn natively: a chart spec becomes a SCENE — rectangles, paths,
 * circles, lines and text in pixels, plus the points a pointer or a keyboard
 * can land on and what each one says. A binding renders the scene as plain
 * SVG and owns only the interaction (hover, focus, click, zoom drag).
 *
 * WHY. The Angular binding takes no third-party package (the owner's
 * decision, for the commercial licence), so it cannot draw with ECharts as
 * the other four bindings' AnalyticChart does, nor with recharts as React's
 * Chart does. Everything here is pure arithmetic on numbers and strings — no
 * DOM, no framework — so `bun run check:chart-scene` pins it without a
 * browser, as `check:chart` pins the pie maths.
 *
 * WHAT IT AGREES WITH. The rest of a chart (the spec, formatting, the table
 * view, waterfall and Pareto arithmetic) is `analytic-chart-model.ts`, the
 * same code the ECharts kinds use, so the two renderers cannot disagree about
 * what a number IS. Where they could disagree about where it is DRAWN, the
 * layout below follows what ECharts' defaults produce, measured against
 * React's demo: the grid and its `containLabel` margins, nice tick intervals
 * (a 1-2-3-5 ladder over five splits), bar columns (10% gap between series,
 * max(35 - 4n, 15)% between categories, 48px at most), the waterfall's
 * floating columns, the funnel's 8%-to-100% stage widths, the gauge's 240°
 * dial and the treemap's squarified tiles (Bruls, Huizing and van Wijk's
 * algorithm with the golden-ratio target). Those are re-implementations of
 * published rules, written here; no ECharts source is copied.
 *
 * The simpler `Chart` (line / area / bar / pie / donut) follows recharts'
 * layout instead, since that is what React draws it with: `fixedCountTicks`
 * and `monotonePath` (the Steffen monotone cubic, as d3-shape's
 * curveMonotoneX draws it; re-implemented from the published method).
 */
import { arcPath, CHART_PALETTE, polarPoint, toSlices } from "./chart";
import {
  defaultTable,
  distinct,
  firstSeriesSelect,
  selectionWith,
  gaugeSelect,
  gaugeTable,
  heatmapTable,
  paretoRows,
  paretoSelect,
  paretoTable,
  seriesSelect,
  waterfallSelect,
  waterfallTable,
  parseRgb,
  percentFormatter,
  readableOn,
  seriesOf,
  textOf,
  toNumber,
  TREEMAP_LABEL_MIN_SHARE,
  waterfallBars,
  type AnalyticChartSpec,
  type ChartContext,
  type ChartSelect,
  type ChartSelection,
  type ChartTable,
} from "./analytic-chart-model";

// ---------------------------------------------------------------------------
// Scales and ticks

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Decimal places that keep `v` exact, for killing float drift (0.30000000000000004). */
const fix = (v: number) => Number(v.toPrecision(12));

/**
 * A "nice" number near `v`: 1, 2, 3 or 5 times a power of ten. `round` picks
 * the nearest on that ladder, otherwise the next one up.
 */
export function niceNumber(v: number, round: boolean): number {
  if (!(v > 0) || !Number.isFinite(v)) return 1;
  const exp = Math.floor(Math.log10(v));
  const p = 10 ** exp;
  const f = v / p;
  const nf = round
    ? f < 1.5 ? 1 : f < 2.5 ? 2 : f < 4 ? 3 : f < 7 ? 5 : 10
    : f <= 1 ? 1 : f <= 2 ? 2 : f <= 3 ? 3 : f <= 5 ? 5 : 10;
  return fix(nf * p);
}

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
export function niceScale(
  dataMin: number,
  dataMax: number,
  opts: { splits?: number; includeZero?: boolean; fixed?: [number, number] } = {},
): LinearScale {
  const splits = opts.splits ?? 5;
  let lo = opts.fixed ? opts.fixed[0] : dataMin;
  let hi = opts.fixed ? opts.fixed[1] : dataMax;
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = 0;
    hi = 1;
  }
  if (opts.includeZero !== false && !opts.fixed) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (lo === hi) {
    // A flat series (or one value): open the domain so it does not sit on an edge.
    if (lo === 0) hi = 1;
    else {
      const half = Math.abs(lo) / 2;
      lo -= half;
      hi += half;
    }
  }
  const step = niceNumber((hi - lo) / splits, true);
  const min = opts.fixed ? lo : fix(Math.floor(lo / step) * step);
  const max = opts.fixed ? hi : fix(Math.ceil(hi / step) * step);
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) ticks.push(fix(v));
  if (opts.fixed) {
    if (ticks[0] !== min) ticks.unshift(min);
    if (ticks[ticks.length - 1] !== max) ticks.push(max);
  }
  return { min, max, step, ticks };
}

/**
 * Exactly `count` ticks from a zero-anchored (when the data allows) domain, the
 * step rounded up to 1–2–…–10 × 10ⁿ in twentieths: recharts' default for a
 * number axis with `tickCount` 5, which is what React's Chart draws.
 */
export function fixedCountTicks(dataMin: number, dataMax: number, count = 5): number[] {
  let lo = Math.min(0, dataMin);
  let hi = Math.max(0, dataMax);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = 0;
    hi = 1;
  }
  if (lo === hi) hi = lo + 1;
  const stepFor = (correction: number) => {
    const rough = (hi - lo) / (count - 1);
    const digits = Math.floor(Math.log10(rough)) + 1;
    const unit = 10 ** digits;
    const scale = digits !== 1 ? 0.05 : 0.1;
    const ratio = Math.ceil(rough / unit / scale) * scale + correction * scale;
    return fix(ratio * unit);
  };
  for (let correction = 0; correction < 40; correction++) {
    const step = stepFor(correction);
    const middle = lo <= 0 && hi >= 0 ? 0 : fix(Math.floor((lo + hi) / 2 / step) * step);
    const below = Math.ceil(fix((middle - lo) / step));
    let up = Math.ceil(fix((hi - middle) / step));
    const total = below + up + 1;
    if (total > count) continue;
    up += count - total;
    const out: number[] = [];
    for (let k = -below; k <= up; k++) out.push(fix(middle + k * step));
    return out;
  }
  return [lo, hi];
}

/** `v` on a scale [min, max] mapped onto pixels [from, to]. */
export const project = (v: number, min: number, max: number, from: number, to: number): number =>
  from + ((v - min) / (max - min || 1)) * (to - from);

// ---------------------------------------------------------------------------
// Stacking and columns

/**
 * Stacked extents: per series (outer) and row (inner), where its segment
 * starts and ends. Positive and negative values stack separately, so a
 * negative segment hangs below zero instead of eating into the positive ones
 * (ECharts' `samesign`). A null stays null: a gap, not a zero.
 */
export function stackValues(values: (number | null)[][]): ({ from: number; to: number } | null)[][] {
  const rows = Math.max(0, ...values.map((s) => s.length));
  const pos = new Array<number>(rows).fill(0);
  const neg = new Array<number>(rows).fill(0);
  return values.map((s) =>
    s.map((v, i) => {
      if (v === null) return null;
      const acc = v >= 0 ? pos : neg;
      const from = acc[i]!;
      acc[i] = from + v;
      return { from, to: fix(acc[i]!) };
    }),
  );
}

/**
 * Bar columns in one category band: each column's width and its offset from
 * the band's centre. `columns` counts stacks (a stack is one column). Gaps as
 * ECharts' defaults: 10% of a bar between columns, max(35 − 4n, 15)% of the
 * band between categories, and `maxWidth` per column.
 */
export function columnLayout(
  band: number,
  columns: number,
  opts: { barGap?: number; categoryGap?: number; maxWidth?: number } = {},
): { width: number; offsets: number[] } {
  if (columns <= 0) return { width: 0, offsets: [] };
  const gap = opts.barGap ?? 0.1;
  const catGap = (opts.categoryGap ?? Math.max(35 - columns * 4, 15) / 100) * band;
  let width = Math.max(0, (band - catGap) / (columns + (columns - 1) * gap));
  if (opts.maxWidth !== undefined && width > opts.maxWidth) width = Math.min(opts.maxWidth, band);
  const sum = columns * width + (columns - 1) * width * gap;
  const offsets = Array.from({ length: columns }, (_, i) => -sum / 2 + i * width * (1 + gap));
  return { width, offsets };
}

// ---------------------------------------------------------------------------
// Paths

/** A polyline through the points; a null lifts the pen (a gap, not a zero). */
export function linePath(points: ([number, number] | null)[]): string {
  let d = "";
  let pen = false;
  for (const p of points) {
    if (!p) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${r3(p[0])} ${r3(p[1])} `;
    pen = true;
  }
  return d.trim();
}

/**
 * A smooth line that never overshoots its points (a monotone cubic: the
 * tangent at each point is the harmonic-style limited slope of Steffen 1990).
 * What recharts' `type="monotone"` draws. Points must run left to right.
 */
export function monotonePath(points: [number, number][]): string {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) return `M${r3(points[0]![0])} ${r3(points[0]![1])}`;
  if (n === 2) return `M${r3(points[0]![0])} ${r3(points[0]![1])}L${r3(points[1]![0])} ${r3(points[1]![1])}`;
  const sign = (v: number) => (v < 0 ? -1 : 1);
  const h = (i: number) => points[i + 1]![0] - points[i]![0];
  const s = (i: number) => {
    const dx = h(i);
    return dx ? (points[i + 1]![1] - points[i]![1]) / dx : 0;
  };
  const t = new Array<number>(n);
  for (let i = 1; i < n - 1; i++) {
    const h0 = h(i - 1);
    const h1 = h(i);
    const s0 = s(i - 1);
    const s1 = s(i);
    const p = (s0 * h1 + s1 * h0) / (h0 + h1);
    t[i] = (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  }
  // Ends: one-sided, as the published method does.
  t[0] = h(0) ? (3 * s(0) - t[1]!) / 2 : 0;
  t[n - 1] = h(n - 2) ? (3 * s(n - 2) - t[n - 2]!) / 2 : 0;
  let d = `M${r3(points[0]![0])} ${r3(points[0]![1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[i + 1]!;
    const dx = (x1 - x0) / 3;
    d += `C${r3(x0 + dx)} ${r3(y0 + dx * t[i]!)} ${r3(x1 - dx)} ${r3(y1 - dx * t[i + 1]!)} ${r3(x1)} ${r3(y1)}`;
  }
  return d;
}

/** A rectangle with its own radius per corner: [top-left, top-right, bottom-right, bottom-left]. */
export function roundedRectPath(x: number, y: number, w: number, h: number, radius: number | [number, number, number, number]): string {
  if (w <= 0 || h <= 0) return "";
  const cap = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = (typeof radius === "number" ? [radius, radius, radius, radius] : radius).map((v) => Math.max(0, Math.min(v, cap)));
  const c = (rr: number, ex: number, ey: number) => (rr ? `A${r3(rr)} ${r3(rr)} 0 0 1 ${r3(ex)} ${r3(ey)}` : "");
  return (
    `M${r3(x + tl!)} ${r3(y)}L${r3(x + w - tr!)} ${r3(y)}${c(tr!, x + w, y + tr!)}` +
    `L${r3(x + w)} ${r3(y + h - br!)}${c(br!, x + w - br!, y + h)}` +
    `L${r3(x + bl!)} ${r3(y + h)}${c(bl!, x, y + h - bl!)}` +
    `L${r3(x)} ${r3(y + tl!)}${c(tl!, x + tl!, y)}Z`
  );
}

/**
 * An open arc on a circle, for a stroked ring (the gauge's track): angles
 * from 12 o'clock, clockwise, as everywhere in core/chart.
 */
export function strokeArcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const span = endAngle - startAngle;
  if (span <= 0 || r <= 0) return "";
  const [x0, y0] = polarPoint(cx, cy, r, startAngle);
  const [x1, y1] = polarPoint(cx, cy, r, Math.min(endAngle, startAngle + 359.999));
  return `M${r3(x0)} ${r3(y0)}A${r3(r)} ${r3(r)} 0 ${span > 180 ? 1 : 0} 1 ${r3(x1)} ${r3(y1)}`;
}

// ---------------------------------------------------------------------------
// Text

/** Measures a string's advance width in px at a font size (and weight). */
export type TextMeasure = (text: string, fontSize: number, fontWeight?: number) => number;

/** A width guess for a measure-less environment (a check, a server render). */
export const approxMeasure: TextMeasure = (text, size, weight) => text.length * size * (weight && weight >= 600 ? 0.6 : 0.55);

/**
 * Words wrapped into lines no wider than `width` (a single word longer than
 * the width breaks where it must). What a category label does when it has a
 * slot to wrap into.
 */
export function wrapText(text: string, width: number, measure: TextMeasure, size = 12): string[] {
  if (!text) return [""];
  if (measure(text, size) <= width) return [text];
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/(\s+)/)) {
    if (!word) continue;
    const next = line + word;
    if (!line || measure(next.trimEnd(), size) <= width) {
      line = next;
      continue;
    }
    lines.push(line.trimEnd());
    line = word.trimStart();
    // A word wider than the slot breaks by characters.
    while (measure(line, size) > width && line.length > 1) {
      let cut = line.length - 1;
      while (cut > 1 && measure(line.slice(0, cut), size) > width) cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

/** `text` cut to `width` with an ellipsis, or "" when not even the ellipsis fits. */
export function truncateText(text: string, width: number, measure: TextMeasure, size = 12): string {
  if (measure(text, size) <= width) return text;
  for (let n = text.length - 1; n > 0; n--) {
    const cut = `${text.slice(0, n).trimEnd()}…`;
    if (measure(cut, size) <= width) return cut;
  }
  return measure("…", size) <= width ? "…" : "";
}

// ---------------------------------------------------------------------------
// Shares, colours, layouts

/**
 * Percentages (0–100) rounded to `precision` decimals that still add up to
 * exactly 100: the largest-remainder method. "33.33 + 33.33 + 33.33" is a
 * pie whose slices do not make a whole.
 */
export function percentsWithPrecision(values: number[], precision = 2): number[] {
  const clean = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const sum = clean.reduce((a, b) => a + b, 0);
  if (sum === 0) return clean.map(() => 0);
  const digits = 10 ** precision;
  const target = 100 * digits;
  const exact = clean.map((v) => (v / sum) * target);
  const floor = exact.map(Math.floor);
  let left = target - floor.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - floor[i]!, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; k < order.length && left > 0; k++, left--) floor[order[k]![1]]!++;
  return floor.map((v) => v / digits);
}

/**
 * The colour `t` (0–1) of the way from `a` to `b`, in RGB, as `rgb(r,g,b)`.
 * Colours core cannot parse (a `var()`, `oklch()`) mix through CSS
 * `color-mix()` instead, which a browser resolves.
 */
export function mixColor(a: string, b: string, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  const ca = parseRgb(a);
  const cb = parseRgb(b);
  if (!ca || !cb) return `color-mix(in srgb, ${b} ${r3(k * 100)}%, ${a})`;
  const m = ca.map((v, i) => Math.round(v + (cb[i]! - v) * k));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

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
export function squarify(values: number[], box: Box, gap = 0): (Box | null)[] {
  const half = gap / 2;
  const total = values.reduce((a, v) => a + (v > 0 ? v : 0), 0);
  const out: (Box | null)[] = values.map(() => null);
  if (total <= 0 || box.width <= 0 || box.height <= 0) return out;
  const area = box.width * box.height;
  const order = values
    .map((v, i) => ({ i, area: v > 0 ? (v / total) * area : 0 }))
    .filter((n) => n.area > 0)
    .sort((a, b) => b.area - a.area || a.i - b.i);
  const ratio = 0.5 * (1 + Math.sqrt(5));
  const rect = { ...box };
  const worst = (row: { area: number }[], sum: number, side: number) => {
    let max = 0;
    let min = Infinity;
    for (const n of row) {
      if (n.area > max) max = n.area;
      if (n.area < min) min = n.area;
    }
    const sq = sum * sum;
    const f = side * side * ratio;
    return sq ? Math.max((f * max) / sq, sq / (f * min)) : Infinity;
  };
  const place = (row: { i: number; area: number }[], sum: number, side: number, flush: boolean) => {
    const alongWidth = side === rect.width;
    let pos = alongWidth ? rect.x : rect.y;
    let thick = side ? sum / side : 0;
    const room = alongWidth ? rect.height : rect.width;
    if (flush || thick > room) thick = room;
    row.forEach((n, k) => {
      const step = thick ? n.area / thick : 0;
      const remain = (alongWidth ? rect.x + rect.width : rect.y + rect.height) - pos;
      const len = k === row.length - 1 || remain < step ? remain : step;
      const across = Math.max(thick - gap, 0);
      const length = Math.max(len - gap, 0);
      out[n.i] = alongWidth
        ? { x: pos + Math.min(half, length / 2), y: rect.y + Math.min(half, across / 2), width: length, height: across }
        : { x: rect.x + Math.min(half, across / 2), y: pos + Math.min(half, length / 2), width: across, height: length };
      pos += len;
    });
    if (alongWidth) {
      rect.y += thick;
      rect.height -= thick;
    } else {
      rect.x += thick;
      rect.width -= thick;
    }
  };
  let side = Math.min(rect.width, rect.height);
  let row: { i: number; area: number }[] = [];
  let sum = 0;
  let best = Infinity;
  for (let k = 0; k < order.length; ) {
    const n = order[k]!;
    row.push(n);
    sum += n.area;
    const score = worst(row, sum, side);
    if (score <= best) {
      k++;
      best = score;
    } else {
      row.pop();
      sum -= n.area;
      place(row, sum, side, false);
      side = Math.min(rect.width, rect.height);
      row = [];
      sum = 0;
      best = Infinity;
    }
  }
  if (row.length) place(row, sum, side, true);
  return out;
}

// ---------------------------------------------------------------------------
// The scene

/** One thing drawn. `point` names the ScenePoint a click or hover on it is about. */
export type SceneMark =
  | { kind: "rect"; x: number; y: number; width: number; height: number; fill: string; stroke?: string; strokeWidth?: number; opacity?: number; point?: number }
  | { kind: "path"; d: string; fill: string; stroke?: string; strokeWidth?: number; opacity?: number; dash?: string; cap?: "round" | "butt"; point?: number }
  | { kind: "circle"; cx: number; cy: number; r: number; fill: string; stroke?: string; strokeWidth?: number; opacity?: number; point?: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; stroke: string; strokeWidth?: number; dash?: string }
  | {
      kind: "text";
      x: number;
      y: number;
      text: string;
      anchor: "start" | "middle" | "end";
      baseline: "middle" | "hanging" | "alphabetic";
      fill: string;
      size: number;
      weight?: number;
    }
  | { kind: "ramp"; x: number; y: number; width: number; height: number; from: string; to: string };

/**
 * A tooltip's lines: a title, then label / value rows. A row without `sep` is
 * ECharts' axis row (a colour marker, the label, the value bold at the end);
 * with one it reads "label{sep}value" on one line (ECharts' "Rent: ₹4.2L",
 * recharts' "Spend : 4200"). `tint` colours the row's text with `color`.
 */
export interface SceneTooltip {
  title?: string;
  rows: { label?: string; value: string; note?: string; color?: string; sep?: string; tint?: boolean }[];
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
  items: { key: string; label: string; color: string; hidden: boolean }[];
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
  slots?: { axis: "x" | "y"; items: SceneSlot[]; cursor?: "shadow" | "line" };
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

// ---------------------------------------------------------------------------
// The cartesian frame: axes, grid, labels

const AXIS_FONT = 12;
const LABEL_MARGIN = 8;
const WRAP_LINE = 14;
const DASH = "4 2";

interface Axis {
  scale: LinearScale;
  labels: string[];
  /** px for a value. */
  px: (v: number) => number;
}

interface Frame {
  plot: Box;
  marks: SceneMark[];
  /** Centre of category slot j (0-based within the window) along the category axis. */
  cat: (j: number) => number;
  /** Width of one category slot. */
  band: number;
  axes: Axis[];
  horizontal: boolean;
}

const windowRange = (n: number, w: readonly [number, number]): [number, number] => {
  if (n <= 0) return [0, -1];
  const a = Math.max(0, Math.min(1, w[0]));
  const b = Math.max(a, Math.min(1, w[1]));
  const i0 = Math.round(a * (n - 1));
  const i1 = Math.max(i0, Math.round(b * (n - 1)));
  return [i0, i1];
};

/**
 * Grid, axes and labels for a category-by-value chart. `domains` are the
 * value extents per axis (primary first); `boundaryGap` puts categories in
 * the middle of their slot (bars) rather than on the slot edges (lines).
 */
function cartesianFrameScene(
  ctx: SceneContext,
  o: {
    categories: string[];
    domains: { min: number; max: number; fixed?: [number, number]; format: (v: number) => string }[];
    horizontal: boolean;
    boundaryGap: boolean;
    legend: boolean;
    zoom: boolean;
    top?: number;
    bottom?: number;
  },
): Frame {
  const { theme, rtl, measure, width: W, height: H } = ctx;
  const n = Math.max(1, o.categories.length);
  const gridTop = o.top ?? (o.legend ? 36 : 12);
  const gridBottom = o.bottom ?? (o.zoom ? 44 : 8);
  const scales = o.domains.map((d) => niceScale(d.min, d.max, d.fixed ? { fixed: d.fixed } : {}));
  const labels = scales.map((s, i) => s.ticks.map((t) => o.domains[i]!.format(t)));
  const widest = labels.map((ls) => Math.max(0, ...ls.map((l) => measure(l, AXIS_FONT))));
  const marks: SceneMark[] = [];
  const muted = theme.muted;

  // Category labels: wrapped into their slot when they fit (a P&L must name
  // every line), else thinned to a uniform stride that does not overlap.
  const slot = !o.horizontal ? Math.floor((W - 96) / n) - 6 : 0;
  const wrap = !o.horizontal && slot >= 36 && o.categories.length <= 24;
  const lines = o.categories.map((c) => (wrap ? wrapText(c, slot, measure, AXIS_FONT) : [c]));
  const catLabelH = wrap ? Math.max(1, ...lines.map((l) => l.length)) * WRAP_LINE : AXIS_FONT;
  const catLabelW = Math.max(0, ...o.categories.map((c) => measure(c, AXIS_FONT)));

  let plot: Box;
  if (!o.horizontal) {
    const startW = widest[0]! + LABEL_MARGIN;
    const endW = widest[1] !== undefined ? widest[1] + LABEL_MARGIN : 0;
    let left = 8 + (rtl ? endW : startW);
    let right = W - 8 - (rtl ? startW : endW);
    if (!o.boundaryGap && o.categories.length) {
      // A line's first and last labels sit ON the plot's edges: keep them inside.
      const half = (c: string) => (wrap ? slot / 2 : measure(c, AXIS_FONT) / 2);
      const first = half(o.categories[0]!);
      const last = half(o.categories[o.categories.length - 1]!);
      left = Math.max(left, 8 + (rtl ? last : first));
      right = Math.min(right, W - 8 - (rtl ? first : last));
    }
    const top = gridTop + AXIS_FONT / 2;
    const bottom = H - gridBottom - catLabelH - LABEL_MARGIN;
    plot = { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  } else {
    const catW = catLabelW + LABEL_MARGIN;
    const lastHalf = (i: number) => measure(labels[i]![labels[i]!.length - 1] ?? "", AXIS_FONT) / 2;
    let left = 8 + (rtl ? lastHalf(0) : catW);
    let right = W - 8 - (rtl ? catW : lastHalf(0));
    if (rtl) left = Math.max(left, 8 + lastHalf(0));
    else right = Math.min(right, W - 8 - lastHalf(0));
    const top = gridTop + (scales[1] ? AXIS_FONT + LABEL_MARGIN : 0);
    const bottom = H - gridBottom - AXIS_FONT - LABEL_MARGIN;
    plot = { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  }

  const catLen = o.horizontal ? plot.height : plot.width;
  const band = o.boundaryGap ? catLen / n : catLen / Math.max(1, n - 1);
  const catPos = (j: number) => (o.boundaryGap ? band * (j + 0.5) : o.categories.length <= 1 ? catLen / 2 : band * j);
  const cat = o.horizontal
    ? (j: number) => plot.y + catPos(j) // first row at the top
    : (j: number) => (rtl ? plot.x + plot.width - catPos(j) : plot.x + catPos(j));

  const axes: Axis[] = scales.map((s, i) => ({
    scale: s,
    labels: labels[i]!,
    px: o.horizontal
      ? (v: number) => (rtl ? project(v, s.min, s.max, plot.x + plot.width, plot.x) : project(v, s.min, s.max, plot.x, plot.x + plot.width))
      : (v: number) => project(v, s.min, s.max, plot.y + plot.height, plot.y),
  }));

  // Split lines for the primary axis, dashed.
  const p0 = axes[0]!;
  for (const t of p0.scale.ticks) {
    const at = p0.px(t);
    marks.push(
      o.horizontal
        ? { kind: "line", x1: at, y1: plot.y, x2: at, y2: plot.y + plot.height, stroke: theme.border, dash: DASH }
        : { kind: "line", x1: plot.x, y1: at, x2: plot.x + plot.width, y2: at, stroke: theme.border, dash: DASH },
    );
  }
  // The category axis line, on zero when zero is in range.
  const zero = p0.scale.min <= 0 && p0.scale.max >= 0 ? p0.px(0) : o.horizontal ? (rtl ? plot.x + plot.width : plot.x) : plot.y + plot.height;
  marks.push(
    o.horizontal
      ? { kind: "line", x1: zero, y1: plot.y, x2: zero, y2: plot.y + plot.height, stroke: theme.border }
      : { kind: "line", x1: plot.x, y1: zero, x2: plot.x + plot.width, y2: zero, stroke: theme.border },
  );

  // Value labels.
  axes.forEach((a, i) => {
    a.scale.ticks.forEach((t, k) => {
      const text = a.labels[k]!;
      if (!o.horizontal) {
        const onLeft = (i === 0) !== rtl;
        marks.push({
          kind: "text",
          x: onLeft ? plot.x - LABEL_MARGIN : plot.x + plot.width + LABEL_MARGIN,
          y: a.px(t),
          text,
          anchor: onLeft ? "end" : "start",
          baseline: "middle",
          fill: muted,
          size: AXIS_FONT,
        });
      } else {
        marks.push({
          kind: "text",
          x: a.px(t),
          y: i === 0 ? plot.y + plot.height + LABEL_MARGIN + AXIS_FONT / 2 : plot.y - LABEL_MARGIN - AXIS_FONT / 2,
          text,
          anchor: "middle",
          baseline: "middle",
          fill: muted,
          size: AXIS_FONT,
        });
      }
    });
  });

  // Category labels.
  const stride = (() => {
    if (wrap) return 1;
    const room = o.horizontal ? AXIS_FONT + 4 : catLabelW + 8;
    return Math.max(1, Math.ceil(room / Math.max(1, band)));
  })();
  o.categories.forEach((c, j) => {
    if (j % stride) return;
    if (!o.horizontal) {
      const ls = lines[j]!;
      ls.forEach((line, k) =>
        marks.push({
          kind: "text",
          x: cat(j),
          y: plot.y + plot.height + LABEL_MARGIN + (wrap ? k * WRAP_LINE + WRAP_LINE / 2 : AXIS_FONT / 2),
          text: line,
          anchor: "middle",
          baseline: "middle",
          fill: muted,
          size: AXIS_FONT,
        }),
      );
    } else {
      marks.push({
        kind: "text",
        x: rtl ? plot.x + plot.width + LABEL_MARGIN : plot.x - LABEL_MARGIN,
        y: cat(j),
        text: c,
        anchor: rtl ? "start" : "end",
        baseline: "middle",
        fill: muted,
        size: AXIS_FONT,
      });
    }
  });

  return { plot, marks, cat, band, axes, horizontal: o.horizontal };
}

/** The legend's entries, shown when `spec.legend` says so (default: more than one). */
function legendScene(
  spec: AnalyticChartSpec,
  ctx: SceneContext,
  items: { key: string; label: string; color: string }[],
  show = spec.legend ?? items.length > 1,
  scroll = false,
): SceneLegend | undefined {
  if (!show) return undefined;
  return { items: items.map((i) => ({ ...i, hidden: ctx.hidden.has(i.key) })), scroll };
}

const fmtOrDash = (ctx: ChartContext, v: number | null, axis?: "primary" | "secondary") => (v === null ? "-" : ctx.format(v, axis));

/** The zoom slider under a cartesian chart. */
function zoomScene(spec: AnalyticChartSpec, ctx: SceneContext, plot: Box, key: string | undefined): SceneZoom {
  const n = spec.data.length;
  const box = { x: plot.x, y: ctx.height - 8 - 18, width: plot.width, height: 18 };
  const values = spec.data.map((r) => (key ? toNumber(r[key]) : null));
  const finite = values.filter((v): v is number => v !== null);
  const lo = Math.min(0, ...finite);
  const hi = Math.max(lo + 1, ...finite);
  const pts = values.map((v, i): [number, number] | null => {
    if (v === null) return null;
    const x = n <= 1 ? box.x + box.width / 2 : box.x + (box.width * i) / (n - 1);
    return [ctx.rtl ? box.x + box.x + box.width - x : x, project(v, lo, hi, box.y + box.height, box.y)];
  });
  const [i0, i1] = windowRange(n, ctx.window);
  return {
    ...box,
    start: ctx.window[0],
    end: ctx.window[1],
    shadow: linePath(pts),
    startLabel: textOf(spec.x ? spec.data[i0]?.[spec.x] : ""),
    endLabel: textOf(spec.x ? spec.data[i1]?.[spec.x] : ""),
    count: n,
  };
}

type SeriesKind = "bar" | "line" | "area";

/** Bar / line / area / combo. */
function cartesianScene(spec: AnalyticChartSpec, ctx: SceneContext, defaultKind: (i: number) => SeriesKind): ChartScene {
  const { theme } = ctx;
  const palette = theme.palette.length ? theme.palette : ["currentColor"];
  const all = seriesOf(spec).map((s, i) => ({
    ...s,
    draw: s.kind ?? defaultKind(i),
    color: s.color ?? palette[i % palette.length]!,
    lane: i,
  }));
  const visible = all.filter((s) => !ctx.hidden.has(s.key));
  const [i0, i1] = windowRange(spec.data.length, spec.zoom ? ctx.window : [0, 1]);
  const rows = spec.data.slice(i0, i1 + 1);
  const categories = rows.map((r) => textOf(spec.x ? r[spec.x] : ""));
  const stackOf = (s: (typeof all)[number]) => s.stack ?? (spec.stacked && s.draw !== "line" ? "total" : undefined);
  const secondary = all.some((s) => s.axis === "secondary");
  const horizontal = !!spec.horizontal;

  // Values, and where each stacked segment sits.
  const raw = visible.map((s) => rows.map((r) => toNumber(r[s.key])));
  const stacks = new Map<string, number[]>();
  visible.forEach((s, k) => {
    const id = stackOf(s);
    if (id !== undefined) stacks.set(`${s.axis ?? "primary"}:${id}`, [...(stacks.get(`${s.axis ?? "primary"}:${id}`) ?? []), k]);
  });
  const extent: ({ from: number; to: number } | null)[][] = raw.map((vals) => vals.map((v) => (v === null ? null : { from: 0, to: v })));
  for (const members of stacks.values()) {
    const stacked = stackValues(members.map((k) => raw[k]!));
    members.forEach((k, m) => (extent[k] = stacked[m]!));
  }
  const domain = (axis: "primary" | "secondary") => {
    let min = Infinity;
    let max = -Infinity;
    visible.forEach((s, k) => {
      if ((s.axis ?? "primary") !== axis) return;
      for (const e of extent[k]!) {
        if (!e) continue;
        min = Math.min(min, e.from, e.to);
        max = Math.max(max, e.from, e.to);
      }
    });
    return min === Infinity ? { min: 0, max: 1 } : { min, max };
  };
  const legendShown = spec.legend ?? (spec.series?.length ?? 0) > 1;
  const boundaryGap = all.some((s) => s.draw === "bar");
  const frame = cartesianFrameScene(ctx, {
    categories,
    domains: [
      { ...domain("primary"), format: (v) => ctx.format(v, "primary") },
      ...(secondary ? [{ ...domain("secondary"), format: (v: number) => ctx.format(v, "secondary") }] : []),
    ],
    horizontal,
    boundaryGap,
    legend: legendShown,
    zoom: !!spec.zoom,
  });
  const marks = frame.marks;
  const axisOf = (s: (typeof all)[number]) => frame.axes[s.axis === "secondary" && frame.axes[1] ? 1 : 0]!;

  // Bar columns: one per stack, one per unstacked bar series.
  const columnIds: string[] = [];
  const columnOf = new Map<number, number>();
  visible.forEach((s, k) => {
    if (s.draw !== "bar") return;
    const id = stackOf(s) !== undefined ? `s:${s.axis ?? "primary"}:${stackOf(s)}` : `u:${k}`;
    if (!columnIds.includes(id)) columnIds.push(id);
    columnOf.set(k, columnIds.indexOf(id));
  });
  const cols = columnLayout(frame.band, columnIds.length, { maxWidth: 48 });

  const points: ScenePoint[] = [];
  const tooltipFor = (j: number): SceneTooltip => ({
    title: categories[j],
    rows: visible.map((s, k) => ({ label: s.label, value: fmtOrDash(ctx, raw[k]![j]!, s.axis), color: s.color })),
  });

  // Areas first (under everything), then bars, then lines on top.
  const order = [...visible.keys()].sort((a, b) => {
    const rank = (k: number) => (visible[k]!.draw === "area" ? 0 : visible[k]!.draw === "bar" ? 1 : 2);
    return rank(a) - rank(b);
  });
  for (const k of order) {
    const s = visible[k]!;
    const axis = axisOf(s);
    const stack = stackOf(s);
    if (s.draw === "bar") {
      const c = columnOf.get(k)!;
      extent[k]!.forEach((e, j) => {
        if (!e || raw[k]![j] === null) return;
        const a = axis.px(e.from);
        const b = axis.px(e.to);
        // ECharts' inverse category axis mirrors the categories, not the bars
        // inside one: right to left, the first series still sits leftmost.
        const along = frame.cat(j) + cols.offsets[c]!;
        const box: Box = horizontal
          ? { x: Math.min(a, b), y: along, width: Math.abs(b - a), height: cols.width }
          : { x: along, y: Math.min(a, b), width: cols.width, height: Math.abs(b - a) };
        const up = e.to >= e.from;
        const r = 3;
        // Rounded at the value end, square at the base; stacked segments square, 1px apart.
        const radius: [number, number, number, number] = stack !== undefined
          ? [0, 0, 0, 0]
          : horizontal
            ? (up !== ctx.rtl ? [0, r, r, 0] : [r, 0, 0, r])
            : up ? [r, r, 0, 0] : [0, 0, r, r];
        const id = points.length;
        points.push({
          index: i0 + j,
          seriesKey: s.key,
          x: box.x + box.width / 2,
          y: horizontal ? box.y + box.height / 2 : box.y,
          ring: box,
          col: j,
          row: s.lane,
          label: `${categories[j]}, ${s.label}: ${fmtOrDash(ctx, raw[k]![j]!, s.axis)}`,
          tooltip: tooltipFor(j),
          selectable: true,
        });
        marks.push({
          kind: "path",
          d: roundedRectPath(box.x, box.y, box.width, box.height, radius),
          fill: s.color,
          ...(stack !== undefined ? { stroke: theme.background, strokeWidth: 1 } : {}),
          point: id,
        });
      });
      continue;
    }
    const at = (j: number, v: number): [number, number] =>
      horizontal ? [axis.px(v), frame.cat(j)] : [frame.cat(j), axis.px(v)];
    const tops = extent[k]!.map((e, j) => (e && raw[k]![j] !== null ? at(j, e.to) : null));
    if (s.draw === "area") {
      // Down to the stack below (or zero), so stacked areas sit on each other.
      let run: { top: [number, number]; base: [number, number] }[] = [];
      const flush = () => {
        if (run.length) {
          const d = `${linePath(run.map((p) => p.top))} L${run
            .slice()
            .reverse()
            .map((p) => `${r3(p.base[0])} ${r3(p.base[1])}`)
            .join(" L")} Z`;
          marks.push({ kind: "path", d, fill: s.color, opacity: stack !== undefined ? 0.6 : 0.15 });
        }
        run = [];
      };
      extent[k]!.forEach((e, j) => {
        const top = tops[j];
        if (!e || !top) return flush();
        const baseV = stack !== undefined ? e.from : Math.min(Math.max(0, axis.scale.min), axis.scale.max);
        run.push({ top, base: at(j, baseV) });
      });
      flush();
    }
    marks.push({ kind: "path", d: linePath(tops), fill: "none", stroke: s.color, strokeWidth: 2 });
    const showSymbol = spec.data.length <= 40;
    tops.forEach((p, j) => {
      if (!p) return;
      const id = points.length;
      points.push({
        index: i0 + j,
        seriesKey: s.key,
        x: p[0],
        y: p[1],
        ring: { x: p[0] - 5, y: p[1] - 5, width: 10, height: 10 },
        col: j,
        row: s.lane,
        label: `${categories[j]}, ${s.label}: ${fmtOrDash(ctx, raw[k]![j]!, s.axis)}`,
        tooltip: tooltipFor(j),
        selectable: true,
        emphasis: { kind: "circle", cx: p[0], cy: p[1], r: 4, fill: s.color, stroke: theme.background, strokeWidth: 1.5 },
      });
      if (showSymbol) marks.push({ kind: "circle", cx: p[0], cy: p[1], r: 3, fill: s.color, point: id });
    });
  }
  // Reading order for the keyboard: category by category, series in legend order.
  sortPoints(marks, points, (a, b) => a.col - b.col || a.row - b.row);

  return {
    marks,
    points,
    legend: legendScene(spec, ctx, all.map((s) => ({ key: s.key, label: s.label, color: s.color }))),
    slots: slotsFor(frame, categories, tooltipFor),
    zoom: spec.zoom ? zoomScene(spec, ctx, frame.plot, all[0]?.key) : undefined,
    navAxis: horizontal ? "y" : "x",
  };
}

function slotsFor(frame: Frame, categories: string[], tooltip: (j: number) => SceneTooltip): { axis: "x" | "y"; items: SceneSlot[] } {
  const { plot, band, horizontal } = frame;
  return {
    axis: horizontal ? "y" : "x",
    items: categories.map((_, j) => {
      const c = frame.cat(j);
      const from = c - band / 2;
      return {
        from: Math.min(from, from + band),
        to: Math.max(from, from + band),
        col: j,
        at: c,
        tooltip: tooltip(j),
        shadow: horizontal
          ? { x: plot.x, y: Math.max(plot.y, from), width: plot.width, height: Math.min(band, plot.y + plot.height - Math.max(plot.y, from)) }
          : { x: Math.max(plot.x, from), y: plot.y, width: Math.min(band, plot.x + plot.width - Math.max(plot.x, from)), height: plot.height },
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Waterfall and Pareto

function waterfallScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme } = ctx;
  const bars = waterfallBars(spec);
  const s = seriesOf(spec)[0];
  const [i0, i1] = windowRange(spec.data.length, spec.zoom ? ctx.window : [0, 1]);
  const rows = spec.data.slice(i0, i1 + 1);
  const shown = bars.slice(i0, i1 + 1);
  const categories = rows.map((r) => textOf(spec.x ? r[spec.x] : ""));
  let min = 0;
  let max = 0;
  for (const b of shown) {
    min = Math.min(min, b.base);
    max = Math.max(max, b.base + b.height);
  }
  const frame = cartesianFrameScene(ctx, {
    categories,
    domains: [{ min, max, format: (v) => ctx.format(v) }],
    horizontal: !!spec.horizontal,
    boundaryGap: true,
    legend: false,
    zoom: !!spec.zoom,
  });
  const colour = { up: theme.positive, down: theme.negative, total: theme.palette[0] ?? theme.foreground };
  const cols = columnLayout(frame.band, 1, { maxWidth: 48 });
  const axis = frame.axes[0]!;
  const tooltipFor = (j: number): SceneTooltip => {
    const b = shown[j]!;
    if (b.kind === "total") return { title: categories[j], rows: [{ label: ctx.t("analyticChart.total"), value: ctx.format(b.running), sep: ": " }] };
    const signed = (b.change ?? 0) > 0 ? `+${ctx.format(b.change ?? 0)}` : ctx.format(b.change ?? 0);
    return {
      title: categories[j],
      rows: [
        { label: ctx.t("analyticChart.change"), value: signed, sep: ": " },
        { label: ctx.t("analyticChart.runningTotal"), value: ctx.format(b.running), sep: ": " },
      ],
    };
  };
  const points: ScenePoint[] = [];
  shown.forEach((b, j) => {
    const a = axis.px(b.base);
    const e = axis.px(b.base + b.height);
    const along = frame.cat(j) + (frame.horizontal ? cols.offsets[0]! : ctx.rtl ? -cols.offsets[0]! - cols.width : cols.offsets[0]!);
    const box: Box = frame.horizontal
      ? { x: Math.min(a, e), y: along, width: Math.abs(e - a), height: cols.width }
      : { x: along, y: Math.min(a, e), width: cols.width, height: Math.abs(e - a) };
    const tip = tooltipFor(j);
    points.push({
      index: i0 + j,
      seriesKey: s?.key,
      x: box.x + box.width / 2,
      y: box.y,
      ring: box,
      col: j,
      row: 0,
      label: `${categories[j]}, ${tip.rows.map((r) => `${r.label}: ${r.value}`).join(", ")}`,
      tooltip: tip,
      selectable: true,
    });
    frame.marks.push({ kind: "path", d: roundedRectPath(box.x, box.y, box.width, box.height, 2), fill: colour[b.kind], point: j });
  });
  return { marks: frame.marks, points, slots: slotsFor(frame, categories, tooltipFor), navAxis: frame.horizontal ? "y" : "x", zoom: spec.zoom ? zoomScene(spec, ctx, frame.plot, s?.key) : undefined };
}

function paretoScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme } = ctx;
  const { rows, vitalCount } = paretoRows(spec);
  const s = seriesOf(spec)[0];
  const pct = percentFormatter(ctx);
  const axisPct = percentFormatter(ctx, 0);
  const threshold = spec.threshold ?? 0.8;
  const categories = rows.map((r) => r.label);
  const max = Math.max(0, ...rows.map((r) => r.value));
  const frame = cartesianFrameScene(ctx, {
    categories,
    domains: [
      { min: 0, max, format: (v) => ctx.format(v) },
      { min: 0, max: 1, fixed: [0, 1], format: axisPct },
    ],
    horizontal: false,
    boundaryGap: true,
    legend: false,
    zoom: false,
  });
  const colour = s?.color ?? theme.palette[0] ?? theme.foreground;
  const cols = columnLayout(frame.band, 1, { maxWidth: 48 });
  const [bars, share] = frame.axes as [Axis, Axis];
  const tooltipFor = (j: number): SceneTooltip => {
    const r = rows[j]!;
    return {
      title: r.label,
      rows: [
        { label: s?.label ?? "", value: ctx.format(r.value), sep: ": " },
        { label: ctx.t("analyticChart.cumulative"), value: pct(r.share), sep: ": " },
      ],
    };
  };
  const points: ScenePoint[] = [];
  rows.forEach((r, j) => {
    const top = bars.px(r.value);
    const base = bars.px(0);
    const box = { x: frame.cat(j) + (ctx.rtl ? -cols.offsets[0]! - cols.width : cols.offsets[0]!), y: top, width: cols.width, height: base - top };
    points.push({
      index: j,
      seriesKey: s?.key,
      x: box.x + box.width / 2,
      y: top,
      ring: box,
      col: j,
      row: 0,
      label: `${r.label}, ${s?.label ?? ""}: ${ctx.format(r.value)}, ${ctx.t("analyticChart.cumulative")}: ${pct(r.share)}`,
      tooltip: tooltipFor(j),
      selectable: true,
    });
    frame.marks.push({ kind: "path", d: roundedRectPath(box.x, box.y, box.width, box.height, [3, 3, 0, 0]), fill: colour, opacity: j < vitalCount ? 1 : 0.45, point: j });
  });
  const line = rows.map((r, j): [number, number] => [frame.cat(j), share.px(r.share)]);
  frame.marks.push({ kind: "path", d: linePath(line), fill: "none", stroke: theme.foreground, strokeWidth: 2 });
  for (const [x, y] of line) frame.marks.push({ kind: "circle", cx: x, cy: y, r: 3, fill: theme.foreground });
  // The threshold: a dashed rule across the plot, labelled at its start.
  const ty = share.px(threshold);
  const { plot } = frame;
  frame.marks.push({ kind: "line", x1: plot.x, y1: ty, x2: plot.x + plot.width, y2: ty, stroke: theme.muted, dash: DASH });
  frame.marks.push({
    kind: "text",
    x: ctx.rtl ? plot.x + plot.width - 5 : plot.x + 5,
    y: ty - 5,
    text: pct(threshold),
    anchor: ctx.rtl ? "end" : "start",
    baseline: "alphabetic",
    fill: theme.muted,
    size: AXIS_FONT,
  });
  return { marks: frame.marks, points, slots: slotsFor(frame, categories, tooltipFor), navAxis: "x" };
}

// ---------------------------------------------------------------------------
// Pie and donut

function pieScene(spec: AnalyticChartSpec, ctx: SceneContext, donut: boolean): ChartScene {
  const { theme, width: W, height: H, measure } = ctx;
  const s = seriesOf(spec)[0];
  const palette = theme.palette.length ? theme.palette : ["currentColor"];
  const names = spec.data.map((r, i) => textOf(spec.x ? r[spec.x] : i));
  const all = spec.data.map((r, i) => ({ name: names[i]!, value: s ? toNumber(r[s.key]) : null, color: palette[i % palette.length]!, index: i }));
  const shown = all.filter((d) => !ctx.hidden.has(d.name));
  const slices = toSlices(
    shown.map((d) => ({ label: d.name, value: d.value ?? 0 })),
    "label",
    "value",
    shown.map((d) => d.color),
  );
  const kept = shown.filter((d) => (d.value ?? 0) >= 0);
  const percents = percentsWithPrecision(kept.map((d) => d.value ?? 0), 2);
  const legend = legendScene(spec, ctx, all.map((d) => ({ key: d.name, label: d.name, color: d.color })), spec.legend ?? false, true);
  const r = Math.min(W, H) / 2;
  const outer = r * 0.78;
  const inner = donut ? r * 0.52 : 0;
  const cx = W / 2;
  const cy = H * (spec.legend ? 0.55 : 0.5);
  const marks: SceneMark[] = [];
  const points: ScenePoint[] = [];
  slices.forEach((sl, k) => {
    const d = kept[k]!;
    const tooltip: SceneTooltip = { rows: [{ label: d.name, value: ctx.format(sl.value), note: `(${percents[k]}%)`, sep: ": " }] };
    const mid = (sl.startAngle + sl.endAngle) / 2;
    const [px, py] = polarPoint(cx, cy, (outer + inner) / 2 || outer / 2, mid);
    points.push({
      index: d.index,
      seriesKey: s?.key,
      x: px,
      y: py,
      ring: { x: cx - outer - 4, y: cy - outer - 4, width: 2 * outer + 8, height: 2 * outer + 8 },
      col: k,
      row: 0,
      label: `${d.name}: ${ctx.format(sl.value)} (${percents[k]}%)`,
      tooltip,
      selectable: true,
      emphasis: { kind: "path", d: arcPath(cx, cy, outer + 4, inner, sl.startAngle, sl.endAngle), fill: sl.color, stroke: theme.background, strokeWidth: 2 },
    });
    marks.push({ kind: "path", d: arcPath(cx, cy, outer, inner, sl.startAngle, sl.endAngle), fill: sl.color, stroke: theme.background, strokeWidth: 2, point: k });
  });
  if (!spec.legend) {
    // Outside labels, each on a two-part leader line; pushed apart vertically
    // where two would print over each other.
    const labelled = slices
      .map((sl, k) => ({ sl, k, mid: (sl.startAngle + sl.endAngle) / 2 }))
      .filter((l) => l.sl.endAngle > l.sl.startAngle);
    for (const side of [1, -1]) {
      const group = labelled
        .filter((l) => (Math.sin((l.mid * Math.PI) / 180) >= 0 ? 1 : -1) === side)
        .map((l) => {
          const [x1, y1] = polarPoint(cx, cy, outer, l.mid);
          const [x2, y2] = polarPoint(cx, cy, outer + 15, l.mid);
          return { ...l, x1, y1, x2, y2, y: y2 };
        })
        .sort((a, b) => a.y - b.y);
      for (let k = 1; k < group.length; k++) group[k]!.y = Math.max(group[k]!.y, group[k - 1]!.y + 14);
      for (const g of group) {
        const x3 = g.x2 + side * 15;
        marks.push({ kind: "path", d: `M${r3(g.x1)} ${r3(g.y1)}L${r3(g.x2)} ${r3(g.y)}L${r3(x3)} ${r3(g.y)}`, fill: "none", stroke: theme.border });
        const room = side > 0 ? W - x3 - 5 : x3 - 5;
        marks.push({
          kind: "text",
          x: x3 + side * 5,
          y: g.y,
          text: truncateText(g.sl.label, Math.max(0, room), measure),
          anchor: side > 0 ? "start" : "end",
          baseline: "middle",
          fill: theme.foreground,
          size: AXIS_FONT,
        });
      }
    }
  }
  return { marks, points, legend, navAxis: "x" };
}

// ---------------------------------------------------------------------------
// Funnel, gauge, heatmap, scatter, treemap

function funnelScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme, width: W, height: H, rtl } = ctx;
  const s = seriesOf(spec)[0];
  const palette = theme.palette.length ? theme.palette : ["currentColor"];
  const data = spec.data.map((r, i) => ({ name: textOf(spec.x ? r[spec.x] : i), value: s ? toNumber(r[s.key]) : null, index: i }));
  const left = W * (rtl ? 0.36 : 0.04);
  const width = W * 0.6;
  const top = 8;
  const height = Math.max(0, H - 16);
  const gap = 2;
  const n = data.length;
  const stage = n ? (height - gap * (n - 1)) / n : 0;
  const max = Math.max(0, ...data.map((d) => d.value ?? 0));
  const size = (v: number | null) => {
    const k = max > 0 ? Math.max(0, Math.min(1, (v ?? 0) / max)) : 0;
    return width * (0.08 + k * 0.92);
  };
  const cx = left + width / 2;
  const marks: SceneMark[] = [];
  const points: ScenePoint[] = [];
  data.forEach((d, i) => {
    const y0 = top + i * (stage + gap);
    const y1 = y0 + stage;
    const w0 = size(d.value);
    const w1 = i + 1 < n ? size(data[i + 1]!.value) : size(0);
    const color = palette[i % palette.length]!;
    marks.push({
      kind: "path",
      d: `M${r3(cx - w0 / 2)} ${r3(y0)}L${r3(cx + w0 / 2)} ${r3(y0)}L${r3(cx + w1 / 2)} ${r3(y1)}L${r3(cx - w1 / 2)} ${r3(y1)}Z`,
      fill: color,
      stroke: theme.background,
      strokeWidth: 1,
      point: i,
    });
    const ym = (y0 + y1) / 2;
    const edge = rtl ? cx - (w0 + w1) / 4 : cx + (w0 + w1) / 4;
    const end = edge + (rtl ? -20 : 20);
    marks.push({ kind: "line", x1: edge, y1: ym, x2: end, y2: ym, stroke: theme.border });
    const value = d.value === null ? "" : ctx.format(d.value);
    marks.push({ kind: "text", x: end + (rtl ? -5 : 5), y: ym, text: `${d.name}  ${value}`, anchor: rtl ? "end" : "start", baseline: "middle", fill: theme.foreground, size: AXIS_FONT });
    points.push({
      index: d.index,
      seriesKey: s?.key,
      x: cx,
      y: ym,
      ring: { x: cx - Math.max(w0, w1) / 2, y: y0, width: Math.max(w0, w1), height: stage },
      col: i,
      row: 0,
      label: `${d.name}: ${value}`,
      tooltip: { rows: [{ label: d.name, value, sep: ": " }] },
      selectable: true,
    });
  });
  return { marks, points, navAxis: "y" };
}

function gaugeScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme, width: W, height: H } = ctx;
  const s = seriesOf(spec)[0];
  const value = (s ? toNumber(spec.data[0]?.[s.key]) : null) ?? 0;
  const max = spec.max ?? 100;
  const ring = 16;
  const base = Math.min(W, H) / 2;
  const r = base * 0.92;
  const cx = W / 2;
  const cy = H * 0.58;
  // ECharts' 210° → −30° (anticlockwise from 3 o'clock) is −120° → 120° here.
  const start = -120;
  const sweep = 240;
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const color = s?.color ?? theme.palette[0] ?? theme.foreground;
  const marks: SceneMark[] = [
    { kind: "path", d: strokeArcPath(cx, cy, r - ring / 2, start, start + sweep), fill: "none", stroke: theme.surface, strokeWidth: ring, cap: "round" },
  ];
  if (frac > 0) {
    marks.push({ kind: "path", d: strokeArcPath(cx, cy, r - ring / 2, start, start + sweep * frac), fill: "none", stroke: color, strokeWidth: ring, cap: "round", point: 0 });
  }
  if (spec.target !== undefined) {
    const at = max > 0 ? Math.max(0, Math.min(1, spec.target / max)) : 0;
    const tr = base * 0.96;
    const half = 0.006;
    marks.push({
      kind: "path",
      d: arcPath(cx, cy, tr, tr - (ring + 8), start + sweep * Math.max(0, at - half), start + sweep * Math.min(1, at + half)),
      fill: theme.foreground,
    });
  }
  const text = ctx.format(value);
  marks.push({ kind: "text", x: cx, y: cy, text, anchor: "middle", baseline: "middle", fill: theme.foreground, size: 28, weight: 600 });
  marks.push({ kind: "text", x: cx, y: cy + r * 0.38, text: s?.label ?? "", anchor: "middle", baseline: "middle", fill: theme.muted, size: 13 });
  const target = spec.target !== undefined ? `, ${ctx.t("analyticChart.target")} ${ctx.format(spec.target)}` : "";
  return {
    marks,
    points: [
      {
        index: 0,
        seriesKey: s?.key,
        x: cx,
        y: cy,
        ring: { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r },
        col: 0,
        row: 0,
        label: `${s?.label ?? ""}: ${text} / ${ctx.format(max)}${target}`,
        tooltip: null,
        selectable: true,
      },
    ],
    navAxis: "x",
  };
}

function heatmapScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme, width: W, height: H, measure, rtl } = ctx;
  const s = seriesOf(spec)[0];
  const xs = distinct(spec.data, spec.x);
  const ys = distinct(spec.data, spec.y);
  const values = spec.data.map((r) => (s ? toNumber(r[s.key]) : null));
  const finite = values.filter((v): v is number => v !== null);
  const min = finite.length ? Math.min(...finite) : 0;
  const rawMax = finite.length ? Math.max(...finite) : 1;
  const max = rawMax === min ? min + 1 : rawMax;
  const nx = Math.max(1, xs.length);
  const slot = Math.floor((W - 96) / nx) - 6;
  const wrap = slot >= 36 && xs.length <= 24;
  const xLines = xs.map((c) => (wrap ? wrapText(c, slot, measure) : [c]));
  const xLabelH = wrap ? Math.max(1, ...xLines.map((l) => l.length)) * WRAP_LINE : AXIS_FONT;
  const yLabelW = Math.max(0, ...ys.map((c) => measure(c, AXIS_FONT)));
  const left = 8 + (rtl ? 0 : yLabelW + LABEL_MARGIN);
  const right = W - 8 - (rtl ? yLabelW + LABEL_MARGIN : 0);
  const top = 12;
  const bottom = H - 44 - xLabelH - LABEL_MARGIN;
  const plot = { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  const bw = plot.width / nx;
  const bh = plot.height / Math.max(1, ys.length);
  const colX = (i: number) => (rtl ? plot.x + plot.width - (i + 1) * bw : plot.x + i * bw);
  const marks: SceneMark[] = [];
  const high = s?.color ?? theme.palette[0] ?? theme.foreground;
  // Axis lines (both are category axes), then labels.
  const yAxisX = rtl ? plot.x + plot.width : plot.x;
  marks.push({ kind: "line", x1: yAxisX, y1: plot.y, x2: yAxisX, y2: plot.y + plot.height, stroke: theme.border });
  marks.push({ kind: "line", x1: plot.x, y1: plot.y + plot.height, x2: plot.x + plot.width, y2: plot.y + plot.height, stroke: theme.border });
  ys.forEach((c, j) =>
    marks.push({
      kind: "text",
      x: rtl ? yAxisX + LABEL_MARGIN : yAxisX - LABEL_MARGIN,
      y: plot.y + (j + 0.5) * bh,
      text: c,
      anchor: rtl ? "start" : "end",
      baseline: "middle",
      fill: theme.muted,
      size: AXIS_FONT,
    }),
  );
  const stride = wrap ? 1 : Math.max(1, Math.ceil((Math.max(0, ...xs.map((c) => measure(c, AXIS_FONT))) + 8) / Math.max(1, bw)));
  xs.forEach((c, i) => {
    if (i % stride) return;
    xLines[i]!.forEach((line, k) =>
      marks.push({
        kind: "text",
        x: colX(i) + bw / 2,
        y: plot.y + plot.height + LABEL_MARGIN + (wrap ? k * WRAP_LINE + WRAP_LINE / 2 : AXIS_FONT / 2),
        text: line,
        anchor: "middle",
        baseline: "middle",
        fill: theme.muted,
        size: AXIS_FONT,
      }),
    );
  });
  const points: ScenePoint[] = [];
  spec.data.forEach((r, i) => {
    const v = values[i]!;
    if (v === null) return;
    const xi = xs.indexOf(textOf(spec.x ? r[spec.x] : ""));
    const yi = ys.indexOf(textOf(spec.y ? r[spec.y] : ""));
    const box = { x: colX(xi), y: plot.y + yi * bh, width: bw, height: bh };
    const id = points.length;
    const label = `${xs[xi] ?? ""} · ${ys[yi] ?? ""}`;
    marks.push({ kind: "rect", ...box, fill: mixColor(theme.surface, high, (v - min) / (max - min)), stroke: theme.background, strokeWidth: 2, point: id });
    points.push({
      index: i,
      seriesKey: s?.key,
      x: box.x + bw / 2,
      y: box.y + bh / 2,
      ring: box,
      col: xi,
      row: yi,
      label: `${label}: ${ctx.format(v)}`,
      tooltip: { rows: [{ label, value: ctx.format(v), sep: ": " }] },
      selectable: true,
      emphasis: { kind: "rect", x: box.x + 1, y: box.y + 1, width: Math.max(0, bw - 2), height: Math.max(0, bh - 2), fill: "none", stroke: theme.foreground, strokeWidth: 1 },
    });
  });
  // The colour scale's ends, labelled: a ramp with no numbers reads as decoration.
  const lo = ctx.format(min);
  const hi = ctx.format(max);
  const loW = measure(lo, AXIS_FONT);
  const hiW = measure(hi, AXIS_FONT);
  const total = loW + 8 + 120 + 8 + hiW;
  const rx = (W - total) / 2 + loW + 8;
  const ry = H - 26;
  const [startText, endText] = rtl ? [hi, lo] : [lo, hi];
  marks.push({ kind: "ramp", x: rx, y: ry, width: 120, height: 10, from: rtl ? high : theme.surface, to: rtl ? theme.surface : high });
  marks.push({ kind: "text", x: rx - 8, y: ry + 5, text: startText, anchor: "end", baseline: "middle", fill: theme.muted, size: AXIS_FONT });
  marks.push({ kind: "text", x: rx + 128, y: ry + 5, text: endText, anchor: "start", baseline: "middle", fill: theme.muted, size: AXIS_FONT });
  sortPoints(marks, points, (a, b) => a.row - b.row || a.col - b.col);
  return { marks, points, navAxis: "x" };
}

function scatterScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme, width: W, height: H, measure, rtl } = ctx;
  const palette = theme.palette.length ? theme.palette : ["currentColor"];
  const series = (spec.series?.length ? seriesOf(spec) : spec.y ? [{ key: spec.y, label: spec.y }] : []).map((s, i) => ({
    ...s,
    color: ("color" in s && s.color) || palette[i % palette.length]!,
    lane: i,
  }));
  const visible = series.filter((s) => !ctx.hidden.has(s.key));
  const xsOf = spec.data.map((r) => toNumber(spec.x ? r[spec.x] : null));
  const ysAll = visible.flatMap((s) => spec.data.map((r) => toNumber(r[s.key])));
  const fin = (vs: (number | null)[]) => vs.filter((v): v is number => v !== null);
  const xf = fin(xsOf);
  const yf = fin(ysAll);
  const xs = niceScale(xf.length ? Math.min(...xf) : 0, xf.length ? Math.max(...xf) : 1, { includeZero: false });
  const ys = niceScale(yf.length ? Math.min(...yf) : 0, yf.length ? Math.max(...yf) : 1, { includeZero: false });
  const xLabels = xs.ticks.map((v) => ctx.format(v));
  const yLabels = ys.ticks.map((v) => ctx.format(v));
  const yW = Math.max(0, ...yLabels.map((l) => measure(l, AXIS_FONT)));
  const lastHalf = measure(xLabels[xLabels.length - 1] ?? "", AXIS_FONT) / 2;
  const firstHalf = measure(xLabels[0] ?? "", AXIS_FONT) / 2;
  const legendShown = spec.legend ?? series.length > 1;
  const gridTop = series.length > 1 ? 36 : 24;
  const gridBottom = spec.x ? 28 : 8;
  let left = 8 + (rtl ? lastHalf : yW + LABEL_MARGIN);
  let right = W - 16 - (rtl ? yW + LABEL_MARGIN : lastHalf);
  left = Math.max(left, 8 + (rtl ? lastHalf : firstHalf));
  right = Math.min(right, W - 16 - (rtl ? firstHalf : 0));
  const top = gridTop + AXIS_FONT / 2;
  const bottom = H - gridBottom - AXIS_FONT - LABEL_MARGIN;
  const plot = { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  const px = (v: number) => (rtl ? project(v, xs.min, xs.max, plot.x + plot.width, plot.x) : project(v, xs.min, xs.max, plot.x, plot.x + plot.width));
  const py = (v: number) => project(v, ys.min, ys.max, plot.y + plot.height, plot.y);
  const marks: SceneMark[] = [];
  const yAxisX = rtl ? plot.x + plot.width : plot.x;
  for (const t of ys.ticks) marks.push({ kind: "line", x1: plot.x, y1: py(t), x2: plot.x + plot.width, y2: py(t), stroke: theme.border, dash: DASH });
  for (const t of xs.ticks) marks.push({ kind: "line", x1: px(t), y1: plot.y, x2: px(t), y2: plot.y + plot.height, stroke: theme.border, dash: DASH });
  marks.push({ kind: "line", x1: yAxisX, y1: plot.y, x2: yAxisX, y2: plot.y + plot.height, stroke: theme.border });
  marks.push({ kind: "line", x1: plot.x, y1: plot.y + plot.height, x2: plot.x + plot.width, y2: plot.y + plot.height, stroke: theme.border });
  ys.ticks.forEach((t, k) => {
    marks.push({ kind: "line", x1: yAxisX, y1: py(t), x2: yAxisX + (rtl ? 5 : -5), y2: py(t), stroke: theme.border });
    marks.push({ kind: "text", x: yAxisX + (rtl ? LABEL_MARGIN : -LABEL_MARGIN), y: py(t), text: yLabels[k]!, anchor: rtl ? "start" : "end", baseline: "middle", fill: theme.muted, size: AXIS_FONT });
  });
  xs.ticks.forEach((t, k) => {
    marks.push({ kind: "line", x1: px(t), y1: plot.y + plot.height, x2: px(t), y2: plot.y + plot.height + 5, stroke: theme.border });
    marks.push({ kind: "text", x: px(t), y: plot.y + plot.height + LABEL_MARGIN + AXIS_FONT / 2, text: xLabels[k]!, anchor: "middle", baseline: "middle", fill: theme.muted, size: AXIS_FONT });
  });
  if (spec.x) marks.push({ kind: "text", x: plot.x + plot.width / 2, y: plot.y + plot.height + 30 + AXIS_FONT / 2, text: spec.x, anchor: "middle", baseline: "middle", fill: theme.muted, size: AXIS_FONT });
  if (series.length === 1) marks.push({ kind: "text", x: yAxisX, y: plot.y - 15 - AXIS_FONT / 2, text: series[0]!.label, anchor: "middle", baseline: "middle", fill: theme.muted, size: AXIS_FONT });
  const points: ScenePoint[] = [];
  visible.forEach((s) => {
    spec.data.forEach((r, i) => {
      const xv = xsOf[i];
      const yv = toNumber(r[s.key]);
      if (xv === null || xv === undefined || yv === null) return;
      const cx = px(xv);
      const cy = py(yv);
      const id = points.length;
      points.push({
        index: i,
        seriesKey: s.key,
        x: cx,
        y: cy,
        ring: { x: cx - 7, y: cy - 7, width: 14, height: 14 },
        col: points.length,
        row: 0,
        label: `${s.label}, ${spec.x ?? ""}: ${ctx.format(xv)}, ${ctx.format(yv)}`,
        tooltip: { title: s.label, rows: [{ label: spec.x ?? "", value: ctx.format(xv), sep: ": " }, { value: ctx.format(yv) }] },
        selectable: true,
        emphasis: { kind: "circle", cx, cy, r: 6, fill: s.color, stroke: theme.background, strokeWidth: 1.5 },
      });
      marks.push({ kind: "circle", cx, cy, r: 4.5, fill: s.color, opacity: 0.8, point: id });
    });
  });
  return {
    marks,
    points,
    legend: legendScene(spec, ctx, series.map((s) => ({ key: s.key, label: s.label, color: s.color })), legendShown),
    navAxis: "x",
  };
}

function treemapScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const { theme, width: W, height: H, measure } = ctx;
  const s = seriesOf(spec)[0];
  const palette = theme.palette.length ? theme.palette : ["currentColor"];
  const values = spec.data.map((r) => (s ? toNumber(r[s.key]) : null));
  const total = values.reduce<number>((a, v) => a + Math.max(0, v ?? 0), 0);
  // The root's 2px border, half a gap inside it; tiles 2px apart, each with its own 2px edge.
  const tiles = squarify(values.map((v) => Math.max(0, v ?? 0)), { x: 1, y: 1, width: W - 2, height: H - 2 }, 2);
  const marks: SceneMark[] = [{ kind: "rect", x: 0, y: 0, width: W, height: H, fill: theme.background }];
  const points: ScenePoint[] = [];
  const order = tiles
    .map((t, i) => ({ t, i }))
    .filter((e): e is { t: Box; i: number } => e.t !== null)
    .sort((a, b) => (values[b.i] ?? 0) - (values[a.i] ?? 0) || a.i - b.i);
  for (const { t, i } of order) {
    const color = palette[i % palette.length]!;
    const inner = { x: t.x + 2, y: t.y + 2, width: Math.max(0, t.width - 4), height: Math.max(0, t.height - 4) };
    const name = textOf(spec.x ? spec.data[i]?.[spec.x] : i);
    const value = ctx.format(values[i] ?? 0);
    const id = points.length;
    marks.push({ kind: "rect", ...inner, fill: color, point: id });
    const share = total > 0 ? Math.max(0, values[i] ?? 0) / total : 0;
    if (share >= TREEMAP_LABEL_MIN_SHARE) {
      const room = Math.max(0, inner.width - 10);
      const ink = readableOn(color);
      const lines = [truncateText(name, room, measure), truncateText(value, room, measure)].filter(Boolean);
      const cy = inner.y + inner.height / 2;
      lines.forEach((line, k) =>
        marks.push({
          kind: "text",
          x: inner.x + inner.width / 2,
          y: cy + (k - (lines.length - 1) / 2) * 12,
          text: line,
          anchor: "middle",
          baseline: "middle",
          fill: ink,
          size: AXIS_FONT,
        }),
      );
    }
    points.push({
      index: i,
      seriesKey: s?.key,
      x: inner.x + inner.width / 2,
      y: inner.y + inner.height / 2,
      ring: inner,
      col: id,
      row: 0,
      label: `${name}: ${value}`,
      tooltip: { rows: [{ label: name, value, sep: ": " }] },
      selectable: true,
    });
  }
  return { marks, points, navAxis: "x" };
}

// ---------------------------------------------------------------------------
// The registry

let kinds: Map<string, SceneKind> | undefined;

/**
 * The built-ins, created on first use rather than at import: a module-scope
 * registration is a side effect every bundle keeps, chart or no chart.
 */
function registry(): Map<string, SceneKind> {
  if (kinds) return kinds;
  kinds = new Map();
  const add = (k: SceneKind) => kinds!.set(k.id, k);
  add({ id: "bar", scene: (sp, c) => cartesianScene(sp, c, () => "bar"), select: seriesSelect });
  add({ id: "line", scene: (sp, c) => cartesianScene(sp, c, () => "line"), select: seriesSelect });
  add({ id: "area", scene: (sp, c) => cartesianScene(sp, c, () => "area"), select: seriesSelect });
  add({ id: "combo", scene: (sp, c) => cartesianScene(sp, c, (i) => (i === 0 ? "bar" : "line")), select: seriesSelect });
  add({ id: "pie", scene: (sp, c) => pieScene(sp, c, false), select: firstSeriesSelect });
  add({ id: "donut", scene: (sp, c) => pieScene(sp, c, true), select: firstSeriesSelect });
  add({ id: "waterfall", scene: waterfallScene, table: waterfallTable, select: waterfallSelect });
  add({ id: "funnel", scene: funnelScene });
  add({ id: "gauge", scene: gaugeScene, table: gaugeTable, select: gaugeSelect });
  add({ id: "heatmap", scene: heatmapScene, table: heatmapTable });
  add({ id: "scatter", scene: scatterScene, select: seriesSelect });
  add({ id: "treemap", scene: treemapScene });
  add({ id: "pareto", scene: paretoScene, table: paretoTable, select: paretoSelect });
  return kinds;
}

/** Add a natively drawn chart type, or replace one: the built-ins come in through here too. */
export function registerSceneKind(kind: SceneKind): void {
  registry().set(kind.id, kind);
}

export function getSceneKind(id: string): SceneKind | undefined {
  return registry().get(id);
}

/** Every registered kind's id, in registration order. */
export function sceneKinds(): string[] {
  return [...registry().keys()];
}

/** The scene for a spec. Throws on an unregistered type, naming the ones that are. */
export function buildScene(spec: AnalyticChartSpec, ctx: SceneContext): ChartScene {
  const kind = getSceneKind(spec.type);
  if (!kind) throw new Error(`AnalyticChart: unknown type "${spec.type}". Registered: ${sceneKinds().join(", ")}.`);
  return kind.scene(spec, ctx);
}

/** The table view (and CSV) of a spec: its kind's own, else the x field and one column per series. */
export function sceneTable(spec: AnalyticChartSpec, ctx: ChartContext): ChartTable {
  const kind = getSceneKind(spec.type);
  return kind?.table ? kind.table(spec, ctx) : defaultTable(spec);
}

/** What selecting row `index` (of series `seriesKey`) means, by the natively drawn kind's rules. */
export function sceneSelectionAt(spec: AnalyticChartSpec, index: number, seriesKey?: string): ChartSelection | undefined {
  return selectionWith(getSceneKind(spec.type)?.select, spec, index, seriesKey);
}

/**
 * Points sorted into reading order, and every mark's `point` renumbered to
 * follow its point: marks are numbered as they are created, which is series
 * by series, while the keyboard walks category by category.
 */
export function sortPoints(marks: SceneMark[], points: ScenePoint[], by: (a: ScenePoint, b: ScenePoint) => number): void {
  const tagged = points.map((p, i) => ({ p, i }));
  tagged.sort((a, b) => by(a.p, b.p) || a.i - b.i);
  const moved = new Map(tagged.map((t, k) => [t.i, k]));
  tagged.forEach((t, k) => (points[k] = t.p));
  for (const m of marks) if ("point" in m && m.point !== undefined) m.point = moved.get(m.point);
}

// ---------------------------------------------------------------------------
// Chart: the simpler line / area / bar chart, in recharts' layout

/** What `Chart` draws on an axis: its own props, which are React's. */
export interface SimpleChartInput {
  type: "line" | "area" | "bar";
  data: Record<string, unknown>[];
  series: { key: string; label?: string; color?: string }[];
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
export function simpleChartScene(
  input: SimpleChartInput,
  ctx: { width: number; height: number; rtl: boolean; legendHeight?: number },
): ChartScene {
  const { width: W, height: H, rtl } = ctx;
  const M = 5;
  const YW = 60;
  const XH = 30;
  const LH = ctx.legendHeight ?? 21;
  const muted = "var(--zen-color-muted-fg)";
  const border = "var(--zen-color-border)";
  const series = input.series.map((s, i) => ({ key: s.key, label: s.label ?? s.key, color: s.color ?? CHART_PALETTE[i % CHART_PALETTE.length]!, lane: i }));
  const n = input.data.length;
  const values = series.map((s) => input.data.map((r) => toNumber(r?.[s.key])));
  const finite = values.flat().filter((v): v is number => v !== null);
  const ticks = fixedCountTicks(finite.length ? Math.min(...finite) : 0, finite.length ? Math.max(...finite) : 1, 5);
  const lo = ticks[0]!;
  const hi = ticks[ticks.length - 1]!;
  const plot = {
    x: rtl ? M : M + YW,
    y: M,
    width: Math.max(0, W - 2 * M - YW),
    height: Math.max(0, H - 2 * M - XH - LH),
  };
  const bar = input.type === "bar";
  const band = bar ? plot.width / Math.max(1, n) : plot.width / Math.max(1, n - 1);
  const along = (i: number) => (bar ? band * (i + 0.5) : n <= 1 ? plot.width / 2 : band * i);
  const x = (i: number) => (rtl ? plot.x + plot.width - along(i) : plot.x + along(i));
  const y = (v: number) => project(v, lo, hi, plot.y + plot.height, plot.y);
  const axisX = rtl ? plot.x + plot.width : plot.x;
  const out = rtl ? 1 : -1;
  const marks: SceneMark[] = [];
  // Grid: dashed, both ways.
  for (const t of ticks) marks.push({ kind: "line", x1: plot.x, y1: y(t), x2: plot.x + plot.width, y2: y(t), stroke: border, dash: "3 3" });
  const verticals = bar ? [plot.x, ...input.data.map((_, i) => x(i)), plot.x + plot.width] : input.data.map((_, i) => x(i));
  for (const v of verticals) marks.push({ kind: "line", x1: v, y1: plot.y, x2: v, y2: plot.y + plot.height, stroke: border, dash: "3 3" });

  const points: ScenePoint[] = [];
  const categories = input.data.map((r) => textOf(r?.[input.xKey]));
  const tooltipFor = (i: number): SceneTooltip => ({
    title: categories[i],
    rows: series.map((s, k) => ({ label: s.label, value: values[k]![i] === null ? "" : String(values[k]![i]), color: s.color, sep: " : ", tint: true })),
  });
  if (bar) {
    // recharts: 10% of the band each side, 4px between bars, whole-pixel widths.
    const inset = band * 0.1;
    const size = Math.max(0, Math.floor((band - 2 * inset - (series.length - 1) * 4) / Math.max(1, series.length)));
    series.forEach((s, k) => {
      values[k]!.forEach((v, i) => {
        if (v === null) return;
        // Right to left mirrors the categories, not the bars inside one (as
        // AnalyticChart's ECharts inverse axis does).
        const slot = inset + k * (size + 4);
        const bx = rtl ? plot.x + plot.width - band * (i + 1) + slot : plot.x + band * i + slot;
        const top = Math.min(y(v), y(Math.max(0, lo)));
        const box = { x: bx, y: top, width: size, height: Math.abs(y(v) - y(Math.max(0, lo))) };
        const id = points.length;
        points.push({
          index: i,
          seriesKey: s.key,
          x: bx + size / 2,
          y: top,
          ring: box,
          col: i,
          row: k,
          label: `${categories[i]}, ${s.label}: ${v}`,
          tooltip: tooltipFor(i),
          selectable: false,
        });
        marks.push({ kind: "rect", ...box, fill: s.color, stroke: s.color, point: id });
      });
    });
  } else {
    series.forEach((s, k) => {
      const pts = values[k]!.map((v, i): [number, number] | null => (v === null ? null : [x(i), y(v)]));
      // Monotone through each unbroken run; a gap lifts the pen.
      const runs: [number, number][][] = [[]];
      for (const p of pts) {
        if (p) runs[runs.length - 1]!.push(p);
        else if (runs[runs.length - 1]!.length) runs.push([]);
      }
      const ordered = runs.filter((r) => r.length).map((r) => (rtl ? r.slice().reverse() : r));
      const d = ordered.map(monotonePath).join("");
      if (input.type === "area") {
        const base = y(Math.max(0, lo));
        const fill = ordered
          .map((r) => `${monotonePath(r)}L${r3(r[r.length - 1]![0])} ${r3(base)}L${r3(r[0]![0])} ${r3(base)}Z`)
          .join("");
        marks.push({ kind: "path", d: fill, fill: s.color, opacity: 0.2 });
      }
      marks.push({ kind: "path", d, fill: "none", stroke: s.color, strokeWidth: 1 });
      pts.forEach((p, i) => {
        if (!p) return;
        const id = points.length;
        points.push({
          index: i,
          seriesKey: s.key,
          x: p[0],
          y: p[1],
          ring: { x: p[0] - 5, y: p[1] - 5, width: 10, height: 10 },
          col: i,
          row: k,
          label: `${categories[i]}, ${s.label}: ${values[k]![i]}`,
          tooltip: tooltipFor(i),
          selectable: false,
          emphasis: { kind: "circle", cx: p[0], cy: p[1], r: 4, fill: s.color, stroke: "var(--zen-color-background)", strokeWidth: 2 },
        });
        if (input.type === "line") marks.push({ kind: "circle", cx: p[0], cy: p[1], r: 3, fill: s.color, stroke: s.color, point: id });
      });
    });
  }
  // Axes over the series, as recharts draws them: lines, 6px ticks, labels.
  const base = plot.y + plot.height;
  marks.push({ kind: "line", x1: plot.x, y1: base, x2: plot.x + plot.width, y2: base, stroke: muted });
  input.data.forEach((_, i) => {
    marks.push({ kind: "line", x1: x(i), y1: base, x2: x(i), y2: base + 6, stroke: muted });
    marks.push({ kind: "text", x: x(i), y: base + 6 + 2 + 6, text: categories[i]!, anchor: "middle", baseline: "middle", fill: muted, size: 12 });
  });
  marks.push({ kind: "line", x1: axisX, y1: plot.y, x2: axisX, y2: base, stroke: muted });
  for (const t of ticks) {
    marks.push({ kind: "line", x1: axisX + out * 6, y1: y(t), x2: axisX, y2: y(t), stroke: muted });
    marks.push({ kind: "text", x: axisX + out * 9, y: y(t), text: String(t), anchor: rtl ? "start" : "end", baseline: "middle", fill: muted, size: 12 });
  }
  sortPoints(marks, points, (p, q) => p.col - q.col || p.row - q.row);
  return {
    marks,
    points,
    legend: {
      items: series.map((s) => ({ key: s.key, label: s.label, color: s.color, hidden: false })).sort((a, b) => a.label.localeCompare(b.label)),
      placement: "bottom",
      toggle: false,
      icon: bar ? "rect" : "line",
    },
    slots: {
      axis: "x",
      cursor: bar ? "shadow" : "line",
      items: input.data.map((_, i) => {
        const c = x(i);
        const from = c - band / 2;
        return {
          from,
          to: from + band,
          col: i,
          at: c,
          tooltip: tooltipFor(i),
          shadow: { x: Math.max(plot.x, from), y: plot.y, width: Math.min(band, plot.x + plot.width - Math.max(plot.x, from)), height: plot.height },
        };
      }),
    },
    navAxis: "x",
  };
}

/**
 * `Chart`'s pie and donut, as recharts lays out React's: centred in a 5px
 * margin, the outer radius 80% of the half-side, a donut's hole 55% of it,
 * from 12 o'clock clockwise (core/chart's `toSlices`), slices outlined in the
 * background colour. `slices` are already computed, so the legend and the
 * screen-reader table beside it share them.
 */
export function simplePieScene(
  slices: readonly { label: string; value: number; percent: number; color: string; startAngle: number; endAngle: number }[],
  ctx: { width: number; height: number; donut: boolean },
): ChartScene {
  const M = 5;
  const cx = ctx.width / 2;
  const cy = ctx.height / 2;
  const half = Math.max(0, Math.min(ctx.width - 2 * M, ctx.height - 2 * M) / 2);
  const outer = half * 0.8;
  const inner = ctx.donut ? half * 0.55 : 0;
  const marks: SceneMark[] = [];
  const points: ScenePoint[] = [];
  slices.forEach((s, i) => {
    const d = arcPath(cx, cy, outer, inner, s.startAngle, s.endAngle);
    if (!d) return;
    const [px, py] = polarPoint(cx, cy, (outer + inner) / 2, (s.startAngle + s.endAngle) / 2);
    const id = points.length;
    points.push({
      index: i,
      x: px,
      y: py,
      ring: { x: cx - outer, y: cy - outer, width: 2 * outer, height: 2 * outer },
      col: id,
      row: 0,
      label: `${s.label}: ${s.value}`,
      tooltip: { rows: [{ label: s.label, value: String(s.value), sep: " : " }] },
      selectable: false,
      emphasis: { kind: "path", d, fill: s.color, stroke: "var(--zen-color-foreground)", strokeWidth: 2 },
    });
    marks.push({ kind: "path", d, fill: s.color, stroke: "var(--zen-color-background)", point: id });
  });
  return { marks, points, navAxis: "x" };
}

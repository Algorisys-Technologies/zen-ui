/**
 * Chart scene contract — core/chart-scene.ts, the layout the Angular binding
 * draws its charts from as native SVG (no chart library).
 *
 * The geometry is ECharts' defaults for AnalyticChart and recharts' for Chart,
 * re-implemented, so the numbers here are the ones measured off React's built
 * demo (where React draws with those libraries): nice ticks, bar gaps, the
 * funnel's and the gauge's proportions, the squarified treemap. A change that
 * moves one of them moves the Angular charts away from React's.
 *
 *   bun run check:chart-scene
 */
import {
  approxMeasure,
  buildScene,
  columnLayout,
  fixedCountTicks,
  getSceneKind,
  mixColor,
  monotonePath,
  niceNumber,
  niceScale,
  percentsWithPrecision,
  registerSceneKind,
  roundedRectPath,
  sceneKinds,
  sceneSelectionAt,
  sceneTable,
  simpleChartScene,
  simplePieScene,
  sortPoints,
  squarify,
  stackValues,
  truncateText,
  wrapText,
  type SceneContext,
  type SceneMark,
  type ScenePoint,
} from "../packages/core/src/chart-scene";
import * as model from "../packages/core/src/analytic-chart-model";
import { makeFormatter, type AnalyticChartSpec } from "../packages/core/src/analytic-chart-model";
import * as echartsSide from "../packages/core/src/analytic-chart";
import { toSlices } from "../packages/core/src/chart";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(64)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const near = (got: number, want: number, name: string, eps = 0.01) => {
  n++;
  const ok = Math.abs(got - want) <= eps;
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(64)} ${ok ? "" : `got=${got} want=${want}`}`);
};
const r2 = (v: number) => Math.round(v * 100) / 100;

const theme = {
  palette: ["#p1", "#p2", "#p3"],
  foreground: "#fg",
  muted: "#mu",
  border: "#bd",
  background: "#bg",
  surface: "#sf",
  positive: "#pos",
  negative: "#neg",
  fontFamily: "x",
};
const ctx = (width: number, height: number, over: Partial<SceneContext> = {}): SceneContext => ({
  theme,
  format: makeFormatter("compact"),
  rtl: false,
  t: (k) => k,
  width,
  height,
  measure: approxMeasure,
  hidden: new Set(),
  window: [0, 1],
  ...over,
});
const withPoint = (marks: SceneMark[]) => marks.filter((m) => "point" in m && m.point !== undefined);
const texts = (marks: SceneMark[]) => marks.flatMap((m) => (m.kind === "text" ? [m.text] : []));

console.log("\nscales and ticks");
t([niceNumber(0.3, true), niceNumber(1.7, true), niceNumber(4, true), niceNumber(7.2, true)], [0.3, 2, 5, 10], "niceNumber rounds onto the 1-2-3-5 ladder (ECharts')");
t(niceScale(0, 1610000, { splits: 5, includeZero: true }).ticks, [0, 300000, 600000, 900000, 1200000, 1500000, 1800000], "combo revenue axis: 0..1.8M by 300K (React demo)");
t(niceScale(0, 8425000, { splits: 5, includeZero: true }).ticks, [0, 2e6, 4e6, 6e6, 8e6, 1e7], "waterfall axis: 0..10M by 2M (React demo)");
t(niceScale(-3, 7, { splits: 5, includeZero: true }).ticks, [-4, -2, 0, 2, 4, 6, 8], "a negative minimum gets a nice floor");
t([niceScale(0.2, 0.9, { fixed: [0, 1] }).min, niceScale(0.2, 0.9, { fixed: [0, 1] }).max], [0, 1], "a fixed domain keeps its ends (Pareto's 0–100%)");
t(fixedCountTicks(3800, 6100, 5), [0, 2000, 4000, 6000, 8000], "Chart's axis: recharts' five ticks from zero (React demo)");
t(fixedCountTicks(0, 1, 5), [0, 0.25, 0.5, 0.75, 1], "fixedCountTicks keeps exactly five");

console.log("\nlayout helpers");
const col = columnLayout(100, 2, {});
near(col.width, 34.76, "two columns in a 100px band: ECharts' 20% gap, 10% bar gap");
near(col.offsets[1]! - col.offsets[0]! - col.width, col.width * 0.1, "bars 10% of a bar apart");
t(columnLayout(400, 1, { maxWidth: 48 }).width, 48, "barMaxWidth caps a lone bar at 48px");
t(
  stackValues([
    [1, -2, 3],
    [2, -1, null],
  ]),
  [
    [{ from: 0, to: 1 }, { from: 0, to: -2 }, { from: 0, to: 3 }],
    [{ from: 1, to: 3 }, { from: -2, to: -3 }, null],
  ],
  "stacks positives up and negatives down, separately; a gap stays a gap",
);
t(percentsWithPrecision([1, 1, 1], 2), [33.34, 33.33, 33.33], "percents sum to 100 (largest remainder, ECharts')");
t(percentsWithPrecision([0, 0], 2), [0, 0], "an all-zero series is zero, never NaN");
t(monotonePath([[0, 0], [10, 10], [20, 0]]), "M0 0C3.333 5 6.667 10 10 10C13.333 10 16.667 5 20 0", "monotone curve: a peak stays a peak (no overshoot)");
t(roundedRectPath(0, 0, 10, 20, 3).startsWith("M3 0L7 0A3 3"), true, "rounded rect starts after the corner");
t(mixColor("#000000", "#ffffff", 0.5), "rgb(128,128,128)", "mixColor blends in RGB (the heatmap ramp)");
t(wrapText("Waiting for crane", 60, approxMeasure, 12), ["Waiting", "for crane"], "category labels wrap at word breaks");
t(truncateText("Waiting for crane", 50, approxMeasure, 12), "Waitin…", "and truncate with an ellipsis where they cannot");
const tiles = squarify([6, 6, 4, 3, 2, 2, 1], { x: 0, y: 0, width: 600, height: 400 }, 0);
t(tiles.slice(0, 2).map((b) => [b!.x, b!.y, b!.width, b!.height]), [[0, 0, 300, 200], [0, 200, 300, 200]], "squarify: Bruls et al.'s worked example, first column");
near(tiles.reduce((s, b) => s + (b ? b.width * b.height : 0), 0), 600 * 400, "squarify fills the box exactly", 0.5);

console.log("\ncartesian kinds");
const MONTHS = [
  { month: "Apr", revenue: 1240000, cost: 870000, margin: 0.298 },
  { month: "May", revenue: 1385000, cost: 952000, margin: 0.313 },
  { month: "Jun", revenue: 1190000, cost: 861000, margin: 0.276 },
];
const combo: AnalyticChartSpec = {
  type: "combo",
  data: MONTHS,
  x: "month",
  series: [
    { key: "revenue", label: "Revenue" },
    { key: "cost", label: "Cost", kind: "bar" },
    { key: "margin", label: "Margin", kind: "line", axis: "secondary" },
  ],
};
const cs = buildScene(combo, ctx(700, 320));
t(withPoint(cs.marks).length, 9, "combo: 6 bars + 3 line points, each a point");
t(cs.points.map((p) => `${p.col}:${p.seriesKey}`).slice(0, 4), ["0:revenue", "0:cost", "0:margin", "1:revenue"], "points in reading order: category, then series");
t(
  withPoint(cs.marks).every((m) => cs.points[(m as { point: number }).point]!.seriesKey !== undefined),
  true,
  "every mark's point index names a point",
);
t(cs.legend?.items.map((i) => i.label), ["Revenue", "Cost", "Margin"], "legend in series order");
t(cs.slots?.items.length, 3, "one axis slot per category");
t(texts(cs.marks).slice(0, 6), ["0", "300K", "600K", "900K", "1.2M", "1.5M"], "primary axis: nice ticks, compact");
const hidden = buildScene(combo, ctx(700, 320, { hidden: new Set(["cost"]) }));
t(withPoint(hidden.marks).length, 6, "a series switched off in the legend is not drawn");
t(hidden.legend?.items.find((i) => i.key === "cost")?.hidden, true, "…and its legend entry says so");
const ltr = buildScene({ ...combo, type: "bar" }, ctx(700, 320));
const rtl = buildScene({ ...combo, type: "bar" }, ctx(700, 320, { rtl: true }));
t(rtl.points[0]!.x > rtl.points[rtl.points.length - 1]!.x, true, "right to left: the first category on the right");
// Measured on React's demo: ECharts' inverse axis mirrors the categories, not
// the bars inside one (Revenue stays left of Cost right to left).
const pair = { ...combo, type: "bar", series: combo.series!.slice(0, 2) };
const at = (sc: ReturnType<typeof buildScene>, index: number, key: string) => sc.points.find((p) => p.index === index && p.seriesKey === key)!.x;
const pl = buildScene(pair, ctx(700, 320));
const pr = buildScene(pair, ctx(700, 320, { rtl: true }));
near((at(pr, 0, "revenue") + at(pr, 0, "cost")) / 2 + (at(pl, 0, "revenue") + at(pl, 0, "cost")) / 2, 700, "…categories mirrored about the centre", 20);
t(at(pr, 0, "revenue") < at(pr, 0, "cost"), true, "…the bars inside one keep series order, left to right");
const horiz = buildScene({ ...combo, type: "bar", horizontal: true, stacked: true }, ctx(700, 320));
t(horiz.slots?.axis, "y", "horizontal: slots along y");
t(horiz.navAxis, "y", "…and the keyboard walks along y");

console.log("\nwaterfall, Pareto");
const wf = buildScene(
  {
    type: "waterfall",
    data: [
      { line: "Revenue", amount: 8425000 },
      { line: "Cost of goods", amount: -5190000 },
      { line: "Gross profit", total: true },
    ],
    x: "line",
    series: [{ key: "amount" }],
    total: "total",
  },
  ctx(700, 360),
);
t(withPoint(wf.marks).map((m) => (m as { fill: string }).fill), ["#pos", "#neg", "#p1"], "rises positive, falls negative, totals the palette");
const pareto = buildScene(
  {
    type: "pareto",
    data: [
      { cause: "a", minutes: 10 },
      { cause: "b", minutes: 60 },
      { cause: "c", minutes: 30 },
    ],
    x: "cause",
    series: [{ key: "minutes" }],
  },
  ctx(700, 320),
);
t(pareto.points.filter((p) => p.seriesKey === "minutes").map((p) => p.label.split(",")[0]), ["b", "c", "a"], "Pareto sorts largest first");
const paretoSpec = { type: "pareto", data: [{ cause: "a", minutes: 10 }, { cause: "b", minutes: 60 }], x: "cause", series: [{ key: "minutes" }] };
t(sceneSelectionAt(paretoSpec, 0)?.row, { cause: "b", minutes: 60 }, "…and its first bar selects the original row");
t(sceneSelectionAt({ type: "pareto", data: [{ cause: "a", minutes: 10 }], x: "cause", series: [{ key: "minutes" }] }, 0)?.row, { cause: "a", minutes: 10 }, "Pareto selection is the original row");

console.log("\npie, funnel, gauge, heatmap, treemap, scatter");
const pie = buildScene({ type: "pie", data: [{ k: "A", v: 1 }, { k: "B", v: 3 }], x: "k", series: [{ key: "v" }] }, ctx(400, 300));
t(withPoint(pie.marks).map((m) => (m as { d: string }).d.split(" ").slice(0, 6).join(" ")), ["M 200 150 L 200 33", "M 200 150 L 317 150"], "pie from 12 o'clock, clockwise; 25% ends at 3 o'clock");
const donut = buildScene({ type: "donut", data: [{ k: "A", v: 1 }], x: "k", series: [{ key: "v" }] }, ctx(400, 300));
t(withPoint(donut.marks).length, 1, "a one-slice donut is still drawn (a full ring)");
const PIPE = [
  { stage: "Leads", count: 1240 },
  { stage: "Qualified", count: 610 },
  { stage: "Quotation", count: 288 },
  { stage: "Negotiation", count: 134 },
  { stage: "Won", count: 71 },
];
const funnel = buildScene({ type: "funnel", data: PIPE, x: "stage", series: [{ key: "count" }] }, ctx(600, 280));
const top = (withPoint(funnel.marks)[0] as { d: string }).d;
t(top, "M24 8L384 8L299.865 59.2L108.135 59.2Z", "funnel: 4% left, 36% right, 8px top; the widest stage fills it");
t(withPoint(funnel.marks).length, 5, "funnel keeps every stage, in the caller's order");
const gauge = buildScene({ type: "gauge", data: [{ a: 7.8 }], series: [{ key: "a" }], max: 10, target: 9 }, ctx(300, 280));
const ring = gauge.marks[0] as { d: string; strokeWidth: number };
t(ring.strokeWidth, 16, "gauge ring 16px");
t(ring.d.includes("A120.8 120.8"), true, "gauge radius 0.92 of the half-side, less half the ring (128.8 - 8)");
const value = gauge.marks.find((m) => m.kind === "text" && m.size === 28) as { y: number; text: string };
near(value.y, 162.4, "gauge centre at 58% of the height");
t(value.text, "7.8", "gauge prints its value in the middle");
t(gauge.marks.some((m) => m.kind === "path" && m.fill === "#fg"), true, "the target is a mark across the ring");
const heat = buildScene(
  {
    type: "heatmap",
    data: [
      { m: "Apr", w: "Pune", u: 0 },
      { m: "May", w: "Pune", u: 10 },
    ],
    x: "m",
    y: "w",
    series: [{ key: "u" }],
  },
  ctx(600, 300),
);
t(withPoint(heat.marks).map((m) => (m as { fill: string }).fill), ["color-mix(in srgb, #p1 0%, #sf)", "color-mix(in srgb, #p1 100%, #sf)"], "heatmap cells run from the surface to the palette colour");
const heatRgb = buildScene(
  { type: "heatmap", data: [{ m: "A", w: "P", u: 0 }, { m: "B", w: "P", u: 5 }, { m: "C", w: "P", u: 10 }], x: "m", y: "w", series: [{ key: "u" }] },
  ctx(600, 300, { theme: { ...theme, palette: ["rgb(0, 0, 200)"], surface: "rgb(200, 200, 200)" } }),
);
t(withPoint(heatRgb.marks).map((m) => (m as { fill: string }).fill)[1], "rgb(100,100,200)", "…mixed in RGB where the colours parse (ECharts' visualMap)");
t(heat.marks.some((m) => m.kind === "ramp"), true, "…with ECharts' visualMap ramp under them");
const tree = buildScene({ type: "treemap", data: [{ k: "A", v: 6 }, { k: "B", v: 3 }, { k: "C", v: 1 }], x: "k", series: [{ key: "v" }] }, ctx(400, 300));
const tr = withPoint(tree.marks) as { x: number; y: number; width: number; height: number }[];
t(tr.map((b) => [r2(b.x), r2(b.y)]), [[4, 4], [242.8, 4], [242.8, 227.5]], "treemap tiles: squarified, 2px gaps inside a 2px inset");
near(tr[0]!.width / (tr[0]!.width + tr[1]!.width), 0.6, "…areas to value", 0.02);
const sc = buildScene({ type: "scatter", data: [{ p: 100, q: 5 }, { p: 900, q: 50 }], x: "p", series: [{ key: "q" }] }, ctx(500, 300));
t(sc.points[0]!.x < sc.points[1]!.x && sc.points[0]!.y > sc.points[1]!.y, true, "scatter: x and y both value axes");

console.log("\nChart (recharts' layout)");
const DATA = [
  { month: "Jan", spend: 4200, budget: 5000 },
  { month: "Feb", spend: 3800, budget: 5000 },
];
const simple = simpleChartScene({ type: "bar", data: DATA, series: [{ key: "spend" }, { key: "budget" }], xKey: "month" }, { width: 600, height: 279, rtl: false, legendHeight: 0 });
const bars = withPoint(simple.marks) as { x: number; width: number; height: number; point: number }[];
const byPoint = (i: number) => bars.find((b) => b.point === i)!;
near(byPoint(1).x - byPoint(0).x - byPoint(0).width, 4, "Chart bars 4px apart (recharts' barGap)");
t(byPoint(0).width, 104, "…whole-pixel widths, 10% of the band each side");
near(byPoint(0).height, (239 * 4200) / 6000, "heights to the 0..6000 scale (plot 239px)");
t(texts(simple.marks).filter((s) => /^\d+$/.test(s)), ["0", "1500", "3000", "4500", "6000"], "five ticks from zero");
t(simple.legend?.items.map((i) => i.key), ["budget", "spend"], "legend by name, as recharts orders it");
t(simple.legend?.placement, "bottom", "legend underneath");
const simpleRtl = simpleChartScene({ type: "bar", data: DATA, series: [{ key: "spend" }, { key: "budget" }], xKey: "month" }, { width: 600, height: 279, rtl: true, legendHeight: 0 });
const sx = (index: number, key: string) => simpleRtl.points.find((p) => p.index === index && p.seriesKey === key)!.x;
t(sx(0, "spend") > sx(1, "spend") && sx(0, "spend") < sx(0, "budget"), true, "Chart right to left: categories mirror, series order inside one does not");
const slices = toSlices([{ a: "x", n: 1 }, { a: "y", n: 1 }], "a", "n");
const sp = simplePieScene(slices, { width: 400, height: 272, donut: true });
t((withPoint(sp.marks)[0] as { d: string }).d.startsWith("M 200 31.2 A 104.8"), true, "Chart pie: outer radius 80% of the half-side, from 12 o'clock");

console.log("\nregistry");
t(sceneKinds(), ["bar", "line", "area", "combo", "pie", "donut", "waterfall", "funnel", "gauge", "heatmap", "scatter", "treemap", "pareto"], "the thirteen built-ins, in order");
registerSceneKind({ id: "dots", scene: () => ({ marks: [], points: [], navAxis: "x" }) });
t(getSceneKind("dots")?.id, "dots", "registerSceneKind adds a kind");
t(sceneTable({ type: "dots", data: [{ x: "a", v: 1 }], x: "x", series: [{ key: "v" }] }, ctx(1, 1)).rows[0]!.cells, ["a", 1], "a kind without a table gets the default one");
let threw = "";
try {
  buildScene({ type: "nope", data: [] }, ctx(1, 1));
} catch (e) {
  threw = (e as Error).message;
}
t(threw.includes('unknown type "nope"') && threw.includes("bar"), true, "an unknown type throws, naming the registered ones");
const pts: ScenePoint[] = [
  { index: 0, x: 0, y: 0, ring: { x: 0, y: 0, width: 0, height: 0 }, col: 1, row: 0, label: "b", tooltip: null, selectable: false },
  { index: 1, x: 0, y: 0, ring: { x: 0, y: 0, width: 0, height: 0 }, col: 0, row: 0, label: "a", tooltip: null, selectable: false },
];
const mk: SceneMark[] = [{ kind: "circle", cx: 0, cy: 0, r: 1, fill: "", point: 0 }];
sortPoints(mk, pts, (a, b) => a.col - b.col);
t([pts.map((p) => p.label), (mk[0] as { point: number }).point], [["a", "b"], 1], "sortPoints reorders points and renumbers their marks");


// analytic-chart-model.ts repeats the runtime helpers of analytic-chart.ts
// (which the four ECharts bindings use and which cannot be imported without
// its ECharts registrations). Run both on the same specs: any difference is a
// native chart that disagrees with React's about the same data.
// The two declarations of each type must be the same type: a field added to
// one and not the other fails `bun run check:types` here. Identity, not mutual
// assignability, which an extra OPTIONAL field passes.
type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const sameTypes: [
  Same<model.ChartRow, echartsSide.ChartRow>,
  Same<model.ValueFormat, echartsSide.ValueFormat>,
  Same<model.AnalyticSeries, echartsSide.AnalyticSeries>,
  Same<model.AnalyticChartSpec, echartsSide.AnalyticChartSpec>,
  Same<model.ChartTheme, echartsSide.ChartTheme>,
  Same<model.ChartContext, echartsSide.ChartContext>,
  Same<model.ChartSelection, echartsSide.ChartSelection>,
  Same<model.ChartTable, echartsSide.ChartTable>,
] = [true, true, true, true, true, true, true, true];
void sameTypes;
console.log("\nagrees with analytic-chart.ts (the ECharts bindings' copy)");
const rows = [
  { m: "Jan", a: 120, b: "80", c: null, tot: false, k: "x", v: 3 },
  { m: "Feb", a: -40, b: 95.5, c: 7, tot: false, k: "y", v: 9 },
  { m: "=Mar", a: 60, b: "", c: 2, tot: true, k: "x", v: 1 },
  { m: 'Apr, "q"', a: 0, b: 30, c: 11, tot: false, k: "z", v: 12 },
  { m: "May", a: 15, b: 15, c: 0, tot: true, k: "y", v: 0 },
  { m: "-Jun", a: 5, b: 1, c: 4, tot: false, k: "z", v: 2 },
];
const two = [{ key: "a", label: "Alpha" }, { key: "b", axis: "secondary" as const }];
const fixtures: AnalyticChartSpec[] = [
  ...["bar", "line", "area", "combo", "scatter"].map((type) => ({ type, data: rows, x: "m", series: two })),
  { type: "bar", data: rows, x: "m", series: two, stacked: true, horizontal: true },
  ...["pie", "donut", "funnel", "treemap", "gauge"].map((type) => ({ type, data: rows, x: "m", series: [{ key: "a" }] })),
  { type: "gauge", data: rows, x: "m", series: [{ key: "c" }], max: 20, target: 15 },
  { type: "gauge", data: [], series: [{ key: "a" }] },
  { type: "waterfall", data: rows, x: "m", series: [{ key: "a" }], total: "tot" },
  { type: "waterfall", data: rows, x: "m", series: [{ key: "a" }] },
  { type: "pareto", data: rows, x: "m", series: [{ key: "c" }] },
  { type: "pareto", data: rows, x: "m", series: [{ key: "a", label: "Mins" }], threshold: 0.5 },
  { type: "heatmap", data: rows, x: "m", y: "k", series: [{ key: "v" }] },
  { type: "bar", data: [], x: "m", series: two },
];
const ectx = { theme, format: makeFormatter("number"), rtl: false, locale: "en-IN", t: (k: string) => `T(${k})` };
t(echartsSide.chartKinds().filter((k) => k !== "dots"), sceneKinds().filter((k) => k !== "dots"), "the same built-in kinds, in the same order");
for (const spec of fixtures) {
  const name = `${spec.type}${spec.stacked ? " stacked" : ""}${spec.total ? " totals" : ""}${spec.max ? " max" : ""}${spec.threshold ? " threshold" : ""}${spec.data.length ? "" : " empty"}`;
  t(sceneTable(spec, ectx), echartsSide.chartTable(spec, ectx), `${name}: table`);
  t(model.tableToCsv(sceneTable(spec, ectx)), echartsSide.tableToCsv(echartsSide.chartTable(spec, ectx)), `${name}: CSV`);
  const sel: unknown[] = [];
  const want: unknown[] = [];
  for (let i = -1; i <= spec.data.length; i++) {
    for (const key of [undefined, ...(spec.series ?? []).map((s) => s.key)]) {
      sel.push(sceneSelectionAt(spec, i, key) ?? null);
      want.push(echartsSide.selectionAt(spec, i, key) ?? null);
    }
  }
  t(sel, want, `${name}: every selection (${want.length})`);
  t(model.defaultTable(spec), echartsSide.defaultTable(spec), `${name}: default table`);
  t(model.seriesOf(spec), echartsSide.seriesOf(spec), `${name}: series`);
  t(model.waterfallBars(spec), echartsSide.waterfallBars(spec), `${name}: waterfall bars`);
  t(model.paretoRows(spec), echartsSide.paretoRows(spec), `${name}: Pareto rows`);
}
const values = [12, "7", "", " ", null, undefined, Number.NaN, Infinity, "1e3", "x", true];
// String(): JSON would print NaN and Infinity as null, hiding the difference.
t(values.map((v) => String(model.toNumber(v))), values.map((v) => String(echartsSide.toNumber(v))), "toNumber");
const nums = [0, 0.256, -1234.567, 1250000, 98765432.1];
for (const format of ["number", "currency", "percent", "compact", undefined] as const) {
  for (const opts of [{}, { locale: "en-IN", currency: "INR" }, { locale: "de-DE", currency: "EUR" }, { locale: "xx-nope", currency: "NOPE" }]) {
    t(nums.map(model.makeFormatter(format, opts)), nums.map(echartsSide.makeFormatter(format, opts)), `makeFormatter ${format ?? "default"} ${JSON.stringify(opts)}`);
  }
}
const colours = ["#ffffff", "#000", "#2a78d6", "#eda100", "rgb(10, 200, 30)", "rgba(250,250,250,0.5)", "var(--zen-chart-1)", "red"];
t(colours.map(model.readableOn), colours.map(echartsSide.readableOn), "readableOn");
for (const [target, max] of [[75, 100], [0, 100], [120, 100], [5, 0], [50, 200]]) {
  t(model.targetStops(target!, max!, "#c00"), echartsSide.targetStops(target!, max!, "#c00"), `targetStops ${target}/${max}`);
}
t(model.TREEMAP_LABEL_MIN_SHARE, echartsSide.TREEMAP_LABEL_MIN_SHARE, "TREEMAP_LABEL_MIN_SHARE");

console.log(`\n${n - f} of ${n} passed`);
if (f) {
  console.log(`${f} FAILED`);
  process.exit(1);
}

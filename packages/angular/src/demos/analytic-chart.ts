import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import {
  AnalyticChart,
  registerChartKind,
  getChartKind,
  type ChartKind,
} from "../components/analytic-chart/analytic-chart";
import { Button } from "../components/button/button";
import { polarPoint } from "@algorisys/zen-ui-core/chart";
import { seriesOf, toNumber, type ChartSelection } from "@algorisys/zen-ui-core/analytic-chart-model";
import type { SceneMark, ScenePoint } from "@algorisys/zen-ui-core/chart-scene";
import { CodeExample } from "./demo-helpers";

const STOPS = [
  { cause: "Tool change", minutes: 42 },
  { cause: "Jam at infeed", minutes: 185 },
  { cause: "No blanks", minutes: 96 },
  { cause: "Changeover", minutes: 140 },
  { cause: "Sensor fault", minutes: 18 },
  { cause: "Lubrication", minutes: 11 },
  { cause: "Waiting for crane", minutes: 27 },
  { cause: "Other", minutes: 9 },
];

const MONTHS = [
  { month: "Apr", revenue: 1240000, cost: 870000, margin: 0.298 },
  { month: "May", revenue: 1385000, cost: 952000, margin: 0.313 },
  { month: "Jun", revenue: 1190000, cost: 861000, margin: 0.276 },
  { month: "Jul", revenue: 1520000, cost: 1004000, margin: 0.339 },
  { month: "Aug", revenue: 1610000, cost: 1066000, margin: 0.338 },
  { month: "Sep", revenue: 1480000, cost: 1012000, margin: 0.316 },
];

const REGIONS = [
  { region: "North", retail: 420, wholesale: 610, online: 180 },
  { region: "South", retail: 530, wholesale: 480, online: 260 },
  { region: "East", retail: 310, wholesale: 390, online: 120 },
  { region: "West", retail: 590, wholesale: 720, online: 340 },
];

const PL = [
  { line: "Revenue", amount: 8425000 },
  { line: "Cost of goods", amount: -5190000 },
  { line: "Gross profit", total: true },
  { line: "Salaries", amount: -1320000 },
  { line: "Rent", amount: -420000 },
  { line: "Other income", amount: 185000 },
  { line: "Operating profit", total: true },
  { line: "Tax", amount: -432000 },
  { line: "Net profit", total: true },
];

const PIPELINE = [
  { stage: "Leads", count: 1240 },
  { stage: "Qualified", count: 610 },
  { stage: "Quotation", count: 288 },
  { stage: "Negotiation", count: 134 },
  { stage: "Won", count: 71 },
];

const WAREHOUSES = ["Pune", "Chennai", "Delhi", "Kolkata"];
const STOCK = WAREHOUSES.flatMap((wh, w) =>
  ["Apr", "May", "Jun", "Jul", "Aug", "Sep"].map((m, i) => ({
    warehouse: wh,
    month: m,
    // Deterministic, so the demo (and its screenshots) do not change per load.
    units: 200 + ((w * 7 + i * 3 + w * i * 5) % 10) * 80 + (w === 2 && i > 3 ? 600 : 0),
  })),
);

const SPEND = [
  { category: "Raw material", amount: 2840000 },
  { category: "Freight", amount: 640000 },
  { category: "Salaries", amount: 1320000 },
  { category: "Power", amount: 380000 },
  { category: "Rent", amount: 420000 },
  { category: "Maintenance", amount: 210000 },
  { category: "Marketing", amount: 160000 },
];

const ITEMS = [
  { item: "Bearing 6204", price: 180, qty: 940 },
  { item: "V-belt A42", price: 240, qty: 610 },
  { item: "Gear oil 5L", price: 1450, qty: 210 },
  { item: "Coupling L100", price: 2200, qty: 95 },
  { item: "Seal kit", price: 620, qty: 380 },
  { item: "Filter cartridge", price: 890, qty: 300 },
  { item: "Motor 2HP", price: 9800, qty: 22 },
  { item: "Valve 2in", price: 3100, qty: 70 },
];

// A year of daily orders, deterministic.
const DAILY = Array.from({ length: 365 }, (_, i) => {
  const d = new Date(Date.UTC(2025, 3, 1 + i));
  const season = Math.sin((i / 365) * Math.PI * 2) * 40;
  const weekday = d.getUTCDay() === 0 ? -60 : 0;
  return { day: d.toISOString().slice(0, 10), orders: Math.round(180 + season + weekday + ((i * 29) % 23)) };
});

const YEARS = [
  { year: "FY22", revenue: 12.4 },
  { year: "FY23", revenue: 14.1 },
  { year: "FY24", revenue: 15.8 },
  { year: "FY25", revenue: 17.3 },
];
const quarters = (year: string) =>
  ["Q1", "Q2", "Q3", "Q4"].map((q, i) => ({
    quarter: `${year} ${q}`,
    revenue: +((YEARS.find((y) => y.year === year)?.revenue ?? 0) / 4 + (i - 1.5) * 0.3).toFixed(2),
  }));

/**
 * An app's own chart type, registered the same way the built-ins are. Nothing
 * in AnalyticChart knows about radar charts. A kind returns a scene: marks in
 * px, and the points a pointer or the keyboard can land on.
 */
const RADAR: ChartKind = {
  id: "radar",
  scene: (spec, ctx) => {
    const series = seriesOf(spec);
    const shown = series.filter((s) => !ctx.hidden.has(s.key));
    const max = Math.max(...spec.data.flatMap((r) => series.map((s) => toNumber(r[s.key]) ?? 0)), 1);
    const n = spec.data.length;
    const top = 36;
    const cx = ctx.width / 2;
    const cy = top + (ctx.height - top) / 2;
    const r = (Math.min(ctx.width, ctx.height - top) / 2) * 0.75;
    // Clockwise from 12 o'clock; right to left mirrors it.
    const angle = (i: number) => ((ctx.rtl ? -1 : 1) * 360 * i) / Math.max(1, n);
    const marks: SceneMark[] = [];
    for (let k = 1; k <= 5; k++) {
      const ring = spec.data.map((_, i) => polarPoint(cx, cy, (r * k) / 5, angle(i)));
      marks.push({ kind: "path", d: `M${ring.map((p) => p.join(" ")).join("L")}Z`, fill: "none", stroke: ctx.theme.border });
    }
    spec.data.forEach((row, i) => {
      const [x2, y2] = polarPoint(cx, cy, r, angle(i));
      marks.push({ kind: "line", x1: cx, y1: cy, x2, y2, stroke: ctx.theme.border });
      const [lx, ly] = polarPoint(cx, cy, r + 15, angle(i));
      const anchor = Math.abs(lx - cx) < 1 ? "middle" : lx > cx ? "start" : "end";
      marks.push({ kind: "text", x: lx, y: ly, text: String(row[spec.x ?? ""] ?? ""), anchor, baseline: "middle", fill: ctx.theme.muted, size: 12 });
    });
    const points: ScenePoint[] = [];
    series.forEach((s, k) => {
      if (ctx.hidden.has(s.key)) return;
      const color = s.color ?? ctx.theme.palette[k % ctx.theme.palette.length] ?? "currentColor";
      const values = spec.data.map((row) => toNumber(row[s.key]) ?? 0);
      const pts = values.map((v, i) => polarPoint(cx, cy, (r * v) / max, angle(i)));
      const d = `M${pts.map((p) => p.join(" ")).join("L")}Z`;
      marks.push({ kind: "path", d, fill: color, opacity: 0.15 });
      marks.push({ kind: "path", d, fill: "none", stroke: color, strokeWidth: 2 });
      const tooltip = {
        title: s.label,
        rows: spec.data.map((row, i) => ({ label: String(row[spec.x ?? ""] ?? ""), value: ctx.format(values[i]!), sep: ": " })),
      };
      pts.forEach(([x, y], i) => {
        const id = points.length;
        points.push({
          index: i,
          seriesKey: s.key,
          x,
          y,
          ring: { x: x - 5, y: y - 5, width: 10, height: 10 },
          col: i,
          row: shown.indexOf(s),
          label: `${s.label}, ${String(spec.data[i]?.[spec.x ?? ""] ?? "")}: ${ctx.format(values[i]!)}`,
          tooltip,
          selectable: true,
        });
        marks.push({ kind: "circle", cx: x, cy: y, r: 3, fill: color, point: id });
      });
    });
    return {
      marks,
      points,
      legend: { items: series.map((s, k) => ({ key: s.key, label: s.label, color: s.color ?? ctx.theme.palette[k % ctx.theme.palette.length] ?? "", hidden: ctx.hidden.has(s.key) })) },
      navAxis: "x",
    };
  },
};

const SUPPLIERS = [
  { measure: "On time", acme: 92, zenith: 78 },
  { measure: "Quality", acme: 88, zenith: 94 },
  { measure: "Price", acme: 70, zenith: 85 },
  { measure: "Response", acme: 81, zenith: 66 },
  { measure: "Terms", acme: 75, zenith: 72 },
];

const inr = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);

const KINDS = ["bar", "line", "area", "combo", "pie", "donut", "waterfall", "funnel", "gauge", "heatmap", "scatter", "treemap", "pareto"];

// Series lists hoisted out of the template: an inline array is a new spec on
// every change detection, which redraws the chart for nothing.
const COMBO_SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "cost", label: "Cost", kind: "bar" as const },
  { key: "margin", label: "Margin", kind: "line" as const, axis: "secondary" as const },
];
const REGION_SERIES = [
  { key: "retail", label: "Retail" },
  { key: "wholesale", label: "Wholesale" },
  { key: "online", label: "Online" },
];
const SUPPLIER_SERIES = [
  { key: "acme", label: "Acme Bearings" },
  { key: "zenith", label: "Zenith Tools" },
];

const CODE = {
  combo: `<zen-analytic-chart
  type="combo"
  title="Revenue and margin by month"
  [data]="months"
  x="month"
  [series]="[
    { key: 'revenue', label: 'Revenue' },
    { key: 'cost', label: 'Cost', kind: 'bar' },
    { key: 'margin', label: 'Margin', kind: 'line', axis: 'secondary' },
  ]"
  format="compact"
  secondaryFormat="percent"
  (select)="picked.set($event)"
/>`,
  stacked: `<zen-analytic-chart type="bar" stacked [horizontal]="horizontal()" [data]="rows()" x="region"
  [series]="[{ key: 'retail', label: 'Retail' }, { key: 'wholesale', label: 'Wholesale' }, { key: 'online', label: 'Online' }]"
  (select)="region.set($event.row.region)" />`,
  waterfall: `<zen-analytic-chart type="waterfall" title="Profit and loss, FY25" [data]="pl" x="line"
  [series]="[{ key: 'amount', label: 'Amount' }]" total="total"
  format="currency" currency="INR" locale="en-IN" />`,
  drill: `year = signal<string | undefined>(undefined);

<zen-analytic-chart type="bar" [data]="year() ? quarters(year()) : years" [x]="year() ? 'quarter' : 'year'"
  [series]="[{ key: 'revenue', label: 'Revenue (₹ cr)' }]"
  (select)="year() || year.set($event.row.year)" />`,
  funnel: `<zen-analytic-chart type="funnel" title="Pipeline" [data]="pipeline" x="stage" [series]="[{ key: 'count', label: 'Opportunities' }]" />
<zen-analytic-chart type="gauge" title="Quarter target" [data]="[{ attained: 7.8 }]"
  [series]="[{ key: 'attained', label: '₹ crore booked' }]" [max]="10" [target]="9" />`,
  heatmap: `<zen-analytic-chart type="heatmap" title="Units in stock" [data]="stock" x="month" y="warehouse"
  [series]="[{ key: 'units', label: 'Units' }]" />`,
  treemap: `<zen-analytic-chart type="treemap" [data]="spend" x="category" [series]="[{ key: 'amount' }]" format="currency" currency="INR" />
<zen-analytic-chart type="donut" legend [data]="spend" x="category" [series]="[{ key: 'amount' }]" format="currency" currency="INR" />`,
  scatter: `<zen-analytic-chart type="scatter" [data]="items" x="price" y="qty" format="number" />`,
  zoom: `<zen-analytic-chart type="area" zoom [data]="daily" x="day" [series]="[{ key: 'orders', label: 'Orders' }]" />`,
  radar: `registerChartKind({
  id: "radar",
  scene: (spec, ctx) => ({
    marks: [/* rings, spokes, one polygon per series: { kind: "path", d, fill, … } */],
    points: [/* each vertex: where it is, its tooltip, its label for the keyboard */],
    legend: { items: … },
    navAxis: "x",
  }),
});

<zen-analytic-chart type="radar" [data]="suppliers" x="measure"
  [series]="[{ key: 'acme', label: 'Acme' }, { key: 'zenith', label: 'Zenith' }]" />`,
  kinds: `chartKinds() // ${KINDS.join(", ")}`,
  pareto: `<zen-analytic-chart
  type="pareto"
  title="Downtime by cause, this week"
  [data]="stops"
  x="cause"
  [series]="[{ key: 'minutes', label: 'Minutes' }]"
  [threshold]="0.8"
  (select)="open($event.row)"
/>`,
};

/** AnalyticChart demo — the same sections and examples as React's demos/analytic-chart.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnalyticChart, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>AnalyticChart</h1>
      <p class="lede">
        Interactive charts for business screens: twelve built-in types, and any your app registers. Click a mark to
        drill down or filter, switch to the table, download PNG or CSV. Drawn as native SVG by this binding itself, with
        no chart library to install; numbers follow the locale and currency, colours follow the theme.
      </p>

      <section class="demo-section">
        <h2>1. Revenue and margin: combo, two axes, click to select</h2>
        <zen-code-example
          title="Bars against a currency axis, a line against a percent axis"
          description="Click a month's bar (or, in the table view, the month's button) and (select) gets the row. The chart is one tab stop too: arrow keys walk the bars and points, each announced, and Enter selects."
          [code]="code.combo"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-analytic-chart
              type="combo"
              title="Revenue and margin by month"
              [data]="months"
              x="month"
              [series]="comboSeries"
              format="compact"
              secondaryFormat="percent"
              (select)="picked.set($event)"
              data-testid="combo"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite" data-testid="picked">{{ pickedText() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Sales by region and channel: stacked, horizontal, filtering</h2>
        <zen-code-example
          title="stacked, horizontal, and a click that filters"
          description="Clicking a region narrows the chart to it: the same (select) that drives a DataTable filter on a real screen."
          [code]="code.stacked"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
              <button zenButton size="sm" variant="outline" type="button" (click)="horizontal.set(!horizontal())">
                {{ horizontal() ? "Vertical bars" : "Horizontal bars" }}
              </button>
              @if (region(); as r) {
                <button zenButton size="sm" variant="ghost" type="button" (click)="region.set(undefined)" data-testid="clear-region">
                  Show all regions (showing {{ r }})
                </button>
              }
            </div>
            <zen-analytic-chart
              type="bar"
              stacked
              [horizontal]="horizontal()"
              title="Sales by region and channel (units)"
              [data]="regionRows()"
              x="region"
              [series]="regionSeries"
              (select)="region.set(str($event.row['region']))"
              data-testid="stacked"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Profit and loss: waterfall</h2>
        <zen-code-example
          title="Rises, falls and running totals"
          description="Each row is a change; a row whose total field is set shows the running total instead. Rises take the success colour, falls the error colour, totals the primary. The table view lists each change beside where it leaves you."
          [code]="code.waterfall"
        >
          <zen-analytic-chart
            type="waterfall"
            title="Profit and loss, FY25"
            [data]="pl"
            x="line"
            [series]="amountSeries"
            total="total"
            format="compact"
            locale="en-IN"
            [height]="360"
            style="width: 100%"
            data-testid="waterfall"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Drill down: years to quarters</h2>
        <zen-code-example
          title="(select) swaps the data"
          description="Drill-down is not a mode of the chart: it is your state. Pick a year and the same chart shows its quarters."
          [code]="code.drill"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <div class="zen-flex zen-items-center zen-gap-2 zen-text-sm">
              @if (drillYear(); as y) {
                <button zenButton size="sm" variant="outline" type="button" (click)="drillYear.set(undefined)" data-testid="drill-up">
                  ← All years
                </button>
                <span class="zen-text-zen-foreground">{{ y }}</span>
              } @else {
                <span class="zen-text-zen-muted-fg">Click a year to see its quarters.</span>
              }
            </div>
            @if (drillYear(); as y) {
              <zen-analytic-chart
                type="bar"
                [title]="'Revenue by quarter, ' + y"
                [data]="drillRows()"
                x="quarter"
                [series]="revenueSeries"
                [height]="280"
                data-testid="drill"
              />
            } @else {
              <zen-analytic-chart
                type="bar"
                title="Revenue by year"
                [data]="years"
                x="year"
                [series]="revenueSeries"
                (select)="drillYear.set(str($event.row['year']))"
                [height]="280"
                data-testid="drill"
              />
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Sales pipeline and target: funnel and gauge</h2>
        <zen-code-example title="funnel keeps your stage order; gauge shows a target mark" [code]="code.funnel">
          <div class="zen-grid zen-w-full zen-grid-cols-1 zen-gap-4 md:zen-grid-cols-2">
            <zen-analytic-chart
              type="funnel"
              title="Sales pipeline, this quarter"
              [data]="pipeline"
              x="stage"
              [series]="countSeries"
              [height]="280"
              data-testid="funnel"
            />
            <zen-analytic-chart
              type="gauge"
              title="Quarter target"
              description="7.8 of 10 crore booked; the mark is the 9 crore target"
              [data]="gauge"
              [series]="attainedSeries"
              [max]="10"
              [target]="9"
              [height]="280"
              data-testid="gauge"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Stock by warehouse and month: heatmap</h2>
        <zen-code-example title="x and y are categories; the colour is the value" [code]="code.heatmap">
          <zen-analytic-chart
            type="heatmap"
            title="Units in stock by warehouse and month"
            [data]="stock"
            x="month"
            y="warehouse"
            [series]="unitsSeries"
            [height]="300"
            style="width: 100%"
            data-testid="heatmap"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Where the money goes: treemap and donut</h2>
        <zen-code-example title="Where the money goes: treemap and donut" [code]="code.treemap">
          <div class="zen-grid zen-w-full zen-grid-cols-1 zen-gap-4 md:zen-grid-cols-2">
            <zen-analytic-chart
              type="treemap"
              title="Spend by category"
              [data]="spend"
              x="category"
              [series]="spendSeries"
              format="compact"
              locale="en-IN"
              [height]="300"
              data-testid="treemap"
            />
            <zen-analytic-chart
              type="donut"
              [legend]="true"
              title="Share of spend"
              [data]="spend"
              x="category"
              [series]="spendSeries"
              format="currency"
              currency="INR"
              locale="en-IN"
              [height]="300"
              data-testid="donut"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Price against volume: scatter</h2>
        <zen-code-example title="Price against volume: scatter" [code]="code.scatter">
          <zen-analytic-chart
            type="scatter"
            title="Unit price against quantity sold"
            [data]="items"
            x="price"
            [series]="qtySeries"
            [height]="300"
            style="width: 100%"
            data-testid="scatter"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. A year of daily orders: zoom</h2>
        <zen-code-example
          title="zoom adds a slider and wheel zoom"
          description="Drag the slider's window or its handles, or turn the wheel over the chart. The handles are sliders too: Tab to one and use the arrow keys. React's renderer='canvas' has no equivalent here: this binding always draws SVG."
          [code]="code.zoom"
        >
          <zen-analytic-chart
            type="area"
            zoom
            title="Orders per day, FY25"
            [data]="daily"
            x="day"
            [series]="ordersSeries"
            [height]="320"
            style="width: 100%"
            data-testid="zoom"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. A chart type of your own: radar</h2>
        <zen-code-example
          title="registerChartKind: the same call the built-ins use"
          description="A kind turns the spec, theme and formatter into a scene: SVG marks in px, and the points a pointer or the keyboard can land on. The toolbar, table view, CSV, legend, theming and selection come with it."
          [code]="code.radar"
        >
          <zen-analytic-chart
            type="radar"
            title="Supplier scorecard"
            [data]="suppliers"
            x="measure"
            [series]="supplierSeries"
            [height]="320"
            style="width: 100%"
            data-testid="radar"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>11. Every built-in type</h2>
        <zen-code-example title="chartKinds() lists what is registered" [code]="code.kinds">
          <ul class="zen-m-0 zen-flex zen-flex-wrap zen-gap-2 zen-p-0" data-testid="kinds">
            @for (k of kinds; track k) {
              <li class="zen-list-none zen-rounded-zen-sm zen-bg-zen-muted zen-px-2 zen-py-0.5 zen-font-mono zen-text-xs">{{ k }}</li>
            }
          </ul>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>12. Pareto</h2>
        <zen-code-example
          title="type pareto: largest first, a cumulative line, the vital few marked"
          description="Downtime minutes by cause, given in any order. The bars sort largest first; the line is the running share of the total on its own 0–100% axis; the bars that together reach the threshold (80% unless set) stay full colour and the rest fade — those are the causes to fix first. Click a bar, or a row's button in the table view: (select) gets the original row, not its position after sorting."
          [code]="code.pareto"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-analytic-chart
              type="pareto"
              title="Downtime by cause, this week"
              [data]="stops"
              x="cause"
              [series]="minutesSeries"
              [height]="320"
              class="zen-w-full"
              data-testid="pareto"
              (select)="paretoPick.set($event)"
            />
            <p class="zen-m-0 zen-text-sm" data-testid="pareto-pick">Selected: {{ paretoText() }}</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class AnalyticChartDemo {
  protected readonly months = MONTHS;
  protected readonly pl = PL;
  protected readonly years = YEARS;
  protected readonly pipeline = PIPELINE;
  protected readonly gauge = [{ attained: 7.8 }];
  protected readonly stock = STOCK;
  protected readonly spend = SPEND;
  protected readonly items = ITEMS;
  protected readonly daily = DAILY;
  protected readonly suppliers = SUPPLIERS;
  protected readonly stops = STOPS;
  protected readonly kinds = KINDS;
  protected readonly code = CODE;

  protected readonly comboSeries = COMBO_SERIES;
  protected readonly regionSeries = REGION_SERIES;
  protected readonly amountSeries = [{ key: "amount", label: "Amount" }];
  protected readonly revenueSeries = [{ key: "revenue", label: "Revenue (₹ cr)" }];
  protected readonly countSeries = [{ key: "count", label: "Opportunities" }];
  protected readonly attainedSeries = [{ key: "attained", label: "₹ crore booked" }];
  protected readonly unitsSeries = [{ key: "units", label: "Units" }];
  protected readonly spendSeries = [{ key: "amount", label: "Spend" }];
  protected readonly qtySeries = [{ key: "qty", label: "Quantity sold" }];
  protected readonly ordersSeries = [{ key: "orders", label: "Orders" }];
  protected readonly minutesSeries = [{ key: "minutes", label: "Minutes" }];
  protected readonly supplierSeries = SUPPLIER_SERIES;

  protected readonly picked = signal<ChartSelection | undefined>(undefined);
  protected readonly paretoPick = signal<ChartSelection | undefined>(undefined);
  protected readonly drillYear = signal<string | undefined>(undefined);
  protected readonly horizontal = signal(false);
  protected readonly region = signal<string | undefined>(undefined);

  protected readonly regionRows = computed(() => {
    const r = this.region();
    return r ? REGIONS.filter((x) => x.region === r) : REGIONS;
  });
  protected readonly drillRows = computed(() => quarters(this.drillYear() ?? ""));

  protected readonly pickedText = computed(() => {
    const p = this.picked();
    if (!p) return "Click a bar to select a month.";
    const v = p.value ?? 0;
    return `Selected ${String(p.row["month"])}: ${p.seriesKey} ${p.seriesKey === "margin" ? `${Math.round(v * 1000) / 10}%` : inr(v)}`;
  });
  protected readonly paretoText = computed(() => {
    const p = this.paretoPick();
    return p ? `${String(p.row["cause"])} (row ${p.index})` : "—";
  });

  constructor() {
    // Registered when the demo is first shown, not at import: a module-scope
    // registration is a side effect every bundle would keep.
    if (!getChartKind("radar")) registerChartKind(RADAR);
  }

  protected str(v: unknown): string {
    return String(v);
  }
}

import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { AnalyticChart, chartKinds, getChartKind, registerChartKind, selectionAt } from "./analytic-chart";

const imports = [AnalyticChart];
const MONTHS = [
  { month: "Apr", revenue: 1240000, cost: 870000, margin: 0.298 },
  { month: "May", revenue: 1385000, cost: 952000, margin: 0.313 },
  { month: "Jun", revenue: 1190000, cost: 861000, margin: 0.276 },
];
const COMBO = [
  { key: "revenue", label: "Revenue" },
  { key: "cost", label: "Cost", kind: "bar" as const },
  { key: "margin", label: "Margin", kind: "line" as const, axis: "secondary" as const },
];
const PL = [
  { line: "Revenue", amount: 8425000 },
  { line: "Cost of goods", amount: -5190000 },
  { line: "Gross profit", total: true },
];
const props = { months: MONTHS, combo: COMBO, pl: PL, picked: [] as unknown[], onPick: (s: unknown) => props.picked.push(s) };

const plot = (i = 0) => document.querySelectorAll<SVGSVGElement>("zen-chart-surface svg[role=img]")[i]!;
const drawn = async (i = 0) => vi.waitFor(() => expect(plot(i)?.querySelector("[data-point]")).toBeTruthy());
const live = () => document.querySelector("[aria-live=polite]")!.textContent?.trim();
const texts = (i = 0) => [...plot(i).querySelectorAll("text")].map((t) => t.textContent?.trim() ?? "");

const COMBO_TPL = `<div style="width: 700px">
  <zen-analytic-chart type="combo" title="Revenue and margin" [data]="months" x="month" [series]="combo"
    format="compact" secondaryFormat="percent" (select)="onPick($event)" />
</div>`;

describe("AnalyticChart", () => {
  // NG0 errors are logged, not thrown: only a console spy sees them.
  let consoleErrors: string[] = [];
  let restoreConsole: () => void = () => undefined;
  beforeEach(() => {
    consoleErrors = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => void consoleErrors.push(a.map(String).join(" ")));
    restoreConsole = () => spy.mockRestore();
  });
  afterEach(() => {
    restoreConsole();
    expect(consoleErrors.filter((m) => m.includes("NG0"))).toEqual([]);
  });
  beforeEach(() => (props.picked = []));

  it("combo: bars on a compact axis, a line on a percent axis, a named img", async () => {
    await render(COMBO_TPL, { imports, componentProperties: props });
    await drawn();
    expect(screen.getByRole("img", { name: "Revenue and margin" })).toBe(plot());
    expect(plot().querySelectorAll("path[data-point]")).toHaveLength(6); // 3 months x revenue, cost
    expect(plot().querySelectorAll("circle[data-point]")).toHaveLength(3); // margin
    const t = texts();
    expect(t).toContain("0");
    expect(t.some((s) => /^1(\.\d)?M$/.test(s))).toBe(true);
    expect(t.some((s) => /^\d+%$/.test(s))).toBe(true);
    expect(t).toEqual(expect.arrayContaining(["Apr", "May", "Jun"]));
  });

  it("clicking a bar emits (select) with the row, the series and its value", async () => {
    await render(COMBO_TPL, { imports, componentProperties: props });
    await drawn();
    // Reading order: Apr revenue (0), Apr cost (1), Apr margin (2), May revenue (3)…
    await realUser.click(plot().querySelector("[data-point='4']")!);
    expect(props.picked).toEqual([{ row: MONTHS[1], index: 1, seriesKey: "cost", value: 952000 }]);
  });

  it("keyboard: Tab to the plot, arrows walk it (announced), Enter selects, Esc lets go", async () => {
    await render(COMBO_TPL, { imports, componentProperties: props });
    await drawn();
    plot().focus();
    // Focus from a script is not :focus-visible; a Tab is.
    await realUser.tab({ shift: true });
    await realUser.tab();
    expect(document.activeElement).toBe(plot());
    expect(live()).toBe("Apr, Revenue: 1.2M");
    await realUser.keyboard("{ArrowRight}");
    expect(live()).toBe("May, Revenue: 1.4M");
    await realUser.keyboard("{ArrowDown}{ArrowDown}");
    expect(live()).toBe("May, Margin: 31.3%");
    await realUser.keyboard("{Enter}");
    expect(props.picked).toEqual([{ row: MONTHS[1], index: 1, seriesKey: "margin", value: 0.313 }]);
    await realUser.keyboard("{Escape}");
    expect(plot().querySelector("[data-focus-ring]")).toBeNull();
  });

  it("without a (select) listener the marks are not clickable and the table has no buttons", async () => {
    await render(`<div style="width: 600px"><zen-analytic-chart type="bar" [data]="months" x="month" [series]="combo.slice(0, 1)" defaultView="table" /></div>`, {
      imports,
      componentProperties: props,
    });
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByRole("table").querySelectorAll("button")).toHaveLength(0);
  });

  it("the legend's entries switch series off and on", async () => {
    await render(COMBO_TPL, { imports, componentProperties: props });
    await drawn();
    const cost = screen.getByRole("button", { name: "Cost" });
    expect(cost).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("group", { name: "Legend" })).toBeTruthy();
    await realUser.click(cost);
    expect(cost).toHaveAttribute("aria-pressed", "false");
    await vi.waitFor(() => expect(plot().querySelectorAll("path[data-point]")).toHaveLength(3));
    await realUser.click(cost);
    await vi.waitFor(() => expect(plot().querySelectorAll("path[data-point]")).toHaveLength(6));
  });

  it("hovering a month shows the axis tooltip: every series, formatted per axis", async () => {
    await render(COMBO_TPL, { imports, componentProperties: props });
    await drawn();
    await realUser.hover(plot().querySelector("[data-point='0']")!);
    const tip = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>("[data-chart-tooltip]");
      expect(el).toBeTruthy();
      return el!;
    });
    expect(tip.textContent).toContain("Apr");
    expect(tip.textContent).toContain("870K");
    expect(tip.textContent).toContain("29.8%");
    expect(tip).toHaveAttribute("aria-hidden", "true");
  });

  it("table view: a real table with formatted cells; row buttons select; two-way view", async () => {
    const state = { ...props, view: "chart" as string };
    await render(
      `<div style="width: 600px"><zen-analytic-chart type="combo" title="T" [data]="months" x="month" [series]="combo" format="compact" secondaryFormat="percent" [(view)]="view" (select)="onPick($event)" /></div>`,
      { imports, componentProperties: state },
    );
    expect(screen.queryByRole("table")).toBeNull();
    await realUser.click(screen.getByRole("radio", { name: "Table" }));
    const table = screen.getByRole("table");
    expect(table.querySelector("caption")?.textContent).toBe("T");
    expect([...table.querySelectorAll("th")].map((th) => th.textContent?.trim())).toEqual(["month", "Revenue", "Cost", "Margin"]);
    const first = [...table.querySelectorAll("tbody tr")][0]!;
    expect([...first.querySelectorAll("td")].map((td) => td.textContent?.trim())).toEqual(["Apr", "1.2M", "870K", "29.8%"]);
    await realUser.click(screen.getByRole("button", { name: "May" }));
    expect(props.picked).toEqual([{ row: MONTHS[1], index: 1, seriesKey: "revenue", value: 1385000 }]);
    // PNG is for the chart view only; CSV is always there.
    expect(screen.queryByRole("button", { name: "Download PNG" })).toBeNull();
    expect(screen.getByRole("button", { name: "Download CSV" })).toBeEnabled();
  });

  it("no data: says so, and the CSV download is disabled", async () => {
    await render(`<zen-analytic-chart type="bar" [data]="[]" x="month" [series]="combo" />`, { imports, componentProperties: props });
    expect(screen.getByText("No data to chart")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download CSV" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Download PNG" })).toBeNull();
  });

  it("follows the theme's colours live (the chart palette custom properties)", async () => {
    await render(
      `<div id="wrap" style="width: 600px; --zen-chart-1: rgb(1, 2, 3)"><zen-analytic-chart type="bar" [data]="months" x="month" [series]="combo.slice(0, 1)" /></div>`,
      { imports, componentProperties: props },
    );
    await drawn();
    expect(plot().querySelector("[data-point='0']")).toHaveAttribute("fill", "rgb(1, 2, 3)");
    document.getElementById("wrap")!.style.setProperty("--zen-chart-1", "rgb(9, 8, 7)");
    await vi.waitFor(() => expect(plot().querySelector("[data-point='0']")).toHaveAttribute("fill", "rgb(9, 8, 7)"));
  });

  it("waterfall: rises and falls in the semantic colours, totals in the palette", async () => {
    await render(
      `<div style="width: 600px; --zen-chart-positive: rgb(0, 128, 0); --zen-chart-negative: rgb(200, 0, 0); --zen-chart-1: rgb(0, 0, 200)">
        <zen-analytic-chart type="waterfall" [data]="pl" x="line" [series]="[{ key: 'amount', label: 'Amount' }]" total="total" format="compact" />
      </div>`,
      { imports, componentProperties: props },
    );
    await drawn();
    const fills = [...plot().querySelectorAll("[data-point]")].map((m) => m.getAttribute("fill"));
    expect(fills).toEqual(["rgb(0, 128, 0)", "rgb(200, 0, 0)", "rgb(0, 0, 200)"]);
  });

  it("every built-in kind draws something", async () => {
    const rows = [
      { k: "A", v: 5, w: 2 },
      { k: "B", v: 3, w: 4 },
      { k: "C", v: 1, w: 6 },
    ];
    const kinds = ["bar", "line", "area", "combo", "pie", "donut", "waterfall", "funnel", "gauge", "heatmap", "scatter", "treemap", "pareto"];
    expect(chartKinds()).toEqual(expect.arrayContaining(kinds));
    await render(
      `<div style="width: 500px">
        @for (k of kinds; track k) {
          <zen-analytic-chart [type]="k" [data]="rows" [x]="k === 'scatter' ? 'w' : 'k'" [y]="k === 'heatmap' ? 'k' : undefined" [series]="[{ key: 'v' }, { key: 'w' }]" [max]="10" [height]="240" />
        }
      </div>`,
      { imports, componentProperties: { rows, kinds } },
    );
    for (let i = 0; i < kinds.length; i++) {
      await vi.waitFor(() => expect(plot(i)?.querySelectorAll("path, rect, circle").length, kinds[i]).toBeGreaterThan(0));
    }
    // The gauge prints its value in the middle.
    expect(texts(kinds.indexOf("gauge"))).toContain("5");
  });

  it("registerChartKind: an app's own kind, drawn with the toolbar, table and selection", async () => {
    registerChartKind({
      id: "dots",
      scene: (spec, ctx) => ({
        marks: spec.data.map((_, i) => ({ kind: "circle" as const, cx: 20 + i * 30, cy: ctx.height / 2, r: 6, fill: "red", point: i })),
        points: spec.data.map((_, i) => ({
          index: i,
          seriesKey: "v",
          x: 20 + i * 30,
          y: ctx.height / 2,
          ring: { x: 14 + i * 30, y: ctx.height / 2 - 6, width: 12, height: 12 },
          col: i,
          row: 0,
          label: `dot ${i}`,
          tooltip: null,
          selectable: true,
        })),
        navAxis: "x",
      }),
    });
    expect(getChartKind("dots")).toBeTruthy();
    await render(`<div style="width: 400px"><zen-analytic-chart type="dots" [data]="[{ v: 1 }, { v: 2 }]" [series]="[{ key: 'v' }]" (select)="onPick($event)" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    expect(plot().querySelectorAll("circle[data-point]")).toHaveLength(2);
    await realUser.click(plot().querySelector("[data-point='1']")!);
    expect(props.picked).toEqual([{ row: { v: 2 }, index: 1, seriesKey: "v", value: 2 }]);
    expect(selectionAt({ type: "dots", data: [{ v: 7 }], series: [{ key: "v" }] }, 0)).toEqual({ row: { v: 7 }, index: 0, seriesKey: "v", value: 7 });
  });

  it("zoom: the slider's handles are sliders; arrows narrow the window and the axis follows", async () => {
    const daily = Array.from({ length: 30 }, (_, i) => ({ day: `D${i + 1}`, orders: 100 + i }));
    await render(`<div style="width: 600px"><zen-analytic-chart type="area" zoom [data]="daily" x="day" [series]="[{ key: 'orders' }]" /></div>`, {
      imports,
      componentProperties: { daily },
    });
    await drawn();
    const start = screen.getByRole("slider", { name: "Zoom start" });
    expect(start).toHaveAttribute("aria-valuenow", "0");
    expect(start).toHaveAttribute("aria-valuetext", "D1");
    const before = plot().querySelectorAll("[data-point]").length;
    start.focus();
    for (let i = 0; i < 10; i++) await realUser.keyboard("{ArrowRight}");
    expect(start).toHaveAttribute("aria-valuenow", "10");
    expect(start).toHaveAttribute("aria-valuetext", "D11");
    await vi.waitFor(() => expect(plot().querySelectorAll("[data-point]").length).toBeLessThan(before));
  });

  it("right to left: the first category sits on the right", async () => {
    await render(`<div dir="rtl" style="width: 600px"><zen-analytic-chart type="bar" [data]="months" x="month" [series]="combo.slice(0, 1)" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    const x = (i: number) => plot().querySelector(`[data-point='${i}']`)!.getBoundingClientRect().left;
    expect(x(0)).toBeGreaterThan(x(2));
  });

  it("no entrance animation; the tooltip's glide is a transition that reduced motion turns off", async () => {
    await render(COMBO_TPL, { imports, componentProperties: props });
    await drawn();
    expect(plot().getAnimations({ subtree: true })).toHaveLength(0);
    await realUser.hover(plot().querySelector("[data-point='0']")!);
    const tip = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>("[data-chart-tooltip]");
      expect(el).toBeTruthy();
      return el!;
    });
    expect(tip.getAnimations()).toHaveLength(0);
    expect(tip.className).toContain("motion-reduce:zen-transition-none");
  });
});

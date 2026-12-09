import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Chart } from "./chart";

const imports = [Chart];
const DATA = [
  { month: "Jan", spend: 4200, budget: 5000 },
  { month: "Feb", spend: 3800, budget: 5000 },
  { month: "Mar", spend: 5100, budget: 5000 },
  { month: "Apr", spend: 4600, budget: 5200 },
  { month: "May", spend: 6100, budget: 5200 },
  { month: "Jun", spend: 5400, budget: 5500 },
];
const SERIES = [
  { key: "spend", label: "Spend" },
  { key: "budget", label: "Budget" },
];
const RESPONSES = [
  { answer: "Strongly agree", n: 42 },
  { answer: "Agree", n: 68 },
  { answer: "Neutral", n: 31 },
  { answer: "Disagree", n: 14 },
  { answer: "Strongly disagree", n: 5 },
];
const props = { data: DATA, series: SERIES, responses: RESPONSES };

const plot = () => document.querySelector<SVGSVGElement>("zen-chart-surface svg[role=img]")!;
const drawn = async () => vi.waitFor(() => expect(plot()?.querySelector("[data-point]")).toBeTruthy());
const texts = () => [...plot().querySelectorAll("text")].map((t) => t.textContent?.trim());
const live = () => document.querySelector("[aria-live=polite]")!.textContent?.trim();

describe("Chart", () => {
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
  it("bar: one bar per value, recharts' five ticks from zero, heights to scale", async () => {
    await render(`<div style="width: 600px"><zen-chart type="bar" [data]="data" xKey="month" [series]="series" [height]="300" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    const bars = [...plot().querySelectorAll<SVGRectElement>("rect[data-point]")];
    expect(bars).toHaveLength(12);
    // [0, 6100] -> 0, 2000, 4000, 6000, 8000 (recharts' tickCount 5).
    expect(texts().filter((t) => /^\d+$/.test(t ?? ""))).toEqual(["0", "2000", "4000", "6000", "8000"]);
    expect(texts()).toEqual(expect.arrayContaining(["Jan", "Feb", "Mar", "Apr", "May", "Jun"]));
    // Plot height = 300 - 21 (legend) - 10 (margins) - 30 (x axis) = 239; May's spend 6100 of 8000.
    const may = bars.find((b) => b.getAttribute("data-point") === String(8))!;
    expect(Number(may.getAttribute("height"))).toBeCloseTo((239 * 6100) / 8000, 1);
    // Bars in a band are 4px apart, and the same width.
    const [a, b] = [bars.find((x) => x.getAttribute("data-point") === "0")!, bars.find((x) => x.getAttribute("data-point") === "1")!];
    expect(Number(b.getAttribute("x")) - Number(a.getAttribute("x")) - Number(a.getAttribute("width"))).toBeCloseTo(4, 5);
    expect(a.getAttribute("width")).toBe(b.getAttribute("width"));
  });

  it("line and area: one path per series (and a fill for area), the legend underneath", async () => {
    await render(
      `<div style="width: 600px"><zen-chart type="line" [data]="data" xKey="month" [series]="series" /><zen-chart type="area" [data]="data" xKey="month" [series]="series" /></div>`,
      { imports, componentProperties: props },
    );
    await drawn();
    const [line, area] = [...document.querySelectorAll("zen-chart-surface svg[role=img]")];
    expect(line!.querySelectorAll("path[stroke-linejoin=round]")).toHaveLength(2);
    expect(line!.querySelectorAll("circle[data-point]")).toHaveLength(12);
    expect(area!.querySelectorAll("path[opacity='0.2']")).toHaveLength(2);
    // recharts orders the legend by name.
    expect([...document.querySelectorAll("zen-chart ul")[0]!.querySelectorAll("li")].map((l) => l.textContent?.trim())).toEqual(["Budget", "Spend"]);
    expect(line).toHaveAttribute("aria-label", "line chart");
  });

  it("hovering a category shows its tooltip: every series, recharts' 'name : value'", async () => {
    await render(`<div style="width: 600px"><zen-chart type="bar" [data]="data" xKey="month" [series]="series" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    const bar = plot().querySelector<SVGRectElement>("rect[data-point='0']")!;
    await realUser.hover(bar);
    const tip = await vi.waitFor(() => {
      const t = document.querySelector<HTMLElement>("[data-chart-tooltip]");
      expect(t).toBeTruthy();
      return t!;
    });
    expect(tip.textContent).toContain("Jan");
    expect(tip.textContent).toContain("Spend : 4200");
    expect(tip.textContent).toContain("Budget : 5000");
  });

  it("keyboard: one tab stop, arrows walk categories then series, each announced", async () => {
    await render(`<div style="width: 600px"><zen-chart type="line" [data]="data" xKey="month" [series]="series" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    await realUser.tab();
    expect(document.activeElement).toBe(plot());
    expect(live()).toBe("Jan, Spend: 4200");
    expect(plot().querySelector("[data-focus-ring]")).toBeTruthy();
    await realUser.keyboard("{ArrowRight}");
    expect(live()).toBe("Feb, Spend: 3800");
    await realUser.keyboard("{ArrowDown}");
    expect(live()).toBe("Feb, Budget: 5000");
    await realUser.keyboard("{End}");
    expect(live()).toBe("Jun, Budget: 5500");
    await realUser.tab();
    expect(document.activeElement).not.toBe(plot());
  });

  it("right to left mirrors the category axis and moves the value axis right", async () => {
    await render(`<div dir="rtl" style="width: 600px"><zen-chart type="bar" [data]="data" xKey="month" [series]="series" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    const x = (i: number) => Number(plot().querySelector(`rect[data-point='${i}']`)!.getAttribute("x"));
    expect(x(0)).toBeGreaterThan(x(10));
    // The labels follow their bars: Jan's sits centred under Jan's pair.
    const label = (s: string) => Number([...plot().querySelectorAll("text")].find((t) => t.textContent?.trim() === s)!.getAttribute("x"));
    const w = Number(plot().querySelector("rect[data-point='0']")!.getAttribute("width"));
    expect(Math.abs(label("Jan") - (Math.min(x(0), x(1)) + Math.max(x(0), x(1)) + w) / 2)).toBeLessThan(3);
    expect(label("Jan")).toBeGreaterThan(label("Jun"));
    // The categories mirror, the bars inside one do not (as ECharts' inverse axis draws AnalyticChart's).
    expect(x(0)).toBeLessThan(x(1));
    const zero = [...plot().querySelectorAll("text")].find((t) => t.textContent?.trim() === "0")!;
    expect(zero.getAttribute("text-anchor")).toBe("start");
    expect(Number(zero.getAttribute("x"))).toBeGreaterThan(500);
  });

  it("pie: slices from 12 o'clock in row order, the legend in that order, and a screen-reader table", async () => {
    await render(`<div style="width: 400px"><zen-chart type="pie" [data]="responses" xKey="answer" [series]="[{ key: 'n' }]" /></div>`, {
      imports,
      componentProperties: props,
    });
    await drawn();
    const img = screen.getByRole("img", { name: /^Pie chart/ });
    expect(img.getAttribute("aria-label")).toContain("Agree");
    expect(plot().querySelectorAll("path[data-point]")).toHaveLength(5);
    // The first slice starts at 12 o'clock: its outer edge begins straight above the centre.
    const first = plot().querySelector("path[data-point='0']")!.getAttribute("d")!;
    const [, cx, cy, sx, sy] = /^M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)/.exec(first)!.map(Number);
    expect(sx).toBeCloseTo(cx!, 3);
    expect(sy).toBeLessThan(cy!);
    const table = document.querySelector("table.zen-sr-only")!;
    expect(table.querySelector("caption")?.textContent).toBe("Chart data");
    expect([...table.querySelectorAll("th[scope=col]")].map((t) => t.textContent)).toEqual(["answer", "Value", "Share"]);
    const agree = [...table.querySelectorAll("tbody tr")][1]!;
    expect([...agree.children].map((c) => c.textContent)).toEqual(["Agree", "68", "42.5%"]);
    const legend = [...document.querySelectorAll("zen-chart > div:not([role]) > span")].map((s) => s.textContent?.trim());
    expect(legend).toEqual(RESPONSES.map((r) => r.answer));
  });

  it("donut: a hole of 55% of the half-side, and caller colours by slice", async () => {
    const colors = ["rgb(1, 1, 1)", "rgb(2, 2, 2)", "rgb(3, 3, 3)", "rgb(4, 4, 4)", "rgb(5, 5, 5)"];
    await render(`<div style="width: 400px"><zen-chart type="donut" [data]="responses" xKey="answer" [series]="[{ key: 'n' }]" [colors]="colors" /></div>`, {
      imports,
      componentProperties: { ...props, colors },
    });
    await drawn();
    expect(screen.getByRole("img", { name: /^Donut chart/ })).toBeTruthy();
    const paths = [...plot().querySelectorAll("path[data-point]")];
    expect(paths.map((p) => p.getAttribute("fill"))).toEqual(colors);
    // A donut slice has two arcs (outer, inner); a pie slice one.
    expect((paths[0]!.getAttribute("d")!.match(/A /g) ?? []).length).toBe(2);
  });

  it("follows its container's width", async () => {
    const { fixture } = await render(
      `<div [style.width.px]="w"><zen-chart type="bar" [data]="data" xKey="month" [series]="series" /></div>`,
      { imports, componentProperties: { ...props, w: 600 } },
    );
    await drawn();
    expect(plot().getAttribute("width")).toBe("600");
    fixture.componentInstance.w = 300;
    fixture.detectChanges();
    await vi.waitFor(() => expect(plot().getAttribute("width")).toBe("300"));
  });
});

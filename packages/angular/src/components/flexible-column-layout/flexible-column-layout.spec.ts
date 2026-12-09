import { render, screen } from "@testing-library/angular";
import { FlexibleColumnLayout, type FlexibleColumnLayoutChangeDetail, type FlexibleColumnLayoutType } from "./flexible-column-layout";

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const frame = (width: number, inner: string, layout = "ThreeColumnsMidExpanded") =>
  `<div data-testid="frame" style="width: ${width}px; height: 300px">
    <zen-flexible-column-layout data-testid="fcl" layout="${layout}" (layoutChange)="log.push($event)">${inner}</zen-flexible-column-layout>
  </div>`;

const ALL = `<div startColumn>Start</div><div midColumn>Mid</div><div endColumn>End</div>`;

const col = (name: string) => document.querySelector<HTMLElement>(`[data-column="${name}"]`)!;
const width = (name: string) => Math.round(col(name).getBoundingClientRect().width);
const visible = () =>
  ["start", "mid", "end"].filter((n) => col(n) && getComputedStyle(col(n)).display !== "none");

async function mount(w: number, inner = ALL, layout?: FlexibleColumnLayoutType) {
  const log: FlexibleColumnLayoutChangeDetail[] = [];
  const r = await render(frame(w, inner, layout), { imports: [FlexibleColumnLayout], componentProperties: { log } });
  await settle();
  r.detectChanges();
  await settle();
  return { log, ...r };
}

describe("FlexibleColumnLayout", () => {
  it("is a full-size flex row that never grows its parent", async () => {
    await mount(1200);
    const root = screen.getByTestId("fcl");
    expect(root).toHaveClass("zen-flex", "zen-h-full", "zen-min-h-0", "zen-w-full", "zen-overflow-hidden");
    expect(root.getBoundingClientRect().height).toBe(300);
    expect(root).toHaveAttribute("data-layout", "ThreeColumnsMidExpanded");
    expect(root).toHaveAttribute("data-max-columns", "3");
  });

  it.each([
    ["OneColumn", { start: 1200 }],
    ["TwoColumnsBeginExpanded", { start: 800, mid: 400 }],
    ["TwoColumnsMidExpanded", { start: 400, mid: 800 }],
    ["ThreeColumnsMidExpanded", { start: 300, mid: 600, end: 300 }],
    ["ThreeColumnsEndExpanded", { start: 300, mid: 300, end: 600 }],
    ["MidColumnFullScreen", { mid: 1200 }],
    ["EndColumnFullScreen", { end: 1200 }],
  ] as const)("%s at 1200px: React's shares", async (layout, widths) => {
    await mount(1200, ALL, layout);
    expect(visible()).toEqual(Object.keys(widths));
    for (const [name, w] of Object.entries(widths)) expect(Math.abs(width(name) - w)).toBeLessThanOrEqual(1);
  });

  it("collapses on the CONTAINER's width: 720px drops start and re-spreads mid/end 2:1", async () => {
    const wide = await mount(720);
    expect(screen.getByTestId("fcl")).toHaveAttribute("data-max-columns", "2");
    expect(visible()).toEqual(["mid", "end"]);
    expect(Math.abs(width("mid") - 480)).toBeLessThanOrEqual(1);
    expect(Math.abs(width("end") - 240)).toBeLessThanOrEqual(1);
    expect(col("start")).toHaveAttribute("data-visible", "false");
    expect(wide.log.at(-1)).toEqual({ layout: "ThreeColumnsMidExpanded", maxColumnsCount: 2, visibleColumns: ["mid", "end"] });
  });

  it("at 420px only the most-recently-navigated column survives", async () => {
    const narrow = await mount(420);
    expect(visible()).toEqual(["end"]);
    expect(width("end")).toBe(420);
    expect(narrow.log.at(-1)).toEqual({ layout: "ThreeColumnsMidExpanded", maxColumnsCount: 1, visibleColumns: ["end"] });
  });

  it("re-tiers when the container resizes, and reports once per change", async () => {
    const { log } = await mount(1200);
    expect(log.at(-1)?.visibleColumns).toEqual(["start", "mid", "end"]);
    const before = log.length;
    screen.getByTestId("frame").style.width = "500px";
    await settle();
    await settle();
    expect(visible()).toEqual(["end"]);
    expect(log.length).toBe(before + 1);
    expect(log.at(-1)?.maxColumnsCount).toBe(1);
  });

  it("an absent column gets no room, and its share goes to the others", async () => {
    await mount(1200, `<div midColumn>Mid</div><div endColumn>End</div>`);
    // ThreeColumnsMidExpanded is 1/4 1/2 1/4; without start, mid:end = 2:1.
    expect(visible()).toEqual(["mid", "end"]);
    expect(Math.abs(width("mid") - 800)).toBeLessThanOrEqual(1);
    expect(Math.abs(width("end") - 400)).toBeLessThanOrEqual(1);
    expect(getComputedStyle(col("start")).display).toBe("none");
    expect(col("start")).toHaveAttribute("data-visible", "false");
  });

  it("columns are the scrollers, separated by a border on every visible column but the first", async () => {
    await mount(1200, `<div startColumn style="height: 2000px; flex-shrink: 0">S</div><div midColumn>M</div><div endColumn>E</div>`);
    const start = col("start");
    expect(start).toHaveClass("zen-overflow-y-auto", "zen-min-h-0", "zen-h-full");
    expect(start.scrollHeight).toBeGreaterThan(start.clientHeight);
    expect(screen.getByTestId("fcl").getBoundingClientRect().height).toBe(300);
    expect(start).not.toHaveClass("zen-border-l");
    expect(col("mid")).toHaveClass("zen-border-l");
    expect(col("end")).toHaveClass("zen-border-l");
  });

  it("a hidden column keeps its content mounted (display:none, not removed)", async () => {
    await mount(1200, ALL, "OneColumn");
    expect(col("mid")).toHaveClass("zen-hidden");
    expect(col("mid").textContent).toContain("Mid");
  });

  it("merges a caller's class", async () => {
    await render(`<div style="height: 100px"><zen-flexible-column-layout data-testid="fcl" class="zen-bg-zen-muted">${ALL}</zen-flexible-column-layout></div>`, {
      imports: [FlexibleColumnLayout],
    });
    expect(screen.getByTestId("fcl")).toHaveClass("zen-bg-zen-muted", "zen-flex");
  });
});

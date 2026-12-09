import { render, screen } from "@testing-library/angular";
import { PlannedVsActual } from "./planned-vs-actual";

const imports = [PlannedVsActual];
const START = Date.UTC(2026, 10, 13, 0, 30);
const END = START + 8 * 3_600_000;
const NOW = START + 4.5 * 3_600_000;
const M = 60_000;
const readings = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260].map((min, i) => ({
  at: START + min * M,
  value: [64, 130, 196, 262, 330, 330, 351, 412, 480, 548, 615, 680, 744][i],
}));
const plan = [
  { at: START, value: 0 },
  { at: START + 4 * 60 * M, value: 1000 },
  { at: START + 4.5 * 60 * M, value: 1000 },
  { at: END, value: 1875 },
];

describe("PlannedVsActual", () => {
  it("the gap in words, coloured by status; the detail with a projection", async () => {
    const { container } = await render(
      `<zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [plan]="plan" [actual]="readings" unit="pcs" timeZone="Asia/Kolkata" />`,
      { imports, componentProperties: { s: START, e: END, n: NOW, plan, readings } },
    );
    const host = container.querySelector("zen-planned-vs-actual")!;
    expect(host).toHaveAttribute("data-status", "behind");
    const headline = screen.getByText(/behind plan$/);
    expect(headline).toHaveTextContent("256 pcs behind plan");
    expect(headline).toHaveClass("zen-text-zen-error", "zen-text-2xl");
    expect(screen.getByText(/made of .* planned so far\. At this pace/)).toBeInTheDocument();
  });

  it("draws the plan through its break and the actual as steps that stop at now", async () => {
    await render(
      `<zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [plan]="plan" [actual]="readings" timeZone="Asia/Kolkata" />`,
      { imports, componentProperties: { s: START, e: END, n: NOW, plan, readings } },
    );
    const [planPath, actualPath] = [...document.querySelectorAll("path")];
    // top = max(1875, 744, projected, 1) * 1.08; the plan's first point is (0, 100).
    const d = planPath.getAttribute("d")!;
    expect(d.startsWith("M0 100 L50 ")).toBe(true);
    expect(d.split(" L")).toHaveLength(4);
    expect(planPath.getAttribute("stroke-dasharray")).toBe("6 4");
    const a = actualPath.getAttribute("d")!;
    expect(a.startsWith("M0 100 H")).toBe(true);
    expect(a.match(/ H/g)).toHaveLength(14);
    expect(a.endsWith(" H56.25")).toBe(true);
    const gap = document.querySelector('[data-part="gap"]')!;
    expect(gap.getAttribute("x1")).toBe("56.25");
    expect(gap.getAttribute("stroke")).toBe("var(--zen-color-error)");
    expect(document.querySelector("svg[viewBox='0 0 100 100']")!.closest("[aria-hidden]")).not.toBeNull();
  });

  it("on plan within tolerance; ahead is success; hideChart keeps the figures", async () => {
    await render(
      `<zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [planTotal]="2000" [actual]="on" hideChart />
       <zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [planTotal]="2000" [actual]="ahead" hideChart />`,
      {
        imports,
        componentProperties: { s: START, e: END, n: NOW, on: [{ at: NOW - M, value: 1110 }], ahead: [{ at: NOW - M, value: 1240 }] },
      },
    );
    expect(screen.getByText("On plan")).toHaveClass("zen-text-zen-foreground");
    expect(screen.getByText("115 ahead of plan")).toHaveClass("zen-text-zen-success-soft-fg");
    expect(document.querySelector("svg")).toBeNull();
  });

  it("the gap marker takes the status colour: ahead is success, on plan is muted", async () => {
    await render(
      `<div data-testid="on"><zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [planTotal]="2000" [actual]="on" /></div>
       <div data-testid="ahead"><zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [planTotal]="2000" [actual]="ahead" /></div>`,
      {
        imports,
        componentProperties: { s: START, e: END, n: NOW, on: [{ at: NOW - M, value: 1110 }], ahead: [{ at: NOW - M, value: 1240 }] },
      },
    );
    const gap = (id: string) => screen.getByTestId(id).querySelector('[data-part="gap"]')!.getAttribute("stroke");
    expect(gap("ahead")).toBe("var(--zen-color-success)");
    expect(gap("on")).toBe("var(--zen-color-muted-fg)");
  });

  it("after the shift the figures are final and the gap marker is gone", async () => {
    const finalShift = Array.from({ length: 16 }, (_, i) => ({ at: START + (i + 1) * 30 * M, value: Math.round(117.5 * (i + 1)) }));
    await render(
      `<zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [planTotal]="2000" [actual]="a" unit="pcs" timeZone="Asia/Kolkata" />`,
      { imports, componentProperties: { s: START, e: END, n: END + 10 * M, a: finalShift } },
    );
    expect(screen.getByText("Final: 1,880 pcs of 2,000 pcs")).toBeInTheDocument();
    expect(document.querySelector('[data-part="gap"]')).toBeNull();
  });

  it("ticks on the hour in the plant's zone, pinned inside the axis at the ends", async () => {
    await render(`<zen-planned-vs-actual [start]="s" [end]="e" [now]="n" [planTotal]="2000" [actual]="[]" timeZone="Asia/Kolkata" />`, {
      imports,
      componentProperties: { s: START, e: END, n: NOW },
    });
    const axis = document.querySelector(".zen-h-4.zen-relative")!;
    const ticks = [...axis.querySelectorAll<HTMLElement>("span")];
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    expect(ticks[0].style.insetInlineStart).toBe("0%");
    expect(ticks[0].className).not.toContain("translate");
    expect(ticks.at(-1)!).toHaveClass("-zen-translate-x-full");
  });
});

import { render, screen } from "@testing-library/angular";
import { RateBars } from "./rate-bars";

const imports = [RateBars];
const M = 60_000;
const TO = Date.UTC(2026, 10, 13, 5, 0);
const FROM = TO - 60 * M;
const NOW = TO - M;
const perMinute = (m: number) => (m >= 22 && m < 28 ? 0 : m >= 36 && m < 44 ? 3 : 5);
const readings: { at: number; value: number }[] = [];
for (let m = 0, v = 0; m <= 59; m++) {
  readings.push({ at: FROM + m * M, value: v });
  v += perMinute(m);
}
const segments = [
  { state: "running" as const, start: FROM, end: FROM + 22 * M },
  { state: "stopped" as const, start: FROM + 22 * M, end: FROM + 28 * M },
  { state: "running" as const, start: FROM + 28 * M, end: null },
];
const props = { readings, segments, from: FROM, to: TO, now: NOW };
const TPL = `<zen-rate-bars [readings]="readings" [segments]="segments" [from]="from" [to]="to" [now]="now" [target]="300" unit="pcs" timeZone="UTC" />`;

const bars = () => [...document.querySelectorAll<HTMLElement>("[data-tone]")];

describe("RateBars", () => {
  it("one bar per two-minute bucket, coloured by state; the stop is a red stub", async () => {
    await render(TPL, { imports, componentProperties: props });
    const b = bars();
    expect(b).toHaveLength(30);
    expect(b[11]).toHaveAttribute("data-tone", "down");
    expect(b[11]).toHaveClass("zen-bg-zen-state-down");
    expect(b[11].getBoundingClientRect().height).toBeCloseTo(3, 0);
    expect(b[0]).toHaveClass("zen-bg-zen-state-running", "zen-rounded-t-zen-sm");
  });

  it("heights are the rate over a top 10% above the largest of target and rates", async () => {
    await render(TPL, { imports, componentProperties: props });
    const b = bars();
    // 5/min = 300/h; top = 300 * 1.1 = 330.
    expect(parseFloat(b[0].style.height)).toBeCloseTo((300 / 330) * 100, 3);
    // 3/min in the slow stretch = 180/h.
    expect(parseFloat(b[19].style.height)).toBeCloseTo((180 / 330) * 100, 3);
    const line = document.querySelector<HTMLElement>(".zen-border-dashed")!;
    expect(parseFloat(line.style.bottom)).toBeCloseTo((300 / 330) * 100, 3);
  });

  it("the bucket containing now is partial: hatched and faded, its title says so", async () => {
    await render(TPL, { imports, componentProperties: props });
    const last = bars().at(-1)!;
    expect(last).toHaveAttribute("data-partial", "");
    expect(last).toHaveClass("zen-opacity-50");
    expect(last.style.backgroundImage).toContain("repeating-linear-gradient");
    expect(last.getAttribute("title")).toMatch(/\(still filling\)$/);
    expect(bars()[0]).not.toHaveAttribute("data-partial");
    expect(bars()[0].style.backgroundImage).toBe("");
  });

  it("figures: the last complete bucket, the average, the target; the chart is hidden", async () => {
    await render(TPL, { imports, componentProperties: props });
    expect(screen.getByText("300 pcs per hour now")).toBeInTheDocument();
    expect(screen.getByText(/^\d+ pcs per hour average$/)).toBeInTheDocument();
    expect(screen.getByText("Target 300 pcs per hour")).toHaveClass("zen-text-zen-muted-fg");
    expect(bars()[0].closest("[aria-hidden]")).not.toBeNull();
  });

  it("no complete bucket: a dash; no target: no line", async () => {
    await render(`<zen-rate-bars [readings]="[]" [from]="from" [to]="to" [now]="from" />`, {
      imports,
      componentProperties: props,
    });
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(document.querySelector(".zen-border-dashed")).toBeNull();
  });

  it("the grid has one column per slot, so bars keep their place in time", async () => {
    await render(TPL, { imports, componentProperties: props });
    const grid = bars()[0].parentElement!;
    expect(grid.style.gridTemplateColumns).toBe("repeat(30, minmax(0px, 1fr))");
  });
});

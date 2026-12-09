import { render, screen } from "@testing-library/angular";
import { MicroBarChart, MicroBulletChart, MicroDeltaChart, MicroLineChart, MicroRadialChart } from "./micro-chart";

const imports = [MicroLineChart, MicroBarChart, MicroBulletChart, MicroDeltaChart, MicroRadialChart];
const REVENUE = [12, 15, 11, 18, 16, 22, 19, 25];

describe("Micro charts", () => {
  it("line: role=img, a derived label, points normalised into the padded box", async () => {
    await render(`<zen-micro-line-chart [values]="[0, 10, 5]" />`, { imports });
    const svg = screen.getByRole("img", { name: "Line chart, 3 points, rising" });
    expect(svg.tagName.toLowerCase()).toBe("svg");
    expect(svg).toHaveAttribute("width", "80");
    expect(svg).toHaveAttribute("height", "24");
    expect(svg).toHaveAttribute("viewBox", "0 0 80 24");
    expect(svg.querySelector("polyline")).toHaveAttribute("points", "2,22 40,2 78,12");
    expect(svg.querySelector("polygon")).toBeNull();
    expect(svg).toHaveClass("zen-inline-block", "zen-align-middle", "zen-text-zen-primary");
  });

  it("line: area fills under it; a flat series sits in the middle; a falling one says so", async () => {
    await render(
      `<zen-micro-line-chart [values]="[3, 3]" area /><zen-micro-line-chart [values]="[9, 1]" color="error" label="Churn" />`,
      { imports },
    );
    const flat = screen.getByRole("img", { name: "Line chart, 2 points, flat" });
    expect(flat.querySelector("polyline")).toHaveAttribute("points", "2,12 78,12");
    expect(flat.querySelector("polygon")).toHaveAttribute("points", "2,22 2,12 78,12 78,22");
    expect(flat.querySelector("polygon")).toHaveAttribute("opacity", "0.15");
    expect(screen.getByRole("img", { name: "Churn" })).toHaveClass("zen-text-zen-error");
  });

  it("an empty series renders nothing", async () => {
    await render(`<zen-micro-line-chart [values]="[]" /><zen-micro-bar-chart [values]="[]" />`, { imports });
    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });

  it("bar: range baseline stretches the values, with a 2px floor", async () => {
    await render(`<zen-micro-bar-chart [values]="[1, 2, 3]" [width]="34" />`, { imports });
    const rects = [...screen.getByRole("img", { name: "Bar chart, 3 bars" }).querySelectorAll("rect")];
    expect(rects.map((r) => [r.getAttribute("x"), r.getAttribute("y"), r.getAttribute("width"), r.getAttribute("height")])).toEqual([
      ["0", "22", "10", "2"],
      ["12", "12", "10", "12"],
      ["24", "0", "10", "24"],
    ]);
  });

  it("bar: zero baseline measures from zero; negatives hang below it", async () => {
    await render(`<zen-micro-bar-chart [values]="[30, -10]" [width]="22" [height]="40" baseline="zero" />`, { imports });
    const [up, down] = [...screen.getByRole("img").querySelectorAll("rect")];
    // span 40, zero line at y=30.
    expect([up.getAttribute("y"), up.getAttribute("height")]).toEqual(["0", "30"]);
    expect([down.getAttribute("y"), down.getAttribute("height")]).toEqual(["30", "10"]);
  });

  it("bullet: track, value bar and a target tick, named in words", async () => {
    await render(`<zen-micro-bullet-chart [value]="82" [target]="75" />`, { imports });
    const svg = screen.getByRole("img", { name: "82 of 100, target 75" });
    const [track, value, tick] = [...svg.querySelectorAll("rect")];
    expect(track).toHaveAttribute("fill", "var(--zen-color-muted)");
    expect(track).toHaveAttribute("y", "3");
    expect(value).toHaveAttribute("width", String(0.82 * 80));
    expect(tick).toHaveAttribute("x", "60");
    expect(tick).toHaveAttribute("height", "12");
    expect(svg).toHaveAttribute("height", "12");
  });

  it("bullet: no target, no tick; the value clamps to the track", async () => {
    await render(`<zen-micro-bullet-chart [value]="150" />`, { imports });
    const svg = screen.getByRole("img", { name: "150 of 100" });
    const rects = svg.querySelectorAll("rect");
    expect(rects).toHaveLength(2);
    expect(rects[1]).toHaveAttribute("width", "80");
  });

  it("delta colours itself from the direction unless told", async () => {
    await render(
      `<zen-micro-delta-chart [from]="40" [to]="52" /><zen-micro-delta-chart [from]="55" [to]="47" /><zen-micro-delta-chart [from]="2.1" [to]="3.4" color="error" />`,
      { imports },
    );
    expect(screen.getByRole("img", { name: "40 to 52, up 12" })).toHaveClass("zen-text-zen-success");
    expect(screen.getByRole("img", { name: "55 to 47, down 8" })).toHaveClass("zen-text-zen-error");
    expect(screen.getByRole("img", { name: /^2\.1 to 3\.4, up/ })).toHaveClass("zen-text-zen-error");
    const [before, after] = [...screen.getByRole("img", { name: "40 to 52, up 12" }).querySelectorAll("rect")];
    // w = (80 - 8) / 2 = 36; peak 52 over height - 6 = 18.
    expect(before).toHaveAttribute("width", "36");
    expect(after).toHaveAttribute("x", "44");
    expect(after).toHaveAttribute("height", "18");
    expect(Number(before.getAttribute("height"))).toBeCloseTo((40 / 52) * 18, 6);
    expect(before).toHaveAttribute("opacity", "0.5");
  });

  it("radial: a ring dashed to the fraction, rotated to start at the top; the value printed when asked", async () => {
    await render(`<zen-micro-radial-chart [value]="72" showValue />`, { imports });
    const svg = screen.getByRole("img", { name: "72 percent" });
    const circ = 2 * Math.PI * 17;
    const [, arc] = [...svg.querySelectorAll("circle")];
    expect(arc).toHaveAttribute("stroke-dasharray", `${circ * 0.72} ${circ}`);
    expect(arc).toHaveAttribute("r", "17");
    expect(svg.querySelector("g")).toHaveAttribute("transform", "rotate(-90 20 20)");
    expect(svg.querySelector("text")).toHaveTextContent("72");
    expect(svg.querySelector("text")).toHaveAttribute("font-size", "11");
  });

  it("radial: no value text below 32px", async () => {
    await render(`<zen-micro-radial-chart [value]="40" showValue [width]="24" [height]="24" />`, { imports });
    expect(screen.getByRole("img").querySelector("text")).toBeNull();
  });

  it("a caller's class lands on the svg, not the display: contents host", async () => {
    const { container } = await render(`<zen-micro-bar-chart [values]="v" class="zen-text-zen-warning x" label="Revenue" />`, {
      imports,
      componentProperties: { v: REVENUE },
    });
    const host = container.querySelector("zen-micro-bar-chart")!;
    expect(host).not.toHaveAttribute("class");
    expect(host).not.toHaveAttribute("label");
    expect(getComputedStyle(host).display).toBe("contents");
    const svg = screen.getByRole("img", { name: "Revenue" });
    expect(svg).toHaveClass("x", "zen-text-zen-warning");
    expect(svg).not.toHaveClass("zen-text-zen-primary");
    expect(getComputedStyle(svg).display).toBe("inline-block");
  });
});

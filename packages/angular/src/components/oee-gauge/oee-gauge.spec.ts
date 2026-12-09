import { render, screen } from "@testing-library/angular";
import { arcPath } from "@algorisys/zen-ui-core/chart";
import { gaugeAngle, oeeFromCounts } from "@algorisys/zen-ui-core/oee";
import { OeeGauge } from "./oee-gauge";

const imports = [OeeGauge];

describe("OeeGauge", () => {
  it("a meter named by its label, the value spoken with its band", async () => {
    await render(`<zen-oee-gauge [value]="0.724" />`, { imports });
    const meter = screen.getByRole("meter", { name: "OEE" });
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(meter).toHaveAttribute("aria-valuenow", "72.4");
    expect(meter).toHaveAttribute("aria-valuetext", "OEE 72.4%, Near target");
    expect(meter).toHaveAttribute("data-band", "fair");
    expect(meter.querySelector("text")).toHaveTextContent("72.4%");
    expect(screen.getByText("Near target")).toBeInTheDocument();
    expect(meter.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(meter).not.toHaveAttribute("value");
  });

  it("draws core's arcs: three zones, the track, and the fill to the value in the band's colour", async () => {
    await render(`<zen-oee-gauge [value]="0.52" />`, { imports });
    const paths = [...screen.getByRole("meter").querySelectorAll("path")];
    expect(paths.map((p) => p.getAttribute("d"))).toEqual([
      arcPath(60, 62, 57.5, 55.5, gaugeAngle(0), gaugeAngle(0.65)),
      arcPath(60, 62, 57.5, 55.5, gaugeAngle(0.65), gaugeAngle(0.85)),
      arcPath(60, 62, 57.5, 55.5, gaugeAngle(0.85), gaugeAngle(1)),
      arcPath(60, 62, 52, 38, -90, 90),
      arcPath(60, 62, 52, 38, -90, gaugeAngle(0.52)),
    ]);
    expect(paths[0].style.fill).toBe("var(--zen-color-error)");
    expect(paths[4].style.fill).toBe("var(--zen-color-error)");
    expect(screen.getByRole("meter")).toHaveAttribute("data-band", "poor");
  });

  it("null is no data: an empty track and a dash, never 0", async () => {
    await render(`<zen-oee-gauge [value]="null" />`, { imports });
    const meter = screen.getByRole("meter");
    expect(meter).not.toHaveAttribute("aria-valuenow");
    expect(meter).toHaveAttribute("aria-valuetext", "OEE, no data");
    expect(meter).toHaveAttribute("data-band", "none");
    expect(meter.querySelectorAll("path")).toHaveLength(4);
    expect(meter.querySelector("text")).toHaveTextContent("—");
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("over 100% prints as it is; aria-valuenow clamps", async () => {
    const r = oeeFromCounts({ plannedTime: 480, runTime: 450, idealCycleTime: 1.5, totalCount: 340, goodCount: 330 });
    await render(`<zen-oee-gauge label="Ideal cycle too slow" [value]="r.oee" [factors]="r" />`, {
      imports,
      componentProperties: { r },
    });
    const meter = screen.getByRole("meter", { name: "Ideal cycle too slow" });
    expect(meter).toHaveAttribute("aria-valuenow", "100");
    expect(meter.querySelector("text")!.textContent).toBe("103.1%");
    expect(screen.getByText("Performance").nextElementSibling).toHaveTextContent("113.3%");
  });

  it("factors: a definition list with a bar per factor; unknown factors are dashes", async () => {
    const r = oeeFromCounts({ plannedTime: 480, runTime: 0, idealCycleTime: 1, totalCount: 0, goodCount: 0 });
    await render(`<zen-oee-gauge [value]="r.oee" [factors]="r" />`, { imports, componentProperties: { r } });
    const terms = screen.getAllByRole("term").map((t) => t.textContent);
    expect(terms).toEqual(["Availability", "Performance", "Quality"]);
    const defs = screen.getAllByRole("definition");
    expect(defs.map((d) => d.textContent?.trim())).toEqual(["0%", "—", "—"]);
    expect(defs.every((d) => d.querySelector("span span") === null)).toBe(true);
  });

  it("factor bars are as wide as the factor", async () => {
    await render(`<zen-oee-gauge [value]="0.6" [factors]="{ availability: 0.875, performance: 0.9, quality: 0.95 }" />`, {
      imports,
    });
    const bar = screen.getAllByRole("definition")[0].querySelector<HTMLElement>("span span")!;
    expect(bar.style.width).toBe("87.5%");
  });

  it("bands move the targets; size sets the width; class merges", async () => {
    const { container } = await render(
      `<zen-oee-gauge [value]="0.724" [bands]="{ fair: 0.55, good: 0.7 }" size="lg" class="x" />`,
      { imports },
    );
    const host = container.querySelector("zen-oee-gauge")!;
    expect(host).toHaveAttribute("data-band", "good");
    expect(host).toHaveClass("zen-w-60", "x");
    expect(getComputedStyle(host).width).toBe("240px");
  });
});

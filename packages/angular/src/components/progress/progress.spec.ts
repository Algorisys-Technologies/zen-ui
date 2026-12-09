import { render, screen } from "@testing-library/angular";
import { Progress } from "./progress";

describe("Progress", () => {
  it("is a progressbar with Radix's ARIA for a determinate value", async () => {
    await render(`<zen-progress [value]="42" />`, { imports: [Progress] });
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveAttribute("aria-valuetext", "42%");
    expect(bar).toHaveAttribute("data-state", "loading");
    expect(bar).toHaveAttribute("data-value", "42");
    expect(bar).toHaveAttribute("data-max", "100");
  });

  it("translates the indicator by the remaining percentage", async () => {
    const { container } = await render(`<zen-progress [value]="42" />`, { imports: [Progress] });
    const indicator = container.querySelector("zen-progress > div") as HTMLElement;
    expect(indicator.style.transform).toBe("translateX(-58%)");
    expect(indicator).toHaveAttribute("data-state", "loading");
  });

  it("is complete at max", async () => {
    await render(`<zen-progress [value]="100" />`, { imports: [Progress] });
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "complete");
  });

  it("is indeterminate with no value (null): no aria-valuenow / valuetext", async () => {
    await render(`<zen-progress [value]="null" />`, { imports: [Progress] });
    const bar = screen.getByRole("progressbar");
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).not.toHaveAttribute("aria-valuetext");
    expect(bar).toHaveAttribute("data-state", "indeterminate");
  });

  it("treats an out-of-range value as indeterminate, like Radix", async () => {
    await render(`<zen-progress [value]="150" />`, { imports: [Progress] });
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate");
  });

  it("honours max and getValueLabel", async () => {
    await render(`<zen-progress [value]="3" [max]="4" [getValueLabel]="label" />`, {
      imports: [Progress],
      componentProperties: { label: (v: number, m: number) => `${v} of ${m} steps` },
    });
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuemax", "4");
    expect(bar).toHaveAttribute("aria-valuetext", "3 of 4 steps");
  });

  it("updates aria-valuenow when the value changes", async () => {
    const { rerender } = await render(`<zen-progress [value]="v" />`, {
      imports: [Progress],
      componentProperties: { v: 10 },
    });
    await rerender({ componentProperties: { v: 80 } });
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "80");
  });

  it("maps size and color to the track and fill classes; class merges", async () => {
    const { container } = await render(`<zen-progress [value]="55" size="lg" color="success" class="zen-h-6 x" />`, {
      imports: [Progress],
    });
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveClass("zen-rounded-zen-full", "zen-bg-zen-muted", "zen-h-6", "x");
    expect(bar).not.toHaveClass("zen-h-3");
    expect(container.querySelector("zen-progress > div")).toHaveClass("zen-bg-zen-success");
    expect(getComputedStyle(bar).display).toBe("block");
  });

  it("defaults to md / primary", async () => {
    const { container } = await render(`<zen-progress [value]="1" />`, { imports: [Progress] });
    expect(screen.getByRole("progressbar")).toHaveClass("zen-h-2");
    expect(container.querySelector("zen-progress > div")).toHaveClass("zen-bg-zen-primary");
  });
});

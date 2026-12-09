import { render, screen } from "@testing-library/angular";
import { ProductionProgress } from "./production-progress";

const imports = [ProductionProgress];

describe("ProductionProgress", () => {
  it("a labelled progressbar: good of target, scrap drawn but not counted", async () => {
    await render(`<zen-production-progress label="WO-10043" [target]="500" [good]="440" [scrap]="40" />`, { imports });
    const bar = screen.getByRole("progressbar", { name: "WO-10043" });
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "500");
    expect(bar).toHaveAttribute("aria-valuenow", "440");
    expect(bar).toHaveAttribute("aria-valuetext", "440 of 500 good · 40 scrap · 60 to go");
    expect(screen.getByText("440 of 500 good · 40 scrap · 60 to go")).toBeInTheDocument();
    const good = bar.querySelector<HTMLElement>('[data-part="good"]')!;
    const scrap = bar.querySelector<HTMLElement>('[data-part="scrap"]')!;
    expect(good.style.width).toBe("88%");
    expect(good).toHaveClass("zen-bg-zen-primary");
    expect(scrap.style.width).toBe("8%");
    expect(scrap).toHaveClass("zen-bg-zen-error");
  });

  it("3 of 5,000 still gets a 2px sliver; nothing started draws nothing", async () => {
    await render(
      `<zen-production-progress label="a" [target]="5000" [good]="3" /><zen-production-progress label="b" [target]="5000" [good]="0" />`,
      { imports },
    );
    const [a, b] = screen.getAllByRole("progressbar");
    const sliver = a.querySelector<HTMLElement>('[data-part="good"]')!;
    expect(sliver.getBoundingClientRect().width).toBeGreaterThanOrEqual(2);
    expect(b.querySelector('[data-part="good"]')).toBeNull();
  });

  it("done turns good to success; over target is reported and valuenow clamps", async () => {
    await render(
      `<zen-production-progress label="d" [target]="500" [good]="500" [scrap]="6" /><zen-production-progress label="o" [target]="500" [good]="512" [scrap]="8" />`,
      { imports },
    );
    const [done, over] = screen.getAllByRole("progressbar");
    expect(done.querySelector('[data-part="good"]')).toHaveClass("zen-bg-zen-success");
    expect(done).toHaveAttribute("aria-valuetext", "500 of 500 good · 6 scrap · Done");
    expect(over).toHaveAttribute("aria-valuenow", "500");
    expect(over).toHaveAttribute("aria-valuetext", "512 of 500 good · 8 scrap · 12 over target");
  });

  it("segments: full, partial and empty units, counted in words", async () => {
    await render(
      `<zen-production-progress label="pack" [target]="500" [good]="361" [segments]="{ size: 12, count: 42, unit: 'cartons' }" />`,
      { imports },
    );
    const units = [...document.querySelectorAll<HTMLElement>("[data-fill]")];
    expect(units).toHaveLength(42);
    expect(units.filter((u) => u.dataset["fill"] === "1")).toHaveLength(30);
    const partial = units[30];
    expect(Number(partial.dataset["fill"])).toBeCloseTo(1 / 12);
    expect(partial.querySelector<HTMLElement>("span")!.style.height).toMatch(/^8\.33/);
    expect(units[31].dataset["fill"]).toBe("0");
    expect(screen.getByText("30 of 42 cartons")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuetext",
      "361 of 500 good · 139 to go. 30 of 42 cartons",
    );
  });

  it("hideText drops the lines but keeps the accessible text; sm is thin", async () => {
    const { container } = await render(
      `<zen-production-progress size="sm" hideText label="WO-1" [target]="500" [good]="361" [scrap]="19" class="x" />`,
      { imports },
    );
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveClass("zen-h-1.5");
    expect(screen.queryByText(/to go/, { selector: "span" })).toBeNull();
    expect(bar).toHaveAttribute("aria-valuetext", "361 of 500 good · 19 scrap · 139 to go");
    const host = container.querySelector("zen-production-progress")!;
    expect(host).toHaveClass("zen-flex", "x");
    expect(host).not.toHaveAttribute("label");
  });
});

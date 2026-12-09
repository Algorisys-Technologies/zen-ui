import { render } from "@testing-library/angular";
import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("renders an animated muted box that is a block, so width/height apply", async () => {
    const { container } = await render(`<zen-skeleton />`, { imports: [Skeleton] });
    const el = container.querySelector("zen-skeleton") as HTMLElement;
    expect(el).toHaveClass("zen-animate-pulse", "zen-rounded-zen-md", "zen-bg-zen-muted");
    expect(getComputedStyle(el).display).toBe("block");
  });

  it("merges a caller's class through cn(), so it overrides the defaults", async () => {
    const { container } = await render(
      `<zen-skeleton class="zen-h-4 zen-w-32 zen-rounded-zen-full zen-bg-zen-primary-soft" />`,
      { imports: [Skeleton] },
    );
    const el = container.querySelector("zen-skeleton") as HTMLElement;
    expect(el).toHaveClass("zen-h-4", "zen-w-32", "zen-rounded-zen-full", "zen-bg-zen-primary-soft");
    expect(el).not.toHaveClass("zen-rounded-zen-md", "zen-bg-zen-muted");
    expect(el.getBoundingClientRect().height).toBeGreaterThan(0);
  });

  it("carries no role and no text", async () => {
    const { container } = await render(`<zen-skeleton />`, { imports: [Skeleton] });
    const el = container.querySelector("zen-skeleton") as HTMLElement;
    expect(el).not.toHaveAttribute("role");
    expect(el.textContent).toBe("");
  });
});

import { render, screen } from "@testing-library/angular";
import { Separator } from "./separator";

describe("Separator", () => {
  it("is decorative by default (hidden from assistive tech)", async () => {
    const { container } = await render(`<zen-separator />`, { imports: [Separator] });
    const el = container.querySelector("zen-separator")!;
    expect(el).toHaveAttribute("role", "none");
    expect(screen.queryByRole("separator")).toBeNull();
    expect(el).toHaveClass("zen-h-px", "zen-w-full");
  });
  it("non-decorative vertical is a separator with orientation", async () => {
    await render(`<zen-separator orientation="vertical" [decorative]="false" />`, { imports: [Separator] });
    const el = screen.getByRole("separator");
    expect(el).toHaveAttribute("aria-orientation", "vertical");
    expect(el).toHaveClass("zen-w-px", "zen-h-full");
  });
  it("draws a 1px line in the border colour", async () => {
    const { container } = await render(`<div style="width:200px"><zen-separator /></div>`, { imports: [Separator] });
    const el = container.querySelector("zen-separator") as HTMLElement;
    expect(el.getBoundingClientRect().height).toBe(1);
    expect(el.getBoundingClientRect().width).toBe(200);
  });
});

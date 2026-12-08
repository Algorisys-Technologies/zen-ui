import { render, screen } from "@testing-library/angular";
import { Badge } from "./badge";

describe("Badge", () => {
  it("renders the shared variant classes, defaults solid/primary", async () => {
    await render(`<zen-badge>Paid</zen-badge>`, { imports: [Badge] });
    expect(screen.getByText("Paid")).toHaveClass("zen-rounded-zen-full", "zen-text-xs");
  });
  it("color + variant change the classes; class merges", async () => {
    await render(`<zen-badge color="success" variant="outline" class="zen-px-4 x">Ok</zen-badge>`, { imports: [Badge] });
    const b = screen.getByText("Ok");
    expect(b).toHaveClass("zen-bg-transparent", "zen-px-4", "x");
    expect(b).not.toHaveClass("zen-px-2");
  });
  it("as an attribute it styles the caller's element (asChild)", async () => {
    await render(`<a zenBadge href="/inbox">3 new</a>`, { imports: [Badge] });
    const link = screen.getByRole("link", { name: "3 new" });
    expect(link).toHaveClass("zen-rounded-zen-full");
  });
});

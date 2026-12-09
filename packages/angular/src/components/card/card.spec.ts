import { render, screen } from "@testing-library/angular";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

const PARTS = [Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter];

describe("Card", () => {
  it("renders the compound layout: a level-3 title, a description, content and footer", async () => {
    await render(
      `<zen-card data-testid="card">
        <zen-card-header data-testid="header">
          <h3 zenCardTitle>Account</h3>
          <p zenCardDescription>Your billing + contact info.</p>
        </zen-card-header>
        <zen-card-content data-testid="content">Body</zen-card-content>
        <zen-card-footer data-testid="footer"><button>Manage</button></zen-card-footer>
      </zen-card>`,
      { imports: PARTS },
    );
    const title = screen.getByRole("heading", { level: 3, name: "Account" });
    expect(title).toHaveClass("zen-text-base", "zen-font-semibold", "zen-m-0");
    expect(screen.getByText("Your billing + contact info.")).toHaveClass("zen-text-sm", "zen-text-zen-muted-fg");
    expect(screen.getByTestId("header")).toHaveClass("zen-flex", "zen-flex-col", "zen-p-zen-card", "zen-pb-3");
    expect(screen.getByTestId("content")).toHaveClass("zen-p-zen-card", "zen-pt-0");
    expect(screen.getByTestId("footer")).toHaveClass("zen-flex", "zen-border-t", "zen-pt-3");
    expect(screen.getByRole("button", { name: "Manage" })).toBeInTheDocument();
  });

  it("defaults to outlined, no padding, and lays out as a block", async () => {
    await render(`<zen-card data-testid="card">x</zen-card>`, { imports: [Card] });
    const card = screen.getByTestId("card");
    expect(card).toHaveClass("zen-rounded-zen-md", "zen-border", "zen-border-zen-border", "zen-bg-zen-background");
    expect(card).not.toHaveClass("zen-shadow-zen-sm");
    expect(card).not.toHaveClass("zen-p-zen-card");
    expect(getComputedStyle(card).display).toBe("block");
  });

  it("variant and padding inputs change the classes", async () => {
    await render(
      `<zen-card data-testid="e" variant="elevated" padding="md">e</zen-card>
       <zen-card data-testid="g" variant="ghost" padding="lg">g</zen-card>
       <zen-card data-testid="s" padding="sm">s</zen-card>`,
      { imports: [Card] },
    );
    expect(screen.getByTestId("e")).toHaveClass("zen-shadow-zen-sm", "zen-p-zen-card");
    expect(screen.getByTestId("g")).toHaveClass("zen-border-transparent", "zen-p-6");
    expect(screen.getByTestId("s")).toHaveClass("zen-p-3");
  });

  it("merges a caller's class through cn() on every part", async () => {
    await render(
      `<zen-card data-testid="card" padding="md" class="zen-p-2 extra">
        <zen-card-header data-testid="header" class="zen-gap-4">
          <h3 zenCardTitle class="zen-text-lg">T</h3>
          <p zenCardDescription class="zen-text-xs">D</p>
        </zen-card-header>
        <zen-card-content data-testid="content" class="zen-pt-2">C</zen-card-content>
        <zen-card-footer data-testid="footer" class="zen-gap-4">F</zen-card-footer>
      </zen-card>`,
      { imports: PARTS },
    );
    const card = screen.getByTestId("card");
    expect(card).toHaveClass("zen-p-2", "extra", "zen-rounded-zen-md", "zen-border");
    expect(card).not.toHaveClass("zen-p-zen-card");
    expect(screen.getByTestId("header")).toHaveClass("zen-gap-4", "zen-flex-col");
    expect(screen.getByTestId("header")).not.toHaveClass("zen-gap-1");
    expect(screen.getByRole("heading", { name: "T" })).toHaveClass("zen-text-lg");
    expect(screen.getByRole("heading", { name: "T" })).not.toHaveClass("zen-text-base");
    expect(screen.getByText("D")).toHaveClass("zen-text-xs");
    expect(screen.getByText("D")).not.toHaveClass("zen-text-sm");
    expect(screen.getByTestId("content")).toHaveClass("zen-pt-2");
    expect(screen.getByTestId("content")).not.toHaveClass("zen-pt-0");
    expect(screen.getByTestId("footer")).toHaveClass("zen-gap-4", "zen-border-t");
    expect(screen.getByTestId("footer")).not.toHaveClass("zen-gap-2");
  });
});

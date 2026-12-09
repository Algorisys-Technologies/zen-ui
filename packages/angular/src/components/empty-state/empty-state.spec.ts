import { render, screen } from "@testing-library/angular";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from "./empty-state";

const PARTS = [EmptyState, EmptyStateIcon, EmptyStateTitle, EmptyStateDescription, EmptyStateActions];

describe("EmptyState", () => {
  it("is a status region with a hidden icon, a level-3 title, a description and actions", async () => {
    await render(
      `<zen-empty-state>
        <zen-empty-state-icon data-testid="icon"><svg></svg></zen-empty-state-icon>
        <h3 zenEmptyStateTitle>No invoices yet</h3>
        <p zenEmptyStateDescription>Create your first invoice.</p>
        <zen-empty-state-actions data-testid="actions"><button>New invoice</button></zen-empty-state-actions>
      </zen-empty-state>`,
      { imports: PARTS },
    );
    const status = screen.getByRole("status");
    expect(status).toHaveClass("zen-flex", "zen-flex-col", "zen-items-center", "zen-text-center", "zen-text-zen-foreground");
    const title = screen.getByRole("heading", { level: 3, name: "No invoices yet" });
    expect(title).toHaveClass("zen-text-base", "zen-font-semibold", "zen-m-0");
    expect(screen.getByText("Create your first invoice.")).toHaveClass(
      "zen-text-sm",
      "zen-text-zen-muted-fg",
      "zen-max-w-[40ch]",
      "zen-leading-relaxed",
    );
    const icon = screen.getByTestId("icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("zen-inline-flex", "zen-h-12", "zen-w-12", "zen-rounded-zen-full", "zen-bg-zen-muted");
    expect(screen.getByTestId("actions")).toHaveClass(
      "zen-flex",
      "zen-flex-wrap",
      "zen-justify-center",
      "zen-gap-2",
      "zen-mt-2",
    );
    expect(screen.getByRole("button", { name: "New invoice" })).toBeInTheDocument();
  });

  it("defaults to md and not bordered", async () => {
    await render(`<zen-empty-state>x</zen-empty-state>`, { imports: [EmptyState] });
    const s = screen.getByRole("status");
    expect(s).toHaveClass("zen-py-10", "zen-px-6", "zen-gap-3");
    expect(s).not.toHaveClass("zen-border-dashed");
  });

  it("size and bordered inputs change the classes", async () => {
    await render(
      `<zen-empty-state data-testid="sm" size="sm">a</zen-empty-state>
       <zen-empty-state data-testid="lg" size="lg" bordered>b</zen-empty-state>`,
      { imports: [EmptyState] },
    );
    expect(screen.getByTestId("sm")).toHaveClass("zen-py-6", "zen-px-3", "zen-gap-1.5");
    expect(screen.getByTestId("lg")).toHaveClass(
      "zen-py-16",
      "zen-gap-4",
      "zen-border-2",
      "zen-border-dashed",
      "zen-bg-zen-muted",
      "zen-rounded-zen-md",
    );
  });

  it("merges a caller's class through cn() on every part", async () => {
    await render(
      `<zen-empty-state class="zen-py-2 extra">
        <zen-empty-state-icon data-testid="icon" class="zen-h-8"></zen-empty-state-icon>
        <h3 zenEmptyStateTitle class="zen-text-lg">T</h3>
        <p zenEmptyStateDescription class="zen-max-w-full">D</p>
        <zen-empty-state-actions data-testid="actions" class="zen-mt-4">A</zen-empty-state-actions>
      </zen-empty-state>`,
      { imports: PARTS },
    );
    const s = screen.getByRole("status");
    expect(s).toHaveClass("zen-py-2", "extra");
    expect(s).not.toHaveClass("zen-py-10");
    expect(screen.getByTestId("icon")).not.toHaveClass("zen-h-12");
    expect(screen.getByRole("heading", { name: "T" })).not.toHaveClass("zen-text-base");
    expect(screen.getByText("D")).not.toHaveClass("zen-max-w-[40ch]");
    expect(screen.getByTestId("actions")).not.toHaveClass("zen-mt-2");
  });
});

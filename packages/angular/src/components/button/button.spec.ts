import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Button } from "./button";

describe("Button", () => {
  it("renders a native button with type=button by default", async () => {
    await render(`<button zenButton>Save</button>`, { imports: [Button] });
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveAttribute("type", "button");
  });

  it("keeps an explicit type", async () => {
    await render(`<button zenButton type="submit">Go</button>`, { imports: [Button] });
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("applies the shared variant classes (defaults: solid / primary / md)", async () => {
    await render(`<button zenButton>Save</button>`, { imports: [Button] });
    const btn = screen.getByRole("button");
    expect(btn).toHaveClass("zen-h-zen-control", "zen-rounded-zen-md");
  });

  it("maps size and shape inputs to classes", async () => {
    await render(`<button zenButton size="lg" shape="block">Save</button>`, { imports: [Button] });
    const btn = screen.getByRole("button");
    expect(btn).toHaveClass("zen-h-11", "zen-w-full");
    expect(btn).not.toHaveClass("zen-h-zen-control");
  });

  it("merges a caller's class through cn(), so it overrides the variant", async () => {
    await render(`<button zenButton class="zen-h-20 my-own">Save</button>`, { imports: [Button] });
    const btn = screen.getByRole("button");
    expect(btn).toHaveClass("zen-h-20", "my-own");
    expect(btn).not.toHaveClass("zen-h-zen-control");
  });

  it("fires click, and not when disabled", async () => {
    const onClick = vi.fn();
    const { rerender } = await render(`<button zenButton [disabled]="disabled" (click)="onClick()">Save</button>`, {
      imports: [Button],
      componentProperties: { onClick, disabled: false },
    });
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);

    await rerender({ componentProperties: { onClick, disabled: true } });
    expect(screen.getByRole("button")).toBeDisabled();
    // The real stylesheet gives disabled buttons pointer-events:none, which
    // user-event honours; skip that check to prove the DISABLED attribute alone
    // stops the click.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("loading disables, marks aria-busy and swaps the left icon for a spinner", async () => {
    await render(
      `<button zenButton loading><span iconLeft data-testid="l"></span>Save<span iconRight data-testid="r"></span></button>`,
      { imports: [Button] },
    );
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(btn).toHaveAttribute("data-loading");
    expect(btn.querySelector("svg.zen-animate-spin")).not.toBeNull();
    expect(screen.queryByTestId("l")).toBeNull();
    expect(screen.queryByTestId("r")).toBeNull();
  });

  it("projects icons in order when not loading", async () => {
    await render(`<button zenButton><i iconLeft>L</i>Save<i iconRight>R</i></button>`, { imports: [Button] });
    expect(screen.getByRole("button").textContent?.replace(/\s/g, "")).toBe("LSaveR");
  });

  it("on an anchor: no type, and disabled becomes aria-disabled", async () => {
    await render(`<a zenButton href="/x" disabled>Orders</a>`, { imports: [Button] });
    const link = screen.getByRole("link", { name: "Orders" });
    expect(link).not.toHaveAttribute("type");
    expect(link).not.toHaveAttribute("disabled");
    expect(link).toHaveAttribute("aria-disabled", "true");
  });
});

import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Label, labelVariants } from "./label";
import { Checkbox } from "../checkbox/checkbox";

describe("Label", () => {
  it("is a native <label> whose `for` names the control and focuses it on click", async () => {
    await render(`<label zenLabel for="email">Email</label><input id="email" type="email" />`, { imports: [Label] });
    const label = screen.getByText("Email");
    expect(label.tagName).toBe("LABEL");
    const field = screen.getByRole("textbox", { name: "Email" });
    await userEvent.click(label);
    expect(field).toHaveFocus();
  });

  it("md by default; sizes map to text classes; class merges last", async () => {
    await render(
      `<label zenLabel>Md</label><label zenLabel size="sm">Sm</label><label zenLabel size="lg" class="zen-text-2xl extra">Lg</label>`,
      { imports: [Label] },
    );
    // zen-leading-none is merged away by the size's text-* (it sets line-height) — the same in React.
    expect(screen.getByText("Md")).toHaveClass("zen-text-sm", "zen-font-medium", "zen-text-zen-foreground");
    expect(screen.getByText("Sm")).toHaveClass("zen-text-xs");
    const lg = screen.getByText("Lg");
    expect(lg).toHaveClass("zen-text-2xl", "extra");
    expect(lg).not.toHaveClass("zen-text-base");
  });

  it("required adds a decorative asterisk and an sr-only '(required)' to the name", async () => {
    await render(`<label zenLabel for="n" required>Legal name</label><input id="n" />`, { imports: [Label] });
    const star = screen.getByText("*");
    expect(star).toHaveAttribute("aria-hidden", "true");
    expect(star).toHaveClass("zen-text-zen-error");
    expect(screen.getByText("(required)")).toHaveClass("zen-sr-only");
    expect(screen.getByRole("textbox", { name: "Legal name (required)" })).toBeInTheDocument();
  });

  it("no required marker by default", async () => {
    await render(`<label zenLabel>Plain</label>`, { imports: [Label] });
    expect(screen.queryByText("*")).toBeNull();
  });

  it("disabled dims and sets data-disabled; peer-disabled classes are always present", async () => {
    await render(`<label zenLabel disabled>Off</label><label zenLabel>On</label>`, { imports: [Label] });
    const off = screen.getByText("Off");
    expect(off).toHaveAttribute("data-disabled", "");
    expect(off).toHaveClass("zen-cursor-not-allowed", "zen-opacity-70");
    const on = screen.getByText("On");
    expect(on).not.toHaveAttribute("data-disabled");
    expect(on).not.toHaveClass("zen-opacity-70");
    expect(on).toHaveClass("peer-disabled:zen-cursor-not-allowed", "peer-disabled:zen-opacity-70");
  });

  it("dims beside a disabled zen-peer Checkbox (peer-disabled is live CSS)", async () => {
    await render(
      `<div><button zenCheckbox id="t" disabled></button><label zenLabel for="t">Accept</label></div>`,
      { imports: [Label, Checkbox] },
    );
    expect(getComputedStyle(screen.getByText("Accept")).opacity).toBe("0.7");
  });

  it("labelVariants is React's table", () => {
    expect(labelVariants({ size: "lg", disabled: true })).toContain("zen-text-base");
    expect(labelVariants({})).toContain("zen-text-sm");
  });
});

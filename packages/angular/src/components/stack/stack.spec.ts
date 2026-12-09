import { render, screen } from "@testing-library/angular";
import { Stack } from "./stack";

describe("Stack", () => {
  it("is a flex column by default, with no gap, padding, wrap, align or justify", async () => {
    await render(`<zen-stack data-testid="s"><span>a</span><span>b</span></zen-stack>`, { imports: [Stack] });
    const s = screen.getByTestId("s");
    expect(s).toHaveClass("zen-flex", "zen-flex-col");
    expect(s).not.toHaveClass("zen-flex-row", "zen-flex-wrap");
    expect(s.className).not.toMatch(/zen-items-|zen-justify-/);
    expect(s.style.gap).toBe("");
    expect(s.style.padding).toBe("");
    expect(getComputedStyle(s).display).toBe("flex");
    expect(getComputedStyle(s).flexDirection).toBe("column");
  });

  it("direction, align, justify and wrap map to React's utilities", async () => {
    await render(`<zen-stack data-testid="s" direction="row" align="center" justify="between" wrap>x</zen-stack>`, {
      imports: [Stack],
    });
    const s = screen.getByTestId("s");
    expect(s).toHaveClass("zen-flex-row", "zen-items-center", "zen-justify-between", "zen-flex-wrap");
    expect(s).not.toHaveClass("zen-flex-col");
    expect(getComputedStyle(s).justifyContent).toBe("space-between");
    expect(getComputedStyle(s).flexWrap).toBe("wrap");
  });

  it.each([
    ["start", "zen-items-start"],
    ["end", "zen-items-end"],
    ["stretch", "zen-items-stretch"],
  ] as const)("align=%s -> %s", async (align, cls) => {
    await render(`<zen-stack data-testid="s" align="${align}">x</zen-stack>`, { imports: [Stack] });
    expect(screen.getByTestId("s")).toHaveClass(cls);
  });

  it.each([
    ["start", "zen-justify-start"],
    ["center", "zen-justify-center"],
    ["end", "zen-justify-end"],
  ] as const)("justify=%s -> %s", async (justify, cls) => {
    await render(`<zen-stack data-testid="s" justify="${justify}">x</zen-stack>`, { imports: [Stack] });
    expect(screen.getByTestId("s")).toHaveClass(cls);
  });

  it("gap and padding: a number is px, a string is any CSS length", async () => {
    await render(
      `<zen-stack data-testid="a" [gap]="8" [padding]="12">x</zen-stack>
       <zen-stack data-testid="b" gap="1rem" padding="0.5rem">y</zen-stack>
       <zen-stack data-testid="c" gap="6">z</zen-stack>`,
      { imports: [Stack] },
    );
    expect(screen.getByTestId("a").style.gap).toBe("8px");
    expect(screen.getByTestId("a").style.padding).toBe("12px");
    expect(screen.getByTestId("b").style.gap).toBe("1rem");
    expect(screen.getByTestId("b").style.padding).toBe("0.5rem");
    // A bare number written as a static attribute arrives as a string; it means px.
    expect(screen.getByTestId("c").style.gap).toBe("6px");
  });

  it("a caller's style wins over gap, as React spreads style last", async () => {
    await render(
      `<zen-stack data-testid="s" [gap]="8" [padding]="4" style="gap: 3px; padding-left: 1px">x</zen-stack>
       <zen-stack data-testid="t" [gap]="8" style="color: red">y</zen-stack>`,
      { imports: [Stack] },
    );
    const s = screen.getByTestId("s");
    expect(s.style.gap).toBe("3px");
    expect(s.style.paddingTop).toBe("4px");
    // the rest of a caller's style survives beside the bound properties
    expect(screen.getByTestId("t").style.color).toBe("red");
    expect(screen.getByTestId("t").style.gap).toBe("8px");
  });

  it("merges a caller's class through cn()", async () => {
    await render(`<zen-stack data-testid="s" class="zen-h-24 zen-flex-row">x</zen-stack>`, { imports: [Stack] });
    const s = screen.getByTestId("s");
    expect(s).toHaveClass("zen-h-24", "zen-flex-row", "zen-flex");
    expect(s).not.toHaveClass("zen-flex-col");
  });

  it("a row follows the writing direction in RTL", async () => {
    await render(`<div dir="rtl"><zen-stack direction="row"><span>first</span><span>second</span></zen-stack></div>`, {
      imports: [Stack],
    });
    const first = screen.getByText("first").getBoundingClientRect();
    const second = screen.getByText("second").getBoundingClientRect();
    expect(first.left).toBeGreaterThan(second.left);
  });
});

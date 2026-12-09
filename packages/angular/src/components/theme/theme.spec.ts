import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { Theme } from "./theme";

const imports = [Theme];
/** A token read where an element sits — what a themed component would paint with. */
const token = (el: Element, name = "--zen-color-background") => getComputedStyle(el).getPropertyValue(name).trim();
const bg = (el: Element) => getComputedStyle(el).backgroundColor;

describe("Theme", () => {
  it("puts data-theme on a block element, as React's <div data-theme>", async () => {
    await render(`<zen-theme name="dark" data-testid="t" class="zen-p-4">x</zen-theme>`, { imports });
    const t = screen.getByTestId("t");
    expect(t).toHaveAttribute("data-theme", "dark");
    expect(getComputedStyle(t).display).toBe("block");
    expect(t).toHaveClass("zen-p-4");
    expect(getComputedStyle(t).paddingTop).toBe("16px");
  });

  it("rebinds the tokens for its subtree only, and the nearest theme wins", async () => {
    await render(
      `<p data-testid="outside" class="zen-bg-zen-background">o</p>
       <zen-theme name="dark">
         <p data-testid="dark" class="zen-bg-zen-background">d</p>
         <zen-theme name="zen-theme"><p data-testid="inner" class="zen-bg-zen-background">i</p></zen-theme>
       </zen-theme>
       <zen-theme name="zen-theme"><p data-testid="ref" class="zen-bg-zen-background">r</p></zen-theme>`,
      { imports },
    );
    const outside = screen.getByTestId("outside");
    const dark = screen.getByTestId("dark");
    const inner = screen.getByTestId("inner");
    expect(token(dark)).not.toBe(token(outside));
    expect(bg(dark)).not.toBe(bg(outside));
    expect(bg(inner)).not.toBe(bg(dark));
    // The nested one is zen-theme's palette, the same as a top-level zen-theme.
    expect(token(inner, "--zen-color-primary")).toBe(token(screen.getByTestId("ref"), "--zen-color-primary"));
    expect(token(inner, "--zen-color-primary")).not.toBe(token(dark, "--zen-color-primary"));
    expect(document.documentElement.getAttribute("data-theme")).not.toBe("dark");
  });

  it("transparent is display: contents, so grid children stay grid items", async () => {
    await render(
      `<div style="display: grid; grid-template-columns: 1fr 1fr; width: 400px">
         <zen-theme name="dark" transparent><div data-testid="a">a</div><div data-testid="b">b</div></zen-theme>
       </div>`,
      { imports },
    );
    expect(getComputedStyle(screen.getByTestId("a").parentElement!).display).toBe("contents");
    const a = screen.getByTestId("a").getBoundingClientRect();
    const b = screen.getByTestId("b").getBoundingClientRect();
    expect(a.top).toBe(b.top);
    expect(Math.round(b.left - a.left)).toBe(200);
  });

  it("follows a changed name", async () => {
    @Component({ imports, template: `<zen-theme [name]="n()" data-testid="t"><p data-testid="p">p</p></zen-theme>` })
    class Host {
      readonly n = signal<"dark" | "paper">("dark");
    }
    const { fixture } = await render(Host);
    const before = token(screen.getByTestId("p"));
    fixture.componentInstance.n.set("paper");
    fixture.detectChanges();
    expect(screen.getByTestId("t")).toHaveAttribute("data-theme", "paper");
    expect(token(screen.getByTestId("p"))).not.toBe(before);
  });
});

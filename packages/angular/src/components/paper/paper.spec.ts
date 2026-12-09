import { render, screen } from "@testing-library/angular";
import { Paper, PaperContent, PaperDescription, PaperFooter, PaperHeader, PaperTitle } from "./paper";

const PARTS = [Paper, PaperHeader, PaperTitle, PaperDescription, PaperContent, PaperFooter];

describe("Paper", () => {
  it("renders the compound layout with a level-2 title", async () => {
    await render(
      `<zen-paper data-testid="paper">
        <zen-paper-header data-testid="header">
          <h2 zenPaperTitle>Kickoff notes</h2>
          <p zenPaperDescription>14 August</p>
        </zen-paper-header>
        <zen-paper-content data-testid="content"><p>Body</p></zen-paper-content>
        <zen-paper-footer data-testid="footer"><button>Reply</button></zen-paper-footer>
      </zen-paper>`,
      { imports: PARTS },
    );
    const title = screen.getByRole("heading", { level: 2, name: "Kickoff notes" });
    expect(title).toHaveClass("zen-text-2xl", "zen-font-semibold", "zen-tracking-tight", "zen-m-0");
    expect(screen.getByText("14 August")).toHaveClass("zen-text-sm", "zen-text-zen-muted-fg", "zen-m-0");
    expect(screen.getByTestId("header")).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-1", "zen-mb-6");
    expect(screen.getByTestId("content")).toHaveClass("zen-text-base", "zen-leading-relaxed");
    expect(screen.getByTestId("footer")).toHaveClass("zen-mt-8", "zen-flex", "zen-border-t", "zen-pt-5");
  });

  it("defaults: prose measure, raised, md padding, centred block", async () => {
    await render(`<zen-paper data-testid="paper">x</zen-paper>`, { imports: [Paper] });
    const paper = screen.getByTestId("paper");
    expect(paper).toHaveClass(
      "zen-mx-auto",
      "zen-w-full",
      "zen-relative",
      "zen-rounded-zen-sm",
      "zen-max-w-[65ch]",
      "zen-shadow-zen-sm",
      "zen-p-8",
    );
    expect(paper).not.toHaveClass("zen-border");
    expect(getComputedStyle(paper).display).toBe("block");
  });

  it("measure, elevation and padding inputs change the classes", async () => {
    await render(
      `<zen-paper data-testid="a" measure="wide" elevation="flat" padding="sm">a</zen-paper>
       <zen-paper data-testid="b" measure="full" elevation="lifted" padding="lg">b</zen-paper>
       <zen-paper data-testid="c" padding="none">c</zen-paper>`,
      { imports: [Paper] },
    );
    expect(screen.getByTestId("a")).toHaveClass("zen-max-w-[80ch]", "zen-border", "zen-border-zen-border", "zen-p-5");
    expect(screen.getByTestId("a")).not.toHaveClass("zen-shadow-zen-sm");
    expect(screen.getByTestId("b")).toHaveClass("zen-max-w-full", "zen-shadow-zen-lg", "zen-p-12");
    expect(screen.getByTestId("c")).not.toHaveClass("zen-p-8");
  });

  it("stack replaces the elevation shadow with the combined pile shadow", async () => {
    await render(
      `<zen-paper data-testid="one" [stack]="1">1</zen-paper>
       <zen-paper data-testid="two" [stack]="2" elevation="lifted">2</zen-paper>
       <zen-paper data-testid="flat" stack="1" elevation="flat">f</zen-paper>`,
      { imports: [Paper] },
    );
    const one = screen.getByTestId("one");
    expect(one.className).toContain(
      "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border),var(--zen-shadow-sm)]",
    );
    expect(one).not.toHaveClass("zen-shadow-zen-sm");
    const two = screen.getByTestId("two");
    expect(two.className).toContain("12px_12px_0_0_var(--zen-color-border),var(--zen-shadow-lg)]");
    expect(two).not.toHaveClass("zen-shadow-zen-lg");
    // flat keeps its border: the pile is drawn without any elevation shadow.
    const flat = screen.getByTestId("flat");
    expect(flat).toHaveClass("zen-border");
    expect(flat.className).toContain("6px_6px_0_0_var(--zen-color-border)]");
    // Decorative only: the edges are shadows, so nothing enters the DOM.
    expect(two.children).toHaveLength(0);
    expect(getComputedStyle(two).boxShadow).not.toBe("none");
  });

  it("merges a caller's class through cn() on every part", async () => {
    await render(
      `<zen-paper data-testid="paper" class="zen-p-2 extra">
        <zen-paper-header data-testid="header" class="zen-mb-2">
          <h2 zenPaperTitle class="zen-text-xl">T</h2>
          <p zenPaperDescription class="zen-text-xs">D</p>
        </zen-paper-header>
        <zen-paper-content data-testid="content" class="zen-leading-tight">C</zen-paper-content>
        <zen-paper-footer data-testid="footer" class="zen-mt-2">F</zen-paper-footer>
      </zen-paper>`,
      { imports: PARTS },
    );
    expect(screen.getByTestId("paper")).toHaveClass("zen-p-2", "extra", "zen-mx-auto", "zen-max-w-[65ch]");
    expect(screen.getByTestId("paper")).not.toHaveClass("zen-p-8");
    expect(screen.getByTestId("header")).toHaveClass("zen-mb-2", "zen-flex-col");
    expect(screen.getByTestId("header")).not.toHaveClass("zen-mb-6");
    expect(screen.getByRole("heading", { name: "T" })).toHaveClass("zen-text-xl", "zen-font-semibold");
    expect(screen.getByRole("heading", { name: "T" })).not.toHaveClass("zen-text-2xl");
    expect(screen.getByText("D")).toHaveClass("zen-text-xs", "zen-m-0");
    expect(screen.getByText("D")).not.toHaveClass("zen-text-sm");
    expect(screen.getByTestId("content")).toHaveClass("zen-leading-tight", "zen-text-base");
    expect(screen.getByTestId("content")).not.toHaveClass("zen-leading-relaxed");
    expect(screen.getByTestId("footer")).toHaveClass("zen-mt-2", "zen-border-t");
    expect(screen.getByTestId("footer")).not.toHaveClass("zen-mt-8");
  });
});

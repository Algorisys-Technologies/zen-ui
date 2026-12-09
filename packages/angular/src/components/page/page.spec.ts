import { render, screen } from "@testing-library/angular";
import { Bar, Page } from "./page";

const visibleChildren = (el: HTMLElement) => [...el.children].filter((c) => getComputedStyle(c).display !== "none");

describe("Page", () => {
  it("is a full-height flex column whose content pane is the only scroller", async () => {
    await render(
      `<div style="height: 200px">
        <zen-page data-testid="page">
          <zen-bar header data-testid="head"><strong startContent>Orders</strong></zen-bar>
          <div style="height: 1000px">tall</div>
          <zen-bar footer data-testid="foot"><button endContent>Save</button></zen-bar>
        </zen-page>
      </div>`,
      { imports: [Page, Bar] },
    );
    const page = screen.getByTestId("page");
    expect(page).toHaveClass("zen-flex", "zen-h-full", "zen-flex-col", "zen-overflow-hidden");
    expect(page.getBoundingClientRect().height).toBe(200);
    const content = screen.getByText("tall").parentElement!;
    expect(content).toHaveClass("zen-min-h-0", "zen-flex-1", "zen-overflow-y-auto", "zen-p-4");
    expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    // header and footer sit outside the scroller, in their own shrink-0 wrappers
    expect(screen.getByTestId("head").parentElement).toHaveClass("zen-shrink-0");
    expect(screen.getByTestId("foot").parentElement).toHaveClass("zen-shrink-0");
    expect(content.contains(screen.getByTestId("head"))).toBe(false);
    expect(screen.getByTestId("head").getBoundingClientRect().top).toBe(page.getBoundingClientRect().top);
    expect(screen.getByTestId("foot").getBoundingClientRect().bottom).toBe(page.getBoundingClientRect().bottom);
  });

  it("flush removes the content padding", async () => {
    await render(`<zen-page flush><p>body</p></zen-page>`, { imports: [Page] });
    expect(screen.getByText("body").parentElement).not.toHaveClass("zen-p-4");
  });

  it("renders no header or footer box when none is given", async () => {
    await render(`<zen-page data-testid="page"><p>body</p></zen-page>`, { imports: [Page] });
    expect(visibleChildren(screen.getByTestId("page"))).toHaveLength(1);
  });

  it("merges a caller's class", async () => {
    await render(`<zen-page data-testid="page" class="zen-h-64">x</zen-page>`, { imports: [Page] });
    const page = screen.getByTestId("page");
    expect(page).toHaveClass("zen-h-64", "zen-flex");
    expect(page).not.toHaveClass("zen-h-full");
  });
});

describe("Bar", () => {
  it("three slots: start, a middle centred on the bar, end", async () => {
    await render(
      `<zen-bar data-testid="bar" style="width: 600px">
        <button startContent>Back</button>
        <strong middleContent>Title</strong>
        <button endContent>Edit with a much longer label</button>
      </zen-bar>`,
      { imports: [Bar] },
    );
    const bar = screen.getByTestId("bar");
    expect(bar).toHaveClass("zen-flex", "zen-w-full", "zen-items-center", "zen-border-b", "zen-bg-zen-background");
    expect(screen.getByRole("button", { name: "Back" }).parentElement).toHaveClass("zen-flex-1");
    const end = screen.getByRole("button", { name: /Edit/ });
    expect(end.parentElement).toHaveClass("zen-flex-1", "zen-justify-end");
    const b = bar.getBoundingClientRect();
    const m = screen.getByText("Title").getBoundingClientRect();
    expect(Math.abs(m.left + m.width / 2 - (b.left + b.width / 2))).toBeLessThan(1);
    expect(end.getBoundingClientRect().right).toBeLessThanOrEqual(b.right);
  });

  it.each([
    ["header", ["zen-border-b", "zen-bg-zen-background"]],
    ["subheader", ["zen-border-b", "zen-bg-zen-muted"]],
    ["footer", ["zen-border-t", "zen-bg-zen-background"]],
  ] as const)("design=%s", async (design, classes) => {
    await render(`<zen-bar data-testid="bar" design="${design}">x</zen-bar>`, { imports: [Bar] });
    expect(screen.getByTestId("bar")).toHaveClass(...classes);
  });

  it("omits the middle box when there is no middle content", async () => {
    await render(`<zen-bar data-testid="bar"><span startContent>a</span></zen-bar>`, { imports: [Bar] });
    expect(visibleChildren(screen.getByTestId("bar"))).toHaveLength(2);
  });

  it("start and end swap sides in RTL", async () => {
    await render(
      `<div dir="rtl" style="width: 600px"><zen-bar><span startContent>S</span><span endContent>E</span></zen-bar></div>`,
      { imports: [Bar] },
    );
    expect(screen.getByText("S").getBoundingClientRect().left).toBeGreaterThan(
      screen.getByText("E").getBoundingClientRect().left,
    );
  });

  it("merges a caller's class", async () => {
    await render(`<zen-bar data-testid="bar" class="zen-px-0">x</zen-bar>`, { imports: [Bar] });
    expect(screen.getByTestId("bar")).toHaveClass("zen-px-0");
    expect(screen.getByTestId("bar")).not.toHaveClass("zen-px-4");
  });
});

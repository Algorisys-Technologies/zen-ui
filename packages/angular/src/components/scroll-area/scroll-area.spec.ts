import { render, screen } from "@testing-library/angular";
import { ScrollArea, ScrollBar } from "./scroll-area";

const imports = [ScrollArea, ScrollBar];
const rows = (n: number) => Array.from({ length: n }, (_, i) => `<div style="height: 20px">Item ${i + 1}</div>`).join("");

const parts = (container: HTMLElement) => {
  const root = container.querySelector("zen-scroll-area") as HTMLElement;
  const viewport = root.querySelector("[data-zen-scroll-viewport]") as HTMLElement;
  const bars = Array.from(root.querySelectorAll("zen-scroll-bar")) as HTMLElement[];
  const bar = (o: "vertical" | "horizontal") => bars.find((b) => b.getAttribute("data-orientation") === o)!;
  return { root, viewport, bar, thumb: (o: "vertical" | "horizontal") => bar(o).firstElementChild as HTMLElement };
};
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));

describe("ScrollArea", () => {
  it("renders Radix's structure: root, a natively scrolling viewport with the platform bar hidden, a table content wrapper", async () => {
    const { container } = await render(
      `<zen-scroll-area class="zen-h-48 zen-w-64 zen-border">${rows(40)}</zen-scroll-area>`,
      { imports },
    );
    const { root, viewport } = parts(container);
    expect(root).toHaveClass("zen-relative", "zen-overflow-hidden", "zen-h-48", "zen-w-64", "zen-border");
    expect(viewport).toHaveClass("zen-h-full", "zen-w-full", "zen-rounded-[inherit]");
    const cs = getComputedStyle(viewport);
    expect(cs.overflowY).toBe("scroll");
    expect(cs.overflowX).toBe("hidden");
    expect(cs.scrollbarWidth).toBe("none");
    const content = viewport.firstElementChild as HTMLElement;
    expect(getComputedStyle(content).display).toBe("table");
    expect(content).toHaveTextContent("Item 40");
    // Native scrolling: the viewport really scrolls.
    viewport.scrollTop = 100;
    expect(viewport.scrollTop).toBe(100);
  });

  it("type=hover (default): the vertical bar appears on pointer-enter, only when content overflows, and hides after the delay", async () => {
    const { container, fixture } = await render(
      `<zen-scroll-area class="zen-h-48" [scrollHideDelay]="50">${rows(40)}</zen-scroll-area>`,
      { imports },
    );
    await frame();
    const { root, bar } = parts(container);
    expect(bar("vertical")).not.toBeVisible();
    expect(bar("vertical")).toHaveAttribute("data-state", "hidden");
    root.dispatchEvent(new PointerEvent("pointerenter"));
    await fixture.whenStable();
    expect(bar("vertical")).toBeVisible();
    expect(bar("vertical")).toHaveAttribute("data-state", "visible");
    root.dispatchEvent(new PointerEvent("pointerleave"));
    await new Promise((r) => setTimeout(r, 120));
    await fixture.whenStable();
    expect(bar("vertical")).not.toBeVisible();
  });

  it("never shows a bar for an axis that does not overflow", async () => {
    const { container, fixture } = await render(`<zen-scroll-area class="zen-h-48">${rows(2)}</zen-scroll-area>`, { imports });
    await frame();
    const { root, bar } = parts(container);
    root.dispatchEvent(new PointerEvent("pointerenter"));
    await fixture.whenStable();
    expect(bar("vertical")).not.toBeVisible();
  });

  it("sizes the thumb to the visible fraction and moves it as the viewport scrolls", async () => {
    const { container, fixture } = await render(
      `<zen-scroll-area type="always" style="height: 200px">${rows(40)}</zen-scroll-area>`,
      { imports },
    );
    await frame();
    const { viewport, thumb, bar } = parts(container);
    expect(bar("vertical")).toBeVisible();
    const track = bar("vertical").clientHeight - 2; // p-px
    expect(thumb("vertical").getBoundingClientRect().height).toBeCloseTo((track * 200) / 800, 0);
    viewport.scrollTop = 600; // the end
    await frame();
    await fixture.whenStable();
    const t = thumb("vertical").getBoundingClientRect();
    const b = bar("vertical").getBoundingClientRect();
    expect(t.bottom).toBeCloseTo(b.bottom - 1, 0);
  });

  it("dragging the thumb scrolls the viewport", async () => {
    const { container } = await render(`<zen-scroll-area type="always" style="height: 200px">${rows(40)}</zen-scroll-area>`, { imports });
    await frame();
    const { viewport, thumb } = parts(container);
    const r = thumb("vertical").getBoundingClientRect();
    thumb("vertical").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientY: r.top + 5, pointerId: 1 }));
    document.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientY: r.top + 5 + 50, pointerId: 1 }));
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
    // 50px of thumb travel over (track - thumb) of travel maps onto the 600px of scroll.
    const travel = parts(container).bar("vertical").clientHeight - 2 - r.height;
    expect(viewport.scrollTop).toBeCloseTo((50 / travel) * 600, -1);
  });

  it("pressing the track pages the viewport towards the pointer", async () => {
    const { container } = await render(`<zen-scroll-area type="always" style="height: 200px">${rows(40)}</zen-scroll-area>`, { imports });
    await frame();
    const { viewport, bar } = parts(container);
    const b = bar("vertical").getBoundingClientRect();
    bar("vertical").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientY: b.bottom - 2 }));
    expect(viewport.scrollTop).toBeGreaterThan(500);
  });

  it("the wheel over a bar scrolls the viewport", async () => {
    const { container } = await render(`<zen-scroll-area type="always" style="height: 200px">${rows(40)}</zen-scroll-area>`, { imports });
    await frame();
    const { viewport, bar } = parts(container);
    bar("vertical").dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: 120 }));
    expect(viewport.scrollTop).toBe(120);
  });

  it("<zen-scroll-bar orientation=horizontal> adds the X axis, with the caller's class merged, and both bars leave a corner", async () => {
    const { container } = await render(
      `<zen-scroll-area type="always" style="height: 200px; width: 200px">
         <div style="width: 800px">${rows(40)}</div>
         <zen-scroll-bar orientation="horizontal" class="zen-h-3" />
       </zen-scroll-area>`,
      { imports },
    );
    await frame();
    const { viewport, bar, root } = parts(container);
    expect(getComputedStyle(viewport).overflowX).toBe("scroll");
    // The bar is configuration, not content: it is not inside the viewport.
    expect(viewport.querySelector("zen-scroll-bar")).toBeNull();
    const h = bar("horizontal");
    expect(h).toBeVisible();
    expect(h).toHaveClass("zen-h-3", "zen-flex-col");
    expect(h).not.toHaveClass("zen-h-2.5");
    const v = bar("vertical").getBoundingClientRect();
    const hr = h.getBoundingClientRect();
    // React's geometry, measured against its demo: the horizontal bar stops at
    // the corner; the vertical one is zen-h-full, which outranks its `bottom`,
    // so it runs the full height.
    expect(hr.right).toBeCloseTo(v.left, 0);
    expect(v.height).toBeCloseTo(root.clientHeight, 0);
    expect(root.querySelectorAll(":scope > div").length).toBe(2); // viewport + corner
    viewport.scrollLeft = 300;
    await frame();
    expect(parts(container).thumb("horizontal").style.transform).toMatch(/translate3d\([1-9]/);
  });

  it("type=scroll shows the bar while scrolling", async () => {
    const { container, fixture } = await render(
      `<zen-scroll-area type="scroll" [scrollHideDelay]="50" style="height: 200px">${rows(40)}</zen-scroll-area>`,
      { imports },
    );
    await frame();
    const { viewport, bar } = parts(container);
    expect(bar("vertical")).not.toBeVisible();
    viewport.scrollTop = 50;
    await frame();
    await fixture.whenStable();
    expect(bar("vertical")).toBeVisible();
    await new Promise((r) => setTimeout(r, 150));
    await fixture.whenStable();
    expect(bar("vertical")).not.toBeVisible();
  });

  it("content stays reachable: text is in the accessibility tree", async () => {
    await render(`<zen-scroll-area class="zen-h-48">${rows(40)}</zen-scroll-area>`, { imports });
    expect(screen.getByText("Item 40")).toBeInTheDocument();
  });
});

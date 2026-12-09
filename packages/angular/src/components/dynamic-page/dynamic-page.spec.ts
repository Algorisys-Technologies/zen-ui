import { signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { DynamicPage, DynamicPageFooter, DynamicPageHeader, DynamicPageTitle } from "./dynamic-page";

const imports = [DynamicPage, DynamicPageTitle, DynamicPageHeader, DynamicPageFooter];
const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const ROWS = Array.from({ length: 30 }, (_, i) => `<div style="height: 40px; flex-shrink: 0">Row ${i + 1}</div>`).join("");

const page = (attrs = "", title = `heading="Order 4711" subheading="Acme"`, body = ROWS, extra = "") => `
  <zen-dynamic-page data-testid="page" class="zen-h-[400px]" ${attrs}>
    <zen-dynamic-page-title data-testid="title" ${title}>${extra}</zen-dynamic-page-title>
    <zen-dynamic-page-header data-testid="header" aria-label="Order details"><div style="height: 80px">Facts</div></zen-dynamic-page-header>
    ${body}
  </zen-dynamic-page>`;

const toggle = () => screen.getByRole("button", { name: /Order 4711/ });
const header = () => screen.getByTestId("header");

async function scrollTo(top: number) {
  const el = screen.getByTestId("page");
  el.scrollTop = top;
  el.dispatchEvent(new Event("scroll"));
  await settle();
}

describe("DynamicPage", () => {
  it("the root is the bounded scroller; the title is sticky; the heading is the toggle", async () => {
    await render(page(), { imports });
    const root = screen.getByTestId("page");
    expect(root).toHaveClass("zen-flex", "zen-flex-col", "zen-overflow-y-auto", "zen-h-[400px]");
    expect(root).not.toHaveClass("zen-h-full");
    expect(root.getBoundingClientRect().height).toBe(400);
    expect(root).toHaveAttribute("data-header-expanded");
    expect(getComputedStyle(root).overflowAnchor).toBe("none");
    const title = screen.getByTestId("title");
    expect(getComputedStyle(title).position).toBe("sticky");
    expect(title).toHaveAttribute("data-state", "expanded");
    expect(screen.getByRole("heading", { level: 2 })).toContainElement(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(toggle()).toHaveAttribute("aria-controls", header().id);
    expect(header()).toHaveAttribute("role", "region");
    expect(screen.getByRole("region", { name: "Order details" })).toBe(header());
    expect(screen.getByText("Acme")).toBeInTheDocument();
  });

  it("clicking the heading collapses and re-expands the header (inert while collapsed)", async () => {
    await render(page(), { imports });
    await realUser.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(header()).toHaveAttribute("data-state", "collapsed");
    expect(header()).toHaveClass("zen-grid-rows-[0fr]");
    expect(header().inert).toBe(true);
    expect(screen.getByTestId("title")).toHaveAttribute("data-state", "snapped");
    expect(screen.getByTestId("page")).not.toHaveAttribute("data-header-expanded");
    await realUser.click(toggle());
    expect(header()).toHaveAttribute("data-state", "expanded");
    expect(header().inert).toBe(false);
  });

  it("snaps on scroll past the threshold, and expands again only at the very top", async () => {
    await render(page(), { imports });
    await scrollTo(5);
    expect(header()).toHaveAttribute("data-state", "expanded");
    await scrollTo(60);
    expect(header()).toHaveAttribute("data-state", "collapsed");
    await scrollTo(20);
    expect(header()).toHaveAttribute("data-state", "collapsed");
    await scrollTo(0);
    expect(header()).toHaveAttribute("data-state", "expanded");
  });

  it("does not snap when collapsing would leave nothing to scroll (no flapping)", async () => {
    await render(page("", undefined, `<div style="height: 300px; flex-shrink: 0">short</div>`), { imports });
    const root = screen.getByTestId("page");
    expect(root.scrollHeight).toBeGreaterThan(root.clientHeight);
    await scrollTo(root.scrollHeight);
    expect(header()).toHaveAttribute("data-state", "expanded");
  });

  it("the header collapses with a grid-rows transition, not instantly", async () => {
    await render(page(), { imports });
    const cs = getComputedStyle(header());
    expect(cs.transitionProperty).toBe("grid-template-rows");
    expect(parseFloat(cs.transitionDuration)).toBeGreaterThan(0);
  });

  it("pinning holds the header open under the sticky title", async () => {
    await render(page(), { imports });
    const pin = screen.getByRole("button", { name: "Pin header" });
    expect(pin).toHaveAttribute("aria-pressed", "false");
    await realUser.click(pin);
    const unpin = screen.getByRole("button", { name: "Unpin header" });
    expect(unpin).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("page")).toHaveAttribute("data-header-pinned");
    await scrollTo(200);
    expect(header()).toHaveAttribute("data-state", "expanded");
    const titleH = screen.getByTestId("title").offsetHeight;
    expect(screen.getByTestId("page").style.getPropertyValue("--zen-dynamic-page-title-h")).toBe(`${titleH}px`);
    expect(getComputedStyle(header()).position).toBe("sticky");
    // It rides directly below the title.
    const t = screen.getByTestId("title").getBoundingClientRect();
    expect(Math.abs(header().getBoundingClientRect().top - t.bottom)).toBeLessThan(1);
    await realUser.click(unpin);
    await scrollTo(220);
    expect(header()).toHaveAttribute("data-state", "collapsed");
  });

  it("headerPinnable=false draws no pin and releases a pinned header", async () => {
    const pinnable = signal(true);
    await render(page(`[headerPinnable]="pinnable()"`), { imports, componentProperties: { pinnable } });
    await realUser.click(screen.getByRole("button", { name: "Pin header" }));
    pinnable.set(false);
    await settle();
    expect(screen.queryByRole("button", { name: /pin header/i })).toBeNull();
    expect(screen.getByTestId("page")).not.toHaveAttribute("data-header-pinned");
  });

  it("pin labels can be overridden", async () => {
    await render(
      `<zen-dynamic-page class="zen-h-[300px]"><zen-dynamic-page-title heading="X" /><zen-dynamic-page-header pinLabel="Anheften" unpinLabel="Lösen">x</zen-dynamic-page-header></zen-dynamic-page>`,
      { imports },
    );
    await realUser.click(screen.getByRole("button", { name: "Anheften" }));
    expect(screen.getByRole("button", { name: "Lösen" })).toBeInTheDocument();
  });

  it("expandedContent shows while expanded, snappedContent while snapped", async () => {
    await render(
      page("", `heading="Order 4711"`, ROWS, `<p expandedContent>Created by R. Pillai</p><span snappedContent>€ 48,200</span><nav breadcrumbs>Sales / Orders</nav><button actions>Save</button>`),
      { imports },
    );
    expect(screen.getByText("Created by R. Pillai")).toBeInTheDocument();
    expect(screen.queryByText("€ 48,200")).toBeNull();
    expect(screen.getByText("Sales / Orders")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" }).parentElement).toHaveClass("zen-shrink-0");
    await scrollTo(100);
    expect(screen.queryByText("Created by R. Pillai")).toBeNull();
    expect(screen.getByText("€ 48,200")).toBeInTheDocument();
  });

  it("omits the breadcrumb and actions boxes when they are not given", async () => {
    await render(page(), { imports });
    const title = screen.getByTestId("title");
    const shown = [...title.querySelectorAll("div")].filter((d) => getComputedStyle(d).display !== "none");
    expect(shown.some((d) => d.classList.contains("zen-mb-1"))).toBe(false);
  });

  it("controlled: [(headerExpanded)] drives it and every change reports", async () => {
    const expanded = signal(true);
    const log: boolean[] = [];
    await render(page(`[headerExpanded]="expanded()" (headerExpandedChange)="expanded.set($event); log.push($event)" [headerPinnable]="false"`), {
      imports,
      componentProperties: { expanded, log },
    });
    expanded.set(false);
    await settle();
    expect(header()).toHaveAttribute("data-state", "collapsed");
    await realUser.click(toggle());
    expect(log).toEqual([true]);
    expect(expanded()).toBe(true);
    await scrollTo(100);
    expect(log).toEqual([true, false]);
  });

  it("defaultHeaderExpanded=false starts snapped", async () => {
    await render(page(`[defaultHeaderExpanded]="false"`), { imports });
    expect(header()).toHaveAttribute("data-state", "collapsed");
  });

  it("the footer floats at the bottom; showFooter=false hides it; class lands on the bar", async () => {
    const show = signal(true);
    await render(
      page(`[showFooter]="show()"`, undefined, ROWS + `<zen-dynamic-page-footer data-testid="rail" class="zen-gap-4"><button>Submit</button></zen-dynamic-page-footer>`),
      { imports, componentProperties: { show } },
    );
    const bar = screen.getByRole("button", { name: "Submit" }).parentElement!;
    expect(bar).toHaveClass("zen-gap-4", "zen-shadow-lg", "zen-justify-end");
    const rail = screen.getByTestId("rail");
    expect(rail).not.toHaveClass("zen-gap-4");
    expect(getComputedStyle(rail).position).toBe("sticky");
    expect(getComputedStyle(rail).pointerEvents).toBe("none");
    expect(Math.abs(rail.getBoundingClientRect().bottom - screen.getByTestId("page").getBoundingClientRect().bottom)).toBeLessThan(2);
    show.set(false);
    await settle();
    expect(screen.queryByRole("button", { name: "Submit" })).toBeNull();
  });
});

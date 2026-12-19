import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Card } from "../card/card";
import { DirectionProvider } from "../direction/direction";
import { Carousel } from "./carousel";

const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const scroller = () => document.querySelector<HTMLElement>('[aria-roledescription="carousel"] div[tabindex="0"]')!;
const slides = () => Array.from(scroller().children) as HTMLElement[];
const dots = () => screen.queryAllByRole("button", { name: /^Go to slide/ });
const prev = () => screen.queryByRole("button", { name: "Previous slide" }) as HTMLButtonElement | null;
const next = () => screen.queryByRole("button", { name: "Next slide" }) as HTMLButtonElement | null;

/** Waits for the scroll the carousel asked for to land and be read back. */
async function scrolled(): Promise<void> {
  for (let i = 0; i < 60; i++) {
    await settle(20);
    const el = scroller();
    const before = el.scrollLeft;
    await settle(20);
    if (el.scrollLeft === before) break;
  }
  await settle(30);
}

const FIVE = `
  <zen-carousel label="Features" [perView]="perView" [arrows]="arrows" [dots]="dots" style="width: 400px">
    <div>One</div><div>Two</div><div>Three</div><div>Four</div><div>Five</div>
  </zen-carousel>`;

async function renderFive(props: Partial<{ perView: number; arrows: boolean; dots: boolean }> = {}) {
  const r = await render(FIVE, { componentProperties: { perView: 1, arrows: true, dots: true, ...props }, imports: [Carousel] });
  await settle();
  r.fixture.detectChanges();
  return r;
}

describe("Carousel", () => {
  let reduce = false;
  const realMatchMedia = window.matchMedia;
  beforeEach(() => {
    // Instant scrolls keep these tests about the carousel, not about smooth scrolling's duration.
    reduce = true;
    window.matchMedia = ((q: string) => ({ ...realMatchMedia.call(window, q), matches: q.includes("reduce") ? reduce : realMatchMedia.call(window, q).matches })) as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
  });

  it("follows the WAI-ARIA carousel pattern: a named carousel group of named, numbered slides", async () => {
    await renderFive();
    const root = screen.getByRole("group", { name: "Features" });
    expect(root.localName).toMatch(/-carousel$/);
    expect(root).toHaveAttribute("aria-roledescription", "carousel");
    expect(slides()).toHaveLength(5);
    slides().forEach((s, i) => {
      expect(s).toHaveAttribute("role", "group");
      expect(s).toHaveAttribute("aria-roledescription", "slide");
      expect(s).toHaveAttribute("aria-label", `${i + 1} of 5`);
      expect(s).toHaveClass("zen-shrink-0", "zen-snap-start");
    });
    // Only the slide in view is exposed.
    expect(slides().map((s) => s.getAttribute("aria-hidden"))).toEqual([null, "true", "true", "true", "true"]);
    expect(scroller()).toHaveAttribute("tabindex", "0");
  });

  it("defaults its name to the locale's 'Carousel'", async () => {
    await render(`<zen-carousel><div>a</div><div>b</div></zen-carousel>`, { imports: [Carousel] });
    expect(screen.getByRole("group", { name: "Carousel" })).toBeTruthy();
  });

  it("draws arrows that disable at the ends and one dot per reachable start", async () => {
    await renderFive();
    expect(prev()!.disabled).toBe(true);
    expect(next()!.disabled).toBe(false);
    expect(dots()).toHaveLength(5);
    expect(dots()[0]).toHaveAttribute("aria-current", "true");
    expect(dots()[1]).not.toHaveAttribute("aria-current");
    expect(dots()[0]).toHaveClass("zen-bg-zen-primary");
    expect(dots()[1]).toHaveClass("zen-bg-zen-border");
  });

  it("sizes each slide as a fraction of the strip, less the gaps", async () => {
    await renderFive({ perView: 3 });
    const w = scroller().clientWidth;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const expected = (w - 2 * 0.75 * rem) / 3;
    for (const s of slides()) expect(s.getBoundingClientRect().width).toBeCloseTo(expected, 1);
    // perView 3 of 5: the arrows stop at index 2, so three dots.
    expect(dots()).toHaveLength(3);
    expect(slides().map((s) => s.getAttribute("aria-hidden"))).toEqual([null, null, null, "true", "true"]);
  });

  it("next / prev / a dot move the strip, and the scroll position drives the controls back", async () => {
    const { fixture } = await renderFive();
    await realUser.click(next()!);
    await scrolled();
    fixture.detectChanges();
    // The snap lands slide 2 flush with the strip's start edge (one slide plus one 0.75rem gap in).
    expect(slides()[1].getBoundingClientRect().left).toBeCloseTo(scroller().getBoundingClientRect().left, 0);
    expect(prev()!.disabled).toBe(false);
    expect(dots()[1]).toHaveAttribute("aria-current", "true");
    expect(slides()[1]).not.toHaveAttribute("aria-hidden");
    expect(slides()[0]).toHaveAttribute("aria-hidden", "true");

    await realUser.click(dots()[4]);
    await scrolled();
    fixture.detectChanges();
    expect(next()!.disabled).toBe(true);
    expect(dots()[4]).toHaveAttribute("aria-current", "true");

    await realUser.click(prev()!);
    await scrolled();
    fixture.detectChanges();
    expect(dots()[3]).toHaveAttribute("aria-current", "true");
  });

  it("follows a swipe: scrolling the strip by hand moves the dots", async () => {
    const t0 = performance.now();
    const { fixture } = await renderFive();
    const el = scroller();
    // Failed once in a loaded full run (2026-12-19, 1350 ms) and never again
    // in 13 runs; the cause is unknown. A failure reports what it saw.
    const before = { ms: Math.round(performance.now() - t0), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, slideWidth: slides()[0]?.getBoundingClientRect().width, dots: dots().length };
    let scrollEventMs: number | null = null;
    el.addEventListener("scroll", () => (scrollEventMs ??= Math.round(performance.now() - t0)), { once: true });
    el.scrollLeft = el.clientWidth * 2;
    const setMs = Math.round(performance.now() - t0);
    const landed = el.scrollLeft;
    await scrolled();
    fixture.detectChanges();
    const seen = () =>
      JSON.stringify({ before, setMs, landed, scrollLeft: el.scrollLeft, scrollEventMs, endMs: Math.round(performance.now() - t0), current: dots().findIndex((d) => d.getAttribute("aria-current") === "true") });
    expect(dots()[2], seen()).toHaveAttribute("aria-current", "true");
  });

  it("arrows, Home and End on the focused strip", async () => {
    const { fixture } = await renderFive();
    scroller().focus();
    await realUser.keyboard("{ArrowRight}");
    await scrolled();
    fixture.detectChanges();
    expect(dots()[1]).toHaveAttribute("aria-current", "true");
    await realUser.keyboard("{End}");
    await scrolled();
    fixture.detectChanges();
    expect(dots()[4]).toHaveAttribute("aria-current", "true");
    await realUser.keyboard("{ArrowLeft}");
    await scrolled();
    fixture.detectChanges();
    expect(dots()[3]).toHaveAttribute("aria-current", "true");
    await realUser.keyboard("{Home}");
    await scrolled();
    fixture.detectChanges();
    expect(dots()[0]).toHaveAttribute("aria-current", "true");
  });

  it("mirrors in RTL: ArrowLeft is next, and the strip scrolls the negative way", async () => {
    const { fixture } = await render(
      `<zen-direction-provider [dir]="d"><zen-carousel label="RTL" style="width: 400px"><div>1</div><div>2</div><div>3</div></zen-carousel></zen-direction-provider>`,
      { componentProperties: { d: "rtl" }, imports: [Carousel, DirectionProvider] },
    );
    await settle();
    scroller().focus();
    await realUser.keyboard("{ArrowLeft}");
    await scrolled();
    fixture.detectChanges();
    expect(scroller().scrollLeft).toBeLessThan(0);
    expect(dots()[1]).toHaveAttribute("aria-current", "true");
    await realUser.keyboard("{ArrowRight}");
    await scrolled();
    fixture.detectChanges();
    expect(dots()[0]).toHaveAttribute("aria-current", "true");
    // The next button in RTL moves the same way as ArrowLeft.
    await realUser.click(next()!);
    await scrolled();
    fixture.detectChanges();
    expect(dots()[1]).toHaveAttribute("aria-current", "true");
  });

  it("scrolls smoothly, unless the OS asks for reduced motion", async () => {
    await renderFive();
    const calls: ScrollToOptions[] = [];
    const el = scroller();
    el.scrollTo = ((o: ScrollToOptions) => calls.push(o)) as typeof el.scrollTo;
    reduce = false;
    next()!.click();
    reduce = true;
    next()!.click();
    expect(calls.map((c) => c.behavior)).toEqual(["smooth", "auto"]);
    expect(calls[0].left).toBe(el.clientWidth);
  });

  it("draws no controls when everything fits, and none when switched off — the strip stays focusable", async () => {
    await renderFive({ perView: 5 });
    expect(prev()).toBeNull();
    expect(dots()).toHaveLength(0);
  });

  it("arrows=false and dots=false leave just the strip", async () => {
    await renderFive({ arrows: false, dots: false, perView: 2 });
    expect(prev()).toBeNull();
    expect(next()).toBeNull();
    expect(dots()).toHaveLength(0);
    expect(scroller()).toHaveAttribute("tabindex", "0");
  });

  it("keeps up with slides that come and go", async () => {
    @Component({
      imports: [Carousel],
      template: `<zen-carousel label="Live" style="width: 300px">@for (s of items(); track s) {<div>{{ s }}</div>}</zen-carousel>`,
    })
    class Host {
      readonly items = signal(["a", "b"]);
    }
    const { fixture } = await render(Host);
    await settle();
    fixture.detectChanges();
    expect(slides().map((s) => s.getAttribute("aria-label"))).toEqual(["1 of 2", "2 of 2"]);
    fixture.componentInstance.items.set(["a", "x", "b"]);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(slides().map((s) => s.textContent)).toEqual(["a", "x", "b"]);
    expect(slides().map((s) => s.getAttribute("aria-label"))).toEqual(["1 of 3", "2 of 3", "3 of 3"]);
    expect(dots()).toHaveLength(3);
  });

  it("decorates a component child in place, and its own class binding does not strip the slide's", async () => {
    @Component({
      imports: [Carousel, Card],
      template: `<zen-carousel label="Cards" style="width: 300px"><zen-card [class]="c()">A</zen-card><zen-card>B</zen-card></zen-carousel>`,
    })
    class Host {
      readonly c = signal("zen-h-full");
    }
    const { fixture } = await render(Host);
    await settle();
    fixture.componentInstance.c.set("zen-h-full zen-p-2");
    fixture.detectChanges();
    await settle();
    const card = document.querySelector("zen-card")!;
    expect(card).toHaveClass("zen-snap-start", "zen-shrink-0", "zen-p-2");
    expect(card).toHaveAttribute("aria-label", "1 of 2");
  });
});

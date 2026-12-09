import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/card/card";
import { Carousel } from "../components/carousel/carousel";
import { CodeExample } from "./demo-helpers";

const SLIDES = [
  { title: "Design tokens", body: "Every colour, radius and shadow resolves to a --zen-* custom property." },
  { title: "Two bindings", body: "React over Radix, Solid over Kobalte, one API and one stylesheet." },
  { title: "Prefixed utilities", body: "zen- on every class, so dropping the library into an app collides with nothing." },
  { title: "Accessible by default", body: "The keyboard contract is part of the component, not a prop you remember to pass." },
  { title: "No page-level CSS", body: "The published stylesheet only touches elements zen-ui renders." },
];

const CODE = {
  one: `<zen-carousel label="Features">
  <zen-card>…</zen-card>
  <zen-card>…</zen-card>
  <zen-card>…</zen-card>
</zen-carousel>`,
  several: `<zen-carousel label="Features" [perView]="3">
  …
</zen-carousel>`,
  strip: `<zen-carousel label="Gallery" [perView]="2" [arrows]="false" [dots]="false">
  …
</zen-carousel>`,
  none: `<!-- not a thing: -->
<zen-carousel autoplay [interval]="3000" />

<!-- the carousel follows the OS instead: -->
prefers-reduced-motion: reduce  →  behavior: "auto"`,
};

/**
 * Carousel demo — the same sections and examples as React's demos/carousel.tsx.
 * React's slides are `<Card className="h-full">` inside a slide wrapper; here the
 * card IS the slide, so the strip's stretch sizes it and `h-full` is left off
 * (a 100% height on the slide itself would stop the stretch: measured, the
 * shortest card came out 20px shorter than React's).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Carousel, Card, CardHeader, CardTitle, CardDescription, CardContent, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Carousel</h1>
      <p class="lede">
        A swipeable strip of slides. Every child becomes a slide — there is no <code>CarouselItem</code> to import,
        because the component makes each child a slide itself. Movement is CSS scroll-snap rather than a drag
        implementation, so touch swipe, momentum and the rubber-band edge come from the platform and behave the way
        each platform's users already expect.
      </p>

      <section class="demo-section">
        <h2>1. One at a time</h2>
        <zen-code-example
          title="Children in, slides out"
          description="Arrows, dots and the keyboard all drive the same scroll position, and the scroll position drives them back — a swipe never presses a button, but the dots still have to follow it. Focus the strip and try ← → Home End."
          [code]="code.one"
        >
          <zen-carousel label="Features">
            @for (s of slides; track s.title) {
              <zen-card>
                <zen-card-header>
                  <h3 zenCardTitle>{{ s.title }}</h3>
                  <p zenCardDescription>{{ s.body }}</p>
                </zen-card-header>
                <zen-card-content>
                  <div class="zen-h-16 zen-rounded-zen-md zen-bg-zen-muted"></div>
                </zen-card-content>
              </zen-card>
            }
          </zen-carousel>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Several at a time</h2>
        <zen-code-example
          title="perView — a strip rather than a stage"
          description="perView sets how many slides are visible; the arrows stop at the last full page rather than scrolling into empty space. Narrow the window — the slides are a fraction of the scroller, so they shrink with it."
          [code]="code.several"
        >
          <zen-carousel label="Features, three up" [perView]="3">
            @for (s of slides; track s.title) {
              <zen-card>
                <zen-card-header>
                  <h3 zenCardTitle>{{ s.title }}</h3>
                  <p zenCardDescription>{{ s.body }}</p>
                </zen-card-header>
                <zen-card-content>
                  <div class="zen-h-16 zen-rounded-zen-md zen-bg-zen-muted"></div>
                </zen-card-content>
              </zen-card>
            }
          </zen-carousel>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Just the strip</h2>
        <zen-code-example
          title="arrows and dots are separable"
          description="Turn both off and what remains is a snapping scroller, which is often what a touch-first layout actually wants. The keyboard contract survives either way — the strip is still focusable and still arrows."
          [code]="code.strip"
        >
          <zen-carousel label="Gallery" [perView]="2" [arrows]="false" [dots]="false">
            @for (s of slides; track s.title) {
              <zen-card>
                <zen-card-header>
                  <h3 zenCardTitle>{{ s.title }}</h3>
                  <p zenCardDescription>{{ s.body }}</p>
                </zen-card-header>
                <zen-card-content>
                  <div class="zen-h-16 zen-rounded-zen-md zen-bg-zen-muted"></div>
                </zen-card-content>
              </zen-card>
            }
          </zen-carousel>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. What it deliberately does not do</h2>
        <zen-code-example
          title="No autoplay"
          description="There is no autoplay prop. Content that moves on its own is a documented accessibility hazard, and there is no version of it that is correct without a pause control — so the caller drives it or nothing does. goTo is reachable by controlling the carousel from outside if you genuinely need it. The smooth scroll is also skipped when the OS asks for reduced motion, since animated horizontal movement is exactly what that setting exists for."
          [code]="code.none"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            Set <em>Reduce motion</em> in your OS accessibility settings and the arrows above jump rather than glide,
            with no code change.
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CarouselDemo {
  protected readonly code = CODE;
  protected readonly slides = SLIDES;
}

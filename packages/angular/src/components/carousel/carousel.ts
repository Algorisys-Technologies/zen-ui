import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { arrowStep } from "../survey/radio-keys";

const SCROLLER = [
  "zen-flex zen-min-w-0 zen-flex-1 zen-gap-3 zen-overflow-x-auto",
  "zen-snap-x zen-snap-mandatory",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2 zen-rounded-zen-md",
  // The scroller IS the control, so its scrollbar is chrome.
  "zen-[scrollbar-width:none]",
];
const ARROW = [
  "zen-inline-flex zen-h-8 zen-w-8 zen-shrink-0 zen-items-center zen-justify-center",
  "zen-cursor-pointer zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-background",
  "zen-text-zen-foreground zen-transition-colors hover:zen-bg-zen-muted",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  "disabled:zen-cursor-not-allowed disabled:zen-opacity-40 disabled:hover:zen-bg-zen-background",
];
const DOT = [
  "zen-h-2 zen-w-2 zen-cursor-pointer zen-rounded-zen-full zen-border-0 zen-p-0",
  "zen-transition-colors",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
];
/** The classes React's slide wrapper carries, put on each child here. */
const SLIDE = ["zen-shrink-0", "zen-snap-start"];

/**
 * Carousel — the Angular port of React's `<Carousel>`: a swipeable strip of
 * slides.
 *
 *   <zen-carousel label="Featured">
 *     <zen-card>…</zen-card>
 *     <zen-card>…</zen-card>
 *   </zen-carousel>
 *
 * Every child element is a slide; there is no CarouselItem, as in React.
 * React wraps each child in a slide `<div>`. Here the CHILD ITSELF is the
 * slide: it gets the slide's role, `aria-roledescription`, "n of count" name,
 * `aria-hidden` while off-screen, snap classes and width. Angular owns the
 * DOM position of projected nodes (an `@for` inserts its next row before its
 * neighbour's node), so moving them into wrappers would break the first list
 * that changes. A child whose own role matters (a bare image) goes in a
 * `<div>`, which is then the slide. Slides stretch to the tallest, as React's
 * wrappers do — so a child needs no `h-full` (a 100% height on the slide
 * itself would stop the stretch).
 *
 * Movement is CSS scroll-snap, not a drag implementation: touch swipe,
 * momentum and the edge come from the platform. The arrows, dots and keys
 * (← → Home End, mirrored in RTL) all drive the scroll position, and the
 * scroll position drives them back. Smooth scrolling is skipped under
 * `prefers-reduced-motion: reduce`. There is no autoplay — deliberately, as in
 * React: content that moves on its own needs a pause control to be correct.
 */
@Component({
  selector: "zen-carousel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    role: "group",
    "[attr.aria-roledescription]": "locale.t('carousel.roleDescription')",
    "[attr.aria-label]": "label() ?? locale.t('carousel.label')",
    "[class]": "classes()",
  },
  template: `
    <div class="zen-relative zen-flex zen-items-center zen-gap-2">
      @if (arrows() && hasMore()) {
        <button
          type="button"
          [disabled]="index() <= 0"
          [attr.aria-label]="locale.t('carousel.previousSlide')"
          [class]="arrowClass"
          (click)="goTo(index() - 1)"
        >
          <svg zenIcon name="chevron-left" [size]="16"></svg>
        </button>
      }
      <!-- The strip is the control: focusable, and the keys act on it. -->
      <div #scroller tabindex="0" [class]="scrollerClass" (scroll)="onScroll()" (keydown)="onKeydown($event)">
        <ng-content />
      </div>
      @if (arrows() && hasMore()) {
        <button
          type="button"
          [disabled]="index() >= lastIndex()"
          [attr.aria-label]="locale.t('carousel.nextSlide')"
          [class]="arrowClass"
          (click)="goTo(index() + 1)"
        >
          <svg zenIcon name="chevron-right" [size]="16"></svg>
        </button>
      }
    </div>
    @if (dots() && hasMore()) {
      <div class="zen-flex zen-justify-center zen-gap-1.5">
        @for (i of dotIndexes(); track i) {
          <button
            type="button"
            [attr.aria-label]="locale.t('carousel.goToSlide', { n: i + 1 })"
            [attr.aria-current]="i === index() || null"
            [class]="dotClass(i)"
            (click)="goTo(i)"
          ></button>
        }
      </div>
    }
  `,
})
export class Carousel {
  /** Names the carousel for a screen reader. */
  readonly label = input<string>();
  /** Previous / next buttons. Default true. */
  readonly arrows = input(true, { transform: booleanAttribute });
  /** The dots. Default true. */
  readonly dots = input(true, { transform: booleanAttribute });
  /** Slides visible at once. Default 1. */
  readonly perView = input(1, { transform: numberAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly scroller = viewChild.required<ElementRef<HTMLDivElement>>("scroller");

  /** The slides: the strip's element children, kept current as they come and go. */
  private readonly slides = signal<HTMLElement[]>([]);
  protected readonly count = computed(() => this.slides().length);
  /** The first slide in view, derived from the scroll position (a swipe presses no button). */
  readonly index = signal(0);
  /** The last index that can sit flush at the start edge. */
  protected readonly lastIndex = computed(() => Math.max(0, this.count() - this.perView()));
  protected readonly hasMore = computed(() => this.count() > this.perView());
  protected readonly dotIndexes = computed(() => Array.from({ length: this.lastIndex() + 1 }, (_, i) => i));

  protected readonly classes = computed(() => cn("zen-relative zen-flex zen-flex-col zen-gap-2", this.userClass()));
  protected readonly scrollerClass = cn(SCROLLER);
  protected readonly arrowClass = cn(ARROW);
  protected dotClass(i: number): string {
    return cn(DOT, i === this.index() ? "zen-bg-zen-primary" : "zen-bg-zen-border hover:zen-bg-zen-muted-fg");
  }

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.scroller().nativeElement;
      const read = () => this.slides.set(Array.from(el.children) as HTMLElement[]);
      read();
      // Slides come and go (an @for over loaded data): the count, the names and the dots follow.
      const mo = new MutationObserver(read);
      mo.observe(el, { childList: true });
      destroyRef.onDestroy(() => mo.disconnect());
    });
    // What React's slide wrapper says, written onto each child.
    afterRenderEffect(() => {
      const slides = this.slides();
      const count = slides.length;
      const perView = this.perView();
      const index = this.index();
      const roleDescription = this.locale.t("carousel.slideRoleDescription");
      // Computed from perView, so it cannot be a class: a width class per perView is a class UnoCSS never sees.
      const width = `calc((100% - ${(perView - 1) * 0.75}rem) / ${perView})`;
      slides.forEach((slide, i) => {
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", roleDescription);
        // "3 of 7": a slide with no position is just a box to anyone who cannot see where it sits.
        slide.setAttribute("aria-label", this.locale.t("carousel.slideOf", { n: i + 1, count }));
        if (i < index || i >= index + perView) slide.setAttribute("aria-hidden", "true");
        else slide.removeAttribute("aria-hidden");
        slide.classList.add(...SLIDE);
        slide.style.width = width;
      });
    });
  }

  /** Scroll so slide `i` (clamped) sits at the start edge. */
  goTo(i: number): void {
    const el = this.scroller().nativeElement;
    const perView = this.perView();
    const target = Math.max(0, Math.min(this.lastIndex(), i));
    // The OS setting, not always animating: smooth scrolling is the vestibular trigger it exists for.
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // In RTL scrollLeft runs from 0 at the start DOWN through negative values.
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: sign * target * (el.clientWidth / perView), behavior: reduce ? "auto" : "smooth" });
  }

  protected onScroll(): void {
    const el = this.scroller().nativeElement;
    const width = el.clientWidth / this.perView();
    // abs(): scrollLeft is negative in RTL.
    if (width > 0) this.index.set(Math.round(Math.abs(el.scrollLeft) / width));
  }

  protected onKeydown(e: KeyboardEvent): void {
    // arrowStep, not key === "ArrowRight": in RTL the NEXT slide is to the left.
    const step = arrowStep(e.key, e.currentTarget as Element);
    if (step) {
      e.preventDefault();
      this.goTo(this.index() + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      this.goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      this.goTo(this.lastIndex());
    }
  }
}

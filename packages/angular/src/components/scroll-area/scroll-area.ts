import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * ScrollArea — custom scrollbars over native scrolling. The Angular port of
 * React's ScrollArea, which wraps `@radix-ui/react-scroll-area`; this file does
 * what Radix does (as vanilla's port does): hide the platform scrollbar, keep
 * native scrolling (wheel, touch, keyboard, screen readers), and paint a thumb
 * whose size and position track the viewport.
 *
 *   <zen-scroll-area class="zen-h-48 zen-w-64 zen-rounded-zen-md zen-border zen-border-zen-border">
 *     …long content…
 *   </zen-scroll-area>
 *
 *   <zen-scroll-area class="zen-w-96">
 *     …wide content…
 *     <zen-scroll-bar orientation="horizontal" />
 *   </zen-scroll-area>
 *
 * A vertical scrollbar ships by default; a `<zen-scroll-bar>` child adds the
 * horizontal axis. It is configuration, not content: it is projected beside the
 * viewport, not into it, exactly as Radix's context hoists it.
 *
 * `type` is Radix's: `hover` (default) shows a bar while the pointer is over the
 * area, `scroll` while scrolling, `auto` whenever its axis overflows, `always`
 * always. `scrollHideDelay` is the wait before hiding.
 */

export type ScrollAreaType = "auto" | "always" | "scroll" | "hover";
export type ScrollBarOrientation = "vertical" | "horizontal";

/** Radix's minimum thumb length, in px. */
const MIN_THUMB = 18;

@Component({
  selector: "zen-scroll-area",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [forwardRef(() => ScrollBar)],
  // `select=zen-scroll-bar` is unquoted on purpose: check:css-live reads every
  // quoted zen- string as a class, and an element selector is not one.
  host: {
    "[class]": "classes()",
    "[attr.dir]": "dir() ?? null",
    "(pointerenter)": "onPointerEnter()",
    "(pointerleave)": "onPointerLeave()",
  },
  template: `
    <div
      #viewport
      data-zen-scroll-viewport
      class="zen-h-full zen-w-full zen-rounded-[inherit]"
      style="scrollbar-width: none"
      [style.overflow-x]="hasHorizontal() ? 'scroll' : 'hidden'"
      [style.overflow-y]="hasVertical() ? 'scroll' : 'hidden'"
    >
      <div #content style="min-width: 100%; display: table"><ng-content /></div>
    </div>
    <zen-scroll-bar orientation="vertical" />
    <ng-content select=zen-scroll-bar />
    @if (cornerVisible()) {
      <div
        style="position: absolute; bottom: 0"
        [style.width.px]="cornerWidth()"
        [style.height.px]="cornerHeight()"
        [style.right]="rtl() ? null : '0'"
        [style.left]="rtl() ? '0' : null"
      ></div>
    }
  `,
})
export class ScrollArea {
  /** When the scrollbars show: on `hover` (default), while scrolling, when overflowing (`auto`), or `always`. */
  readonly type = input<ScrollAreaType>("hover");
  /** Milliseconds before a `hover` / `scroll` bar hides. */
  readonly scrollHideDelay = input(600, { transform: numberAttribute });
  /** Puts the vertical bar on the left in RTL. Defaults to the computed `direction`. */
  readonly dir = input<"ltr" | "rtl">();
  readonly userClass = input<string>("", { alias: "class" });

  // A Radix root is a <div>: without zen-block, an unknown element is inline
  // and ignores the height a caller gives it. A caller's display class wins.
  protected readonly classes = computed(() => cn("zen-block zen-relative zen-overflow-hidden", this.userClass()));

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly viewportRef = viewChild.required<ElementRef<HTMLElement>>("viewport");
  private readonly contentRef = viewChild.required<ElementRef<HTMLElement>>("content");

  private readonly bars = signal<readonly ScrollBar[]>([]);
  private readonly overflowX = signal(false);
  private readonly overflowY = signal(false);
  private readonly hovering = signal(false);
  private readonly scrolling = signal(false);
  /** @internal */
  readonly cornerWidth = signal(0);
  /** @internal */
  readonly cornerHeight = signal(0);
  private readonly computedRtl = signal(false);

  /** @internal */
  readonly rtl = computed(() => (this.dir() ? this.dir() === "rtl" : this.computedRtl()));
  protected readonly hasVertical = computed(() => this.bars().some((b) => b.orientation() === "vertical"));
  protected readonly hasHorizontal = computed(() => this.bars().some((b) => b.orientation() === "horizontal"));
  protected readonly cornerVisible = computed(
    () => this.type() !== "scroll" && this.isVisible("vertical") && this.isVisible("horizontal") && this.hasHorizontal(),
  );

  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const viewport = this.viewport;
      this.computedRtl.set(getComputedStyle(this.host).direction === "rtl");
      const onScroll = () => {
        this.measure();
        if (this.type() !== "scroll") return;
        this.scrolling.set(true);
        this.scheduleHide(() => this.scrolling.set(false));
      };
      viewport.addEventListener("scroll", onScroll, { passive: true });
      // Drives the first measurement too, once the area has laid out; and the
      // content can change size after mount (a font loads, an image decodes).
      const ro = new ResizeObserver(() => this.measure());
      ro.observe(viewport);
      ro.observe(this.contentRef().nativeElement);
      this.destroyRef.onDestroy(() => {
        viewport.removeEventListener("scroll", onScroll);
        ro.disconnect();
      });
    });
    // Both bars showing leave a corner neither may run into (Radix's Corner).
    afterRenderEffect({
      mixedReadWrite: () => {
        const both = this.cornerVisible();
        const bar = (o: ScrollBarOrientation) => this.bars().find((b) => b.orientation() === o && b.visible());
        this.cornerWidth.set(both ? (bar("vertical")?.el.offsetWidth ?? 0) : 0);
        this.cornerHeight.set(both ? (bar("horizontal")?.el.offsetHeight ?? 0) : 0);
      },
    });
    this.destroyRef.onDestroy(() => clearTimeout(this.hideTimer));
  }


  /** @internal */
  get viewport(): HTMLElement {
    return this.viewportRef().nativeElement;
  }

  /** @internal Whether the bar for an axis should show now. */
  isVisible(orientation: ScrollBarOrientation): boolean {
    const overflowing = orientation === "vertical" ? this.overflowY() : this.overflowX();
    switch (this.type()) {
      case "always":
        return true;
      case "auto":
        return overflowing;
      case "scroll":
        return overflowing && this.scrolling();
      default:
        return overflowing && this.hovering();
    }
  }

  /** @internal */
  register(bar: ScrollBar): () => void {
    this.bars.update((bars) => [...bars, bar]);
    return () => this.bars.update((bars) => bars.filter((b) => b !== bar));
  }

  /** @internal Re-read the viewport's overflow and re-place every thumb. */
  measure(): void {
    const v = this.viewport;
    this.overflowX.set(v.scrollWidth - v.clientWidth > 1);
    this.overflowY.set(v.scrollHeight - v.clientHeight > 1);
    for (const bar of this.bars()) bar.position();
  }

  protected onPointerEnter(): void {
    clearTimeout(this.hideTimer);
    this.hovering.set(true);
  }

  protected onPointerLeave(): void {
    this.scheduleHide(() => this.hovering.set(false));
  }

  private scheduleHide(hide: () => void): void {
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(hide, this.scrollHideDelay());
  }
}

/**
 * ScrollBar — the track and thumb for one axis. The host IS the track (Radix's
 * Scrollbar element), so a caller's `class` lands on it, as in React. It must
 * sit inside a `<zen-scroll-area>`, which wires it to the viewport — as a Radix
 * ScrollBar has no context to attach to outside its Root.
 */
@Component({
  selector: "zen-scroll-bar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-orientation]": "orientation()",
    "[attr.data-state]": "visible() ? 'visible' : 'hidden'",
    "[attr.hidden]": "visible() ? null : ''",
    "[class]": "classes()",
    "[style]": "placement()",
    "(pointerdown)": "onTrackDown($event)",
    "(wheel)": "onWheel($event)",
  },
  template: `
    <div
      #thumb
      class="zen-relative zen-flex-1 zen-rounded-zen-full zen-bg-zen-border"
      [attr.data-state]="visible() ? 'visible' : 'hidden'"
      (pointerdown)="onThumbDown($event)"
    ></div>
  `,
})
export class ScrollBar {
  private readonly area = inject(ScrollArea);
  /** Which axis this scrollbar controls. */
  readonly orientation = input<ScrollBarOrientation>("vertical");
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly thumbRef = viewChild.required<ElementRef<HTMLElement>>("thumb");
  /** @internal */
  readonly visible = computed(() => this.area.isVisible(this.orientation()));

  protected readonly classes = computed(() => {
    const vertical = this.orientation() === "vertical";
    return cn(
      "zen-flex zen-touch-none zen-select-none zen-transition-colors",
      vertical && "zen-h-full zen-w-2.5 zen-border-l zen-border-l-transparent zen-p-px",
      !vertical && "zen-h-2.5 zen-flex-col zen-border-t zen-border-t-transparent zen-p-px",
      this.userClass(),
      // `hidden` alone loses to zen-flex; the hidden state says it in a class too.
      !this.visible() && "zen-hidden",
    );
  });

  /**
   * Radix's inline placement, as React renders it. Note the vertical bar's
   * `zen-h-full` outranks its `bottom`, so with both bars showing it runs the
   * full height into the corner — measured in React's demo (254px of a 256px
   * area), and kept so the two render alike. Vanilla's port stops it at the
   * corner instead (`height: auto`); fixing it belongs in every binding at once.
   */
  protected readonly placement = computed(() => {
    const rtl = this.area.rtl();
    if (this.orientation() === "vertical") {
      return {
        position: "absolute",
        top: "0",
        bottom: `${this.area.cornerHeight()}px`,
        [rtl ? "left" : "right"]: "0",
      };
    }
    return {
      position: "absolute",
      bottom: "0",
      [rtl ? "right" : "left"]: "0",
      [rtl ? "left" : "right"]: `${this.area.cornerWidth()}px`,
    };
  });

  private stopDrag: (() => void) | undefined;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(this.area.register(this));
    destroyRef.onDestroy(() => this.stopDrag?.());
    // A bar that just appeared has layout for the first time: place its thumb.
    afterRenderEffect({
      mixedReadWrite: () => {
        this.area.cornerWidth();
        this.area.cornerHeight();
        if (this.visible()) this.position();
      },
    });
  }

  private get vertical(): boolean {
    return this.orientation() === "vertical";
  }

  private metrics() {
    const vp = this.area.viewport;
    const cs = getComputedStyle(this.el);
    const vertical = this.vertical;
    const pad = vertical
      ? parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
      : parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const track = (vertical ? this.el.clientHeight : this.el.clientWidth) - pad;
    const view = vertical ? vp.clientHeight : vp.clientWidth;
    const content = vertical ? vp.scrollHeight : vp.scrollWidth;
    const thumb = Math.min(track, Math.max(track * (view / content), MIN_THUMB));
    return { vp, track, thumb, travel: track - thumb, max: content - view };
  }

  private getScroll(): number {
    return this.vertical ? this.area.viewport.scrollTop : this.area.viewport.scrollLeft;
  }

  private setScroll(value: number): void {
    if (this.vertical) this.area.viewport.scrollTop = value;
    else this.area.viewport.scrollLeft = value;
  }

  /** @internal Size and place the thumb from the viewport's scroll metrics. */
  position(): void {
    if (!this.visible()) return;
    const { travel, thumb, max } = this.metrics();
    const el = this.thumbRef().nativeElement;
    // In RTL, scrollLeft runs from 0 down to -max and the thumb starts at the right.
    const rtlX = !this.vertical && this.area.rtl();
    const fraction = max > 0 ? Math.abs(this.getScroll()) / max : 0;
    const offset = (rtlX ? -fraction : fraction) * travel;
    if (this.vertical) {
      el.style.height = `${thumb}px`;
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    } else {
      el.style.width = `${thumb}px`;
      el.style.transform = `translate3d(${offset}px, 0, 0)`;
    }
  }

  protected onThumbDown(e: PointerEvent): void {
    e.preventDefault();
    e.stopPropagation();
    const thumb = this.thumbRef().nativeElement;
    try {
      thumb.setPointerCapture(e.pointerId);
    } catch {
      /* not an active pointer (a synthetic event): document listeners still track it */
    }
    const start = this.vertical ? e.clientY : e.clientX;
    const startScroll = this.getScroll();
    const { travel, max } = this.metrics();
    const onMove = (ev: PointerEvent) => {
      const delta = (this.vertical ? ev.clientY : ev.clientX) - start;
      this.setScroll(startScroll + (travel > 0 ? (delta / travel) * max : 0));
    };
    const stop = () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", stop);
      this.stopDrag = undefined;
    };
    this.stopDrag?.();
    this.stopDrag = stop;
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", stop);
  }

  /** Pressing the track (not the thumb) pages towards the pointer, centring the thumb on it. */
  protected onTrackDown(e: PointerEvent): void {
    if (e.target !== this.el) return;
    const rect = this.el.getBoundingClientRect();
    const { travel, thumb, max } = this.metrics();
    const at = this.vertical ? e.clientY - rect.top : e.clientX - rect.left;
    const fraction = Math.max(0, Math.min(1, travel > 0 ? (at - thumb / 2) / travel : 0));
    this.setScroll(!this.vertical && this.area.rtl() ? -(1 - fraction) * max : fraction * max);
  }

  /** The bar sits over the viewport, so a wheel over it must scroll the viewport itself. */
  protected onWheel(e: WheelEvent): void {
    const { max } = this.metrics();
    const next = this.getScroll() + (this.vertical ? e.deltaY : e.deltaX);
    this.setScroll(next);
    // Radix's isScrollingWithinScrollbarBounds: at an end, let the page scroll.
    if (Math.abs(next) > 0 && Math.abs(next) < max) e.preventDefault();
  }
}

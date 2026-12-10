import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  TemplateRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { settleScroll } from "@algorisys/zen-ui-core/scroll-settle";
import { injectLocale } from "../locale/locale";
import { arrowStep } from "../survey/radio-keys";
import { projectedContent } from "../../lib/projected";

/**
 * ObjectPageLayout — the Angular port of React's object detail page: a title
 * bar that stays, an object header that scrolls away, and a sticky anchor bar
 * whose links follow the section being read.
 *
 *   <div style="height: 520px">
 *     <zen-object-page-layout title="SO-4711" [sections]="sections" (selectedSectionChange)="…">
 *       <order-header header />
 *       <zen-object-status state="info">Open</zen-object-status>
 *     </zen-object-page-layout>
 *   </div>
 *
 * `sections` is DATA, as in React — the bar must render the whole list before
 * any section is on screen, and the spy needs an element per section. A
 * section's `content` (a ReactNode in React) is a `TemplateRef` here (PORTING:
 * a ReactNode inside data), or plain text. `header` is a named slot; the
 * default slot is the title bar's trailing content, as React's `children`.
 *
 * HEIGHT: the host is `h-full`; its container must have a definite height, or
 * the inner scroller has nothing to scroll and the bar sticks to nothing.
 *
 * SCROLL-SPY: an IntersectionObserver rooted at the CONTENT scroller (the demo
 * shell owns page scrolling, so a window-rooted one would never fire), over the
 * region from the bottom of the sticky bar to the bottom of the scroller: the
 * first section still reaching below the line is the one being read.
 *
 * ARIA: a `nav` landmark of buttons with `aria-current`, roving tabindex,
 * arrows and Home/End — not a tablist, since every section is on screen at once.
 *
 * IDS: a section's `id` is its DOM id, so it must be unique in the document.
 */

export interface ObjectPageSubSection {
  id: string;
  title: string;
  content: TemplateRef<unknown> | string;
}

export interface ObjectPageSection {
  id: string;
  title: string;
  subSections?: ObjectPageSubSection[];
  content?: TemplateRef<unknown> | string;
}

/**
 * Scroll the content scroller to a section, and nothing else: scrollIntoView
 * also scrolls every scrollable ancestor, which in a shell that clips its
 * overflow moved the whole shell. Lands the section `margin` below the top:
 * the bar's height, which is also its scroll-margin-top. Passed in rather than
 * read back from the style, because the first jump runs in the render pass
 * that measured the bar, before the margin binding has reached the DOM.
 */
function sectionTop(root: HTMLElement, el: HTMLElement, margin: number): number {
  return el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - margin;
}

/** A jump the user asked for should not also be an animation they didn't. */
const reducedMotion = () =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TITLE_CLASS = "zen-m-0 zen-min-w-0 zen-truncate zen-text-base zen-font-semibold";
const SECTION_TITLE_CLASS =
  "zen-m-0 zen-mb-3 zen-[font-size:var(--zen-object-page-section-title-size)] zen-[line-height:var(--zen-line-height-sm)] zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg";
const SUB_TITLE_CLASS = "zen-m-0 zen-mb-2 zen-text-sm zen-font-semibold";

@Component({
  selector: "zen-object-page-layout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    "[class]": "classes()",
    // `title` is the page's heading, not the element's tooltip.
    "[attr.title]": "null",
  },
  template: `
    <!-- h1–h6 for a level, clamped: Angular has no dynamic tag. -->
    <ng-template #heading let-level let-id="id" let-cls="cls" let-text="text">
      @switch (level) {
        @case (1) { <h1 [attr.id]="id" [class]="cls">{{ text }}</h1> }
        @case (2) { <h2 [attr.id]="id" [class]="cls">{{ text }}</h2> }
        @case (3) { <h3 [attr.id]="id" [class]="cls">{{ text }}</h3> }
        @case (4) { <h4 [attr.id]="id" [class]="cls">{{ text }}</h4> }
        @case (5) { <h5 [attr.id]="id" [class]="cls">{{ text }}</h5> }
        @default { <h6 [attr.id]="id" [class]="cls">{{ text }}</h6> }
      }
    </ng-template>
    <ng-template #body let-content>
      @if (isTemplate(content)) {
        <ng-container [ngTemplateOutlet]="content" />
      } @else {
        {{ content }}
      }
    </ng-template>

    <!-- The title bar: title plus trailing content (actions, a status), which
         do not scroll away. React omits it when there is neither. -->
    <div [class]="titleBarClass()">
      @if (title()) {
        <ng-container *ngTemplateOutlet="heading; context: { $implicit: level(0), cls: titleClass, text: title() }" />
      }
      <div #trailingEl class="zen-ml-auto zen-flex zen-shrink-0 zen-items-center zen-gap-2 empty:zen-hidden"><ng-content /></div>
    </div>

    <!-- scroll-padding-top: whatever the browser scrolls into view in here
         lands below the sticky bar. relative: the containing block for
         anything absolutely placed inside. -->
    <div #scrollEl class="zen-relative zen-min-h-0 zen-flex-1 zen-overflow-y-auto" [style.scroll-padding-top.px]="barHeight()">
      <div class="zen-border-b zen-border-zen-border zen-px-zen-section-x zen-py-4 empty:zen-hidden"><ng-content select="[header]" /></div>

      @if (showAnchorBar()) {
        <nav
          #barEl
          [attr.aria-label]="anchorBarLabel() ?? locale.t('objectPage.objectPageSections')"
          class="zen-sticky zen-top-0 zen-z-10 zen-flex zen-h-zen-anchor-bar zen-items-stretch zen-gap-1 zen-overflow-x-auto zen-border-b zen-border-zen-border zen-bg-zen-background zen-px-4"
        >
          @for (s of sections(); track s.id; let i = $index) {
            <button
              #anchorEl
              type="button"
              [attr.data-anchor-id]="s.id"
              [attr.aria-current]="activeId() === s.id ? 'true' : null"
              [tabIndex]="tabbableAnchor() === s.id ? 0 : -1"
              (focus)="focusedAnchor.set(s.id)"
              (keydown)="onAnchorKeyDown($event, i)"
              (click)="goToSection(s.id, true, true)"
              [class]="anchorClass(activeId() === s.id)"
            >
              {{ s.title }}
              @if (activeId() === s.id) {
                <span aria-hidden="true" class="zen-absolute zen-inset-x-2 zen-bottom-0 zen-h-0.5 zen-rounded-zen-full zen-bg-zen-primary"></span>
              }
            </button>
          }
        </nav>
      }

      @for (s of sections(); track s.id) {
        <section
          #sectionEl
          [attr.id]="s.id"
          [attr.data-section-id]="s.id"
          [attr.aria-labelledby]="s.id + '-title'"
          [style.scroll-margin-top.px]="barHeight()"
          class="zen-block zen-border-b zen-border-zen-border zen-px-zen-section-x zen-py-zen-section-y"
        >
          <ng-container *ngTemplateOutlet="heading; context: { $implicit: level(1), id: s.id + '-title', cls: sectionTitleClass, text: s.title }" />
          @if (s.content !== undefined && s.content !== null) {
            <ng-container *ngTemplateOutlet="body; context: { $implicit: s.content }" />
          }
          @for (sub of s.subSections ?? []; track sub.id) {
            <section
              [attr.id]="sub.id"
              [attr.aria-labelledby]="sub.id + '-title'"
              class="zen-block zen-mt-4 zen-border-t zen-border-zen-border zen-pt-4 first:zen-mt-0 first:zen-border-t-0 first:zen-pt-0"
            >
              <ng-container *ngTemplateOutlet="heading; context: { $implicit: level(2), id: sub.id + '-title', cls: subTitleClass, text: sub.title }" />
              <ng-container *ngTemplateOutlet="body; context: { $implicit: sub.content }" />
            </section>
          }
        </section>
      }

      <div aria-hidden="true" [style.height.px]="tailSpace()"></div>
    </div>
  `,
})
export class ObjectPageLayout implements OnInit {
  readonly sections = input<ObjectPageSection[]>([]);
  /** Controlled active section. Setting it scrolls there — a command, not a mirror. */
  readonly selectedSectionId = input<string | undefined>(undefined);
  readonly defaultSelectedSectionId = input<string | undefined>(undefined);
  /** React's `onSelectedSectionChange`: a click on an anchor, or a scroll that changes the section. */
  readonly selectedSectionChange = output<string>();
  /** Stays put above the scroller. */
  readonly title = input<string | undefined>(undefined);
  readonly showAnchorBar = input(true, { transform: booleanAttribute });
  /** Accessible name for the anchor bar's nav landmark. */
  readonly anchorBarLabel = input<string | undefined>(undefined);
  /** The title's heading level; sections sit one below and sub-sections two below. Default 2. */
  readonly headingLevel = input<1 | 2 | 3 | 4, unknown>(2, {
    transform: (v: unknown) => Math.min(Math.max(numberAttribute(v, 2), 1), 4) as 1 | 2 | 3 | 4,
  });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly titleClass = TITLE_CLASS;
  protected readonly sectionTitleClass = SECTION_TITLE_CLASS;
  protected readonly subTitleClass = SUB_TITLE_CLASS;

  private readonly scrollEl = viewChild.required<ElementRef<HTMLElement>>("scrollEl");
  private readonly barEl = viewChild<ElementRef<HTMLElement>>("barEl");
  private readonly trailingEl = viewChild.required<ElementRef<HTMLElement>>("trailingEl");
  private readonly sectionEls = viewChildren<ElementRef<HTMLElement>>("sectionEl");
  private readonly anchorEls = viewChildren<ElementRef<HTMLButtonElement>>("anchorEl");
  private readonly hasTrailing = projectedContent(() => this.trailingEl().nativeElement);

  private readonly internalSelected = signal<string | undefined>(undefined);
  /** @internal */
  readonly activeId = computed(() => this.selectedSectionId() ?? this.internalSelected() ?? this.sections()[0]?.id);
  /** @internal Roving tabindex: the bar is one tab stop. */
  readonly focusedAnchor = signal<string | null>(null);
  protected readonly tabbableAnchor = computed(() => this.focusedAnchor() ?? this.activeId());

  /** The bar's measured height: the spy's line and the sections' scroll-margin. */
  protected readonly barHeight = signal(0);
  /** Trailing space, so the LAST section can scroll up to the line. */
  protected readonly tailSpace = signal(0);

  /** What the spy last reported — also keeps a controlled id from scrolling back. */
  private spyId: string | undefined;
  private suppress = false;
  /** Detaches the in-flight scroll's settle watch; a newer jump replaces it. */
  private cancelSettle: (() => void) | null = null;
  private recheck: (() => void) | null = null;
  private didInit = false;

  protected readonly classes = computed(() =>
    cn("zen-flex zen-h-full zen-flex-col zen-overflow-hidden zen-bg-zen-background zen-text-zen-foreground", this.userClass()),
  );
  protected readonly titleBarClass = computed(() =>
    cn(
      "zen-flex zen-shrink-0 zen-items-center zen-gap-3 zen-border-b zen-border-zen-border zen-px-zen-section-x zen-py-zen-bar-y",
      !this.title() && !this.hasTrailing() && "zen-hidden",
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelSettle?.());
    // Bar height, re-measured on resize.
    afterRenderEffect((onCleanup) => {
      const bar = this.barEl()?.nativeElement;
      if (!bar) {
        this.barHeight.set(0);
        return;
      }
      this.barHeight.set(bar.offsetHeight);
      const ro = new ResizeObserver(() => this.barHeight.set(bar.offsetHeight));
      ro.observe(bar);
      onCleanup(() => ro.disconnect());
    });

    // The tail spacer. No feedback loop: it changes the content height, and
    // neither term reads it.
    afterRenderEffect((onCleanup) => {
      const root = this.scrollEl().nativeElement;
      const els = this.sectionEls();
      const last = els[els.length - 1]?.nativeElement;
      const bar = this.barHeight();
      if (!last) return;
      const recompute = () => this.tailSpace.set(Math.max(0, root.clientHeight - last.offsetHeight - bar));
      recompute();
      const ro = new ResizeObserver(recompute);
      ro.observe(root);
      ro.observe(last);
      onCleanup(() => ro.disconnect());
    });

    // The spy: which sections still reach below the line where the bar ends.
    // The first of them (in document order) is the one being read. Observing
    // everything from the line to the bottom, not a thin band, so neither the
    // extremes nor a flick that jumps a band go unanswered.
    afterRenderEffect((onCleanup) => {
      const root = this.scrollEl().nativeElement;
      const els = this.sectionEls().map((r) => r.nativeElement);
      const bar = this.barHeight();
      const sections = this.sections();
      if (!els.length) return;
      const below = new Set<string>();
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const id = (e.target as HTMLElement).dataset["sectionId"];
            if (!id) continue;
            if (e.isIntersecting) below.add(id);
            else below.delete(id);
          }
          // A click is already scrolling somewhere; what it flies past is not
          // what is being read. Membership is still tracked above.
          if (this.suppress) return;
          const next = sections.find((s) => below.has(s.id))?.id;
          if (!next || next === this.spyId) return;
          this.spyId = next;
          this.commit(next);
        },
        // The extra pixel decides max scroll for the last section, not its
        // predecessor by a rounding error.
        { root, rootMargin: `-${bar + 1}px 0px 0px 0px`, threshold: 0 },
      );
      els.forEach((el) => io.observe(el));
      // Re-observing replays a fresh entry for every section (after a muted jump).
      this.recheck = () =>
        els.forEach((el) => {
          io.unobserve(el);
          io.observe(el);
        });
      onCleanup(() => {
        this.recheck = null;
        io.disconnect();
      });
    });

    // The initial selection is a scroll position, not just a highlight. Waits
    // for the bar's height, which scroll-margin-top depends on.
    afterRenderEffect(() => {
      const bar = this.barHeight();
      const showBar = this.showAnchorBar();
      if (this.didInit || !this.sectionEls().length) return;
      if (showBar && bar === 0) return;
      this.didInit = true;
      untracked(() => {
        const id = this.selectedSectionId() ?? this.defaultSelectedSectionId();
        if (!id || id === this.sections()[0]?.id) return;
        this.goToSection(id, false, false);
      });
    });

    // A controlled selectedSectionId is a command.
    afterRenderEffect(() => {
      const id = this.selectedSectionId();
      if (id === undefined || !this.didInit) return;
      untracked(() => {
        if (id === this.spyId) return;
        this.goToSection(id, true, false);
      });
    });
  }

  ngOnInit(): void {
    this.spyId = this.selectedSectionId() ?? this.defaultSelectedSectionId() ?? this.sections()[0]?.id;
    const d = this.defaultSelectedSectionId();
    if (d !== undefined) this.internalSelected.set(d);
  }

  /** Clamped heading level, `offset` below the title's. */
  protected level(offset: number): number {
    return Math.min(this.headingLevel() + offset, 6);
  }

  protected isTemplate(c: unknown): c is TemplateRef<unknown> {
    return c instanceof TemplateRef;
  }

  protected anchorClass(active: boolean): string {
    return cn(
      "zen-relative zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-whitespace-nowrap zen-border-0 zen-bg-transparent zen-px-3 zen-text-sm zen-transition-colors",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
      active ? "zen-font-semibold zen-text-zen-primary" : "zen-text-zen-muted-fg hover:zen-text-zen-foreground",
    );
  }

  private commit(id: string): void {
    this.internalSelected.set(id);
    this.selectedSectionChange.emit(id);
  }

  /**
   * Scroll a section to the anchor line and make it current. `notify` is off
   * for the cases the caller already knows (the initial selection, a
   * controlled id it just set), so the output only reports what the component
   * decided: a click, or a scroll.
   */
  protected goToSection(id: string, animate: boolean, notify: boolean): void {
    const el = this.sectionEls().find((r) => r.nativeElement.dataset["sectionId"] === id)?.nativeElement;
    const root = this.scrollEl().nativeElement;
    if (!el) return;
    this.spyId = id;
    if (notify) this.commit(id);
    else this.internalSelected.set(id);

    // Mute the spy until the scroll settles, or the bar strobes through every
    // section the animation passes and the last to report wins. "Settled"
    // means arrived, scrollend, or the user took over — not "120 ms of quiet",
    // which a loaded thread outlasts mid-flight (see core's scroll-settle.ts).
    // A jump made while another is still flying replaces it.
    this.cancelSettle?.();
    this.suppress = true;
    const top = sectionTop(root, el, this.barHeight());
    this.cancelSettle = settleScroll(root, top, () => {
      this.cancelSettle = null;
      this.suppress = false;
      this.recheck?.();
    });
    root.scrollTo({ top, behavior: animate && !reducedMotion() ? "smooth" : "auto" });
  }

  private focusAnchor(id: string): void {
    this.focusedAnchor.set(id);
    this.anchorEls()
      .find((r) => r.nativeElement.dataset["anchorId"] === id)
      ?.nativeElement.focus();
  }

  protected onAnchorKeyDown(e: KeyboardEvent, index: number): void {
    const sections = this.sections();
    const last = sections.length - 1;
    const step = arrowStep(e.key, e.currentTarget as Element);
    let to: number | null = null;
    if (step === 1) to = index === last ? 0 : index + 1;
    else if (step === -1) to = index === 0 ? last : index - 1;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = last;
    if (to === null) return;
    e.preventDefault();
    this.focusAnchor(sections[to]!.id);
  }
}

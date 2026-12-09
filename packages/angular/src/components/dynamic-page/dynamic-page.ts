import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";

/**
 * DynamicPage — the Angular port of React's page whose header COLLAPSES
 * ("snaps") as the content scrolls, leaving a sticky title bar behind, plus an
 * optional floating footer.
 *
 *   <zen-dynamic-page class="zen-h-[520px]">
 *     <zen-dynamic-page-title heading="Order 4711" subheading="Acme Corp">
 *       <button zenButton actions>Save</button>
 *     </zen-dynamic-page-title>
 *     <zen-dynamic-page-header aria-label="Order details">…facts…</zen-dynamic-page-header>
 *     <div>…content…</div>
 *     <zen-dynamic-page-footer>…</zen-dynamic-page-footer>
 *   </zen-dynamic-page>
 *
 * The ROOT is the scroll container and the title is `sticky top-0` inside it;
 * snapping reads the root's `scrollTop`, never `window` (the demo shell's
 * `.app-content` owns page scrolling, so the document never scrolls). The root
 * therefore needs a BOUNDED height from its parent — `min-height` is a floor,
 * and a root free to grow never scrolls and never snaps.
 *
 * React's ReactNode props on DynamicPageTitle (`actions`, `breadcrumbs`,
 * `expandedContent`, `snappedContent`) are named slots; `heading` and
 * `subheading` are strings. Parts register with the page through DI.
 */

/** Slop before a scroll counts as intent to snap. A scroll measurement, not a token. */
const SNAP_THRESHOLD_PX = 8;

@Component({
  selector: "zen-dynamic-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[attr.data-header-expanded]": "expanded() ? '' : null",
    "[attr.data-header-pinned]": "pinned() ? '' : null",
  },
  template: `<ng-content />`,
})
export class DynamicPage {
  /** Two-way: `[(headerExpanded)]`. Unbound, the page owns it (seeded by `defaultHeaderExpanded`). */
  readonly headerExpanded = model<boolean | undefined>(undefined);
  readonly defaultHeaderExpanded = input(true, { transform: booleanAttribute });
  /** Offer the pin toggle that keeps the header expanded while scrolling. */
  readonly headerPinnable = input(true, { transform: booleanAttribute });
  /** Set false to hide a `<zen-dynamic-page-footer>` without unmounting the page. */
  readonly showFooter = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly expanded = linkedSignal(() => this.headerExpanded() ?? this.defaultHeaderExpanded());
  /** @internal */
  readonly pinned = signal(false);
  /** @internal */
  readonly headerId = uniqueId("zen-dynamic-page-header");
  /** @internal Set by the parts; signals so a late-mounting part is picked up. */
  readonly titleEl = signal<HTMLElement | null>(null);
  /** @internal */
  readonly headerEl = signal<HTMLElement | null>(null);

  protected readonly classes = computed(() =>
    cn(
      "zen-relative zen-flex zen-h-full zen-flex-col zen-overflow-y-auto zen-bg-zen-background zen-text-zen-foreground",
      // Scroll anchoring would subtract the collapsing header's height from
      // scrollTop, dropping it to 0, which re-expands — the snap would undo itself.
      "zen-[overflow-anchor:none]",
      this.userClass(),
    ),
  );

  constructor() {
    const root = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;

    const onScroll = () => {
      if (this.pinned()) return;
      const top = root.scrollTop;
      if (top <= 0) {
        this.setExpanded(true);
        return;
      }
      if (top <= SNAP_THRESHOLD_PX) return;
      // Refuse to snap when collapsing would destroy the scroll distance that
      // triggered it: the scroller would clamp to 0, re-expand, and flap.
      const headerH = this.headerEl()?.offsetHeight ?? 0;
      if (root.scrollHeight - root.clientHeight - headerH <= SNAP_THRESHOLD_PX) return;
      this.setExpanded(false);
    };
    root.addEventListener("scroll", onScroll, { passive: true });

    // A page that stops being pinnable must not strand a pinned header.
    effect(() => {
      if (!this.headerPinnable() && this.pinned()) this.pinned.set(false);
    });

    // A pinned header sticks directly BELOW the title, so it needs the
    // title's height — published as a custom property, written imperatively
    // (it changes on resize, not on render).
    let ro: ResizeObserver | null = null;
    effect(() => {
      const title = this.titleEl();
      ro?.disconnect();
      ro = null;
      if (!title) return;
      const sync = () => root.style.setProperty("--zen-dynamic-page-title-h", `${title.offsetHeight}px`);
      sync();
      ro = new ResizeObserver(sync);
      ro.observe(title);
    });
    inject(DestroyRef).onDestroy(() => {
      ro?.disconnect();
      root.removeEventListener("scroll", onScroll);
    });
  }

  /** @internal Updates the state and reports it; a repeat of the current value reports nothing. */
  setExpanded(v: boolean): void {
    if (this.expanded() === v) return;
    this.expanded.set(v);
    this.headerExpanded.set(v);
  }
}

@Component({
  selector: "zen-dynamic-page-title",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    "[class]": "classes()",
    "[attr.data-state]": "page.expanded() ? 'expanded' : 'snapped'",
    // `heading` is not the element's tooltip.
    "[attr.title]": "null",
  },
  template: `
    <div class="zen-mb-1 zen-min-w-0 empty:zen-hidden"><ng-content select="[breadcrumbs]" /></div>
    <div class="zen-flex zen-items-start zen-justify-between zen-gap-4">
      <div class="zen-min-w-0 zen-flex-1">
        <h2 class="zen-m-0">
          <!-- The heading IS the expand/collapse control: one real button with
               aria-expanded, its text the accessible name. -->
          <button
            type="button"
            [attr.aria-expanded]="page.expanded()"
            [attr.aria-controls]="page.headerId"
            (click)="page.setExpanded(!page.expanded())"
            class="zen-group zen-inline-flex zen-max-w-full zen-items-center zen-gap-1.5 zen-rounded-zen-md zen-bg-transparent zen-px-1 zen-py-0.5 zen-text-lg zen-font-semibold zen-leading-tight zen-text-zen-foreground zen-transition-colors hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
          >
            <span class="zen-truncate">{{ heading() }}</span>
            <svg zenIcon [name]="page.expanded() ? 'chevron-up' : 'chevron-down'" [size]="16" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
          </button>
        </h2>
        @if (subheading()) {
          <p class="zen-m-0 zen-px-1 zen-text-sm zen-text-zen-muted-fg">{{ subheading() }}</p>
        }
        @if (page.expanded()) {
          <ng-content select="[expandedContent]" />
        } @else {
          <ng-content select="[snappedContent]" />
        }
        <ng-content />
      </div>
      <div class="zen-flex zen-shrink-0 zen-items-center zen-gap-2 empty:zen-hidden"><ng-content select="[actions]" /></div>
    </div>
  `,
})
export class DynamicPageTitle {
  readonly heading = input.required<string>();
  readonly subheading = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly page = inject(DynamicPage);
  protected readonly classes = computed(() =>
    // Sticky at ALL times — only the header below it ever collapses.
    cn("zen-block zen-sticky zen-top-0 zen-z-20 zen-shrink-0 zen-bg-zen-background zen-px-4 zen-pb-2 zen-pt-3", this.userClass()),
  );

  constructor() {
    const el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    this.page.titleEl.set(el);
    inject(DestroyRef).onDestroy(() => {
      if (this.page.titleEl() === el) this.page.titleEl.set(null);
    });
  }
}

@Component({
  selector: "zen-dynamic-page-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    role: "region",
    "[attr.id]": "page.headerId",
    "[attr.aria-label]": "ariaLabel() ?? locale.t('dynamicPage.pageHeader')",
    "[attr.data-state]": "page.expanded() ? 'expanded' : 'collapsed'",
    "[class]": "classes()",
    "[style.top]": "page.pinned() ? 'var(--zen-dynamic-page-title-h, 0px)' : null",
    // Collapsed content is clipped, not removed — without inert it keeps its
    // place in the tab order and the accessibility tree.
    "[inert]": "!page.expanded()",
  },
  template: `
    <div class="zen-min-h-0 zen-overflow-hidden">
      <div class="zen-flex zen-items-end zen-justify-between zen-gap-4 zen-px-4 zen-pb-3 zen-pt-1">
        <div class="zen-min-w-0 zen-flex-1"><ng-content /></div>
        @if (page.headerPinnable()) {
          <button
            type="button"
            [attr.aria-pressed]="page.pinned()"
            [attr.aria-label]="page.pinned() ? (unpinLabel() ?? locale.t('dynamicPage.unpinHeader')) : (pinLabel() ?? locale.t('dynamicPage.pinHeader'))"
            (click)="page.pinned.set(!page.pinned())"
            [class]="pinClasses()"
          >
            <svg zenIcon name="lock" [size]="14"></svg>
          </button>
        }
      </div>
    </div>
  `,
})
export class DynamicPageHeader {
  /** Names the header region (React's `aria-label`); "Page header" by default. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
  readonly pinLabel = input<string>();
  readonly unpinLabel = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly page = inject(DynamicPage);
  protected readonly locale = injectLocale();

  protected readonly classes = computed(() =>
    cn(
      // 1fr → 0fr on a grid row collapses to zero without measuring, and
      // animates, which height:auto cannot. The transition property is an
      // arbitrary PROPERTY: Uno has no arbitrary form of transition-*.
      "zen-grid zen-shrink-0 zen-overflow-hidden zen-border-b zen-border-zen-border zen-bg-zen-background zen-[transition-property:grid-template-rows] zen-duration-200 zen-ease-out",
      this.page.expanded() ? "zen-grid-rows-[1fr]" : "zen-grid-rows-[0fr]",
      // Pinned: ride along under the sticky title instead of scrolling away.
      this.page.pinned() && "zen-sticky zen-z-10",
      this.userClass(),
    ),
  );
  protected readonly pinClasses = computed(() =>
    cn(
      "zen-inline-flex zen-h-7 zen-w-7 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-md zen-bg-transparent zen-text-zen-muted-fg zen-transition-colors hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.page.pinned() && "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
    ),
  );

  constructor() {
    const el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    this.page.headerEl.set(el);
    inject(DestroyRef).onDestroy(() => {
      if (this.page.headerEl() === el) this.page.headerEl.set(null);
    });
  }
}

/**
 * The floating footer. The host is React's outer RAIL (sticky to the bottom,
 * `mt-auto` when the content is short, click-through margins); a caller's
 * `class` lands on the inner bar, where React's `className` goes.
 */
@Component({
  selector: "zen-dynamic-page-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.class]": "page.showFooter() ? railClass : 'zen-hidden'",
  },
  template: `
    @if (page.showFooter()) {
      <div [class]="classes()"><ng-content /></div>
    }
  `,
})
export class DynamicPageFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly page = inject(DynamicPage);
  protected readonly railClass =
    "zen-block zen-pointer-events-none zen-sticky zen-bottom-0 zen-z-30 zen-mt-auto zen-shrink-0 zen-p-3";
  protected readonly classes = computed(() =>
    cn(
      "zen-pointer-events-auto zen-flex zen-items-center zen-justify-end zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-3 zen-py-2 zen-shadow-lg",
      this.userClass(),
    ),
  );
}

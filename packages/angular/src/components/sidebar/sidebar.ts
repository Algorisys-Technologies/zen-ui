import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  type Signal,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
  type EmbeddedViewRef,
  type OnDestroy,
  type OnInit,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  viewChild,
} from "@angular/core";
import { afterTransition, afterWidthTransition } from "@algorisys/zen-ui-core/sidebar";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Directionality } from "@angular/cdk/bidi";
import { Overlay, type OverlayRef } from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import { Popover, PopoverAnchor, PopoverContent } from "../popover/popover";
import { uniqueId } from "../../lib/id";
import { positionsFor } from "../../lib/placement";
import { injectLocale } from "../locale/locale";

/**
 * Sidebar — the Angular port of React's collapsible navigation shell. The
 * provider holds the open/collapsed state; the parts compose the header /
 * scrollable content / grouped menu / footer. Collapsing shrinks the rail to
 * an icon-only strip.
 *
 *   <zen-sidebar-provider>
 *     <aside zenSidebar>
 *       <zen-sidebar-header><button zenSidebarTrigger></button><strong>Acme</strong></zen-sidebar-header>
 *       <zen-sidebar-content>
 *         <zen-sidebar-group>
 *           <zen-sidebar-group-label>Main</zen-sidebar-group-label>
 *           <ul zenSidebarMenu>
 *             <li zenSidebarMenuItem>
 *               <a zenSidebarMenuButton routerLink="/" active><svg>…</svg><span>Home</span></a>
 *             </li>
 *           </ul>
 *         </zen-sidebar-group>
 *       </zen-sidebar-content>
 *     </aside>
 *     <main>…</main>
 *   </zen-sidebar-provider>
 *
 * Parts React renders as one landmark, list, row, link or text element
 * (`<aside>`, `<ul>`, `<li>`, `<button>`/`<a>`, `<span>`) are attributes on that
 * element — React's `asChild` is putting the attribute on an `<a>`; the `<div>`
 * parts are `zen-sidebar-*` elements. The parts' child selectors (`[&>span]`,
 * `[&>svg]`) then see the caller's elements exactly as React's do.
 *
 * Three ways to collapse, all from the provider: `collapseMode="icon"` (the
 * default, an icon rail), `collapseMode="hidden"` (gone, and inert), and
 * `overlay` (`true`, or `{ below: 900 }` while the sidebar's CONTAINER is
 * narrower than that) — it starts closed and opens over the content, closing
 * on Esc, a click outside it, or following a link in it. React's overlay is
 * the same `<aside>` restyled, not a Sheet, so the menu is not remounted when
 * the width crosses the breakpoint; this port keeps that.
 */

/** Every collapse transition runs on the same clock, so nothing finishes early and pops. */
const MOTION = "zen-duration-[var(--zen-sidebar-duration)] zen-ease-[var(--zen-sidebar-ease)]";

/**
 * Only while the sidebar is collapsed or moving (`data-collapsed`,
 * `data-transitioning` on the aside) do its parts keep to one line and clip.
 */
const COMPACT =
  "[[data-collapsed]_&]:zen-overflow-hidden [[data-collapsed]_&]:zen-whitespace-nowrap [[data-transitioning]_&]:zen-overflow-hidden [[data-transitioning]_&]:zen-whitespace-nowrap";

/** What `useSidebar()` returns: React's context value, with its state as signals. */
interface SidebarContextValue {
  collapsed: Signal<boolean>;
  setCollapsed: (v: boolean) => void;
  toggle: () => void;
  /** Drawn as an icon rail: collapsed, in the icon mode, not as an overlay. What the parts style by. */
  rail: Signal<boolean>;
  collapseMode: Signal<"icon" | "hidden">;
  /** The sidebar is an overlay right now (always, or because its container is narrow). */
  overlayActive: Signal<boolean>;
  setOverlayActive: (v: boolean) => void;
  overlay: Signal<boolean | { below: number } | undefined>;
}

/** Holds the collapsed state every part reads. Renders no box (`display: contents`). */
@Component({
  selector: "zen-sidebar-provider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class SidebarProvider {
  /** Uncontrolled initial collapsed state. */
  readonly defaultCollapsed = input(false, { transform: booleanAttribute });
  /** Two-way: `[(collapsed)]`. React's `collapsed` + `onCollapsedChange`. */
  readonly collapsed = model<boolean | undefined>(undefined);
  /** Shrink to an icon rail (`"icon"`), or hide entirely (`"hidden"`), for a menu without icons. */
  readonly collapseMode = input<"icon" | "hidden">("icon");
  /** Open over the content: `true` always, or `{ below: 900 }` while the sidebar's container is narrower. */
  readonly overlay = input<boolean | { below: number } | undefined>(undefined);

  private readonly state = linkedSignal(() => this.collapsed() ?? this.defaultCollapsed());
  private readonly overlayActive = signal(false);
  // Normalised to primitives, so a new `{ below }` literal each render changes nothing.
  private readonly below = computed(() => {
    const o = this.overlay();
    return typeof o === "object" ? o.below : undefined;
  });
  private readonly always = computed(() => this.overlay() === true);

  /** @internal What useSidebar() hands out. */
  readonly context: SidebarContextValue = {
    collapsed: this.state.asReadonly(),
    setCollapsed: (v) => this.setCollapsed(v),
    toggle: () => this.setCollapsed(!this.state()),
    rail: computed(() => this.state() && this.collapseMode() === "icon" && !this.overlayActive()),
    collapseMode: this.collapseMode,
    overlayActive: this.overlayActive.asReadonly(),
    setOverlayActive: (v) => this.overlayActive.set(v),
    overlay: computed(() => {
      const below = this.below();
      return this.always() ? true : below !== undefined ? { below } : undefined;
    }),
  };

  private setCollapsed(v: boolean): void {
    this.state.set(v);
    // A model emits collapsedChange on set, as React calls onCollapsedChange.
    this.collapsed.set(v);
  }
}

/** The sidebar's state, from inside a `<zen-sidebar-provider>` (call it in an injection context). */
export function useSidebar(): SidebarContextValue {
  const provider = inject(SidebarProvider, { optional: true });
  if (!provider) throw new Error("useSidebar must be used within a <SidebarProvider>");
  return provider.context;
}

/** The `<aside>` itself: `<aside zenSidebar>`. */
@Directive({
  selector: "aside[zenSidebar]",
  host: {
    "[attr.data-collapsed]": "ctx.collapsed() ? 'true' : null",
    "[attr.data-transitioning]": "transitioning() ? 'true' : null",
    "[attr.data-overlay]": "overlayMode() ? '' : null",
    "[attr.inert]": "hidden() ? '' : null",
    "[class]": "classes()",
  },
})
export class Sidebar {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly ctx = useSidebar();
  private readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

  private readonly narrow = signal(false);
  /** @internal */
  readonly overlayMode = computed(() => this.ctx.overlay() === true || this.narrow());
  protected readonly hidden = computed(
    () => this.ctx.collapsed() && (this.ctx.collapseMode() === "hidden" || this.overlayMode()),
  );
  // overlayActive too: set in the same pass that closes a sidebar entering
  // overlay mode, so the moment in between does not count as open.
  private readonly open = computed(() => this.overlayMode() && this.ctx.overlayActive() && !this.ctx.collapsed());
  protected readonly transitioning = signal(false);
  private readonly slide = signal(false);

  constructor() {
    const below = computed(() => {
      const o = this.ctx.overlay();
      return typeof o === "object" ? o.below : undefined;
    });

    // Overlay below a width, measured on the sidebar's CONTAINER, not the window.
    effect((onCleanup) => {
      const b = below();
      const parent = this.el.parentElement;
      if (!parent || b === undefined) {
        this.narrow.set(false);
        return;
      }
      const measure = () => this.narrow.set(parent.clientWidth < b);
      const ro = new ResizeObserver(measure);
      ro.observe(parent);
      measure();
      onCleanup(() => ro.disconnect());
    });

    // Entering overlay mode closes it; leaving restores the state it had
    // before. Runs on a CHANGE of mode only, not on every collapse.
    let wasOverlay = false;
    let beforeOverlay = false;
    effect(() => {
      const overlay = this.overlayMode();
      untracked(() => {
        if (overlay === wasOverlay) return;
        wasOverlay = overlay;
        this.ctx.setOverlayActive(overlay);
        if (overlay) {
          beforeOverlay = this.ctx.collapsed();
          this.ctx.setCollapsed(true);
        } else {
          this.ctx.setCollapsed(beforeOverlay);
        }
      });
    });

    // An open overlay: Esc and a click outside close it, as does following a
    // link in it; it takes focus when it opens and gives it back when it closes.
    effect((onCleanup) => {
      if (!this.open()) return;
      const el = this.el;
      const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const close = (restoreFocus: boolean) => {
        this.ctx.setCollapsed(true);
        if (restoreFocus && el.contains(document.activeElement)) returnTo?.focus({ preventScroll: true });
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape" && !e.defaultPrevented) close(true);
      };
      const onPointer = (e: PointerEvent) => {
        const t = e.target as Element;
        if (el.contains(t) || t.closest?.("[data-sidebar-trigger]")) return;
        close(false);
      };
      const onClick = (e: MouseEvent) => {
        if ((e.target as Element).closest?.("a[href]")) close(false);
      };
      document.addEventListener("keydown", onKey);
      document.addEventListener("pointerdown", onPointer, true);
      el.addEventListener("click", onClick);
      const frame = requestAnimationFrame(() => {
        if (!el.contains(document.activeElement)) {
          el.querySelector<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')?.focus({
            preventScroll: true,
          });
        }
      });
      onCleanup(() => {
        cancelAnimationFrame(frame);
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("pointerdown", onPointer, true);
        el.removeEventListener("click", onClick);
      });
    });

    // Collapsing or expanding, until the width has arrived: meanwhile the
    // aside clips and its rows keep to one line (COMPACT).
    let prevCollapsed: boolean | undefined;
    let cancelMove: (() => void) | undefined;
    effect(() => {
      const collapsed = this.ctx.collapsed();
      untracked(() => {
        if (prevCollapsed === undefined || prevCollapsed === collapsed) {
          prevCollapsed = collapsed;
          return;
        }
        prevCollapsed = collapsed;
        cancelMove?.();
        if (this.overlayMode()) {
          this.transitioning.set(false);
          return;
        }
        this.transitioning.set(true);
        cancelMove = afterWidthTransition(this.el, () => this.transitioning.set(false));
      });
    });
    inject(DestroyRef).onDestroy(() => cancelMove?.());

    // The overlay's slide is switched on only after it has been painted
    // closed, or the panel visibly slides shut on page load. Two frames.
    effect((onCleanup) => {
      if (!this.overlayMode()) {
        this.slide.set(false);
        return;
      }
      let id = requestAnimationFrame(() => {
        id = requestAnimationFrame(() => this.slide.set(true));
      });
      onCleanup(() => cancelAnimationFrame(id));
    });
  }

  protected readonly classes = computed(() => {
    const overlay = this.overlayMode();
    const collapsed = this.ctx.collapsed();
    const hidden = this.hidden();
    const slide = this.slide();
    return cn(
      "zen-flex zen-h-full zen-flex-col zen-border-r zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-transition-[width]",
      MOTION,
      !overlay && (collapsed || this.transitioning()) && "zen-overflow-hidden",
      overlay
        ? // A full-width panel whose negative end margin cancels its own width,
          // so it takes no room in the row and the content starts underneath.
          cn(
            "zen-relative zen-z-30 zen-w-64 zen-shrink-0 -zen-me-64 zen-shadow-lg",
            hidden && "zen-invisible -zen-translate-x-full rtl:zen-translate-x-full",
            slide ? (hidden ? "zen-transition-[transform,visibility]" : "zen-transition-transform") : "zen-transition-none",
          )
        : hidden
          ? "zen-w-0 zen-border-r-0"
          : collapsed
            ? "zen-w-16"
            : "zen-w-64",
      this.userClass(),
    );
  });
}

@Component({
  selector: "zen-sidebar-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SidebarHeader {
  readonly userClass = input<string>("", { alias: "class" });
  private readonly ctx = useSidebar();
  protected readonly classes = computed(() =>
    cn(
      // Stays a row on the rail: its inline padding grows just enough to
      // centre the 36px toggle, and its text fades and is clipped.
      "zen-flex zen-items-center zen-gap-2 zen-py-3 zen-transition-[padding]",
      "[&>span]:zen-transition-opacity [&>strong]:zen-transition-opacity",
      MOTION,
      "[&>span]:zen-duration-[var(--zen-sidebar-duration)] [&>strong]:zen-duration-[var(--zen-sidebar-duration)]",
      COMPACT,
      this.ctx.rail() ? "zen-px-3.5 [&>span]:zen-opacity-0 [&>strong]:zen-opacity-0" : "zen-px-3",
      this.userClass(),
    ),
  );
}

/** The app or workspace name in the header: `<span zenSidebarHeaderLabel>`. On the rail it is read, not shown. */
@Directive({ selector: "span[zenSidebarHeaderLabel]", host: { "[class]": "classes()" } })
export class SidebarHeaderLabel {
  readonly userClass = input<string>("", { alias: "class" });
  private readonly ctx = useSidebar();
  protected readonly classes = computed(() =>
    cn(
      "zen-min-w-0 zen-truncate zen-font-semibold zen-transition-opacity",
      MOTION,
      this.ctx.rail() && "zen-opacity-0",
      this.userClass(),
    ),
  );
}

/** A count beside a menu row's label, at the row's end: `<span zenSidebarMenuBadge>29</span>`. */
@Directive({
  selector: "span[zenSidebarMenuBadge]",
  host: { "data-sidebar-badge": "", "[class]": "classes()" },
})
export class SidebarMenuBadge {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-ml-auto zen-min-w-5 zen-rounded-zen-sm zen-bg-zen-muted zen-px-1.5 zen-text-center zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-muted-fg",
      this.userClass(),
    ),
  );
}

@Component({
  selector: "zen-sidebar-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SidebarContent {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-min-h-0 zen-flex-1 zen-flex-col zen-gap-1 zen-overflow-y-auto zen-p-2", this.userClass()),
  );
}

@Component({
  selector: "zen-sidebar-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SidebarFooter {
  readonly userClass = input<string>("", { alias: "class" });
  private readonly ctx = useSidebar();
  protected readonly classes = computed(() =>
    cn(
      "zen-mt-auto zen-flex zen-items-center zen-gap-2 zen-border-t zen-border-zen-border zen-py-3 zen-transition-[padding]",
      MOTION,
      COMPACT,
      // On the rail its inset matches the content's, which centres a row's icon.
      this.ctx.rail() ? "zen-px-2" : "zen-px-3",
      this.userClass(),
    ),
  );
}

@Component({
  selector: "zen-sidebar-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SidebarGroup {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-1 zen-py-2", this.userClass()));
}

@Component({
  selector: "zen-sidebar-group-label",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SidebarGroupLabel {
  readonly userClass = input<string>("", { alias: "class" });
  private readonly ctx = useSidebar();
  protected readonly classes = computed(() =>
    cn(
      // zen-block: a custom element is inline; React's <div> is a block.
      "zen-block zen-px-3 zen-py-1 zen-text-xs zen-font-medium zen-uppercase zen-tracking-wide zen-text-zen-muted-fg zen-transition-[margin,opacity]",
      MOTION,
      COMPACT,
      // On the rail it folds away (a negative top margin of its own height plus
      // the group's gap, eased) and fades — still read, so the group is named.
      this.ctx.rail() && "-zen-mt-[calc(var(--zen-line-height-xs)+var(--zen-space-2)+var(--zen-space-1))] zen-opacity-0",
      this.userClass(),
    ),
  );
}

/** `<ul zenSidebarMenu>` — with its own list reset (zen-ui ships no element reset). */
@Directive({ selector: "ul[zenSidebarMenu]", host: { "[class]": "classes()" } })
export class SidebarMenu {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-m-0 zen-flex zen-w-full zen-list-none zen-flex-col zen-gap-0.5 zen-p-0", this.userClass()),
  );
}

@Directive({ selector: "li[zenSidebarMenuItem]", host: { "[class]": "classes()" } })
export class SidebarMenuItem {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-w-full", this.userClass()));
}

/** The rail tip's bubble: the same look as TooltipContent's. Internal. */
@Component({
  selector: "zen-sidebar-rail-tip",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "tooltip", "[attr.id]": "id()", "[class]": "classes" },
  template: `{{ text() }}`,
})
class SidebarRailTip {
  readonly id = signal("");
  readonly text = signal("");
  protected readonly classes = cn(
    "zen-block zen-relative zen-z-[var(--zen-z-overlay,50)] zen-max-w-xs zen-px-2.5 zen-py-1.5",
    "zen-rounded-zen-md zen-bg-zen-neutral zen-text-xs zen-text-zen-neutral-fg zen-shadow-md zen-pointer-events-none",
  );
}

/** Hover delay before a rail row names itself. Focus is instant. */
const RAIL_TIP_DELAY = 300;

/**
 * A menu row: `<button zenSidebarMenuButton>` or, for a link (React's
 * `asChild`), `<a zenSidebarMenuButton routerLink="…">`.
 */
@Directive({
  selector: "button[zenSidebarMenuButton], a[zenSidebarMenuButton]",
  host: {
    "[attr.data-active]": "active() ? 'true' : null",
    "[class]": "classes()",
    "[attr.aria-describedby]": "tipShown() ? tipId : null",
    "(pointerenter)": "tipEnter()",
    "(pointerleave)": "tipHide()",
    "(focus)": "tipShow()",
    "(blur)": "tipHide()",
    "(click)": "tipHide()",
    "(keydown.escape)": "tipHide()",
  },
})
export class SidebarMenuButton {
  /** Render as the current / selected item. */
  readonly active = input(false, { transform: booleanAttribute });
  /**
   * The row's name, shown beside it on hover and focus while the sidebar is
   * an icon rail. On the rail the label is faded out, so without it a sighted
   * user has to guess what each icon is. Expanded, the label is visible and
   * the tip does not open. React's `tooltip` prop.
   */
  readonly tooltip = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  private readonly ctx = useSidebar();
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly overlay = inject(Overlay);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly injector = inject(Injector);
  /** @internal */
  readonly tipId = uniqueId("zen-sidebar-tip");
  /** @internal */
  readonly tipShown = signal(false);
  private tipRef: OverlayRef | null = null;
  private tipTimer: ReturnType<typeof setTimeout> | undefined;
  // The tip follows its row through a scroll (the rail's list scrolls on a
  // short screen), as vanilla's tooltip does: it never closes on the scroll
  // that focusing the row caused, because it does not close on scroll at all.
  private readonly onTipScroll = () => this.tipRef?.updatePosition();

  constructor() {
    // A rail change (expanding, collapsing) closes it.
    effect(() => {
      this.ctx.rail();
      untracked(() => this.tipHide());
    });
    inject(DestroyRef).onDestroy(() => this.tipHide());
  }

  /** @internal Pointer entered: open after the delay. */
  tipEnter(): void {
    clearTimeout(this.tipTimer);
    this.tipTimer = setTimeout(() => this.tipShow(), RAIL_TIP_DELAY);
  }

  /** @internal */
  tipShow(): void {
    clearTimeout(this.tipTimer);
    const text = this.tooltip();
    if (this.tipRef || text === undefined || !this.ctx.rail()) return;
    const rtl = this.dir?.value === "rtl";
    const ref = this.overlay.create({
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.host)
        .withPositions(positionsFor("right", "center", 6, 0, rtl, true))
        .withFlexibleDimensions(false)
        .withPush(true)
        .withViewportMargin(8),
      scrollStrategy: this.overlay.scrollStrategies.noop(),
      direction: rtl ? "rtl" : "ltr",
    });
    const tip = ref.attach(new ComponentPortal(SidebarRailTip, null, this.injector)).instance;
    tip.id.set(this.tipId);
    tip.text.set(text);
    this.tipRef = ref;
    this.tipShown.set(true);
    window.addEventListener("scroll", this.onTipScroll, true);
  }

  /** @internal */
  tipHide(): void {
    clearTimeout(this.tipTimer);
    if (!this.tipRef) return;
    window.removeEventListener("scroll", this.onTipScroll, true);
    this.tipRef.dispose();
    this.tipRef = null;
    this.tipShown.set(false);
  }
  protected readonly classes = computed(() =>
    cn(
      "zen-relative zen-flex zen-w-full zen-items-center zen-gap-2 zen-rounded-zen-md zen-py-2 zen-text-sm zen-font-medium zen-no-underline zen-transition-[color,background-color,padding]",
      MOTION,
      COMPACT,
      "hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "[&>svg]:zen-size-4 [&>svg]:zen-shrink-0",
      "[&>span]:zen-min-w-0 [[data-collapsed]_&>span]:zen-truncate [[data-transitioning]_&>span]:zen-truncate",
      "[&>span]:zen-transition-opacity [&>span]:zen-duration-[var(--zen-sidebar-duration)] [&>span]:zen-ease-[var(--zen-sidebar-ease)]",
      this.active() ? "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg" : "zen-text-zen-foreground",
      // On the rail the icon is centred by padding that eases over, and the
      // label stays in the row, faded and clipped — it keeps the accessible name.
      this.ctx.rail() ? "zen-px-4 [&>span]:zen-opacity-0" : "zen-px-3",
      this.userClass(),
    ),
  );
}

const SUB_LIST_CLASS =
  // Every side is set explicitly: zen-m-0/zen-p-0 plus a directional zen-ml-4
  // are the same specificity, so which one won would be UnoCSS's emit order.
  "zen-mb-0 zen-ml-4 zen-mr-0 zen-mt-0.5 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-pb-0 zen-pl-3 zen-pr-0 zen-pt-0";
// The inline list's guide line, from tokens.
const SUB_LIST_GUIDE_CLASS =
  "zen-border-solid zen-border-y-0 zen-border-r-0 zen-border-l-[length:var(--zen-sidebar-guide-width)] zen-border-l-[color:var(--zen-sidebar-guide)]";
// The flyout has no guide, so it has no mark either, whatever the app set.
const SUB_LIST_FLYOUT_CLASS = "zen-ml-0 zen-border-0 zen-pl-0 [--zen-sidebar-guide-current:transparent]";

/**
 * The list a SidebarMenuSub's children live in: the inline `<ul>`, or the
 * flyout's. Internal, not exported.
 *
 * The children are projected ONCE, into a template that is instantiated once,
 * and its nodes are MOVED between the two lists. Rendering the template into
 * whichever list was showing (an outlet in each) lost them: opening the flyout
 * while the inline list was still easing shut created the flyout's copy first,
 * and destroying the inline outlet a moment later took the projected nodes
 * with it (measured: 0 links in the flyout). Moving also keeps the rows' own
 * state (a routerLinkActive, a focus) across a collapse.
 */
@Directive({ selector: "ul[zenSidebarSubList]" })
class SubListHost implements OnInit, OnDestroy {
  /** `"flyout"` on the rail's list, which wins while it is open. */
  readonly kind = input<string>("", { alias: "zenSidebarSubList" });
  private readonly sub = inject(SidebarMenuSub);
  private readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

  ngOnInit(): void {
    this.sub.attachList(this.el, this.kind() === "flyout");
  }

  ngOnDestroy(): void {
    this.sub.detachList(this.el);
  }
}

/**
 * A nav row that owns a nested list. On an icon rail there is nowhere to put
 * children, so when the sidebar is collapsed the SAME children re-host into a
 * flyout Popover anchored to the row.
 *
 *   <li zenSidebarMenuItem>
 *     <zen-sidebar-menu-sub label="Reports" [badge]="3">
 *       <svg icon>…</svg>
 *       <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#sales" active>Sales</a></li>
 *     </zen-sidebar-menu-sub>
 *   </li>
 *
 * `label` and `badge` are values, not projected content: both are drawn twice
 * (the row, and the flyout's heading), and projected content can be placed
 * once. The children are projected once into a template that the inline list
 * or the flyout renders — never both at the same time, as in React.
 */
@Component({
  selector: "zen-sidebar-menu-sub",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SubListHost, Popover, PopoverAnchor, PopoverContent, SidebarMenuButton, SidebarMenuBadge],
  // `class` goes to the row, where React's className lands.
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <ng-template #items><ng-content /></ng-template>
    <ng-container #park />
    <zen-popover [open]="rail() && flyout()" (openChange)="onFlyoutOpenChange($event)">
      <button
        #row
        zenSidebarMenuButton
        zenPopoverAnchor
        [active]="active()"
        [tooltip]="tooltip()"
        [class]="userClass()"
        [attr.aria-expanded]="rail() ? flyout() : isOpen()"
        [attr.aria-haspopup]="rail() ? 'dialog' : null"
        (pointerdown)="onPointerDown()"
        (click)="onRowClick()"
      >
        <ng-content select="[icon]" />
        <span>{{ label() }}</span>
        @if (hasBadge()) {
          <span zenSidebarMenuBadge>{{ badge() }}</span>
        }
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          [attr.class]="chevronClass()"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
      @if (listMounted()) {
        <div #disclosure [attr.inert]="listOpen() ? null : ''" [class]="disclosureClass()">
          <!-- The clip for the height animation sits here, not on the list:
               the guide is the list's border, and a clip there would cut the mark. -->
          <div class="zen-min-h-0 zen-overflow-hidden">
            <ul data-sidebar="menu-sub" zenSidebarSubList [class]="inlineListClass"></ul>
          </div>
        </div>
      }
      <ng-template
        zenPopoverContent
        side="right"
        align="start"
        panelClass="zen-w-56 zen-p-2"
        (closeAutoFocus)="onFlyoutCloseAutoFocus($event)"
      >
        <div [class]="headingClass()">
          {{ label() }}
          @if (hasBadge()) {
            <span zenSidebarMenuBadge>{{ badge() }}</span>
          }
        </div>
        <ul zenSidebarSubList="flyout" [class]="flyoutListClass"></ul>
      </ng-template>
    </zen-popover>
  `,
})
export class SidebarMenuSub {
  /** The parent row's label. Doubles as the flyout heading when collapsed. */
  readonly label = input.required<string>();
  /** Uncontrolled initial expanded state. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** Two-way: `[(open)]` — the INLINE expansion. React's `open` + `onOpenChange`. */
  readonly open = model<boolean | undefined>(undefined);
  /** Mark the parent row as holding the current item. */
  readonly active = input(false, { transform: booleanAttribute });
  /** A count or status at the row's end ("29"), before the chevron. */
  readonly badge = input<string | number | undefined>(undefined);
  /** The row's name on the icon rail, as on SidebarMenuButton. */
  readonly tooltip = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly ctx = useSidebar();
  protected readonly rail = this.ctx.rail;
  protected readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  protected readonly hasBadge = computed(() => this.badge() !== undefined);
  /**
   * The rail's flyout is this row's own state, apart from `open` (which the
   * owner may control): collapsing or expanding closes only the flyout, and
   * never reports a close the user did not make through (openChange).
   */
  protected readonly flyout = linkedSignal({ source: this.rail, computation: () => false });

  private readonly row = viewChild.required<ElementRef<HTMLButtonElement>>("row");
  private readonly itemsTpl = viewChild.required<TemplateRef<unknown>>("items");
  private readonly park = viewChild.required("park", { read: ViewContainerRef });
  private readonly injector = inject(Injector);
  private itemsView: EmbeddedViewRef<unknown> | null = null;
  private readonly lists: { el: HTMLElement; flyout: boolean }[] = [];
  private readonly disclosure = viewChild<ElementRef<HTMLDivElement>>("disclosure");

  private readonly inline = computed(() => this.isOpen() && !this.rail());
  protected readonly listMounted = signal(false);
  protected readonly listOpen = signal(false);

  protected readonly inlineListClass = cn(SUB_LIST_CLASS, SUB_LIST_GUIDE_CLASS, "zen-mt-0");
  protected readonly flyoutListClass = cn(SUB_LIST_CLASS, SUB_LIST_FLYOUT_CLASS);

  // A pointerdown outside an open flyout closes it, and this row is outside it,
  // so the click that follows would reopen it. Read the state at the
  // pointerdown, and note a close made during that press.
  private openAtPointerDown: boolean | null = null;
  private closedThisPress = false;

  constructor() {
    // The inline list is mounted only while it is open or closing: it mounts
    // at 0fr and eases to 1fr a frame later, and eases back before unmounting.
    let first = true;
    effect((onCleanup) => {
      const show = this.inline();
      untracked(() => {
        if (first) {
          first = false;
          this.listMounted.set(show);
          this.listOpen.set(show);
          return;
        }
        if (show) {
          this.listMounted.set(true);
          const frame = requestAnimationFrame(() => {
            void this.disclosure()?.nativeElement.offsetHeight;
            this.listOpen.set(true);
          });
          onCleanup(() => cancelAnimationFrame(frame));
          return;
        }
        this.listOpen.set(false);
        const el = this.disclosure()?.nativeElement;
        if (!el) {
          this.listMounted.set(false);
          return;
        }
        onCleanup(afterTransition(el, "grid-template-rows", () => this.listMounted.set(false)));
      });
    });
  }

  protected readonly chevronClass = computed(() =>
    cn(
      this.hasBadge() ? "zen-ml-1" : "zen-ml-auto",
      "zen-transition-[transform,opacity]",
      MOTION,
      this.isOpen() && !this.rail() && "zen-rotate-90",
      // On the rail it would read as a second icon.
      this.rail() && "zen-opacity-0",
    ),
  );

  protected readonly disclosureClass = computed(() =>
    cn(
      "zen-grid zen-transition-[grid-template-rows,margin]",
      MOTION,
      // The list's own top margin moves out here, or a closed track would hold it open by 2px.
      this.listOpen() ? "zen-mt-0.5 zen-grid-rows-[1fr]" : "zen-mt-0 zen-grid-rows-[0fr]",
    ),
  );

  protected readonly headingClass = computed(() =>
    cn(
      "zen-px-2 zen-pb-1.5 zen-text-xs zen-font-semibold zen-text-zen-muted-fg",
      this.hasBadge() && "zen-flex zen-items-center zen-gap-2",
    ),
  );

  /** @internal A list to host the children (SubListHost). */
  attachList(el: HTMLElement, flyout: boolean): void {
    this.lists.push({ el, flyout });
    // After the render: the queries above are set by then.
    afterNextRender(() => this.placeItems(), { injector: this.injector });
  }

  /** @internal */
  detachList(el: HTMLElement): void {
    const i = this.lists.findIndex((l) => l.el === el);
    if (i >= 0) this.lists.splice(i, 1);
    this.placeItems();
  }

  private placeItems(): void {
    const target = this.lists.find((l) => l.flyout) ?? this.lists[0];
    if (!target) return;
    this.itemsView ??= this.park().createEmbeddedView(this.itemsTpl());
    for (const node of this.itemsView.rootNodes as Node[]) {
      if (node.parentNode !== target.el) target.el.appendChild(node);
    }
  }

  private setOpen(v: boolean): void {
    this.isOpen.set(v);
    this.open.set(v);
  }

  protected onFlyoutOpenChange(v: boolean | undefined): void {
    if (!v) {
      this.closedThisPress = true;
      setTimeout(() => (this.closedThisPress = false));
    }
    this.flyout.set(!!v);
  }

  protected onPointerDown(): void {
    this.openAtPointerDown = this.rail() ? this.flyout() || this.closedThisPress : this.isOpen();
  }

  protected onRowClick(): void {
    if (this.rail()) this.flyout.set(!(this.openAtPointerDown ?? this.flyout()));
    else this.setOpen(!(this.openAtPointerDown ?? this.isOpen()));
    this.openAtPointerDown = null;
  }

  protected onFlyoutCloseAutoFocus(e: Event): void {
    // With no Popover trigger there is nothing to return focus to; give it
    // back to the row unless it has moved elsewhere.
    e.preventDefault();
    queueMicrotask(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        this.row().nativeElement.focus({ preventScroll: true });
      }
    });
  }
}

@Directive({ selector: "li[zenSidebarMenuSubItem]", host: { "[class]": "classes()" } })
export class SidebarMenuSubItem {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-w-full", this.userClass()));
}

/** A nested row: `<a zenSidebarMenuSubButton href="…">` or `<button zenSidebarMenuSubButton>`. */
@Directive({
  selector: "button[zenSidebarMenuSubButton], a[zenSidebarMenuSubButton]",
  host: { "[attr.data-active]": "active() ? 'true' : null", "[class]": "classes()" },
})
export class SidebarMenuSubButton {
  /** Render as the current / selected item. */
  readonly active = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-w-full zen-items-center zen-gap-2 zen-rounded-zen-md zen-px-3 zen-py-1.5 zen-text-sm zen-no-underline zen-transition-colors",
      COMPACT,
      "[[data-collapsed]_&>span]:zen-truncate [[data-transitioning]_&>span]:zen-truncate",
      "hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      "[&>svg]:zen-size-4 [&>svg]:zen-shrink-0",
      this.active() ? "zen-bg-zen-primary-soft zen-font-medium zen-text-zen-primary-soft-fg" : "zen-text-zen-foreground",
      // The current-row mark: a bar centred on the list's guide line, level
      // with this row. Invisible until --zen-sidebar-guide-current has a colour.
      this.active() &&
        "zen-relative before:zen-pointer-events-none before:zen-absolute before:zen-inset-y-1 before:-zen-left-3 before:zen-w-[var(--zen-sidebar-guide-current-width)] before:zen-translate-x-[calc(-50%-var(--zen-sidebar-guide-width)/2)] before:zen-rounded-full before:zen-bg-[var(--zen-sidebar-guide-current)] before:zen-content-empty",
      this.userClass(),
    ),
  );
}

/**
 * A heading inside a group's list: `<li zenSidebarMenuSubLabel>Transactions</li>`.
 * Not focusable, and `role="presentation"` keeps it out of the list's item count.
 */
@Directive({
  selector: "li[zenSidebarMenuSubLabel]",
  host: { role: "presentation", "data-sidebar": "menu-sub-label", "[class]": "classes()" },
})
export class SidebarMenuSubLabel {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-w-full zen-px-3 zen-pb-0.5 zen-pt-2 zen-text-xs zen-font-semibold zen-text-zen-muted-fg first:zen-pt-1",
      COMPACT,
      "[[data-collapsed]_&]:zen-truncate [[data-transitioning]_&]:zen-truncate",
      this.userClass(),
    ),
  );
}

/**
 * Toggles the sidebar: `<button zenSidebarTrigger></button>` draws the
 * hamburger; content you project replaces it. Named "Toggle sidebar"
 * (localised) unless you give it an `aria-label`.
 */
@Component({
  selector: "button[zenSidebarTrigger]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // An open overlay closes on a pointerdown outside it; the toggle is exempt,
    // so pressing it closes the overlay once rather than closing and reopening.
    "data-sidebar-trigger": "",
    "[attr.aria-label]": "label()",
    "[class]": "classes()",
    "(click)": "ctx.toggle()",
  },
  template: `<ng-content>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  </ng-content>`,
})
export class SidebarTrigger {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly ctx = useSidebar();
  private readonly locale = injectLocale();
  protected readonly label = computed(() => this.ariaLabel() ?? this.locale.t("sidebar.toggleSidebar"));
  protected readonly classes = computed(() =>
    cn(
      // Never squeezed by the header's clipped text on the rail.
      "zen-inline-flex zen-h-9 zen-w-9 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-md zen-text-zen-foreground zen-transition-colors hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      this.userClass(),
    ),
  );
}

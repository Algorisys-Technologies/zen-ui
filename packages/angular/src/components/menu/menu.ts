import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  Overlay,
  type FlexibleConnectedPositionStrategy,
  type FlexibleConnectedPositionStrategyOrigin,
  type OverlayRef,
} from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  SUBMENU_GRACE_MS,
  SUBMENU_OPEN_DELAY_MS,
  TYPEAHEAD_RESET_MS,
  graceArea,
  pointInPolygon,
  typeaheadIndex,
  type Point,
} from "@algorisys/zen-ui-core/menu-nav";
import { hideOthers } from "../../lib/hide-others";
import { uniqueId } from "../../lib/id";
import { type Align, type Side, positionsFor, sideOf } from "../../lib/placement";

/**
 * The menu machinery DropdownMenu and ContextMenu share — the Angular stand-in
 * for @radix-ui/react-menu, which both React menus sit on. Not exported from
 * the package: the public parts live in dropdown-menu.ts (and context-menu.ts),
 * and are thin subclasses of the bases here, so the two menus cannot drift
 * apart in look or behaviour (React keeps them together the same way, through
 * `menu-parts.tsx`).
 *
 * A menu is a stack of LAYERS: the root panel, and one more per open submenu.
 * Each layer is its own CDK overlay, positioned against its anchor (the
 * trigger, the pointer for a context menu, or a sub-trigger). Keyboard
 * navigation runs over the layer's items in DOM order, as Radix's collection
 * does; the pure rules (typeahead, the submenu grace area) are core's
 * `menu-nav`.
 */

/** What every layer needs from the menu as a whole. */
export interface MenuRootApi {
  /** Close the whole menu (an item was chosen, or Escape). */
  closeAll(): void;
  readonly rtl: () => boolean;
  /** Radix's isUsingKeyboard: the last input was a key, not a pointer. */
  usingKeyboard: boolean;
}

/** The content directive a layer renders. */
export interface MenuContentSpec {
  readonly template: TemplateRef<unknown>;
  /** Read when the layer opens (a submenu's side depends on the direction then). */
  readonly side: () => Side;
  readonly align: () => Align;
  readonly sideOffset: () => number;
  readonly alignOffset: () => number;
  readonly avoidCollisions: () => boolean;
  readonly loop: () => boolean;
  readonly classes: () => string;
}

/** Provided by a menu root and by each Sub, so parts find the layer they render in. */
export interface MenuLayerHost {
  readonly layer: MenuLayer;
}
export const MENU_LAYER_HOST = new InjectionToken<MenuLayerHost>("MenuLayerHost");

const ITEM_SELECTOR = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';

export interface MenuLayerOptions {
  overlay: Overlay;
  injector: Injector;
  vcr: ViewContainerRef;
  root: () => MenuRootApi;
  parent: MenuLayer | null;
  /** Where the panel is anchored. */
  origin: () => FlexibleConnectedPositionStrategyOrigin | null;
  /** The element that labels the panel (aria-labelledby). */
  labelledBy: () => string | null;
  /** Called when a layer asks to close itself (focus left a submenu, ArrowLeft). */
  requestClose: () => void;
  /** Modal root: a transparent backdrop takes outside clicks, page scroll is blocked. */
  modal?: () => boolean;
  /**
   * An outside click on a root layer: a click or right-click on the modal
   * backdrop (`viaBackdrop`), or a click outside a non-modal one.
   */
  onOutside?: (event: MouseEvent, viaBackdrop: boolean) => void;
  /** The element(s) whose clicks are not "outside" (the trigger toggles itself). */
  insideElements?: () => (HTMLElement | null)[];
  /** The content registered: show now if the menu is already meant to be open. */
  requestOpenIfPending?: () => void;
  /** The panel's role — "listbox" for Select, which runs on this same engine. */
  panelRole?: "menu" | "listbox";
  /** What counts as an item for keys and typeahead. Default: the three menuitem roles. */
  itemSelector?: string;
  /** Focused on open instead of the default (Select: the chosen option). */
  initialFocus?: () => HTMLElement | null;
}

export class MenuLayer {
  content: MenuContentSpec | null = null;
  readonly contentId = uniqueId("zen-menu-content");
  /** The side the panel actually took, after collision handling. */
  readonly placedSide = signal<Side>("bottom");
  readonly shown = signal(false);
  panel: HTMLElement | null = null;
  child: MenuLayer | null = null;

  private ref: OverlayRef | null = null;
  private strategy: FlexibleConnectedPositionStrategy | null = null;
  private search = "";
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private lastPointerX = 0;
  private pointerDir: "left" | "right" = "right";
  private grace: { area: Point[]; side: "left" | "right" } | null = null;
  private graceTimer: ReturnType<typeof setTimeout> | undefined;
  private removeFocusIn: (() => void) | null = null;
  private unhide: (() => void) | null = null;

  constructor(readonly opts: MenuLayerOptions) {}

  get root(): MenuRootApi {
    return this.opts.root();
  }
  get parent(): MenuLayer | null {
    return this.opts.parent;
  }
  labelledBy(): string | null {
    return this.opts.labelledBy();
  }

  show(): void {
    const content = this.content;
    const origin = this.opts.origin();
    if (this.ref || !content || !origin) return;
    const rtl = this.root.rtl();
    const side = content.side();
    const strategy = this.opts.overlay
      .position()
      .flexibleConnectedTo(origin)
      .withPositions(positionsFor(side, content.align(), content.sideOffset(), content.alignOffset(), rtl, content.avoidCollisions()))
      .withFlexibleDimensions(false)
      .withPush(content.avoidCollisions())
      .withViewportMargin(8);
    const modal = !this.parent && (this.opts.modal?.() ?? false);
    const ref = this.opts.overlay.create({
      positionStrategy: strategy,
      scrollStrategy: modal ? this.opts.overlay.scrollStrategies.block() : this.opts.overlay.scrollStrategies.reposition(),
      hasBackdrop: modal,
      backdropClass: "cdk-overlay-transparent-backdrop",
      direction: rtl ? "rtl" : "ltr",
    });
    this.ref = ref;
    this.placedSide.set(side);
    // One submenu open per layer: opening a sibling closes the last one.
    if (this.parent?.child && this.parent.child !== this) this.parent.child.opts.requestClose();
    strategy.positionChanges.subscribe((c) => this.placedSide.set(sideOf(c.connectionPair, rtl)));
    if (this.parent) this.parent.child = this;

    this.strategy = strategy;
    // A modal root's backdrop takes every outside click — and CDK reports
    // that click as an outside pointer event TOO, so only one may listen.
    // Radix closes on a right-click outside as well; CDK's backdropClick is
    // the primary button only.
    if (!this.parent && modal) ref.backdropClick().subscribe((e) => this.opts.onOutside?.(e, true));
    if (!this.parent && !modal) {
      ref.outsidePointerEvents().subscribe((e) => {
        const target = e.target as Node;
        if (this.opts.insideElements?.().some((el) => el?.contains(target))) return;
        this.opts.onOutside?.(e, false);
      });
    }

    const panel = ref.attach(
      new ComponentPortal(
        MenuPanel,
        this.opts.vcr,
        Injector.create({ providers: [{ provide: MenuLayer, useValue: this }], parent: this.opts.injector }),
      ),
    );
    this.panel = panel.location.nativeElement as HTMLElement;
    this.shown.set(true);
    // The backdrop exists only once attached.
    if (!this.parent && modal) {
      ref.backdropElement?.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.opts.onOutside?.(e, true);
      });
    }
    // Radix's hideOthers: a modal menu is all a screen reader can reach. The
    // overlay container is kept, so submenus (siblings in it) stay reachable.
    if (modal && ref.hostElement.parentElement) this.unhide = hideOthers(ref.hostElement.parentElement);

    // Radix's onFocusOutside: focus landing anywhere that is not this layer,
    // a layer above it, or (for a submenu) its own trigger closes the layer.
    // A modal root never sees it — Tab is held and clicks hit the backdrop.
    if (this.parent || !modal) {
      const onFocusIn = (e: FocusEvent) => {
        const t = e.target as Node | null;
        if (!t || this.containsFocusTarget(t)) return;
        this.opts.requestClose();
      };
      document.addEventListener("focusin", onFocusIn);
      this.removeFocusIn = () => document.removeEventListener("focusin", onFocusIn);
    }

    const keyboard = this.root.usingKeyboard;
    afterNextRender(
      () => {
        if (!this.panel) return;
        const initial = this.opts.initialFocus?.();
        if (initial) {
          initial.focus({ preventScroll: true });
          initial.scrollIntoView?.({ block: "nearest" });
        } else if (keyboard) this.focusEdge("first");
        // A submenu opened by hover leaves focus on its trigger (Radix).
        else if (!this.parent) this.panel.focus({ preventScroll: true });
      },
      { injector: this.opts.injector },
    );
  }

  hide(): void {
    if (!this.ref) return;
    this.child?.opts.requestClose();
    this.removeFocusIn?.();
    this.removeFocusIn = null;
    this.unhide?.();
    this.unhide = null;
    clearTimeout(this.searchTimer);
    clearTimeout(this.graceTimer);
    this.search = "";
    this.grace = null;
    this.ref.dispose();
    this.ref = null;
    this.strategy = null;
    this.panel = null;
    this.shown.set(false);
    if (this.parent?.child === this) this.parent.child = null;
  }

  /** Re-read the origin (a context menu's pointer moved) and re-place the panel. */
  reposition(): void {
    const origin = this.opts.origin();
    if (!this.strategy || !origin) return;
    this.strategy.setOrigin(origin);
    this.ref?.updatePosition();
  }

  /** What is under a point, looking through the modal backdrop. */
  elementUnderBackdrop(x: number, y: number): Element | null {
    const bd = this.ref?.backdropElement;
    if (!bd) return document.elementFromPoint(x, y);
    const prev = bd.style.pointerEvents;
    bd.style.pointerEvents = "none";
    const el = document.elementFromPoint(x, y);
    bd.style.pointerEvents = prev;
    return el;
  }

  /** Inside this layer or any layer opened from it, or this submenu's own trigger. */
  containsFocusTarget(node: Node): boolean {
    if (this.panel?.contains(node)) return true;
    if (this.child?.containsFocusTarget(node)) return true;
    const origin = this.opts.origin();
    return origin instanceof HTMLElement && this.parent !== null && origin.contains(node);
  }

  get itemSelector(): string {
    return this.opts.itemSelector ?? ITEM_SELECTOR;
  }

  items(): HTMLElement[] {
    if (!this.panel) return [];
    return Array.from(this.panel.querySelectorAll<HTMLElement>(this.itemSelector)).filter((el) => !el.hasAttribute("data-disabled"));
  }

  focusEdge(edge: "first" | "last"): void {
    const items = this.items();
    const el = edge === "first" ? items[0] : items[items.length - 1];
    if (el) el.focus();
    else this.panel?.focus({ preventScroll: true });
  }

  /** Radix's onItemLeave: the panel takes focus, so nothing is highlighted. */
  focusPanel(): void {
    if (this.panel && document.activeElement !== this.panel) this.panel.focus({ preventScroll: true });
  }

  // ---- pointer intent (the grace area) -------------------------------------

  trackPointer(e: PointerEvent): void {
    if (e.pointerType !== "mouse") return;
    if (e.clientX !== this.lastPointerX) {
      this.pointerDir = e.clientX > this.lastPointerX ? "right" : "left";
      this.lastPointerX = e.clientX;
    }
  }

  isPointerMovingToSubmenu(e: PointerEvent): boolean {
    const g = this.grace;
    return !!g && this.pointerDir === g.side && pointInPolygon({ x: e.clientX, y: e.clientY }, g.area);
  }

  setGrace(e: PointerEvent, submenu: HTMLElement, side: Side): void {
    clearTimeout(this.graceTimer);
    const s = side === "left" ? "left" : "right";
    this.grace = { area: graceArea({ x: e.clientX, y: e.clientY }, submenu.getBoundingClientRect(), s), side: s };
    this.graceTimer = setTimeout(() => (this.grace = null), SUBMENU_GRACE_MS);
  }

  clearGrace(): void {
    clearTimeout(this.graceTimer);
    this.grace = null;
  }

  // ---- keyboard --------------------------------------------------------------

  get typingAhead(): boolean {
    return this.search !== "";
  }

  onKeydown(e: KeyboardEvent): void {
    this.root.usingKeyboard = true;
    if (e.defaultPrevented) return;
    const target = e.target as HTMLElement;
    if (e.key === "Tab") {
      e.preventDefault();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      this.root.closeAll();
      return;
    }
    const modifier = e.ctrlKey || e.altKey || e.metaKey;
    if (e.key.length === 1 && !modifier && !(e.key === " " && !this.typingAhead)) {
      if (e.key === " ") e.preventDefault();
      this.typeahead(e.key);
      return;
    }
    const closeKey = this.root.rtl() ? "ArrowRight" : "ArrowLeft";
    if (this.parent && e.key === closeKey) {
      e.preventDefault();
      this.opts.requestClose();
      const origin = this.opts.origin();
      if (origin instanceof HTMLElement) origin.focus();
      return;
    }
    const item = target.closest<HTMLElement>(this.itemSelector);
    const onItem = !!item && item !== this.panel && !!this.panel?.contains(item);
    if (onItem && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      item.click();
      return;
    }
    const items = this.items();
    if (items.length === 0) return;
    let next: HTMLElement | undefined;
    const first = ["Home", "PageUp"];
    const last = ["End", "PageDown"];
    if (!onItem) {
      if (["ArrowDown", ...first].includes(e.key)) next = items[0];
      else if (["ArrowUp", ...last].includes(e.key)) next = items[items.length - 1];
    } else {
      const i = items.indexOf(item);
      const loop = this.content?.loop() ?? false;
      if (e.key === "ArrowDown") next = items[i + 1] ?? (loop ? items[0] : undefined);
      else if (e.key === "ArrowUp") next = (i > 0 ? items[i - 1] : undefined) ?? (loop ? items[items.length - 1] : undefined);
      else if (first.includes(e.key)) next = items[0];
      else if (last.includes(e.key)) next = items[items.length - 1];
    }
    if (["ArrowDown", "ArrowUp", ...first, ...last].includes(e.key)) e.preventDefault();
    next?.focus();
  }

  private typeahead(char: string): void {
    this.search += char;
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => (this.search = ""), TYPEAHEAD_RESET_MS);
    const items = this.items();
    const labels = items.map((el) => el.dataset["textValue"] ?? el.textContent ?? "");
    const current = items.indexOf(document.activeElement as HTMLElement);
    const i = typeaheadIndex(labels, this.search, current);
    if (i >= 0) items[i].focus();
  }
}

/** The role="menu" element in the overlay; renders its layer's content template. */
@Component({
  selector: "zen-menu-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    tabindex: "-1",
    "[attr.role]": "layer.opts.panelRole ?? 'menu'",
    "[attr.aria-orientation]": "(layer.opts.panelRole ?? 'menu') === 'menu' ? 'vertical' : null",
    "[attr.id]": "layer.contentId",
    "[attr.aria-labelledby]": "layer.labelledBy()",
    "[attr.data-state]": "'open'",
    "[attr.data-side]": "layer.placedSide()",
    "[attr.data-align]": "layer.content?.align()",
    "[attr.dir]": "layer.root.rtl() ? 'rtl' : 'ltr'",
    "[class]": "layer.content?.classes()",
    "(keydown)": "layer.onKeydown($event)",
    "(pointermove)": "layer.trackPointer($event)",
    "(pointerdown)": "layer.root.usingKeyboard = false",
  },
  template: `<ng-container [ngTemplateOutlet]="layer.content?.template ?? null" />`,
})
export class MenuPanel {
  protected readonly layer = inject(MenuLayer);
}

/* ------------------------------------------------------------------------ */
/* Content directives                                                        */
/* ------------------------------------------------------------------------ */

const MENU_CONTENT = [
  "zen-block zen-z-[var(--zen-z-overlay,50)] zen-min-w-32 zen-overflow-hidden zen-rounded-zen-md zen-border zen-bg-zen-background zen-p-1 zen-text-zen-foreground zen-shadow-md",
];

/** A menu's content template. Subclassed by DropdownMenuContent / SubContent. */
@Directive()
export abstract class MenuContentBase implements MenuContentSpec {
  abstract readonly side: () => Side;
  abstract readonly align: () => Align;
  abstract readonly sideOffset: () => number;
  readonly alignOffset = input(0, { transform: numberAttribute });
  /** Flip to the opposite side, and push inside the viewport, when there is no room. */
  readonly avoidCollisions = input(true, { transform: booleanAttribute });
  /** Arrow keys wrap from the last item to the first (Radix's `loop`). */
  readonly loop = input(false, { transform: booleanAttribute });
  /** Classes for the panel — React's `className` (Angular drops a static class on ng-template). */
  readonly panelClass = input<string>("");

  readonly template = inject(TemplateRef<unknown>);
  readonly classes = computed(() => cn(MENU_CONTENT, this.panelClass()));

  constructor() {
    const host = inject(MENU_LAYER_HOST);
    host.layer.content = this;
    // An initially-open menu was waiting for its content.
    queueMicrotask(() => host.layer.opts.requestOpenIfPending?.());
  }
}

/* ------------------------------------------------------------------------ */
/* Items                                                                     */
/* ------------------------------------------------------------------------ */

/** Base behaviour of every row that is a menu item (Radix MenuItemImpl). */
@Directive({
  host: {
    tabindex: "-1",
    "data-orientation": "vertical",
    "[attr.data-highlighted]": "highlighted() ? '' : null",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.data-text-value]": "textValue() || null",
    "(focus)": "highlighted.set(true)",
    "(blur)": "highlighted.set(false)",
    "(pointermove)": "onPointerMove($event)",
    "(pointerleave)": "onPointerLeave($event)",
  },
})
export abstract class MenuItemBase {
  readonly disabled = input(false, { transform: booleanAttribute });
  /** What typeahead matches, when the text content is not it (Radix `textValue`). */
  readonly textValue = input<string>("");

  protected readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  /** The layer this row renders in. */
  protected abstract get layer(): MenuLayer;
  protected readonly highlighted = signal(false);

  protected onPointerMove(e: PointerEvent): void {
    if (e.pointerType !== "mouse") return;
    this.layer.root.usingKeyboard = false;
    if (this.layer.isPointerMovingToSubmenu(e)) return;
    if (this.disabled()) this.layer.focusPanel();
    else if (document.activeElement !== this.el) this.el.focus({ preventScroll: true });
  }

  protected onPointerLeave(e: PointerEvent): void {
    if (e.pointerType !== "mouse") return;
    if (this.layer.isPointerMovingToSubmenu(e)) return;
    this.layer.focusPanel();
  }
}

/**
 * A row that is chosen: click, Enter or Space. Emits `select` with a
 * cancelable event first — `preventDefault()` keeps the menu open, as in
 * Radix — then closes the whole menu.
 */
@Directive({ host: { "(click)": "choose()" } })
export abstract class MenuSelectableBase extends MenuItemBase {
  protected abstract emitSelect(event: Event): void;
  /** Runs after the caller's select handler (checkbox toggle, radio pick). */
  protected afterSelect(_event: Event): void {}

  protected choose(): void {
    if (this.disabled()) return;
    const event = new CustomEvent("menu.itemSelect", { bubbles: true, cancelable: true });
    this.emitSelect(event);
    this.afterSelect(event);
    if (!event.defaultPrevented) this.layer.root.closeAll();
  }
}

/* ------------------------------------------------------------------------ */
/* Classes and icons (React's menu-parts.tsx)                                */
/* ------------------------------------------------------------------------ */

export const menuSubTriggerClass = (inset: boolean, className: string) =>
  cn(
    "zen-flex zen-cursor-default zen-items-center zen-gap-2 zen-select-none zen-rounded-zen-sm zen-px-2 zen-py-zen-menu-y zen-text-sm zen-outline-none",
    "data-[state=open]:zen-bg-zen-muted data-[highlighted]:zen-bg-zen-muted",
    inset && "zen-pl-8",
    className,
  );

export const menuItemClass = (variant: "default" | "destructive", inset: boolean, className: string) =>
  cn(
    "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-gap-2 zen-rounded-zen-sm zen-px-2 zen-py-zen-menu-y zen-text-sm zen-outline-none",
    "data-[highlighted]:zen-bg-zen-muted",
    "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
    variant === "destructive" &&
      "zen-text-zen-error data-[highlighted]:zen-bg-zen-error-soft data-[highlighted]:zen-text-zen-error-soft-fg",
    inset && "zen-pl-8",
    className,
  );

/** Checkbox and radio items: room on the start side for the indicator. */
export const menuIndicatorItemClass = (className: string) =>
  cn(
    "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-rounded-zen-sm zen-py-zen-menu-y zen-pl-8 zen-pr-2 zen-text-sm zen-outline-none",
    "data-[highlighted]:zen-bg-zen-muted",
    "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
    className,
  );

export const MENU_INDICATOR_SLOT = "zen-absolute zen-start-2 zen-flex zen-h-3.5 zen-w-3.5 zen-items-center zen-justify-center";

export const menuLabelClass = (inset: boolean, className: string) =>
  cn("zen-block zen-px-2 zen-py-1.5 zen-text-xs zen-font-semibold zen-text-zen-muted-fg", inset && "zen-pl-8", className);

export const menuSeparatorClass = (className: string) => cn("zen-block -zen-mx-1 zen-my-1 zen-h-px zen-bg-zen-border", className);

export const menuShortcutClass = (className: string) =>
  cn("zen-ml-auto zen-text-xs zen-tracking-widest zen-text-zen-muted-fg", className);

/* ------------------------------------------------------------------------ */
/* Part bases — the public parts subclass these and add only a selector     */
/* and a template, so DropdownMenu and ContextMenu share one implementation. */
/* ------------------------------------------------------------------------ */

/** A submenu: owns the layer its SubContent renders in. */
@Directive()
export abstract class MenuSubBase implements MenuLayerHost {
  /** Two-way: `[(open)]`. */
  readonly open = model<boolean | undefined>(undefined);
  readonly defaultOpen = input(false, { transform: booleanAttribute });

  readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  readonly triggerId = uniqueId("zen-menu-sub-trigger");
  trigger: HTMLElement | null = null;

  private readonly parentHost = inject(MENU_LAYER_HOST, { skipSelf: true });
  readonly layer: MenuLayer = new MenuLayer({
    overlay: inject(Overlay),
    injector: inject(Injector),
    vcr: inject(ViewContainerRef),
    root: () => this.parentHost.layer.root,
    parent: this.parentHost.layer,
    origin: () => this.trigger,
    labelledBy: () => this.triggerId,
    requestClose: () => this.setOpen(false),
    requestOpenIfPending: () => {
      if (this.isOpen()) this.layer.show();
    },
  });

  constructor() {
    effect(() => {
      const open = this.isOpen();
      untracked(() => (open ? this.layer.show() : this.layer.hide()));
    });
    inject(DestroyRef).onDestroy(() => this.layer.hide());
  }

  setOpen(open: boolean): void {
    if (this.isOpen() === open) return;
    this.isOpen.set(open);
    this.open.set(open);
  }
}

/** A sub's content: always beside its trigger, start-aligned (Radix). */
@Directive()
export abstract class MenuSubContentBase extends MenuContentBase {
  readonly sideOffset = input(0, { transform: numberAttribute });
  private readonly sub = inject(MENU_LAYER_HOST);
  readonly side = (): Side => (this.sub.layer.root.rtl() ? "left" : "right");
  readonly align = (): Align => "start";
}

/** The row that opens a submenu: hover (after 100 ms), click, Enter, Space, ArrowRight. */
@Directive({
  host: {
    role: "menuitem",
    "aria-haspopup": "menu",
    "[attr.id]": "sub.triggerId",
    "[attr.aria-expanded]": "sub.isOpen()",
    "[attr.aria-controls]": "sub.isOpen() ? sub.layer.contentId : null",
    "[attr.data-state]": "sub.isOpen() ? 'open' : 'closed'",
    "[class]": "classes()",
    "(click)": "onClick()",
    "(keydown)": "onKeydown($event)",
  },
})
export abstract class MenuSubTriggerBase extends MenuItemBase {
  /** Pad the start as if a leading icon were present. */
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });

  protected readonly sub = inject(MENU_LAYER_HOST) as MenuSubBase;
  protected get layer(): MenuLayer {
    return this.sub.layer.parent as MenuLayer;
  }
  protected readonly classes = computed(() => menuSubTriggerClass(this.inset(), this.userClass()));
  private openTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.sub.trigger = this.el;
    inject(DestroyRef).onDestroy(() => clearTimeout(this.openTimer));
  }

  protected override onPointerMove(e: PointerEvent): void {
    super.onPointerMove(e);
    if (e.pointerType !== "mouse" || this.disabled() || this.sub.isOpen() || this.openTimer !== undefined) return;
    if (this.layer.isPointerMovingToSubmenu(e)) return;
    this.layer.clearGrace();
    this.openTimer = setTimeout(() => {
      this.openTimer = undefined;
      this.sub.setOpen(true);
    }, SUBMENU_OPEN_DELAY_MS);
  }

  protected override onPointerLeave(e: PointerEvent): void {
    if (e.pointerType !== "mouse") return;
    clearTimeout(this.openTimer);
    this.openTimer = undefined;
    const panel = this.sub.layer.panel;
    if (panel) this.layer.setGrace(e, panel, this.sub.layer.placedSide());
    super.onPointerLeave(e);
  }

  protected onClick(): void {
    if (this.disabled()) return;
    this.el.focus();
    if (!this.sub.isOpen()) {
      this.layer.root.usingKeyboard = false;
      this.sub.setOpen(true);
    }
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.disabled()) return;
    if (this.layer.typingAhead && e.key === " ") return;
    const openKey = this.layer.root.rtl() ? "ArrowLeft" : "ArrowRight";
    if (e.key !== "Enter" && e.key !== " " && e.key !== openKey) return;
    e.preventDefault();
    this.layer.root.usingKeyboard = true;
    if (this.sub.isOpen()) this.sub.layer.focusEdge("first");
    else this.sub.setOpen(true);
  }
}

/** A plain action row. */
@Directive({ host: { role: "menuitem", "[class]": "classes()" } })
export abstract class MenuItemPartBase extends MenuSelectableBase {
  readonly variant = input<"default" | "destructive">("default");
  /** Pad the start as if a leading icon were present, to line up with checkbox/radio rows. */
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });
  /**
   * React's `onSelect`. The event is cancelable: `$event.preventDefault()`
   * keeps the menu open.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's (and Radix's) name for it is onSelect.
  readonly select = output<Event>();

  private readonly host = inject(MENU_LAYER_HOST);
  protected get layer(): MenuLayer {
    return this.host.layer;
  }
  protected readonly classes = computed(() => menuItemClass(this.variant(), this.inset(), this.userClass()));
  protected emitSelect(event: Event): void {
    this.select.emit(event);
  }
}

/** A boolean toggle row. */
@Directive({
  host: {
    role: "menuitemcheckbox",
    "[attr.aria-checked]": "checked() === 'indeterminate' ? 'mixed' : checked()",
    "[attr.data-state]": "checked() === 'indeterminate' ? 'indeterminate' : checked() ? 'checked' : 'unchecked'",
    "[class]": "classes()",
  },
})
export abstract class MenuCheckboxItemBase extends MenuSelectableBase {
  /** Two-way: `[(checked)]` — React's checked + onCheckedChange. */
  readonly checked = model<boolean | "indeterminate">(false);
  readonly userClass = input("", { alias: "class" });
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's (and Radix's) name for it is onSelect.
  readonly select = output<Event>();

  private readonly host = inject(MENU_LAYER_HOST);
  protected get layer(): MenuLayer {
    return this.host.layer;
  }
  protected readonly slotClass = MENU_INDICATOR_SLOT;
  protected readonly classes = computed(() => menuIndicatorItemClass(this.userClass()));
  protected emitSelect(event: Event): void {
    this.select.emit(event);
  }
  protected override afterSelect(): void {
    const c = this.checked();
    this.checked.set(c === "indeterminate" ? true : !c);
  }
}

/** Groups radio items; holds the chosen value. */
@Directive({ host: { role: "group", class: "zen-block" } })
export abstract class MenuRadioGroupBase {
  /** Two-way: `[(value)]` — React's value + onValueChange. */
  readonly value = model<string | undefined>(undefined);
}
export const MENU_RADIO_GROUP = new InjectionToken<MenuRadioGroupBase>("MenuRadioGroup");

/** One choice of a radio group. */
@Directive({
  host: {
    role: "menuitemradio",
    "[attr.aria-checked]": "isChecked()",
    "[attr.data-state]": "isChecked() ? 'checked' : 'unchecked'",
    "[class]": "classes()",
  },
})
export abstract class MenuRadioItemBase extends MenuSelectableBase {
  readonly value = input.required<string>();
  /**
   * Close the menu when chosen. Default true, as Radix (and React) do; Solid's
   * default is false. A picker that passes it explicitly behaves the same in
   * every binding.
   */
  readonly closeOnSelect = input(true, { transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's (and Radix's) name for it is onSelect.
  readonly select = output<Event>();

  private readonly host = inject(MENU_LAYER_HOST);
  private readonly group = inject(MENU_RADIO_GROUP);
  protected get layer(): MenuLayer {
    return this.host.layer;
  }
  protected readonly isChecked = computed(() => this.group.value() === this.value());
  protected readonly slotClass = MENU_INDICATOR_SLOT;
  protected readonly classes = computed(() => menuIndicatorItemClass(this.userClass()));
  protected emitSelect(event: Event): void {
    this.select.emit(event);
  }
  protected override afterSelect(event: Event): void {
    this.group.value.set(this.value());
    if (!this.closeOnSelect()) event.preventDefault();
  }
}

/** A non-interactive heading. */
@Directive({ host: { "[class]": "classes()" } })
export abstract class MenuLabelBase {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input("", { alias: "class" });
  protected readonly classes = computed(() => menuLabelClass(this.inset(), this.userClass()));
}

/** A divider. */
@Directive({ host: { role: "separator", "aria-orientation": "horizontal", "[class]": "classes()" } })
export abstract class MenuSeparatorBase {
  readonly userClass = input("", { alias: "class" });
  protected readonly classes = computed(() => menuSeparatorClass(this.userClass()));
}

/** End-aligned hint text, e.g. "⌘B". */
@Directive({ host: { "[class]": "classes()" } })
export abstract class MenuShortcutBase {
  readonly userClass = input("", { alias: "class" });
  protected readonly classes = computed(() => menuShortcutClass(this.userClass()));
}

/** Groups items (role="group"). */
@Directive({ host: { role: "group", class: "zen-block" } })
export abstract class MenuGroupBase {}

/* ------------------------------------------------------------------------ */
/* Row templates — one copy, used by DropdownMenu's and ContextMenu's parts  */
/* ------------------------------------------------------------------------ */

export const CHECKBOX_ITEM_TEMPLATE = `<span [class]="slotClass">
    @if (checked() !== false) {
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
    }
  </span>
  <ng-content />`;

export const RADIO_ITEM_TEMPLATE = `<span [class]="slotClass">
    @if (isChecked()) {
      <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6" /></svg>
    }
  </span>
  <ng-content />`;

export const SUB_TRIGGER_TEMPLATE = `<ng-content />
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-ml-auto" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>`;

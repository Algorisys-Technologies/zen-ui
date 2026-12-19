import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
  Injector,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Directionality } from "@angular/cdk/bidi";
import { hasModifierKey } from "@angular/cdk/keycodes";
import { Overlay, type OverlayRef } from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import { cn } from "@algorisys/zen-ui-core/cn";
import { type FocusScrollWatch, watchFocusScroll } from "@algorisys/zen-ui-core/scroll-mark";
import { uniqueId } from "../../lib/id";
import { type Align, type Side, positionsFor, sideOf } from "../../lib/placement";

/**
 * Tooltip — the Angular port of React's Radix-backed Tooltip, on the CDK overlay.
 *
 *   <zen-tooltip-provider [delayDuration]="150">   <!-- optional, app-wide -->
 *     <zen-tooltip>
 *       <button zenButton zenTooltipTrigger>Save</button>
 *       <ng-template zenTooltipContent arrow>Saves the draft</ng-template>
 *     </zen-tooltip>
 *   </zen-tooltip-provider>
 *
 * Radix's behaviour, reproduced: hover opens after `delayDuration` (700 ms by
 * default), keyboard focus opens at once, and a second tooltip opened within
 * `skipDelayDuration` (300 ms) of the last one closing opens instantly — the
 * trigger's `data-state` says which ("delayed-open" / "instant-open" /
 * "closed"), so styles can skip the fade for instant ones. Pointer-down on the
 * trigger, Escape, blur and scrolling close it (but not the scroll that
 * focusing the trigger caused). Moving the pointer from the
 * trigger onto the content keeps it open (`disableHoverableContent` turns that
 * off). While open, the trigger's `aria-describedby` names the content, which is
 * role="tooltip". Touch does not open a tooltip, as in Radix.
 *
 * The provider is optional here (Radix requires one): without it a tooltip uses
 * the defaults and shares one skip-delay window with every other unprovided one.
 * React's `TooltipPortal` has no Angular part — the content is always portalled.
 * React's `className` on TooltipContent is `panelClass` (an `<ng-template>`
 * cannot carry a class; see DialogContent).
 */

/** The settings a group of tooltips share, and the shared skip-delay clock. */
@Injectable({ providedIn: "root" })
export class TooltipGroup {
  delay(): number {
    return 700;
  }
  skipDelay(): number {
    return 300;
  }
  hoverableContent(): boolean {
    return true;
  }
  /** @internal When the last tooltip in this group closed (ms, performance.now). */
  lastClosedAt = -Infinity;
  /** @internal The one tooltip open in this group; opening another closes it (Radix's TOOLTIP_OPEN). */
  current: Tooltip | null = null;
}

@Component({
  selector: "zen-tooltip-provider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  providers: [{ provide: TooltipGroup, useExisting: forwardRef(() => TooltipProvider) }],
  template: `<ng-content />`,
})
export class TooltipProvider extends TooltipGroup {
  /** Hover time before a tooltip opens, in ms. */
  readonly delayDuration = input(700, { transform: numberAttribute });
  /** A tooltip opened within this long of the last one closing opens instantly. */
  readonly skipDelayDuration = input(300, { transform: numberAttribute });
  /** Close when the pointer leaves the trigger, even onto the content. */
  readonly disableHoverableContent = input(false, { transform: booleanAttribute });

  override delay(): number {
    return this.delayDuration();
  }
  override skipDelay(): number {
    return this.skipDelayDuration();
  }
  override hoverableContent(): boolean {
    return !this.disableHoverableContent();
  }
}

type OpenState = "delayed-open" | "instant-open";

/** How long the pointer may take to cross from the trigger onto the content. */
const HOVER_GRACE_MS = 100;

@Component({
  selector: "zen-tooltip",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class Tooltip {
  /** Two-way: `[(open)]`. */
  readonly open = model<boolean | undefined>(undefined);
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** Overrides the provider's delay for this tooltip. */
  readonly delayDuration = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null ? undefined : numberAttribute(v)),
  });
  /** Overrides the provider's setting for this tooltip. */
  readonly disableHoverableContent = input<boolean | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null ? undefined : booleanAttribute(v)),
  });

  /** @internal */
  readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  /** @internal */
  readonly openState = signal<OpenState>("instant-open");
  /** @internal */
  readonly dataState = computed(() => (this.isOpen() ? this.openState() : "closed"));
  /** @internal */
  readonly contentId = uniqueId("zen-tooltip-content");
  /** @internal */
  readonly placedSide = signal<Side>("top");
  /** @internal Arrow position along the panel edge, px from its start. */
  readonly arrowOffset = signal<number | null>(null);
  /** @internal */
  trigger: HTMLElement | null = null;
  /** @internal */
  content: TooltipContent | null = null;

  private readonly group = inject(TooltipGroup);
  private readonly overlay = inject(Overlay);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly injector = inject(Injector);
  private readonly vcr = inject(ViewContainerRef);
  private ref: OverlayRef | null = null;
  private openTimer: ReturnType<typeof setTimeout> | undefined;
  private closeTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly onDocKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && !hasModifierKey(e) && this.isOpen()) this.setOpen(false);
  };
  /** The scroll focusing this tip's trigger caused, while it is still running or reporting. */
  private watch: FocusScrollWatch | null = null;
  /**
   * Radix closes a tooltip when anything around its trigger scrolls: the page
   * or any container that holds it, not only the CDK-registered scrollables
   * the CDK's close strategy hears. Except for the scroll that focusing the
   * trigger caused: tabbing to a trigger out of view scrolls it into view, and
   * that scroll's events arrive after the tip opened (a frame later, or ~40 of
   * them for smooth scrolling), which closed the tip the keyboard had just
   * opened. core/scroll-mark tells that scroll from a real one.
   */
  private readonly onScroll = (e: Event) => {
    if (this.watch?.echo || !this.isOpen()) return;
    const target = e.target;
    if (this.trigger && target instanceof Node && target.contains(this.trigger)) this.setOpen(false);
  };

  constructor() {
    effect(() => {
      const open = this.isOpen();
      untracked(() => (open ? this.show() : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => {
      this.clearTimers();
      this.hide();
    });
  }

  /** @internal */
  setOpen(open: boolean, state: OpenState = "instant-open"): void {
    this.clearTimers();
    if (open) {
      this.openState.set(state);
      const previous = this.group.current;
      this.group.current = this;
      if (previous && previous !== this) previous.setOpen(false);
    } else if (this.isOpen()) {
      this.group.lastClosedAt = performance.now();
      if (this.group.current === this) this.group.current = null;
    }
    this.isOpen.set(open);
    this.open.set(open);
  }

  /** @internal Pointer entered the trigger: open after the delay (or at once, inside the skip window). */
  pointerEnter(): void {
    clearTimeout(this.closeTimer);
    if (this.isOpen()) return;
    // Radix skips the delay while another tooltip in the group is open, and for
    // skipDelayDuration after the last one closed.
    const skipping = this.group.current !== null || performance.now() - this.group.lastClosedAt < this.group.skipDelay();
    const delay = this.delayDuration() ?? this.group.delay();
    if (skipping || delay <= 0) {
      this.setOpen(true, "instant-open");
      return;
    }
    clearTimeout(this.openTimer);
    this.openTimer = setTimeout(() => this.setOpen(true, "delayed-open"), delay);
  }

  /** @internal Pointer left the trigger or the content. */
  pointerLeave(): void {
    clearTimeout(this.openTimer);
    if (!this.isOpen()) return;
    const hoverable = this.disableHoverableContent() === undefined ? this.group.hoverableContent() : !this.disableHoverableContent();
    if (!hoverable) {
      this.setOpen(false);
      return;
    }
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => this.setOpen(false), HOVER_GRACE_MS);
  }

  /** @internal Pointer reached the content: stay open. */
  contentEnter(): void {
    const hoverable = this.disableHoverableContent() === undefined ? this.group.hoverableContent() : !this.disableHoverableContent();
    if (hoverable) clearTimeout(this.closeTimer);
  }

  private clearTimers(): void {
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
  }

  private show(): void {
    const content = this.content;
    if (this.ref || !content || !this.trigger) return;
    const rtl = this.dir?.value === "rtl";
    const strategy = this.overlay
      .position()
      .flexibleConnectedTo(this.trigger)
      .withPositions(positionsFor(content.side(), content.align(), content.sideOffset(), content.alignOffset(), rtl, content.avoidCollisions()))
      .withFlexibleDimensions(false)
      .withPush(content.avoidCollisions())
      .withViewportMargin(8);
    const ref = this.overlay.create({
      positionStrategy: strategy,
      // Closing on scroll is this tooltip's own listener (onScroll), which
      // knows the scroll a focus open caused; the CDK's would not.
      scrollStrategy: this.overlay.scrollStrategies.noop(),
      // The direction positionsFor() swapped for, not CDK's root default (see Popover).
      direction: rtl ? "rtl" : "ltr",
    });
    this.ref = ref;
    this.placedSide.set(content.side());
    const panel = ref.attach(
      new ComponentPortal(TooltipPanel, this.vcr, Injector.create({ providers: [{ provide: Tooltip, useValue: this }], parent: this.injector })),
    );
    const el = panel.location.nativeElement as HTMLElement;
    strategy.positionChanges.subscribe((c) => {
      this.placedSide.set(sideOf(c.connectionPair, rtl));
      this.placeArrow(el);
    });
    ref.detachments().subscribe(() => {
      // Detached from outside this tooltip: reflect that in the state.
      if (this.ref === ref) {
        this.ref = null;
        ref.dispose();
        if (this.isOpen()) this.setOpen(false);
      }
    });
    document.addEventListener("keydown", this.onDocKeydown, true);
    // The watch first: listeners on one target and phase run in the order they
    // were added, so it has marked an event before onScroll reads it.
    const trigger = this.trigger;
    this.watch = trigger.contains(document.activeElement) ? watchFocusScroll(trigger) : null;
    window.addEventListener("scroll", this.onScroll, true);
    afterNextRender(() => this.placeArrow(el), { injector: this.injector });
  }

  /** Point the arrow at the trigger's centre, kept inside the panel's corners. */
  private placeArrow(panel: HTMLElement): void {
    if (!this.trigger || !this.content?.arrow()) return;
    const t = this.trigger.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const vertical = this.placedSide() === "top" || this.placedSide() === "bottom";
    const at = vertical ? t.left + t.width / 2 - p.left : t.top + t.height / 2 - p.top;
    const size = vertical ? p.width : p.height;
    this.arrowOffset.set(Math.max(10, Math.min(size - 10, at)));
  }

  private hide(): void {
    document.removeEventListener("keydown", this.onDocKeydown, true);
    window.removeEventListener("scroll", this.onScroll, true);
    this.watch?.stop();
    this.watch = null;
    const ref = this.ref;
    this.ref = null;
    ref?.dispose();
  }
}

/** The role="tooltip" element in the overlay. */
@Component({
  selector: "zen-tooltip-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    role: "tooltip",
    "[attr.id]": "tooltip.contentId",
    "[attr.data-state]": "tooltip.dataState()",
    "[attr.data-side]": "tooltip.placedSide()",
    "[attr.data-align]": "tooltip.content?.align()",
    "[class]": "tooltip.content?.classes()",
    "(pointerenter)": "tooltip.contentEnter()",
    "(pointerleave)": "tooltip.pointerLeave()",
  },
  template: `
    <ng-container [ngTemplateOutlet]="tooltip.content?.template ?? null" />
    @if (tooltip.content?.arrow()) {
      <svg
        class="zen-fill-zen-neutral zen-absolute zen-block"
        width="10"
        height="5"
        viewBox="0 0 30 10"
        preserveAspectRatio="none"
        aria-hidden="true"
        [style]="arrowStyle()"
      >
        <polygon points="0,0 30,0 15,10" />
      </svg>
    }
  `,
})
export class TooltipPanel {
  protected readonly tooltip = inject(Tooltip);
  /** Radix's Arrow: a 10×5 triangle on the edge facing the trigger. */
  protected readonly arrowStyle = computed(() => {
    const at = this.tooltip.arrowOffset();
    const along = at === null ? "50%" : `${at}px`;
    switch (this.tooltip.placedSide()) {
      case "top":
        return { top: "100%", left: along, transform: "translateX(-50%)" };
      case "bottom":
        return { bottom: "100%", left: along, transform: "translateX(-50%) rotate(180deg)" };
      case "left":
        return { left: "100%", top: along, transform: "translateY(-50%) rotate(-90deg)", "transform-origin": "0 50%", "margin-left": "-2.5px" };
      case "right":
        return { right: "100%", top: along, transform: "translateY(-50%) rotate(90deg)", "transform-origin": "100% 50%", "margin-right": "-2.5px" };
    }
  });
}

/** Opens its tooltip on hover (after the delay) and on keyboard focus. */
@Directive({
  selector: "[zenTooltipTrigger]",
  host: {
    "[attr.data-state]": "tooltip.dataState()",
    "[attr.aria-describedby]": "tooltip.isOpen() ? tooltip.contentId : null",
    "(pointerenter)": "enter($event)",
    "(pointerleave)": "leave($event)",
    "(pointerdown)": "down()",
    "(focus)": "focus()",
    "(blur)": "tooltip.setOpen(false)",
    "(click)": "tooltip.setOpen(false)",
  },
})
export class TooltipTrigger {
  protected readonly tooltip = inject(Tooltip);
  /** A pointer press focuses the trigger; that focus must not reopen what the press closed. */
  private pressed = false;

  constructor() {
    this.tooltip.trigger = inject(ElementRef<HTMLElement>).nativeElement;
  }

  protected enter(e: PointerEvent): void {
    if (e.pointerType !== "touch") this.tooltip.pointerEnter();
  }
  protected leave(e: PointerEvent): void {
    if (e.pointerType !== "touch") this.tooltip.pointerLeave();
  }
  protected down(): void {
    this.pressed = true;
    this.tooltip.setOpen(false);
    setTimeout(() => (this.pressed = false));
  }
  protected focus(): void {
    if (!this.pressed) this.tooltip.setOpen(true, "instant-open");
  }
}

/** The tooltip's content, as a template: `<ng-template zenTooltipContent>…</ng-template>`. */
@Directive({ selector: "ng-template[zenTooltipContent]" })
export class TooltipContent {
  readonly side = input<Side>("top");
  readonly sideOffset = input(6, { transform: numberAttribute });
  readonly align = input<Align>("center");
  readonly alignOffset = input(0, { transform: numberAttribute });
  readonly avoidCollisions = input(true, { transform: booleanAttribute });
  /** Render an arrow pointing at the trigger. */
  readonly arrow = input(false, { transform: booleanAttribute });
  /** Classes for the panel — React's `className` on TooltipContent. */
  readonly panelClass = input<string>("");

  /** @internal */
  readonly template = inject(TemplateRef<unknown>);
  /** @internal */
  readonly classes = computed(() =>
    cn(
      "zen-block zen-relative zen-z-[var(--zen-z-overlay,50)] zen-max-w-xs zen-px-2.5 zen-py-1.5",
      "zen-rounded-zen-md zen-bg-zen-neutral zen-text-xs zen-text-zen-neutral-fg",
      "zen-shadow-md",
      "zen-transition-opacity zen-duration-100 data-[state=closed]:zen-opacity-0",
      this.panelClass(),
    ),
  );

  constructor() {
    const tooltip = inject(Tooltip);
    tooltip.content = this;
    queueMicrotask(() => {
      if (tooltip.isOpen()) tooltip.setOpen(true);
    });
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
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
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Directionality } from "@angular/cdk/bidi";
import { FocusTrap, FocusTrapFactory } from "@angular/cdk/a11y";
import { hasModifierKey } from "@angular/cdk/keycodes";
import { type ConnectedPosition, Overlay, type OverlayRef } from "@angular/cdk/overlay";
import { ComponentPortal } from "@angular/cdk/portal";
import { cn } from "@algorisys/zen-ui-core/cn";
import { uniqueId } from "../../lib/id";

/**
 * Popover — the Angular port of React's Radix-backed Popover, on
 * `@angular/cdk/overlay` (connected positioning with collision flipping) and
 * `@angular/cdk/a11y` (initial focus, and the focus trap when `modal`).
 *
 *   <zen-popover>
 *     <button zenButton zenPopoverTrigger>Open</button>
 *     <ng-template zenPopoverContent side="right" align="start">…</ng-template>
 *   </zen-popover>
 *
 * What Radix gives React and this reproduces: the trigger's aria-haspopup /
 * aria-expanded / aria-controls / data-state; a role="dialog" panel portalled to
 * the body, positioned by side + sideOffset + align + alignOffset, flipping to
 * the opposite side when it would leave the viewport and reporting the side it
 * actually took in `data-side`; focus moved into the panel on open; Escape and
 * an outside click close it; focus returns to the trigger unless the user
 * closed it by interacting elsewhere (Radix does not steal focus back from what
 * they clicked). `side` is PHYSICAL ("left" is left in RTL too), as in Radix.
 *
 * The content is an `<ng-template>`: nothing inside a closed popover is
 * instantiated. React's `className` on PopoverContent is `panelClass` here —
 * Angular drops a static `class` on an `<ng-template>` (see DialogContent).
 */

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";

const OPPOSITE: Record<PopoverSide, PopoverSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/**
 * One CDK position for a physical side + align. CDK's "start"/"end" on the X
 * axis follow the overlay's direction; Radix's sides do not, so in RTL the X
 * keywords are swapped back to physical.
 */
function position(side: PopoverSide, align: PopoverAlign, sideOffset: number, alignOffset: number, rtl: boolean): ConnectedPosition {
  const x = (v: "start" | "end"): "start" | "end" => (rtl ? (v === "start" ? "end" : "start") : v);
  const crossX = align === "center" ? "center" : x(align);
  const crossY = align === "center" ? "center" : align === "start" ? "top" : "bottom";
  switch (side) {
    case "bottom":
      return { originX: crossX, originY: "bottom", overlayX: crossX, overlayY: "top", offsetY: sideOffset, offsetX: alignOffset };
    case "top":
      return { originX: crossX, originY: "top", overlayX: crossX, overlayY: "bottom", offsetY: -sideOffset, offsetX: alignOffset };
    case "right":
      return { originX: x("end"), originY: crossY, overlayX: x("start"), overlayY: crossY, offsetX: sideOffset, offsetY: alignOffset };
    case "left":
      return { originX: x("start"), originY: crossY, overlayX: x("end"), overlayY: crossY, offsetX: -sideOffset, offsetY: alignOffset };
  }
}

/** The side a CDK position puts the panel on, read back from the pair it chose. */
function sideOf(p: ConnectedPosition, rtl: boolean): PopoverSide {
  if (p.originY === "bottom" && p.overlayY === "top") return "bottom";
  if (p.originY === "top" && p.overlayY === "bottom") return "top";
  const physicalEnd = rtl ? "start" : "end";
  return p.originX === physicalEnd ? "right" : "left";
}

@Component({
  selector: "zen-popover",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class Popover {
  /** Two-way: `[(open)]`. */
  readonly open = model<boolean | undefined>(undefined);
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** Trap focus inside and block the page behind (Radix's `modal`). */
  readonly modal = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  /** @internal */
  readonly contentId = uniqueId("zen-popover-content");
  /** @internal */
  trigger: HTMLElement | null = null;
  /** @internal Set by PopoverAnchor; the trigger otherwise. */
  anchor: HTMLElement | null = null;
  /** @internal Set by PopoverContent. */
  content: PopoverContent | null = null;
  /** @internal The side the panel actually took, after collision handling. */
  readonly placedSide = signal<PopoverSide>("bottom");

  private readonly overlay = inject(Overlay);
  private readonly focusTrapFactory = inject(FocusTrapFactory);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly injector = inject(Injector);
  private readonly vcr = inject(ViewContainerRef);
  private ref: OverlayRef | null = null;
  private trap: FocusTrap | null = null;
  /** Closed by a pointer outside: focus stays where the user put it. */
  private interactedOutside = false;

  constructor() {
    effect(() => {
      const open = this.isOpen();
      untracked(() => (open ? this.show() : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => this.dispose(false));
  }

  /** @internal */
  setOpen(open: boolean): void {
    this.isOpen.set(open);
    this.open.set(open);
  }

  private show(): void {
    const content = this.content;
    const origin = this.anchor ?? this.trigger;
    if (this.ref || !content || !origin) return;
    const rtl = this.dir?.value === "rtl";
    const side = content.side();
    const align = content.align();
    const so = content.sideOffset();
    const ao = content.alignOffset();
    // Radix (floating-ui's flip + shift): the preferred side, else its OPPOSITE,
    // never a perpendicular side; overflow along the other axis is shifted back
    // into view (CDK's push), not answered by moving the panel round the corner.
    const sides: PopoverSide[] = content.avoidCollisions() ? [side, OPPOSITE[side]] : [side];
    const strategy = this.overlay
      .position()
      .flexibleConnectedTo(origin)
      .withPositions(sides.map((s) => position(s, align, so, ao, rtl)))
      .withFlexibleDimensions(false)
      .withPush(content.avoidCollisions())
      .withViewportMargin(8);
    const modal = this.modal();
    const ref = this.overlay.create({
      positionStrategy: strategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: modal,
      backdropClass: "cdk-overlay-transparent-backdrop",
    });
    this.ref = ref;
    this.interactedOutside = false;
    this.placedSide.set(side);
    strategy.positionChanges.subscribe((c) => this.placedSide.set(sideOf(c.connectionPair, rtl)));

    const portal = new ComponentPortal(
      PopoverPanel,
      this.vcr,
      Injector.create({ providers: [{ provide: Popover, useValue: this }], parent: this.injector }),
    );
    const panel = ref.attach(portal);
    const el = panel.location.nativeElement as HTMLElement;

    ref.keydownEvents().subscribe((e) => {
      if (e.key === "Escape" && !hasModifierKey(e)) {
        e.preventDefault();
        this.setOpen(false);
      }
    });
    ref.outsidePointerEvents().subscribe((e) => {
      const target = e.target as Node;
      // The trigger toggles on its own click; closing here too would reopen it.
      if (this.trigger?.contains(target)) return;
      this.interactedOutside = true;
      this.setOpen(false);
    });
    ref.backdropClick().subscribe(() => {
      this.interactedOutside = true;
      this.setOpen(false);
    });

    // Radix focuses the first tabbable inside, else the panel itself.
    afterNextRender(
      () => {
        this.trap = this.focusTrapFactory.create(el);
        this.trap.enabled = modal;
        void this.trap.focusFirstTabbableElementWhenReady().then((moved) => {
          if (!moved) el.focus({ preventScroll: true });
        });
      },
      { injector: this.injector },
    );
  }

  private hide(): void {
    this.dispose(!this.interactedOutside);
  }

  private dispose(restoreFocus: boolean): void {
    if (!this.ref) return;
    const hadFocus = this.ref.overlayElement.contains(document.activeElement);
    this.trap?.destroy();
    this.trap = null;
    this.ref.dispose();
    this.ref = null;
    if (restoreFocus && (hadFocus || document.activeElement === document.body)) {
      this.trigger?.focus({ preventScroll: true });
    }
  }
}

/** The role="dialog" element in the overlay; renders the content template. */
@Component({
  selector: "zen-popover-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    role: "dialog",
    tabindex: "-1",
    "[attr.id]": "popover.contentId",
    "[attr.data-state]": "'open'",
    "[attr.data-side]": "popover.placedSide()",
    "[attr.data-align]": "popover.content?.align()",
    "[attr.aria-modal]": "popover.modal() || null",
    "[class]": "popover.content?.classes()",
  },
  template: `<ng-container [ngTemplateOutlet]="popover.content?.template ?? null" />`,
})
export class PopoverPanel {
  protected readonly popover = inject(Popover);
}

/** Toggles its popover on click: `<button zenButton zenPopoverTrigger>`. */
@Directive({
  selector: "[zenPopoverTrigger]",
  host: {
    "aria-haspopup": "dialog",
    "[attr.aria-expanded]": "popover.isOpen()",
    "[attr.aria-controls]": "popover.isOpen() ? popover.contentId : null",
    "[attr.data-state]": "popover.isOpen() ? 'open' : 'closed'",
    "(click)": "popover.setOpen(!popover.isOpen())",
  },
})
export class PopoverTrigger {
  protected readonly popover = inject(Popover);
  constructor() {
    this.popover.trigger = inject(ElementRef<HTMLElement>).nativeElement;
  }
}

/** Positions the panel against this element instead of the trigger. */
@Directive({ selector: "[zenPopoverAnchor]" })
export class PopoverAnchor {
  constructor() {
    inject(Popover).anchor = inject(ElementRef<HTMLElement>).nativeElement;
  }
}

/** The popover's content, as a template: `<ng-template zenPopoverContent>…</ng-template>`. */
@Directive({ selector: "ng-template[zenPopoverContent]" })
export class PopoverContent {
  readonly side = input<PopoverSide>("bottom");
  readonly sideOffset = input(4, { transform: numberAttribute });
  readonly align = input<PopoverAlign>("center");
  readonly alignOffset = input(0, { transform: numberAttribute });
  /** Flip to the opposite side, and push inside the viewport, when there is no room. */
  readonly avoidCollisions = input(true, { transform: booleanAttribute });
  /** Classes for the panel — React's `className` on PopoverContent (see the header). */
  readonly panelClass = input<string>("");

  /** @internal */
  readonly template = inject(TemplateRef<unknown>);
  /** @internal */
  readonly classes = computed(() =>
    cn(
      "zen-block zen-z-50 zen-w-72 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-4 zen-text-zen-foreground zen-shadow-md zen-outline-none",
      this.panelClass(),
    ),
  );

  constructor() {
    const popover = inject(Popover);
    popover.content = this;
    // An initially-open popover was waiting for its content.
    queueMicrotask(() => {
      if (popover.isOpen()) popover.setOpen(true);
    });
  }
}

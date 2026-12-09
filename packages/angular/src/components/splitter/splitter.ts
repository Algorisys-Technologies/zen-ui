import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  dragHandle,
  handleBounds,
  mirrorDelta,
  normalizeSizes,
  splitterKeyDelta,
  type SplitterOrientation,
  type SplitterPanelConstraint,
} from "@algorisys/zen-ui-core/splitter";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";

export type { SplitterOrientation, SplitterPanelConstraint };

/**
 * Splitter — the Angular port of React's resizable panes.
 *
 *   <zen-splitter [defaultSizes]="[30, 70]">
 *     <zen-splitter-panel [min]="20" collapsible>…</zen-splitter-panel>
 *     <zen-splitter-handle />
 *     <zen-splitter-panel [min]="30">…</zen-splitter-panel>
 *   </zen-splitter>
 *
 * The geometry is `@algorisys/zen-ui-core/splitter`, shared by every binding
 * (scripts/check-splitter.ts). The handle is explicit, as in React, so a caller
 * has somewhere to put a collapse button or a grab affordance.
 *
 * React's controlled `sizes` + `onSizesChange` is `[(sizes)]` here (or
 * `[sizes]` + `(sizesChange)`), fired during a drag batched to one animation
 * frame; `(sizesCommit)` fires once on release — what to persist.
 *
 * Panels and handles register with the root when they are created, in
 * document order, as React's do on first render: a handle owns the boundary
 * after the last panel created before it.
 */
@Component({
  selector: "zen-splitter",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-orientation]": "orientation()",
    "[attr.data-dragging]": "dragging() ? '' : null",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class Splitter {
  readonly orientation = input<SplitterOrientation>("horizontal");
  /** Percentages summing to 100. `[(sizes)]`; `(sizesChange)` is React's `onSizesChange`. */
  readonly sizes = model<number[] | undefined>(undefined);
  /** Uncontrolled starting layout. Defaults to an even split. */
  readonly defaultSizes = input<number[]>();
  /** Fires once on release (pointer up, or after a key). This is what to persist. */
  readonly sizesCommit = output<number[]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly constraints: (() => SplitterPanelConstraint)[] = [];
  private readonly panelIds: string[] = [];
  private readonly count = signal(0);
  protected readonly dragging = signal(false);

  /** @internal The layout as drawn: the caller's sizes, else the default, normalised to the panel count. */
  readonly layout = computed(() => normalizeSizes(this.sizes() ?? this.defaultSizes(), this.count()));

  protected readonly classes = computed(() => {
    const horizontal = this.orientation() === "horizontal";
    return cn(
      "zen-flex zen-h-full zen-w-full zen-overflow-hidden",
      horizontal ? "zen-flex-row" : "zen-flex-col",
      /* The resize cursor is held across the WHOLE splitter while a drag is
         live: the pointer spends most of a fast drag over a panel, and without
         this it flickers back to the arrow mid-gesture. */
      this.dragging() && (horizontal ? "zen-cursor-col-resize" : "zen-cursor-row-resize"),
      this.dragging() && "zen-select-none",
      this.userClass(),
    );
  });

  /* Batched to one frame: writing layout per pointermove is what makes a
     splitter feel heavy. */
  private frame = 0;
  private queued: number[] | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  /** @internal */
  registerPanel(constraint: () => SplitterPanelConstraint, id: string): number {
    const index = this.constraints.length;
    this.constraints.push(constraint);
    this.panelIds.push(id);
    this.count.set(this.constraints.length);
    return index;
  }

  /** @internal */
  registerHandle(): number {
    return Math.max(0, this.constraints.length - 1);
  }

  /** @internal */
  panelId(i: number): string {
    return this.panelIds[i] ?? "";
  }

  /** @internal */
  boundsOf(i: number): { min: number; max: number } {
    return handleBounds(this.layout(), i, this.constraints.map((c) => c()));
  }

  /** @internal */
  dragFrom(handleIndex: number, base: number[], delta: number, direction: "ltr" | "rtl"): void {
    if (this.disabled()) return;
    this.queued = dragHandle(
      base,
      handleIndex,
      mirrorDelta(delta, this.orientation(), direction),
      this.constraints.map((c) => c()),
    );
    if (!this.frame) this.frame = requestAnimationFrame(() => this.flush());
  }

  private flush(): void {
    this.frame = 0;
    if (!this.queued) return;
    const next = this.queued;
    this.queued = null;
    this.sizes.set(next);
  }

  /** @internal */
  commit(): void {
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.flush();
    }
    this.dragging.set(false);
    this.sizesCommit.emit(this.layout());
  }

  /** @internal */
  beginDrag(): void {
    this.dragging.set(true);
  }
}

@Component({
  selector: "zen-splitter-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[id]": "id",
    "[attr.data-state]": "collapsed() ? 'collapsed' : 'expanded'",
    // flex-basis rather than width/height: one rule covers both orientations
    // and the flex container owns the axis.
    "[style.flex-basis.%]": "size()",
    "[style.flex-grow]": "0",
    "[style.flex-shrink]": "0",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class SplitterPanel {
  private readonly splitter = inject(Splitter);
  /** Percent. Default 0. */
  readonly min = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Percent. Default 100. */
  readonly max = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** May snap shut when dragged past the threshold. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Percent when collapsed. Default 0; non-zero leaves a rail. */
  readonly collapsedSize = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly id = uniqueId("zen-splitter-panel");
  private readonly index = this.splitter.registerPanel(
    () => ({
      min: this.min(),
      max: this.max(),
      collapsible: this.collapsible(),
      collapsedSize: this.collapsedSize(),
    }),
    this.id,
  );

  protected readonly size = computed(() => this.splitter.layout()[this.index] ?? 0);
  protected readonly collapsed = computed(() => this.size() <= (this.collapsedSize() ?? 0) + 1e-6);
  protected readonly classes = computed(() => cn("zen-block zen-min-h-0 zen-min-w-0 zen-overflow-auto", this.userClass()));
}

function optionalNumber(v: unknown): number | undefined {
  return v === undefined || v === null || v === "" ? undefined : numberAttribute(v);
}

/**
 * The divider: a WAI-ARIA window splitter — `role="separator"`, focusable, and
 * `aria-valuenow` describing the PRECEDING panel, with that panel's real
 * clamps as `aria-valuemin` / `aria-valuemax`.
 */
@Component({
  selector: "zen-splitter-handle",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "separator",
    "[id]": "id",
    "[attr.tabindex]": "inert() ? -1 : 0",
    "[attr.aria-orientation]": "horizontal() ? 'vertical' : 'horizontal'",
    "[attr.aria-label]": "label() ?? locale.t('splitter.resizePanels')",
    "[attr.aria-controls]": "splitter.panelId(handleIndex)",
    "[attr.aria-valuenow]": "valueNow()",
    "[attr.aria-valuemin]": "bounds().min",
    "[attr.aria-valuemax]": "bounds().max",
    "[attr.aria-disabled]": "inert() ? 'true' : null",
    "(pointerdown)": "onPointerDown($event)",
    "(pointerup)": "endDrag($event)",
    "(pointercancel)": "endDrag($event)",
    "(keydown)": "onKeyDown($event)",
    "[class]": "classes()",
  },
  template: `
    <span aria-hidden="true" [class]="lineClasses()"></span>
    <ng-content />
  `,
})
export class SplitterHandle {
  protected readonly splitter = inject(Splitter);
  protected readonly locale = injectLocale();
  /** The separator's name. A separator with no name cannot be told from three others. */
  readonly label = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly id = uniqueId("zen-splitter-handle");
  /* A handle sits between panel n and n+1, and asks the root which boundary it
     owns when it is created — deriving it from the rendered sizes breaks the
     moment a panel is conditional. */
  protected readonly handleIndex = this.splitter.registerHandle();
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;

  protected readonly inert = computed(() => this.splitter.disabled() || this.disabled());
  protected readonly horizontal = computed(() => this.splitter.orientation() === "horizontal");
  protected readonly valueNow = computed(() => Math.round(this.splitter.layout()[this.handleIndex] ?? 0));
  protected readonly bounds = computed(() => {
    const b = this.splitter.boundsOf(this.handleIndex);
    return { min: Math.round(b.min), max: Math.round(b.max) };
  });

  protected readonly classes = computed(() =>
    cn(
      "zen-group zen-relative zen-flex zen-shrink-0 zen-items-center zen-justify-center",
      /* The hit area, and ONLY the hit area: the line is its own child, the
         only arrangement where the drawn width and the grabbable width are
         independent. */
      this.horizontal() ? "zen-w-3 -zen-mx-1.5 zen-cursor-col-resize" : "zen-h-3 -zen-my-1.5 zen-cursor-row-resize",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      // Or the page scrolls instead of the splitter moving.
      "zen-touch-none",
      this.inert() && "zen-cursor-default zen-opacity-60",
      this.userClass(),
    ),
  );
  protected readonly lineClasses = computed(() =>
    cn(
      "zen-pointer-events-none zen-bg-zen-border zen-transition-colors",
      this.horizontal() ? "zen-h-full zen-w-px" : "zen-h-px zen-w-full",
      !this.inert() && "group-hover:zen-bg-zen-primary group-focus-visible:zen-bg-zen-primary",
    ),
  );

  private startPos = 0;
  private containerPx = 1;
  private baseSizes: number[] = [];
  /* Our own flag, not hasPointerCapture: capture is an enhancement, and
     setPointerCapture throws for a pointer that is not active. */
  private active = false;

  constructor() {
    /* pointermove outside Angular's listeners: a template listener marks the
       view dirty and runs change detection on every move, and the drag only
       queues a frame. The layout changes when the frame flushes. */
    const onMove = (e: PointerEvent) => this.onPointerMove(e);
    this.el.addEventListener("pointermove", onMove);
    inject(DestroyRef).onDestroy(() => this.el.removeEventListener("pointermove", onMove));
  }

  /* What the browser resolved here — core's directionOf(), read directly: this
     package never imports core's root entry, for tree-shaking. */
  private direction(): "ltr" | "rtl" {
    return getComputedStyle(this.el).direction === "rtl" ? "rtl" : "ltr";
  }

  protected onPointerDown(e: PointerEvent): void {
    if (this.inert()) return;
    /* preventDefault stops the drag selecting text, and also suppresses the
       browser's focus-on-mousedown — so focus it ourselves, or the arrows
       after a click scroll the page. */
    e.preventDefault();
    this.el.focus();
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      /* No capture: the drag still works while the pointer stays on the handle. */
    }
    this.active = true;
    this.splitter.beginDrag();
    const horizontal = this.horizontal();
    this.startPos = horizontal ? e.clientX : e.clientY;
    this.baseSizes = [...this.splitter.layout()];
    // Measured ONCE per gesture.
    const box = this.el.parentElement?.getBoundingClientRect();
    this.containerPx = Math.max(1, horizontal ? (box?.width ?? 1) : (box?.height ?? 1));
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.inert() || !this.active) return;
    const pos = this.horizontal() ? e.clientX : e.clientY;
    /* Total movement since pointerdown, not since the last event: accumulating
       against the clamped result loses the overshoot a collapse snaps on. */
    const deltaPct = ((pos - this.startPos) / this.containerPx) * 100;
    this.splitter.dragFrom(this.handleIndex, this.baseSizes, deltaPct, this.direction());
  }

  protected endDrag(e: PointerEvent): void {
    if (!this.active) return;
    this.active = false;
    try {
      this.el.releasePointerCapture(e.pointerId);
    } catch {
      /* Never captured, or already released. */
    }
    this.splitter.commit();
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (this.inert()) return;
    const delta = splitterKeyDelta(e.key, this.splitter.orientation(), e.shiftKey);
    if (delta === null) return;
    e.preventDefault();
    this.splitter.dragFrom(this.handleIndex, this.splitter.layout(), delta, this.direction());
    this.splitter.commit();
  }
}

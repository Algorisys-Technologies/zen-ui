import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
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
  viewChild,
} from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { presence } from "../../lib/presence";

/**
 * Toast — the Angular port of React's Radix-backed compound Toast.
 *
 *   <zen-toast-provider>
 *     <li zenToast [(open)]="open">
 *       <div>
 *         <div zenToastTitle>Saved</div>
 *         <div zenToastDescription>Profile updated.</div>
 *       </div>
 *       <button zenToastClose></button>
 *     </li>
 *     <zen-toast-viewport />
 *   </zen-toast-provider>
 *
 * For most cases `toast()` + `<zen-toaster />` (./toaster.ts) is friendlier.
 *
 * Radix's behaviour, reproduced: each toast closes itself after `duration`
 * (5 s; `Infinity` never), and every timer PAUSES while the pointer is over the
 * viewport, focus is inside it, or the window is blurred. Swiping a toast in
 * `swipeDirection` past `swipeThreshold` px closes it (`data-swipe` and the
 * `--radix-toast-swipe-*` properties drive the shared class strings). Escape
 * closes a focused toast — or, pressed anywhere, the newest one. F8 focuses the
 * viewport, a `role="region"` named "Notifications (F8)", and Tab walks the
 * toasts newest first. Each new toast is announced through a short-lived
 * `role="status"` live region ("Notification …"), which ToastClose and
 * ToastAction are left out of (ToastAction says its `altText` instead).
 *
 * Structure: a toast is a `<li>`, so `zenToast` is an attribute on one, and it
 * moves itself into the viewport's `<ol>` (Radix portals it there) — declare it
 * anywhere inside the provider. A closed toast stays in the DOM `hidden` until
 * its owner drops it: Angular cannot unmount a host from inside, where Radix's
 * Presence unmounts it. React's `className` on the viewport lands on its `<ol>`,
 * as in Radix.
 */

export const toastVariants = cva(
  [
    "zen-group zen-pointer-events-auto zen-relative zen-flex zen-w-full zen-items-start zen-gap-3",
    "zen-overflow-hidden zen-rounded-zen-md zen-border zen-p-4 zen-shadow-zen-lg",
    "data-[swipe=cancel]:zen-translate-x-0",
    "data-[swipe=end]:zen-translate-x-[var(--radix-toast-swipe-end-x)]",
    "data-[swipe=move]:zen-translate-x-[var(--radix-toast-swipe-move-x)]",
    "data-[swipe=move]:zen-transition-none",
  ],
  {
    variants: {
      variant: {
        default: "zen-bg-zen-background zen-border-zen-border zen-text-zen-foreground",
        success: "zen-bg-zen-success-soft zen-border-zen-success zen-text-zen-success-soft-fg",
        warning: "zen-bg-zen-warning-soft zen-border-zen-warning zen-text-zen-warning-soft-fg",
        destructive: "zen-bg-zen-error-soft zen-border-zen-error zen-text-zen-error-soft-fg",
        info: "zen-bg-zen-info-soft zen-border-zen-info zen-text-zen-info-soft-fg",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

/** React spells this inline as `VariantProps<typeof toastVariants>["variant"]`. */
export type ToastVariant = NonNullable<VariantProps<typeof toastVariants>["variant"]>;
type SwipeDirection = "up" | "down" | "left" | "right";
/** What a swipe output carries — Radix's `event.detail`. */
interface SwipeDetail {
  originalEvent: PointerEvent;
  delta: { x: number; y: number };
}

/** Radix's VisuallyHidden, as an inline style. */
const VISUALLY_HIDDEN =
  "position: absolute; border: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; word-wrap: normal";

/** Toasts above this sequence number mounted later: the highest is the newest. */
let layerSeq = 0;

/**
 * The settings every toast inside shares, and the registry the viewport reads.
 * Optional around `<zen-toaster>`, which brings its own.
 */
@Component({
  selector: "zen-toast-provider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class ToastProvider {
  /** Announced before each toast's text ("Notification Saved"). */
  readonly label = input("Notification");
  /** Default auto-dismiss time, ms. */
  readonly duration = input(5000, { transform: numberAttribute });
  readonly swipeDirection = input<SwipeDirection>("right");
  /** Pixels a swipe must travel to close the toast. */
  readonly swipeThreshold = input(50, { transform: numberAttribute });

  /** @internal The viewport's `<ol>`. */
  readonly viewport = signal<HTMLOListElement | null>(null);
  /** @internal Every toast inside, in registration order. */
  readonly toasts = signal<Toast[]>([]);
  /** @internal Radix's toastCount: toasts on screen. */
  readonly hasToasts = computed(() => this.toasts().some((t) => t.shown()));
  /** @internal */
  isClosePaused = false;

  /** @internal */
  pauseAll(): void {
    if (this.isClosePaused) return;
    this.isClosePaused = true;
    for (const t of this.toasts()) t.pauseTimer();
  }
  /** @internal */
  resumeAll(): void {
    if (!this.isClosePaused) return;
    this.isClosePaused = false;
    for (const t of this.toasts()) t.resumeTimer();
  }
  /** @internal The toasts on screen, in DOM (viewport) order. */
  shownInOrder(): Toast[] {
    const shown = this.toasts().filter((t) => t.shown());
    return shown.sort((a, b) => (a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  }
}

/** Radix's getTabbableCandidates: the tabbable elements inside `container`. */
function tabbablesIn(container: HTMLElement): HTMLElement[] {
  const nodes: HTMLElement[] = [];
  const walker = container.ownerDocument.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) => {
      const el = node as HTMLElement & { disabled?: boolean; type?: string };
      const isHiddenInput = el.tagName === "INPUT" && el.type === "hidden";
      if (el.disabled || el.hidden || isHiddenInput) return NodeFilter.FILTER_SKIP;
      return el.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  while (walker.nextNode()) nodes.push(walker.currentNode as HTMLElement);
  return nodes;
}

/** Focus the first candidate that takes focus; true if one did (or already had it). */
function focusFirst(candidates: HTMLElement[], doc: Document): boolean {
  const previous = doc.activeElement;
  return candidates.some((c) => {
    if (c === previous) return true;
    c.focus();
    return doc.activeElement !== previous;
  });
}

/**
 * Where the toasts render: a `role="region"` landmark around an `<ol>`. The
 * caller's `class` goes on the `<ol>`, as React's className does.
 */
@Component({
  selector: "zen-toast-viewport",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <div
      #wrapper
      role="region"
      tabindex="-1"
      [attr.aria-label]="regionLabel()"
      [style.pointer-events]="provider.hasToasts() ? null : 'none'"
      (focusin)="provider.pauseAll()"
      (focusout)="onFocusOut($event)"
      (pointermove)="provider.pauseAll()"
      (pointerleave)="onPointerLeave()"
    >
      @if (provider.hasToasts()) {
        <span tabindex="0" [style]="proxyStyle" (focus)="onProxyFocus($event, 'forwards')"></span>
      }
      <ol #list tabindex="-1" [class]="classes()" (keydown)="onKeydown($event)"><ng-content /></ol>
      @if (provider.hasToasts()) {
        <span tabindex="0" [style]="proxyStyle" (focus)="onProxyFocus($event, 'backwards')"></span>
      }
    </div>
  `,
})
export class ToastViewport {
  /** Keys that focus the viewport (`KeyboardEvent.code` or a modifier property). */
  readonly hotkey = input<string[]>(["F8"]);
  /** `{hotkey}` is replaced by the hotkey. Default: the localised "Notifications ({hotkey})". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly provider = inject(ToastProvider);
  private readonly locale = injectLocale();
  private readonly doc = inject(DOCUMENT);
  private readonly wrapper = viewChild.required<ElementRef<HTMLElement>>("wrapper");
  private readonly list = viewChild.required<ElementRef<HTMLOListElement>>("list");
  protected readonly proxyStyle = `${VISUALLY_HIDDEN}; position: fixed`;

  protected readonly classes = computed(() =>
    cn(
      "zen-fixed zen-top-0 zen-right-0 zen-z-[100] zen-flex zen-max-h-screen zen-w-full zen-flex-col zen-p-4",
      "md:zen-max-w-sm",
      this.userClass(),
    ),
  );
  protected readonly regionLabel = computed(() => {
    const keys = this.hotkey().join("+").replace(/Key/g, "").replace(/Digit/g, "");
    return (this.label() ?? `${this.locale.t("toast.notifications")} ({hotkey})`).replace("{hotkey}", keys);
  });

  constructor() {
    effect(() => this.provider.viewport.set(this.list().nativeElement));
    const onKey = (event: KeyboardEvent) => {
      const keys = this.hotkey();
      const pressed =
        keys.length !== 0 && keys.every((k) => (event as unknown as Record<string, unknown>)[k] === true || event.code === k);
      if (pressed) this.list().nativeElement.focus();
    };
    const onBlur = () => this.provider.hasToasts() && this.provider.pauseAll();
    const onFocus = () => this.provider.hasToasts() && this.provider.resumeAll();
    const win = this.doc.defaultView;
    this.doc.addEventListener("keydown", onKey);
    win?.addEventListener("blur", onBlur);
    win?.addEventListener("focus", onFocus);
    inject(DestroyRef).onDestroy(() => {
      this.doc.removeEventListener("keydown", onKey);
      win?.removeEventListener("blur", onBlur);
      win?.removeEventListener("focus", onFocus);
      if (this.provider.viewport() === this.list().nativeElement) this.provider.viewport.set(null);
    });
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.wrapper().nativeElement.contains(event.relatedTarget as Node | null)) this.provider.resumeAll();
  }
  protected onPointerLeave(): void {
    if (!this.wrapper().nativeElement.contains(this.doc.activeElement)) this.provider.resumeAll();
  }

  /** Radix's order: newest toast first, each followed by what is tabbable inside it. */
  private sortedCandidates(direction: "forwards" | "backwards"): HTMLElement[] {
    const perToast = this.provider.shownInOrder().map((t) => {
      const c = [t.host, ...tabbablesIn(t.host)];
      return direction === "forwards" ? c : c.reverse();
    });
    return (direction === "forwards" ? perToast.reverse() : perToast).flat();
  }

  protected onProxyFocus(event: FocusEvent, direction: "forwards" | "backwards"): void {
    const from = event.relatedTarget as Node | null;
    if (!this.list().nativeElement.contains(from)) focusFirst(this.sortedCandidates(direction), this.doc);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const isMeta = event.altKey || event.ctrlKey || event.metaKey;
    if (event.key !== "Tab" || isMeta) return;
    const list = this.list().nativeElement;
    const proxies = this.wrapper().nativeElement.querySelectorAll<HTMLElement>(":scope > span[tabindex]");
    const [head, tail] = [proxies[0], proxies[proxies.length - 1]];
    if (event.target === list && event.shiftKey) {
      head?.focus();
      return;
    }
    const candidates = this.sortedCandidates(event.shiftKey ? "backwards" : "forwards");
    const index = candidates.findIndex((c) => c === this.doc.activeElement);
    if (focusFirst(candidates.slice(index + 1), this.doc)) event.preventDefault();
    else (event.shiftKey ? head : tail)?.focus();
  }
}

/** Radix's getAnnounceTextContent: the text a toast announces, minus Close/Action. */
function announceText(container: HTMLElement): string[] {
  const text: string[] = [];
  for (const node of Array.from(container.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) text.push(node.textContent.trim());
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const hidden = el.getAttribute("aria-hidden") === "true" || el.hidden || el.style.display === "none";
    if (hidden) continue;
    if (el.dataset["radixToastAnnounceExclude"] === "") {
      const alt = el.dataset["radixToastAnnounceAlt"];
      if (alt) text.push(alt);
    } else {
      text.push(...announceText(el));
    }
  }
  return text;
}

/** Radix's isDeltaInDirection. */
function inDirection(delta: { x: number; y: number }, direction: SwipeDirection, threshold = 0): boolean {
  const dx = Math.abs(delta.x);
  const dy = Math.abs(delta.y);
  const isX = dx > dy;
  return direction === "left" || direction === "right" ? isX && dx > threshold : !isX && dy > threshold;
}

/** One toast, on the `<li>` it is: `<li zenToast variant="success">`. */
@Component({
  selector: "li[zenToast]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    tabindex: "0",
    style: "user-select: none; touch-action: none",
    "[attr.data-state]": "p.state()",
    "[attr.data-swipe-direction]": "provider.swipeDirection()",
    "[attr.hidden]": "shown() ? null : ''",
    "[style.display]": "shown() ? null : 'none'",
    "[class]": "classes()",
    "(keydown)": "onKeydown($event)",
    "(pointerdown)": "onPointerDown($event)",
    "(pointermove)": "onPointerMove($event)",
    "(pointerup)": "onPointerUp($event)",
  },
  template: `<ng-content />`,
})
export class Toast {
  readonly variant = input<ToastVariant | null | undefined>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Two-way: `[(open)]`. */
  readonly open = model<boolean | undefined>(undefined);
  readonly defaultOpen = input(true, { transform: booleanAttribute });
  /** Keep it in the DOM while closed (for an animation library to drive). */
  readonly forceMount = input(false, { transform: booleanAttribute });
  /** "foreground" announces assertively, "background" politely. */
  readonly type = input<"foreground" | "background">("foreground");
  /** ms before it closes itself; the provider's (5 s) when unset. `Infinity`: never. */
  readonly duration = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === "" ? undefined : numberAttribute(v)),
  });
  readonly escapeKeyDown = output<KeyboardEvent>();
  /**
   * React's `onPause` / `onResume`: the close timer stopped or restarted. Named
   * for the timer because `(pause)` is a native media event name.
   */
  readonly timerPause = output<void>();
  readonly timerResume = output<void>();
  readonly swipeStart = output<SwipeDetail>();
  readonly swipeMove = output<SwipeDetail>();
  readonly swipeCancel = output<SwipeDetail>();
  readonly swipeEnd = output<SwipeDetail>();

  /** @internal */
  readonly host = inject<ElementRef<HTMLLIElement>>(ElementRef).nativeElement;
  protected readonly provider = inject(ToastProvider);
  private readonly doc = inject(DOCUMENT);
  /** @internal */
  readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  protected readonly p = presence(
    () => this.isOpen(),
    () => this.host,
  );
  /** @internal On screen: open, exiting, or force-mounted. */
  readonly shown = computed(() => this.forceMount() || this.p.present());
  protected readonly classes = computed(() => cn(toastVariants({ variant: this.variant() }), this.userClass()));

  /** @internal When this toast last came on screen — the newest is the top layer for Escape. */
  layer = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private timerStart = 0;
  private remaining = 0;
  private pointerStart: { x: number; y: number } | null = null;
  private swipeDelta: { x: number; y: number } | null = null;

  constructor() {
    this.provider.toasts.update((list) => [...list, this]);
    // Radix portals each toast into the viewport's <ol>.
    effect(() => {
      const ol = this.provider.viewport();
      if (ol && this.host.parentElement !== ol) ol.appendChild(this.host);
    });
    effect(() => {
      if (this.shown()) this.layer = ++layerSeq;
    });
    // Start (or restart) the timer whenever it opens or its duration changes.
    effect(() => {
      const open = this.isOpen();
      const duration = this.effectiveDuration();
      untracked(() => {
        if (!open) return this.clearTimer();
        this.remaining = duration;
        if (!this.provider.isClosePaused) this.startTimer(duration);
      });
    });
    const onDocKey = (event: KeyboardEvent) => this.onDocumentEscape(event);
    // Capture, as Radix's DismissableLayer listens: before the page can stop it.
    this.doc.addEventListener("keydown", onDocKey, true);
    let announcer: HTMLElement | null = null;
    afterNextRender(() => {
      if (this.shown()) announcer = this.announce();
    });
    // Radix's announcement unmounts with its toast: a toast closed within the
    // second takes its live region with it.
    effect(() => {
      if (!this.shown()) announcer?.remove();
    });
    inject(DestroyRef).onDestroy(() => {
      this.clearTimer();
      this.doc.removeEventListener("keydown", onDocKey, true);
      announcer?.remove();
      this.provider.toasts.update((list) => list.filter((t) => t !== this));
    });
  }

  private effectiveDuration(): number {
    return this.duration() || this.provider.duration();
  }

  /** Close it, moving focus to the viewport first if it was inside (Radix's handleClose). */
  close(): void {
    if (this.host.contains(this.doc.activeElement)) this.provider.viewport()?.focus();
    this.isOpen.set(false);
    this.open.set(false);
  }

  private startTimer(duration: number): void {
    if (!duration || duration === Infinity) return;
    clearTimeout(this.timer);
    this.timerStart = Date.now();
    this.timer = setTimeout(() => this.close(), duration);
  }
  private clearTimer(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }
  /** @internal */
  pauseTimer(): void {
    if (!this.shown()) return;
    if (this.timer !== undefined) this.remaining -= Date.now() - this.timerStart;
    this.clearTimer();
    this.timerPause.emit();
  }
  /** @internal */
  resumeTimer(): void {
    if (!this.shown()) return;
    if (this.isOpen()) this.startTimer(this.remaining);
    this.timerResume.emit();
  }

  /** The live region Radix renders for one second: "Notification Saved Profile updated." */
  private announce(): HTMLElement | null {
    const text = announceText(this.host);
    if (!text.length) return null;
    const el = this.doc.createElement("span");
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", this.type() === "foreground" ? "assertive" : "polite");
    el.setAttribute("style", VISUALLY_HIDDEN);
    this.doc.body.appendChild(el);
    const label = this.provider.label();
    // Two frames empty first, so assistive tech sees the region before its text.
    requestAnimationFrame(() => requestAnimationFrame(() => (el.textContent = `${label} ${text.join(" ")}`)));
    setTimeout(() => el.remove(), 1000);
    return el;
  }

  private isTopLayer(): boolean {
    const shown = this.provider.toasts().filter((t) => t.shown() && t.isOpen());
    return shown.length > 0 && shown.every((t) => t.layer <= this.layer);
  }

  private onDocumentEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !this.isOpen() || !this.shown()) return;
    // A focused toast handles its own Escape (onKeydown).
    if (event.target instanceof Node && this.provider.viewport()?.contains(event.target)) return;
    if (!this.isTopLayer()) return;
    // Radix closes the newest toast only if it is the TOP dismissable layer. An
    // open CDK overlay (dialog, menu, popover) is above it here: that overlay
    // takes the Escape.
    if (this.doc.querySelector(".cdk-overlay-pane:not(:empty)")) return;
    this.escapeKeyDown.emit(event);
    if (!event.defaultPrevented) this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    // Only the toast the key came from: a nested toast is not a thing, but the
    // event bubbles past every ancestor.
    if (!(event.target instanceof Node) || !this.host.contains(event.target)) return;
    this.escapeKeyDown.emit(event);
    if (!event.defaultPrevented) this.close();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.pointerStart = { x: event.clientX, y: event.clientY };
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.pointerStart) return;
    const direction = this.provider.swipeDirection();
    const x = event.clientX - this.pointerStart.x;
    const y = event.clientY - this.pointerStart.y;
    const started = Boolean(this.swipeDelta);
    const horizontal = direction === "left" || direction === "right";
    const clamp = direction === "left" || direction === "up" ? Math.min : Math.max;
    const delta = { x: horizontal ? clamp(0, x) : 0, y: !horizontal ? clamp(0, y) : 0 };
    const buffer = event.pointerType === "touch" ? 10 : 2;
    const detail = { originalEvent: event, delta };
    if (started) {
      this.swipeDelta = delta;
      this.host.setAttribute("data-swipe", "move");
      this.host.style.setProperty("--radix-toast-swipe-move-x", `${delta.x}px`);
      this.host.style.setProperty("--radix-toast-swipe-move-y", `${delta.y}px`);
      this.swipeMove.emit(detail);
    } else if (inDirection(delta, direction, buffer)) {
      this.swipeDelta = delta;
      this.host.setAttribute("data-swipe", "start");
      this.swipeStart.emit(detail);
      (event.target as Element).setPointerCapture?.(event.pointerId);
    } else if (Math.abs(x) > buffer || Math.abs(y) > buffer) {
      // Moved the other way first: a scroll or a text selection, not a swipe.
      this.pointerStart = null;
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    const delta = this.swipeDelta;
    const target = event.target as Element;
    if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
    this.swipeDelta = null;
    this.pointerStart = null;
    if (!delta) return;
    const style = this.host.style;
    const detail = { originalEvent: event, delta };
    style.removeProperty("--radix-toast-swipe-move-x");
    style.removeProperty("--radix-toast-swipe-move-y");
    if (inDirection(delta, this.provider.swipeDirection(), this.provider.swipeThreshold())) {
      this.host.setAttribute("data-swipe", "end");
      style.setProperty("--radix-toast-swipe-end-x", `${delta.x}px`);
      style.setProperty("--radix-toast-swipe-end-y", `${delta.y}px`);
      this.swipeEnd.emit(detail);
      this.close();
    } else {
      this.host.setAttribute("data-swipe", "cancel");
      style.removeProperty("--radix-toast-swipe-end-x");
      style.removeProperty("--radix-toast-swipe-end-y");
      this.swipeCancel.emit(detail);
    }
    // The click that ends a swipe must not press a button inside the toast.
    this.host.addEventListener("click", (e) => e.preventDefault(), { once: true });
  }
}

/** The title: `<div zenToastTitle>Saved</div>`. */
@Directive({ selector: "[zenToastTitle]", host: { "[class]": "classes()" } })
export class ToastTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-text-sm zen-font-semibold zen-leading-tight", this.userClass()));
}

/** The body text: `<div zenToastDescription>Profile updated.</div>`. */
@Directive({ selector: "[zenToastDescription]", host: { "[class]": "classes()" } })
export class ToastDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-text-sm zen-opacity-90 zen-leading-snug", this.userClass()));
}

/**
 * An inline action that also closes the toast: `<button zenToastAction
 * altText="Undo" (click)="undo()">Undo</button>`. `altText` is what a screen
 * reader hears in the announcement, since a button cannot be pressed from one.
 */
@Component({
  selector: "button[zenToastAction]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    "data-radix-toast-announce-exclude": "",
    "[attr.data-radix-toast-announce-alt]": "altText() || null",
    "[class]": "classes()",
    "(click)": "toast?.close()",
  },
  template: `<ng-content />`,
})
export class ToastAction {
  readonly altText = input.required<string>();
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly toast = inject(Toast, { optional: true });
  protected readonly classes = computed(() =>
    cn(
      "zen-ml-auto zen-inline-flex zen-h-8 zen-shrink-0 zen-items-center zen-justify-center",
      "zen-rounded-zen-sm zen-border zen-border-[color-mix(in_srgb,currentColor_30%,transparent)] zen-bg-transparent zen-px-3 zen-text-sm zen-font-medium",
      "hover:zen-bg-[color-mix(in_srgb,currentColor_10%,transparent)]",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.userClass(),
    ),
  );
  constructor() {
    afterNextRender(() => {
      if (!this.altText().trim()) console.error("Invalid input `altText` supplied to `ToastAction`. Expected non-empty `string`.");
    });
  }
}

/** The ✕ in the corner: `<button zenToastClose></button>`, named by the localised "Close". */
@Component({
  selector: "button[zenToastClose]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    "toast-close": "",
    "data-radix-toast-announce-exclude": "",
    "[attr.aria-label]": "ariaLabel() ?? locale.t('common.close')",
    "[class]": "classes()",
    "(click)": "toast?.close()",
  },
  template: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  `,
})
export class ToastClose {
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly locale = injectLocale();
  protected readonly toast = inject(Toast, { optional: true });
  protected readonly classes = computed(() =>
    cn(
      "zen-absolute zen-end-2 zen-top-2 zen-inline-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center",
      "zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer zen-opacity-70",
      "hover:zen-opacity-100 hover:zen-bg-[color-mix(in_srgb,currentColor_10%,transparent)]",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.userClass(),
    ),
  );
}

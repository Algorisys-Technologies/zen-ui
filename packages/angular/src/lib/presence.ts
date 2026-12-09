import { afterRenderEffect, computed, linkedSignal, type Signal } from "@angular/core";

/**
 * Animation-aware mount/unmount — Radix's `Presence` and Collapsible's
 * measuring layout effect, ported from packages/vanilla/src/lib/presence.ts.
 *
 * Emits React's state vocabulary (`data-state="open" | "closed"`): the shared
 * class strings key off it (`data-[state=closed]:zen-anim-accordion-up`).
 *
 * Built for reuse by every surface that animates out — Collapsible and
 * Accordion now, the overlays (Dialog, Popover, Sheet, Toast) later:
 *
 *   readonly p = presence(this.open, () => this.panel()?.nativeElement);
 *   // template: [attr.data-state]="p.state()", and render/attach while p.present()
 *
 * `state` flips at once; `present` stays true after a close until the element's
 * exit animation ENDS, then goes false. Removing the element on close instead
 * means the exit animation never renders a frame.
 */

export type PresenceState = "open" | "closed";

export interface Presence {
  /** `"open" | "closed"`, following `open` at once. Bind it to `data-state`. */
  readonly state: Signal<PresenceState>;
  /** Whether the element should be on screen: open, or closed with its exit animation still running. */
  readonly present: Signal<boolean>;
}

/** Is anything actually animating on this element right now? */
export function hasAnimation(el: HTMLElement): boolean {
  const cs = getComputedStyle(el);
  return cs.animationName !== "none" && parseFloat(cs.animationDuration) > 0;
}

/**
 * Run `done` when `el`'s current animation ends — at once if nothing animates.
 * Read this AFTER the closed state is in the DOM, so the exit rule is the one
 * in effect. Returns a cancel.
 */
export function whenExitAnimationEnds(el: HTMLElement, done: () => void): () => void {
  if (!hasAnimation(el)) {
    done();
    return () => {};
  }
  // The exit's own keyframes, read while the closed rule is in effect.
  const exit = getComputedStyle(el).animationName.split(",").map((n) => n.trim());
  const onEnd = (e: AnimationEvent) => {
    // Only OUR animation: a child's animation bubbles here too, and acting on it
    // removes the surface mid-exit. And only the EXIT: swapping the keyframes
    // cancels the entry animation, and Chrome can deliver that animationcancel
    // after this listener is attached — acting on it removed the Sheet before
    // its slide-out started. Radix's Presence matches the name for this reason.
    if (e.target !== el || !exit.includes(e.animationName)) return;
    cancel();
    done();
  };
  const cancel = () => {
    el.removeEventListener("animationend", onEnd);
    // Re-opened mid-exit cancels the animation and animationend never fires.
    el.removeEventListener("animationcancel", onEnd);
  };
  el.addEventListener("animationend", onEnd);
  el.addEventListener("animationcancel", onEnd);
  return cancel;
}

/**
 * Track presence for `open`. Call in an injection context (a constructor or a
 * field initialiser). `element` may return nothing — an overlay's panel that is
 * not attached yet — in which case a close is immediate.
 */
export function presence(open: () => boolean, element: () => HTMLElement | null | undefined): Presence {
  const isOpen = computed(open);
  // True from the render that closes until the exit animation ends. Linked to
  // `isOpen` so the close and "still exiting" land in the SAME render — a
  // separate write would leave one render with the content already gone.
  const exiting = linkedSignal<boolean, boolean>({
    source: isOpen,
    computation: (now, previous) => !now && previous?.source === true,
  });
  // The element whose exit's last frame is being held, and its own fill mode.
  let held: { el: HTMLElement; fillMode: string } | null = null;
  afterRenderEffect({
    // The `read` phase runs after every other hook's writes, so a measurement
    // that briefly suppresses the animation (collapsibleHeight, below) has
    // restored it before this asks whether anything is animating.
    read: (onCleanup) => {
      const isExiting = exiting();
      if (isOpen() || !isExiting) {
        // The render that hid (or re-opened) the element has happened.
        if (held?.el.style.animationFillMode === "forwards") held.el.style.animationFillMode = held.fillMode;
        held = null;
        return;
      }
      const el = element();
      if (!el) {
        exiting.set(false);
        return;
      }
      onCleanup(
        whenExitAnimationEnds(el, () => {
          // Between animationend and the render that hides the element, the
          // browser would paint one frame of it at full size — the animation is
          // over and nothing holds its last keyframe. Radix's Presence holds it
          // with fill-mode `forwards` for the same reason; it is lifted above.
          held = { el, fillMode: el.style.animationFillMode };
          el.style.animationFillMode = "forwards";
          exiting.set(false);
        }),
      );
    },
  });
  return {
    state: computed(() => (isOpen() ? "open" : "closed")),
    present: computed(() => {
      // Read `exiting` even while open: a linked signal only sees the source
      // values it was evaluated at, and `isOpen() || exiting()` would skip it
      // until the close — when it has no "was open" to compare against.
      const isExiting = exiting();
      return isOpen() || isExiting;
    }),
  };
}

/**
 * Publish `el`'s natural height as `--zen-collapsible-content-height`, the
 * neutral name core's `zen-accordion-down/up` keyframes interpolate to. (React
 * maps Radix's `--radix-*-content-height` onto it; Solid maps Kobalte's.)
 *
 * Measured with the animation SUPPRESSED: mid-flight, `scrollHeight` is the
 * animating height, which would become the animation's own target. Radix
 * suppresses `animationName` for the one read for the same reason.
 */
export function measureCollapsibleHeight(el: HTMLElement, restoreAnimation = true): void {
  const prev = el.style.animationName;
  el.style.animationName = "none";
  const height = el.scrollHeight;
  if (restoreAnimation) el.style.animationName = prev;
  el.style.setProperty("--zen-collapsible-content-height", `${height}px`);
}

/**
 * Re-measure `element()` every time `open` changes, in the render that changes
 * it — after the DOM is updated, before the animation's first frame. Call in an
 * injection context, beside `presence()` for the same element.
 *
 * Content that is open at mount does NOT animate open, as in Radix
 * (`isMountAnimationPrevented`): the suppression from the first measurement is
 * left in place, and only the next toggle lifts it.
 */
export function collapsibleHeight(open: () => boolean, element: () => HTMLElement | null | undefined): void {
  let first = true;
  let original = "";
  afterRenderEffect({
    mixedReadWrite: () => {
      const isOpen = open();
      const el = element();
      if (!el) return;
      if (first) {
        first = false;
        original = el.style.animationName;
        if (isOpen) measureCollapsibleHeight(el, false);
        return;
      }
      // A hidden element has no layout: measured closed, it reads 0 and the
      // keyframe animates to nothing. Presence keeps it un-hidden until the
      // exit ends, so a close measures the real height too.
      if (el.hidden) return;
      measureCollapsibleHeight(el);
      el.style.animationName = original;
    },
  });
}

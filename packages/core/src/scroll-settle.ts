/**
 * When has a programmatic scroll finished? The shared answer for ObjectPage's
 * scroll-spy, which mutes itself while a click flies the scroller past the
 * sections in between and must unmute exactly when the flight is over.
 *
 * It used to be "120 ms with no scroll event", the portable stand-in for
 * `scrollend`. That is a guess about frame timing, and on a loaded main thread
 * it loses: two frames of a smooth scroll can land more than 120 ms apart, the
 * spy unmutes mid-flight, and it reports every section the rest of the
 * animation passes — `onSelectedSectionChange` fires for sections nobody chose.
 * It raced in all five bindings; Angular's test suite caught it once per full
 * run.
 *
 * A scroll is settled when the first of these happens:
 *
 *   1. it ARRIVES — scrollTop is within a pixel of the target (clamped to the
 *      scroller's travel) — and then stops: `scrollend`, or `arrivedMs`
 *      (150 ms) without another scroll event. Arrival alone is not enough:
 *      within a pixel can still be one frame short, and at that pixel the
 *      section above still crosses the anchor line, so the spy reported it and
 *      then the target a frame later (Angular's spec, measured: settled at
 *      1082 of 1083). Once arrived, only that last sub-pixel frame can remain,
 *      so this short wait cannot recreate the mid-flight race.
 *
 *      And then it SNAPS: if it settled within a pixel but not exactly on the
 *      target, scrollTop is set to the target before `onSettle` runs. Chrome
 *      can end a smooth scroll (scrollend and all) at 1082 and move the last
 *      pixel to 1083 some 40 ms later, from the compositor — no wait is long
 *      enough by construction, so the position is made final instead of
 *      waited for. Never after a takeover: the user's position is theirs.
 *   2. `scrollend` fires, where the browser has it. Covers a scroll that stops
 *      short of the target, e.g. one the user cut off.
 *   3. the user takes over — a wheel, a touch drag, or a press on the
 *      scroller's own scrollbar. The browser abandons a smooth scroll for user
 *      input, so the target will never be reached and the spy should follow
 *      the user from now on. Deliberately NOT keydown or a press elsewhere
 *      inside: ObjectPage's anchor bar lives in the scroller, and arrowing
 *      along it or pressing the next anchor is not a scroll. A keyboard scroll
 *      still ends through 2 or 4.
 *   4. nothing has moved for `quietMs` (1 s). Only the last resort now: the
 *      target was unreachable and the browser has no `scrollend` (Safari).
 *
 * Pinned by scripts/check-scroll-settle.ts.
 */

/** What the settle logic needs of a scroller. An HTMLElement satisfies it. */
export interface SettleScroller {
  scrollTop: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
  addEventListener(type: string, fn: (e: { target: unknown }) => void, opts?: AddEventListenerOptions): void;
  removeEventListener(type: string, fn: (e: { target: unknown }) => void): void;
}

export interface SettleOptions {
  /** Last-resort quiet period. Default 1000 ms. */
  quietMs?: number;
  /** Quiet period once arrived, where there is no scrollend. Default 150 ms. */
  arrivedMs?: number;
  /** Injected for tests; default the globals. */
  setTimeout?: (fn: () => void, ms: number) => unknown;
  clearTimeout?: (id: unknown) => void;
}

/** Input that means the user has taken the scroller over. */
export const SCROLL_TAKEOVER_EVENTS = ["wheel", "touchmove", "pointerdown"] as const;

/** The scrollTop a request for `top` will actually come to rest at. */
export const clampScrollTop = (root: Pick<SettleScroller, "scrollHeight" | "clientHeight">, top: number) =>
  Math.max(0, Math.min(top, root.scrollHeight - root.clientHeight));

/** Within a pixel: fractional scroll positions round differently per engine. */
export const arrived = (scrollTop: number, target: number) => Math.abs(scrollTop - target) <= 1;

/**
 * Call `onSettle` once, when the scroll toward `target` is over. Start it
 * BEFORE issuing the scroll, so no event is missed. Returns a cancel function
 * that detaches everything without calling `onSettle` — call it when a newer
 * scroll supersedes this one, or on unmount.
 *
 * If the scroller is already at `target` it settles on the next tick rather
 * than synchronously, so the caller's own bookkeeping after this call runs
 * first either way.
 */
export function settleScroll(
  root: SettleScroller,
  target: number,
  onSettle: () => void,
  opts: SettleOptions = {},
): () => void {
  const quietMs = opts.quietMs ?? 1000;
  const arrivedMs = opts.arrivedMs ?? 150;
  const setT = opts.setTimeout ?? ((fn, ms) => globalThis.setTimeout(fn, ms));
  const clearT = opts.clearTimeout ?? ((id) => globalThis.clearTimeout(id as number));
  const goal = clampScrollTop(root, target);

  let done = false;
  let timer: unknown;
  const detach = () => {
    done = true;
    clearT(timer);
    root.removeEventListener("scroll", onScroll);
    root.removeEventListener("scrollend", finish);
    for (const t of SCROLL_TAKEOVER_EVENTS) root.removeEventListener(t, takeover);
  };
  function takeover(e: { target: unknown }) {
    // A press counts only on the scroller itself — that is its scrollbar.
    // Pressing an anchor inside it is about to start a new jump instead.
    if ((e as { type?: string }).type === "pointerdown" && e.target !== root) return;
    if (done) return;
    detach();
    onSettle();
  }
  function finish() {
    if (done) return;
    detach();
    if (root.scrollTop !== goal && arrived(root.scrollTop, goal)) root.scrollTop = goal;
    onSettle();
  }
  function onScroll() {
    clearT(timer);
    timer = setT(finish, arrived(root.scrollTop, goal) ? arrivedMs : quietMs);
  }

  root.addEventListener("scroll", onScroll, { passive: true });
  root.addEventListener("scrollend", finish);
  for (const t of SCROLL_TAKEOVER_EVENTS) root.addEventListener(t, takeover, { passive: true });
  // Already there: no scroll event will ever come. Otherwise this is the
  // "nothing moved at all" guard, replaced by the first scroll event.
  timer = setT(finish, arrived(root.scrollTop, goal) ? 0 : quietMs);

  return () => {
    if (!done) detach();
  };
}

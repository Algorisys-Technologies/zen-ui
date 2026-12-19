/**
 * Is this scroll event the scroll that focusing a trigger caused, or a real
 * one? The case it exists for: a tooltip opened by keyboard focus.
 *
 * Tabbing to a trigger out of view scrolls it into view, and Radix, Kobalte
 * and the Angular CDK all close a tooltip on any scroll of a container around
 * its trigger, so the first off-screen trigger reached by keyboard closed its
 * own tip at once. Two shapes of that scroll, both measured in Chromium:
 *
 *  - INSTANT (the default): the scroll happens during `focus()`, before the
 *    tooltip opens, but its `scroll` event is dispatched a frame later, after.
 *    `markScroll()` records where every container around the trigger sits at
 *    the open; an event whose target is still exactly there has not moved
 *    since, so it reports the earlier scroll (`scrollIsStale`).
 *  - SMOOTH (`scroll-behavior: smooth` on the scroller, which apps and the
 *    demo site set): `focus()` only starts the scroll. At the open the trigger
 *    is still out of view, and some 40 scroll events follow over ~500 ms, each
 *    a real movement. `watchFocusScroll()` treats every scroll as the focus
 *    scroll until that one has ended (`scrollend`, or 150 ms with no scroll
 *    where the browser has no `scrollend`), then falls back to the mark.
 *
 * Not a time window from the open ("ignore scrolls for 100 ms"): that guesses
 * at frame timing and loses on a loaded main thread. A real scroll after the
 * focus scroll still closes the tip.
 */
/** Where each scroll container around an element sat when the mark was taken. */
export type ScrollMark = ReadonlyMap<EventTarget, readonly [number, number]>;
/**
 * Marks the scroll position of `el` and every ancestor, and of the page (a
 * page scroll's event targets the document). Cheap: one read per ancestor.
 */
export declare const markScroll: (el: Element | null | undefined) => ScrollMark;
/**
 * True when a scroll event's `target` sits exactly where `mark` recorded it:
 * nothing has scrolled since, so the event reports an older scroll. False for
 * a target the mark does not know, or with no mark: those stay real scrolls.
 */
export declare const scrollIsStale: (mark: ScrollMark | null | undefined, target: EventTarget | null) => boolean;
/**
 * Whether `el` is wholly inside the viewport and every clipping ancestor. A
 * trigger that is not, right after it took focus, still has a smooth focus
 * scroll ahead of it.
 */
export declare const inView: (el: Element | null | undefined) => boolean;
/** What `watchFocusScroll()` returns. */
export interface FocusScrollWatch {
    /**
     * True while a scroll event is being dispatched that belongs to the focus
     * scroll. Read it in the close handler: the library's own scroll listener
     * runs after this watch's, inside the same dispatch.
     */
    readonly echo: boolean;
    /** Removes the watch's listeners. Call it when the tip closes. */
    stop(): void;
}
/** The quiet time that ends a smooth focus scroll where there is no `scrollend`. */
export declare const FOCUS_SCROLL_QUIET_MS = 150;
/**
 * Watches the scroll that focusing `trigger` caused. Create it as the tip
 * opens, before the library adds its own scroll listener: listeners on the
 * same target and phase run in the order they were added, so this one marks
 * the event before the library sees it.
 */
export declare const watchFocusScroll: (trigger: Element | null | undefined) => FocusScrollWatch;

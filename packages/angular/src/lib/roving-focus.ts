/**
 * Arrow-key navigation over a set of items — Radix's `RovingFocusGroup`, ported
 * from packages/vanilla/src/lib/roving-focus.ts.
 *
 * A group is ONE tab stop: Tab enters at the active item and Tab again leaves;
 * the arrows move within. Leaving every item at tabindex=0 makes a ten-tab list
 * ten presses deep and is a WCAG 2.1.1 failure.
 *
 * Unlike vanilla's, the options are read on every key, because here they are
 * signals: orientation and direction can change after setup.
 */

export interface RovingFocusOptions {
  /** The navigable items in DOM order. Re-read on every key: they change. */
  items: () => HTMLElement[];
  orientation: () => "horizontal" | "vertical" | "both";
  /** RTL flips Left/Right for horizontal groups, as Radix does. */
  dir?: () => "ltr" | "rtl";
  /** Wrap from last to first. */
  loop?: () => boolean;
  /** Called when an item is reached by keyboard. Tabs selects on it. */
  onFocus?: (el: HTMLElement, index: number) => void;
}

/** Wires arrows / Home / End on `root` and keeps the single tab stop. Returns a cleanup. */
export function rovingFocus(root: HTMLElement, opts: RovingFocusOptions): { cleanup: () => void; sync: (active: HTMLElement | null) => void } {
  const setTabStop = (active: HTMLElement | null) => {
    const items = opts.items();
    const stop = active && items.includes(active) ? active : items[0] ?? null;
    for (const item of items) item.tabIndex = item === stop ? 0 : -1;
  };

  const focusAt = (index: number) => {
    const items = opts.items();
    if (items.length === 0) return;
    const loop = opts.loop?.() ?? true;
    const i = loop ? (index + items.length) % items.length : Math.min(Math.max(index, 0), items.length - 1);
    const target = items[i]!;
    setTabStop(target);
    target.focus();
    opts.onFocus?.(target, i);
  };

  const onKeydown = (e: KeyboardEvent) => {
    const items = opts.items();
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (current === -1) return;
    const orientation = opts.orientation();
    const rtl = opts.dir?.() === "rtl";
    const left = rtl ? "next" : "prev";
    const right = rtl ? "prev" : "next";
    const horizontal = orientation !== "vertical";
    const vertical = orientation !== "horizontal";
    let move: "prev" | "next" | "first" | "last" | null = null;
    if (horizontal && e.key === "ArrowLeft") move = left;
    else if (horizontal && e.key === "ArrowRight") move = right;
    else if (vertical && e.key === "ArrowUp") move = "prev";
    else if (vertical && e.key === "ArrowDown") move = "next";
    else if (e.key === "Home") move = "first";
    else if (e.key === "End") move = "last";
    if (!move) return;
    e.preventDefault();
    focusAt(move === "first" ? 0 : move === "last" ? items.length - 1 : current + (move === "next" ? 1 : -1));
  };

  // A click moves the tab stop too, or Tab returns to whichever item held it at
  // mount: click tab 3, tab away, tab back, land on tab 1.
  const onFocusIn = (e: FocusEvent) => {
    const target = e.target as HTMLElement;
    if (opts.items().includes(target)) setTabStop(target);
  };

  root.addEventListener("keydown", onKeydown);
  root.addEventListener("focusin", onFocusIn);
  return {
    cleanup: () => {
      root.removeEventListener("keydown", onKeydown);
      root.removeEventListener("focusin", onFocusIn);
    },
    sync: setTabStop,
  };
}

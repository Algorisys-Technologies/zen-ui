/**
 * Scroll-mark contract.
 *
 *   bun run check:scroll-mark
 *
 * A tooltip opened by keyboard focus closed itself on the scroll that focus
 * caused. Instant: the scroll happens during focus(), its event arrives a
 * frame after the tooltip opens. Smooth: focus() starts a scroll that runs on
 * for ~40 events. The helpers tell both apart from a real scroll; the rule is
 * position and scroll-end, not time. Fake nodes and a fake window, no browser.
 */
import {
  FOCUS_SCROLL_QUIET_MS,
  inView,
  markScroll,
  scrollIsStale,
  watchFocusScroll,
} from "../packages/core/src/scroll-mark";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `  got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Rect = { top: number; left: number; bottom: number; right: number };
type Listener = (e: Event) => void;
const makeView = (scrollend: boolean) => {
  const listeners: Record<string, Listener[]> = {};
  const view: Record<string, unknown> = {
    scrollX: 0,
    scrollY: 0,
    innerWidth: 1000,
    innerHeight: 600,
    getComputedStyle: (n: { overflow?: string }) => ({ overflowX: n.overflow ?? "visible", overflowY: n.overflow ?? "visible" }),
    addEventListener: (type: string, fn: Listener) => (listeners[type] ??= []).push(fn),
    removeEventListener: (type: string, fn: Listener) => (listeners[type] = (listeners[type] ?? []).filter((l) => l !== fn)),
  };
  if (scrollend) view.onscrollend = null;
  /** Dispatches like a browser: every listener in order, the flag read by the LAST one. */
  const dispatch = (type: string, target: unknown, last?: () => void) => {
    for (const l of listeners[type] ?? []) l({ target } as unknown as Event);
    last?.();
  };
  return { view, listeners, dispatch };
};
const makeDom = (scrollend = true) => {
  const { view, listeners, dispatch } = makeView(scrollend);
  const doc = { defaultView: view } as unknown as Document;
  let rect: Rect = { top: 100, left: 10, bottom: 130, right: 110 };
  const html = { parentElement: null, ownerDocument: doc, scrollLeft: 0, scrollTop: 0, getBoundingClientRect: () => ({ top: 0, left: 0, bottom: 600, right: 1000 }) };
  const pane = { parentElement: html, ownerDocument: doc, scrollLeft: 0, scrollTop: 0, overflow: "auto", getBoundingClientRect: () => ({ top: 50, left: 0, bottom: 250, right: 300 }) };
  const trigger = { parentElement: pane, ownerDocument: doc, scrollLeft: 0, scrollTop: 0, getBoundingClientRect: () => rect };
  return {
    view: view as { scrollX: number; scrollY: number },
    listeners,
    dispatch,
    doc,
    pane,
    trigger: trigger as unknown as Element,
    setRect: (r: Rect) => (rect = r),
  };
};

console.log("  -- markScroll / scrollIsStale (instant focus scroll)");
{
  const { view, doc, pane, trigger } = makeDom();
  pane.scrollTop = 120;
  view.scrollY = 400;
  const mark = markScroll(trigger);
  t(mark.size, 4, "marks the trigger, each ancestor, and the page");
  t(scrollIsStale(mark, doc), true, "page has not moved since the open: the event is the focus scroll's echo");
  t(scrollIsStale(mark, pane as unknown as Element), true, "nor has the pane: echo");
  pane.scrollTop = 160;
  t(scrollIsStale(mark, pane as unknown as Element), false, "the pane scrolled after the open: a real scroll");
  view.scrollY = 401;
  t(scrollIsStale(mark, doc), false, "the page moved one pixel: real");
  t(scrollIsStale(mark, { scrollLeft: 0, scrollTop: 0 } as unknown as Element), false, "a scroller the mark does not know is real");
  t(scrollIsStale(null, doc), false, "no mark: every scroll is real");
  t(scrollIsStale(mark, null), false, "no target: real");
  t(markScroll(null).size, 0, "no element: an empty mark");
  const noView = { defaultView: null } as unknown as Document;
  t(scrollIsStale(new Map([[noView, [0, 0] as const]]), noView), false, "a document with no window has no position: real");
}

console.log("  -- inView");
{
  const { trigger, setRect } = makeDom();
  t(inView(trigger), true, "inside the viewport and its scrolling pane");
  setRect({ top: 240, left: 10, bottom: 270, right: 110 });
  t(inView(trigger), false, "below the pane's bottom edge: out of view, though the page shows it");
  setRect({ top: 590, left: 10, bottom: 620, right: 110 });
  t(inView(trigger), false, "past the viewport");
  t(inView(null), true, "no element: nothing to scroll to");
}

console.log("  -- watchFocusScroll: instant");
{
  const { dispatch, pane, trigger, listeners } = makeDom();
  const w = watchFocusScroll(trigger);
  let seen: boolean | null = null;
  dispatch("scroll", pane, () => (seen = w.echo));
  t(seen, true, "the echo of the scroll focus made reads as the focus scroll");
  await sleep(1);
  t(w.echo, false, "…and the flag clears after the dispatch");
  pane.scrollTop = 30;
  dispatch("scroll", pane, () => (seen = w.echo));
  t(seen, false, "a scroll that moved the pane after the open is real");
  w.stop();
  t((listeners.scroll ?? []).length + (listeners.scrollend ?? []).length, 0, "stop() removes its listeners");
}

console.log("  -- watchFocusScroll: smooth");
for (const scrollend of [true, false]) {
  const { dispatch, pane, trigger, setRect } = makeDom(scrollend);
  setRect({ top: 300, left: 10, bottom: 330, right: 110 }); // below the pane: the scroll is still to come
  const w = watchFocusScroll(trigger);
  const reads: boolean[] = [];
  for (let i = 1; i <= 5; i++) {
    pane.scrollTop = i * 20; // each frame of the animation is a real movement
    dispatch("scroll", pane, () => reads.push(w.echo));
  }
  const how = scrollend ? "scrollend" : `${FOCUS_SCROLL_QUIET_MS} ms of quiet`;
  t(reads, [true, true, true, true, true], `every frame of the smooth focus scroll is the focus scroll (${how})`);
  setRect({ top: 100, left: 10, bottom: 130, right: 110 });
  if (scrollend) dispatch("scrollend", pane);
  else await sleep(FOCUS_SCROLL_QUIET_MS + 30);
  let seen: boolean | null = null;
  dispatch("scroll", pane, () => (seen = w.echo));
  t(seen, true, `after ${how}, a late echo at the resting place still reads as the focus scroll`);
  await sleep(1);
  pane.scrollTop = 140;
  dispatch("scroll", pane, () => (seen = w.echo));
  t(seen, false, `after ${how}, the user's own scroll is real: the tip closes`);
  w.stop();
}

{
  const w = watchFocusScroll(null);
  t([w.echo, typeof w.stop], [false, "function"], "no trigger: a watch that never calls anything an echo");
}

console.log(f ? `\n${f} of ${n} FAILED` : `\nall passed — ${n} checks`);
process.exit(f ? 1 : 0);

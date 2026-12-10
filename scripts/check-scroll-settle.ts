/**
 * Scroll-settle contract.
 *
 *   bun run check:scroll-settle
 *
 * ObjectPage mutes its scroll-spy while a click scrolls past the sections in
 * between, and must unmute exactly when the scroll is over. The old rule —
 * "120 ms without a scroll event" — raced on a loaded thread: frames of a
 * smooth scroll arrived further apart than that, the spy unmuted mid-flight,
 * and reported sections nobody chose. The "slow frames" case below is that
 * race, run against both the old rule and the new one, so the check proves it
 * would have caught it.
 *
 * Driven by a fake scroller and a fake clock, so it runs with no browser.
 */
import {
  settleScroll,
  clampScrollTop,
  arrived,
  SCROLL_TAKEOVER_EVENTS,
  type SettleScroller,
} from "../packages/core/src/scroll-settle";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(
    `  ${ok ? "ok  " : "FAIL"} ${name.padEnd(62)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`,
  );
};

/** A clock you advance by hand. */
function clock() {
  let now = 0;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimeout: (fn: () => void, ms: number) => {
      const id = ++seq;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeout: (id: unknown) => void timers.delete(id as number),
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, v]) => v.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = end;
    },
    pending: () => timers.size,
  };
}

/** A scroller that records listeners and can fire events. */
function scroller(opts: { scrollTop?: number; scrollHeight?: number; clientHeight?: number } = {}) {
  type Fn = (e: { target: unknown }) => void;
  const ls = new Map<string, Set<Fn>>();
  const s: SettleScroller & { fire(type: string, target?: unknown): void; listeners(): number; moveTo(top: number): void } = {
    scrollTop: opts.scrollTop ?? 0,
    scrollHeight: opts.scrollHeight ?? 3000,
    clientHeight: opts.clientHeight ?? 500,
    addEventListener(type, fn) {
      if (!ls.has(type)) ls.set(type, new Set());
      ls.get(type)!.add(fn);
    },
    removeEventListener(type, fn) {
      ls.get(type)?.delete(fn);
    },
    fire(type, target) {
      const e = { type, target: target ?? s };
      for (const fn of [...(ls.get(type) ?? [])]) fn(e);
    },
    listeners: () => [...ls.values()].reduce((a, v) => a + v.size, 0),
    moveTo(top) {
      s.scrollTop = top;
      s.fire("scroll");
    },
  };
  return s;
}

/** A smooth scroll from 0 to `to` in `steps` frames, `gap` ms apart. */
function animate(s: ReturnType<typeof scroller>, c: ReturnType<typeof clock>, to: number, steps: number, gap: number, after?: () => void) {
  for (let i = 1; i <= steps; i++) {
    c.advance(gap);
    s.moveTo(Math.round((to * i) / steps));
    after?.();
  }
}

/** The rule this module replaced, kept here only to prove the check sees the race. */
function oldRule(root: SettleScroller, onSettle: () => void, c: ReturnType<typeof clock>) {
  let timer: unknown;
  const release = () => {
    root.removeEventListener("scroll", onScroll);
    c.clearTimeout(timer);
    onSettle();
  };
  const onScroll = () => {
    c.clearTimeout(timer);
    timer = c.setTimeout(release, 120);
  };
  root.addEventListener("scroll", onScroll);
  timer = c.setTimeout(release, 1000);
}

console.log("clamp + arrived");
{
  const r = { scrollHeight: 3000, clientHeight: 500 };
  t(clampScrollTop(r, 1200), 1200, "inside travel: unchanged");
  t(clampScrollTop(r, 9999), 2500, "past the end: the end of travel");
  t(clampScrollTop(r, -40), 0, "negative: 0");
  t(clampScrollTop({ scrollHeight: 300, clientHeight: 500 }, 100), 0, "no travel at all: 0");
  t([arrived(1199.5, 1200), arrived(1201, 1200), arrived(1198.9, 1200)], [true, true, false], "within one pixel");
}

console.log("arrival settles");
{
  const c = clock();
  const s = scroller();
  let settled = 0;
  settleScroll(s, 1200, () => settled++, c);
  animate(s, c, 1200, 10, 16, () => {});
  t(settled, 0, "arrival alone does not settle: the scroll may have a frame left");
  c.advance(150);
  t(settled, 1, "a normal smooth scroll settles once, 150 ms after arriving");
  t(s.listeners(), 0, "and detaches every listener");
  t(c.pending(), 0, "and leaves no timer");
  s.moveTo(400);
  t(settled, 1, "a later scroll does not settle it again");
}

console.log("slow frames — the race");
{
  // 10 frames, 200 ms apart: a busy main thread.
  const c = clock();
  const s = scroller();
  const settledAt: number[] = [];
  let frame = 0;
  oldRule(s, () => settledAt.push(frame), c);
  animate(s, c, 1200, 10, 200, () => frame++);
  t(settledAt[0] !== undefined && settledAt[0] < 10, true, "the OLD 120 ms rule released mid-flight (the bug)");

  const c2 = clock();
  const s2 = scroller();
  const at2: number[] = [];
  settleScroll(s2, 1200, () => at2.push(s2.scrollTop), c2);
  animate(s2, c2, 1200, 10, 200);
  c2.advance(150);
  t(at2, [1200], "the new rule waits for arrival: settles at the target, once");

  // Even a 900 ms stall mid-flight does not release early.
  const c3 = clock();
  const s3 = scroller();
  let early = false;
  let done3 = false;
  settleScroll(s3, 1000, () => (done3 = true), c3);
  c3.advance(16);
  s3.moveTo(300);
  c3.advance(900);
  early = done3;
  s3.moveTo(1000);
  c3.advance(150);
  t([early, done3], [false, true], "a 900 ms stall mid-flight: still muted, then settles");
}

console.log("arrived, one sub-pixel frame left — Angular's spec, measured");
{
  // Settled at 1082 of 1083: at that pixel the section above still crossed the
  // anchor line, so the spy reported it, then the target one frame later.
  const c = clock();
  const s = scroller();
  const at: number[] = [];
  settleScroll(s, 1083, () => at.push(s.scrollTop), c);
  animate(s, c, 1082, 8, 16);
  t(at, [], "within a pixel, still moving: not settled");
  c.advance(16);
  s.moveTo(1083);
  c.advance(150);
  t(at, [1083], "settles at the final position, not the frame before it");

  const c2 = clock();
  const s2 = scroller();
  const at2: number[] = [];
  settleScroll(s2, 1083, () => at2.push(s2.scrollTop), c2);
  animate(s2, c2, 1082, 8, 16);
  c2.advance(16);
  s2.moveTo(1083);
  s2.fire("scrollend");
  t(at2, [1083], "or at once on scrollend, where the browser has it");
}

console.log("settled a pixel short: snapped to the target (Chrome, measured)");
{
  // scrollend at 1082 of 1083, the last pixel arriving ~40 ms later on its own.
  const c = clock();
  const s = scroller();
  const at: number[] = [];
  settleScroll(s, 1083, () => at.push(s.scrollTop), c);
  animate(s, c, 1082, 8, 16);
  s.fire("scrollend");
  t(at, [1083], "scrollend a pixel short: snapped to 1083 before onSettle");

  const c2 = clock();
  const s2 = scroller();
  const at2: number[] = [];
  settleScroll(s2, 1083, () => at2.push(s2.scrollTop), c2);
  animate(s2, c2, 1082, 8, 16);
  c2.advance(150);
  t(at2, [1083], "quiet a pixel short (no scrollend): snapped too");

  const c3 = clock();
  const s3 = scroller();
  const at3: number[] = [];
  settleScroll(s3, 1083, () => at3.push(s3.scrollTop), c3);
  animate(s3, c3, 1082, 8, 16);
  s3.fire("wheel");
  t(at3, [1082], "a takeover a pixel short is NOT snapped: the user's position stands");

  const c4 = clock();
  const s4 = scroller();
  const at4: number[] = [];
  settleScroll(s4, 1200, () => at4.push(s4.scrollTop), c4);
  animate(s4, c4, 600, 5, 16);
  s4.fire("scrollend");
  t(at4, [600], "stopped well short: not snapped (that is not arrival)");
}

console.log("target past the end of travel");
{
  const c = clock();
  const s = scroller({ scrollHeight: 1500, clientHeight: 500 });
  let settled = 0;
  settleScroll(s, 1400, () => settled++, c);
  animate(s, c, 1000, 5, 16);
  c.advance(150);
  t(settled, 1, "settles at the clamped end (1000), not the unreachable 1400");
}

console.log("already there");
{
  const c = clock();
  const s = scroller({ scrollTop: 800 });
  let settled = 0;
  settleScroll(s, 800, () => settled++, c);
  t(settled, 0, "not synchronously");
  c.advance(0);
  t(settled, 1, "on the next tick");
  t(s.listeners(), 0, "detached");
}

console.log("nothing moves (unreachable, no scrollend)");
{
  const c = clock();
  const s = scroller();
  let settled = 0;
  settleScroll(s, 1200, () => settled++, c);
  c.advance(999);
  t(settled, 0, "still muted at 999 ms");
  c.advance(1);
  t(settled, 1, "released at 1 s");
}

console.log("stops short, no scrollend (Safari): last-resort quiet");
{
  const c = clock();
  const s = scroller();
  let settled = 0;
  settleScroll(s, 1200, () => settled++, c);
  animate(s, c, 600, 5, 16);
  c.advance(999);
  t(settled, 0, "1 s after the last frame, not before");
  c.advance(1);
  t(settled, 1, "then released");
}

console.log("scrollend");
{
  const c = clock();
  const s = scroller();
  let settled = 0;
  settleScroll(s, 1200, () => settled++, c);
  animate(s, c, 600, 5, 16);
  s.fire("scrollend");
  t(settled, 1, "settles on scrollend even short of the target");
  s.fire("scrollend");
  t(settled, 1, "once");
}

console.log("user takeover");
for (const ev of SCROLL_TAKEOVER_EVENTS) {
  const c = clock();
  const s = scroller();
  let settled = 0;
  settleScroll(s, 1200, () => settled++, c);
  animate(s, c, 300, 3, 16);
  s.fire(ev);
  t([settled, s.listeners(), c.pending()], [1, 0, 0], `${ev} on the scroller releases at once and cleans up`);
}
{
  // ObjectPage's anchor bar lives INSIDE the scroller: pressing an anchor, or a
  // key while focus is in the bar, must not unmute the spy mid-flight.
  const c = clock();
  const s = scroller();
  const anchorButton = {};
  let settled = 0;
  settleScroll(s, 1200, () => settled++, c);
  animate(s, c, 300, 3, 16);
  s.fire("pointerdown", anchorButton);
  s.fire("keydown", anchorButton);
  t(settled, 0, "a press on an element inside, or a keydown: still muted");
  animate(s, c, 1200, 3, 16);
  c.advance(150);
  t(settled, 1, "and it still settles on arrival");
}

console.log("cancel (superseded by a newer scroll, or unmount)");
{
  const c = clock();
  const s = scroller();
  let first = 0;
  let second = 0;
  const cancel = settleScroll(s, 1200, () => first++, c);
  animate(s, c, 400, 3, 16);
  cancel();
  t([s.listeners(), c.pending()], [0, 0], "cancel detaches everything");
  settleScroll(s, 2000, () => second++, c);
  animate(s, c, 1200, 3, 16);
  t(first, 0, "the cancelled scroll never settles — not even passing its old target");
  c.advance(5000);
  t(second, 1, "the newer one settles on its own terms");
  cancel();
  t(first, 0, "cancel after the fact is a no-op");
}

console.log(`\n${n} assertions, ${f} failed`);
if (n === 0 || f) process.exit(1);

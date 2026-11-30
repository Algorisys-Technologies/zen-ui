/**
 * The pointer half of EventCalendar's editing: dragging an event to move it,
 * dragging its end to resize it, and dragging across empty time to select a
 * slot. Plain DOM, so every binding wires the same gesture instead of
 * re-deriving one (they would drift on the threshold, the snapping and the
 * click that follows a drag, and none of those drifts throws).
 *
 * It PROPOSES. `onPreview` is called with the span the gesture would produce
 * while it runs, and `onCommit` once on release. Nothing here touches an event:
 * the binding draws the preview and hands the commit to the caller, who decides
 * whether anything moves.
 *
 * Hit-testing goes through the DOM, not through stored geometry. A time column
 * is any element with `data-cal-col="YYYY-MM-DD"`, a day cell any element with
 * `data-cal-cell="YYYY-MM-DD"`. Reading the element under the pointer on every
 * move makes RTL, page scroll, the grid's own scroll and a resize during the
 * drag all correct for free; measuring once at pointerdown gets all four wrong.
 * The binding must keep its preview ghost `pointer-events: none`, or the ghost
 * becomes the element under the pointer.
 *
 * TOUCH starts on a long press: hold still for LONG_PRESS_MS and the gesture
 * begins; move first and it is a scroll, which is what a finger on a calendar
 * usually means. Once it has begun, a non-passive touchmove listener stops the
 * page from panning for that gesture only, and the long-press context menu is
 * suppressed. A tap is unchanged: it selects a slot or opens an event.
 */
import {
  calendarDayDiff,
  calendarDayStart,
  minutesToDate,
  moveSpan,
  normalizeAllDay,
  resizeSpan,
  sameTimeDaysLater,
  snapMinutes,
  wallMinutes,
  type CalendarProposedSpan,
  type CalendarSpanInput,
} from "./event-calendar";

export type CalendarGestureKind = "move" | "resize" | "select";
export type CalendarGestureSurface = "time" | "day";

export interface CalendarGestureOptions {
  /** The pointerdown that starts it. Ignored unless it is the primary button. */
  event: PointerEvent;
  /**
   * The element that was pressed, which takes pointer capture. Default: the
   * event's currentTarget. React must pass it: its synthetic event's native
   * currentTarget is React's root, not the element.
   */
  target?: Element;
  /** Hit-testing is limited to this element, so two calendars on a page cannot steal each other's drags. */
  root: HTMLElement;
  kind: CalendarGestureKind;
  /** "time": columns with minutes (`data-cal-col`). "day": whole days (`data-cal-cell`). */
  surface: CalendarGestureSurface;
  /** The event being moved or resized. Not used for "select". */
  span?: CalendarSpanInput;
  /** Minutes to snap to on a time surface. */
  snap: number;
  /** Length of the slot a plain click selects on a time surface. */
  newEventMinutes: number;
  /** Scrolled while the pointer is near its top or bottom edge. */
  scroller?: HTMLElement | null;
  onPreview: (span: CalendarProposedSpan | null) => void;
  onCommit: (span: CalendarProposedSpan) => void;
  /** A press and release that never moved past the threshold. */
  onClick?: (span: CalendarProposedSpan | null) => void;
}

/** Below this a press is a click. Without it every click proposes a one-minute move. */
const DRAG_THRESHOLD_PX = 3;
/** How long a finger must rest before a touch becomes a drag. */
export const LONG_PRESS_MS = 450;
/** How far a finger may drift during the press and still be "resting". */
const TOUCH_SLOP_PX = 8;
/** Distance from the scroller's edge at which auto-scroll starts, and its top speed. */
const EDGE_PX = 40;
const MAX_SCROLL_PX = 14;

const KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "2026-07-21", the value of `data-cal-col` / `data-cal-cell`. */
export function calendarDayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseCalendarDayKey(key: string): Date | null {
  const m = KEY.exec(key);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

interface Hit {
  el: HTMLElement;
  day: Date;
  /** Wall-clock minutes under the pointer, on a time surface. */
  minutes: number;
}

const attributeFor = (surface: CalendarGestureSurface) => (surface === "time" ? "data-cal-col" : "data-cal-cell");

function hitTest(root: HTMLElement, surface: CalendarGestureSurface, x: number, y: number): Hit | null {
  const attr = attributeFor(surface);
  const doc = root.ownerDocument;
  /* elementsFromPoint, not elementFromPoint: the event being dragged is under
     the pointer the whole time and is not a column. Through the root node, so a
     calendar inside a shadow root hit-tests its own tree. */
  const scope = (root.getRootNode() as Document | ShadowRoot).elementsFromPoint
    ? (root.getRootNode() as Document | ShadowRoot)
    : doc;
  for (const node of scope.elementsFromPoint(x, y)) {
    const el = (node as HTMLElement).closest?.(`[${attr}]`) as HTMLElement | null;
    if (!el || !root.contains(el)) continue;
    const day = parseCalendarDayKey(el.getAttribute(attr) ?? "");
    if (!day) continue;
    return { el, day, minutes: minutesIn(el, y) };
  }
  return null;
}

function minutesIn(column: HTMLElement, y: number): number {
  const rect = column.getBoundingClientRect();
  if (rect.height <= 0) return 0;
  return Math.min(1440, Math.max(0, ((y - rect.top) / rect.height) * 1440));
}

const floorTo = (minutes: number, step: number) => (step > 0 ? Math.floor(minutes / step) * step : minutes);

/** Start a gesture from a pointerdown. Returns false when it did not start (wrong button, nothing under the pointer). */
export function startCalendarGesture(options: CalendarGestureOptions): boolean {
  const { event, root, kind, surface, span, snap, scroller } = options;
  if (event.button !== 0 || !event.isPrimary) return false;
  if ((kind === "move" || kind === "resize") && !span) return false;
  const origin = hitTest(root, surface, event.clientX, event.clientY);
  if (!origin) return false;

  const target = options.target ?? (event.currentTarget instanceof Element ? event.currentTarget : (event.target as Element));
  const pointerId = event.pointerId;
  try {
    target.setPointerCapture(pointerId);
  } catch {
    /* A synthetic event with no active pointer cannot be captured. The
       listeners are on window, so the gesture still runs. */
  }
  // Mouse only: stops text selection and the native drag image. A touch
  // pointerdown is left alone so the page can still pan.
  if (event.pointerType === "mouse") event.preventDefault();

  const originX = event.clientX;
  const originY = event.clientY;
  let lastX = originX;
  let lastY = originY;
  let moved = false;
  let preview: CalendarProposedSpan | null = null;
  let frame = 0;

  const instantAt = (hit: Hit) => minutesToDate(hit.day, hit.minutes);
  const grabOffset = span && surface === "time" ? instantAt(origin).getTime() - span.start.getTime() : 0;

  const clickSpan = (): CalendarProposedSpan | null => {
    if (kind !== "select") return null;
    if (surface === "day") return { start: origin.day, end: sameTimeDaysLater(origin.day, 1), allDay: true };
    const from = floorTo(origin.minutes, snap);
    return {
      start: minutesToDate(origin.day, from),
      end: minutesToDate(origin.day, Math.min(1440, from + options.newEventMinutes)),
      allDay: false,
    };
  };

  const compute = (): CalendarProposedSpan | null => {
    if (surface === "time" && kind === "select") {
      // Locked to the column it started in: a selection is one day's time.
      const minutes = minutesIn(origin.el, lastY);
      const a = floorTo(origin.minutes, snap);
      const b = floorTo(Math.min(minutes, 1440 - snap), snap);
      return {
        start: minutesToDate(origin.day, Math.min(a, b)),
        end: minutesToDate(origin.day, Math.min(1440, Math.max(a, b) + snap)),
        allDay: false,
      };
    }
    const hit = hitTest(root, surface, lastX, lastY);
    if (!hit) return preview;
    if (surface === "day") {
      if (kind === "select") {
        const [a, b] = origin.day <= hit.day ? [origin.day, hit.day] : [hit.day, origin.day];
        return { start: a, end: sameTimeDaysLater(b, 1), allDay: true };
      }
      const allDay = Boolean(span!.allDay);
      if (kind === "resize") {
        const days = normalizeAllDay(span!);
        const end = sameTimeDaysLater(hit.day, 1);
        return { start: days.start, end: end > days.start ? end : sameTimeDaysLater(days.start, 1), allDay };
      }
      const delta = calendarDayDiff(origin.day, hit.day);
      return { ...moveSpan(span!, sameTimeDaysLater(span!.start, delta)), allDay };
    }
    if (kind === "resize") {
      const end = minutesToDate(hit.day, snapMinutes(hit.minutes, snap));
      return { ...resizeSpan(span!, end, snap), allDay: false };
    }
    const candidate = new Date(instantAt(hit).getTime() - grabOffset);
    const day = calendarDayStart(candidate);
    const start = minutesToDate(day, snapMinutes(wallMinutes(candidate), snap));
    return { ...moveSpan({ ...span!, allDay: false }, start), allDay: false };
  };

  const same = (a: CalendarProposedSpan | null, b: CalendarProposedSpan | null) =>
    a === b || (!!a && !!b && a.start.getTime() === b.start.getTime() && a.end.getTime() === b.end.getTime() && a.allDay === b.allDay);

  const refresh = () => {
    const next = compute();
    if (!same(next, preview)) {
      preview = next;
      options.onPreview(preview);
    }
  };

  /* One frame drives both the preview and the auto-scroll, so a burst of
     pointermoves costs one layout read per frame, not one each. */
  const tick = () => {
    frame = 0;
    if (!moved) return;
    let scrolled = false;
    if (scroller && surface === "time") {
      const rect = scroller.getBoundingClientRect();
      const up = rect.top + EDGE_PX - lastY;
      const down = lastY - (rect.bottom - EDGE_PX);
      const step = up > 0 ? -Math.ceil((Math.min(up, EDGE_PX) / EDGE_PX) * MAX_SCROLL_PX) : down > 0 ? Math.ceil((Math.min(down, EDGE_PX) / EDGE_PX) * MAX_SCROLL_PX) : 0;
      if (step !== 0) {
        const before = scroller.scrollTop;
        scroller.scrollTop = before + step;
        scrolled = scroller.scrollTop !== before;
      }
    }
    refresh();
    if (scrolled) frame = requestAnimationFrame(tick);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  /* Escape abandons the drag but the button is still held. The gesture keeps
     listening until the release, so that release can be swallowed rather than
     arriving as a click that opens the event the user just backed out of. */
  let cancelled = false;

  /* Touch: armed by a long press. Until then the browser owns the touch and
     may scroll; a move past the slop gives it up for good. */
  const touch = event.pointerType === "touch";
  let armed = !touch;
  let pressTimer = 0;
  const blockScroll = (e: TouchEvent) => {
    if (e.cancelable) e.preventDefault();
  };
  const blockMenu = (e: Event) => e.preventDefault();
  if (touch) {
    window.addEventListener("contextmenu", blockMenu, true);
    pressTimer = window.setTimeout(() => {
      pressTimer = 0;
      armed = true;
      moved = true;
      window.addEventListener("touchmove", blockScroll, { capture: true, passive: false });
      // The preview appears at once, so the finger knows the hold registered.
      refresh();
    }, LONG_PRESS_MS);
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== pointerId || cancelled) return;
    lastX = e.clientX;
    lastY = e.clientY;
    if (!armed) {
      // Moved before the long press: a scroll. Let the browser have it.
      if (Math.hypot(lastX - originX, lastY - originY) > TOUCH_SLOP_PX) finish(false);
      return;
    }
    if (!moved && Math.hypot(lastX - originX, lastY - originY) > DRAG_THRESHOLD_PX) moved = true;
    if (moved) schedule();
  };

  const swallowClick = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const clearPreview = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (preview) options.onPreview(null);
    preview = null;
  };

  const finish = (commit: boolean) => {
    if (pressTimer) window.clearTimeout(pressTimer);
    pressTimer = 0;
    window.removeEventListener("touchmove", blockScroll, true);
    window.removeEventListener("contextmenu", blockMenu, true);
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onCancel, true);
    window.removeEventListener("keydown", onKey, true);
    try {
      if (target.isConnected && target.hasPointerCapture?.(pointerId)) target.releasePointerCapture(pointerId);
    } catch {
      /* already released */
    }
    if (moved || cancelled) {
      // The release after a drag (or an abandoned press) still fires a click.
      // It is the end of the gesture, not a request to open the event.
      window.addEventListener("click", swallowClick, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallowClick, { capture: true }), 0);
    }
    const result = preview;
    clearPreview();
    if (!commit || cancelled) return;
    if (!moved) {
      options.onClick?.(clickSpan());
      return;
    }
    if (result) options.onCommit(result);
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    lastX = e.clientX;
    lastY = e.clientY;
    if (moved && !cancelled) refresh();
    finish(true);
  };
  const onCancel = (e: PointerEvent) => {
    if (e.pointerId === pointerId) finish(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    cancelled = true;
    window.removeEventListener("keydown", onKey, true);
    clearPreview();
  };

  /* On WINDOW, in the capture phase, not on the pressed element. The element
     can be replaced mid-drag (the caller's events changed: a live feed, a task
     ticked elsewhere), and a removed element receives nothing more, not even
     lostpointercapture. Listening there left a ghost on screen and an Escape
     handler swallowing keys for the rest of the page's life. Captured events
     still pass through window, so the capture above changes nothing here. */
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  window.addEventListener("keydown", onKey, true);
  return true;
}

/**
 * Put focus back on an event after the caller re-rendered it. `part` is the
 * control inside the event that had focus: its button, or a task's checkbox.
 *
 * It checks WHICH event holds focus, not just that something in the calendar
 * does: list items update in place, so after a move the focused element can be
 * showing a different event. It retries for a few frames because a caller may
 * pass the new `events` back a little later than the same tick.
 */
export function refocusCalendarEvent(
  root: HTMLElement | undefined,
  id: string,
  part: "main" | "checkbox" = "main",
): void {
  const selector = `[data-cal-event="${CSS.escape(id)}"] ${part === "main" ? "[data-cal-event-main]" : '[role="checkbox"]'}`;
  let tries = 0;
  const attempt = () => {
    if (!root) return;
    const active = root.ownerDocument.activeElement as HTMLElement | null;
    const target = root.querySelector<HTMLElement>(selector);
    if (target && active === target) return;
    // Someone moved focus elsewhere on purpose (out of the calendar): leave it.
    if (active && active !== root.ownerDocument.body && !root.contains(active)) return;
    if (target) {
      // A checkbox did not move, so scrolling to it would only yank the grid;
      // a moved event may be off screen, so that one scrolls into view.
      target.focus({ preventScroll: part === "checkbox" });
      return;
    }
    if (++tries < 6) requestAnimationFrame(attempt);
  };
  requestAnimationFrame(attempt);
}

/**
 * The pointer half of PlanningCalendar's editing: drag an appointment along its
 * row to reschedule it, and (when the caller allows it) onto another row.
 * Plain DOM, so every binding wires the same gesture instead of re-deriving one.
 *
 * EventCalendar's gesture (event-calendar-gesture.ts) is the model and shares
 * its rules, but not its geometry: there, time runs DOWN a day column; here it
 * runs ACROSS a resource row, and the row itself is part of the answer.
 *
 * It PROPOSES. `onPreview` gets the move the gesture would make while it runs,
 * `onCommit` gets it once on release, and nothing here touches an appointment.
 *
 * Hit-testing goes through the DOM on every move: a row's time lane is any
 * element with `data-plan-lane="<row id>"`. Reading the element under the
 * pointer makes RTL, page scroll, the grid's own scroll and a resize during the
 * drag all correct for free. The binding must keep its preview ghost
 * `pointer-events: none`, or the ghost becomes the element under the pointer.
 *
 * Touch starts on a long press, as in EventCalendar: move first and it is a
 * scroll. Escape abandons the drag; the release after it is swallowed so it
 * does not arrive as a click that opens the appointment.
 */
import { LONG_PRESS_MS } from "./event-calendar-gesture";
import {
  planningPointerMove,
  planningTimeAt,
  type PlanningAppointmentInput,
  type PlanningRange,
  type PlanningView,
} from "./planning";

export interface PlanningProposedMove {
  start: Date;
  end: Date;
  /** The row it would land in: the one it started in unless row changes are allowed. */
  rowId: string;
}

export interface PlanningGestureOptions {
  /** The pointerdown that starts it. Ignored unless it is the primary button. */
  event: PointerEvent;
  /** The pressed element, which takes pointer capture. Default: the event's currentTarget. */
  target?: Element;
  /** Hit-testing is limited to this element, so two calendars cannot steal each other's drags. */
  root: HTMLElement;
  /** What the time lanes draw, start edge to end edge (planningAxis). */
  axis: PlanningRange;
  view: PlanningView;
  /** Minutes a day-view move snaps to. */
  snapMinutes: number;
  appointment: PlanningAppointmentInput;
  /** The row the appointment is in. */
  rowId: string;
  /** Whether the drag may land in another row. */
  allowRowChange: boolean;
  /** Scrolled sideways while the pointer is near its start or end edge. */
  scroller?: HTMLElement | null;
  onPreview: (move: PlanningProposedMove | null) => void;
  onCommit: (move: PlanningProposedMove) => void;
}

/** Below this a press is a click. Without it every click proposes a zero move. */
const DRAG_THRESHOLD_PX = 3;
const TOUCH_SLOP_PX = 8;
const EDGE_PX = 40;
const MAX_SCROLL_PX = 14;

interface Hit {
  rowId: string;
  /** 0–1 across the lane from its START edge (right edge under RTL). */
  fraction: number;
}

function hitTest(root: HTMLElement, x: number, y: number): Hit | null {
  const scope = root.getRootNode() as Document | ShadowRoot;
  const nodes = scope.elementsFromPoint ? scope.elementsFromPoint(x, y) : root.ownerDocument.elementsFromPoint(x, y);
  for (const node of nodes) {
    const el = (node as HTMLElement).closest?.("[data-plan-lane]") as HTMLElement | null;
    if (!el || !root.contains(el)) continue;
    return { rowId: el.getAttribute("data-plan-lane") ?? "", fraction: fractionIn(el, x) };
  }
  return null;
}

function fractionIn(lane: HTMLElement, x: number): number {
  const rect = lane.getBoundingClientRect();
  if (rect.width <= 0) return 0;
  const f = (x - rect.left) / rect.width;
  const rtl = getComputedStyle(lane).direction === "rtl";
  return Math.min(1, Math.max(0, rtl ? 1 - f : f));
}

/** Start a move from a pointerdown. Returns false when it did not start (wrong button, not over a lane). */
export function startPlanningGesture(options: PlanningGestureOptions): boolean {
  const { event, root, axis, scroller } = options;
  if (event.button !== 0 || !event.isPrimary) return false;
  const origin = hitTest(root, event.clientX, event.clientY);
  if (!origin) return false;

  const target = options.target ?? (event.currentTarget instanceof Element ? event.currentTarget : (event.target as Element));
  const pointerId = event.pointerId;
  try {
    target.setPointerCapture(pointerId);
  } catch {
    /* A synthetic event with no active pointer cannot be captured; the
       listeners are on window, so the gesture still runs. */
  }
  // Mouse only: stops text selection and the native drag image. A touch
  // pointerdown is left alone so the page can still pan.
  if (event.pointerType === "mouse") event.preventDefault();

  const from = planningTimeAt(axis, origin.fraction);
  const originX = event.clientX;
  const originY = event.clientY;
  let lastX = originX;
  let lastY = originY;
  let moved = false;
  let cancelled = false;
  let preview: PlanningProposedMove | null = null;
  let frame = 0;

  const compute = (): PlanningProposedMove | null => {
    const hit = hitTest(root, lastX, lastY);
    if (!hit) return preview;
    const to = planningTimeAt(axis, hit.fraction);
    const next = planningPointerMove(options.appointment, from, to, {
      view: options.view,
      snapMinutes: options.snapMinutes,
    });
    return { ...next, rowId: options.allowRowChange ? hit.rowId : options.rowId };
  };

  const same = (a: PlanningProposedMove | null, b: PlanningProposedMove | null) =>
    a === b ||
    (!!a && !!b && a.start.getTime() === b.start.getTime() && a.end.getTime() === b.end.getTime() && a.rowId === b.rowId);

  const refresh = () => {
    const next = compute();
    if (!same(next, preview)) {
      preview = next;
      options.onPreview(preview);
    }
  };

  /* One frame drives both the preview and the auto-scroll, so a burst of
     pointermoves costs one layout read per frame. */
  const tick = () => {
    frame = 0;
    if (!moved) return;
    let scrolled = false;
    if (scroller) {
      const rect = scroller.getBoundingClientRect();
      const left = rect.left + EDGE_PX - lastX;
      const right = lastX - (rect.right - EDGE_PX);
      const step =
        left > 0
          ? -Math.ceil((Math.min(left, EDGE_PX) / EDGE_PX) * MAX_SCROLL_PX)
          : right > 0
            ? Math.ceil((Math.min(right, EDGE_PX) / EDGE_PX) * MAX_SCROLL_PX)
            : 0;
      if (step !== 0) {
        const before = scroller.scrollLeft;
        scroller.scrollLeft = before + step;
        scrolled = scroller.scrollLeft !== before;
      }
    }
    refresh();
    if (scrolled) frame = requestAnimationFrame(tick);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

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
      // The release after a drag still fires a click; it is the end of the
      // gesture, not a request to open the appointment.
      window.addEventListener("click", swallowClick, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallowClick, { capture: true }), 0);
    }
    const result = preview;
    clearPreview();
    if (!commit || cancelled || !moved || !result) return;
    // Dropped where it started: nothing to propose.
    const unchanged =
      result.rowId === options.rowId &&
      result.start.getTime() === options.appointment.start.getTime() &&
      result.end.getTime() === options.appointment.end.getTime();
    if (!unchanged) options.onCommit(result);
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

  /* On WINDOW, capture phase: the pressed element can be replaced mid-drag
     (the caller's rows changed), and a removed element receives nothing more. */
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  window.addEventListener("keydown", onKey, true);
  return true;
}

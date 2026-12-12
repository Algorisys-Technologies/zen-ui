import { minutesToDate as D, sameTimeDaysLater as P, normalizeAllDay as ne, calendarDayDiff as re, moveSpan as H, snapMinutes as U, resizeSpan as ae, calendarDayStart as oe, wallMinutes as ie } from "./index113.js";
const se = 3, ce = 450, le = 8, E = 40, j = 14, ue = /^(\d{4})-(\d{2})-(\d{2})$/;
function ye(t) {
  const n = (s) => String(s).padStart(2, "0");
  return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}`;
}
function de(t) {
  const n = ue.exec(t);
  return n ? new Date(Number(n[1]), Number(n[2]) - 1, Number(n[3])) : null;
}
const me = (t) => t === "time" ? "data-cal-col" : "data-cal-cell";
function J(t, n, s, c) {
  const l = me(n), o = t.ownerDocument, a = t.getRootNode().elementsFromPoint ? t.getRootNode() : o;
  for (const u of a.elementsFromPoint(s, c)) {
    const r = u.closest?.(`[${l}]`);
    if (!r || !t.contains(r)) continue;
    const p = de(r.getAttribute(l) ?? "");
    if (p)
      return { el: r, day: p, minutes: Q(r, c) };
  }
  return null;
}
function Q(t, n) {
  const s = t.getBoundingClientRect();
  return s.height <= 0 ? 0 : Math.min(1440, Math.max(0, (n - s.top) / s.height * 1440));
}
const _ = (t, n) => n > 0 ? Math.floor(t / n) * n : t;
function pe(t) {
  const { event: n, root: s, kind: c, surface: l, span: o, snap: a, scroller: u } = t;
  if (n.button !== 0 || !n.isPrimary || (c === "move" || c === "resize") && !o) return !1;
  const r = J(s, l, n.clientX, n.clientY);
  if (!r) return !1;
  const p = t.target ?? (n.currentTarget instanceof Element ? n.currentTarget : n.target), g = n.pointerId;
  try {
    p.setPointerCapture(g);
  } catch {
  }
  n.pointerType === "mouse" && n.preventDefault();
  const b = n.clientX, X = n.clientY;
  let T = b, m = X, f = !1, w = null, v = 0;
  const R = (e) => D(e.day, e.minutes), V = o && l === "time" ? R(r).getTime() - o.start.getTime() : 0, W = () => {
    if (c !== "select") return null;
    if (l === "day") return { start: r.day, end: P(r.day, 1), allDay: !0 };
    const e = _(r.minutes, a);
    return {
      start: D(r.day, e),
      end: D(r.day, Math.min(1440, e + t.newEventMinutes)),
      allDay: !1
    };
  }, Z = () => {
    if (l === "time" && c === "select") {
      const d = Q(r.el, m), h = _(r.minutes, a), y = _(Math.min(d, 1440 - a), a);
      return {
        start: D(r.day, Math.min(h, y)),
        end: D(r.day, Math.min(1440, Math.max(h, y) + a)),
        allDay: !1
      };
    }
    const e = J(s, l, T, m);
    if (!e) return w;
    if (l === "day") {
      if (c === "select") {
        const [y, k] = r.day <= e.day ? [r.day, e.day] : [e.day, r.day];
        return { start: y, end: P(k, 1), allDay: !0 };
      }
      const d = !!o.allDay;
      if (c === "resize") {
        const y = ne(o), k = P(e.day, 1);
        return { start: y.start, end: k > y.start ? k : P(y.start, 1), allDay: d };
      }
      const h = re(r.day, e.day);
      return { ...H(o, P(o.start, h)), allDay: d };
    }
    if (c === "resize") {
      const d = D(e.day, U(e.minutes, a));
      return { ...ae(o, d, a), allDay: !1 };
    }
    const i = new Date(R(e).getTime() - V), S = oe(i), C = D(S, U(ie(i), a));
    return { ...H({ ...o, allDay: !1 }, C), allDay: !1 };
  }, ee = (e, i) => e === i || !!e && !!i && e.start.getTime() === i.start.getTime() && e.end.getTime() === i.end.getTime() && e.allDay === i.allDay, A = () => {
    const e = Z();
    ee(e, w) || (w = e, t.onPreview(w));
  }, Y = () => {
    if (v = 0, !f) return;
    let e = !1;
    if (u && l === "time") {
      const i = u.getBoundingClientRect(), S = i.top + E - m, C = m - (i.bottom - E), d = S > 0 ? -Math.ceil(Math.min(S, E) / E * j) : C > 0 ? Math.ceil(Math.min(C, E) / E * j) : 0;
      if (d !== 0) {
        const h = u.scrollTop;
        u.scrollTop = h + d, e = u.scrollTop !== h;
      }
    }
    A(), e && (v = requestAnimationFrame(Y));
  }, te = () => {
    v || (v = requestAnimationFrame(Y));
  };
  let M = !1;
  const $ = n.pointerType === "touch";
  let I = !$, L = 0;
  const N = (e) => {
    e.cancelable && e.preventDefault();
  }, O = (e) => e.preventDefault();
  $ && (window.addEventListener("contextmenu", O, !0), L = window.setTimeout(() => {
    L = 0, I = !0, f = !0, window.addEventListener("touchmove", N, { capture: !0, passive: !1 }), A();
  }, ce));
  const q = (e) => {
    if (!(e.pointerId !== g || M)) {
      if (T = e.clientX, m = e.clientY, !I) {
        Math.hypot(T - b, m - X) > le && x(!1);
        return;
      }
      !f && Math.hypot(T - b, m - X) > se && (f = !0), f && te();
    }
  }, z = (e) => {
    e.stopPropagation(), e.preventDefault();
  }, G = () => {
    v && cancelAnimationFrame(v), v = 0, w && t.onPreview(null), w = null;
  }, x = (e) => {
    L && window.clearTimeout(L), L = 0, window.removeEventListener("touchmove", N, !0), window.removeEventListener("contextmenu", O, !0), window.removeEventListener("pointermove", q, !0), window.removeEventListener("pointerup", K, !0), window.removeEventListener("pointercancel", B, !0), window.removeEventListener("keydown", F, !0);
    try {
      p.isConnected && p.hasPointerCapture?.(g) && p.releasePointerCapture(g);
    } catch {
    }
    (f || M) && (window.addEventListener("click", z, { capture: !0, once: !0 }), setTimeout(() => window.removeEventListener("click", z, { capture: !0 }), 0));
    const i = w;
    if (G(), !(!e || M)) {
      if (!f) {
        t.onClick?.(W());
        return;
      }
      i && t.onCommit(i);
    }
  }, K = (e) => {
    e.pointerId === g && (T = e.clientX, m = e.clientY, f && !M && A(), x(!0));
  }, B = (e) => {
    e.pointerId === g && x(!1);
  }, F = (e) => {
    e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), M = !0, window.removeEventListener("keydown", F, !0), G());
  };
  return window.addEventListener("pointermove", q, !0), window.addEventListener("pointerup", K, !0), window.addEventListener("pointercancel", B, !0), window.addEventListener("keydown", F, !0), !0;
}
function we(t, n, s = "main") {
  const c = `[data-cal-event="${CSS.escape(n)}"] ${s === "main" ? "[data-cal-event-main]" : '[role="checkbox"]'}`;
  let l = 0;
  const o = () => {
    if (!t) return;
    const a = t.ownerDocument.activeElement, u = t.querySelector(c);
    if (!(u && a === u) && !(a && a !== t.ownerDocument.body && !t.contains(a))) {
      if (u) {
        u.focus({ preventScroll: s === "checkbox" });
        return;
      }
      ++l < 6 && requestAnimationFrame(o);
    }
  };
  requestAnimationFrame(o);
}
export {
  ce as LONG_PRESS_MS,
  ye as calendarDayKey,
  de as parseCalendarDayKey,
  we as refocusCalendarEvent,
  pe as startCalendarGesture
};
//# sourceMappingURL=index266.js.map

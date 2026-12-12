import { LONG_PRESS_MS as U } from "./index266.js";
import { planningTimeAt as O, planningPointerMove as K } from "./index262.js";
const j = 3, z = 8, m = 40, G = 14;
function H(t, n, o) {
  const s = t.getRootNode(), i = s.elementsFromPoint ? s.elementsFromPoint(n, o) : t.ownerDocument.elementsFromPoint(n, o);
  for (const g of i) {
    const c = g.closest?.("[data-plan-lane]");
    if (!(!c || !t.contains(c)))
      return { rowId: c.getAttribute("data-plan-lane") ?? "", fraction: J(c, n) };
  }
  return null;
}
function J(t, n) {
  const o = t.getBoundingClientRect();
  if (o.width <= 0) return 0;
  const s = (n - o.left) / o.width, i = getComputedStyle(t).direction === "rtl";
  return Math.min(1, Math.max(0, i ? 1 - s : s));
}
function W(t) {
  const { event: n, root: o, axis: s, scroller: i } = t;
  if (n.button !== 0 || !n.isPrimary) return !1;
  const g = H(o, n.clientX, n.clientY);
  if (!g) return !1;
  const c = t.target ?? (n.currentTarget instanceof Element ? n.currentTarget : n.target), f = n.pointerId;
  try {
    c.setPointerCapture(f);
  } catch {
  }
  n.pointerType === "mouse" && n.preventDefault();
  const b = O(s, g.fraction), L = n.clientX, E = n.clientY;
  let l = L, w = E, a = !1, p = !1, u = null, d = 0;
  const q = () => {
    const e = H(o, l, w);
    if (!e) return u;
    const r = O(s, e.fraction);
    return { ...K(t.appointment, b, r, {
      view: t.view,
      snapMinutes: t.snapMinutes
    }), rowId: t.allowRowChange ? e.rowId : t.rowId };
  }, B = (e, r) => e === r || !!e && !!r && e.start.getTime() === r.start.getTime() && e.end.getTime() === r.end.getTime() && e.rowId === r.rowId, P = () => {
    const e = q();
    B(e, u) || (u = e, t.onPreview(u));
  }, I = () => {
    if (d = 0, !a) return;
    let e = !1;
    if (i) {
      const r = i.getBoundingClientRect(), h = r.left + m - l, x = l - (r.right - m), F = h > 0 ? -Math.ceil(Math.min(h, m) / m * G) : x > 0 ? Math.ceil(Math.min(x, m) / m * G) : 0;
      if (F !== 0) {
        const Y = i.scrollLeft;
        i.scrollLeft = Y + F, e = i.scrollLeft !== Y;
      }
    }
    P(), e && (d = requestAnimationFrame(I));
  }, N = () => {
    d || (d = requestAnimationFrame(I));
  }, C = n.pointerType === "touch";
  let y = !C, v = 0;
  const X = (e) => {
    e.cancelable && e.preventDefault();
  }, k = (e) => e.preventDefault();
  C && (window.addEventListener("contextmenu", k, !0), v = window.setTimeout(() => {
    v = 0, y = !0, a = !0, window.addEventListener("touchmove", X, { capture: !0, passive: !1 }), P();
  }, U));
  const D = (e) => {
    if (!(e.pointerId !== f || p)) {
      if (l = e.clientX, w = e.clientY, !y) {
        Math.hypot(l - L, w - E) > z && T(!1);
        return;
      }
      !a && Math.hypot(l - L, w - E) > j && (a = !0), a && N();
    }
  }, _ = (e) => {
    e.stopPropagation(), e.preventDefault();
  }, R = () => {
    d && cancelAnimationFrame(d), d = 0, u && t.onPreview(null), u = null;
  }, T = (e) => {
    v && window.clearTimeout(v), v = 0, window.removeEventListener("touchmove", X, !0), window.removeEventListener("contextmenu", k, !0), window.removeEventListener("pointermove", D, !0), window.removeEventListener("pointerup", S, !0), window.removeEventListener("pointercancel", A, !0), window.removeEventListener("keydown", M, !0);
    try {
      c.isConnected && c.hasPointerCapture?.(f) && c.releasePointerCapture(f);
    } catch {
    }
    (a || p) && (window.addEventListener("click", _, { capture: !0, once: !0 }), setTimeout(() => window.removeEventListener("click", _, { capture: !0 }), 0));
    const r = u;
    if (R(), !e || p || !a || !r) return;
    r.rowId === t.rowId && r.start.getTime() === t.appointment.start.getTime() && r.end.getTime() === t.appointment.end.getTime() || t.onCommit(r);
  }, S = (e) => {
    e.pointerId === f && (l = e.clientX, w = e.clientY, a && !p && P(), T(!0));
  }, A = (e) => {
    e.pointerId === f && T(!1);
  }, M = (e) => {
    e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), p = !0, window.removeEventListener("keydown", M, !0), R());
  };
  return window.addEventListener("pointermove", D, !0), window.addEventListener("pointerup", S, !0), window.addEventListener("pointercancel", A, !0), window.addEventListener("keydown", M, !0), !0;
}
export {
  W as startPlanningGesture
};
//# sourceMappingURL=index263.js.map

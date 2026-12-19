const u = (t) => {
  if ("defaultView" in t) {
    const e = t.defaultView;
    return e ? [e.scrollX, e.scrollY] : null;
  }
  return "scrollLeft" in t ? [t.scrollLeft, t.scrollTop] : null;
}, i = (t) => {
  const e = /* @__PURE__ */ new Map();
  if (!t) return e;
  for (let r = t; r; r = r.parentElement)
    e.set(r, [r.scrollLeft, r.scrollTop]);
  const n = t.ownerDocument, o = n && u(n);
  return n && o && e.set(n, o), e;
}, a = (t, e) => {
  if (!t || !e) return !1;
  const n = t.get(e), o = n && u(e);
  return !!o && o[0] === n[0] && o[1] === n[1];
}, m = (t) => {
  const e = t?.ownerDocument?.defaultView;
  if (!t || !e) return !0;
  const n = t.getBoundingClientRect();
  if (n.top < 0 || n.left < 0 || n.bottom > e.innerHeight || n.right > e.innerWidth) return !1;
  for (let o = t.parentElement; o; o = o.parentElement) {
    const { overflowX: r, overflowY: s } = e.getComputedStyle(o);
    if (r === "visible" && s === "visible") continue;
    const l = o.getBoundingClientRect();
    if (n.top < l.top || n.left < l.left || n.bottom > l.bottom || n.right > l.right) return !1;
  }
  return !0;
}, d = 150, w = (t) => {
  const e = t?.ownerDocument?.defaultView;
  let n = !1;
  if (!t || !e)
    return { get echo() {
      return !1;
    }, stop() {
    } };
  let o = i(t), r = !m(t), s;
  const l = () => {
    r && (r = !1, o = i(t));
  }, c = (f) => {
    (r || a(o, f.target)) && (n = !0, setTimeout(() => n = !1), r && !("onscrollend" in e) && (clearTimeout(s), s = setTimeout(l, 150)));
  };
  return e.addEventListener("scroll", c, !0), e.addEventListener("scrollend", l, !0), {
    get echo() {
      return n;
    },
    stop() {
      clearTimeout(s), e.removeEventListener("scroll", c, !0), e.removeEventListener("scrollend", l, !0);
    }
  };
};
export {
  d as FOCUS_SCROLL_QUIET_MS,
  m as inView,
  i as markScroll,
  a as scrollIsStale,
  w as watchFocusScroll
};
//# sourceMappingURL=index237.js.map

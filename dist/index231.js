const h = ["wheel", "touchmove", "pointerdown"], L = (e, n) => Math.max(0, Math.min(n, e.scrollHeight - e.clientHeight)), a = (e, n) => Math.abs(e - n) <= 1;
function M(e, n, u, l = {}) {
  const v = l.quietMs ?? 1e3, p = l.arrivedMs ?? 150, T = l.setTimeout ?? ((t, E) => globalThis.setTimeout(t, E)), d = l.clearTimeout ?? ((t) => globalThis.clearTimeout(t)), s = L(e, n);
  let i = !1, r;
  const o = () => {
    i = !0, d(r), e.removeEventListener("scroll", m), e.removeEventListener("scrollend", c);
    for (const t of h) e.removeEventListener(t, f);
  };
  function f(t) {
    t.type === "pointerdown" && t.target !== e || i || (o(), u());
  }
  function c() {
    i || (o(), e.scrollTop !== s && a(e.scrollTop, s) && (e.scrollTop = s), u());
  }
  function m() {
    d(r), r = T(c, a(e.scrollTop, s) ? p : v);
  }
  e.addEventListener("scroll", m, { passive: !0 }), e.addEventListener("scrollend", c);
  for (const t of h) e.addEventListener(t, f, { passive: !0 });
  return r = T(c, a(e.scrollTop, s) ? 0 : v), () => {
    i || o();
  };
}
export {
  h as SCROLL_TAKEOVER_EVENTS,
  a as arrived,
  L as clampScrollTop,
  M as settleScroll
};
//# sourceMappingURL=index231.js.map

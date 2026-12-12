function u(n, r, o) {
  const t = r.find((d) => d.id === n.id);
  if (!t) return { done: !0, date: null };
  const e = t.start.getTime();
  return e === n.from ? { done: !1, date: null } : { done: !0, date: e < o.start.getTime() || e >= o.end.getTime() ? t.start : null };
}
export {
  u as calendarFollow
};
//# sourceMappingURL=index264.js.map

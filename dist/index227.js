const E = 300, a = ["start", "mid", "end"], l = () => ({
  OneColumn: { start: 1 },
  TwoColumnsBeginExpanded: { start: 0.6666666666666666, mid: 0.3333333333333333 },
  TwoColumnsMidExpanded: { start: 0.3333333333333333, mid: 0.6666666666666666 },
  ThreeColumnsMidExpanded: { start: 0.25, mid: 0.5, end: 0.25 },
  ThreeColumnsEndExpanded: { start: 0.25, mid: 0.25, end: 0.5 },
  MidColumnFullScreen: { mid: 1 },
  EndColumnFullScreen: { end: 1 }
}), u = () => ({
  ...l(),
  ThreeColumnsMidExpanded: { mid: 0.6666666666666666, end: 0.3333333333333333 },
  ThreeColumnsEndExpanded: { mid: 0.3333333333333333, end: 0.6666666666666666 }
}), m = () => [
  [1, "full"],
  [0.6666666666666666, "2/3"],
  [0.5, "1/2"],
  [0.3333333333333333, "1/3"],
  [0.25, "1/4"]
];
function h(n) {
  const t = m().find(([o]) => Math.abs(o - n) < 1e-9);
  if (!t) throw new Error(`FlexibleColumnLayout: no share token for ${n}`);
  return t[1];
}
function c(n) {
  return Math.min(3, Math.max(1, Math.floor(n / 300)));
}
function C(n, t, o) {
  const r = (t === 2 ? u() : l())[n], d = a.filter((e) => r[e] && o[e]);
  if (t === 1) {
    const e = d[d.length - 1];
    return e ? [{ name: e, share: "full" }] : [];
  }
  const s = d.reduce((e, i) => e + r[i], 0);
  return d.map((e) => ({ name: e, share: h(r[e] / s) }));
}
export {
  E as FLEXIBLE_COLUMN_MIN_WIDTH,
  a as FLEXIBLE_COLUMN_ORDER,
  h as flexibleColumnShare,
  c as flexibleColumnsForWidth,
  C as resolveFlexibleColumns
};
//# sourceMappingURL=index227.js.map

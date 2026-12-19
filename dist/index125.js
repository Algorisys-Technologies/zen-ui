import { machineStateTone as S, MACHINE_STATES as E } from "./index121.js";
const c = (i) => typeof i == "number" ? i : i.getTime();
function O(i, s) {
  const t = c(s.from), e = c(s.to), a = c(s.now ?? Date.now()), n = e - t, l = Math.min(e, a);
  if (!(n > 0) || l <= t) return [];
  const f = i.map((o, r) => ({ s: o, i: r, start: c(o.start) })).sort((o, r) => o.start - r.start || o.i - r.i), d = (o, r, M) => ({
    ...M,
    start: o,
    end: r,
    durationMs: r - o,
    left: (o - t) / n,
    width: (r - o) / n
  }), h = (o, r) => d(o, r, { id: `gap-${o}`, state: "unknown", tone: "unknown", gap: !0, open: !1 }), u = [];
  let p = t;
  return f.forEach(({ s: o, i: r, start: M }, v) => {
    const y = o.end == null;
    let m = y ? a : c(o.end);
    const g = f[v + 1];
    g && g.start < m && (m = g.start);
    const T = Math.max(M, t, p);
    m = Math.min(m, l), m > T && (T > p && u.push(h(p, T)), u.push(
      d(T, m, {
        id: o.id ?? `seg-${r}`,
        state: o.state,
        tone: o.tone ?? S(o.state),
        label: o.label,
        gap: !1,
        open: y && m === a
      })
    ), p = m);
  }), p < l && u.push(h(p, l)), u;
}
function w(i) {
  const s = /* @__PURE__ */ new Map();
  for (const t of i) s.set(t.state, (s.get(t.state) ?? 0) + t.durationMs);
  return E.filter((t) => (s.get(t) ?? 0) > 0).map((t) => ({ state: t, ms: s.get(t) }));
}
function C(i, s) {
  const t = c(s.from), e = c(s.to), a = e - t;
  return a > 0 ? i.map((n) => ({ id: n.id, label: n.label, at: c(n.at) })).filter((n) => n.at >= t && n.at <= e).sort((n, l) => n.at - l.at).map((n) => ({ ...n, left: (n.at - t) / a })) : [];
}
const k = [
  6e4,
  3e5,
  6e5,
  9e5,
  18e5,
  36e5,
  72e5,
  108e5,
  216e5,
  432e5,
  864e5
], b = /* @__PURE__ */ new Map();
function x(i, s) {
  const t = s ?? "";
  let e = b.get(t);
  e || (e = new Intl.DateTimeFormat("en-GB", { timeZone: s, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }), b.set(t, e));
  const a = Object.fromEntries(e.formatToParts(i).map((n) => [n.type, n.value]));
  return ((Number(a.hour) * 60 + Number(a.minute)) * 60 + Number(a.second)) * 1e3 + i % 1e3;
}
function D(i, s, t = {}) {
  const e = c(i), a = c(s), n = a - e, l = t.maxTicks ?? 8;
  if (!(n > 0)) return { stepMs: 0, ticks: [] };
  const f = k.find((u) => n / u <= l) ?? k[k.length - 1], d = x(e, t.timeZone) % f, h = [];
  for (let u = d === 0 ? e : e + (f - d); u <= a; u += f)
    h.push({ at: u, left: (u - e) / n });
  return { stepMs: f, ticks: h };
}
function H(i) {
  const s = Math.max(0, Math.floor(i / 1e3)), t = Math.floor(s / 3600), e = Math.floor(s % 3600 / 60), a = s % 60;
  return t > 0 ? e > 0 ? { key: "stateTimeline.durationHours", values: { h: t, m: e } } : { key: "stateTimeline.durationHoursOnly", values: { h: t } } : e > 0 ? a > 0 ? { key: "stateTimeline.durationMinutes", values: { m: e, s: a } } : { key: "stateTimeline.durationMinutesOnly", values: { m: e } } : { key: "stateTimeline.durationSeconds", values: { s: a } };
}
export {
  H as durationMessage,
  O as layoutStateTimeline,
  C as layoutTimelineEvents,
  w as stateTimelineTotals,
  D as timelineTicks
};
//# sourceMappingURL=index125.js.map

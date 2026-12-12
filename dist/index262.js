import { sameTimeDaysLater as Y, calendarDayDiff as H } from "./index113.js";
const A = 6e4, $ = 60 * A, W = 24 * $, R = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate(), 0, 0, 0, 0), c = (t, e) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + e, 0, 0, 0, 0), y = (t, e) => t.getFullYear() === e.getFullYear() && t.getMonth() === e.getMonth() && t.getDate() === e.getDate(), M = (t) => String(t).padStart(2, "0"), D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function k(t, e = 1) {
  return c(t, -((t.getDay() - e + 7) % 7));
}
function p(t) {
  return new Date(t.getFullYear(), t.getMonth(), 1, 0, 0, 0, 0);
}
function b(t, e, r = 1) {
  if (t === "day") {
    const a = R(e);
    return { start: a, end: c(a, 1) };
  }
  if (t === "week") {
    const a = k(e, r);
    return { start: a, end: c(a, 7) };
  }
  const n = p(e);
  return { start: n, end: new Date(n.getFullYear(), n.getMonth() + 1, 1, 0, 0, 0, 0) };
}
function O(t, e, r, n = 1) {
  if (t === "day") return c(e, r);
  if (t === "week") return c(k(e, n), r * 7);
  const a = p(e);
  return new Date(a.getFullYear(), a.getMonth() + r, 1, 0, 0, 0, 0);
}
function P(t, e, r = {}) {
  const n = r.now ?? /* @__PURE__ */ new Date(), a = r.nonWorkingDays ?? [0, 6], o = [];
  if (t === "day") {
    const s = r.hourStep && r.hourStep > 0 ? r.hourStep : 1, l = r.dayStartHour ?? 0, h = r.dayEndHour ?? 24, [T, f] = r.workingHours ?? [9, 18], w = new Date(e.getFullYear(), e.getMonth(), e.getDate(), l, 0, 0, 0), d = new Date(e.getFullYear(), e.getMonth(), e.getDate(), h, 0, 0, 0).getTime();
    for (let m = w.getTime(); m < d; m += s * $) {
      const u = new Date(m), S = new Date(Math.min(m + s * $, d)), F = u.getHours() + u.getMinutes() / 60;
      o.push({
        start: u,
        end: S,
        label: `${M(u.getHours())}:${M(u.getMinutes())}`,
        sublabel: "",
        nonWorking: F < T || F >= f,
        // Every column of a day view is "today" or none of them is, so the flag
        // would paint the whole row. It marks the column containing `now`, which
        // is the only reading that says anything.
        today: y(u, n) && n.getTime() >= u.getTime() && n.getTime() < S.getTime()
      });
    }
    return o;
  }
  const { start: g, end: i } = b(t, e, r.weekStartsOn);
  for (let s = g; s.getTime() < i.getTime(); s = c(s, 1)) {
    const l = c(s, 1);
    o.push({
      start: s,
      end: l,
      label: t === "week" ? `${D[s.getDay()]} ${s.getDate()}` : String(s.getDate()),
      sublabel: t === "month" ? D[s.getDay()] : "",
      nonWorking: a.includes(s.getDay()),
      today: y(s, n)
    });
  }
  return o;
}
function I(t, e, r = 1) {
  const { start: n, end: a } = b(t, e, r), o = (g) => g.toLocaleString(void 0, { month: "long" });
  if (t === "day")
    return `${D[n.getDay()]} ${n.getDate()} ${o(n)} ${n.getFullYear()}`;
  if (t === "week") {
    const g = new Date(a.getTime() - W);
    return `${n.getFullYear() === g.getFullYear() ? n.getMonth() === g.getMonth() ? `${n.getDate()}` : `${n.getDate()} ${o(n)}` : `${n.getDate()} ${o(n)} ${n.getFullYear()}`} – ${g.getDate()} ${o(g)} ${g.getFullYear()}`;
  }
  return `${o(n)} ${n.getFullYear()}`;
}
function _(t, e, r = 0.5) {
  const n = e.start.getTime(), a = e.end.getTime(), o = a - n;
  if (o <= 0) return null;
  const g = t.start.getTime(), i = t.end.getTime(), s = Math.min(g, i), l = Math.max(g, i);
  if (l <= n || s >= a) return null;
  const h = s < n, T = l > a, f = Math.max(s, n), w = Math.min(l, a), d = (f - n) / o * 100, m = (w - f) / o * 100, u = Math.min(Math.max(m, r), 100 - d);
  return { startPct: d, widthPct: u, clippedStart: h, clippedEnd: T };
}
function v(t) {
  const e = t.map((a, o) => ({ index: o, start: Math.min(a.start.getTime(), a.end.getTime()), end: Math.max(a.start.getTime(), a.end.getTime()) })).sort((a, o) => a.start - o.start || a.end - o.end), r = [], n = new Array(t.length).fill(0);
  for (const a of e) {
    let o = r.findIndex((g) => g <= a.start);
    o === -1 ? (o = r.length, r.push(a.end)) : r[o] = a.end, n[a.index] = o;
  }
  return { lanes: n, laneCount: r.length };
}
function C(t, e = /* @__PURE__ */ new Date()) {
  const r = t.start.getTime(), n = t.end.getTime(), a = e.getTime();
  return a < r || a >= n ? null : (a - r) / (n - r) * 100;
}
function K(t, e) {
  const r = (n) => `${M(n.getHours())}:${M(n.getMinutes())}`;
  return y(t, e) ? `${r(t)} – ${r(e)}` : `${t.getDate()} ${D[t.getDay()]} ${r(t)} – ${e.getDate()} ${D[e.getDay()]} ${r(e)}`;
}
function B(t, e) {
  return t.length === 0 ? e : { start: t[0].start, end: t[t.length - 1].end };
}
function x(t, e) {
  return { start: Y(t.start, e), end: Y(t.end, e) };
}
function E(t, e, r) {
  const n = Math.max(0, t.end.getTime() - t.start.getTime()), a = new Date(t.start.getTime() + e), o = r > 0 ? r : 1, g = a.getHours() * 60 + a.getMinutes() + a.getSeconds() / 60, i = Math.round(g / o) * o, s = new Date(a.getFullYear(), a.getMonth(), a.getDate(), 0, i, 0, 0);
  return { start: s, end: new Date(s.getTime() + n) };
}
function N(t, e, r, n) {
  return n.view === "day" ? E(t, r.getTime() - e.getTime(), n.snapMinutes ?? 15) : x(t, H(e, r));
}
function U(t, e, r) {
  if (e !== "ArrowLeft" && e !== "ArrowRight") return null;
  const n = e === "ArrowRight" !== r.rtl ? 1 : -1;
  if (r.view === "day") {
    const a = r.snapMinutes ?? 15;
    return E(t, n * a * A, a);
  }
  return x(t, n);
}
function j(t, e) {
  const r = Math.min(1, Math.max(0, e));
  return new Date(t.start.getTime() + r * (t.end.getTime() - t.start.getTime()));
}
export {
  K as formatTimeRange,
  v as layoutLanes,
  x as moveAppointmentByDays,
  E as moveAppointmentInDay,
  C as nowPct,
  _ as placeAppointment,
  B as planningAxis,
  P as planningColumns,
  U as planningKeyboardMove,
  N as planningPointerMove,
  b as planningRange,
  I as planningRangeLabel,
  j as planningTimeAt,
  O as shiftPlanningAnchor,
  p as startOfMonth,
  k as startOfWeek
};
//# sourceMappingURL=index262.js.map

const j = [0, 6], G = 14, tt = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate()), S = tt, T = (t, e) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + e), B = (t, e) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + e, t.getHours(), t.getMinutes(), t.getSeconds(), t.getMilliseconds()), z = (t, e) => t.getFullYear() === e.getFullYear() && t.getMonth() === e.getMonth() && t.getDate() === e.getDate(), _ = (t, e) => Math.round(
  (Date.UTC(e.getFullYear(), e.getMonth(), e.getDate()) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5
);
function v(t, e = 1) {
  const n = (t.getDay() - e + 7) % 7;
  return T(t, -n);
}
const et = (t, e) => {
  const n = v(t, e);
  return Array.from({ length: 7 }, (a, o) => T(n, o));
};
function nt(t, e, n = {}) {
  if (t === "day") return [S(e)];
  const a = et(e, n.weekStartsOn ?? 1);
  if (t === "week") return a;
  const o = n.nonWorkingDays ?? j, i = a.filter((s) => !o.includes(s.getDay()));
  return i.length > 0 ? i : a;
}
function Z(t, e, n = {}) {
  const a = n.weekStartsOn ?? 1;
  if (t === "month") {
    const i = v(new Date(e.getFullYear(), e.getMonth(), 1), a);
    return { start: i, end: T(i, 42) };
  }
  if (t === "agenda") {
    const i = S(e);
    return { start: i, end: T(i, Math.max(1, n.agendaDays ?? G)) };
  }
  const o = nt(t, e, n);
  return { start: o[0], end: T(o[o.length - 1], 1) };
}
function lt(t, e, n, a = {}) {
  return t === "month" ? new Date(e.getFullYear(), e.getMonth() + n, 1) : t === "day" ? T(e, n) : t === "agenda" ? T(e, n * Math.max(1, a.agendaDays ?? G)) : T(v(e, a.weekStartsOn ?? 1), n * 7);
}
function mt(t, e = {}) {
  const { start: n } = Z("month", t, e), a = t.getMonth(), o = e.now ?? /* @__PURE__ */ new Date(), i = e.nonWorkingDays ?? j;
  return Array.from(
    { length: 6 },
    (s, r) => Array.from({ length: 7 }, (l, f) => {
      const d = T(n, r * 7 + f);
      return {
        date: d,
        inMonth: d.getMonth() === a,
        today: z(d, o),
        nonWorking: i.includes(d.getDay())
      };
    })
  );
}
const ot = new Date(2026, 0, 4);
function gt(t = 1, e, n = "short") {
  const a = new Intl.DateTimeFormat(e, { weekday: n });
  return Array.from({ length: 7 }, (o, i) => a.format(T(ot, (t + i) % 7)));
}
function ft(t, e) {
  return new Intl.DateTimeFormat(e, { hour: "numeric", minute: "2-digit" }).format(new Date(2026, 0, 5, t, 0));
}
const J = (t, e, n, a) => {
  const o = new Intl.DateTimeFormat(a, t);
  return typeof o.formatRange == "function" ? o.formatRange(e, n) : `${o.format(e)} – ${o.format(n)}`;
};
function ut(t, e) {
  return new Intl.DateTimeFormat(e, { hour: "numeric", minute: "2-digit" }).format(t);
}
function ht(t, e, n) {
  const a = z(t, e) ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" };
  return J(a, t, e, n);
}
function Dt(t, e, n = {}) {
  const { locale: a } = n;
  if (t === "month")
    return new Intl.DateTimeFormat(a, { month: "long", year: "numeric" }).format(e);
  if (t === "day")
    return new Intl.DateTimeFormat(a, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(e);
  const { start: o, end: i } = Z(t, e, n);
  return J({ day: "numeric", month: "short", year: "numeric" }, o, T(i, -1), a);
}
function $(t) {
  const e = S(t.start), n = S(t.end), a = t.end.getTime() === n.getTime() ? n : T(n, 1);
  return { start: e, end: a.getTime() > e.getTime() ? a : T(e, 1) };
}
function Tt(t) {
  return t.allDay || t.end.getTime() >= B(t.start, 1).getTime() ? !0 : t.start.getTime() === S(t.start).getTime() && t.end.getTime() >= T(t.start, 1).getTime();
}
function X(t) {
  if (t.allDay) return $(t);
  const e = t.start.getTime() <= t.end.getTime() ? t.start : t.end, n = t.start.getTime() <= t.end.getTime() ? t.end : t.start, a = S(e), o = S(n), i = n.getTime() === o.getTime() && n.getTime() > e.getTime() ? o : T(o, 1);
  return { start: a, end: i };
}
function dt(t, e, n = {}) {
  const a = [];
  t.forEach((m, h) => {
    const D = X(m), g = e.map((M) => M.getTime() >= D.start.getTime() && M.getTime() < D.end.getTime());
    let c = 0;
    for (; c < e.length; ) {
      if (!g[c]) {
        c++;
        continue;
      }
      const M = c;
      for (; c + 1 < e.length && g[c + 1] && _(e[c], e[c + 1]) === 1; ) c++;
      a.push({
        index: h,
        startCol: M,
        endCol: c + 1,
        continuesBefore: D.start.getTime() < e[M].getTime(),
        continuesAfter: D.end.getTime() > T(e[c], 1).getTime(),
        sortStart: Math.min(m.start.getTime(), m.end.getTime()),
        allDay: !!m.allDay
      }), c++;
    }
  }), a.sort(
    (m, h) => m.startCol - h.startCol || h.endCol - h.startCol - (m.endCol - m.startCol) || Number(h.allDay) - Number(m.allDay) || m.sortStart - h.sortStart || m.index - h.index
  );
  const o = [], i = a.map((m) => {
    let h = 0;
    for (; ; ) {
      const D = o[h] ??= [];
      let g = !0;
      for (let c = m.startCol; c < m.endCol; c++) D[c] && (g = !1);
      if (g) {
        for (let c = m.startCol; c < m.endCol; c++) D[c] = !0;
        break;
      }
      h++;
    }
    return { piece: m, slot: h };
  }), s = e.map((m, h) => i.filter(({ piece: D }) => h >= D.startCol && h < D.endCol).length), r = n.maxSlots, l = s.map((m) => r === void 0 ? 1 / 0 : m > r ? Math.max(0, r - 1) : r), f = e.map(() => 0);
  return { segments: i.map(({ piece: m, slot: h }) => {
    let D = !0;
    for (let y = m.startCol; y < m.endCol; y++) h >= l[y] && (D = !1);
    if (!D) for (let y = m.startCol; y < m.endCol; y++) f[y]++;
    const { sortStart: g, allDay: c, ...M } = m;
    return { ...M, slot: h, visible: D };
  }), slotCount: o.length, hidden: f };
}
const K = (t) => t.getHours() * 60 + t.getMinutes() + t.getSeconds() / 60;
function wt(t, e, n = {}) {
  const a = Math.max(1, n.minMinutes ?? 20), o = S(e).getTime(), i = T(e, 1).getTime(), s = [];
  t.forEach((g, c) => {
    const M = Math.min(g.start.getTime(), g.end.getTime()), y = Math.max(g.start.getTime(), g.end.getTime());
    if (!(y === M ? M >= o && M < i : y > o && M < i)) return;
    const U = M < o, R = y > i;
    let A = U ? 0 : K(new Date(M)), E = y >= i ? 1440 : K(new Date(y));
    E < A && (E = A), E = Math.max(E, A + a), E > 1440 && (E = 1440, A = Math.max(0, Math.min(A, 1440 - a))), s.push({ index: c, top: A, bottom: E, clippedStart: U, clippedEnd: R });
  });
  const r = [...s].sort((g, c) => g.top - c.top || c.bottom - c.top - (g.bottom - g.top) || g.index - c.index), l = /* @__PURE__ */ new Map(), f = [];
  let d = [], m = -1, h = [];
  for (const g of r) {
    d.length > 0 && g.top >= m && (f.push(d), d = [], h = []);
    let c = h.findIndex((M) => M <= g.top);
    c === -1 ? (c = h.length, h.push(g.bottom)) : h[c] = g.bottom, d.push(g), m = d.length === 1 ? g.bottom : Math.max(m, g.bottom), l.set(g.index, { column: c, cluster: f.length });
  }
  d.length > 0 && f.push(d);
  const D = (g, c) => g.top < c.bottom && c.top < g.bottom;
  return s.map((g) => {
    const { column: c, cluster: M } = l.get(g.index), y = f[M], L = Math.max(...y.map((R) => l.get(R.index).column)) + 1;
    let U = 1;
    for (let R = c + 1; R < L && !y.some((E) => E !== g && l.get(E.index).column === R && D(E, g)); R++)
      U++;
    return { ...g, column: c, columns: L, span: U };
  });
}
function Mt(t, e) {
  const n = e > 0 ? Math.round(t / e) * e : t;
  return Math.min(1440, Math.max(0, n));
}
function yt(t, e) {
  return new Date(t.getFullYear(), t.getMonth(), t.getDate(), 0, e);
}
function Q(t, e) {
  if (t.allDay) {
    const a = $(t), o = S(e);
    return { start: o, end: T(o, _(a.start, a.end)) };
  }
  const n = Math.max(0, t.end.getTime() - t.start.getTime());
  return { start: e, end: new Date(e.getTime() + n) };
}
function rt(t, e, n = 15) {
  const a = t.start.getTime() + n * 6e4;
  return { start: t.start, end: new Date(Math.max(e.getTime(), a)) };
}
function Yt(t, e, n) {
  const a = e === "ArrowLeft" || e === "ArrowRight", o = e === "ArrowUp" || e === "ArrowDown";
  if (!a && !o) return null;
  const s = (a ? e === "ArrowRight" !== n.rtl : e === "ArrowDown") ? 1 : -1, r = !!t.allDay;
  if (n.surface === "time" && !r) {
    if (o && n.shift)
      return { ...rt(t, new Date(t.end.getTime() + s * n.snap * 6e4), n.snap), allDay: !1 };
    if (n.shift) return null;
    const f = o ? new Date(t.start.getTime() + s * n.snap * 6e4) : B(t.start, s);
    return { ...Q(t, f), allDay: !1 };
  }
  if (o && !n.weekRows) return null;
  const l = o ? 7 * s : s;
  if (n.shift) {
    if (o || !r) return null;
    const f = $(t), d = T(f.end, s);
    return { start: f.start, end: d > f.start ? d : f.end, allDay: !0 };
  }
  return { ...Q(t, B(t.start, l)), allDay: r };
}
function Et(t, e, n) {
  const { snap: a } = n, o = Math.max(a, t.to - t.from);
  if (e === "ArrowLeft" || e === "ArrowRight") {
    const r = e === "ArrowRight" !== n.rtl ? 1 : -1;
    return { ...t, col: Math.min(n.columns - 1, Math.max(0, t.col + r)) };
  }
  if (e !== "ArrowUp" && e !== "ArrowDown") return t;
  const i = e === "ArrowDown" ? 1 : -1;
  if (n.shift) {
    const r = Math.min(1440, Math.max(t.from + a, t.to + i * a));
    return { ...t, to: r };
  }
  const s = Math.min(1440 - o, Math.max(0, t.from + i * a));
  return { ...t, from: s, to: s + o };
}
function At(t, e) {
  const n = t.map(X), a = [];
  for (let o = S(e.start); o.getTime() < e.end.getTime(); o = T(o, 1)) {
    const i = T(o, 1), s = t.map((r, l) => ({ span: r, index: l, days: n[l] })).filter(({ days: r }) => r.start.getTime() <= o.getTime() && r.end.getTime() > o.getTime()).map(({ span: r, index: l, days: f }) => {
      const d = !!r.allDay || r.start.getTime() <= o.getTime() && r.end.getTime() >= i.getTime();
      return {
        index: l,
        allDay: d,
        continuesBefore: f.start.getTime() < o.getTime(),
        continuesAfter: f.end.getTime() > i.getTime(),
        sortStart: r.start.getTime()
      };
    }).sort((r, l) => Number(l.allDay) - Number(r.allDay) || r.sortStart - l.sortStart || r.index - l.index).map(({ sortStart: r, ...l }) => l);
    s.length > 0 && a.push({ date: o, items: s });
  }
  return a;
}
class Y extends Error {
  constructor(e) {
    super(e), this.name = "RecurrenceError";
  }
}
const H = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], k = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"], P = (t) => {
  const e = H.indexOf(t);
  if (e < 0) throw new Y(`Unknown weekday "${t}"`);
  return e;
}, O = (t, e) => {
  if (!/^[+-]?\d+$/.test(t)) throw new Y(`${e} must be a whole number, got "${t}"`);
  return Number(t);
}, at = (t) => {
  const e = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/.exec(t);
  if (!e) throw new Y(`UNTIL must be YYYYMMDD or YYYYMMDDTHHMMSS[Z], got "${t}"`);
  const [, n, a, o, i, s, r, l] = e;
  return i === void 0 ? new Date(Number(n), Number(a) - 1, Number(o), 23, 59, 59, 999) : l ? new Date(Date.UTC(Number(n), Number(a) - 1, Number(o), Number(i), Number(s), Number(r))) : new Date(Number(n), Number(a) - 1, Number(o), Number(i), Number(s), Number(r));
};
function it(t) {
  const e = t.trim().replace(/^RRULE:/i, ""), n = /* @__PURE__ */ new Map();
  for (const s of e.split(";")) {
    if (!s) continue;
    const r = s.indexOf("=");
    if (r < 1) throw new Y(`Malformed part "${s}"`);
    n.set(s.slice(0, r).toUpperCase(), s.slice(r + 1).toUpperCase());
  }
  const a = /* @__PURE__ */ new Set(["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "WKST"]);
  for (const s of n.keys())
    if (!a.has(s)) throw new Y(`${s} is not supported`);
  const o = n.get("FREQ");
  if (!o || !k.includes(o))
    throw new Y(`FREQ must be one of ${k.join(", ")}`);
  const i = { freq: o };
  return n.has("INTERVAL") && (i.interval = O(n.get("INTERVAL"), "INTERVAL")), n.has("COUNT") && (i.count = O(n.get("COUNT"), "COUNT")), n.has("UNTIL") && (i.until = at(n.get("UNTIL"))), n.has("BYDAY") && (i.byDay = n.get("BYDAY").split(",").map((s) => {
    const r = /^([+-]?\d{1,2})?([A-Z]{2})$/.exec(s);
    if (!r) throw new Y(`Malformed BYDAY "${s}"`);
    const l = { weekday: P(r[2]) };
    return r[1] !== void 0 && (l.nth = Number(r[1])), l;
  })), n.has("BYMONTHDAY") && (i.byMonthDay = n.get("BYMONTHDAY").split(",").map((s) => O(s, "BYMONTHDAY"))), n.has("BYMONTH") && (i.byMonth = n.get("BYMONTH").split(",").map((s) => O(s, "BYMONTH"))), n.has("WKST") && (i.weekStart = P(n.get("WKST"))), W(i), i;
}
function W(t) {
  if (!k.includes(t.freq)) throw new Y(`Unsupported FREQ "${t.freq}"`);
  if (t.interval !== void 0 && (!Number.isInteger(t.interval) || t.interval < 1))
    throw new Y("INTERVAL must be a positive whole number");
  if (t.count !== void 0 && (!Number.isInteger(t.count) || t.count < 1))
    throw new Y("COUNT must be a positive whole number");
  if (t.count !== void 0 && t.until !== void 0)
    throw new Y("COUNT and UNTIL cannot both be set");
  const e = (t.byDay ?? []).some((n) => n.nth !== void 0);
  for (const n of t.byDay ?? [])
    if (n.nth !== void 0 && (n.nth === 0 || Math.abs(n.nth) > 5)) throw new Y(`BYDAY ordinal ${n.nth} is out of range`);
  for (const n of t.byMonthDay ?? [])
    if (n === 0 || Math.abs(n) > 31) throw new Y(`BYMONTHDAY ${n} is out of range`);
  for (const n of t.byMonth ?? [])
    if (n < 1 || n > 12) throw new Y(`BYMONTH ${n} is out of range`);
  if ((t.freq === "DAILY" || t.freq === "WEEKLY") && e)
    throw new Y("An ordinal BYDAY (like 2TU) needs FREQ=MONTHLY or YEARLY");
  if ((t.freq === "DAILY" || t.freq === "WEEKLY") && t.byMonthDay)
    throw new Y("BYMONTHDAY needs FREQ=MONTHLY or YEARLY");
  if (t.freq !== "YEARLY" && t.byMonth) throw new Y("BYMONTH is supported with FREQ=YEARLY only");
  if (t.freq === "YEARLY" && !t.byMonth && (t.byDay || t.byMonthDay))
    throw new Y("With FREQ=YEARLY, BYDAY and BYMONTHDAY need BYMONTH");
}
const st = (t) => {
  const e = (n, a = 2) => String(n).padStart(a, "0");
  return t.getHours() === 23 && t.getMinutes() === 59 && t.getSeconds() === 59 && t.getMilliseconds() === 999 ? `${e(t.getFullYear(), 4)}${e(t.getMonth() + 1)}${e(t.getDate())}` : `${e(t.getUTCFullYear(), 4)}${e(t.getUTCMonth() + 1)}${e(t.getUTCDate())}T${e(t.getUTCHours())}${e(t.getUTCMinutes())}${e(t.getUTCSeconds())}Z`;
};
function Nt(t) {
  W(t);
  const e = [`FREQ=${t.freq}`];
  return t.interval !== void 0 && t.interval !== 1 && e.push(`INTERVAL=${t.interval}`), t.count !== void 0 && e.push(`COUNT=${t.count}`), t.until !== void 0 && e.push(`UNTIL=${st(t.until)}`), t.byMonth?.length && e.push(`BYMONTH=${t.byMonth.join(",")}`), t.byMonthDay?.length && e.push(`BYMONTHDAY=${t.byMonthDay.join(",")}`), t.byDay?.length && e.push(`BYDAY=${t.byDay.map((n) => `${n.nth ?? ""}${H[n.weekday]}`).join(",")}`), t.weekStart !== void 0 && e.push(`WKST=${H[t.weekStart]}`), e.join(";");
}
const ct = (t, e) => new Date(t, e + 1, 0).getDate();
function V(t, e, n, a) {
  const o = ct(t, e);
  let i = null;
  if (n.byMonthDay?.length) {
    i = /* @__PURE__ */ new Set();
    for (const l of n.byMonthDay) {
      const f = l > 0 ? l : o + 1 + l;
      f >= 1 && f <= o && i.add(f);
    }
  }
  let s = null;
  if (n.byDay?.length) {
    s = /* @__PURE__ */ new Set();
    for (const { weekday: l, nth: f } of n.byDay) {
      const d = new Date(t, e, 1).getDay(), m = 1 + (l - d + 7) % 7, h = [];
      for (let D = m; D <= o; D += 7) h.push(D);
      if (f === void 0) h.forEach((D) => s.add(D));
      else {
        const D = f > 0 ? h[f - 1] : h[h.length + f];
        D !== void 0 && s.add(D);
      }
    }
  }
  let r;
  return i && s ? r = [...i].filter((l) => s.has(l)) : i ? r = [...i] : s ? r = [...s] : r = a <= o ? [a] : [], r.sort((l, f) => l - f);
}
function St(t, e, n, a = {}) {
  const o = typeof e == "string" ? it(e) : e;
  typeof e != "string" && W(o);
  const i = o.interval ?? 1, s = a.maxIterations ?? 1e5, r = t.allDay ? S(t.start) : t.start, l = t.allDay ? _($(t).start, $(t).end) : 0, f = Math.max(0, t.end.getTime() - t.start.getTime()), d = n.start.getTime(), m = n.end.getTime(), h = new Set((a.exdates ?? []).map((u) => u.getTime())), D = new Set((a.exdates ?? []).map((u) => `${u.getFullYear()}-${u.getMonth()}-${u.getDate()}`)), g = (u) => t.allDay ? D.has(`${u.getFullYear()}-${u.getMonth()}-${u.getDate()}`) : h.has(u.getTime()), c = (u, F, x) => t.allDay ? new Date(u, F, x) : new Date(u, F, x, r.getHours(), r.getMinutes(), r.getSeconds(), r.getMilliseconds()), M = (u) => t.allDay ? T(u, l) : new Date(u.getTime() + f), y = o.byDay?.length ? new Set(o.byDay.map((u) => u.weekday)) : null, L = o.weekStart ?? 1, U = v(r, L), R = (u) => {
    if (o.freq === "DAILY") {
      const w = T(r, u * i), N = !y || y.has(w.getDay());
      return { begins: w, candidates: N ? [c(w.getFullYear(), w.getMonth(), w.getDate())] : [] };
    }
    if (o.freq === "WEEKLY") {
      const w = T(U, u * i * 7), N = y ?? /* @__PURE__ */ new Set([r.getDay()]), C = [];
      for (let p = 0; p < 7; p++) {
        const I = T(w, p);
        N.has(I.getDay()) && C.push(c(I.getFullYear(), I.getMonth(), I.getDate()));
      }
      return { begins: w, candidates: C };
    }
    if (o.freq === "MONTHLY") {
      const w = new Date(r.getFullYear(), r.getMonth() + u * i, 1), N = w.getFullYear(), C = w.getMonth();
      return { begins: w, candidates: V(N, C, o, r.getDate()).map((p) => c(N, C, p)) };
    }
    const F = r.getFullYear() + u * i, b = (o.byMonth ? [...o.byMonth].sort((w, N) => w - N).map((w) => w - 1) : [r.getMonth()]).flatMap((w) => V(F, w, o, r.getDate()).map((N) => c(F, w, N)));
    return { begins: new Date(F, 0, 1), candidates: b };
  };
  let A = 0;
  if (o.count === void 0) {
    const u = new Date(d - f - (t.allDay ? l * 864e5 : 0));
    u.getTime() > r.getTime() && (o.freq === "DAILY" ? A = Math.floor(_(r, u) / i) - 1 : o.freq === "WEEKLY" ? A = Math.floor(_(U, u) / (7 * i)) - 1 : o.freq === "MONTHLY" ? A = Math.floor(((u.getFullYear() - r.getFullYear()) * 12 + u.getMonth() - r.getMonth()) / i) - 1 : A = Math.floor((u.getFullYear() - r.getFullYear()) / i) - 1, A = Math.max(0, A));
  }
  const E = [];
  let q = 0;
  for (let u = 0; ; u++, A++) {
    if (u >= s)
      throw new Y(`Gave up after ${s} periods without reaching the requested range`);
    const { begins: F, candidates: x } = R(A);
    if (F.getTime() >= m) return E;
    for (const b of x) {
      if (b.getTime() < r.getTime()) continue;
      if (o.until && b.getTime() > o.until.getTime() || (q++, o.count !== void 0 && q > o.count) || b.getTime() >= m) return E;
      if (g(b)) continue;
      const w = M(b);
      (w.getTime() === b.getTime() ? b.getTime() >= d : w.getTime() > d) && E.push({ start: b, end: w });
    }
  }
}
export {
  Y as RecurrenceError,
  At as agendaGroups,
  _ as calendarDayDiff,
  tt as calendarDayStart,
  v as calendarWeekStart,
  nt as eventCalendarDays,
  Z as eventCalendarRange,
  Dt as eventCalendarTitle,
  X as eventDayRange,
  St as expandRecurrence,
  ut as formatEventTime,
  ht as formatEventTimeRange,
  ft as formatHourLabel,
  Nt as formatRRule,
  Tt as isSpanning,
  Yt as keyboardEditSpan,
  wt as layoutTimedDay,
  yt as minutesToDate,
  mt as monthGrid,
  Et as moveSlotCursor,
  Q as moveSpan,
  $ as normalizeAllDay,
  it as parseRRule,
  rt as resizeSpan,
  B as sameTimeDaysLater,
  dt as segmentSpanning,
  lt as shiftEventCalendarAnchor,
  Mt as snapMinutes,
  K as wallMinutes,
  gt as weekdayLabels
};
//# sourceMappingURL=index113.js.map

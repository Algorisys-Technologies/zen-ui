import { parseRRule as M, formatRRule as s } from "./index113.js";
import { registerMessages as k } from "./index245.js";
import { CALENDAR_MESSAGES as E } from "./index269.js";
k(E);
const f = (n) => new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(), h = (n, t, r) => Math.min(r, Math.max(t, Number.isFinite(n) ? Math.round(n) : t)), Y = 99, b = 999;
function R(n) {
  return {
    freq: "none",
    interval: 1,
    weekdays: [n.getDay()],
    monthly: "day",
    end: "never",
    count: 10,
    until: null
  };
}
function w(n) {
  const t = n.getDate(), r = n.getDay(), e = Math.ceil(t / 7), o = [{ mode: "day", day: t }];
  return e <= 4 && o.push({ mode: "nth", nth: e, weekday: r }), t + 7 > f(n) && o.push({ mode: "lastWeekday", weekday: r }), t === f(n) && o.push({ mode: "lastDay" }), o;
}
const g = (n) => [...new Set(n)].sort((t, r) => (t + 6) % 7 - (r + 6) % 7);
function q(n, t) {
  if (n.freq === "none") return null;
  const r = { freq: n.freq, interval: h(n.interval, 1, Y) };
  if (n.freq === "WEEKLY") {
    const e = n.weekdays.length > 0 ? n.weekdays : [t.getDay()];
    r.byDay = g(e).map((o) => ({ weekday: o }));
  }
  if (n.freq === "MONTHLY") {
    const e = w(t).find((o) => o.mode === n.monthly) ?? { mode: "day" };
    e.mode === "nth" ? r.byDay = [{ weekday: e.weekday, nth: e.nth }] : e.mode === "lastWeekday" ? r.byDay = [{ weekday: e.weekday, nth: -1 }] : e.mode === "lastDay" && (r.byMonthDay = [-1]);
  }
  if (n.end === "count" && (r.count = h(n.count, 1, b)), n.end === "until" && n.until) {
    const e = n.until;
    r.until = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 23, 59, 59, 999);
  }
  return s(r);
}
function N(n, t) {
  const r = R(t);
  if (!n || !n.trim()) return { form: r, custom: !1 };
  let e;
  try {
    e = M(n);
  } catch {
    return { form: r, custom: !0 };
  }
  const o = {
    ...r,
    freq: e.freq,
    interval: e.interval ?? 1,
    end: e.count !== void 0 ? "count" : e.until !== void 0 ? "until" : "never",
    count: e.count ?? r.count,
    until: e.until ? new Date(e.until.getFullYear(), e.until.getMonth(), e.until.getDate()) : null
  };
  if (e.freq === "WEEKLY" && (o.weekdays = e.byDay?.length ? e.byDay.map((u) => u.weekday) : [t.getDay()]), e.freq === "MONTHLY") {
    const u = e.byDay?.[0];
    e.byMonthDay?.length === 1 && e.byMonthDay[0] === -1 ? o.monthly = "lastDay" : u && u.nth === -1 ? o.monthly = "lastWeekday" : u && u.nth !== void 0 ? o.monthly = "nth" : o.monthly = "day";
  }
  const a = q(o, t), y = s(e), i = e.freq === "MONTHLY" && e.byMonthDay?.length === 1 && e.byMonthDay[0] === t.getDate() && !e.byDay;
  return a === y || i && a === s({ ...e, byMonthDay: void 0 }) || e.freq === "WEEKLY" && !e.byDay?.length && a === s({ ...e, byDay: [{ weekday: t.getDay() }] }) ? { form: o, custom: !1 } : { form: r, custom: !0 };
}
const v = {
  DAILY: "recurrence.everyDays",
  WEEKLY: "recurrence.everyWeeks",
  MONTHLY: "recurrence.everyMonths",
  YEARLY: "recurrence.everyYears"
}, L = {
  1: "recurrence.nth1",
  2: "recurrence.nth2",
  3: "recurrence.nth3",
  4: "recurrence.nth4",
  [-1]: "recurrence.nthLast"
}, d = new Date(2026, 0, 4), D = (n, t) => new Intl.DateTimeFormat(t, { weekday: "long" }).format(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
function S(n, t, r) {
  const { t: e, locale: o } = r;
  if (!n || !n.trim()) return e("recurrence.none");
  const { form: a, custom: y } = N(n, t);
  if (y || a.freq === "none") return e("recurrence.custom");
  const i = e(v[a.freq], { n: a.interval });
  let c = i;
  if (a.freq === "WEEKLY") {
    const u = new Intl.ListFormat(o, { type: "conjunction", style: "long" }).format(
      g(a.weekdays).map((l) => D(l, o))
    );
    c = e("recurrence.on", { every: i, when: u });
  } else if (a.freq === "MONTHLY") {
    const u = w(t).find((l) => l.mode === a.monthly) ?? { mode: "day", day: t.getDate() };
    u.mode === "day" ? c = e("recurrence.onDay", { every: i, day: u.day ?? t.getDate() }) : u.mode === "lastDay" ? c = e("recurrence.onLastDay", { every: i }) : c = e("recurrence.onNth", {
      every: i,
      nth: e(L[u.mode === "lastWeekday" ? -1 : u.nth]),
      weekday: D(u.weekday, o)
    });
  } else a.freq === "YEARLY" && (c = e("recurrence.on", {
    every: i,
    when: new Intl.DateTimeFormat(o, { day: "numeric", month: "long" }).format(t)
  }));
  return a.end === "count" ? e("recurrence.times", { rule: c, count: a.count }) : a.end === "until" && a.until ? e("recurrence.until", {
    rule: c,
    date: new Intl.DateTimeFormat(o, { day: "numeric", month: "short", year: "numeric" }).format(a.until)
  }) : c;
}
const m = { minutes: 1, hours: 60, days: 1440, weeks: 10080 }, W = [0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080];
function O(n) {
  return [...new Set(n.filter((t) => Number.isFinite(t) && t >= 0 && Number.isInteger(t)))].sort((t, r) => t - r);
}
function F(n) {
  if (n <= 0) return { amount: 0, unit: "minutes" };
  for (const t of ["weeks", "days", "hours"])
    if (n % m[t] === 0) return { amount: n / m[t], unit: t };
  return { amount: n, unit: "minutes" };
}
function H(n, t) {
  return Math.max(0, Math.round(n) * m[t]);
}
const T = {
  minutes: "reminder.minutes",
  hours: "reminder.hours",
  days: "reminder.days",
  weeks: "reminder.weeks"
};
function K(n, t) {
  if (n <= 0) return t("reminder.atStart");
  const { amount: r, unit: e } = F(n);
  return t(T[e], { n: r });
}
export {
  b as MAX_COUNT,
  Y as MAX_INTERVAL,
  W as REMINDER_PRESETS,
  R as defaultRecurrenceForm,
  S as describeRecurrence,
  K as describeReminder,
  w as monthlyChoices,
  O as normalizeReminders,
  N as recurrenceFormFromRule,
  F as reminderParts,
  H as reminderToMinutes,
  q as ruleFromRecurrenceForm
};
//# sourceMappingURL=index112.js.map

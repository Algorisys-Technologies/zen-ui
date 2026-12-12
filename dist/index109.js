import { jsxs as z, jsx as a } from "react/jsx-runtime";
import * as l from "react";
import { eventCalendarRange as O, shiftEventCalendarAnchor as N, eventCalendarTitle as F, formatEventTimeRange as G } from "./index113.js";
import { eventRowPx as _, eventHourPx as j } from "./index265.js";
import { refocusCalendarEvent as k } from "./index266.js";
import { calendarFollow as B } from "./index264.js";
import { Button as v } from "./index71.js";
import { Icon as T } from "./index63.js";
import { useLocale as q } from "./index90.js";
import { CalendarAgenda as U } from "./index267.js";
import { CalendarMonth as $ } from "./index268.js";
import { CalendarTimeGrid as J } from "./index269.js";
import { registerMessages as Q } from "./index246.js";
import { CALENDAR_MESSAGES as X } from "./index270.js";
import { cn as Y } from "./index204.js";
Q(X);
const Z = {
  month: "eventCalendar.views.month",
  week: "eventCalendar.views.week",
  workWeek: "eventCalendar.views.workWeek",
  day: "eventCalendar.views.day",
  agenda: "eventCalendar.views.agenda"
}, K = ["month", "week", "day", "agenda"];
function ve(n) {
  const t = q(), f = l.useId(), c = n.views?.length ? n.views : K, [b, A] = l.useState(
    () => n.defaultView ?? (c.includes("week") ? "week" : c[0])
  ), [I, R] = l.useState(() => n.defaultDate ?? /* @__PURE__ */ new Date()), [M, V] = l.useState(null), [W, y] = l.useState(""), s = l.useRef(null), [L, P] = l.useState(() => /* @__PURE__ */ new Date()), D = n.now !== void 0;
  l.useEffect(() => {
    if (D) return;
    const e = setInterval(() => P(/* @__PURE__ */ new Date()), 6e4);
    return () => clearInterval(e);
  }, [D]);
  const i = n.view ?? b, d = n.date ?? I, E = n.now ?? L, m = l.useMemo(
    () => ({
      weekStartsOn: n.weekStartsOn,
      nonWorkingDays: n.nonWorkingDays,
      agendaDays: n.agendaDays,
      locale: t.locale
    }),
    [n.weekStartsOn, n.nonWorkingDays, n.agendaDays, t.locale]
  ), r = l.useRef(null);
  l.useEffect(() => {
    const e = r.current;
    if (!e) return;
    if (i === "agenda") {
      r.current = null;
      return;
    }
    const o = B(e, n.events ?? [], O(i, d, m));
    o.done && (r.current = null, o.date && (S(o.date), k(s.current ?? void 0, e.id)));
  }, [n.events]);
  const x = (e) => {
    r.current = null, n.view === void 0 && A(e), n.onViewChange?.(e);
  }, S = (e) => {
    n.date === void 0 && R(e), n.onDateChange?.(e);
  }, u = (e) => {
    r.current = null, S(e);
  }, w = (e) => e.allDay ? t.t("eventCalendar.allDay") : G(e.start, e.end, t.locale), g = (e) => {
    y(""), requestAnimationFrame(() => y(e));
  }, h = {
    props: n,
    loc: t,
    view: i,
    anchor: d,
    now: E,
    options: m,
    hourPx: Math.max(24, j(n.density, n.hourHeight)),
    rowPx: _(n.density),
    snap: Math.max(1, n.snapMinutes ?? 15),
    root: () => s.current,
    hintId: f,
    preview: M,
    setPreview: V,
    editable: (e) => n.onEventChange !== void 0 && !e.readOnly && (n.canEditEvent?.(e) ?? !0),
    selectable: n.onSlotSelect !== void 0,
    canGoToDay: c.includes("day"),
    goToDay: (e) => {
      u(e), x("day");
    },
    setDate: u,
    openEvent: (e) => n.onEventClick?.(e),
    toggleTask: (e) => {
      n.onTaskToggle?.(e, !e.done), k(s.current ?? void 0, e.id, "checkbox");
    },
    selectSlot: (e) => {
      n.onSlotSelect?.(e), g(t.t("eventCalendar.newEvent", { time: w(e) }));
    },
    propose: (e, o, H, C) => {
      r.current = C ? { id: e.id, from: e.start.getTime() } : null, n.onEventChange?.({
        event: e,
        start: o.start,
        end: o.end,
        allDay: o.allDay,
        kind: H,
        source: C ? "keyboard" : "pointer"
      }), g(t.t("eventCalendar.proposed", { title: e.title, time: w(o) })), C && k(s.current ?? void 0, e.id);
    },
    timeLabel: w,
    announce: g
  };
  return /* @__PURE__ */ z(
    "div",
    {
      ref: s,
      className: Y("zen-flex zen-w-full zen-flex-col zen-gap-3", n.className),
      style: n.style,
      "aria-label": t.t("eventCalendar.calendar"),
      role: "region",
      children: [
        !n.hideToolbar && /* @__PURE__ */ z("div", { className: "zen-flex zen-flex-wrap zen-items-center zen-gap-2", children: [
          /* @__PURE__ */ a(
            v,
            {
              variant: "outline",
              size: "sm",
              "aria-label": t.t("eventCalendar.previous"),
              onClick: () => u(N(i, d, -1, m)),
              children: /* @__PURE__ */ a(T, { name: "chevron-left", size: 14, className: "rtl:zen-rotate-180" })
            }
          ),
          /* @__PURE__ */ a(v, { variant: "outline", size: "sm", onClick: () => u(E), children: t.t("eventCalendar.today") }),
          /* @__PURE__ */ a(
            v,
            {
              variant: "outline",
              size: "sm",
              "aria-label": t.t("eventCalendar.next"),
              onClick: () => u(N(i, d, 1, m)),
              children: /* @__PURE__ */ a(T, { name: "chevron-right", size: 14, className: "rtl:zen-rotate-180" })
            }
          ),
          /* @__PURE__ */ a("span", { className: "zen-mx-1 zen-text-base zen-font-semibold zen-text-zen-foreground", "aria-live": "polite", children: F(i, d, m) }),
          /* @__PURE__ */ z("div", { className: "zen-ms-auto zen-flex zen-flex-wrap zen-items-center zen-gap-2", children: [
            n.toolbarActions,
            c.length > 1 && /* @__PURE__ */ a("div", { className: "zen-flex zen-gap-1", role: "group", "aria-label": t.t("eventCalendar.view"), children: c.map((e) => /* @__PURE__ */ a(v, { variant: i === e ? "solid" : "outline", size: "sm", "aria-pressed": i === e, onClick: () => x(e), children: t.t(Z[e]) }, e)) })
          ] })
        ] }),
        i === "month" ? /* @__PURE__ */ a($, { cal: h }) : i === "agenda" ? /* @__PURE__ */ a(U, { cal: h }) : /* @__PURE__ */ a(J, { cal: h }),
        /* @__PURE__ */ a("span", { id: f, className: "zen-sr-only", children: t.t("eventCalendar.editHint") }),
        /* @__PURE__ */ a("span", { id: `${f}-slot`, className: "zen-sr-only", children: t.t("eventCalendar.slotHint") }),
        /* @__PURE__ */ a("div", { className: "zen-sr-only", "aria-live": "polite", "aria-atomic": "true", children: W })
      ]
    }
  );
}
export {
  ve as EventCalendar
};
//# sourceMappingURL=index109.js.map

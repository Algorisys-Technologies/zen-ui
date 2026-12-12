import { jsx as s, jsxs as g } from "react/jsx-runtime";
import * as l from "react";
import { monthGrid as O, segmentSpanning as L, weekdayLabels as j, eventCalendarRange as B, eventDayRange as G, calendarDayDiff as K, isSpanning as _, agendaGroups as q, sameTimeDaysLater as d } from "./index113.js";
import { calendarDayKey as C, startCalendarGesture as H } from "./index266.js";
import { Popover as I, PopoverTrigger as U, PopoverContent as W } from "./index35.js";
import { CalendarDayList as V } from "./index267.js";
import { CalendarEventItem as X } from "./index315.js";
import { NO_EVENTS as J, isRtl as Q } from "./index316.js";
import { cn as y } from "./index204.js";
const M = 28;
function ie({ cal: n }) {
  const { loc: i, props: z } = n, u = z.events ?? J, m = Math.max(1, z.maxEventsPerDay ?? 3), w = l.useMemo(
    () => O(n.anchor, { ...n.options, now: n.now }),
    [n.anchor, n.options, n.now]
  ), x = l.useMemo(
    () => w.map((e) => ({ week: e, layout: L(u, e.map((o) => o.date), { maxSlots: m }) })),
    [w, u, m]
  ), N = l.useMemo(() => j(n.options.weekStartsOn ?? 1, i.locale, "short"), [n.options.weekStartsOn, i.locale]), $ = M + m * (n.rowPx + 2) + 4, c = (e) => new Intl.DateTimeFormat(i.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(e), D = l.useRef(null), k = B("month", n.anchor, n.options), P = (e) => e >= k.start && e < k.end, [S, h] = l.useState(n.anchor), R = `${n.anchor.getFullYear()}-${n.anchor.getMonth()}`;
  l.useEffect(() => {
    h((e) => {
      if (e.getMonth() === n.anchor.getMonth() && e.getFullYear() === n.anchor.getFullYear()) return e;
      const o = new Date(n.anchor.getFullYear(), n.anchor.getMonth() + 1, 0).getDate();
      return new Date(n.anchor.getFullYear(), n.anchor.getMonth(), Math.min(e.getDate(), o));
    });
  }, [R]);
  const f = n.canGoToDay ? "day" : n.selectable ? "select" : null, A = (e) => {
    f === "day" ? n.goToDay(e) : f === "select" && n.selectSlot({ start: e, end: d(e, 1), allDay: !0 });
  }, E = (e, o) => {
    const t = Q(e.currentTarget), r = n.options.weekStartsOn ?? 1;
    let a = null;
    if (e.key === "ArrowRight") a = d(o, t ? -1 : 1);
    else if (e.key === "ArrowLeft") a = d(o, t ? 1 : -1);
    else if (e.key === "ArrowDown") a = d(o, 7);
    else if (e.key === "ArrowUp") a = d(o, -7);
    else if (e.key === "Home") a = d(o, -((o.getDay() - r + 7) % 7));
    else if (e.key === "End") a = d(o, 6 - (o.getDay() - r + 7) % 7);
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const p = new Date(o.getFullYear(), o.getMonth() + (e.key === "PageDown" ? 1 : -1), 1), Y = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate();
      a = new Date(p.getFullYear(), p.getMonth(), Math.min(o.getDate(), Y));
    }
    if (!a) return;
    e.preventDefault(), h(a), (a.getMonth() !== n.anchor.getMonth() || !P(a)) && n.setDate(a);
    const b = C(a);
    requestAnimationFrame(() => D.current?.querySelector(`[data-cal-cell="${b}"] [data-cal-daynum]`)?.focus());
  }, F = (e) => {
    const o = n.root();
    if (!o || !n.selectable) return;
    const t = e.target;
    t.closest("[data-cal-event]") || t.closest("button") || H({
      event: e.nativeEvent,
      target: e.currentTarget,
      root: o,
      kind: "select",
      surface: "day",
      snap: n.snap,
      newEventMinutes: z.newEventMinutes ?? 60,
      onPreview: (r) => n.setPreview(r ? { kind: "select", surface: "day", span: r } : null),
      onCommit: (r) => n.selectSlot(r),
      onClick: (r) => r && n.selectSlot(r)
    });
  }, v = n.preview && n.preview.surface === "day" ? G(n.preview.span) : null, T = (e) => v !== null && e >= v.start && e < v.end;
  return /* @__PURE__ */ s("div", { ref: D, className: "zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border", children: /* @__PURE__ */ g("div", { className: "zen-min-w-[560px]", children: [
    /* @__PURE__ */ s("div", { className: y("zen-grid zen-grid-cols-7 zen-border-b zen-border-zen-border zen-bg-zen-muted", z.headerClassName), children: N.map((e, o) => /* @__PURE__ */ s("div", { className: "zen-px-2 zen-py-1.5 zen-text-center zen-text-xs zen-font-medium zen-text-zen-muted-fg", children: e }, o)) }),
    x.map((e, o) => (
      /* The divider is the row's own bottom border, which the last row
         does not have; it gets that pixel back so all six weeks have the
         same room inside. */
      /* @__PURE__ */ g(
        "div",
        {
          className: "zen-relative zen-border-b zen-border-zen-border last:zen-border-b-0",
          style: { height: `${$ + (o < x.length - 1 ? 1 : 0)}px` },
          children: [
            /* @__PURE__ */ s("div", { className: "zen-absolute zen-inset-0 zen-grid zen-grid-cols-7", children: e.week.map((t, r) => {
              const a = y(
                "zen-flex zen-h-6 zen-min-w-6 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-xs zen-font-medium",
                t.today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : t.inMonth ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg"
              );
              return /* @__PURE__ */ s(
                "div",
                {
                  "data-cal-cell": C(t.date),
                  "data-cal-month-cell": "",
                  onPointerDown: F,
                  className: y(
                    "zen-flex zen-items-start zen-justify-end zen-border-s zen-border-zen-border zen-p-1 first:zen-border-s-0",
                    t.nonWorking && "zen-bg-zen-muted",
                    T(t.date) && "zen-bg-zen-primary-soft",
                    n.selectable && "zen-cursor-cell",
                    z.dayClassName?.(t.date)
                  ),
                  children: f ? /* @__PURE__ */ s(
                    "button",
                    {
                      type: "button",
                      "data-cal-daynum": "",
                      tabIndex: K(t.date, S) === 0 ? 0 : -1,
                      "aria-label": f === "day" ? i.t("eventCalendar.goToDay", { date: c(t.date) }) : i.t("eventCalendar.newEvent", { time: c(t.date) }),
                      "aria-current": t.today ? "date" : void 0,
                      onClick: () => {
                        h(t.date), A(t.date);
                      },
                      onKeyDown: (b) => E(b, t.date),
                      className: y(
                        a,
                        "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                        !t.today && "hover:zen-bg-zen-muted"
                      ),
                      children: t.date.getDate()
                    }
                  ) : /* @__PURE__ */ s("span", { className: a, children: t.date.getDate() })
                },
                r
              );
            }) }),
            /* @__PURE__ */ g(
              "div",
              {
                className: "zen-pointer-events-none zen-absolute zen-inset-0 zen-grid zen-grid-cols-7 zen-gap-y-0.5 zen-px-px",
                style: { gridTemplateRows: `${M}px repeat(${m}, ${n.rowPx}px)` },
                children: [
                  e.layout.segments.filter((t) => t.visible).map((t) => {
                    const r = u[t.index], a = _(r) || t.endCol - t.startCol > 1 || t.continuesBefore || t.continuesAfter;
                    return /* @__PURE__ */ s(
                      X,
                      {
                        cal: n,
                        event: r,
                        variant: a ? "bar" : "chip",
                        surface: "day",
                        weekRows: !0,
                        resizable: !!r.allDay && !t.continuesAfter,
                        continuesBefore: t.continuesBefore,
                        continuesAfter: t.continuesAfter,
                        className: "zen-pointer-events-auto zen-mx-0.5",
                        style: { gridColumn: `${t.startCol + 1} / ${t.endCol + 1}`, gridRow: `${t.slot + 2}` }
                      },
                      `${r.id}:${t.startCol}`
                    );
                  }),
                  e.layout.hidden.map(
                    (t, r) => t > 0 ? /* @__PURE__ */ g(I, { children: [
                      /* @__PURE__ */ s(
                        U,
                        {
                          "data-cal-more": "",
                          "aria-label": i.t("eventCalendar.moreLabel", { count: t, date: c(e.week[r].date) }),
                          className: "zen-pointer-events-auto zen-mx-0.5 zen-truncate zen-rounded-zen-sm zen-px-1.5 zen-text-start zen-text-xs zen-font-medium zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                          style: { gridColumn: `${r + 1}`, gridRow: `${m + 1}` },
                          children: i.t("eventCalendar.more", { count: t })
                        }
                      ),
                      /* @__PURE__ */ g(W, { className: "zen-w-80 zen-p-2", "aria-label": i.t("eventCalendar.eventsOn", { date: c(e.week[r].date) }), children: [
                        /* @__PURE__ */ s("p", { className: "zen-m-0 zen-mb-1 zen-px-1.5 zen-text-sm zen-font-semibold zen-text-zen-foreground", children: c(e.week[r].date) }),
                        /* @__PURE__ */ s(
                          V,
                          {
                            cal: n,
                            events: u,
                            items: q(u, { start: e.week[r].date, end: d(e.week[r].date, 1) })[0]?.items ?? []
                          }
                        )
                      ] })
                    ] }, `more-${r}`) : null
                  )
                ]
              }
            )
          ]
        },
        o
      )
    ))
  ] }) });
}
export {
  ie as CalendarMonth
};
//# sourceMappingURL=index268.js.map

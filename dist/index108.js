import { jsxs as l, jsx as i, Fragment as ye } from "react/jsx-runtime";
import * as c from "react";
import { cn as w } from "./index204.js";
import "./index213.js";
import "./index28.js";
import { planningColumns as Ne, planningAxis as Ce, planningRange as Ae, nowPct as Ie, placeAppointment as q, layoutLanes as ke, shiftPlanningAnchor as j, planningRangeLabel as De, formatTimeRange as L, planningKeyboardMove as Pe } from "./index262.js";
import { startPlanningGesture as Le } from "./index263.js";
import { calendarFollow as Re } from "./index264.js";
import "./index112.js";
import "./index115.js";
import { calendarLanePx as Se } from "./index265.js";
import { Button as v } from "./index71.js";
import { Icon as R } from "./index63.js";
import { useLocale as $e } from "./index90.js";
const Te = {
  default: "zen-bg-zen-muted zen-text-zen-foreground zen-border-zen-border",
  info: "zen-bg-zen-info-soft zen-text-zen-info zen-border-zen-info",
  success: "zen-bg-zen-success-soft zen-text-zen-success zen-border-zen-success",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning zen-border-zen-warning",
  error: "zen-bg-zen-error-soft zen-text-zen-error zen-border-zen-error"
}, Ee = {
  day: "planningCalendar.views.day",
  week: "planningCalendar.views.week",
  month: "planningCalendar.views.month"
}, Me = ["day", "week", "month"], Ke = 3, Ye = ({
  rows: u,
  defaultView: U,
  view: S,
  onViewChange: G,
  views: X,
  defaultDate: J,
  date: $,
  onDateChange: Q,
  onAppointmentClick: T,
  now: Y,
  hideToolbar: Z,
  emptyMessage: O,
  toolbarActions: y,
  onAppointmentChange: E,
  canEditAppointment: ee,
  allowRowChange: h,
  snapMinutes: ne,
  renderAppointment: M,
  appointmentClassName: te,
  weekStartsOn: m = 1,
  dayStartHour: re,
  dayEndHour: ae,
  hourStep: ie,
  workingHours: se,
  nonWorkingDays: oe,
  laneHeight: le,
  density: de,
  className: ce
}) => {
  const o = $e(), x = Math.max(14, Se(de, le)), [ze, ue] = c.useState(U ?? "week"), [me, pe] = c.useState(J ?? /* @__PURE__ */ new Date()), K = c.useId(), N = c.useRef(null), W = c.useRef(null), d = S ?? ze, p = $ ?? me, C = Y ?? /* @__PURE__ */ new Date(), _ = Math.max(1, ne ?? 15), fe = (e) => {
    S === void 0 && ue(e), G?.(e);
  }, F = (e) => {
    $ === void 0 && pe(e), Q?.(e);
  }, A = Ne(d, p, {
    now: C,
    weekStartsOn: m,
    dayStartHour: re,
    dayEndHour: ae,
    hourStep: ie,
    workingHours: se,
    nonWorkingDays: oe
  }), f = Ce(A, Ae(d, p, m)), V = Ie(f, C), I = (u ?? []).map((e) => {
    const t = e.appointments.map((a) => ({ appointment: a, placement: q(a, f) })).filter(
      (a) => a.placement !== null
    ), { lanes: r, laneCount: n } = ke(t.map((a) => a.appointment));
    return {
      row: e,
      blocks: t.map((a, s) => ({ ...a, lane: r[s] })),
      laneCount: Math.max(n, 1)
    };
  }), k = (e, t) => !!E && !e.busy && (ee?.(e, t) ?? !0), [b, be] = c.useState(null), [ge, he] = c.useState(""), g = c.useRef(null), B = (e) => {
    let t = 0;
    const r = () => {
      const n = N.current;
      if (!n) return;
      const a = n.querySelector(`[data-plan-appointment="${CSS.escape(e)}"]`), s = n.ownerDocument.activeElement;
      if (!(a && s === a) && !(s && s !== n.ownerDocument.body && !n.contains(s))) {
        if (a) {
          a.focus();
          return;
        }
        ++t < 6 && requestAnimationFrame(r);
      }
    };
    requestAnimationFrame(r);
  }, H = (e, t, r, n) => {
    const a = (u ?? []).find((z) => z.id === r.rowId) ?? t;
    g.current = n === "keyboard" ? { id: e.id, from: e.start.getTime() } : null, E?.({ appointment: e, row: t, toRow: a, start: r.start, end: r.end, source: n });
    const s = L(r.start, r.end);
    he(
      a.id === t.id ? o.t("planningCalendar.proposed", { title: e.title, time: s }) : o.t("planningCalendar.proposedRow", { title: e.title, row: a.title, time: s })
    ), n === "keyboard" && B(e.id);
  };
  c.useEffect(() => {
    const e = g.current;
    if (!e) return;
    const t = Re(e, (u ?? []).flatMap((r) => r.appointments), f);
    t.done && (g.current = null, t.date && (F(t.date), B(e.id)));
  }, [u]);
  const D = (e) => {
    g.current = null, F(e);
  }, xe = (e, t, r) => {
    const n = N.current;
    !n || !k(t, r) || Le({
      // React's synthetic event: the native one, and the element pressed
      // (the native currentTarget is React's root, not the block).
      event: e.nativeEvent,
      target: e.currentTarget,
      root: n,
      axis: f,
      view: d,
      snapMinutes: _,
      appointment: t,
      rowId: r.id,
      allowRowChange: !!h,
      scroller: W.current,
      onPreview: (a) => be(a ? { id: t.id, move: a } : null),
      onCommit: (a) => H(t, r, a, "pointer")
    });
  }, we = (e, t, r) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !k(t, r)) return;
    let n = null;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!h) return;
      const a = u ?? [], s = a[a.findIndex((z) => z.id === r.id) + (e.key === "ArrowDown" ? 1 : -1)];
      if (!s) return;
      n = { start: t.start, end: t.end, rowId: s.id };
    } else {
      const a = getComputedStyle(e.currentTarget).direction === "rtl", s = Pe(t, e.key, { view: d, rtl: a, snapMinutes: _ });
      if (!s) return;
      n = { ...s, rowId: r.id };
    }
    e.preventDefault(), e.stopPropagation(), H(t, r, n, "keyboard");
  }, ve = (e) => {
    if (!b || b.move.rowId !== e) return null;
    const t = q(b.move, f);
    return t ? { ...b, placement: t } : null;
  };
  return (
    /* w-full, because the grid is a chart: shrink-wrapped to its content it
       reports a 490px week whose columns are too narrow to read, and the caller
       cannot fix that from outside without knowing the internals. */
    /* @__PURE__ */ l("div", { ref: N, className: w("zen-flex zen-w-full zen-flex-col zen-gap-3", ce), children: [
      !Z && (I.length > 0 || !!y) && /* @__PURE__ */ l("div", { className: "zen-flex zen-flex-wrap zen-items-center zen-gap-2", children: [
        /* @__PURE__ */ i(
          v,
          {
            variant: "outline",
            size: "sm",
            "aria-label": o.t("planningCalendar.previous"),
            onClick: () => D(j(d, p, -1, m)),
            children: /* @__PURE__ */ i(R, { name: "chevron-left", size: 14, className: "rtl:zen-rotate-180" })
          }
        ),
        /* @__PURE__ */ i(v, { variant: "outline", size: "sm", onClick: () => D(C), children: o.t("planningCalendar.today") }),
        /* @__PURE__ */ i(
          v,
          {
            variant: "outline",
            size: "sm",
            "aria-label": o.t("planningCalendar.next"),
            onClick: () => D(j(d, p, 1, m)),
            children: /* @__PURE__ */ i(R, { name: "chevron-right", size: 14, className: "rtl:zen-rotate-180" })
          }
        ),
        /* @__PURE__ */ i("span", { className: "zen-mx-1 zen-text-sm zen-font-medium zen-text-zen-foreground", children: De(d, p, m) }),
        /* @__PURE__ */ i("div", { className: "zen-ms-auto zen-flex zen-gap-1", role: "group", "aria-label": o.t("planningCalendar.view"), children: (X ?? Me).map((e) => /* @__PURE__ */ i(
          v,
          {
            variant: d === e ? "solid" : "outline",
            size: "sm",
            "aria-pressed": d === e,
            onClick: () => {
              g.current = null, fe(e);
            },
            children: o.t(Ee[e])
          },
          e
        )) }),
        y ? /* @__PURE__ */ i("div", { className: "zen-flex zen-flex-wrap zen-items-center zen-gap-2", children: y }) : null
      ] }),
      I.length === 0 ? /* @__PURE__ */ i("p", { className: "zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg", children: O ?? o.t("planningCalendar.noResources") }) : (
        /* One horizontal scroller holding the header and every row, so the time
           axis and the blocks under it cannot scroll out of alignment — the
           failure you get from scrolling them as two panes. */
        /* @__PURE__ */ i("div", { ref: W, className: "zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border", children: /* @__PURE__ */ l("div", { className: "zen-min-w-[45rem]", children: [
          /* @__PURE__ */ l("div", { className: "zen-flex zen-border-b zen-border-zen-border zen-bg-zen-muted", children: [
            /* @__PURE__ */ i("div", { className: "zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2 zen-text-xs zen-font-semibold zen-text-zen-muted-fg", children: o.t("planningCalendar.resource") }),
            /* @__PURE__ */ i("div", { className: "zen-flex zen-flex-1", children: A.map((e) => /* @__PURE__ */ l(
              "div",
              {
                className: w(
                  "zen-flex-1 zen-border-e zen-border-zen-border zen-px-1 zen-py-2 zen-text-center last:zen-border-e-0",
                  e.nonWorking && "zen-bg-zen-muted",
                  e.today && "zen-bg-zen-primary-soft"
                ),
                children: [
                  /* @__PURE__ */ i("div", { className: "zen-text-xs zen-font-medium zen-text-zen-foreground", children: e.label }),
                  e.sublabel && /* @__PURE__ */ i("div", { className: "zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg", children: e.sublabel })
                ]
              },
              e.start.getTime()
            )) })
          ] }),
          I.map((e) => {
            const t = ve(e.row.id);
            return /* @__PURE__ */ l(
              "div",
              {
                className: "zen-flex zen-border-b zen-border-zen-border last:zen-border-b-0",
                children: [
                  /* @__PURE__ */ l("div", { className: "zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2", children: [
                    /* @__PURE__ */ i("div", { className: "zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground", children: e.row.title }),
                    e.row.subtitle && /* @__PURE__ */ i("div", { className: "zen-truncate zen-text-xs zen-text-zen-muted-fg", children: e.row.subtitle })
                  ] }),
                  /* @__PURE__ */ l(
                    "div",
                    {
                      "data-plan-lane": e.row.id,
                      className: "zen-relative zen-flex-1",
                      style: { minHeight: `${e.laneCount * x + 8}px` },
                      children: [
                        /* @__PURE__ */ i("div", { "aria-hidden": "true", className: "zen-absolute zen-inset-0 zen-flex", children: A.map((r) => /* @__PURE__ */ i(
                          "div",
                          {
                            className: w(
                              "zen-flex-1 zen-border-e zen-border-zen-border last:zen-border-e-0",
                              r.nonWorking && "zen-bg-zen-muted",
                              r.today && "zen-bg-zen-primary-soft"
                            )
                          },
                          r.start.getTime()
                        )) }),
                        V !== null && /* @__PURE__ */ i(
                          "div",
                          {
                            "aria-hidden": "true",
                            className: "zen-absolute zen-top-0 zen-bottom-0 zen-w-px zen-bg-zen-error",
                            style: { insetInlineStart: `${V}%` }
                          }
                        ),
                        e.blocks.map((r) => {
                          const { appointment: n } = r, a = k(n, e.row), s = r.placement.widthPct < Ke, z = L(n.start, n.end);
                          return /* @__PURE__ */ l(
                            "button",
                            {
                              type: "button",
                              "data-plan-appointment": n.id,
                              onClick: () => T?.(n, e.row),
                              onPointerDown: (P) => xe(P, n, e.row),
                              onKeyDown: (P) => we(P, n, e.row),
                              "aria-describedby": a ? K : void 0,
                              "aria-keyshortcuts": a ? h ? "Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown" : "Alt+ArrowLeft Alt+ArrowRight" : void 0,
                              "aria-busy": n.busy || void 0,
                              className: w(
                                "zen-absolute zen-flex zen-items-center zen-gap-1 zen-overflow-hidden zen-rounded-zen-sm zen-border zen-px-1.5 zen-text-start zen-text-xs",
                                "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                                Te[n.state ?? "default"],
                                /* Square off the cut edge so a block continuing past the
                                   view does not look like it ends there. */
                                r.placement.clippedStart && "zen-rounded-s-none zen-border-s-0",
                                r.placement.clippedEnd && "zen-rounded-e-none zen-border-e-0",
                                T && "hover:zen-brightness-95",
                                a && "zen-cursor-grab",
                                n.busy && "zen-cursor-wait zen-opacity-60",
                                b?.id === n.id && "zen-opacity-40",
                                te?.(n, e.row)
                              ),
                              style: {
                                insetInlineStart: `${r.placement.startPct}%`,
                                width: `${r.placement.widthPct}%`,
                                top: `${r.lane * x + 4}px`,
                                height: `${x - 6}px`,
                                /* A long press starts a touch drag, so it must not
                                   select text or open the iOS callout. */
                                ...a ? { userSelect: "none", WebkitTouchCallout: "none" } : {}
                              },
                              title: `${n.title} · ${z}`,
                              children: [
                                /* @__PURE__ */ i("span", { className: "zen-sr-only", children: z }),
                                n.busy && /* @__PURE__ */ i("span", { className: "zen-sr-only", children: o.t("planningCalendar.busy") }),
                                M ? M(n, { row: e.row, compact: s, timeLabel: z }) : !s && /* @__PURE__ */ l(ye, { children: [
                                  n.icon && /* @__PURE__ */ i(R, { name: n.icon, size: 12, className: "zen-shrink-0" }),
                                  /* @__PURE__ */ i("span", { className: "zen-truncate zen-font-medium", children: n.title }),
                                  n.subtitle && /* @__PURE__ */ i("span", { className: "zen-truncate zen-opacity-70", children: n.subtitle })
                                ] })
                              ]
                            },
                            n.id
                          );
                        }),
                        t && /* @__PURE__ */ i(
                          "div",
                          {
                            "aria-hidden": "true",
                            "data-plan-ghost": "",
                            className: "zen-pointer-events-none zen-absolute zen-z-10 zen-flex zen-items-center zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-text-xs zen-font-medium zen-text-zen-foreground",
                            style: {
                              insetInlineStart: `${t.placement.startPct}%`,
                              width: `${t.placement.widthPct}%`,
                              top: "4px",
                              height: `${x - 6}px`
                            },
                            children: /* @__PURE__ */ i("span", { className: "zen-truncate", children: L(t.move.start, t.move.end) })
                          }
                        )
                      ]
                    }
                  )
                ]
              },
              e.row.id
            );
          })
        ] }) })
      ),
      /* @__PURE__ */ i("span", { id: K, className: "zen-sr-only", children: o.t(h ? "planningCalendar.editHintRows" : "planningCalendar.editHint") }),
      /* @__PURE__ */ i("div", { className: "zen-sr-only", "aria-live": "polite", "aria-atomic": "true", children: ge })
    ] })
  );
};
export {
  Ye as PlanningCalendar
};
//# sourceMappingURL=index108.js.map

import { jsx as n, jsxs as L, Fragment as Ce } from "react/jsx-runtime";
import * as a from "react";
import { cn as G } from "./index204.js";
import "./index214.js";
import "./index28.js";
import { nowPct as Ye } from "./index265.js";
import "./index112.js";
import { ganttFitUnit as Je, ganttFitHourStep as Qe, ganttRange as Ge, ganttContinuousRange as Ze, ganttRangeColumns as _e, ganttViewUnit as Ee, ganttColumns as et, ganttPaneColumns as tt, ganttColumnWidths as nt, ganttHeaderGroups as rt, ganttColumnWindow as it, ganttRowWindow as ot, shiftGanttAnchor as Re, ganttSpanLabel as st, ganttRangeLabel as at } from "./index115.js";
import { Button as ue } from "./index71.js";
import { Icon as Ae } from "./index63.js";
import { useLocale as lt } from "./index90.js";
import { useIsomorphicLayoutEffect as te } from "./index207.js";
const ct = 36, dt = 44, ye = 22, Tt = 14, Fe = {
  day: 56,
  week: 128,
  month: 44,
  /* Sized to FIT, not to breathe: a year you have to scroll sideways to reach
     December in is not showing you the year, which is the only reason the view
     exists. 14 × 72 and 12 × 80 both land near 1000px — inside a normal content
     column — and "13 Jul" and "Sep" are comfortable at those widths. */
  quarter: 72,
  year: 80
}, ut = {
  hour: 40,
  day: 20,
  /* 26, not the quarter view's 72: a fit week column draws "13" with the month
     only where it changes, not "13 Jul" twenty times over. */
  week: 26,
  month: 30
}, Pe = { min: 64, max: 180 }, ht = {
  day: 34,
  week: 44,
  month: 20,
  quarter: 38,
  year: 30
}, We = 280, he = 5, mt = 512, $e = "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring", zt = {
  fit: "scheduleGrid.views.fit",
  day: "scheduleGrid.views.day",
  week: "scheduleGrid.views.week",
  month: "scheduleGrid.views.month",
  quarter: "scheduleGrid.views.quarter",
  year: "scheduleGrid.views.year"
}, ft = ["fit", "day", "week", "month", "quarter", "year"];
function Lt(i) {
  const { view: E, anchor: w, fitRange: o, now: s, calendar: u, hourStep: l, columnWidth: M, paneColumns: k, available: R, grouped: x, plan: X } = i, g = !!i.continuous && E !== "fit", N = i.monthUnit === "week" && E === "month" && !g, c = N ? "week" : void 0, d = E === "fit", h = d ? "month" : E, H = w.getTime(), me = s.getTime(), F = o ? Je(o.end.getTime() - o.start.getTime()) : null, ne = F === "hour" && l === void 0 && o ? Qe(o.end.getTime() - o.start.getTime()) : l, ze = a.useMemo(() => Ge(h, w), [h, H]), V = X?.start.getTime(), re = X?.end.getTime(), B = a.useMemo(
    () => g ? Ze(h, X ?? null, w) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [g, h, V, re, H]
  ), K = o ?? B?.range ?? ze, S = a.useMemo(
    () => o && F ? _e(o, F, { now: s, calendar: u, hourStep: ne, grouped: x }) : B ? _e(B.range, Ee(h), { now: s, calendar: u, hourStep: l, grouped: x }) : et(h, w, { now: s, calendar: u, hourStep: l, grouped: x, monthUnit: c }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [o, F, h, H, me, u, ne, x, B, c]
  ), m = g ? We : M !== void 0 ? S.length * M : F ? S.length * ut[F] : N ? S.length * Pe.min : S.length * ht[h], z = M !== void 0 ? S.length * M : F ? Number.POSITIVE_INFINITY : N ? S.length * Pe.max : S.length * Fe[h], p = a.useMemo(() => {
    const T = {};
    for (const j of k) T[j.key] = j.width;
    return T;
  }, [k]), fe = k.map((T) => T.key).join(","), O = a.useMemo(
    () => tt(
      k.map((T) => T.key),
      p,
      R,
      Math.max(We, m)
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fe, p, R, m]
  ), P = O.reduce((T, j) => T + (p[j] ?? 0), 0), U = S.length * (M ?? Fe[h]), v = g ? R > 0 ? Math.max(U, R - P) : U : R > 0 ? Math.min(z, Math.max(m, R - P)) : Number.isFinite(z) ? z : m, I = a.useMemo(
    () => nt(S, K, v),
    [S, K, v]
  ), f = a.useMemo(
    () => v > 0 ? (K.end.getTime() - K.start.getTime()) / v : 0,
    [K, v]
  ), ie = F ?? (N ? "week" : Ee(h)), oe = B?.clamped ?? !1;
  return { range: K, columns: S, columnWidths: I, axisWidth: v, paneWidth: P, isFit: d, unit: ie, continuous: g, clamped: oe, minGapMs: f, paneKeys: O };
}
function Ct(i) {
  const [E, w] = a.useState({ top: 0, height: mt, width: 0, left: 0 }), o = a.useCallback(() => {
    const s = i.current;
    if (!s) return;
    const u = Math.abs(s.scrollLeft);
    w(
      (l) => l.top === s.scrollTop && l.height === s.clientHeight && l.width === s.clientWidth && l.left === u ? l : { top: s.scrollTop, height: s.clientHeight, width: s.clientWidth, left: u }
    );
  }, [i]);
  return te(() => {
    const s = i.current;
    if (!s) return;
    let u = 0;
    const l = () => {
      u = 0, o();
    }, M = () => {
      u === 0 && (u = requestAnimationFrame(l));
    };
    s.addEventListener("scroll", M, { passive: !0 });
    const k = new ResizeObserver(M);
    return k.observe(s), () => {
      u !== 0 && cancelAnimationFrame(u), s.removeEventListener("scroll", M), k.disconnect();
    };
  }, [i, o]), te(o), { metrics: E, setMetrics: w, measure: o };
}
function _t({
  rows: i,
  rowId: E,
  columns: w,
  colCount: o,
  timelineColIndex: s,
  renderTrack: u,
  rowHeight: l = ct,
  rowClass: M,
  maxBodyHeight: k,
  headerClassName: R,
  headerGroups: x,
  renderFooter: X,
  view: g,
  anchor: N,
  now: c,
  connectors: d,
  connectorAccent: h,
  connectorStyle: H,
  views: me,
  hideToolbar: F,
  legend: ne,
  onViewChange: ze,
  onDateChange: V,
  onToggle: re,
  onActivate: B,
  ariaLabel: K,
  className: S,
  scrollerRef: m,
  axis: z,
  metrics: p,
  setMetrics: fe
}) {
  const O = lt(), { range: P, columns: U, columnWidths: v, axisWidth: I, paneWidth: f, isFit: ie, paneKeys: oe } = z, T = dt + (x ? ye : 0), j = a.useMemo(
    () => x ? rt(U, z.unit) : [],
    [x, U, z.unit]
  ), we = (e) => v.slice(e.firstColumn, e.firstColumn + e.columnCount).reduce((t, r) => t + r, 0), Xe = (e) => we(e) >= e.label.length * 7 + 16 ? e.label : e.shortLabel, Q = Math.max(0, p.width - f), se = a.useMemo(
    () => z.continuous ? it(v, p.left, Q, Math.max(Q, 400)) : null,
    [z.continuous, v, p.left, Q]
  ), Me = (e, t, r) => /* @__PURE__ */ L(
    "div",
    {
      className: G(
        "zen-flex zen-shrink-0 zen-flex-col zen-items-center zen-justify-center zen-overflow-hidden zen-border-e zen-border-zen-border last:zen-border-e-0",
        r !== void 0 && "zen-absolute zen-inset-y-0",
        e.nonWorking && "zen-bg-zen-muted",
        e.today && "zen-bg-zen-primary-soft"
      ),
      style: r !== void 0 ? { width: t, insetInlineStart: r } : { width: t },
      children: [
        /* @__PURE__ */ n("span", { className: "zen-text-xs zen-font-medium zen-text-zen-foreground", children: e.label }),
        e.sublabel && /* @__PURE__ */ n("span", { className: "zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg", children: e.sublabel })
      ]
    },
    e.start.getTime()
  ), ke = se ? (
    // Windowed: positioned cells in a full-width box, so the header still spans
    // the whole axis and lines up with the rows below it.
    /* @__PURE__ */ n("div", { "data-schedule-windowed": "", className: "zen-relative zen-h-full zen-w-full", children: se.offsets.map((e, t) => {
      const r = se.first + t;
      return Me(U[r], v[r], e);
    }) })
  ) : U.map((e, t) => Me(e, v[t])), ae = g === "fit" ? "month" : g, Oe = (e) => z.minGapMs > 0 ? (e.getTime() - P.start.getTime()) / z.minGapMs : 0, ge = new Date(P.start.getTime() + (p.left + Q / 2) * z.minGapMs), Ne = z.continuous ? ge : N, Se = a.useRef(""), be = `${g}|${N.getTime()}|${P.start.getTime()}|${P.end.getTime()}`;
  a.useEffect(() => {
    if (!z.continuous || p.width === 0 || Se.current === be) return;
    Se.current = be;
    const e = Oe(Ge(ae, N).start), t = requestAnimationFrame(() => {
      const r = m.current;
      if (!r) return;
      const b = Math.max(0, e);
      r.scrollLeft = getComputedStyle(r).direction === "rtl" ? -b : b;
    });
    return () => cancelAnimationFrame(t);
  }, [z.continuous, p.width > 0, be]);
  const [Y, Ue] = a.useState({ x: 0, y: 0, edge: 0 });
  te(() => {
    const e = m.current;
    if (!e) return;
    const t = e.clientTop, r = Math.max(0, e.offsetHeight - e.clientHeight - t * 2), b = Math.max(0, e.offsetWidth - e.clientWidth - t * 2);
    Ue((y) => y.x === r && y.y === b && y.edge === t ? y : { x: r, y: b, edge: t });
  });
  const Z = Y.x > 0 && f > 0 && Q > 0, le = a.useRef(null), xe = (e, t) => {
    e && t && Math.abs(t.scrollLeft - e.scrollLeft) >= 1 && (t.scrollLeft = e.scrollLeft);
  };
  a.useEffect(() => {
    const e = m.current;
    if (!Z || !e) return;
    const t = () => xe(e, le.current);
    return e.addEventListener("scroll", t, { passive: !0 }), () => e.removeEventListener("scroll", t);
  }, [Z, m]), te(() => {
    Z && xe(m.current, le.current);
  }, [Z, I, p.width, m]);
  const Ie = Ye(P, c), ee = i.length * l, pe = a.useMemo(
    () => oe.map((e) => w.find((t) => t.key === e)).filter(Boolean),
    [oe, w]
  ), ve = pe.length + 1, W = ot(i.length, l, p.top, p.height), Ke = i.slice(W.startIndex, W.endIndex), qe = a.useMemo(() => !d || d.length === 0 ? null : (
    /* Mirrored under RTL rather than recomputed: the bars are placed with
       logical inset properties, so the axis is already flipped and the routes
       have to flip with it — arrowheads included. */
    /* @__PURE__ */ n(
      "svg",
      {
        "aria-hidden": "true",
        className: "zen-pointer-events-none zen-absolute zen-top-0 zen-z-10 rtl:-zen-scale-x-100",
        width: I,
        height: ee,
        viewBox: `0 0 ${I} ${ee}`,
        style: { insetInlineStart: f },
        children: d.map((e) => {
          const t = h?.(e) ?? !1, r = H?.(e), b = t ? "var(--zen-color-error)" : r?.color ?? "var(--zen-color-muted-fg)";
          return /* @__PURE__ */ L("g", { children: [
            /* @__PURE__ */ n(
              "path",
              {
                d: e.d,
                fill: "none",
                stroke: b,
                strokeDasharray: r?.dash,
                strokeWidth: t ? 2.25 : 1.5
              }
            ),
            /* @__PURE__ */ n(
              "polygon",
              {
                points: [
                  `${e.arrow.x},${e.arrow.y}`,
                  `${e.arrow.x - e.arrow.dir * he * 1.6},${e.arrow.y - he}`,
                  `${e.arrow.x - e.arrow.dir * he * 1.6},${e.arrow.y + he}`
                ].join(" "),
                fill: b
              }
            )
          ] }, e.id);
        })
      }
    )
  ), [d, h, H, I, ee, f]), [Te, Le] = a.useState({ row: 0, col: 0 }), q = Math.min(Math.max(Te.row, 0), Math.max(i.length - 1, 0)), D = Math.min(Math.max(Te.col, 0), ve - 1), Be = Math.min(Math.max(q, W.startIndex), Math.max(W.endIndex - 1, 0)), ce = a.useRef(null), de = a.useRef(!1), De = a.useCallback((e, t) => {
    Le((r) => r.row === e && r.col === t ? r : { row: e, col: t });
  }, []), He = (e) => {
    const t = m.current;
    if (!t) return;
    const r = T + e * l, b = r - T, y = r + l - t.clientHeight, C = Math.max(0, Math.min(Math.max(t.scrollTop, y), b));
    C !== t.scrollTop && (t.scrollTop = C, fe(($) => $.top === C ? $ : { ...$, top: C }));
  }, Ve = (e, t) => {
    Le({ row: e, col: t }), ce.current = { row: e, col: t }, He(e);
  };
  te(() => {
    const e = ce.current, t = m.current;
    if (!e || !t) return;
    const r = t.querySelector(`[data-gantt-cell="${e.row}:${e.col}"]`);
    if (!r) return;
    ce.current = null, de.current = !0, r.focus({ preventScroll: !0 });
    const b = r.querySelector("[data-gantt-bar]");
    if (!b) return;
    const y = b.getBoundingClientRect(), C = t.getBoundingClientRect(), $ = getComputedStyle(t).direction === "rtl", _ = $ ? C.left : C.left + f, A = $ ? C.right - f : C.right;
    y.left < _ ? t.scrollLeft -= _ - y.left : y.right > A && (t.scrollLeft += Math.min(y.right - A, y.left - _));
  });
  const je = (e) => {
    if (e.altKey || e.metaKey) return;
    const t = m.current, r = t ? getComputedStyle(t).direction === "rtl" : !1, b = r ? "ArrowLeft" : "ArrowRight", y = r ? "ArrowRight" : "ArrowLeft", C = Math.max(1, Math.floor((p.height - T) / l)), $ = i.length - 1, _ = i[q];
    let A = q, J = D;
    switch (e.key) {
      case "ArrowDown":
        A = Math.min($, q + 1);
        break;
      case "ArrowUp":
        A = Math.max(0, q - 1);
        break;
      case b:
        if (D === 0 && _?.hasChildren && !_.expanded) {
          e.preventDefault(), re(_);
          return;
        }
        J = Math.min(ve - 1, D + 1);
        break;
      case y:
        if (D === 0 && _?.hasChildren && _.expanded) {
          e.preventDefault(), re(_);
          return;
        }
        J = Math.max(0, D - 1);
        break;
      case "Home":
        J = 0, e.ctrlKey && (A = 0);
        break;
      case "End":
        J = ve - 1, e.ctrlKey && (A = $);
        break;
      case "PageDown":
        A = Math.min($, q + C);
        break;
      case "PageUp":
        A = Math.max(0, q - C);
        break;
      case "Enter":
      case " ":
        e.preventDefault(), _ && B?.(_);
        return;
      default:
        return;
    }
    e.preventDefault(), !(A === q && J === D) && Ve(A, J);
  };
  return a.useEffect(() => {
    const e = m.current;
    if (e && !ce.current && !e.contains(document.activeElement)) {
      if (de.current && document.activeElement === document.body) {
        e.focus({ preventScroll: !0 });
        return;
      }
      de.current = !1;
    }
  }, [W.startIndex, W.endIndex, m]), /* Positioned only so the axis scrollbar can be pinned to the foot of the
     scroller, which is always the last thing in here. A sibling of the
     scroller rather than a wrapper around it: the scroller stays the grid's
     parent and the toolbar's next sibling, which is how callers find it. */
  /* @__PURE__ */ L("div", { className: G("zen-relative zen-flex zen-w-full zen-flex-col zen-gap-3", S), children: [
    !F && /* @__PURE__ */ L("div", { className: "zen-flex zen-flex-wrap zen-items-center zen-gap-2", children: [
      !ie && /* @__PURE__ */ L(Ce, { children: [
        /* @__PURE__ */ n(
          ue,
          {
            variant: "outline",
            size: "sm",
            "aria-label": O.t("scheduleGrid.previous"),
            onClick: () => V(Re(ae, Ne, -1)),
            children: /* @__PURE__ */ n(Ae, { name: "chevron-left", size: 14, className: "rtl:zen-rotate-180" })
          }
        ),
        /* @__PURE__ */ n(ue, { variant: "outline", size: "sm", onClick: () => V(c), children: O.t("scheduleGrid.today") }),
        /* @__PURE__ */ n(
          ue,
          {
            variant: "outline",
            size: "sm",
            "aria-label": O.t("scheduleGrid.next"),
            onClick: () => V(Re(ae, Ne, 1)),
            children: /* @__PURE__ */ n(Ae, { name: "chevron-right", size: 14, className: "rtl:zen-rotate-180" })
          }
        )
      ] }),
      /* @__PURE__ */ n(
        "span",
        {
          dir: "auto",
          className: "zen-mx-1 zen-text-sm zen-font-medium zen-text-zen-foreground",
          children: ie ? st(P) : at(ae, z.continuous ? ge : N)
        }
      ),
      /* @__PURE__ */ n("div", { className: "zen-ms-auto zen-flex zen-gap-1", role: "group", "aria-label": O.t("scheduleGrid.view"), children: (me ?? ft).map((e) => /* @__PURE__ */ n(
        ue,
        {
          variant: g === e ? "solid" : "outline",
          size: "sm",
          "aria-pressed": g === e,
          onClick: () => {
            z.continuous && e !== "fit" && V(ge), ze(e);
          },
          children: O.t(zt[e])
        },
        e
      )) })
    ] }),
    ne,
    /* @__PURE__ */ L(
      "div",
      {
        ref: m,
        tabIndex: -1,
        onFocus: () => {
          de.current = !0;
        },
        className: G(
          "zen-relative zen-overflow-auto zen-rounded-zen-md zen-border zen-border-zen-border focus-visible:zen-outline-none",
          k === void 0 && "zen-max-h-[32rem]"
        ),
        style: k === void 0 ? void 0 : { maxHeight: k },
        children: [
          /* @__PURE__ */ L(
            "div",
            {
              style: { width: f + I },
              role: "treegrid",
              "aria-rowcount": i.length + 1,
              "aria-colcount": o,
              "aria-label": K,
              onKeyDown: je,
              children: [
                /* @__PURE__ */ L(
                  "div",
                  {
                    role: "row",
                    "aria-rowindex": 1,
                    className: G("zen-sticky zen-top-0 zen-z-30 zen-flex zen-border-b zen-border-zen-border zen-bg-zen-muted", R),
                    style: { height: T, boxSizing: "border-box" },
                    children: [
                      /* @__PURE__ */ n(
                        "div",
                        {
                          className: G(
                            "zen-sticky zen-z-40 zen-flex zen-shrink-0 zen-items-center zen-border-e zen-border-zen-border zen-bg-zen-muted zen-text-xs zen-font-semibold zen-text-zen-muted-fg",
                            R
                          ),
                          style: { width: f, insetInlineStart: 0 },
                          children: pe.map((e) => /* @__PURE__ */ n(
                            "div",
                            {
                              role: "columnheader",
                              "aria-colindex": e.colIndex,
                              className: G("zen-truncate", e.className ?? "zen-px-2"),
                              style: { width: e.width },
                              children: e.label
                            },
                            e.key
                          ))
                        }
                      ),
                      /* @__PURE__ */ n(
                        "div",
                        {
                          role: "columnheader",
                          "aria-colindex": s,
                          "aria-label": O.t("scheduleGrid.timeline"),
                          className: x ? "zen-flex zen-flex-col" : "zen-flex",
                          style: { width: I },
                          children: x ? /* @__PURE__ */ L(Ce, { children: [
                            /* @__PURE__ */ n(
                              "div",
                              {
                                "aria-hidden": "true",
                                "data-schedule-groups": "",
                                className: "zen-flex zen-shrink-0 zen-border-b zen-border-zen-border",
                                style: { height: ye, boxSizing: "border-box" },
                                children: j.map((e) => (
                                  /* No overflow clipping here: a clipping ancestor becomes the
                                     label's scroll container and `sticky` stops working. */
                                  /* @__PURE__ */ n(
                                    "div",
                                    {
                                      "data-schedule-group": "",
                                      className: "zen-shrink-0 zen-border-e zen-border-zen-border last:zen-border-e-0",
                                      style: { width: we(e) },
                                      children: /* @__PURE__ */ n(
                                        "span",
                                        {
                                          className: "zen-sticky zen-inline-block zen-max-w-full zen-truncate zen-px-2 zen-align-top zen-text-xs zen-font-semibold zen-text-zen-foreground",
                                          style: { insetInlineStart: f, lineHeight: `${ye - 1}px` },
                                          children: Xe(e)
                                        }
                                      )
                                    },
                                    e.start.getTime()
                                  )
                                ))
                              }
                            ),
                            /* @__PURE__ */ n("div", { "data-schedule-axis-row": "", className: "zen-flex zen-min-h-0 zen-flex-1", children: ke })
                          ] }) : ke
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ L("div", { className: "zen-relative", style: { height: ee }, children: [
                  W.paddingTop > 0 && /* @__PURE__ */ n("div", { "aria-hidden": "true", style: { height: W.paddingTop } }),
                  Ke.map((e) => /* @__PURE__ */ n(
                    gt,
                    {
                      row: e,
                      columns: pe,
                      axisColumns: U,
                      columnWidths: v,
                      columnWindow: se,
                      axisWidth: I,
                      paneWidth: f,
                      timelineColIndex: s,
                      renderTrack: u,
                      rowHeight: l,
                      rowClass: M?.(e),
                      tabCol: e.index === Be ? D : -1,
                      onFocusCell: De
                    },
                    E(e)
                  )),
                  W.paddingBottom > 0 && /* @__PURE__ */ n("div", { "aria-hidden": "true", style: { height: W.paddingBottom } }),
                  Ie !== null && /* @__PURE__ */ n(
                    "div",
                    {
                      "aria-hidden": "true",
                      className: "zen-pointer-events-none zen-absolute zen-top-0 zen-z-10 zen-w-px zen-bg-zen-error",
                      style: {
                        height: ee,
                        insetInlineStart: f + Ie / 100 * I
                      }
                    }
                  ),
                  qe
                ] })
              ]
            }
          ),
          X && /* @__PURE__ */ n(
            "div",
            {
              className: "zen-sticky zen-bottom-0 zen-z-30 zen-flex zen-border-t zen-border-zen-border zen-bg-zen-muted",
              style: { width: f + I },
              children: X({ columns: U, columnWidths: v, axisWidth: I, paneWidth: f })
            }
          )
        ]
      }
    ),
    Z && /* @__PURE__ */ L(
      "div",
      {
        "aria-hidden": "true",
        "data-schedule-scrollbar": "",
        className: "zen-absolute zen-z-40 zen-flex zen-bg-zen-background",
        style: {
          bottom: Y.edge,
          insetInlineStart: Y.edge,
          /* Short of the corner the vertical scrollbar ends in. */
          insetInlineEnd: Y.edge + Y.y,
          height: Y.x
        },
        children: [
          /* @__PURE__ */ n(
            "div",
            {
              className: "zen-shrink-0 zen-border-e zen-border-zen-border",
              style: { width: f, boxSizing: "border-box" }
            }
          ),
          /* @__PURE__ */ n(
            "div",
            {
              ref: le,
              tabIndex: -1,
              onScroll: () => xe(le.current, m.current),
              className: "zen-min-w-0 zen-flex-1 zen-overflow-x-scroll zen-overflow-y-hidden",
              children: /* @__PURE__ */ n("div", { style: { width: I, height: 1 } })
            }
          )
        ]
      }
    )
  ] });
}
function gt({
  row: i,
  columns: E,
  axisColumns: w,
  columnWindow: o,
  columnWidths: s,
  axisWidth: u,
  paneWidth: l,
  timelineColIndex: M,
  renderTrack: k,
  rowHeight: R,
  rowClass: x,
  tabCol: X,
  onFocusCell: g
}) {
  const N = E.length;
  return /* @__PURE__ */ L(
    "div",
    {
      role: "row",
      "aria-rowindex": i.index + 2,
      "aria-level": i.depth + 1,
      "aria-expanded": i.hasChildren ? i.expanded : void 0,
      className: G(
        "zen-flex zen-border-b zen-border-zen-border last:zen-border-b-0",
        /* The frozen pane is the row's CHILD, so it covers the row's content
           box and stops one pixel short of its bottom border. Whatever is drawn
           over the axis at that height then shows through the pane as it
           scrolls under: a dependency line routed along a row boundary crossed
           the whole pane, and the today marker left a dot on every rule. The
           pane redraws the rule itself, one pixel below its own box and at its
           own stacking level. Not on the last row, which has no rule to cover. */
        "[&:not(:last-child)>div:first-child]:zen-shadow-[0_1px_0_0_var(--zen-color-border)]",
        x
      ),
      style: { height: R, boxSizing: "border-box" },
      children: [
        /* @__PURE__ */ n(
          "div",
          {
            className: "zen-sticky zen-z-20 zen-flex zen-shrink-0 zen-items-center zen-border-e zen-border-zen-border zen-bg-zen-background",
            style: { width: l, insetInlineStart: 0 },
            children: E.map((c, d) => /* @__PURE__ */ n(
              "div",
              {
                role: "gridcell",
                "aria-colindex": c.colIndex,
                "data-gantt-cell": `${i.index}:${d}`,
                tabIndex: X === d ? 0 : -1,
                onFocus: () => g(i.index, d),
                "aria-label": c.ariaLabel?.(i),
                className: G("zen-flex zen-items-center", c.className ?? "zen-px-2", $e),
                style: { width: c.width, ...c.style?.(i) },
                children: c.render(i)
              },
              c.key
            ))
          }
        ),
        /* @__PURE__ */ L(
          "div",
          {
            role: "gridcell",
            "aria-colindex": M,
            "data-gantt-cell": `${i.index}:${N}`,
            tabIndex: X === N ? 0 : -1,
            onFocus: () => g(i.index, N),
            className: G("zen-relative zen-shrink-0", $e),
            style: { width: u },
            children: [
              /* @__PURE__ */ n("div", { "aria-hidden": "true", className: "zen-absolute zen-inset-0 zen-flex", children: (o ? o.offsets.map((c, d) => o.first + d) : w.map((c, d) => d)).map((c) => {
                const d = w[c], h = o ? o.offsets[c - o.first] : void 0;
                return /* @__PURE__ */ n(
                  "div",
                  {
                    className: G(
                      "zen-shrink-0 zen-border-e zen-border-zen-border last:zen-border-e-0",
                      h !== void 0 && "zen-absolute zen-inset-y-0",
                      d.nonWorking && (x ? "zen-bg-[color-mix(in_srgb,var(--zen-color-muted)_40%,transparent)]" : "zen-bg-zen-muted"),
                      d.today && (x ? "zen-bg-[color-mix(in_srgb,var(--zen-color-primary-soft)_40%,transparent)]" : "zen-bg-zen-primary-soft")
                    ),
                    style: h !== void 0 ? { width: s[c], insetInlineStart: h } : { width: s[c] }
                  },
                  d.start.getTime()
                );
              }) }),
              k(i, u)
            ]
          }
        )
      ]
    }
  );
}
export {
  ft as ALL_VIEWS,
  ye as GROUP_PX,
  dt as HEADER_PX,
  Tt as INDENT_PX,
  ct as ROW_PX,
  _t as ScheduleGrid,
  Lt as useScheduleAxis,
  Ct as useScrollerMetrics
};
//# sourceMappingURL=index274.js.map

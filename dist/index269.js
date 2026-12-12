import { jsx as s, jsxs as m } from "react/jsx-runtime";
import * as l from "react";
import { eventCalendarDays as J, isSpanning as H, segmentSpanning as Q, layoutTimedDay as K, weekdayLabels as Y, eventDayRange as Z, minutesToDate as h, formatHourLabel as ee, wallMinutes as ne, sameTimeDaysLater as te, moveSlotCursor as re } from "./index113.js";
import { calendarDayKey as _, startCalendarGesture as oe } from "./index266.js";
import { CalendarEventItem as j } from "./index315.js";
import { NO_EVENTS as se, sameDay as T, isRtl as ae } from "./index316.js";
import { cn as p } from "./index204.js";
const k = 56, ie = 88, d = 1440, le = Array.from({ length: 23 }, (n, i) => i + 1);
function be({ cal: n }) {
  const { loc: i, props: z } = n, M = n.view, a = l.useMemo(
    () => J(M, n.anchor, n.options),
    [M, n.anchor, n.options]
  ), b = z.events ?? se, f = l.useMemo(() => b.filter((e) => !H(e)), [b]), v = l.useMemo(() => b.filter((e) => H(e)), [b]), S = l.useMemo(() => Q(v, a), [v, a]), x = Math.ceil(20 / n.hourPx * 60), F = l.useMemo(
    () => a.map((e) => ({
      day: e,
      placements: K(f, e, { minMinutes: x }).sort((t, o) => t.top - o.top || t.column - o.column)
    })),
    [a, f, x]
  ), w = `${k}px repeat(${a.length}, minmax(0, 1fr))`, U = l.useMemo(() => {
    const e = Y(0, i.locale, "short");
    return (t) => e[t.getDay()];
  }, [i.locale]), P = z.workingHours ?? [9, 18], E = n.options.nonWorkingDays ?? [0, 6], I = z.scrollToHour ?? 8, R = z.newEventMinutes ?? 60, g = l.useRef(null), N = l.useRef(null);
  l.useEffect(() => {
    g.current && (g.current.scrollTop = Math.max(0, I * n.hourPx));
  }, [n.view]);
  const y = n.preview && n.preview.surface === "time" ? n.preview : null, C = n.preview && n.preview.surface === "day" ? Z(n.preview.span) : null, W = (e) => C !== null && e >= C.start && e < C.end, B = (e) => y ? K([y.span], e, { minMinutes: x })[0] ?? null : null, L = (e, t) => {
    const o = n.root();
    !o || !n.selectable || e.target.closest("[data-cal-event]") || oe({
      event: e.nativeEvent,
      target: e.currentTarget,
      root: o,
      kind: "select",
      surface: t,
      snap: n.snap,
      newEventMinutes: R,
      scroller: g.current,
      onPreview: (r) => n.setPreview(r ? { kind: "select", surface: t, span: r } : null),
      onCommit: (r) => n.selectSlot(r),
      onClick: (r) => r && n.selectSlot(r)
    });
  }, [u, O] = l.useState(() => {
    const e = a.findIndex((o) => T(o, n.now)), t = Math.min(d - n.snap, I * 60);
    return { col: Math.max(0, e), from: t, to: Math.min(d, t + R) };
  }), D = Math.min(u.col, a.length - 1), $ = a[D] ?? a[0], c = { day: $, start: h($, u.from), end: h($, u.to) }, A = (e) => i.t("eventCalendar.slot", {
    date: new Intl.DateTimeFormat(i.locale, { weekday: "long", day: "numeric", month: "long" }).format(e.day),
    time: n.timeLabel(e)
  }), V = (e) => {
    if (e.key === "Enter") {
      e.preventDefault(), n.selectSlot(
        e.shiftKey ? { start: c.day, end: te(c.day, 1), allDay: !0 } : { start: c.start, end: c.end, allDay: !1 }
      );
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const t = re({ ...u, col: D }, e.key, {
      shift: e.shiftKey,
      rtl: ae(N.current),
      snap: n.snap,
      columns: a.length
    });
    O(t);
    const o = a[t.col];
    n.announce(A({ day: o, start: h(o, t.from), end: h(o, t.to) })), requestAnimationFrame(() => N.current?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }, X = (e) => new Intl.DateTimeFormat(i.locale, { weekday: "long", day: "numeric", month: "long" }).format(e);
  return /* @__PURE__ */ s("div", { className: "zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border", children: /* @__PURE__ */ m("div", { style: { minWidth: `${k + a.length * ie}px` }, children: [
    /* @__PURE__ */ m(
      "div",
      {
        className: p(
          "zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-bg-zen-muted zen-[scrollbar-gutter:stable]",
          z.headerClassName
        ),
        style: { gridTemplateColumns: w },
        children: [
          /* @__PURE__ */ s("div", {}),
          a.map((e, t) => {
            const o = T(e, n.now), r = p(
              "zen-flex zen-h-7 zen-min-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-sm zen-font-semibold",
              o ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-text-zen-foreground"
            );
            return /* @__PURE__ */ m(
              "div",
              {
                className: p(
                  "zen-flex zen-flex-col zen-items-center zen-gap-0.5 zen-border-s zen-border-zen-border zen-py-1.5",
                  z.dayClassName?.(e)
                ),
                children: [
                  /* @__PURE__ */ s("span", { className: "zen-text-xs zen-text-zen-muted-fg", children: U(e) }),
                  n.canGoToDay && n.view !== "day" ? /* @__PURE__ */ s(
                    "button",
                    {
                      type: "button",
                      "aria-label": i.t("eventCalendar.goToDay", { date: X(e) }),
                      "aria-current": o ? "date" : void 0,
                      onClick: () => n.goToDay(e),
                      className: p(
                        r,
                        "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                        !o && "hover:zen-bg-zen-background"
                      ),
                      children: e.getDate()
                    }
                  ) : /* @__PURE__ */ s("span", { className: r, children: e.getDate() })
                ]
              },
              t
            );
          })
        ]
      }
    ),
    /* @__PURE__ */ m(
      "div",
      {
        role: "group",
        "aria-label": i.t("eventCalendar.allDayEvents"),
        className: "zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-[scrollbar-gutter:stable]",
        style: { gridTemplateColumns: w },
        children: [
          /* @__PURE__ */ s("div", { className: "zen-flex zen-items-center zen-justify-end zen-pe-2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg", children: i.t("eventCalendar.allDay") }),
          /* @__PURE__ */ m(
            "div",
            {
              className: "zen-relative zen-grid zen-gap-y-0.5 zen-py-0.5",
              style: {
                gridColumn: `2 / span ${a.length}`,
                // i18n-ignore (CSS grid value)
                gridTemplateColumns: `repeat(${a.length}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${Math.max(1, S.slotCount)}, ${n.rowPx}px)`
              },
              children: [
                a.map((e, t) => /* @__PURE__ */ s(
                  "div",
                  {
                    "data-cal-cell": _(e),
                    onPointerDown: (o) => L(o, "day"),
                    className: p(
                      "zen-border-s zen-border-zen-border",
                      E.includes(e.getDay()) && "zen-bg-zen-muted",
                      W(e) && "zen-bg-zen-primary-soft",
                      n.selectable && "zen-cursor-cell"
                    ),
                    style: { gridColumn: `${t + 1}`, gridRow: "1 / -1" }
                  },
                  t
                )),
                S.segments.map((e) => {
                  const t = v[e.index];
                  return /* @__PURE__ */ s(
                    j,
                    {
                      cal: n,
                      event: t,
                      variant: "bar",
                      surface: "day",
                      resizable: !!t.allDay && !e.continuesAfter,
                      continuesBefore: e.continuesBefore,
                      continuesAfter: e.continuesAfter,
                      className: "zen-mx-0.5",
                      style: { gridColumn: `${e.startCol + 1} / ${e.endCol + 1}`, gridRow: `${e.slot + 1}` }
                    },
                    `${t.id}:${e.startCol}`
                  );
                })
              ]
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ s(
      "div",
      {
        ref: g,
        "data-cal-scroller": "",
        className: "zen-relative zen-overflow-y-auto zen-[scrollbar-gutter:stable]",
        style: { height: `${z.height ?? 576}px` },
        children: /* @__PURE__ */ m(
          "div",
          {
            role: "group",
            "aria-label": i.t("eventCalendar.timeGrid"),
            className: "zen-relative zen-grid",
            style: { gridTemplateColumns: w, height: `${24 * n.hourPx}px` },
            children: [
              /* @__PURE__ */ s("div", { "aria-hidden": "true", className: "zen-relative", children: le.map((e) => /* @__PURE__ */ s(
                "span",
                {
                  className: "zen-absolute zen-end-2 -zen-translate-y-1/2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-tabular-nums zen-text-zen-muted-fg",
                  style: { top: `${e * n.hourPx}px` },
                  children: ee(e, i.locale)
                },
                e
              )) }),
              n.selectable && /* @__PURE__ */ s(
                "div",
                {
                  className: "zen-pointer-events-none zen-absolute zen-inset-y-0 zen-z-20",
                  style: { insetInlineStart: `${k}px`, insetInlineEnd: 0 },
                  children: /* @__PURE__ */ s(
                    "button",
                    {
                      ref: N,
                      type: "button",
                      "data-cal-cursor": "",
                      "aria-label": A(c),
                      "aria-describedby": `${n.hintId}-slot`,
                      onKeyDown: V,
                      onClick: () => n.selectSlot({ start: c.start, end: c.end, allDay: !1 }),
                      className: "zen-absolute zen-rounded-zen-sm zen-opacity-0 focus-visible:zen-opacity-100 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-bg-zen-primary-soft",
                      style: {
                        insetInlineStart: `${D / a.length * 100}%`,
                        width: `${100 / a.length}%`,
                        top: `${u.from / d * 100}%`,
                        height: `${(u.to - u.from) / d * 100}%`
                      }
                    }
                  )
                }
              ),
              F.map((e, t) => {
                const o = B(e.day);
                return /* @__PURE__ */ m(
                  "div",
                  {
                    "data-cal-col": _(e.day),
                    onPointerDown: (r) => L(r, "time"),
                    className: p(
                      "zen-relative zen-border-s zen-border-zen-border",
                      E.includes(e.day.getDay()) && "zen-bg-zen-muted",
                      n.selectable && "zen-cursor-cell zen-select-none",
                      z.dayClassName?.(e.day)
                    ),
                    children: [
                      /* @__PURE__ */ s("div", { "aria-hidden": "true", className: "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-top-0 zen-bg-zen-muted", style: { height: `${P[0] / 24 * 100}%` } }),
                      /* @__PURE__ */ s("div", { "aria-hidden": "true", className: "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-bottom-0 zen-bg-zen-muted", style: { height: `${(24 - P[1]) / 24 * 100}%` } }),
                      /* @__PURE__ */ s(
                        "div",
                        {
                          "aria-hidden": "true",
                          className: "zen-pointer-events-none zen-absolute zen-inset-0",
                          style: {
                            backgroundImage: "linear-gradient(to bottom, var(--zen-color-border) 1px, transparent 1px)",
                            backgroundSize: `100% ${n.hourPx}px`
                          }
                        }
                      ),
                      e.placements.map((r) => {
                        const G = f[r.index], q = (r.bottom - r.top) / 60 * n.hourPx;
                        return /* @__PURE__ */ s(
                          j,
                          {
                            cal: n,
                            event: G,
                            variant: "block",
                            surface: "time",
                            compact: q < 40,
                            resizable: !r.clippedEnd,
                            className: p(
                              "zen-absolute",
                              r.clippedStart && "zen-rounded-t-none zen-border-t-0",
                              r.clippedEnd && "zen-rounded-b-none zen-border-b-0"
                            ),
                            style: {
                              top: `${r.top / d * 100}%`,
                              height: `${(r.bottom - r.top) / d * 100}%`,
                              insetInlineStart: `${r.column / r.columns * 100}%`,
                              width: `calc(${r.span / r.columns * 100}% - 3px)`
                            }
                          },
                          G.id
                        );
                      }),
                      o && y && /* @__PURE__ */ s(
                        "div",
                        {
                          "aria-hidden": "true",
                          "data-cal-ghost": "",
                          className: "zen-pointer-events-none zen-absolute zen-inset-x-0.5 zen-z-10 zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-py-0.5 zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-primary-soft-fg",
                          style: { top: `${o.top / d * 100}%`, height: `${(o.bottom - o.top) / d * 100}%` },
                          children: n.timeLabel(y.span)
                        }
                      ),
                      T(e.day, n.now) && /* @__PURE__ */ s(
                        "div",
                        {
                          "aria-hidden": "true",
                          "data-cal-now": "",
                          className: "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-z-10 zen-h-0.5 zen-bg-zen-error",
                          style: { top: `${ne(n.now) / d * 100}%` },
                          children: /* @__PURE__ */ s("span", { className: "zen-absolute -zen-start-1 -zen-top-[3px] zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-error" })
                        }
                      )
                    ]
                  },
                  t
                );
              })
            ]
          }
        )
      }
    )
  ] }) });
}
export {
  be as CalendarTimeGrid
};
//# sourceMappingURL=index269.js.map

import { jsxs as t, Fragment as u, jsx as r } from "react/jsx-runtime";
import * as _ from "react";
import { formatEventTime as F, keyboardEditSpan as M } from "./index113.js";
import { startCalendarGesture as q } from "./index265.js";
import { Icon as p } from "./index63.js";
import { DOT_CLASS as B, customColorStyle as G, STATE_CLASS as U, isRtl as W } from "./index308.js";
import { cn as l } from "./index204.js";
const L = { userSelect: "none", WebkitTouchCallout: "none" };
function Z({
  cal: n,
  event: e,
  variant: s,
  surface: i,
  weekRows: P,
  compact: h,
  continuesBefore: N,
  continuesAfter: x,
  resizable: I,
  className: K,
  style: R
}) {
  const { loc: a } = n, C = e.state ?? "default", z = i !== void 0 && n.editable(e), b = e.kind === "task", f = n.timeLabel(e), j = n.preview !== null && n.preview.eventId === e.id, T = _.useRef(null), A = e.href ? "a" : "button", E = (o, c) => {
    const k = n.root();
    !k || !z || !i || (o.stopPropagation(), q({
      event: o.nativeEvent,
      target: o.currentTarget,
      root: k,
      kind: c,
      surface: i,
      span: e,
      snap: n.snap,
      newEventMinutes: 0,
      scroller: k.querySelector("[data-cal-scroller]"),
      onPreview: (g) => n.setPreview(g ? { kind: c, surface: i, eventId: e.id, span: g } : null),
      onCommit: (g) => n.propose(e, g, c, !1)
    }));
  }, O = (o) => {
    if (!o.altKey || !z || !i) return;
    const c = M(e, o.key, {
      shift: o.shiftKey,
      rtl: W(T.current),
      surface: i,
      snap: n.snap,
      weekRows: P
    });
    c && (o.preventDefault(), o.stopPropagation(), n.propose(e, c, o.shiftKey ? "resize" : "move", !0));
  }, y = /* @__PURE__ */ t(u, { children: [
    e.recurring && /* @__PURE__ */ t(u, { children: [
      /* @__PURE__ */ r(p, { name: "repeat", size: 11, className: "zen-shrink-0 zen-opacity-80", "aria-hidden": "true" }),
      /* @__PURE__ */ r("span", { className: "zen-sr-only", children: a.t("eventCalendar.repeats") })
    ] }),
    e.reminders?.length ? /* @__PURE__ */ t(u, { children: [
      /* @__PURE__ */ r(p, { name: "bell", size: 11, className: "zen-shrink-0 zen-opacity-80", "aria-hidden": "true" }),
      /* @__PURE__ */ r("span", { className: "zen-sr-only", children: a.t("eventCalendar.reminders", { count: e.reminders.length }) })
    ] }) : null
  ] }), w = /* @__PURE__ */ r(
    "span",
    {
      className: l(
        "zen-truncate zen-font-medium",
        // In a narrow month cell the title keeps a few letters and the time gives way.
        s === "chip" && "zen-min-w-[3ch]",
        b && e.done && "zen-line-through zen-opacity-70"
      ),
      children: e.title
    }
  );
  let d;
  n.props.renderEvent ? d = n.props.renderEvent(e, { view: n.view, variant: s, timeLabel: f, compact: !!h }) : s === "chip" ? d = /* @__PURE__ */ t(u, { children: [
    /* @__PURE__ */ r("span", { className: "zen-min-w-0 zen-shrink-[3] zen-truncate zen-tabular-nums zen-text-zen-muted-fg", children: F(e.start, a.locale) }),
    w,
    y
  ] }) : s === "bar" || s === "row" || h ? d = /* @__PURE__ */ t(u, { children: [
    w,
    s === "block" && /* @__PURE__ */ r("span", { className: "zen-min-w-0 zen-shrink-[4] zen-truncate zen-tabular-nums zen-opacity-80", children: f }),
    s === "row" && e.location && /* @__PURE__ */ t("span", { className: "zen-flex zen-min-w-0 zen-items-center zen-gap-1 zen-text-zen-muted-fg", children: [
      /* @__PURE__ */ r(p, { name: "map-pin", size: 11, className: "zen-shrink-0", "aria-hidden": "true" }),
      /* @__PURE__ */ r("span", { className: "zen-truncate", children: e.location })
    ] }),
    y
  ] }) : d = /* @__PURE__ */ t("span", { className: "zen-flex zen-min-w-0 zen-flex-col zen-items-start", children: [
    /* @__PURE__ */ t("span", { className: "zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1", children: [
      w,
      y
    ] }),
    /* @__PURE__ */ r("span", { className: "zen-truncate zen-tabular-nums zen-opacity-80", children: f }),
    e.location && /* @__PURE__ */ t("span", { className: "zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1 zen-opacity-80", children: [
      /* @__PURE__ */ r(p, { name: "map-pin", size: 11, className: "zen-shrink-0", "aria-hidden": "true" }),
      /* @__PURE__ */ r("span", { className: "zen-truncate", children: e.location })
    ] })
  ] });
  const m = [];
  (s !== "block" || n.props.renderEvent) && m.push(f), (N || x) && m.push(a.t("eventCalendar.continues")), b && e.done && m.push(a.t("eventCalendar.done"));
  const S = m.length === 0 ? "" : a.t("eventCalendar.details", {
    details: new Intl.ListFormat(a.locale, { type: "unit", style: "short" }).format(m)
  }), D = s === "block" || s === "bar";
  return /* @__PURE__ */ t(
    "div",
    {
      "data-cal-event": e.id,
      className: l(
        "zen-group zen-relative zen-flex zen-min-w-0 zen-items-stretch zen-text-xs",
        D && "zen-overflow-hidden zen-rounded-zen-sm zen-border",
        D && !e.color && U[C],
        s === "block" && "zen-shadow-zen-sm",
        s === "chip" && "zen-rounded-zen-sm hover:zen-bg-zen-muted",
        s === "row" && "zen-rounded-zen-sm",
        N && "zen-rounded-s-none zen-border-s-0",
        x && "zen-rounded-e-none zen-border-e-0",
        j && "zen-opacity-40",
        n.props.eventClassName?.(e),
        K
      ),
      style: { ...G(e.color, s), ...R },
      children: [
        b && /* @__PURE__ */ r(
          "button",
          {
            type: "button",
            role: "checkbox",
            "aria-checked": !!e.done,
            "aria-label": a.t(e.done ? "eventCalendar.markNotDone" : "eventCalendar.markDone", { title: e.title }),
            disabled: !n.props.onTaskToggle,
            onClick: () => n.toggleTask(e),
            className: l(
              "zen-ms-1 zen-flex zen-h-3.5 zen-w-3.5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-current",
              s === "block" && !h ? "zen-mt-1 zen-self-start" : "zen-self-center",
              "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-cursor-default",
              e.done && "zen-bg-current"
            ),
            children: e.done && /* @__PURE__ */ r(p, { name: "check", size: 10, className: "zen-text-zen-background", "aria-hidden": "true" })
          }
        ),
        s === "chip" && !b && /* @__PURE__ */ r(
          "span",
          {
            "aria-hidden": "true",
            className: l("zen-ms-1 zen-h-2 zen-w-2 zen-shrink-0 zen-self-center zen-rounded-zen-full", !e.color && B[C]),
            style: e.color ? { backgroundColor: e.color } : void 0
          }
        ),
        /* @__PURE__ */ t(
          A,
          {
            ref: T,
            type: e.href ? void 0 : "button",
            href: e.href,
            draggable: e.href ? !1 : void 0,
            "data-cal-event-main": "",
            "aria-describedby": z ? n.hintId : void 0,
            onClick: () => n.openEvent(e),
            onPointerDown: (o) => E(o, "move"),
            onKeyDown: O,
            style: z ? L : void 0,
            className: l(
              "zen-flex zen-min-w-0 zen-flex-1 zen-gap-1 zen-overflow-hidden zen-text-start",
              s === "block" && !h ? "zen-items-start zen-px-1.5 zen-py-0.5" : "zen-items-center zen-px-1.5",
              "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
              z ? "zen-cursor-grab active:zen-cursor-grabbing" : "zen-cursor-pointer"
            ),
            children: [
              d,
              S && /* @__PURE__ */ r("span", { className: "zen-sr-only", children: S })
            ]
          }
        ),
        I && z && /* @__PURE__ */ r(
          "div",
          {
            "aria-hidden": "true",
            "data-cal-resize": "",
            onPointerDown: (o) => E(o, "resize"),
            style: L,
            className: l(
              "zen-absolute zen-opacity-0 group-hover:zen-opacity-100",
              i === "time" ? "zen-inset-x-0 zen-bottom-0 zen-h-1.5 zen-cursor-ns-resize" : "zen-inset-y-0 zen-end-0 zen-w-1.5 zen-cursor-ew-resize"
            ),
            children: /* @__PURE__ */ r(
              "span",
              {
                className: l(
                  "zen-absolute zen-rounded-zen-full zen-bg-current zen-opacity-60",
                  i === "time" ? "zen-inset-x-0 zen-bottom-0.5 zen-mx-auto zen-h-0.5 zen-w-4" : "zen-inset-y-0 zen-end-0.5 zen-my-auto zen-h-3 zen-w-0.5"
                )
              }
            )
          }
        )
      ]
    }
  );
}
export {
  Z as CalendarEventItem
};
//# sourceMappingURL=index307.js.map

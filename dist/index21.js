import { jsxs as l, jsx as o } from "react/jsx-runtime";
import * as P from "react";
import { Calendar as $ } from "./index13.js";
import { Button as H } from "./index71.js";
import { Popover as j, PopoverTrigger as M, PopoverContent as B } from "./index35.js";
import { TimePicker as F } from "./index20.js";
import { useLocale as I } from "./index90.js";
import { cn as R } from "./index204.js";
const u = (e) => e.toString().padStart(2, "0"), V = (e, i) => {
  if (!e) return;
  const n = `${u(e.getHours())}:${u(e.getMinutes())}`;
  return i ? `${n}:${u(e.getSeconds())}` : n;
}, W = (e, i) => {
  if (!i) {
    const r = new Date(e);
    return r.setHours(0, 0, 0, 0), r;
  }
  const n = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(i);
  if (!n) return e;
  const a = new Date(e);
  return a.setHours(Number(n[1]), Number(n[2]), n[3] ? Number(n[3]) : 0, 0), a;
}, q = (e) => e.toLocaleDateString(), A = (e, i) => e.toLocaleTimeString([], {
  hour: "2-digit",
  minute: "2-digit",
  hour12: i === "12h"
}), Y = ({
  value: e,
  defaultValue: i,
  onValueChange: n,
  placeholder: a,
  disabled: r,
  className: x,
  format: m = "24h",
  showSeconds: g = !1,
  minuteStep: z = 1,
  formatDate: y = q,
  formatTime: b = A,
  captionLayout: v,
  startMonth: w,
  endMonth: T
}) => {
  const p = I(), S = a ?? p.t("dateTimePicker.placeholder"), [D, k] = P.useState(i), f = e !== void 0, t = f ? e : D, c = (s) => {
    f || k(s), n?.(s);
  }, C = (s) => {
    if (!s) {
      c(void 0);
      return;
    }
    if (!t) {
      const h = new Date(s);
      h.setHours(0, 0, 0, 0), c(h);
      return;
    }
    const d = new Date(s);
    d.setHours(
      t.getHours(),
      t.getMinutes(),
      t.getSeconds(),
      t.getMilliseconds()
    ), c(d);
  }, L = (s) => {
    c(W(t ?? /* @__PURE__ */ new Date(), s));
  }, N = t ? `${y(t)} ${b(t, m)}` : S;
  return /* @__PURE__ */ l(j, { children: [
    /* @__PURE__ */ o(M, { asChild: !0, children: /* @__PURE__ */ o(
      H,
      {
        variant: "outline",
        color: "neutral",
        disabled: typeof r == "boolean" ? r : void 0,
        className: R(
          "zen-w-72 zen-justify-between zen-font-normal",
          !t && "zen-text-zen-muted-fg",
          x
        ),
        iconLeft: /* @__PURE__ */ o(E, {}),
        children: N
      }
    ) }),
    /* @__PURE__ */ l(B, { className: "zen-w-auto zen-p-0", align: "start", children: [
      /* @__PURE__ */ o(
        $,
        {
          mode: "single",
          selected: t,
          onSelect: C,
          disabled: typeof r == "boolean" ? void 0 : r,
          captionLayout: v,
          startMonth: w,
          endMonth: T
        }
      ),
      /* @__PURE__ */ l("div", { className: "zen-flex zen-items-center zen-justify-between zen-gap-3 zen-border-t zen-border-zen-border zen-px-3 zen-py-2.5", children: [
        /* @__PURE__ */ o("label", { className: "zen-text-xs zen-text-zen-muted-fg", children: p.t("dateTimePicker.time") }),
        /* @__PURE__ */ o(
          F,
          {
            value: V(t, g),
            onValueChange: L,
            format: m,
            showSeconds: g,
            minuteStep: z,
            disabled: typeof r == "boolean" ? r : void 0
          }
        )
      ] })
    ] })
  ] });
}, E = () => /* @__PURE__ */ l("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: [
  /* @__PURE__ */ o("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }),
  /* @__PURE__ */ o("line", { x1: "16", y1: "2", x2: "16", y2: "6" }),
  /* @__PURE__ */ o("line", { x1: "8", y1: "2", x2: "8", y2: "6" }),
  /* @__PURE__ */ o("line", { x1: "3", y1: "10", x2: "21", y2: "10" })
] });
export {
  Y as DateTimePicker
};
//# sourceMappingURL=index21.js.map

import { jsxs as s, jsx as n } from "react/jsx-runtime";
import * as t from "react";
import { Button as u } from "./index71.js";
import { Popover as T, PopoverTrigger as W, PopoverContent as q } from "./index35.js";
import { Calendar as F } from "./index13.js";
import { useLocale as G } from "./index90.js";
import { cn as H } from "./index204.js";
function g(r) {
  return !!(r?.from && r?.to);
}
const _ = ({
  value: r,
  defaultValue: y,
  onValueChange: z,
  placeholder: b,
  disabled: i,
  className: x,
  numberOfMonths: C = 2,
  formatDate: d = (l) => l.toLocaleDateString(),
  cancelLabel: v,
  doneLabel: k,
  captionLayout: L,
  startMonth: w,
  endMonth: R
}) => {
  const l = G(), S = b ?? l.t("dateRangePicker.placeholder"), j = v ?? l.t("common.cancel"), P = k ?? l.t("common.done"), [m, f] = t.useState(!1), [B, N] = t.useState(
    y
  ), p = r !== void 0, e = p ? r : B, [c, a] = t.useState(e), h = t.useRef(e);
  t.useEffect(() => {
    m || a(e);
  }, [e, m]);
  const O = t.useCallback(
    (o) => {
      p || N(o), z?.(o);
    },
    [p, z]
  ), D = (o) => {
    o ? (h.current = e, a(e)) : a(h.current), f(o);
  }, I = (o) => {
    a(o);
  }, M = () => {
    g(c) && (O(c), f(!1));
  }, $ = () => {
    a(h.current), f(!1);
  }, A = e?.from ? e.to ? `${d(e.from)} – ${d(e.to)}` : d(e.from) : S, E = c?.from ?? e?.from;
  return /* @__PURE__ */ s(T, { open: m, onOpenChange: D, children: [
    /* @__PURE__ */ n(W, { asChild: !0, children: /* @__PURE__ */ n(
      u,
      {
        variant: "outline",
        color: "neutral",
        disabled: typeof i == "boolean" ? i : void 0,
        className: H(
          "zen-min-w-[16rem] zen-justify-between zen-font-normal",
          !e?.from && "zen-text-zen-muted-fg",
          x
        ),
        iconLeft: /* @__PURE__ */ n(J, {}),
        children: A
      }
    ) }),
    /* @__PURE__ */ s(q, { className: "zen-w-auto zen-p-0", align: "start", children: [
      /* @__PURE__ */ n(
        F,
        {
          mode: "range",
          selected: c,
          onSelect: I,
          numberOfMonths: C,
          defaultMonth: E,
          disabled: typeof i == "boolean" ? void 0 : i,
          captionLayout: L,
          startMonth: w,
          endMonth: R
        }
      ),
      /* @__PURE__ */ s("div", { className: "zen-flex zen-justify-end zen-gap-2 zen-border-t zen-border-zen-border zen-px-3 zen-py-2", children: [
        /* @__PURE__ */ n(
          u,
          {
            type: "button",
            variant: "ghost",
            color: "neutral",
            size: "sm",
            onClick: $,
            children: j
          }
        ),
        /* @__PURE__ */ n(
          u,
          {
            type: "button",
            variant: "solid",
            color: "primary",
            size: "sm",
            onClick: M,
            disabled: !g(c),
            children: P
          }
        )
      ] })
    ] })
  ] });
}, J = () => /* @__PURE__ */ s(
  "svg",
  {
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": !0,
    children: [
      /* @__PURE__ */ n("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }),
      /* @__PURE__ */ n("line", { x1: "16", y1: "2", x2: "16", y2: "6" }),
      /* @__PURE__ */ n("line", { x1: "8", y1: "2", x2: "8", y2: "6" }),
      /* @__PURE__ */ n("line", { x1: "3", y1: "10", x2: "21", y2: "10" })
    ]
  }
);
export {
  _ as DateRangePicker
};
//# sourceMappingURL=index19.js.map

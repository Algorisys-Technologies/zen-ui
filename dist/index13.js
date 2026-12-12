import { jsx as t, jsxs as h } from "react/jsx-runtime";
import * as u from "react";
/* empty css         */
/* empty css         */
import { Button as L } from "./index71.js";
import { Popover as M, PopoverTrigger as S, PopoverContent as A } from "./index35.js";
import { useLocale as g } from "./index90.js";
import { DayPicker as j } from "./index209.js";
import { cn as v } from "./index204.js";
import { DayButton as N } from "./index210.js";
const O = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" }, w = (o) => (c) => {
  const { onKeyDown: n } = c;
  return /* @__PURE__ */ t(
    o,
    {
      ...c,
      onKeyDown: (e) => {
        const r = O[e.key];
        if (r && getComputedStyle(e.currentTarget).direction === "rtl") {
          n?.({
            ...e,
            key: r,
            preventDefault: () => e.preventDefault(),
            stopPropagation: () => e.stopPropagation()
          });
          return;
        }
        n?.(e);
      }
    }
  );
}, R = w(N), T = ({ className: o, components: a, labels: c, ...n }) => {
  const e = g(), r = a?.DayButton, s = u.useMemo(() => r ? w(r) : void 0, [r]);
  return /* @__PURE__ */ t(
    j,
    {
      className: v(
        "zen-calendar zen-p-3 zen-[--rdp-accent-color:var(--zen-color-primary)] zen-[--rdp-accent-background-color:var(--zen-color-primary-soft)]",
        o
      ),
      components: n.dir === void 0 ? { ...a, DayButton: s ?? R } : a,
      labels: {
        labelMonthDropdown: () => e.t("calendar.month"),
        labelYearDropdown: () => e.t("calendar.year"),
        ...c
      },
      ...n
    }
  );
}, U = ({
  value: o,
  defaultValue: a,
  onValueChange: c,
  placeholder: n,
  disabled: e,
  className: r,
  formatDate: s = (d) => d.toLocaleDateString(),
  initialFocus: p = "first",
  captionLayout: D,
  startMonth: x,
  endMonth: z
}) => {
  const d = g(), b = n ?? d.t("datePicker.placeholder"), [k, f] = u.useState(!1), [C, P] = u.useState(a), m = o !== void 0, l = m ? o : C, B = (i) => {
    m || P(i), c?.(i), i && f(!1);
  };
  return /* @__PURE__ */ h(M, { open: k, onOpenChange: f, children: [
    /* @__PURE__ */ t(S, { asChild: !0, children: /* @__PURE__ */ t(
      L,
      {
        variant: "outline",
        color: "neutral",
        disabled: typeof e == "boolean" ? e : void 0,
        className: v(
          "zen-w-60 zen-justify-between zen-font-normal",
          !l && "zen-text-zen-muted-fg",
          r
        ),
        iconLeft: /* @__PURE__ */ t(I, {}),
        children: l ? s(l) : b
      }
    ) }),
    /* @__PURE__ */ t(
      A,
      {
        className: "zen-w-auto zen-p-0",
        align: "start",
        onOpenAutoFocus: p === "selected" ? (i) => {
          const y = q(i.currentTarget);
          y && (i.preventDefault(), y.focus());
        } : void 0,
        children: /* @__PURE__ */ t(
          T,
          {
            mode: "single",
            selected: l,
            defaultMonth: p === "selected" ? l : void 0,
            onSelect: B,
            disabled: typeof e == "boolean" ? void 0 : e,
            captionLayout: D,
            startMonth: x,
            endMonth: z
          }
        )
      }
    )
  ] });
}, q = (o) => o.querySelector("[data-selected]:not([data-outside]) button:not(:disabled)") ?? o.querySelector("[data-today]:not([data-outside]) button:not(:disabled)"), I = () => /* @__PURE__ */ h("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: [
  /* @__PURE__ */ t("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }),
  /* @__PURE__ */ t("line", { x1: "16", y1: "2", x2: "16", y2: "6" }),
  /* @__PURE__ */ t("line", { x1: "8", y1: "2", x2: "8", y2: "6" }),
  /* @__PURE__ */ t("line", { x1: "3", y1: "10", x2: "21", y2: "10" })
] });
export {
  T as Calendar,
  U as DatePicker,
  q as focusableDay
};
//# sourceMappingURL=index13.js.map

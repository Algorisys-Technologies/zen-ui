import { jsxs as E, jsx as z } from "react/jsx-runtime";
import * as d from "react";
import { useLocale as I } from "./index90.js";
import { cn as u } from "./index204.js";
const K = d.forwardRef(
  ({
    className: v,
    value: f,
    defaultValue: N,
    min: n,
    max: t,
    step: a = 1,
    onValueChange: w,
    disabled: l,
    onBlur: h,
    onKeyDown: x,
    ...k
  }, F) => {
    const p = I(), [C, M] = d.useState(
      N ?? null
    ), [i, m] = d.useState(null), y = f !== void 0, o = y ? f : C, s = (e) => {
      y || M(e), w?.(e);
    }, c = (e) => typeof n == "number" && e < n ? n : typeof t == "number" && e > t ? t : e, R = (e) => (typeof n != "number" || e >= n) && (typeof t != "number" || e <= t), g = () => {
      if (i === null || (m(null), i === "")) return;
      const e = Number(i);
      if (!Number.isFinite(e)) return;
      const r = c(e);
      r !== o && s(r);
    }, j = () => {
      s(c((o ?? n ?? 0) - a));
    }, D = () => {
      s(c((o ?? n ?? 0) + a));
    }, S = typeof n == "number" && o !== null && o <= n, B = typeof t == "number" && o !== null && o >= t;
    return /* @__PURE__ */ E(
      "div",
      {
        className: u(
          "zen-inline-flex zen-h-zen-control zen-items-stretch zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-overflow-hidden",
          l && "zen-opacity-50 zen-cursor-not-allowed",
          v
        ),
        children: [
          /* @__PURE__ */ z(
            "button",
            {
              type: "button",
              "aria-label": p.t("numberField.decrement"),
              onClick: j,
              disabled: l || S,
              className: u(
                "zen-px-3 zen-text-base zen-text-zen-foreground zen-bg-transparent",
                "hover:zen-bg-zen-muted disabled:zen-opacity-50 disabled:zen-cursor-not-allowed",
                "focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted"
              ),
              children: "−"
            }
          ),
          /* @__PURE__ */ z(
            "input",
            {
              ref: F,
              type: "number",
              inputMode: "decimal",
              value: i ?? o ?? "",
              min: n,
              max: t,
              step: a,
              disabled: l,
              onChange: (e) => {
                const r = e.target.value;
                if (m(r), r === "") {
                  s(null);
                  return;
                }
                const b = Number(r);
                Number.isFinite(b) && R(b) && s(b);
              },
              onBlur: (e) => {
                g(), h?.(e);
              },
              onKeyDown: (e) => {
                e.key === "Enter" && g(), x?.(e);
              },
              className: u(
                "zen-min-w-0 zen-flex-1 zen-text-center zen-text-sm zen-bg-transparent",
                "zen-border-x zen-border-zen-border",
                "focus:zen-outline-none focus-visible:zen-bg-zen-primary-soft",
                "disabled:zen-cursor-not-allowed",
                // hide native spinners
                "zen-[appearance:textfield] [&::-webkit-inner-spin-button]:zen-appearance-none [&::-webkit-outer-spin-button]:zen-appearance-none"
              ),
              ...k
            }
          ),
          /* @__PURE__ */ z(
            "button",
            {
              type: "button",
              "aria-label": p.t("numberField.increment"),
              onClick: D,
              disabled: l || B,
              className: u(
                "zen-px-3 zen-text-base zen-text-zen-foreground zen-bg-transparent",
                "hover:zen-bg-zen-muted disabled:zen-opacity-50 disabled:zen-cursor-not-allowed",
                "focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted"
              ),
              children: "+"
            }
          )
        ]
      }
    );
  }
);
K.displayName = "NumberField";
export {
  K as NumberField
};
//# sourceMappingURL=index11.js.map

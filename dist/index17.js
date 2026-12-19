import { jsxs as m, jsx as r, Fragment as T } from "react/jsx-runtime";
import * as N from "react";
import { cn as o } from "./index204.js";
import { arrowStep as _ } from "./index213.js";
import "./index214.js";
import "./index28.js";
import "./index112.js";
import "./index115.js";
import { useLocale as M } from "./index90.js";
const R = [
  ["strongly_disagree", "likert.stronglyDisagree", "likert.stronglyDisagreeShort"],
  ["disagree", "likert.disagree", "likert.disagreeShort"],
  ["neutral", "likert.neutral", "likert.neutralShort"],
  ["agree", "likert.agree", "likert.agreeShort"],
  ["strongly_agree", "likert.stronglyAgree", "likert.stronglyAgreeShort"]
], U = (s) => R.map(([b, p, d]) => ({ value: b, label: s(p), shortLabel: s(d) })), H = N.forwardRef(
  ({
    value: s,
    defaultValue: b,
    onValueChange: p,
    question: d,
    options: S,
    layout: i = "segmented",
    minLabel: h,
    maxLabel: x,
    disabled: t,
    readOnly: c,
    className: j,
    name: A,
    id: D,
    "aria-labelledby": v
  }, I) => {
    const C = M(), a = S ?? U(C.t), [L, E] = N.useState(b), y = s !== void 0, f = y ? s : L, z = !t && !c, g = (e) => {
      y || E(e), p?.(e);
    }, u = a.findIndex((e) => e.value === f), F = (e) => {
      if (!z || u < 0) return;
      const l = i === "stacked" ? e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0 : _(e.key, e.currentTarget), n = l ? Math.max(0, Math.min(a.length - 1, u + l)) : e.key === "Home" ? 0 : e.key === "End" ? a.length - 1 : -1;
      n < 0 || (e.preventDefault(), g(a[n].value), e.currentTarget.querySelectorAll('[role="radio"]')[n]?.focus());
    }, k = A;
    return /* @__PURE__ */ m(
      "div",
      {
        ref: I,
        className: o("zen-flex zen-flex-col zen-gap-2 zen-max-w-full", j),
        children: [
          d ? /* @__PURE__ */ r("p", { className: "zen-text-sm zen-font-medium zen-text-zen-foreground zen-m-0", children: d }) : null,
          /* @__PURE__ */ r(
            "div",
            {
              role: "radiogroup",
              id: D,
              "aria-labelledby": v,
              "aria-label": v ? void 0 : d,
              "aria-disabled": t || void 0,
              "aria-readonly": c || void 0,
              onKeyDown: F,
              className: o(
                i === "segmented" && // scroll the scale horizontally on narrow widths (keep corner clip vertically)
                "zen-flex zen-max-w-full zen-items-stretch zen-rounded-zen-md zen-border zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-overflow-x-auto zen-overflow-y-hidden zen-bg-zen-background",
                i === "stacked" && "zen-flex zen-flex-col zen-gap-1",
                // No border or fill: the marks are the affordance, and the ends are
                // named by the captions underneath rather than by a frame.
                i === "scale" && "zen-flex zen-max-w-full zen-items-end zen-justify-between zen-gap-1 zen-overflow-x-auto",
                t && "zen-opacity-50"
              ),
              children: a.map((e, l) => {
                const n = f === e.value, w = l === 0, O = l === a.length - 1;
                return i === "scale" ? /* @__PURE__ */ m(
                  "button",
                  {
                    type: "button",
                    role: "radio",
                    "aria-checked": n,
                    "aria-label": e.label,
                    disabled: t,
                    tabIndex: n || u < 0 && l === 0 ? 0 : -1,
                    onClick: () => z && g(e.value),
                    title: e.label,
                    className: o(
                      "zen-flex zen-flex-1 zen-flex-col zen-items-center zen-gap-1.5",
                      "zen-min-w-[2.5rem] zen-px-1 zen-py-1.5 zen-rounded-zen-sm",
                      "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-transition-colors",
                      z && "hover:zen-bg-zen-muted",
                      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                      (t || c) && "zen-cursor-default"
                    ),
                    children: [
                      /* @__PURE__ */ r(
                        "span",
                        {
                          "aria-hidden": !0,
                          className: o(
                            "zen-text-base zen-leading-none",
                            n ? "zen-text-zen-foreground zen-font-semibold" : "zen-text-zen-muted-fg"
                          ),
                          children: e.renderOption ? e.renderOption() : e.label
                        }
                      ),
                      /* @__PURE__ */ r(
                        "span",
                        {
                          "aria-hidden": !0,
                          className: o(
                            "zen-inline-flex zen-items-center zen-justify-center",
                            "zen-h-4 zen-w-4 zen-rounded-zen-full zen-border",
                            n ? "zen-border-zen-primary zen-bg-zen-primary" : "zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-bg-zen-background"
                          ),
                          children: n ? /* @__PURE__ */ r("span", { className: "zen-h-1.5 zen-w-1.5 zen-rounded-zen-full zen-bg-zen-primary-fg" }) : null
                        }
                      )
                    ]
                  },
                  e.value
                ) : i === "stacked" ? /* @__PURE__ */ m(
                  "button",
                  {
                    type: "button",
                    role: "radio",
                    "aria-checked": n,
                    "aria-label": e.label,
                    disabled: t,
                    tabIndex: n || u < 0 && l === 0 ? 0 : -1,
                    onClick: () => z && g(e.value),
                    className: o(
                      "zen-flex zen-items-center zen-gap-2 zen-px-2 zen-py-1.5 zen-rounded-zen-sm",
                      "zen-bg-transparent zen-border-0 zen-text-start zen-text-sm zen-cursor-pointer",
                      "zen-transition-colors",
                      z && "hover:zen-bg-zen-muted",
                      n && "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
                      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                      (t || c) && "zen-cursor-default"
                    ),
                    children: [
                      /* @__PURE__ */ r(
                        "span",
                        {
                          "aria-hidden": !0,
                          className: o(
                            "zen-inline-flex zen-items-center zen-justify-center",
                            "zen-h-4 zen-w-4 zen-rounded-zen-full zen-border",
                            n ? "zen-border-zen-primary zen-bg-zen-primary" : "zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-bg-zen-background"
                          ),
                          children: n ? /* @__PURE__ */ r("span", { className: "zen-h-1.5 zen-w-1.5 zen-rounded-zen-full zen-bg-zen-primary-fg" }) : null
                        }
                      ),
                      e.renderOption ? /* @__PURE__ */ r("span", { "aria-hidden": !0, children: e.renderOption() }) : /* @__PURE__ */ r("span", { children: e.label })
                    ]
                  },
                  e.value
                ) : /* @__PURE__ */ r(
                  "button",
                  {
                    type: "button",
                    role: "radio",
                    "aria-checked": n,
                    "aria-label": e.label,
                    disabled: t,
                    tabIndex: n || u < 0 && l === 0 ? 0 : -1,
                    onClick: () => z && g(e.value),
                    title: e.label,
                    className: o(
                      "zen-flex-1 zen-min-w-[3.5rem] zen-px-3 zen-py-2",
                      "zen-inline-flex zen-items-center zen-justify-center",
                      "zen-text-xs zen-font-medium",
                      "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-transition-colors",
                      !w && "zen-border-l zen-border-zen-border",
                      "zen-text-zen-muted-fg",
                      z && "hover:zen-bg-zen-muted hover:zen-text-zen-foreground",
                      n && "zen-bg-zen-primary zen-text-zen-primary-fg hover:zen-bg-zen-primary hover:zen-text-zen-primary-fg",
                      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
                      (t || c) && "zen-cursor-default",
                      w && "zen-rounded-l-zen-md",
                      O && "zen-rounded-r-zen-md"
                    ),
                    children: e.renderOption ? /* @__PURE__ */ r("span", { "aria-hidden": !0, children: e.renderOption() }) : /* @__PURE__ */ m(T, { children: [
                      /* @__PURE__ */ r("span", { className: "zen-hidden md:zen-inline", children: e.label }),
                      /* @__PURE__ */ r("span", { className: "md:zen-hidden", children: e.shortLabel ?? e.label })
                    ] })
                  },
                  e.value
                );
              })
            }
          ),
          i === "scale" && (h || x) ? (
            // Captions, not controls: they name the ends of the scale and are
            // not themselves answerable.
            /* @__PURE__ */ m("div", { className: "zen-flex zen-items-start zen-justify-between zen-gap-4 zen-text-xs zen-text-zen-muted-fg", children: [
              /* @__PURE__ */ r("span", { children: h }),
              /* @__PURE__ */ r("span", { className: "zen-text-end", children: x })
            ] })
          ) : null,
          k && f !== void 0 ? /* @__PURE__ */ r("input", { type: "hidden", name: k, value: f }) : null
        ]
      }
    );
  }
);
H.displayName = "Likert";
export {
  H as Likert
};
//# sourceMappingURL=index17.js.map

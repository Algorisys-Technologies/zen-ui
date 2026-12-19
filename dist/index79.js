import { jsxs as t, jsx as o } from "react/jsx-runtime";
import * as r from "react";
import { Dialog as h, Close as z, DialogPortal as w, DialogTrigger as $, Content as d, Description as g, DialogOverlay as c, DialogTitle as m } from "./index243.js";
import { useLocale as k } from "./index90.js";
import { useRestoreFocus as C } from "./index244.js";
import { cn as l } from "./index204.js";
const q = h, A = $, R = w, E = z, f = r.forwardRef(({ className: e, ...n }, a) => /* @__PURE__ */ o(
  c,
  {
    ref: a,
    className: l("zen-fixed zen-inset-0 zen-z-[var(--zen-z-overlay,50)] zen-bg-black/50", e),
    ...n
  }
));
f.displayName = c.displayName;
const T = r.forwardRef(({ className: e, children: n, variant: a = "default", showCloseButton: u = !0, overlayClassName: p, onOpenAutoFocus: x, onCloseAutoFocus: D, ...y }, v) => {
  const b = k(), N = C(x, D), i = a === "paper", s = /* @__PURE__ */ t(
    d,
    {
      ref: v,
      className: l(
        "zen-z-[var(--zen-z-overlay,50)] focus:zen-outline-none",
        i ? [
          /* Relative inside the scroll container, so it flows with the
             scroll rather than being pinned to the viewport. `mx-auto`
             centres it horizontally and `my-` is the sheet's margin on the
             desk — which is also what makes the bottom edge visible when
             you reach the end, instead of the document being clipped
             against the viewport. */
          "zen-relative zen-mx-auto zen-my-12 zen-w-full zen-max-w-3xl",
          "zen-rounded-zen-sm zen-bg-zen-background zen-text-zen-foreground zen-p-12 zen-shadow-zen-xl"
        ] : [
          "zen-fixed zen-left-1/2 zen-top-1/2 -zen-translate-x-1/2 -zen-translate-y-1/2",
          "zen-w-full zen-max-w-lg zen-max-h-[85vh] zen-overflow-y-auto",
          // A surface that paints its own background MUST paint its own
          // foreground. This is portalled to <body>, so "inherit" means the
          // consumer's body colour, not the app's — with a dark theme the
          // panel went dark and the text stayed black, at about 1.2:1. The
          // token was right the whole time; nothing read it.
          "zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-p-6 zen-shadow-zen-lg"
        ],
        e
      ),
      ...y,
      ...N,
      children: [
        n,
        u ? /* @__PURE__ */ o(
          z,
          {
            "aria-label": b.t("common.close"),
            className: l(
              "zen-absolute zen-end-3 zen-top-3 zen-h-7 zen-w-7 zen-inline-flex zen-items-center zen-justify-center",
              "zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-zen-muted-fg",
              "hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
              "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
            ),
            children: /* @__PURE__ */ o(P, {})
          }
        ) : null
      ]
    }
  );
  return /* @__PURE__ */ t(R, { children: [
    /* @__PURE__ */ o(f, { className: p }),
    i ? /* @__PURE__ */ o("div", { className: "zen-fixed zen-inset-0 zen-z-[var(--zen-z-overlay,50)] zen-overflow-y-auto", children: s }) : s
  ] });
});
T.displayName = d.displayName;
const j = ({
  className: e,
  ...n
}) => /* @__PURE__ */ o(
  "div",
  {
    className: l("zen-flex zen-flex-col zen-gap-1 zen-text-start zen-mb-3 zen-pe-8", e),
    ...n
  }
);
j.displayName = "DialogHeader";
const F = ({
  className: e,
  ...n
}) => /* @__PURE__ */ o(
  "div",
  {
    className: l(
      "zen-flex zen-flex-col-reverse sm:zen-flex-row sm:zen-justify-end zen-gap-2 zen-mt-5",
      e
    ),
    ...n
  }
);
F.displayName = "DialogFooter";
const L = r.forwardRef(({ className: e, ...n }, a) => /* @__PURE__ */ o(
  m,
  {
    ref: a,
    className: l(
      "zen-text-lg zen-font-semibold zen-leading-tight zen-text-zen-foreground",
      e
    ),
    ...n
  }
));
L.displayName = m.displayName;
const O = r.forwardRef(({ className: e, ...n }, a) => /* @__PURE__ */ o(
  g,
  {
    ref: a,
    className: l("zen-text-sm zen-text-zen-muted-fg zen-leading-snug", e),
    ...n
  }
));
O.displayName = g.displayName;
const P = () => /* @__PURE__ */ t("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: [
  /* @__PURE__ */ o("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
  /* @__PURE__ */ o("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
] });
export {
  q as Dialog,
  E as DialogClose,
  T as DialogContent,
  O as DialogDescription,
  F as DialogFooter,
  j as DialogHeader,
  f as DialogOverlay,
  R as DialogPortal,
  L as DialogTitle,
  A as DialogTrigger
};
//# sourceMappingURL=index79.js.map

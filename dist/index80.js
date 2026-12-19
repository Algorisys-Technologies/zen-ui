import { jsxs as f, jsx as o } from "react/jsx-runtime";
import * as r from "react";
import { Root as p, Action as x, Cancel as y, Portal as D, Trigger as N, Content as l, Description as s, Overlay as i, Title as z } from "./index245.js";
import { useRestoreFocus as u } from "./index244.js";
import { cn as t } from "./index204.js";
const O = p, P = N, A = D, d = r.forwardRef(({ className: e, ...n }, a) => /* @__PURE__ */ o(
  i,
  {
    ref: a,
    className: t("zen-fixed zen-inset-0 zen-z-[var(--zen-z-overlay,50)] zen-bg-black/50", e),
    ...n
  }
));
d.displayName = i.displayName;
const v = r.forwardRef(({ className: e, onOpenAutoFocus: n, onCloseAutoFocus: a, ...m }, c) => {
  const g = u(n, a);
  return /* @__PURE__ */ f(A, { children: [
    /* @__PURE__ */ o(d, {}),
    /* @__PURE__ */ o(
      l,
      {
        ref: c,
        className: t(
          "zen-fixed zen-left-1/2 zen-top-1/2 zen-z-[var(--zen-z-overlay,50)] -zen-translate-x-1/2 -zen-translate-y-1/2",
          "zen-w-full zen-max-w-lg zen-max-h-[85vh] zen-overflow-y-auto",
          "zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-p-6 zen-shadow-zen-lg",
          "focus:zen-outline-none",
          e
        ),
        ...m,
        ...g
      }
    )
  ] });
});
v.displayName = l.displayName;
const b = ({
  className: e,
  ...n
}) => /* @__PURE__ */ o("div", { className: t("zen-flex zen-flex-col zen-gap-1 zen-text-start zen-mb-3", e), ...n });
b.displayName = "AlertDialogHeader";
const w = ({
  className: e,
  ...n
}) => /* @__PURE__ */ o(
  "div",
  {
    className: t(
      "zen-flex zen-flex-col-reverse sm:zen-flex-row sm:zen-justify-end zen-gap-2 zen-mt-5",
      e
    ),
    ...n
  }
);
w.displayName = "AlertDialogFooter";
const R = r.forwardRef(({ className: e, ...n }, a) => /* @__PURE__ */ o(
  z,
  {
    ref: a,
    className: t("zen-text-lg zen-font-semibold zen-leading-tight zen-text-zen-foreground", e),
    ...n
  }
));
R.displayName = z.displayName;
const T = r.forwardRef(({ className: e, ...n }, a) => /* @__PURE__ */ o(
  s,
  {
    ref: a,
    className: t("zen-text-sm zen-text-zen-muted-fg zen-leading-snug", e),
    ...n
  }
));
T.displayName = s.displayName;
const k = x, H = y;
export {
  O as AlertDialog,
  k as AlertDialogAction,
  H as AlertDialogCancel,
  v as AlertDialogContent,
  T as AlertDialogDescription,
  w as AlertDialogFooter,
  b as AlertDialogHeader,
  d as AlertDialogOverlay,
  A as AlertDialogPortal,
  R as AlertDialogTitle,
  P as AlertDialogTrigger
};
//# sourceMappingURL=index80.js.map

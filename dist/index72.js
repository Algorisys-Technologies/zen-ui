import { jsx as a, jsxs as y } from "react/jsx-runtime";
import * as e from "react";
import { Portal as w, Root as x, Content as f, Arrow as C, Provider as T, Trigger as m } from "./index236.js";
import { watchFocusScroll as R } from "./index237.js";
import { cn as N } from "./index204.js";
const z = e.createContext(!1), h = (n) => /* @__PURE__ */ a(z.Provider, { value: !0, children: /* @__PURE__ */ a(T, { ...n }) });
h.displayName = "TooltipProvider";
const g = e.createContext(null), P = ({
  open: n,
  defaultOpen: t,
  onOpenChange: o,
  ...s
}) => {
  const [r, c] = e.useState(t ?? !1), i = e.useRef(null), u = e.useRef(null);
  e.useEffect(() => () => i.current?.stop(), []);
  const v = (l) => {
    if (!l && i.current?.echo) return;
    i.current?.stop();
    const p = u.current;
    i.current = l && p?.contains(document.activeElement) ? R(p) : null, n === void 0 && c(l), o?.(l);
  }, d = /* @__PURE__ */ a(g.Provider, { value: u, children: /* @__PURE__ */ a(x, { ...s, open: n ?? r, onOpenChange: v }) });
  return e.useContext(z) ? d : /* @__PURE__ */ a(h, { children: d });
};
P.displayName = "Tooltip";
const b = e.forwardRef((n, t) => {
  const o = e.useContext(g), s = e.useCallback(
    (r) => {
      o && (o.current = r), typeof t == "function" ? t(r) : t && (t.current = r);
    },
    [o, t]
  );
  return /* @__PURE__ */ a(m, { ...n, ref: s });
});
b.displayName = m.displayName;
const S = w, j = e.forwardRef(({ className: n, sideOffset: t = 6, arrow: o = !1, children: s, ...r }, c) => /* @__PURE__ */ y(
  f,
  {
    ref: c,
    sideOffset: t,
    className: N(
      "zen-z-[var(--zen-z-overlay,50)] zen-max-w-xs zen-px-2.5 zen-py-1.5",
      "zen-rounded-zen-md zen-bg-zen-neutral zen-text-xs zen-text-zen-neutral-fg",
      "zen-shadow-md",
      // Radix sets data-state="delayed-open" / "instant-open" / "closed".
      // Open uses a small transition; closed unmounts so we don't fade out.
      "zen-transition-opacity zen-duration-100 data-[state=closed]:zen-opacity-0",
      n
    ),
    ...r,
    children: [
      s,
      o ? /* @__PURE__ */ a(C, { className: "zen-fill-zen-neutral", width: 10, height: 5 }) : null
    ]
  }
));
j.displayName = f.displayName;
export {
  P as Tooltip,
  j as TooltipContent,
  S as TooltipPortal,
  h as TooltipProvider,
  b as TooltipTrigger
};
//# sourceMappingURL=index72.js.map

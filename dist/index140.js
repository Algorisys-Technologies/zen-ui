import { jsx as s, jsxs as x, Fragment as q } from "react/jsx-runtime";
import * as n from "react";
import { statusBarSides as A, statusBarCollapse as D } from "./index141.js";
import { statusBarItemVariants as H, statusBarSeparatorClass as J, statusBarVariants as K } from "./index203.js";
import { Icon as M } from "./index63.js";
import { useLocale as P } from "./index90.js";
import { useIsomorphicLayoutEffect as Q } from "./index207.js";
import { cn as w } from "./index204.js";
const T = (o, l) => o.length === l.length && o.every((u, R) => u === l[R]), U = n.forwardRef(
  ({ items: o, variant: l, size: u, label: R, onCollapse: z, className: F, ...I }, d) => {
    const k = P(), [i, E] = n.useState([]), v = A(o), g = [...v.start, ...v.end], L = v.end.find((e) => !i.includes(e.id))?.id, f = n.useRef(null), p = n.useRef([]), S = n.useRef({}), B = n.useRef({ items: o, ordered: g, collapsed: i, onCollapse: z });
    B.current = { items: o, ordered: g, collapsed: i, onCollapse: z };
    const y = n.useCallback(() => {
      const e = f.current;
      if (!e) return;
      const { items: t, ordered: r, collapsed: a, onCollapse: b } = B.current, c = getComputedStyle(e), V = e.clientWidth - (parseFloat(c.paddingLeft) || 0) - (parseFloat(c.paddingRight) || 0), G = parseFloat(c.columnGap) || 0;
      r.forEach((C, W) => {
        const N = p.current[W];
        N && !a.includes(C.id) && (S.current[C.id] = N.getBoundingClientRect().width);
      });
      const h = D(t, S.current, V, G);
      T(h, a) || (B.current.collapsed = h, E(h), b?.(h));
    }, []), m = n.useRef(null);
    Q(() => {
      if (typeof ResizeObserver > "u" || !f.current) return;
      const e = new ResizeObserver(() => y());
      m.current = e, e.observe(f.current);
      for (const t of p.current) t && e.observe(t);
      return () => {
        e.disconnect(), m.current = null;
      };
    }, [y]);
    const O = n.useRef([]), j = (e) => O.current[e] ??= (t) => {
      const r = p.current[e];
      r !== t && (r && m.current?.unobserve(r), p.current[e] = t, t && m.current?.observe(t));
    };
    return /* @__PURE__ */ s(
      "div",
      {
        ref: (e) => {
          f.current = e, typeof d == "function" ? d(e) : d && (d.current = e);
        },
        role: "group",
        "aria-label": R ?? k.t("statusBar.label"),
        className: w(K({ variant: l, size: u }), F),
        ...I,
        children: g.map((e, t) => {
          const r = i.includes(e.id), a = e.label === void 0 || e.label === null || e.label === "", b = H({ color: e.color ?? "none", interactive: !!e.onSelect }), c = /* @__PURE__ */ x(q, { children: [
            e.icon && /* @__PURE__ */ s(M, { name: e.icon, size: u === "sm" ? 12 : 14 }),
            e.title && !(a && e.onSelect) && /* @__PURE__ */ s("span", { className: "zen-sr-only", children: e.title }),
            !a && /* @__PURE__ */ s("span", { className: "zen-truncate", role: e.announce ? "status" : void 0, children: e.label })
          ] });
          return /* @__PURE__ */ x(
            "span",
            {
              ref: j(t),
              "data-status-item": e.id,
              "data-collapsed": r ? "" : void 0,
              className: w(
                r ? "zen-hidden" : "zen-inline-flex zen-h-full zen-shrink-0 zen-items-center zen-gap-1",
                L === e.id && "zen-ms-auto"
              ),
              children: [
                e.separatorBefore && /* @__PURE__ */ s("span", { "aria-hidden": "true", className: J }),
                e.onSelect ? /* @__PURE__ */ s(
                  "button",
                  {
                    type: "button",
                    className: b,
                    title: e.title,
                    "aria-label": a ? e.title : void 0,
                    disabled: e.disabled,
                    onClick: () => e.onSelect?.(),
                    children: c
                  }
                ) : /* @__PURE__ */ s("span", { className: b, title: e.title, children: c })
              ]
            },
            t
          );
        })
      }
    );
  }
);
U.displayName = "StatusBar";
export {
  U as StatusBar
};
//# sourceMappingURL=index140.js.map

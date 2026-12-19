import { jsx as v } from "react/jsx-runtime";
import * as n from "react";
import { FLEXIBLE_COLUMN_ORDER as M, flexibleColumnsForWidth as F, resolveFlexibleColumns as N } from "./index228.js";
import { useIsomorphicLayoutEffect as _ } from "./index207.js";
import { cn as R } from "./index204.js";
const A = {
  full: "zen-basis-full",
  "2/3": "zen-basis-2/3",
  "1/2": "zen-basis-1/2",
  "1/3": "zen-basis-1/3",
  "1/4": "zen-basis-1/4"
}, I = M, y = F;
function U(s, i, c) {
  return N(s, i, c).map((r) => ({ name: r.name, basis: A[r.share] }));
}
const W = "zen-flex zen-h-full zen-min-h-0 zen-w-full zen-overflow-hidden", k = "zen-flex zen-h-full zen-min-h-0 zen-min-w-0 zen-shrink zen-grow-0 zen-flex-col zen-overflow-y-auto zen-overflow-x-hidden zen-transition-all zen-duration-200 zen-ease-out", B = n.forwardRef(
  ({ layout: s = "OneColumn", onLayoutChange: i, startColumn: c, midColumn: r, endColumn: d, className: L, ...O }, u) => {
    const z = n.useRef(null), [l, S] = n.useState(3);
    _(() => {
      const e = z.current;
      if (!e || typeof ResizeObserver > "u") return;
      const o = () => {
        const f = e.offsetWidth;
        f && S(y(f));
      };
      o();
      const t = new ResizeObserver(o);
      return t.observe(e), () => t.disconnect();
    }, []);
    const b = c != null, h = r != null, p = d != null, m = n.useMemo(
      () => ({ start: b, mid: h, end: p }),
      [b, h, p]
    ), a = n.useMemo(
      () => U(s, l, m),
      [s, l, m]
    ), x = n.useMemo(
      () => ({ layout: s, maxColumnsCount: l, visibleColumns: a.map((e) => e.name) }),
      [s, l, a]
    ), C = n.useRef(i);
    n.useEffect(() => {
      C.current = i;
    }), n.useEffect(() => {
      C.current?.(x);
    }, [x]);
    const w = {
      start: c,
      mid: r,
      end: d
    }, E = (e) => {
      if (!m[e]) return null;
      const o = a.findIndex((f) => f.name === e), t = o > -1;
      return /* @__PURE__ */ v(
        "div",
        {
          "data-column": e,
          "data-visible": t ? "true" : "false",
          className: R(
            k,
            // `zen-hidden` rather than unmounting: a hidden column keeps its
            // scroll position and its state for when navigation comes back to
            // it, and display:none takes it out of the accessibility tree.
            t ? a[o].basis : "zen-hidden",
            // Separator on every visible column but the first, so the layout
            // never opens or closes with a stray edge.
            t && o > 0 ? "zen-border-l zen-border-zen-border" : null
          ),
          children: w[e]
        },
        e
      );
    };
    return /* @__PURE__ */ v(
      "div",
      {
        ref: (e) => {
          z.current = e, typeof u == "function" ? u(e) : u && (u.current = e);
        },
        "data-layout": s,
        "data-max-columns": l,
        className: R(W, L),
        ...O,
        children: I.map(E)
      }
    );
  }
);
B.displayName = "FlexibleColumnLayout";
export {
  B as FlexibleColumnLayout
};
//# sourceMappingURL=index53.js.map

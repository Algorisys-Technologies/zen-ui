import { jsx as c } from "react/jsx-runtime";
import * as a from "react";
import { useVirtualizer as z } from "./index254.js";
import { useIsomorphicLayoutEffect as R } from "./index207.js";
import { cn as I } from "./index204.js";
const S = (e) => e.totalCount !== void 0;
function b(e) {
  const { estimateSize: o = 36, maxHeight: h = 280, overscan: g = 6, className: x } = e, r = S(e), y = r ? e.totalCount : e.items.length, l = a.useRef(null), u = z({
    count: y,
    getScrollElement: () => l.current,
    estimateSize: typeof o == "function" ? o : () => o,
    overscan: g
  }), i = u.getVirtualItems(), m = r ? e.onVisibleRange : void 0, s = a.useRef(m);
  s.current = m;
  const d = a.useRef("");
  return R(() => {
    if (!i.length || !s.current) return;
    const t = i[0].index, n = i[i.length - 1].index, f = `${t}:${n}`;
    f !== d.current && (d.current = f, s.current(t, n));
  }, [i]), /* @__PURE__ */ c(
    "div",
    {
      ref: l,
      className: I("zen-overflow-y-auto", x),
      style: { maxHeight: h },
      children: /* @__PURE__ */ c(
        "div",
        {
          style: {
            height: u.getTotalSize(),
            position: "relative",
            width: "100%"
          },
          children: i.map((t) => {
            const n = r ? e.getItem(t.index) : e.items[t.index];
            return /* @__PURE__ */ c(
              "div",
              {
                style: {
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  transform: `translateY(${t.start}px)`,
                  height: t.size
                },
                children: r ? e.children({ item: n, index: t.index }) : e.children({ item: n, index: t.index })
              },
              !r && e.getKey && n !== void 0 ? e.getKey(n, t.index) : t.key
            );
          })
        }
      )
    }
  );
}
export {
  b as VirtualizedItems
};
//# sourceMappingURL=index180.js.map

import { jsxs as u, jsx as t } from "react/jsx-runtime";
import * as o from "react";
import { Button as re } from "./index71.js";
import { Popover as le, PopoverTrigger as se, PopoverContent as ae } from "./index35.js";
import { Command as ie, CommandInput as ce, CommandList as de, CommandLoading as ue, CommandEmpty as me, CommandGroup as S, CommandItem as q } from "./index185.js";
import { useLocale as he } from "./index90.js";
import { cn as fe } from "./index204.js";
const ke = ({
  options: s,
  onSearch: y,
  value: C,
  defaultValue: A,
  onValueChange: M,
  placeholder: _,
  searchPlaceholder: E,
  emptyMessage: T,
  debounceMs: w = 250,
  creatable: V,
  onCreate: L,
  createLabel: W,
  width: g = 240,
  disabled: $,
  invalid: N,
  id: F,
  "aria-label": G,
  "aria-describedby": Q,
  className: D
}) => {
  const a = he(), H = _ ?? a.t("combobox.placeholder"), J = E ?? a.t("combobox.searchPlaceholder"), K = T ?? a.t("combobox.noResults"), U = W ?? a.t("combobox.create"), r = typeof y == "function", [X, Y] = o.useState(A ?? ""), k = C !== void 0, i = k ? C : X, [h, v] = o.useState(!1), [c, R] = o.useState(""), [O, j] = o.useState([]), [f, z] = o.useState(!1), P = o.useRef(null), p = o.useRef(0);
  o.useEffect(() => {
    if (!r || !h) return;
    const e = ++p.current;
    P.current?.abort();
    const n = new AbortController();
    P.current = n, z(!0);
    const m = setTimeout(async () => {
      try {
        const x = await y(c);
        e === p.current && !n.signal.aborted && j(x);
      } catch {
        e === p.current && !n.signal.aborted && j([]);
      } finally {
        e === p.current && !n.signal.aborted && z(!1);
      }
    }, w);
    return () => {
      clearTimeout(m), n.abort();
    };
  }, [c, h, r, y, w]);
  const l = o.useMemo(
    () => r ? O : s ?? [],
    [r, O, s]
  ), Z = o.useMemo(() => {
    if (!r || !f) return l;
    const e = c.trim().toLowerCase();
    return e ? l.filter(
      (n) => `${n.label} ${(n.keywords ?? []).join(" ")}`.toLowerCase().includes(e)
    ) : l;
  }, [r, f, l, c]), I = o.useMemo(
    () => l.find((e) => e.value === i) ?? null,
    [l, i]
  ), b = o.useRef("");
  I && (b.current = I.label);
  const ee = i && b.current ? b.current : H, B = (e, n) => {
    k || Y(e), M?.(e, n);
  }, d = c.trim(), te = l.some(
    (e) => e.label.trim().toLowerCase() === d.toLowerCase()
  ), ne = !!(V && L) && d.length > 0 && !te;
  return /* @__PURE__ */ u(le, { open: h, onOpenChange: v, children: [
    /* @__PURE__ */ t(se, { asChild: !0, children: /* @__PURE__ */ t(
      re,
      {
        variant: "outline",
        color: "neutral",
        role: "combobox",
        "aria-expanded": h,
        id: F,
        "aria-label": G,
        "aria-describedby": Q,
        "aria-invalid": N ? "true" : void 0,
        disabled: $,
        className: fe(
          "zen-justify-between zen-font-normal",
          "aria-[invalid=true]:zen-border-zen-error",
          !i && "zen-text-zen-muted-fg",
          D
        ),
        style: { width: g },
        iconRight: /* @__PURE__ */ t(pe, {}),
        children: /* @__PURE__ */ t("span", { style: { overflow: "hidden", textOverflow: "ellipsis" }, children: ee })
      }
    ) }),
    /* @__PURE__ */ t(
      ae,
      {
        className: "zen-p-0",
        style: { width: typeof g == "number" ? g : void 0 },
        align: "start",
        children: /* @__PURE__ */ u(
          ie,
          {
            shouldFilter: !r,
            children: [
              /* @__PURE__ */ t(
                ce,
                {
                  value: c,
                  onValueChange: R,
                  placeholder: J
                }
              ),
              /* @__PURE__ */ u(de, { children: [
                r && f ? /* @__PURE__ */ t(ue, { children: a.t("combobox.searching") }) : null,
                r && f ? null : /* @__PURE__ */ t(me, { children: K }),
                /* @__PURE__ */ t(S, { children: Z.map((e) => /* @__PURE__ */ u(
                  q,
                  {
                    value: e.value,
                    keywords: [e.label, ...e.keywords ?? []],
                    disabled: e.disabled,
                    onSelect: (n) => {
                      if (e.disabled) return;
                      const m = n === i ? "" : n, x = m === "" ? null : l.find((oe) => oe.value === m) ?? null;
                      B(m, x), v(!1);
                    },
                    children: [
                      /* @__PURE__ */ t(
                        ye,
                        {
                          style: {
                            opacity: i === e.value ? 1 : 0,
                            marginRight: 6
                          }
                        }
                      ),
                      /* @__PURE__ */ t("span", { style: { flex: 1 }, children: e.content ?? e.label })
                    ]
                  },
                  e.value
                )) }),
                ne ? /* @__PURE__ */ t(S, { children: /* @__PURE__ */ u(
                  q,
                  {
                    value: `__create__${d}`,
                    keywords: [d],
                    onSelect: () => {
                      const e = L(d);
                      e && (b.current = e.label, B(e.value, e)), R(""), v(!1);
                    },
                    children: [
                      /* @__PURE__ */ t(be, { style: { marginRight: 6 } }),
                      /* @__PURE__ */ t("span", { style: { flex: 1 }, children: a.t("combobox.createOption", { verb: U, text: d }) })
                    ]
                  }
                ) }) : null
              ] })
            ]
          }
        )
      }
    )
  ] });
}, pe = () => /* @__PURE__ */ t("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: /* @__PURE__ */ t("polyline", { points: "6 9 12 15 18 9" }) }), be = ({ style: s }) => /* @__PURE__ */ u("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: s, children: [
  /* @__PURE__ */ t("line", { x1: "12", y1: "5", x2: "12", y2: "19" }),
  /* @__PURE__ */ t("line", { x1: "5", y1: "12", x2: "19", y2: "12" })
] }), ye = ({ style: s }) => /* @__PURE__ */ t("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, style: s, children: /* @__PURE__ */ t("polyline", { points: "20 6 9 17 4 12" }) });
export {
  ke as Combobox
};
//# sourceMappingURL=index181.js.map

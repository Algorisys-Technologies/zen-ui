import { jsx as a, jsxs as A } from "react/jsx-runtime";
import * as e from "react";
import { Root as q } from "./index217.js";
import { afterWidthTransition as J, afterTransition as Q } from "./index281.js";
import { Popover as X, PopoverAnchor as Z, PopoverContent as $ } from "./index35.js";
import { Tooltip as ee, TooltipTrigger as ne, TooltipContent as te } from "./index72.js";
import { useLocale as re } from "./index90.js";
import { useIsomorphicLayoutEffect as F, inertProps as W } from "./index207.js";
import { cn as l } from "./index204.js";
const N = "zen-duration-[var(--zen-sidebar-duration)] zen-ease-[var(--zen-sidebar-ease)]", _ = "[[data-collapsed]_&]:zen-overflow-hidden [[data-collapsed]_&]:zen-whitespace-nowrap [[data-transitioning]_&]:zen-overflow-hidden [[data-transitioning]_&]:zen-whitespace-nowrap", Y = e.createContext(null);
function C() {
  const t = e.useContext(Y);
  if (!t) throw new Error("useSidebar must be used within a <SidebarProvider>");
  return t;
}
function Ee({
  children: t,
  defaultCollapsed: r = !1,
  collapsed: n,
  onCollapsedChange: o,
  collapseMode: c = "icon",
  overlay: b
}) {
  const [u, y] = e.useState(r), f = n !== void 0, z = f ? n : u, d = e.useCallback(
    (m) => {
      f || y(m), o?.(m);
    },
    [f, o]
  ), [v, O] = e.useState(!1), S = typeof b == "object" ? b.below : void 0, s = b === !0, g = e.useMemo(
    () => s ? !0 : S !== void 0 ? { below: S } : void 0,
    [s, S]
  ), E = e.useMemo(
    () => ({
      collapsed: z,
      setCollapsed: d,
      toggle: () => d(!z),
      rail: z && c === "icon" && !v,
      collapseMode: c,
      overlayActive: v,
      setOverlayActive: O,
      overlay: g
    }),
    [z, d, c, v, g]
  );
  return /* @__PURE__ */ a(Y.Provider, { value: E, children: t });
}
const oe = e.forwardRef(({ className: t, ...r }, n) => {
  const { collapsed: o, setCollapsed: c, collapseMode: b, overlay: u, overlayActive: y, setOverlayActive: f } = C(), z = e.useRef(null), d = e.useCallback(
    (i) => {
      z.current = i, typeof n == "function" ? n(i) : n && (n.current = i);
    },
    [n]
  ), v = typeof u == "object" ? u.below : void 0, [O, S] = e.useState(!1);
  F(() => {
    const i = z.current?.parentElement;
    if (!i || v === void 0) {
      S(!1);
      return;
    }
    const k = () => S(i.clientWidth < v), w = new ResizeObserver(k);
    return w.observe(i), k(), () => w.disconnect();
  }, [v]);
  const s = u === !0 || O, g = e.useRef(!1), E = e.useRef(!1);
  F(() => {
    s !== g.current && (g.current = s, f(s), s ? (E.current = o, c(!0)) : c(E.current));
  }, [s, o, c, f]);
  const m = o && (b === "hidden" || s), M = s && y && !o, I = e.useRef(c);
  F(() => {
    I.current = c;
  }), e.useEffect(() => {
    const i = z.current;
    if (!M || !i) return;
    const k = document.activeElement instanceof HTMLElement ? document.activeElement : null, w = (x) => {
      I.current(!0), x && i.contains(document.activeElement) && k?.focus({ preventScroll: !0 });
    }, p = (x) => {
      x.key === "Escape" && !x.defaultPrevented && w(!0);
    }, P = (x) => {
      const G = x.target;
      i.contains(G) || G.closest?.("[data-sidebar-trigger]") || w(!1);
    }, H = (x) => {
      x.target.closest?.("a[href]") && w(!1);
    };
    document.addEventListener("keydown", p), document.addEventListener("pointerdown", P, !0), i.addEventListener("click", H);
    const V = requestAnimationFrame(() => {
      i.contains(document.activeElement) || i.querySelector('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')?.focus({ preventScroll: !0 });
    });
    return () => {
      cancelAnimationFrame(V), document.removeEventListener("keydown", p), document.removeEventListener("pointerdown", P, !0), i.removeEventListener("click", H);
    };
  }, [M]);
  const [R, L] = e.useState(!1), B = e.useRef(o), h = e.useRef(void 0);
  F(() => {
    if (B.current === o) return;
    B.current = o, h.current?.();
    const i = z.current;
    if (!i || s) {
      L(!1);
      return;
    }
    L(!0), h.current = J(i, () => L(!1));
  }, [o, s]), e.useEffect(() => () => h.current?.(), []);
  const [D, T] = e.useState(!1);
  return e.useEffect(() => {
    if (!s) {
      T(!1);
      return;
    }
    let i = requestAnimationFrame(() => {
      i = requestAnimationFrame(() => T(!0));
    });
    return () => cancelAnimationFrame(i);
  }, [s]), /* @__PURE__ */ a(
    "aside",
    {
      ref: d,
      "data-collapsed": o || void 0,
      "data-transitioning": R || void 0,
      "data-overlay": s ? "" : void 0,
      ...W(m),
      className: l(
        // Only the width animates, and everything inside is laid out so it
        // does not have to: rows keep their place and the aside clips
        // whatever no longer fits. It used to restyle every row on the first
        // frame while the width was still 256px, which threw each icon 100px
        // to the right and back, and on expand drew full labels over the page
        // from a 64px rail.
        "zen-flex zen-h-full zen-flex-col zen-border-r zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-transition-[width]",
        N,
        !s && (o || R) && "zen-overflow-hidden",
        s ? (
          // Overlay: a full-width panel whose negative end margin cancels its
          // own width, so it takes no room in the row and the content that
          // follows starts where it does, underneath it. The same element
          // and children as the in-flow layout (unlike Solid's wrapper
          // panel), so crossing the breakpoint does not remount the menu.
          l(
            "zen-relative zen-z-30 zen-w-64 zen-shrink-0 -zen-me-64 zen-shadow-lg",
            // It slides in from its edge on the sidebar's clock rather than
            // appearing. Visibility is transitioned only on the way out, so
            // the panel stays drawn until the slide has finished. On the way
            // in it must not be: a transition's first frame holds its start
            // value, so the panel was still hidden when focus moved into it,
            // and the focus went nowhere.
            m && "zen-invisible -zen-translate-x-full rtl:zen-translate-x-full",
            D ? m ? "zen-transition-[transform,visibility]" : "zen-transition-transform" : "zen-transition-none"
          )
        ) : m ? "zen-w-0 zen-border-r-0" : o ? "zen-w-16" : "zen-w-64",
        t
      ),
      ...r
    }
  );
});
oe.displayName = "Sidebar";
const ae = e.forwardRef(({ className: t, ...r }, n) => {
  const { rail: o } = C();
  return /* @__PURE__ */ a(
    "div",
    {
      ref: n,
      className: l(
        // The header stays a row on the rail: its inline padding grows just
        // enough to centre the 36px toggle, and its text fades and is
        // clipped. It used to restack into a column on the first frame, which
        // moved the toggle you had just clicked 100px out from under the
        // pointer. Faded, not sr-only, so the name is still read.
        "zen-flex zen-items-center zen-gap-2 zen-py-3 zen-transition-[padding]",
        "[&>span]:zen-transition-opacity [&>strong]:zen-transition-opacity",
        N,
        "[&>span]:zen-duration-[var(--zen-sidebar-duration)] [&>strong]:zen-duration-[var(--zen-sidebar-duration)]",
        _,
        o ? "zen-px-3.5 [&>span]:zen-opacity-0 [&>strong]:zen-opacity-0" : "zen-px-3",
        t
      ),
      ...r
    }
  );
});
ae.displayName = "SidebarHeader";
const ie = e.forwardRef(({ className: t, ...r }, n) => {
  const { rail: o } = C();
  return /* @__PURE__ */ a(
    "span",
    {
      ref: n,
      className: l(
        "zen-min-w-0 zen-truncate zen-font-semibold zen-transition-opacity",
        N,
        o && "zen-opacity-0",
        t
      ),
      ...r
    }
  );
});
ie.displayName = "SidebarHeaderLabel";
const j = e.forwardRef(({ className: t, ...r }, n) => /* @__PURE__ */ a(
  "span",
  {
    ref: n,
    "data-sidebar-badge": "",
    className: l(
      "zen-ml-auto zen-min-w-5 zen-rounded-zen-sm zen-bg-zen-muted zen-px-1.5 zen-text-center zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-muted-fg",
      t
    ),
    ...r
  }
));
j.displayName = "SidebarMenuBadge";
const se = e.forwardRef(({ className: t, ...r }, n) => /* @__PURE__ */ a(
  "div",
  {
    ref: n,
    className: l("zen-flex zen-min-h-0 zen-flex-1 zen-flex-col zen-gap-1 zen-overflow-y-auto zen-p-2", t),
    ...r
  }
));
se.displayName = "SidebarContent";
const le = e.forwardRef(({ className: t, ...r }, n) => {
  const { rail: o } = C();
  return /* @__PURE__ */ a(
    "div",
    {
      ref: n,
      className: l(
        "zen-mt-auto zen-flex zen-items-center zen-gap-2 zen-border-t zen-border-zen-border zen-py-3 zen-transition-[padding]",
        N,
        _,
        // On the rail its inset matches the content's, which is what centres
        // a menu row's icon there; expanded it keeps its 12px.
        o ? "zen-px-2" : "zen-px-3",
        t
      ),
      ...r
    }
  );
});
le.displayName = "SidebarFooter";
const de = e.forwardRef(({ className: t, ...r }, n) => /* @__PURE__ */ a("div", { ref: n, className: l("zen-flex zen-flex-col zen-gap-1 zen-py-2", t), ...r }));
de.displayName = "SidebarGroup";
const ce = e.forwardRef(({ className: t, ...r }, n) => {
  const { rail: o } = C();
  return /* @__PURE__ */ a(
    "div",
    {
      ref: n,
      className: l(
        "zen-px-3 zen-py-1 zen-text-xs zen-font-medium zen-uppercase zen-tracking-wide zen-text-zen-muted-fg zen-transition-[margin,opacity]",
        N,
        _,
        // On the rail it folds away: a negative top margin of its own height
        // plus the group's gap, eased, so the rows below glide up with the
        // width instead of jumping 24px on the first frame (shadcn folds it
        // the same way). The height is the type token's line height plus its
        // padding, so a theme's line height carries through. Faded, not
        // sr-only, so the group is still named.
        o && "-zen-mt-[calc(var(--zen-line-height-xs)+var(--zen-space-2)+var(--zen-space-1))] zen-opacity-0",
        t
      ),
      ...r
    }
  );
});
ce.displayName = "SidebarGroupLabel";
const ue = e.forwardRef(({ className: t, ...r }, n) => (
  // The list reset is the component's own job: zen-ui ships no element reset
  // (it is opt-in via /preflight), so without this the browser default
  // `list-style: disc` + `padding-inline-start: 40px` apply. That 40px ate the
  // collapsed rail — 64px wide, less 16px of padding, less 40px, left 8px of
  // room for a 16px icon.
  /* @__PURE__ */ a(
    "ul",
    {
      ref: n,
      className: l("zen-m-0 zen-flex zen-w-full zen-list-none zen-flex-col zen-gap-0.5 zen-p-0", t),
      ...r
    }
  )
));
ue.displayName = "SidebarMenu";
const ze = e.forwardRef(({ className: t, ...r }, n) => /* @__PURE__ */ a("li", { ref: n, className: l("zen-w-full", t), ...r }));
ze.displayName = "SidebarMenuItem";
const fe = 300, K = e.forwardRef(({ className: t, asChild: r = !1, active: n = !1, tooltip: o, ...c }, b) => {
  const { rail: u } = C(), [y, f] = e.useState(!1);
  e.useEffect(() => f(!1), [u]);
  const d = /* @__PURE__ */ a(
    r ? q : "button",
    {
      ref: b,
      "data-active": n || void 0,
      className: l(
        "zen-relative zen-flex zen-w-full zen-items-center zen-gap-2 zen-rounded-zen-md zen-py-2 zen-text-sm zen-font-medium zen-no-underline zen-transition-[color,background-color,padding]",
        N,
        _,
        "hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
        "[&>svg]:zen-size-4 [&>svg]:zen-shrink-0",
        "[&>span]:zen-min-w-0 [[data-collapsed]_&>span]:zen-truncate [[data-transitioning]_&>span]:zen-truncate",
        "[&>span]:zen-transition-opacity [&>span]:zen-duration-[var(--zen-sidebar-duration)] [&>span]:zen-ease-[var(--zen-sidebar-ease)]",
        // As a link (asChild <a>) it would otherwise take the browser's
        // underline and link blue: zen-ui ships no element reset.
        // SidebarMenuSubButton has always set both.
        n ? "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg" : "zen-text-zen-foreground",
        // On the rail the icon is centred by padding that eases over — the
        // content's 8px inset plus 16px puts a 16px icon dead centre of the
        // 64px rail — not by `justify-center` flipping on the first frame,
        // which threw it 100px right while the rail was still wide. The label
        // stays in the row, truncated and faded, and the rail clips it: it
        // shrinks with the width instead of vanishing at t=0. Faded, not
        // hidden, so the row keeps its accessible name.
        u ? "zen-px-4 [&>span]:zen-opacity-0" : "zen-px-3",
        t
      ),
      ...c
    }
  );
  return o === void 0 ? d : /* @__PURE__ */ A(ee, { open: u && y, onOpenChange: f, delayDuration: fe, children: [
    /* @__PURE__ */ a(ne, { asChild: !0, children: d }),
    /* @__PURE__ */ a(te, { side: "right", children: o })
  ] });
});
K.displayName = "SidebarMenuButton";
const U = (
  // Every side is set explicitly: `zen-m-0`/`zen-p-0` plus a directional
  // `zen-ml-4` are the same specificity, so which one wins would come down to
  // UnoCSS's emit order rather than intent.
  "zen-mb-0 zen-ml-4 zen-mr-0 zen-mt-0.5 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-pb-0 zen-pl-3 zen-pr-0 zen-pt-0"
), me = "zen-border-solid zen-border-y-0 zen-border-r-0 zen-border-l-[length:var(--zen-sidebar-guide-width)] zen-border-l-[color:var(--zen-sidebar-guide)]", pe = "zen-ml-0 zen-border-0 zen-pl-0 [--zen-sidebar-guide-current:transparent]", be = ({ open: t, after: r, faded: n }) => /* @__PURE__ */ a(
  "svg",
  {
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    className: l(
      r ? "zen-ml-1" : "zen-ml-auto",
      "zen-transition-[transform,opacity]",
      N,
      t && "zen-rotate-90",
      // On the rail it would read as a second icon.
      n && "zen-opacity-0"
    ),
    children: /* @__PURE__ */ a("polyline", { points: "9 18 15 12 9 6" })
  }
);
function Me({
  label: t,
  icon: r,
  defaultOpen: n = !1,
  open: o,
  onOpenChange: c,
  active: b = !1,
  badge: u,
  tooltip: y,
  children: f,
  className: z
}) {
  const { rail: d } = C(), v = u !== void 0, [O, S] = e.useState(n), s = o !== void 0, g = s ? o : O, E = e.useCallback(
    (p) => {
      s || S(p), c?.(p);
    },
    [s, c]
  ), [m, M] = e.useState(!1);
  e.useEffect(() => {
    M(!1);
  }, [d]);
  const I = e.useRef(null), R = e.useRef(null), L = e.useRef(!1), B = (p) => {
    p || (L.current = !0, setTimeout(() => L.current = !1)), M(p);
  }, h = g && !d, [D, T] = e.useState(h), [i, k] = e.useState(h), w = e.useRef(null);
  return F(() => {
    if (h) {
      T(!0);
      const P = requestAnimationFrame(() => {
        w.current?.offsetHeight, k(!0);
      });
      return () => cancelAnimationFrame(P);
    }
    k(!1);
    const p = w.current;
    if (!p) {
      T(!1);
      return;
    }
    return Q(p, "grid-template-rows", () => T(!1));
  }, [h]), /* @__PURE__ */ A(X, { open: d && m, onOpenChange: B, children: [
    /* @__PURE__ */ a(Z, { asChild: !0, children: /* @__PURE__ */ A(
      K,
      {
        ref: I,
        active: b,
        tooltip: y,
        className: z,
        "aria-expanded": d ? m : g,
        "aria-haspopup": d ? "dialog" : void 0,
        onPointerDown: () => {
          R.current = d ? m || L.current : g;
        },
        onClick: () => {
          d ? M(!(R.current ?? m)) : E(!(R.current ?? g)), R.current = null;
        },
        children: [
          r,
          /* @__PURE__ */ a("span", { children: t }),
          v ? /* @__PURE__ */ a(j, { children: u }) : null,
          /* @__PURE__ */ a(be, { open: g && !d, after: v, faded: d })
        ]
      }
    ) }),
    D ? /* @__PURE__ */ a(
      "div",
      {
        ref: w,
        ...W(!i),
        className: l(
          "zen-grid zen-transition-[grid-template-rows,margin]",
          N,
          // The list's own top margin moves out here, or a closed track
          // would still hold it open by 2px.
          i ? "zen-mt-0.5 zen-grid-rows-[1fr]" : "zen-mt-0 zen-grid-rows-[0fr]"
        ),
        children: /* @__PURE__ */ a("div", { className: "zen-min-h-0 zen-overflow-hidden", children: /* @__PURE__ */ a("ul", { "data-sidebar": "menu-sub", className: l(U, me, "zen-mt-0"), children: d && m ? null : f }) })
      }
    ) : null,
    /* @__PURE__ */ A(
      $,
      {
        side: "right",
        align: "start",
        className: "zen-w-56 zen-p-2",
        onCloseAutoFocus: (p) => {
          p.preventDefault(), queueMicrotask(() => {
            (!document.activeElement || document.activeElement === document.body) && I.current?.focus({ preventScroll: !0 });
          });
        },
        children: [
          /* @__PURE__ */ A(
            "div",
            {
              className: l(
                "zen-px-2 zen-pb-1.5 zen-text-xs zen-font-semibold zen-text-zen-muted-fg",
                // Only with a badge, so a heading without one renders as before.
                v && "zen-flex zen-items-center zen-gap-2"
              ),
              children: [
                t,
                v ? /* @__PURE__ */ a(j, { children: u }) : null
              ]
            }
          ),
          /* @__PURE__ */ a("ul", { className: l(U, pe), children: f })
        ]
      }
    )
  ] });
}
const ve = e.forwardRef(({ className: t, ...r }, n) => /* @__PURE__ */ a("li", { ref: n, className: l("zen-w-full", t), ...r }));
ve.displayName = "SidebarMenuSubItem";
const ge = e.forwardRef(({ className: t, asChild: r = !1, active: n = !1, ...o }, c) => /* @__PURE__ */ a(
  r ? q : "button",
  {
    ref: c,
    "data-active": n || void 0,
    className: l(
      "zen-flex zen-w-full zen-items-center zen-gap-2 zen-rounded-zen-md zen-px-3 zen-py-1.5 zen-text-sm zen-no-underline zen-transition-colors",
      // One line while the sidebar is collapsed or moving: wrapped, a
      // sub-row grew taller as a closing sidebar narrowed and pushed every
      // row below it down mid-animation.
      _,
      "[[data-collapsed]_&>span]:zen-truncate [[data-transitioning]_&>span]:zen-truncate",
      "hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      "[&>svg]:zen-size-4 [&>svg]:zen-shrink-0",
      n ? "zen-bg-zen-primary-soft zen-font-medium zen-text-zen-primary-soft-fg" : "zen-text-zen-foreground",
      // The current-row mark: a bar centred on the list's guide line, level
      // with this row. Invisible until --zen-sidebar-guide-current is given
      // a colour. The row starts the list's padding (zen-pl-3) right of the
      // guide, and half the guide's width further on.
      n && "zen-relative before:zen-pointer-events-none before:zen-absolute before:zen-inset-y-1 before:-zen-left-3 before:zen-w-[var(--zen-sidebar-guide-current-width)] before:zen-translate-x-[calc(-50%-var(--zen-sidebar-guide-width)/2)] before:zen-rounded-full before:zen-bg-[var(--zen-sidebar-guide-current)] before:zen-content-empty",
      t
    ),
    ...o
  }
));
ge.displayName = "SidebarMenuSubButton";
const we = e.forwardRef(({ className: t, ...r }, n) => /* @__PURE__ */ a(
  "li",
  {
    ref: n,
    role: "presentation",
    "data-sidebar": "menu-sub-label",
    className: l(
      "zen-w-full zen-px-3 zen-pb-0.5 zen-pt-2 zen-text-xs zen-font-semibold zen-text-zen-muted-fg first:zen-pt-1",
      _,
      "[[data-collapsed]_&]:zen-truncate [[data-transitioning]_&]:zen-truncate",
      t
    ),
    ...r
  }
));
we.displayName = "SidebarMenuSubLabel";
const ye = e.forwardRef(({ className: t, asChild: r = !1, onClick: n, children: o, ...c }, b) => {
  const u = re(), { toggle: y } = C();
  return /* @__PURE__ */ a(
    r ? q : "button",
    {
      ref: b,
      "aria-label": u.t("sidebar.toggleSidebar"),
      "data-sidebar-trigger": "",
      onClick: (z) => {
        n?.(z), y();
      },
      className: l(
        // Never squeezed by the header's clipped text on the rail.
        "zen-inline-flex zen-h-9 zen-w-9 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-md zen-text-zen-foreground zen-transition-colors hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
        t
      ),
      ...c,
      children: o ?? /* @__PURE__ */ A("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", "aria-hidden": "true", children: [
        /* @__PURE__ */ a("line", { x1: "3", y1: "6", x2: "21", y2: "6" }),
        /* @__PURE__ */ a("line", { x1: "3", y1: "12", x2: "21", y2: "12" }),
        /* @__PURE__ */ a("line", { x1: "3", y1: "18", x2: "21", y2: "18" })
      ] })
    }
  );
});
ye.displayName = "SidebarTrigger";
export {
  oe as Sidebar,
  se as SidebarContent,
  le as SidebarFooter,
  de as SidebarGroup,
  ce as SidebarGroupLabel,
  ae as SidebarHeader,
  ie as SidebarHeaderLabel,
  ue as SidebarMenu,
  j as SidebarMenuBadge,
  K as SidebarMenuButton,
  ze as SidebarMenuItem,
  Me as SidebarMenuSub,
  ge as SidebarMenuSubButton,
  ve as SidebarMenuSubItem,
  we as SidebarMenuSubLabel,
  Ee as SidebarProvider,
  ye as SidebarTrigger,
  C as useSidebar
};
//# sourceMappingURL=index188.js.map

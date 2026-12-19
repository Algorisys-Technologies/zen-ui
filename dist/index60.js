import { jsxs as z, jsx as l } from "react/jsx-runtime";
import * as t from "react";
import { cn as I } from "./index204.js";
import { arrowStep as oe } from "./index213.js";
import "./index214.js";
import "./index28.js";
import "./index112.js";
import "./index115.js";
import { settleScroll as ie } from "./index232.js";
import { useLocale as se } from "./index90.js";
import { useIsomorphicLayoutEffect as K } from "./index207.js";
const C = (r) => `h${Math.min(Math.max(r, 1), 6)}`, ce = (r, c) => {
  const f = parseFloat(getComputedStyle(c).scrollMarginTop) || 0;
  return c.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - f;
}, ae = () => typeof window < "u" && typeof window.matchMedia == "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, le = t.forwardRef(
  ({
    sections: r,
    selectedSectionId: c,
    defaultSelectedSectionId: f,
    onSelectedSectionChange: D,
    header: $,
    title: w,
    showAnchorBar: b = !0,
    anchorBarLabel: q,
    headingLevel: k = 2,
    className: G,
    children: N,
    ...J
  }, Q) => {
    const U = se(), V = q ?? U.t("objectPage.objectPageSections"), W = C(k), X = C(k + 1), Y = C(k + 2), g = t.useRef(null), P = t.useRef(null), d = t.useRef(/* @__PURE__ */ new Map()), m = r[0]?.id, [Z, L] = t.useState(
      f ?? m
    ), A = c ?? Z, h = t.useRef(
      c ?? f ?? m
    ), T = t.useRef(!1), M = t.useRef(null), v = t.useRef(null);
    t.useEffect(() => () => v.current?.(), []);
    const F = t.useRef(D);
    t.useEffect(() => {
      F.current = D;
    });
    const y = t.useCallback((e) => {
      L(e), F.current?.(e);
    }, []), [a, E] = t.useState(0);
    K(() => {
      const e = P.current;
      if (!e) {
        E(0);
        return;
      }
      if (E(e.offsetHeight), typeof ResizeObserver > "u") return;
      const n = new ResizeObserver(() => E(e.offsetHeight));
      return n.observe(e), () => n.disconnect();
    }, [b]);
    const [_, ee] = t.useState(0), O = r[r.length - 1]?.id;
    K(() => {
      const e = g.current, n = O ? d.current.get(O) : void 0;
      if (!e || !n) return;
      const i = () => ee(Math.max(0, e.clientHeight - n.offsetHeight - a));
      if (i(), typeof ResizeObserver > "u") return;
      const o = new ResizeObserver(i);
      return o.observe(e), o.observe(n), () => o.disconnect();
    }, [O, a, r]), t.useEffect(() => {
      const e = g.current;
      if (!e || typeof IntersectionObserver > "u") return;
      const n = r.map((s) => d.current.get(s.id)).filter((s) => !!s);
      if (!n.length) return;
      const i = /* @__PURE__ */ new Set(), o = new IntersectionObserver(
        (s) => {
          for (const R of s) {
            const H = R.target.dataset.sectionId;
            H && (R.isIntersecting ? i.add(H) : i.delete(H));
          }
          if (T.current) return;
          const u = r.find((R) => i.has(R.id))?.id;
          !u || u === h.current || (h.current = u, y(u));
        },
        {
          root: e,
          // The extra pixel is the difference between "at the bottom, the last
          // section is current" and "at the bottom, the second-to-last section
          // is current by a rounding error": at max scroll the last section's
          // top lands exactly on the line, which leaves its predecessor's bottom
          // edge exactly there too. Nudging the line down a pixel decides it.
          rootMargin: `-${a + 1}px 0px 0px 0px`,
          threshold: 0
        }
      );
      return n.forEach((s) => o.observe(s)), M.current = () => {
        n.forEach((s) => {
          o.unobserve(s), o.observe(s);
        });
      }, () => {
        M.current = null, o.disconnect();
      };
    }, [r, a, y]);
    const p = t.useCallback(
      (e, { animate: n, notify: i }) => {
        const o = d.current.get(e), s = g.current;
        if (!o || !s) return;
        h.current = e, i ? y(e) : L(e), v.current?.(), T.current = !0;
        const u = ce(s, o);
        v.current = ie(s, u, () => {
          v.current = null, T.current = !1, M.current?.();
        }), s.scrollTo({ top: u, behavior: n && !ae() ? "smooth" : "auto" });
      },
      [y]
    ), S = t.useRef(!1);
    t.useEffect(() => {
      if (S.current || b && a === 0) return;
      S.current = !0;
      const e = c ?? f;
      !e || e === m || p(e, { animate: !1, notify: !1 });
    }, [a, b, c, f, m, p]), t.useEffect(() => {
      c !== void 0 && c !== h.current && p(c, { animate: !0, notify: !1 });
    }, [c, p]);
    const [ne, B] = t.useState(null), te = ne ?? A ?? m, j = t.useRef(/* @__PURE__ */ new Map()), x = (e) => {
      B(e), j.current.get(e)?.focus();
    }, re = (e, n) => {
      const i = r.length - 1, o = oe(e.key, e.currentTarget);
      o === 1 ? (e.preventDefault(), x(r[n === i ? 0 : n + 1].id)) : o === -1 ? (e.preventDefault(), x(r[n === 0 ? i : n - 1].id)) : e.key === "Home" ? (e.preventDefault(), x(r[0].id)) : e.key === "End" && (e.preventDefault(), x(r[i].id));
    };
    return /* @__PURE__ */ z(
      "div",
      {
        ref: Q,
        className: I(
          "zen-flex zen-h-full zen-flex-col zen-overflow-hidden zen-bg-zen-background zen-text-zen-foreground",
          G
        ),
        ...J,
        children: [
          w || N ? /* @__PURE__ */ z("div", { className: "zen-flex zen-shrink-0 zen-items-center zen-gap-3 zen-border-b zen-border-zen-border zen-px-zen-section-x zen-py-zen-bar-y", children: [
            w ? /* @__PURE__ */ l(W, { className: "zen-m-0 zen-min-w-0 zen-truncate zen-text-base zen-font-semibold", children: w }) : null,
            N ? /* @__PURE__ */ l("div", { className: "zen-ml-auto zen-flex zen-shrink-0 zen-items-center zen-gap-2", children: N }) : null
          ] }) : null,
          /* @__PURE__ */ z(
            "div",
            {
              ref: g,
              className: "zen-relative zen-min-h-0 zen-flex-1 zen-overflow-y-auto",
              style: { scrollPaddingTop: a },
              children: [
                $ ? /* @__PURE__ */ l("div", { className: "zen-border-b zen-border-zen-border zen-px-zen-section-x zen-py-4", children: $ }) : null,
                b ? /* @__PURE__ */ l(
                  "nav",
                  {
                    ref: P,
                    "aria-label": V,
                    className: "zen-sticky zen-top-0 zen-z-10 zen-flex zen-h-zen-anchor-bar zen-items-stretch zen-gap-1 zen-overflow-x-auto zen-border-b zen-border-zen-border zen-bg-zen-background zen-px-4",
                    children: r.map((e, n) => {
                      const i = A === e.id;
                      return /* @__PURE__ */ z(
                        "button",
                        {
                          ref: (o) => {
                            o ? j.current.set(e.id, o) : j.current.delete(e.id);
                          },
                          type: "button",
                          "data-anchor-id": e.id,
                          "aria-current": i ? "true" : void 0,
                          tabIndex: te === e.id ? 0 : -1,
                          onFocus: () => B(e.id),
                          onKeyDown: (o) => re(o, n),
                          onClick: () => p(e.id, { animate: !0, notify: !0 }),
                          className: I(
                            "zen-relative zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-whitespace-nowrap zen-border-0 zen-bg-transparent zen-px-3 zen-text-sm zen-transition-colors",
                            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
                            i ? "zen-font-semibold zen-text-zen-primary" : "zen-text-zen-muted-fg hover:zen-text-zen-foreground"
                          ),
                          children: [
                            e.title,
                            i ? /* @__PURE__ */ l(
                              "span",
                              {
                                "aria-hidden": "true",
                                className: "zen-absolute zen-inset-x-2 zen-bottom-0 zen-h-0.5 zen-rounded-zen-full zen-bg-zen-primary"
                              }
                            ) : null
                          ]
                        },
                        e.id
                      );
                    })
                  }
                ) : null,
                r.map((e) => /* @__PURE__ */ z(
                  "section",
                  {
                    id: e.id,
                    "data-section-id": e.id,
                    "aria-labelledby": `${e.id}-title`,
                    ref: (n) => {
                      n ? d.current.set(e.id, n) : d.current.delete(e.id);
                    },
                    style: { scrollMarginTop: a },
                    className: "zen-border-b zen-border-zen-border zen-px-zen-section-x zen-py-zen-section-y",
                    children: [
                      /* @__PURE__ */ l(
                        X,
                        {
                          id: `${e.id}-title`,
                          className: "zen-m-0 zen-mb-3 zen-[font-size:var(--zen-object-page-section-title-size)] zen-[line-height:var(--zen-line-height-sm)] zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg",
                          children: e.title
                        }
                      ),
                      e.content,
                      e.subSections?.map((n) => /* @__PURE__ */ z(
                        "section",
                        {
                          id: n.id,
                          "aria-labelledby": `${n.id}-title`,
                          className: "zen-mt-4 zen-border-t zen-border-zen-border zen-pt-4 first:zen-mt-0 first:zen-border-t-0 first:zen-pt-0",
                          children: [
                            /* @__PURE__ */ l(Y, { id: `${n.id}-title`, className: "zen-m-0 zen-mb-2 zen-text-sm zen-font-semibold", children: n.title }),
                            n.content
                          ]
                        },
                        n.id
                      ))
                    ]
                  },
                  e.id
                )),
                /* @__PURE__ */ l("div", { "aria-hidden": "true", style: { height: _ } })
              ]
            }
          )
        ]
      }
    );
  }
);
le.displayName = "ObjectPageLayout";
export {
  le as ObjectPageLayout
};
//# sourceMappingURL=index60.js.map

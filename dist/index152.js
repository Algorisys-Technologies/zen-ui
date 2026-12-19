import { jsxs as o, jsx as n } from "react/jsx-runtime";
import * as p from "react";
import { columnKeys as G, autoMap as H, validateMapping as k, newFieldTarget as J, isNewFieldTarget as C } from "./index153.js";
import { useLocale as P } from "./index90.js";
import { NativeSelect as Q } from "./index7.js";
import { Icon as U } from "./index63.js";
import { cn as N } from "./index204.js";
const F = {
  required: "columnMapper.cell.required",
  number: "columnMapper.cell.number",
  date: "columnMapper.cell.date"
}, V = p.forwardRef(
  ({ rows: m, fields: z, mapping: I, defaultMapping: R, onChange: j, previewRows: q, allowNewFields: E, className: L, ...O }, T) => {
    const t = P(), S = p.useId(), h = p.useMemo(() => m[0] ?? [], [m]), d = p.useMemo(() => G(h), [h]), [g] = p.useState(() => H(m[0] ?? [], z)), [K, A] = p.useState(() => R ?? g), i = I ?? K, s = p.useMemo(
      () => k(i, z, m, { locale: t.locale }),
      [i, z, m, t.locale]
    ), b = (e) => z.find((l) => l.id === e), B = (e) => s.cellErrors.filter((l) => l.column === e).length, M = (e) => h[e]?.trim() || t.t("columnMapper.unnamed", { n: e + 1 }), Y = (e, l) => C(e) ? M(l) : b(e)?.label ?? e, _ = (e, l) => {
      const a = { ...i };
      l ? a[e] = l : delete a[e], A(a), j?.(a, k(a, z, m, { locale: t.locale }));
    }, w = m.slice(1, 1 + (q ?? 5)), f = d.flatMap((e, l) => i[e] ? [l] : []), D = (e, l) => s.cellErrors.find((a) => a.row === e && a.column === l), u = (e) => new Intl.NumberFormat(t.locale).format(e);
    return /* @__PURE__ */ o("div", { ref: T, className: N("zen-flex zen-w-full zen-flex-col zen-gap-4", L), ...O, children: [
      /* @__PURE__ */ o("div", { className: "zen-flex zen-flex-col zen-gap-1", role: "status", children: [
        /* @__PURE__ */ o("p", { className: "zen-m-0 zen-flex zen-items-center zen-gap-2 zen-text-sm zen-font-medium zen-tabular-nums zen-text-zen-foreground", children: [
          s.ok && /* @__PURE__ */ n(U, { name: "check-circle", size: 16, className: "zen-text-zen-success-soft-fg" }),
          t.t("columnMapper.summary", {
            mapped: u(f.length),
            columns: u(h.length),
            valid: u(s.validRows),
            rows: u(s.totalRows)
          }),
          s.ok && /* @__PURE__ */ o("span", { className: "zen-text-zen-success-soft-fg", children: [
            "·",
            " ",
            t.t("columnMapper.ready")
          ] })
        ] }),
        s.missing.map((e) => /* @__PURE__ */ n("p", { className: "zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error", children: t.t("columnMapper.missing", { label: b(e)?.label ?? e }) }, e)),
        s.duplicates.map((e) => /* @__PURE__ */ n("p", { className: "zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error", children: t.t("columnMapper.duplicate", { label: b(e)?.label ?? e }) }, e))
      ] }),
      /* @__PURE__ */ n("div", { className: "zen-w-full zen-overflow-x-auto", children: /* @__PURE__ */ o("table", { className: "zen-w-full zen-border-collapse zen-text-sm", children: [
        /* @__PURE__ */ n("caption", { className: "zen-sr-only", children: t.t("columnMapper.label") }),
        /* @__PURE__ */ n("thead", { children: /* @__PURE__ */ o("tr", { className: "zen-text-start zen-text-zen-muted-fg", children: [
          /* @__PURE__ */ n("th", { scope: "col", className: "zen-px-2 zen-py-1.5 zen-text-start zen-font-medium", children: t.t("columnMapper.column") }),
          /* @__PURE__ */ n("th", { scope: "col", className: "zen-px-2 zen-py-1.5 zen-text-start zen-font-medium", children: t.t("columnMapper.sample") }),
          /* @__PURE__ */ n("th", { scope: "col", className: "zen-px-2 zen-py-1.5 zen-text-start zen-font-medium", children: t.t("columnMapper.mapsTo") }),
          /* @__PURE__ */ n("th", { scope: "col", className: "zen-px-2 zen-py-1.5 zen-text-start zen-font-medium", children: t.t("columnMapper.status") })
        ] }) }),
        /* @__PURE__ */ n("tbody", { children: h.map((e, l) => {
          const a = d[l], r = i[a] ?? "", x = [S, l].join("-"), v = !!r && s.duplicates.includes(r), y = B(a);
          return /* @__PURE__ */ o(
            "tr",
            {
              className: "zen-border-0 zen-border-t zen-border-solid zen-border-zen-border",
              "data-mapped": r ? "" : void 0,
              children: [
                /* @__PURE__ */ n("th", { scope: "row", className: "zen-px-2 zen-py-2 zen-text-start zen-font-medium zen-text-zen-foreground", children: /* @__PURE__ */ n("label", { htmlFor: x, children: e }) }),
                /* @__PURE__ */ n("td", { className: "zen-max-w-xs zen-truncate zen-px-2 zen-py-2 zen-font-mono zen-text-xs zen-text-zen-foreground", children: m.slice(1, 3).map((c) => c[l] ?? "").filter(Boolean).join(" · ") }),
                /* @__PURE__ */ n("td", { className: "zen-px-2 zen-py-2", children: /* @__PURE__ */ o(
                  Q,
                  {
                    id: x,
                    value: r,
                    "aria-invalid": v ? !0 : void 0,
                    className: N("zen-w-full zen-min-w-40", v && "zen-border-zen-error"),
                    onChange: (c) => _(a, c.currentTarget.value),
                    children: [
                      /* @__PURE__ */ n("option", { value: "", children: t.t("columnMapper.ignore") }),
                      E && /* @__PURE__ */ n("option", { value: J(a), children: t.t("columnMapper.newField", { label: M(l) }) }),
                      z.map((c) => /* @__PURE__ */ n("option", { value: c.id, children: c.required ? t.t("columnMapper.required", { label: c.label }) : c.label }, c.id))
                    ]
                  }
                ) }),
                /* @__PURE__ */ n("td", { className: "zen-whitespace-nowrap zen-px-2 zen-py-2", children: r ? y !== 0 ? /* @__PURE__ */ n("span", { className: "zen-font-medium zen-text-zen-error", children: t.t("columnMapper.problems", { count: y }) }) : /* @__PURE__ */ n("span", { className: "zen-text-zen-success-soft-fg", children: C(r) ? t.t("columnMapper.new") : g[a] === r ? t.t("columnMapper.auto") : t.t("columnMapper.manual") }) : /* @__PURE__ */ n("span", { className: "zen-text-zen-muted-fg", children: t.t("columnMapper.ignored") }) })
              ]
            },
            x
          );
        }) })
      ] }) }),
      f.length > 0 && /* @__PURE__ */ o("div", { className: "zen-flex zen-flex-col zen-gap-1.5", children: [
        /* @__PURE__ */ o("p", { className: "zen-m-0 zen-text-sm zen-font-medium zen-text-zen-foreground", children: [
          t.t("columnMapper.preview"),
          " ",
          /* @__PURE__ */ n("span", { className: "zen-font-normal zen-text-zen-muted-fg", children: t.t("columnMapper.previewOf", { shown: u(w.length), rows: u(s.totalRows) }) })
        ] }),
        /* @__PURE__ */ n("div", { className: "zen-w-full zen-overflow-x-auto", children: /* @__PURE__ */ o("table", { className: "zen-w-full zen-border-collapse zen-text-sm", children: [
          /* @__PURE__ */ n("thead", { children: /* @__PURE__ */ n("tr", { children: f.map((e) => /* @__PURE__ */ n("th", { scope: "col", className: "zen-px-2 zen-py-1.5 zen-text-start zen-font-medium zen-text-zen-muted-fg", children: Y(i[d[e]], e) }, d[e])) }) }),
          /* @__PURE__ */ n("tbody", { children: w.map((e, l) => /* @__PURE__ */ n("tr", { className: "zen-border-0 zen-border-t zen-border-solid zen-border-zen-border", children: f.map((a) => {
            const r = D(l + 1, d[a]), x = e[a] ?? "";
            return /* @__PURE__ */ o(
              "td",
              {
                "data-error": r?.kind,
                title: r ? t.t(F[r.kind]) : void 0,
                className: N(
                  "zen-px-2 zen-py-1.5 zen-tabular-nums",
                  r ? "zen-bg-zen-error-soft zen-text-zen-error-soft-fg" : "zen-text-zen-foreground"
                ),
                children: [
                  x || "—",
                  r && /* @__PURE__ */ o("span", { className: "zen-sr-only", children: [
                    ", ",
                    t.t(F[r.kind])
                  ] })
                ]
              },
              d[a]
            );
          }) }, l)) })
        ] }) })
      ] })
    ] });
  }
);
V.displayName = "ColumnMapper";
export {
  V as ColumnMapper
};
//# sourceMappingURL=index152.js.map

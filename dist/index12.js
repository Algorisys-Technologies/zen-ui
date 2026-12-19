import { jsx as z, jsxs as ee } from "react/jsx-runtime";
import * as l from "react";
import { currencyPrecision as ne, formatAmount as te, formatNumber as D, parseNumber as re, roundTo as C, editText as oe } from "./index206.js";
import { useLocale as P } from "./index90.js";
import { useIsomorphicLayoutEffect as le } from "./index207.js";
import { cn as se } from "./index204.js";
const N = l.forwardRef(
  ({
    value: e,
    defaultValue: s,
    onValueChange: a,
    onInvalidInput: r,
    locale: n,
    min: o,
    max: u,
    shorthand: j,
    placeholder: q,
    invalid: F,
    disabled: R,
    readOnly: B,
    id: L,
    name: Q,
    "aria-label": K,
    "aria-labelledby": M,
    width: U,
    className: V,
    precision: p,
    allowNegative: G,
    display: H,
    adornment: i,
    hint: J,
    currency: O
  }, y) => {
    const I = l.useId(), [W, X] = l.useState(s ?? null), c = e !== void 0 ? e : W, [b, T] = l.useState(!1), [x, h] = l.useState(""), [d, f] = l.useState(null), $ = l.useRef(null), Y = (t) => {
      $.current = t, typeof y == "function" ? y(t) : y && (y.current = t);
    }, k = l.useRef(b);
    k.current = b;
    const E = l.useRef(!0);
    l.useEffect(() => {
      if (E.current) {
        E.current = !1;
        return;
      }
      k.current || f(null);
    }, [c]);
    const g = l.useRef(!1);
    le(() => {
      g.current && (g.current = !1, $.current?.select());
    });
    const Z = b || d !== null ? x : c == null ? "" : H(c), v = () => oe(c, { locale: n, precision: p }), _ = (t) => (G || t >= 0) && (o === void 0 || t >= o) && (u === void 0 || t <= u), S = () => {
      const t = x, m = re(t, { locale: n, shorthand: j ?? !0, currency: O });
      if (m === "invalid" || m !== null && !_(C(m, p))) {
        f(t), r?.(t);
        return;
      }
      f(null);
      const w = m === null ? null : C(m, p);
      w !== c && (e === void 0 && X(w), a?.(w));
    }, A = i ? /* @__PURE__ */ z("span", { className: "zen-shrink-0 zen-text-sm zen-text-zen-muted-fg", "aria-hidden": "true", children: i.text }) : null;
    return /* @__PURE__ */ ee(
      "div",
      {
        className: se(
          "zen-flex zen-h-zen-control zen-items-center zen-gap-1.5 zen-rounded-zen-md zen-border zen-border-solid zen-bg-zen-background zen-px-zen-control-x",
          "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
          d !== null || F ? "zen-border-zen-error" : "zen-border-zen-border",
          R && "zen-cursor-not-allowed zen-opacity-50",
          V
        ),
        style: { width: U ?? "100%" },
        children: [
          i?.before ? A : null,
          /* @__PURE__ */ z(
            "input",
            {
              ref: Y,
              id: L,
              name: Q,
              type: "text",
              inputMode: "decimal",
              autoComplete: "off",
              spellCheck: !1,
              value: Z,
              placeholder: q,
              disabled: R,
              readOnly: B,
              "aria-label": K,
              "aria-labelledby": M,
              "aria-describedby": I,
              "aria-invalid": d !== null || F ? "true" : void 0,
              onFocus: () => {
                d === null && h(v()), T(!0), g.current = !0;
              },
              onChange: (t) => {
                h(t.currentTarget.value), f(null);
              },
              onBlur: () => {
                T(!1), S();
              },
              onKeyDown: (t) => {
                t.key === "Enter" ? S() : t.key === "Escape" && (x !== v() || d !== null) && (t.preventDefault(), f(null), h(v()));
              },
              className: "zen-min-w-0 zen-flex-1 zen-border-0 zen-bg-transparent zen-text-end zen-text-sm zen-tabular-nums zen-text-zen-foreground zen-outline-none placeholder:zen-text-zen-muted-fg"
            }
          ),
          i && !i.before ? A : null,
          /* @__PURE__ */ z("span", { id: I, className: "zen-sr-only", children: J })
        ]
      }
    );
  }
);
N.displayName = "NumberText";
function ae(e, s) {
  try {
    const a = new Intl.NumberFormat(s, { style: "currency", currency: e }).formatToParts(1), r = a.findIndex((o) => o.type === "currency"), n = a.findIndex((o) => o.type === "integer");
    return { text: a[r].value, before: r < n };
  } catch {
    return { text: e, before: !1 };
  }
}
function ue(e, s) {
  try {
    return new Intl.DisplayNames(s ? [s] : void 0, { type: "currency" }).of(e) ?? e;
  } catch {
    return e;
  }
}
const ce = l.forwardRef((e, s) => {
  const a = P(), r = e.locale ?? a.locale, n = e.currency ?? a.currency, o = e.precision ?? (n ? ne(n) : 2);
  return /* @__PURE__ */ z(
    N,
    {
      ...e,
      ref: s,
      locale: r,
      precision: o,
      currency: n,
      display: (u) => n ? te(u, n, { locale: r, display: "none", precision: o }) : D(u, { locale: r, precision: o }),
      adornment: n ? ae(n, r) : null,
      hint: `${n ? `${a.t("amountField.inCurrency", { currency: ue(n, r) })} ` : ""}${a.t("amountField.shorthand")}`
    }
  );
});
ce.displayName = "AmountField";
const ie = l.forwardRef(({ unit: e, ...s }, a) => {
  const r = P(), n = s.locale ?? r.locale, o = s.precision ?? 0;
  return /* @__PURE__ */ z(
    N,
    {
      ...s,
      ref: a,
      locale: n,
      precision: o,
      display: (u) => D(u, { locale: n, precision: o }),
      adornment: e ? { text: e, before: !1 } : null,
      hint: `${e ? `${r.t("quantityField.inUnit", { unit: e })} ` : ""}${r.t("quantityField.shorthand")}`
    }
  );
});
ie.displayName = "QuantityField";
export {
  ce as AmountField,
  ie as QuantityField
};
//# sourceMappingURL=index12.js.map

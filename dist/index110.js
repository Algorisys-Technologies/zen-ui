import { jsxs as s, jsx as r, Fragment as j } from "react/jsx-runtime";
import * as d from "react";
import { recurrenceFormFromRule as q, ruleFromRecurrenceForm as x, describeRecurrence as G, MAX_INTERVAL as K, monthlyChoices as X, MAX_COUNT as B } from "./index112.js";
import { DatePicker as Q } from "./index13.js";
import { NumberField as N } from "./index11.js";
import { RadioGroup as P, RadioGroupItem as f } from "./index37.js";
import { Select as J } from "./index39.js";
import { useLocale as Z } from "./index90.js";
import { registerMessages as ee } from "./index246.js";
import { CALENDAR_MESSAGES as ne } from "./index270.js";
import { cn as w } from "./index204.js";
ee(ne);
const D = {
  DAILY: "recurrencePicker.daily",
  WEEKLY: "recurrencePicker.weekly",
  MONTHLY: "recurrencePicker.monthly",
  YEARLY: "recurrencePicker.yearly"
}, re = {
  DAILY: "recurrencePicker.unit.days",
  WEEKLY: "recurrencePicker.unit.weeks",
  MONTHLY: "recurrencePicker.unit.months",
  YEARLY: "recurrencePicker.unit.years"
}, ce = {
  1: "recurrence.nth1",
  2: "recurrence.nth2",
  3: "recurrence.nth3",
  4: "recurrence.nth4",
  [-1]: "recurrence.nthLast"
}, g = "custom", k = new Date(2026, 0, 4);
function he({
  start: a,
  value: y,
  defaultValue: L,
  onChange: Y,
  label: E,
  disabled: l,
  weekStartsOn: A,
  className: C
}) {
  const n = Z(), u = d.useId(), [F, R] = d.useState(L ?? null), o = y !== void 0 ? y : F, z = d.useMemo(() => q(o, a), [o, a]), [c, v] = d.useState(z.form), [b, M] = d.useState({ value: o, start: a });
  (b.value !== o || b.start !== a) && (M({ value: o, start: a }), (x(c, a) !== (o || null) || z.custom) && v(z.form));
  const h = z.custom, S = (e) => {
    v(e);
    const t = x(e, a);
    y === void 0 && R(t), Y?.(t);
  }, i = (e) => S({ ...c, ...e }), p = (e, t) => new Intl.DateTimeFormat(n.locale, { weekday: t }).format(
    new Date(k.getFullYear(), k.getMonth(), k.getDate() + e)
  ), T = A ?? 1, I = Array.from({ length: 7 }, (e, t) => (T + t) % 7), O = (e) => e.mode === "day" ? n.t("recurrencePicker.monthlyDay", { day: e.day }) : e.mode === "lastDay" ? n.t("recurrencePicker.monthlyLastDay") : n.t("recurrencePicker.monthlyNth", {
    nth: n.t(ce[e.mode === "lastWeekday" ? -1 : e.nth]),
    weekday: p(e.weekday, "long")
  }), V = [
    ...h ? [{ value: g, label: n.t("recurrence.custom") }] : [],
    { value: "none", label: n.t("recurrence.none") },
    ...Object.keys(D).map((e) => ({ value: e, label: n.t(D[e]) }))
  ], m = c.freq, $ = !h && m !== "none", _ = G(o, a, { locale: n.locale, t: n.t }), H = (e) => {
    const t = c.weekdays;
    t.includes(e) && t.length === 1 || i({ weekdays: t.includes(e) ? t.filter((W) => W !== e) : [...t, e] });
  }, U = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  return /* @__PURE__ */ s(
    "fieldset",
    {
      className: w("zen-m-0 zen-flex zen-min-w-0 zen-flex-col zen-gap-3 zen-border-0 zen-p-0", C),
      disabled: l,
      "aria-describedby": `${u}-summary`,
      children: [
        /* @__PURE__ */ r(
          J,
          {
            label: E ?? n.t("recurrencePicker.repeat"),
            options: V,
            value: h ? g : m,
            disabled: l,
            onChange: (e) => {
              !e || e === g || i({ freq: e });
            }
          }
        ),
        h && /* @__PURE__ */ r("p", { className: "zen-m-0 zen-text-xs zen-text-zen-muted-fg", children: n.t("recurrencePicker.replaceCustom") }),
        $ && /* @__PURE__ */ s(j, { children: [
          /* @__PURE__ */ s("div", { className: "zen-flex zen-items-center zen-gap-2", children: [
            /* @__PURE__ */ r("label", { htmlFor: `${u}-interval`, className: "zen-text-sm zen-text-zen-foreground", children: n.t("recurrencePicker.every") }),
            /* @__PURE__ */ r(
              N,
              {
                id: `${u}-interval`,
                className: "zen-w-24",
                min: 1,
                max: K,
                value: c.interval,
                disabled: l,
                onValueChange: (e) => e !== null && i({ interval: e })
              }
            ),
            /* @__PURE__ */ r("span", { className: "zen-text-sm zen-text-zen-muted-fg", children: n.t(re[m], { n: c.interval }) })
          ] }),
          m === "WEEKLY" && /* @__PURE__ */ s("div", { className: "zen-flex zen-flex-col zen-gap-1", children: [
            /* @__PURE__ */ r("span", { id: `${u}-days`, className: "zen-text-sm zen-font-medium zen-text-zen-foreground", children: n.t("recurrencePicker.onDays") }),
            /* @__PURE__ */ r("div", { role: "group", "aria-labelledby": `${u}-days`, className: "zen-flex zen-flex-wrap zen-gap-1", children: I.map((e) => {
              const t = c.weekdays.includes(e);
              return /* @__PURE__ */ r(
                "button",
                {
                  type: "button",
                  "aria-pressed": t,
                  "aria-label": p(e, "long"),
                  disabled: l,
                  onClick: () => H(e),
                  className: w(
                    "zen-h-8 zen-min-w-10 zen-rounded-zen-md zen-border zen-px-2 zen-text-xs zen-font-medium",
                    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50",
                    t ? "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted"
                  ),
                  children: p(e, "short")
                },
                e
              );
            }) })
          ] }),
          m === "MONTHLY" && /* @__PURE__ */ r(
            P,
            {
              label: n.t("recurrencePicker.monthlyOn"),
              value: c.monthly,
              disabled: l,
              onValueChange: (e) => i({ monthly: e }),
              children: X(a).map((e) => /* @__PURE__ */ r(f, { value: e.mode, label: O(e) }, e.mode))
            }
          ),
          /* @__PURE__ */ s(
            P,
            {
              label: n.t("recurrencePicker.ends"),
              value: c.end,
              disabled: l,
              onValueChange: (e) => i({ end: e }),
              children: [
                /* @__PURE__ */ r(f, { value: "never", label: n.t("recurrencePicker.never") }),
                /* @__PURE__ */ r(f, { value: "count", label: n.t("recurrencePicker.after") }),
                /* @__PURE__ */ r(f, { value: "until", label: n.t("recurrencePicker.onDate") })
              ]
            }
          ),
          c.end === "count" && /* @__PURE__ */ s("div", { className: "zen-flex zen-items-center zen-gap-2 zen-ps-6", children: [
            /* @__PURE__ */ r(
              N,
              {
                "aria-label": n.t("recurrencePicker.occurrences", { n: c.count }),
                className: "zen-w-24",
                min: 1,
                max: B,
                value: c.count,
                disabled: l,
                onValueChange: (e) => e !== null && i({ count: e })
              }
            ),
            /* @__PURE__ */ r("span", { className: "zen-text-sm zen-text-zen-muted-fg", children: n.t("recurrencePicker.occurrences", { n: c.count }) })
          ] }),
          c.end === "until" && /* @__PURE__ */ r("div", { className: "zen-ps-6", children: /* @__PURE__ */ r(
            Q,
            {
              value: c.until ?? void 0,
              placeholder: n.t("recurrencePicker.endDate"),
              disabled: l ? !0 : { before: U },
              onValueChange: (e) => i({ until: e ?? null })
            }
          ) })
        ] }),
        /* @__PURE__ */ r("p", { id: `${u}-summary`, className: "zen-m-0 zen-text-sm zen-text-zen-muted-fg", "aria-live": "polite", "data-recurrence-summary": "", children: _ })
      ]
    }
  );
}
export {
  he as RecurrencePicker
};
//# sourceMappingURL=index110.js.map

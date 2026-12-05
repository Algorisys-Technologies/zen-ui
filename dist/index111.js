import { jsxs as m, jsx as r, Fragment as j } from "react/jsx-runtime";
import * as i from "react";
import { normalizeReminders as d, REMINDER_PRESETS as q, describeReminder as F, reminderToMinutes as _ } from "./index112.js";
import { Button as B } from "./index71.js";
import { NumberField as D } from "./index11.js";
import { Select as x } from "./index39.js";
import { Icon as k } from "./index63.js";
import { useLocale as $ } from "./index90.js";
import { registerMessages as G } from "./index245.js";
import { CALENDAR_MESSAGES as V } from "./index269.js";
import { cn as H } from "./index204.js";
G(V);
const J = ["minutes", "hours", "days", "weeks"], K = {
  minutes: "reminderPicker.unit.minutes",
  hours: "reminderPicker.unit.hours",
  days: "reminderPicker.unit.days",
  weeks: "reminderPicker.unit.weeks"
}, v = "custom";
function oe({
  value: z,
  defaultValue: N,
  onChange: S,
  presets: P,
  max: R,
  label: w,
  disabled: o,
  className: C
}) {
  const n = $(), f = i.useId(), [y, E] = i.useState(() => d(N ?? [])), t = d(z ?? y), [A, p] = i.useState(!1), [l, M] = i.useState(1), [b, I] = i.useState("hours"), h = i.useRef(null), g = i.useRef(null), T = Math.max(1, R ?? 5), c = (e) => {
    const s = d(e);
    z === void 0 && E(s), S?.(s);
  }, u = (e) => F(e, n.t), L = [
    ...(P ?? q).filter((e) => !t.includes(e)).map((e) => ({ value: String(e), label: u(e) })),
    { value: v, label: n.t("reminderPicker.custom") }
  ], O = (e, s) => {
    c(t.filter((a) => a !== e)), requestAnimationFrame(() => {
      const a = h.current?.querySelectorAll("button") ?? [];
      (a[Math.min(s, a.length - 1)] ?? g.current?.querySelector("button"))?.focus();
    });
  }, U = () => {
    l === null || l < 0 || (c([...t, _(l, b)]), p(!1));
  };
  return /* @__PURE__ */ m("div", { role: "group", "aria-labelledby": `${f}-label`, className: H("zen-flex zen-min-w-0 zen-flex-col zen-gap-2", C), children: [
    /* @__PURE__ */ r("span", { id: `${f}-label`, className: "zen-text-sm zen-font-medium zen-text-zen-foreground", children: w ?? n.t("reminderPicker.reminders") }),
    t.length > 0 ? /* @__PURE__ */ r("ul", { ref: h, className: "zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-gap-1.5 zen-p-0", children: t.map((e, s) => /* @__PURE__ */ m(
      "li",
      {
        "data-reminder": e,
        className: "zen-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-muted zen-ps-2.5 zen-pe-1 zen-text-xs zen-text-zen-foreground",
        children: [
          /* @__PURE__ */ r(k, { name: "bell", size: 12, className: "zen-shrink-0 zen-text-zen-muted-fg" }),
          /* @__PURE__ */ r("span", { children: u(e) }),
          /* @__PURE__ */ r(
            "button",
            {
              type: "button",
              "aria-label": n.t("reminderPicker.remove", { label: u(e) }),
              disabled: o,
              onClick: () => O(e, s),
              className: "zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-full hover:zen-bg-zen-background focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50",
              children: /* @__PURE__ */ r(k, { name: "x", size: 12 })
            }
          )
        ]
      },
      e
    )) }) : /* @__PURE__ */ r("p", { className: "zen-m-0 zen-text-sm zen-text-zen-muted-fg", children: n.t("reminderPicker.none") }),
    t.length < T && /* @__PURE__ */ m("div", { ref: g, className: "zen-flex zen-flex-wrap zen-items-end zen-gap-2", children: [
      /* @__PURE__ */ r(
        x,
        {
          className: "zen-w-56",
          "aria-label": n.t("reminderPicker.add"),
          placeholder: n.t("reminderPicker.add"),
          options: L,
          value: void 0,
          disabled: o,
          onChange: (e) => {
            e && (e === v ? p(!0) : c([...t, Number(e)]));
          }
        }
      ),
      A && /* @__PURE__ */ m(j, { children: [
        /* @__PURE__ */ r(
          D,
          {
            "aria-label": n.t("reminderPicker.amount"),
            className: "zen-w-24",
            min: 0,
            max: 999,
            value: l,
            disabled: o,
            onValueChange: M
          }
        ),
        /* @__PURE__ */ r(
          x,
          {
            className: "zen-w-40",
            "aria-label": n.t("reminderPicker.unit"),
            options: J.map((e) => ({ value: e, label: n.t(K[e]) })),
            value: b,
            disabled: o,
            onChange: (e) => e && I(e)
          }
        ),
        /* @__PURE__ */ r(B, { variant: "outline", disabled: o || l === null, onClick: U, children: n.t("reminderPicker.addCustom") })
      ] })
    ] })
  ] });
}
export {
  oe as ReminderPicker
};
//# sourceMappingURL=index111.js.map

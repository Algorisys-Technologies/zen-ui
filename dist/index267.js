import { jsx as r, jsxs as z } from "react/jsx-runtime";
import * as d from "react";
import { agendaGroups as m, eventCalendarRange as i } from "./index113.js";
import { CalendarEventItem as l } from "./index315.js";
import { NO_EVENTS as c, sameDay as p } from "./index316.js";
import { cn as s } from "./index204.js";
function f({ cal: e, events: a, items: o }) {
  return /* @__PURE__ */ r("ul", { className: "zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-p-0", children: o.map((t) => {
    const n = a[t.index];
    return /* @__PURE__ */ z("li", { className: "zen-flex zen-min-w-0 zen-items-center zen-gap-3 zen-rounded-zen-sm hover:zen-bg-zen-muted", children: [
      /* @__PURE__ */ r("span", { className: "zen-w-32 zen-shrink-0 zen-ps-1.5 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg", "aria-hidden": "true", children: t.allDay ? e.loc.t("eventCalendar.allDay") : e.timeLabel(n) }),
      /* @__PURE__ */ r(
        l,
        {
          cal: e,
          event: n,
          variant: "row",
          continuesBefore: t.continuesBefore,
          continuesAfter: t.continuesAfter,
          className: "zen-min-h-8 zen-flex-1"
        }
      )
    ] }, n.id);
  }) });
}
function v({ cal: e }) {
  const a = e.props.events ?? c, o = d.useMemo(
    () => m(a, i("agenda", e.anchor, e.options)),
    [a, e.anchor, e.options]
  ), t = (n) => new Intl.DateTimeFormat(e.loc.locale, { weekday: "long", day: "numeric", month: "long" }).format(n);
  return /* @__PURE__ */ r("div", { className: "zen-rounded-zen-md zen-border zen-border-zen-border", children: o.length === 0 ? /* @__PURE__ */ r("p", { className: "zen-m-0 zen-py-10 zen-text-center zen-text-sm zen-text-zen-muted-fg", children: e.props.emptyMessage ?? e.loc.t("eventCalendar.noEvents") }) : o.map((n) => /* @__PURE__ */ z(
    "section",
    {
      "aria-label": t(n.date),
      className: s(
        "zen-flex zen-flex-col zen-gap-1 zen-border-b zen-border-zen-border zen-px-3 zen-py-2 last:zen-border-b-0",
        e.props.dayClassName?.(n.date)
      ),
      children: [
        /* @__PURE__ */ r(
          "p",
          {
            "aria-hidden": "true",
            className: s(
              "zen-m-0 zen-text-sm zen-font-semibold",
              p(n.date, e.now) ? "zen-text-zen-primary" : "zen-text-zen-foreground"
            ),
            children: t(n.date)
          }
        ),
        /* @__PURE__ */ r(f, { cal: e, events: a, items: n.items })
      ]
    },
    n.date.getTime()
  )) });
}
export {
  v as CalendarAgenda,
  f as CalendarDayList
};
//# sourceMappingURL=index267.js.map

import { eventCalendarRange, expandRecurrence, type CalendarEvent } from "@algorisys/zen-ui-vanilla";
import { DemoPage } from "./demo-helpers";

/* 2026-07-21 is a Tuesday, the third of its month. */
const START = new Date(2026, 6, 21, 9, 0);
const END = new Date(2026, 6, 21, 9, 30);

type PickerEl = HTMLElement & { start: Date; value: string | null };
type CalendarEl = HTMLElement & { events: CalendarEvent[]; now: Date; defaultDate: Date; views?: string[] };

const box = (className: string, ...children: Node[]) => {
  const div = document.createElement("div");
  div.className = className;
  div.append(...children);
  return div;
};

function picker(attrs: Record<string, string> = {}): PickerEl {
  const el = document.createElement("zen-recurrence-picker") as PickerEl;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.start = START;
  return el;
}

function basic(): HTMLElement {
  const out = document.createElement("code");
  out.className = "zen-text-xs";
  out.setAttribute("data-testid", "rec-value");
  const el = picker();
  el.value = "FREQ=WEEKLY;BYDAY=TU,TH";
  out.textContent = el.value;
  el.addEventListener("zen-change", (e) => {
    const rule = (e as CustomEvent<string | null>).detail;
    el.value = rule;
    out.textContent = rule ?? "null";
  });
  const wrap = box("zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-3", el, out);
  wrap.setAttribute("data-testid", "rec-basic");
  return wrap;
}

function withCalendar(): HTMLElement {
  let rule: string | null = "FREQ=MONTHLY;BYDAY=3TU";
  let range = eventCalendarRange("month", START);
  const events = (): CalendarEvent[] =>
    rule
      ? expandRecurrence({ start: START, end: END }, rule, range).map((o, i) => ({ id: `o${i}`, title: "Planning", start: o.start, end: o.end, recurring: true }))
      : [{ id: "one", title: "Planning", start: START, end: END }];
  const cal = document.createElement("zen-event-calendar") as CalendarEl;
  cal.setAttribute("default-view", "month");
  cal.views = ["month"];
  cal.now = START;
  cal.defaultDate = START;
  cal.events = events();
  cal.addEventListener("zen-date-change", (e) => {
    range = eventCalendarRange("month", (e as CustomEvent<Date>).detail);
    cal.events = events();
  });
  const el = picker();
  el.value = rule;
  el.addEventListener("zen-change", (e) => {
    rule = (e as CustomEvent<string | null>).detail;
    el.value = rule;
    cal.events = events();
  });
  return box("zen-grid zen-w-full zen-gap-4 md:zen-grid-cols-[18rem_1fr]", el, cal);
}

export default function RecurrencePickerDemo(): HTMLElement {
  return DemoPage({
    title: "RecurrencePicker",
    description:
      "Edit how an event repeats. The value is an iCalendar RRULE, the same string expandRecurrence reads, and the form under it never rewrites a rule it cannot show.",
    sections: [
      {
        title: "1. A rule, and its summary",
        codeTitle: "value is an RRULE; null is 'does not repeat'",
        codeDescription:
          "Weekly, monthly and yearly are measured from start: the weekday buttons begin with its weekday, monthly offers 'day 21' or 'the third Tuesday' because the 21st is one, and yearly falls on 21 July. A weekly rule keeps at least one day. The summary under the form is announced as it changes.",
        code: `<zen-recurrence-picker start="2026-07-21T09:00" value="FREQ=WEEKLY;BYDAY=TU,TH"></zen-recurrence-picker>
<script>
  picker.addEventListener("zen-change", (e) => { picker.value = e.detail; save(e.detail); });
</script>`,
        render: () => basic(),
      },
      {
        title: "2. A rule it cannot show",
        codeTitle: "Kept, not rewritten",
        codeDescription:
          "This rule (the last weekday of every month) was set somewhere else. The form cannot represent it, so the picker says 'Custom rule' and leaves it exactly as it was. Choosing a repeat replaces it; nothing else does.",
        code: `<zen-recurrence-picker start="2026-07-21T09:00"
  default-value="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR"></zen-recurrence-picker>`,
        render: () => {
          const wrap = box("zen-w-full zen-max-w-md", picker({ "default-value": "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" }));
          wrap.setAttribute("data-testid", "rec-custom");
          return wrap;
        },
      },
      {
        title: "3. With the calendar",
        codeTitle: "expandRecurrence draws it",
        codeDescription: "The picker writes the rule; expandRecurrence turns it into the occurrences on screen. Change the rule and the month follows.",
        code: `picker.addEventListener("zen-change", (e) => {
  calendar.events = expandRecurrence({ start, end }, e.detail, range)…;
});`,
        render: () => withCalendar(),
      },
      {
        title: "4. Disabled",
        codeTitle: "disabled",
        codeDescription: "Every control in the form is disabled; the summary still says what the rule is.",
        code: `<zen-recurrence-picker start="2026-07-21T09:00" default-value="FREQ=DAILY;COUNT=5" disabled></zen-recurrence-picker>`,
        render: () => box("zen-w-full zen-max-w-md", picker({ "default-value": "FREQ=DAILY;COUNT=5", disabled: "" })),
      },
    ],
  });
}

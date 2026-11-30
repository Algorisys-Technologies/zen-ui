import { RecurrencePicker } from "../components/recurrence-picker/recurrence-picker";
import { EventCalendar, type CalendarEvent } from "../components/event-calendar/event-calendar";
import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-core/event-calendar";
import { DemoPage } from "./demo-helpers";

/* 2026-07-21 is a Tuesday, the third of its month. */
const START = new Date(2026, 6, 21, 9, 0);
const END = new Date(2026, 6, 21, 9, 30);

const box = (className: string, ...children: Node[]) => {
  const div = document.createElement("div");
  div.className = className;
  div.append(...children);
  return div;
};

function basic(): HTMLElement {
  const out = document.createElement("code");
  out.className = "zen-text-xs";
  out.setAttribute("data-testid", "rec-value");
  let rule: string | null = "FREQ=WEEKLY;BYDAY=TU,TH";
  out.textContent = rule;
  const picker = RecurrencePicker({
    start: START,
    value: rule,
    onChange: (next) => {
      rule = next;
      out.textContent = next ?? "null";
      picker.update({ value: next });
    },
  });
  const wrap = box("zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-3", picker.el, out);
  wrap.setAttribute("data-testid", "rec-basic");
  return wrap;
}

function withCalendar(): HTMLElement {
  let rule: string | null = "FREQ=MONTHLY;BYDAY=3TU";
  let range = eventCalendarRange("month", START);
  const events = (): CalendarEvent[] =>
    rule
      ? expandRecurrence({ start: START, end: END }, rule, range).map((o, i) => ({
          id: `o${i}`,
          title: "Planning",
          start: o.start,
          end: o.end,
          recurring: true,
        }))
      : [{ id: "one", title: "Planning", start: START, end: END }];
  const calendar = EventCalendar({
    events: events(),
    now: START,
    defaultDate: START,
    defaultView: "month",
    views: ["month"],
    onDateChange: (d) => {
      range = eventCalendarRange("month", d);
      calendar.update({ events: events() });
    },
  });
  const picker = RecurrencePicker({
    start: START,
    value: rule,
    onChange: (next) => {
      rule = next;
      picker.update({ value: next });
      calendar.update({ events: events() });
    },
  });
  return box("zen-grid zen-w-full zen-gap-4 md:zen-grid-cols-[18rem_1fr]", picker.el, calendar.el);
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
        code: `const picker = RecurrencePicker({
  start: event.start,
  value: rule,
  onChange: (next) => { rule = next; picker.update({ value: next }); },
});`,
        render: () => basic(),
      },
      {
        title: "2. A rule it cannot show",
        codeTitle: "Kept, not rewritten",
        codeDescription:
          "This rule (the last weekday of every month) was set somewhere else. The form cannot represent it, so the picker says 'Custom rule' and leaves it exactly as it was. Choosing a repeat replaces it; nothing else does.",
        code: `RecurrencePicker({ start, defaultValue: "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" }).el`,
        render: () => {
          const wrap = box("zen-w-full zen-max-w-md", RecurrencePicker({ start: START, defaultValue: "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" }).el);
          wrap.setAttribute("data-testid", "rec-custom");
          return wrap;
        },
      },
      {
        title: "3. With the calendar",
        codeTitle: "expandRecurrence draws it",
        codeDescription: "The picker writes the rule; expandRecurrence turns it into the occurrences on screen. Change the rule and the month follows.",
        code: `const picker = RecurrencePicker({ start, value: rule, onChange: (r) => {
  calendar.update({ events: expandRecurrence({ start, end }, r, range)… });
} });`,
        render: () => withCalendar(),
      },
      {
        title: "4. Disabled",
        codeTitle: "disabled",
        codeDescription: "Every control in the form is disabled; the summary still says what the rule is.",
        code: `RecurrencePicker({ start, defaultValue: "FREQ=DAILY;COUNT=5", disabled: true }).el`,
        render: () => box("zen-w-full zen-max-w-md", RecurrencePicker({ start: START, defaultValue: "FREQ=DAILY;COUNT=5", disabled: true }).el),
      },
    ],
  });
}

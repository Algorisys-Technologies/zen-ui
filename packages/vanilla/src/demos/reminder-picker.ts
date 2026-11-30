import { ReminderPicker } from "../components/reminder-picker/reminder-picker";
import { DemoPage } from "./demo-helpers";

const box = (className: string, ...children: Node[]) => {
  const div = document.createElement("div");
  div.className = className;
  div.append(...children);
  return div;
};

function basic(): HTMLElement {
  const out = document.createElement("code");
  out.className = "zen-text-xs";
  out.setAttribute("data-testid", "rem-value");
  out.textContent = JSON.stringify([10, 1440]);
  const picker = ReminderPicker({
    value: [10, 1440],
    onChange: (next) => {
      out.textContent = JSON.stringify(next);
      picker.update({ value: next });
    },
  });
  const wrap = box("zen-flex zen-w-full zen-max-w-lg zen-flex-col zen-gap-3", picker.el, out);
  wrap.setAttribute("data-testid", "rem-basic");
  return wrap;
}

export default function ReminderPickerDemo(): HTMLElement {
  return DemoPage({
    title: "ReminderPicker",
    description:
      "Edit an event's reminders as minutes before the start, the list EventCalendar's reminders takes. It edits them; it does not send them.",
    sections: [
      {
        title: "1. Minutes before the start",
        codeTitle: "value is number[]",
        codeDescription:
          "Pick a preset or 'Custom…' for any amount of minutes, hours, days or weeks. The list comes back sorted and de-duplicated, and a preset already chosen is not offered again. Removing one moves focus to the next reminder.",
        code: `const picker = ReminderPicker({
  value: [10, 1440],
  onChange: (next) => { save(next); picker.update({ value: next }); },
});`,
        render: () => basic(),
      },
      {
        title: "2. A limit",
        codeTitle: "max",
        codeDescription: "At the limit the Add control goes away rather than refusing the next choice.",
        code: `ReminderPicker({ defaultValue: [0, 15], max: 2 }).el`,
        render: () => {
          const wrap = box("zen-w-full zen-max-w-lg", ReminderPicker({ defaultValue: [0, 15], max: 2 }).el);
          wrap.setAttribute("data-testid", "rem-max");
          return wrap;
        },
      },
      {
        title: "3. Disabled",
        codeTitle: "disabled",
        code: `ReminderPicker({ defaultValue: [30], disabled: true }).el`,
        render: () => box("zen-w-full zen-max-w-lg", ReminderPicker({ defaultValue: [30], disabled: true }).el),
      },
    ],
  });
}

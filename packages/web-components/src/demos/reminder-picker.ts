import { DemoPage } from "./demo-helpers";

type PickerEl = HTMLElement & { value: number[] };

const box = (className: string, ...children: Node[]) => {
  const div = document.createElement("div");
  div.className = className;
  div.append(...children);
  return div;
};

function picker(attrs: Record<string, string> = {}): PickerEl {
  const el = document.createElement("zen-reminder-picker") as PickerEl;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function basic(): HTMLElement {
  const out = document.createElement("code");
  out.className = "zen-text-xs";
  out.setAttribute("data-testid", "rem-value");
  const el = picker();
  el.value = [10, 1440];
  out.textContent = JSON.stringify(el.value);
  el.addEventListener("zen-change", (e) => {
    const next = (e as CustomEvent<number[]>).detail;
    el.value = next;
    out.textContent = JSON.stringify(next);
  });
  const wrap = box("zen-flex zen-w-full zen-max-w-lg zen-flex-col zen-gap-3", el, out);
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
        code: `<zen-reminder-picker value="[10, 1440]"></zen-reminder-picker>
<script>
  picker.addEventListener("zen-change", (e) => { picker.value = e.detail; save(e.detail); });
</script>`,
        render: () => basic(),
      },
      {
        title: "2. A limit",
        codeTitle: "max",
        codeDescription: "At the limit the Add control goes away rather than refusing the next choice.",
        code: `<zen-reminder-picker default-value="[0, 15]" max="2"></zen-reminder-picker>`,
        render: () => {
          const wrap = box("zen-w-full zen-max-w-lg", picker({ "default-value": "[0, 15]", max: "2" }));
          wrap.setAttribute("data-testid", "rem-max");
          return wrap;
        },
      },
      {
        title: "3. Disabled",
        codeTitle: "disabled",
        code: `<zen-reminder-picker default-value="[30]" disabled></zen-reminder-picker>`,
        render: () => box("zen-w-full zen-max-w-lg", picker({ "default-value": "[30]", disabled: "" })),
      },
    ],
  });
}

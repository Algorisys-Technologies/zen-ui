import {
  describeReminder,
  normalizeReminders,
  REMINDER_PRESETS,
  reminderToMinutes,
  type ReminderUnit,
} from "@algorisys/zen-ui-core/recurrence-form";
import { cn } from "../../lib/cn";
import { applyProps, Disposer, type AnyZenComponent, type BaseProps, type ZenComponent } from "../../lib/component";
import { Button } from "../button/button";
import { NumberField } from "../form/number-field/number-field";
import { Select } from "../form/select/select";
import { Icon } from "../icon/icon";
import { useLocale, type MessageKey } from "../locale/locale";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { CALENDAR_MESSAGES } from "@algorisys/zen-ui-core/messages-calendar";

// This component's words live outside the base catalogue (see message-registry).
registerMessages(CALENDAR_MESSAGES);

/**
 * ReminderPicker — "10 minutes before, 1 day before".
 *
 *   ReminderPicker({ value: [10, 1440], onChange: (m) => save(m) }).el
 *
 * Vanilla port of the React reference; same options, same output. Edits a list
 * of minutes before the start (EventCalendar's `reminders`), always handed back
 * sorted, de-duplicated and whole. It edits reminders; it does not send them.
 */

export interface ReminderPickerProps extends BaseProps {
  /** Controlled list, in minutes before the start. */
  value?: number[];
  defaultValue?: number[];
  onChange?: (minutes: number[]) => void;
  /** What the Add list offers, in minutes. Default 0, 5, 10, 15, 30 minutes, 1 and 2 hours, 1 and 2 days, 1 week. */
  presets?: number[];
  /** Most reminders allowed; Add disappears at the limit. Default 5. */
  max?: number;
  /** The field's name. Default "Reminders". */
  label?: string;
  disabled?: boolean;
}

const UNITS: ReminderUnit[] = ["minutes", "hours", "days", "weeks"];
const UNIT_LABEL: Record<ReminderUnit, MessageKey> = {
  minutes: "reminderPicker.unit.minutes",
  hours: "reminderPicker.unit.hours",
  days: "reminderPicker.unit.days",
  weeks: "reminderPicker.unit.weeks",
};
const CUSTOM = "custom";

let uid = 0;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function ReminderPicker(props: ReminderPickerProps): ZenComponent<ReminderPickerProps> {
  let current: ReminderPickerProps = { ...props };
  const loc = useLocale();
  const disposer = new Disposer();
  const id = `zen-reminders-${++uid}`;
  let inner = normalizeReminders(props.defaultValue ?? []);
  const valueOf = () => normalizeReminders(current.value ?? inner);
  let customOpen = false;
  let amount: number | null = 1;
  let unit: ReminderUnit = "hours";
  /** Where focus goes after the next rebuild, by `data-rm-focus` key. */
  let focusNext: string | null = null;

  const root = el("div");
  root.setAttribute("role", "group");
  root.setAttribute("aria-labelledby", `${id}-label`);

  let owned: AnyZenComponent[] = [];
  let cleanups: Array<() => void> = [];
  let removeProps: (() => void) | undefined;
  const keep = <T extends AnyZenComponent>(c: T): T => {
    owned.push(c);
    return c;
  };
  const release = () => {
    for (const c of owned) c.destroy();
    owned = [];
    for (const off of cleanups) off();
    cleanups = [];
  };

  const label = (m: number) => describeReminder(m, loc.t);
  const set = (next: number[]) => {
    const clean = normalizeReminders(next);
    if (current.value === undefined) inner = clean;
    current.onChange?.(clean);
    render();
  };

  function render(): void {
    const active = root.ownerDocument.activeElement as HTMLElement | null;
    const key = focusNext ?? (active && root.contains(active) ? active.closest<HTMLElement>("[data-rm-focus]")?.getAttribute("data-rm-focus") ?? null : null);
    focusNext = null;
    release();
    root.replaceChildren();

    const value = valueOf();
    const { disabled } = current;
    const max = Math.max(1, current.max ?? 5);
    const heading = el("span", "zen-text-sm zen-font-medium zen-text-zen-foreground", current.label ?? loc.t("reminderPicker.reminders"));
    heading.id = `${id}-label`;
    root.append(heading);

    if (value.length === 0) {
      root.append(el("p", "zen-m-0 zen-text-sm zen-text-zen-muted-fg", loc.t("reminderPicker.none")));
    } else {
      const list = el("ul", "zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-gap-1.5 zen-p-0");
      value.forEach((m, index) => {
        const li = el(
          "li",
          "zen-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-muted zen-ps-2.5 zen-pe-1 zen-text-xs zen-text-zen-foreground",
        );
        li.setAttribute("data-reminder", String(m));
        const remove = el(
          "button",
          "zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-full hover:zen-bg-zen-background focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50",
        );
        remove.type = "button";
        remove.disabled = Boolean(disabled);
        remove.setAttribute("aria-label", loc.t("reminderPicker.remove", { label: label(m) }));
        remove.setAttribute("data-rm-focus", `remove:${index}`);
        remove.append(keep(Icon({ name: "x", size: 12 })).el);
        const onRemove = () => {
          /* Focus goes to the next reminder's remove button, else the
             previous one, else the Add control. */
          const left = value.length - 1;
          focusNext = left === 0 ? "add" : `remove:${Math.min(index, left - 1)}`;
          set(value.filter((x) => x !== m));
        };
        remove.addEventListener("click", onRemove);
        cleanups.push(() => remove.removeEventListener("click", onRemove));
        li.append(keep(Icon({ name: "bell", size: 12, class: "zen-shrink-0 zen-text-zen-muted-fg" })).el, el("span", undefined, label(m)), remove);
        list.append(li);
      });
      root.append(list);
    }

    if (value.length < max) {
      const row = el("div", "zen-flex zen-flex-wrap zen-items-end zen-gap-2");
      const add = keep(
        Select({
          id: `${id}-add`,
          class: "zen-w-56",
          placeholder: loc.t("reminderPicker.add"),
          options: [
            ...(current.presets ?? REMINDER_PRESETS).filter((m) => !value.includes(m)).map((m) => ({ value: String(m), label: label(m) })),
            { value: CUSTOM, label: loc.t("reminderPicker.custom") },
          ],
          // Controlled at "", which no option has: it shows the placeholder
          // again after every pick.
          value: "",
          disabled,
          onChange: (next) => {
            if (!next) return;
            focusNext = "add";
            if (next === CUSTOM) {
              customOpen = true;
              render();
            } else set([...value, Number(next)]);
          },
        }),
      );
      add.el.setAttribute("data-rm-focus", "add");
      // Select puts the trigger at `${id}-trigger`; a hidden label names it.
      const addLabel = el("label", "zen-sr-only", loc.t("reminderPicker.add"));
      addLabel.htmlFor = `${id}-add-trigger`;
      row.append(addLabel, add.el);

      if (customOpen) {
        const amountField = keep(
          NumberField({
            id: `${id}-amount`,
            class: "zen-w-24",
            min: 0,
            max: 999,
            defaultValue: amount ?? undefined,
            disabled,
            onValueChange: (n) => {
              amount = n;
            },
          }),
        );
        const amountLabel = el("label", "zen-sr-only", loc.t("reminderPicker.amount"));
        amountLabel.htmlFor = `${id}-amount`;
        const unitSelect = keep(
          Select({
            id: `${id}-unit`,
            class: "zen-w-40",
            options: UNITS.map((u) => ({ value: u, label: loc.t(UNIT_LABEL[u]) })),
            defaultValue: unit,
            disabled,
            onChange: (u) => {
              if (u) unit = u as ReminderUnit;
            },
          }),
        );
        const unitLabel = el("label", "zen-sr-only", loc.t("reminderPicker.unit"));
        unitLabel.htmlFor = `${id}-unit-trigger`;
        const addButton = keep(
          Button({
            variant: "outline",
            disabled,
            children: loc.t("reminderPicker.addCustom"),
            onClick: () => {
              if (amount === null || amount < 0) return;
              customOpen = false;
              focusNext = "add";
              set([...value, reminderToMinutes(amount, unit)]);
            },
          }),
        );
        row.append(amountLabel, amountField.el, unitLabel, unitSelect.el, addButton.el);
      }
      root.append(row);
    }

    if (key) {
      const host = root.querySelector<HTMLElement>(`[data-rm-focus="${key}"]`);
      const target = host?.matches("button, input") ? host : host?.querySelector<HTMLElement>("button, input, [tabindex]:not([tabindex='-1'])");
      target?.focus({ preventScroll: true });
    }

    const { value: _v, defaultValue: _dv, onChange: _oc, presets: _p, max: _m, label: _l, disabled: _d, class: className, children: _c, ...rest } = current;
    root.className = cn("zen-flex zen-min-w-0 zen-flex-col zen-gap-2", className);
    removeProps?.();
    removeProps = applyProps(root, rest as Record<string, unknown>);
  }

  render();
  disposer.add(() => removeProps?.());
  disposer.add(release);

  return {
    el: root,
    update(next) {
      current = { ...current, ...next };
      render();
    },
    destroy() {
      disposer.dispose();
      root.remove();
    },
  };
}

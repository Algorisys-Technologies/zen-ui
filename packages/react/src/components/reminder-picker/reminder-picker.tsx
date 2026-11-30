import * as React from "react";
import {
  describeReminder,
  normalizeReminders,
  REMINDER_PRESETS,
  reminderToMinutes,
  type ReminderUnit,
} from "@algorisys/zen-ui-core/recurrence-form";
import { cn } from "../../lib/cn";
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
 *   <ReminderPicker value={reminders} onChange={setReminders} />
 *
 * Edits a list of minutes-before-the-start, the shape EventCalendar's
 * `reminders` takes. The list it hands back is always sorted, de-duplicated and
 * whole. Presets cover the usual choices; "Custom…" takes any amount of
 * minutes, hours, days or weeks. It edits reminders; it does not send them.
 */

export interface ReminderPickerProps {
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
  className?: string;
}

const UNITS: ReminderUnit[] = ["minutes", "hours", "days", "weeks"];
const UNIT_LABEL: Record<ReminderUnit, MessageKey> = {
  minutes: "reminderPicker.unit.minutes",
  hours: "reminderPicker.unit.hours",
  days: "reminderPicker.unit.days",
  weeks: "reminderPicker.unit.weeks",
};
const CUSTOM = "custom";

export function ReminderPicker({
  value: valueProp,
  defaultValue,
  onChange,
  presets,
  max: maxProp,
  label: fieldLabel,
  disabled,
  className,
}: ReminderPickerProps) {
  const loc = useLocale();
  const id = React.useId();
  const [inner, setInner] = React.useState<number[]>(() => normalizeReminders(defaultValue ?? []));
  const value = normalizeReminders(valueProp ?? inner);
  const [customOpen, setCustomOpen] = React.useState(false);
  const [amount, setAmount] = React.useState<number | null>(1);
  const [unit, setUnit] = React.useState<ReminderUnit>("hours");
  const listRef = React.useRef<HTMLUListElement>(null);
  const addRef = React.useRef<HTMLDivElement>(null);

  const max = Math.max(1, maxProp ?? 5);
  const set = (next: number[]) => {
    const clean = normalizeReminders(next);
    if (valueProp === undefined) setInner(clean);
    onChange?.(clean);
  };
  const label = (m: number) => describeReminder(m, loc.t);
  const addOptions = [
    ...(presets ?? REMINDER_PRESETS).filter((m) => !value.includes(m)).map((m) => ({ value: String(m), label: label(m) })),
    { value: CUSTOM, label: loc.t("reminderPicker.custom") },
  ];

  const remove = (m: number, index: number) => {
    set(value.filter((x) => x !== m));
    /* Focus goes to the next reminder's remove button, else the previous one,
       else the Add control: the button the user pressed no longer exists. */
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [];
      const next = buttons[Math.min(index, buttons.length - 1)];
      (next ?? addRef.current?.querySelector<HTMLElement>("button"))?.focus();
    });
  };

  const addCustom = () => {
    if (amount === null || amount < 0) return;
    set([...value, reminderToMinutes(amount, unit)]);
    setCustomOpen(false);
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`} className={cn("zen-flex zen-min-w-0 zen-flex-col zen-gap-2", className)}>
      <span id={`${id}-label`} className="zen-text-sm zen-font-medium zen-text-zen-foreground">
        {fieldLabel ?? loc.t("reminderPicker.reminders")}
      </span>

      {value.length > 0 ? (
        <ul ref={listRef} className="zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-gap-1.5 zen-p-0">
          {value.map((m, index) => (
            <li
              key={m}
              data-reminder={m}
              className="zen-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-muted zen-ps-2.5 zen-pe-1 zen-text-xs zen-text-zen-foreground"
            >
              <Icon name="bell" size={12} className="zen-shrink-0 zen-text-zen-muted-fg" />
              <span>{label(m)}</span>
              <button
                type="button"
                aria-label={loc.t("reminderPicker.remove", { label: label(m) })}
                disabled={disabled}
                onClick={() => remove(m, index)}
                className="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-full hover:zen-bg-zen-background focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50"
              >
                <Icon name="x" size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{loc.t("reminderPicker.none")}</p>
      )}

      {value.length < max && (
        <div ref={addRef} className="zen-flex zen-flex-wrap zen-items-end zen-gap-2">
          <Select
            className="zen-w-56"
            aria-label={loc.t("reminderPicker.add")}
            placeholder={loc.t("reminderPicker.add")}
            options={addOptions}
            value={undefined}
            disabled={disabled}
            onChange={(next) => {
              if (!next) return;
              if (next === CUSTOM) setCustomOpen(true);
              else set([...value, Number(next)]);
            }}
          />
          {customOpen && (
            <>
              <NumberField
                aria-label={loc.t("reminderPicker.amount")}
                className="zen-w-24"
                min={0}
                max={999}
                value={amount}
                disabled={disabled}
                onValueChange={setAmount}
              />
              <Select
                className="zen-w-40"
                aria-label={loc.t("reminderPicker.unit")}
                options={UNITS.map((u) => ({ value: u, label: loc.t(UNIT_LABEL[u]) }))}
                value={unit}
                disabled={disabled}
                onChange={(u) => u && setUnit(u as ReminderUnit)}
              />
              <Button variant="outline" disabled={disabled || amount === null} onClick={addCustom}>
                {loc.t("reminderPicker.addCustom")}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

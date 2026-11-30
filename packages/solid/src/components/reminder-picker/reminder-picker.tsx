import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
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
 *   <ReminderPicker value={reminders()} onChange={setReminders} />
 *
 * Edits a list of minutes-before-the-start, the shape EventCalendar's
 * `reminders` takes. The list it hands back is always sorted, de-duplicated and
 * whole, so the same reminder cannot be added twice. Presets cover the usual
 * choices; "Custom…" takes any amount of minutes, hours, days or weeks.
 *
 * It edits reminders; it does not send them. Firing a reminder needs a clock
 * that runs while the page is closed, which is a server's or a service
 * worker's job.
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
  class?: string;
}

const UNITS: ReminderUnit[] = ["minutes", "hours", "days", "weeks"];
const UNIT_LABEL: Record<ReminderUnit, MessageKey> = {
  minutes: "reminderPicker.unit.minutes",
  hours: "reminderPicker.unit.hours",
  days: "reminderPicker.unit.days",
  weeks: "reminderPicker.unit.weeks",
};
const CUSTOM = "custom";

export const ReminderPicker = (props: ReminderPickerProps) => {
  const loc = useLocale();
  const id = createUniqueId();
  const [inner, setInner] = createSignal<number[]>(normalizeReminders(props.defaultValue ?? []));
  const value = () => normalizeReminders(props.value ?? inner());
  const [customOpen, setCustomOpen] = createSignal(false);
  const [amount, setAmount] = createSignal<number | null>(1);
  const [unit, setUnit] = createSignal<ReminderUnit>("hours");
  let list: HTMLUListElement | undefined;
  let addRow: HTMLDivElement | undefined;

  const max = () => Math.max(1, props.max ?? 5);
  const set = (next: number[]) => {
    const clean = normalizeReminders(next);
    if (props.value === undefined) setInner(clean);
    props.onChange?.(clean);
  };
  const label = (m: number) => describeReminder(m, loc.t);
  const addOptions = createMemo(() => [
    ...(props.presets ?? REMINDER_PRESETS)
      .filter((m) => !value().includes(m))
      .map((m) => ({ value: String(m), label: label(m) })),
    { value: CUSTOM, label: loc.t("reminderPicker.custom") },
  ]);

  const remove = (m: number, index: number) => {
    set(value().filter((x) => x !== m));
    /* Focus goes to the next reminder's remove button, else the previous one,
       else the Add control: the button the user pressed no longer exists. */
    requestAnimationFrame(() => {
      const buttons = list?.querySelectorAll<HTMLButtonElement>("button") ?? [];
      const next = buttons[Math.min(index, buttons.length - 1)];
      (next ?? addRow?.querySelector<HTMLElement>("button"))?.focus();
    });
  };

  const addCustom = () => {
    const n = amount();
    if (n === null || n < 0) return;
    set([...value(), reminderToMinutes(n, unit())]);
    setCustomOpen(false);
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`} class={cn("zen-flex zen-min-w-0 zen-flex-col zen-gap-2", props.class)}>
      <span id={`${id}-label`} class="zen-text-sm zen-font-medium zen-text-zen-foreground">
        {props.label ?? loc.t("reminderPicker.reminders")}
      </span>

      <Show
        when={value().length > 0}
        fallback={<p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{loc.t("reminderPicker.none")}</p>}
      >
        <ul ref={list} class="zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-gap-1.5 zen-p-0">
          <For each={value()}>
            {(m, index) => (
              <li
                data-reminder={m}
                class="zen-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-muted zen-ps-2.5 zen-pe-1 zen-text-xs zen-text-zen-foreground"
              >
                <Icon name="bell" size={12} class="zen-shrink-0 zen-text-zen-muted-fg" />
                <span>{label(m)}</span>
                <button
                  type="button"
                  aria-label={loc.t("reminderPicker.remove", { label: label(m) })}
                  disabled={props.disabled}
                  onClick={() => remove(m, index())}
                  class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-full hover:zen-bg-zen-background focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50"
                >
                  <Icon name="x" size={12} />
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>

      <Show when={value().length < max()}>
        <div ref={addRow} class="zen-flex zen-flex-wrap zen-items-end zen-gap-2">
          <Select
            class="zen-w-56"
            aria-label={loc.t("reminderPicker.add")}
            placeholder={loc.t("reminderPicker.add")}
            options={addOptions()}
            value={undefined}
            disabled={props.disabled}
            onChange={(next) => {
              if (!next) return;
              if (next === CUSTOM) setCustomOpen(true);
              else set([...value(), Number(next)]);
            }}
          />
          <Show when={customOpen()}>
            <NumberField
              aria-label={loc.t("reminderPicker.amount")}
              class="zen-w-24"
              min={0}
              max={999}
              value={amount()}
              disabled={props.disabled}
              onValueChange={setAmount}
            />
            <Select
              class="zen-w-40"
              aria-label={loc.t("reminderPicker.unit")}
              options={UNITS.map((u) => ({ value: u, label: loc.t(UNIT_LABEL[u]) }))}
              value={unit()}
              disabled={props.disabled}
              onChange={(u) => u && setUnit(u as ReminderUnit)}
            />
            <Button variant="outline" disabled={props.disabled || amount() === null} onClick={addCustom}>
              {loc.t("reminderPicker.addCustom")}
            </Button>
          </Show>
        </div>
      </Show>
    </div>
  );
};

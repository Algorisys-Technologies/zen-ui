import { createEffect, createMemo, createSignal, createUniqueId, For, on, Show } from "solid-js";
import type { Weekday } from "@algorisys/zen-ui-core/event-calendar";
import {
  describeRecurrence,
  MAX_COUNT,
  MAX_INTERVAL,
  monthlyChoices,
  recurrenceFormFromRule,
  ruleFromRecurrenceForm,
  type MonthlyChoice,
  type RecurrenceForm,
  type RecurrenceFrequencyChoice,
} from "@algorisys/zen-ui-core/recurrence-form";
import { cn } from "../../lib/cn";
import { DatePicker } from "../form/date-picker/date-picker";
import { NumberField } from "../form/number-field/number-field";
import { RadioGroup, RadioGroupItem } from "../form/radio/radio-group";
import { Select } from "../form/select/select";
import { useLocale, type MessageKey } from "../locale/locale";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { CALENDAR_MESSAGES } from "@algorisys/zen-ui-core/messages-calendar";

// This component's words live outside the base catalogue (see message-registry).
registerMessages(CALENDAR_MESSAGES);

/**
 * RecurrencePicker — "Every 2 weeks on Monday and Wednesday, until 31 August".
 *
 *   <RecurrencePicker start={event.start} value={rule()} onChange={setRule} />
 *
 * A form over an iCalendar RRULE string (no "RRULE:" prefix), relative to the
 * event's `start`: the weekday it offers first, the "third Tuesday" a monthly
 * rule can mean, the date a yearly one falls on. `null` is "does not repeat".
 * Pair the value with `expandRecurrence` to draw the occurrences in
 * EventCalendar.
 *
 * It never rewrites a rule it cannot show. A rule set elsewhere that this form
 * cannot represent ("the last weekday of the month", BYSETPOS) is kept exactly
 * as it was and labelled "Custom rule" until the user picks something else.
 * The mapping is core's recurrence-form, pinned by check-recurrence-form.ts.
 */

export interface RecurrencePickerProps {
  /** The first occurrence: what weekly, monthly and yearly are measured from. */
  start: Date;
  /** Controlled RRULE, or null for "does not repeat". */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (rule: string | null) => void;
  /** The field's name. Default "Repeat". */
  label?: string;
  disabled?: boolean;
  /** Order of the weekday buttons. Default 1 (Monday). */
  weekStartsOn?: Weekday;
  class?: string;
}

const FREQ_LABEL: Record<Exclude<RecurrenceFrequencyChoice, "none">, MessageKey> = {
  DAILY: "recurrencePicker.daily",
  WEEKLY: "recurrencePicker.weekly",
  MONTHLY: "recurrencePicker.monthly",
  YEARLY: "recurrencePicker.yearly",
};
const UNIT: Record<Exclude<RecurrenceFrequencyChoice, "none">, MessageKey> = {
  DAILY: "recurrencePicker.unit.days",
  WEEKLY: "recurrencePicker.unit.weeks",
  MONTHLY: "recurrencePicker.unit.months",
  YEARLY: "recurrencePicker.unit.years",
};
const NTH: Record<number, MessageKey> = {
  1: "recurrence.nth1",
  2: "recurrence.nth2",
  3: "recurrence.nth3",
  4: "recurrence.nth4",
  [-1]: "recurrence.nthLast",
};
const CUSTOM = "custom";
/** A known Sunday, so weekday N is this date + N. */
const SUNDAY = new Date(2026, 0, 4);

export const RecurrencePicker = (props: RecurrencePickerProps) => {
  const loc = useLocale();
  const id = createUniqueId();
  const [inner, setInner] = createSignal<string | null>(props.defaultValue ?? null);
  const value = () => (props.value !== undefined ? props.value : inner());

  const parsed = createMemo(() => recurrenceFormFromRule(value(), props.start));
  /* The form being edited. Re-read from the value only when the value moves
     to something this form did not write (a new event, a reset), so a field
     mid-edit is never yanked back. */
  // A starting snapshot on purpose: the effect below re-reads it when the value moves.
  // eslint-disable-next-line solid/reactivity
  const [form, setForm] = createSignal<RecurrenceForm>(parsed().form);
  createEffect(
    on([value, () => props.start], () => {
      if (ruleFromRecurrenceForm(form(), props.start) !== (value() || null) || parsed().custom) setForm(parsed().form);
    }, { defer: true }),
  );
  const custom = () => parsed().custom;

  const emit = (next: RecurrenceForm) => {
    setForm(next);
    const rule = ruleFromRecurrenceForm(next, props.start);
    if (props.value === undefined) setInner(rule);
    props.onChange?.(rule);
  };
  const patch = (changes: Partial<RecurrenceForm>) => emit({ ...form(), ...changes });

  const weekdayName = (d: Weekday, width: "short" | "long") =>
    new Intl.DateTimeFormat(loc.locale(), { weekday: width }).format(
      new Date(SUNDAY.getFullYear(), SUNDAY.getMonth(), SUNDAY.getDate() + d),
    );
  const weekOrder = createMemo(() => {
    const first = props.weekStartsOn ?? 1;
    return Array.from({ length: 7 }, (_, i) => ((first + i) % 7) as Weekday);
  });
  const choiceLabel = (c: MonthlyChoice) =>
    c.mode === "day"
      ? loc.t("recurrencePicker.monthlyDay", { day: c.day! })
      : c.mode === "lastDay"
        ? loc.t("recurrencePicker.monthlyLastDay")
        : loc.t("recurrencePicker.monthlyNth", {
            nth: loc.t(NTH[c.mode === "lastWeekday" ? -1 : c.nth!]),
            weekday: weekdayName(c.weekday!, "long"),
          });

  const options = createMemo(() => [
    ...(custom() ? [{ value: CUSTOM, label: loc.t("recurrence.custom") }] : []),
    { value: "none", label: loc.t("recurrence.none") },
    ...(Object.keys(FREQ_LABEL) as Array<keyof typeof FREQ_LABEL>).map((f) => ({ value: f, label: loc.t(FREQ_LABEL[f]) })),
  ]);
  const freq = () => form().freq;
  const editing = () => !custom() && freq() !== "none";
  const summary = () => describeRecurrence(value(), props.start, { locale: loc.locale(), t: loc.t });

  const toggleDay = (d: Weekday) => {
    const days = form().weekdays;
    // A weekly rule keeps at least one day: unpressing the last one does nothing.
    if (days.includes(d) && days.length === 1) return;
    patch({ weekdays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] });
  };

  return (
    <fieldset
      class={cn("zen-m-0 zen-flex zen-min-w-0 zen-flex-col zen-gap-3 zen-border-0 zen-p-0", props.class)}
      disabled={props.disabled}
      aria-describedby={`${id}-summary`}
    >
      <Select
        label={props.label ?? loc.t("recurrencePicker.repeat")}
        options={options()}
        value={custom() ? CUSTOM : freq()}
        disabled={props.disabled}
        onChange={(next) => {
          if (!next || next === CUSTOM) return;
          patch({ freq: next as RecurrenceFrequencyChoice });
        }}
      />

      <Show when={custom()}>
        <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">{loc.t("recurrencePicker.replaceCustom")}</p>
      </Show>

      <Show when={editing()}>
        <div class="zen-flex zen-items-center zen-gap-2">
          <label for={`${id}-interval`} class="zen-text-sm zen-text-zen-foreground">
            {loc.t("recurrencePicker.every")}
          </label>
          <NumberField
            id={`${id}-interval`}
            class="zen-w-24"
            min={1}
            max={MAX_INTERVAL}
            value={form().interval}
            disabled={props.disabled}
            onValueChange={(n) => n !== null && patch({ interval: n })}
          />
          <span class="zen-text-sm zen-text-zen-muted-fg">
            {loc.t(UNIT[freq() as keyof typeof UNIT], { n: form().interval })}
          </span>
        </div>

        <Show when={freq() === "WEEKLY"}>
          <div class="zen-flex zen-flex-col zen-gap-1">
            <span id={`${id}-days`} class="zen-text-sm zen-font-medium zen-text-zen-foreground">
              {loc.t("recurrencePicker.onDays")}
            </span>
            <div role="group" aria-labelledby={`${id}-days`} class="zen-flex zen-flex-wrap zen-gap-1">
              <For each={weekOrder()}>
                {(d) => {
                  const on = () => form().weekdays.includes(d);
                  return (
                    <button
                      type="button"
                      aria-pressed={on()}
                      aria-label={weekdayName(d, "long")}
                      disabled={props.disabled}
                      onClick={() => toggleDay(d)}
                      class={cn(
                        "zen-h-8 zen-min-w-10 zen-rounded-zen-md zen-border zen-px-2 zen-text-xs zen-font-medium",
                        "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50",
                        on()
                          ? "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg"
                          : "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted",
                      )}
                    >
                      {weekdayName(d, "short")}
                    </button>
                  );
                }}
              </For>
            </div>
          </div>
        </Show>

        <Show when={freq() === "MONTHLY"}>
          <RadioGroup
            label={loc.t("recurrencePicker.monthlyOn")}
            value={form().monthly}
            disabled={props.disabled}
            onChange={(mode) => patch({ monthly: mode as RecurrenceForm["monthly"] })}
          >
            <For each={monthlyChoices(props.start)}>
              {(c) => <RadioGroupItem value={c.mode} label={choiceLabel(c)} />}
            </For>
          </RadioGroup>
        </Show>

        <RadioGroup
          label={loc.t("recurrencePicker.ends")}
          value={form().end}
          disabled={props.disabled}
          onChange={(end) => patch({ end: end as RecurrenceForm["end"] })}
        >
          <RadioGroupItem value="never" label={loc.t("recurrencePicker.never")} />
          <RadioGroupItem value="count" label={loc.t("recurrencePicker.after")} />
          <RadioGroupItem value="until" label={loc.t("recurrencePicker.onDate")} />
        </RadioGroup>

        {/* The control for the chosen end, beside the choice rather than inside
            its label: an input inside a radio's label is unreachable and
            toggles the radio when clicked. */}
        <Show when={form().end === "count"}>
          <div class="zen-flex zen-items-center zen-gap-2 zen-ps-6">
            <NumberField
              aria-label={loc.t("recurrencePicker.occurrences", { n: form().count })}
              class="zen-w-24"
              min={1}
              max={MAX_COUNT}
              value={form().count}
              disabled={props.disabled}
              onValueChange={(n) => n !== null && patch({ count: n })}
            />
            <span class="zen-text-sm zen-text-zen-muted-fg">{loc.t("recurrencePicker.occurrences", { n: form().count })}</span>
          </div>
        </Show>
        <Show when={form().end === "until"}>
          <div class="zen-ps-6">
            <DatePicker
              value={form().until ?? undefined}
              placeholder={loc.t("recurrencePicker.endDate")}
              disabled={props.disabled ? true : (d: Date) => d < new Date(props.start.getFullYear(), props.start.getMonth(), props.start.getDate())}
              onValueChange={(d) => patch({ until: d ?? null })}
            />
          </div>
        </Show>
      </Show>

      <p id={`${id}-summary`} class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite" data-recurrence-summary="">
        {summary()}
      </p>
    </fieldset>
  );
};

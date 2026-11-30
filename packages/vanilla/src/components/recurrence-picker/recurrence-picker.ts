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
import { applyProps, Disposer, type AnyZenComponent, type BaseProps, type ZenComponent } from "../../lib/component";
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
 *   RecurrencePicker({ start: event.start, value: rule, onChange: (r) => save(r) }).el
 *
 * Vanilla port of the React reference; same options, same output. A form over
 * an iCalendar RRULE string, relative to `start`; `null` is "does not repeat".
 * A rule the form cannot represent is kept exactly as it was and named
 * "Custom rule" until the user picks something else.
 *
 * The form keeps its controls while you edit inside them (the number you are
 * typing is never replaced) and rebuilds only when its shape changes (a new
 * frequency, a new kind of ending, a new value from outside), putting focus
 * back on the control you were using.
 */

export interface RecurrencePickerProps extends BaseProps {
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
const SUNDAY = new Date(2026, 0, 4);
const PRESSED = "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg";
const UNPRESSED = "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted";

let uid = 0;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function RecurrencePicker(props: RecurrencePickerProps): ZenComponent<RecurrencePickerProps> {
  let current: RecurrencePickerProps = { ...props };
  const loc = useLocale();
  const disposer = new Disposer();
  const id = `zen-recurrence-${++uid}`;
  let inner: string | null = props.defaultValue ?? null;
  const valueOf = () => (current.value !== undefined ? current.value : inner);
  let form: RecurrenceForm = recurrenceFormFromRule(valueOf(), current.start).form;
  let lastValue = valueOf();

  const root = el("fieldset", "zen-m-0 zen-flex zen-min-w-0 zen-flex-col zen-gap-3 zen-border-0 zen-p-0");
  root.setAttribute("aria-describedby", `${id}-summary`);
  const body = el("div", "zen-flex zen-min-w-0 zen-flex-col zen-gap-3");
  const summary = el("p", "zen-m-0 zen-text-sm zen-text-zen-muted-fg");
  summary.id = `${id}-summary`;
  summary.setAttribute("aria-live", "polite");
  summary.setAttribute("data-recurrence-summary", "");
  root.append(body, summary);

  let owned: AnyZenComponent[] = [];
  let cleanups: Array<() => void> = [];
  let removeProps: (() => void) | undefined;
  const keep = <T extends AnyZenComponent>(c: T): T => {
    owned.push(c);
    return c;
  };
  const on = <K extends keyof HTMLElementEventMap>(node: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    node.addEventListener(type, fn as EventListener);
    cleanups.push(() => node.removeEventListener(type, fn as EventListener));
  };
  const release = () => {
    for (const c of owned) c.destroy();
    owned = [];
    for (const off of cleanups) off();
    cleanups = [];
  };

  /* Pieces a small edit updates in place, without a rebuild. */
  let unitSpan: HTMLElement | null = null;
  let countSpan: HTMLElement | null = null;
  const dayButtons = new Map<Weekday, HTMLButtonElement>();

  const weekdayName = (d: Weekday, width: "short" | "long") =>
    new Intl.DateTimeFormat(loc.locale, { weekday: width }).format(
      new Date(SUNDAY.getFullYear(), SUNDAY.getMonth(), SUNDAY.getDate() + d),
    );
  const choiceLabel = (c: MonthlyChoice) =>
    c.mode === "day"
      ? loc.t("recurrencePicker.monthlyDay", { day: c.day! })
      : c.mode === "lastDay"
        ? loc.t("recurrencePicker.monthlyLastDay")
        : loc.t("recurrencePicker.monthlyNth", {
            nth: loc.t(NTH[c.mode === "lastWeekday" ? -1 : c.nth!]),
            weekday: weekdayName(c.weekday!, "long"),
          });

  const refreshText = () => {
    summary.textContent = describeRecurrence(valueOf(), current.start, { locale: loc.locale, t: loc.t });
    if (unitSpan && form.freq !== "none") unitSpan.textContent = loc.t(UNIT[form.freq], { n: form.interval });
    if (countSpan) countSpan.textContent = loc.t("recurrencePicker.occurrences", { n: form.count });
    for (const [d, b] of dayButtons) {
      const pressed = form.weekdays.includes(d);
      b.setAttribute("aria-pressed", String(pressed));
      b.className = cn(dayClass, pressed ? PRESSED : UNPRESSED);
    }
  };

  const emit = (next: RecurrenceForm, rebuild: boolean) => {
    form = next;
    const rule = ruleFromRecurrenceForm(next, current.start);
    if (current.value === undefined) inner = rule;
    lastValue = rule;
    current.onChange?.(rule);
    if (rebuild) render();
    else refreshText();
  };

  const dayClass =
    "zen-h-8 zen-min-w-10 zen-rounded-zen-md zen-border zen-px-2 zen-text-xs zen-font-medium focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50";

  const focusKey = (): string | null => {
    const active = root.ownerDocument.activeElement as HTMLElement | null;
    if (!active || !root.contains(active)) return null;
    return active.closest<HTMLElement>("[data-rp-focus]")?.getAttribute("data-rp-focus") ?? null;
  };
  const tag = <T extends AnyZenComponent>(c: T, key: string): T => {
    (c.el as HTMLElement).setAttribute("data-rp-focus", key);
    return c;
  };

  function render(): void {
    const key = focusKey();
    release();
    dayButtons.clear();
    unitSpan = null;
    countSpan = null;
    body.replaceChildren();

    const { start, disabled } = current;
    const parsed = recurrenceFormFromRule(valueOf(), start);
    const custom = parsed.custom;
    root.disabled = Boolean(disabled);

    const options = [
      ...(custom ? [{ value: CUSTOM, label: loc.t("recurrence.custom") }] : []),
      { value: "none", label: loc.t("recurrence.none") },
      ...(Object.keys(FREQ_LABEL) as Array<keyof typeof FREQ_LABEL>).map((f) => ({ value: f, label: loc.t(FREQ_LABEL[f]) })),
    ];
    body.append(
      tag(
        keep(
          Select({
            label: current.label ?? loc.t("recurrencePicker.repeat"),
            options,
            value: custom ? CUSTOM : form.freq,
            disabled,
            onChange: (next) => {
              if (!next || next === CUSTOM) return;
              emit({ ...form, freq: next as RecurrenceFrequencyChoice }, true);
            },
          }),
        ),
        "freq",
      ).el,
    );
    if (custom) body.append(el("p", "zen-m-0 zen-text-xs zen-text-zen-muted-fg", loc.t("recurrencePicker.replaceCustom")));

    if (!custom && form.freq !== "none") {
      const row = el("div", "zen-flex zen-items-center zen-gap-2");
      const label = el("label", "zen-text-sm zen-text-zen-foreground", loc.t("recurrencePicker.every"));
      label.htmlFor = `${id}-interval`;
      unitSpan = el("span", "zen-text-sm zen-text-zen-muted-fg");
      row.append(
        label,
        tag(
          keep(
            NumberField({
              id: `${id}-interval`,
              class: "zen-w-24",
              min: 1,
              max: MAX_INTERVAL,
              defaultValue: form.interval,
              disabled,
              onValueChange: (n) => n !== null && emit({ ...form, interval: n }, false),
            }),
          ),
          "interval",
        ).el,
        unitSpan,
      );
      body.append(row);

      if (form.freq === "WEEKLY") {
        const box = el("div", "zen-flex zen-flex-col zen-gap-1");
        const heading = el("span", "zen-text-sm zen-font-medium zen-text-zen-foreground", loc.t("recurrencePicker.onDays"));
        heading.id = `${id}-days`;
        const group = el("div", "zen-flex zen-flex-wrap zen-gap-1");
        group.setAttribute("role", "group");
        group.setAttribute("aria-labelledby", heading.id);
        const first = current.weekStartsOn ?? 1;
        for (let i = 0; i < 7; i++) {
          const d = ((first + i) % 7) as Weekday;
          const b = el("button", dayClass, weekdayName(d, "short"));
          b.type = "button";
          b.disabled = Boolean(disabled);
          b.setAttribute("aria-label", weekdayName(d, "long")); // i18n-ignore (an Intl weekday name, not English)
          b.setAttribute("data-rp-focus", `day:${d}`);
          on(b, "click", () => {
            const days = form.weekdays;
            // A weekly rule keeps at least one day: unpressing the last one does nothing.
            if (days.includes(d) && days.length === 1) return;
            emit({ ...form, weekdays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] }, false);
          });
          dayButtons.set(d, b);
          group.append(b);
        }
        box.append(heading, group);
        body.append(box);
      }

      if (form.freq === "MONTHLY") {
        body.append(
          tag(
            keep(
              RadioGroup({
                label: loc.t("recurrencePicker.monthlyOn"),
                value: form.monthly,
                disabled,
                onValueChange: (mode) => emit({ ...form, monthly: mode as RecurrenceForm["monthly"] }, false),
                children: monthlyChoices(start).map((c) => keep(RadioGroupItem({ value: c.mode, label: choiceLabel(c) }))),
              }),
            ),
            "monthly",
          ).el,
        );
      }

      body.append(
        tag(
          keep(
            RadioGroup({
              label: loc.t("recurrencePicker.ends"),
              value: form.end,
              disabled,
              onValueChange: (end) => emit({ ...form, end: end as RecurrenceForm["end"] }, true),
              children: [
                keep(RadioGroupItem({ value: "never", label: loc.t("recurrencePicker.never") })),
                keep(RadioGroupItem({ value: "count", label: loc.t("recurrencePicker.after") })),
                keep(RadioGroupItem({ value: "until", label: loc.t("recurrencePicker.onDate") })),
              ],
            }),
          ),
          "ends",
        ).el,
      );

      // The control for the chosen end, beside the choice rather than inside
      // its label: an input inside a radio's label is unreachable.
      if (form.end === "count") {
        const countRow = el("div", "zen-flex zen-items-center zen-gap-2 zen-ps-6");
        // The visible word after the number is its label, tied with for/id.
        countSpan = el("label", "zen-text-sm zen-text-zen-muted-fg");
        (countSpan as HTMLLabelElement).htmlFor = `${id}-count`;
        countRow.append(
          tag(
            keep(
              NumberField({
                id: `${id}-count`,
                class: "zen-w-24",
                min: 1,
                max: MAX_COUNT,
                defaultValue: form.count,
                disabled,
                onValueChange: (n) => n !== null && emit({ ...form, count: n }, false),
              }),
            ),
            "count",
          ).el,
          countSpan,
        );
        body.append(countRow);
      }
      if (form.end === "until") {
        const untilRow = el("div", "zen-ps-6");
        const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        untilRow.append(
          tag(
            keep(
              DatePicker({
                value: form.until ?? undefined,
                placeholder: loc.t("recurrencePicker.endDate"),
                disabled: disabled ? true : (d: Date) => d < startDay,
                onValueChange: (d) => emit({ ...form, until: d ?? null }, false),
              }),
            ),
            "until",
          ).el,
        );
        body.append(untilRow);
      }
    }

    refreshText();
    if (key) {
      const host = root.querySelector<HTMLElement>(`[data-rp-focus="${key}"]`);
      const target = host?.matches("button, input, [tabindex]") ? host : host?.querySelector<HTMLElement>("button, input, [tabindex]:not([tabindex='-1'])");
      target?.focus({ preventScroll: true });
    }

    const {
      start: _s,
      value: _v,
      defaultValue: _dv,
      onChange: _oc,
      label: _l,
      disabled: _d,
      weekStartsOn: _w,
      class: className,
      children: _c,
      ...rest
    } = current;
    root.className = cn("zen-m-0 zen-flex zen-min-w-0 zen-flex-col zen-gap-3 zen-border-0 zen-p-0", className);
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
      /* The caller handing back the value this form just wrote: nothing to
         rebuild. Rebuilding here would replace the number being typed. */
      if (Object.keys(next).every((k) => k === "value") && valueOf() === lastValue) {
        refreshText();
        return;
      }
      /* A value this form did not write (a new event, a reset) re-reads the
         form; its own echo does not, so a field mid-edit is never reset. */
      if ("value" in next || "start" in next) {
        const v = valueOf();
        if (v !== lastValue || "start" in next) {
          form = recurrenceFormFromRule(v, current.start).form;
          lastValue = v;
        }
      }
      render();
    },
    destroy() {
      disposer.dispose();
      root.remove();
    },
  };
}

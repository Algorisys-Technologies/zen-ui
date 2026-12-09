import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { Weekday } from "@algorisys/zen-ui-core/event-calendar";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { CALENDAR_MESSAGES } from "@algorisys/zen-ui-core/messages-calendar";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import {
  MAX_COUNT,
  MAX_INTERVAL,
  describeRecurrence as describeRule,
  monthlyChoices,
  recurrenceFormFromRule,
  ruleFromRecurrenceForm,
  type MonthlyChoice,
  type RecurrenceForm,
  type RecurrenceFrequencyChoice,
} from "@algorisys/zen-ui-core/recurrence-form";
import { DatePicker } from "../date-picker/date-picker";
import { injectLocale } from "../locale/locale";
import { NumberField } from "../number-field/number-field";
import { RadioGroup, RadioGroupItem } from "../radio-group/radio-group";
import { Select, type SelectOption } from "../select/select";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type { Weekday };

type Freq = Exclude<RecurrenceFrequencyChoice, "none">;
const FREQS: Freq[] = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];
const FREQ_LABEL: Record<Freq, MessageKey> = {
  DAILY: "recurrencePicker.daily",
  WEEKLY: "recurrencePicker.weekly",
  MONTHLY: "recurrencePicker.monthly",
  YEARLY: "recurrencePicker.yearly",
};
const UNIT: Record<Freq, MessageKey> = {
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

/** Weekday N's name: a known Sunday (2026-01-04) plus N days. */
const weekdayName = (d: Weekday, width: "short" | "long", locale: string | undefined) =>
  new Intl.DateTimeFormat(locale, { weekday: width }).format(new Date(2026, 0, 4 + d));

/**
 * "Every 2 weeks on Monday and Wednesday, until 31 Aug 2026" — core's
 * `describeRecurrence`, registering the calendar words it reads first. Core
 * registers them at import, a side effect the Angular build drops (one FESM
 * module would otherwise carry them into every app); here registration is a call.
 */
export function describeRecurrence(...args: Parameters<typeof describeRule>): string {
  registerMessages(CALENDAR_MESSAGES);
  return describeRule(...args);
}

/**
 * RecurrencePicker — the Angular port of React's `<RecurrencePicker>`:
 * "Every 2 weeks on Monday and Wednesday, until 31 August".
 *
 *   <zen-recurrence-picker [start]="event.start" [(value)]="rule" />
 *
 * A form over an iCalendar RRULE string (no "RRULE:" prefix), relative to the
 * event's `start`; `null` is "does not repeat". Pair it with core's
 * `expandRecurrence` to draw the occurrences. The mapping is core's
 * recurrence-form, shared with every binding.
 *
 * It never rewrites a rule it cannot show: a rule set elsewhere that this form
 * cannot represent is kept exactly as it was and labelled "Custom rule" until
 * the user picks something else. A weekly rule keeps at least one day.
 *
 * React's `onChange` is `(change)`; `[(value)]` is the two-way form, plus a
 * ControlValueAccessor and signal forms. The host is `display: contents`;
 * `class` lands on the `<fieldset>`, as React's `className` does.
 */
@Component({
  selector: "zen-recurrence-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePicker, NumberField, RadioGroup, RadioGroupItem, Select],
  providers: [provideValueAccessor(RecurrencePicker)],
  host: { style: "display: contents", "[attr.class]": "null", "[attr.name]": "null" },
  template: `
    <!-- (change) stops here: the number fields' native change must not reach a caller's (change). -->
    <fieldset [class]="classes()" [disabled]="isDisabled()" [attr.aria-describedby]="uid + '-summary'" (change)="$event.stopPropagation()" (focusout)="markTouched()">
      <zen-select
        [label]="label() ?? loc.t('recurrencePicker.repeat')"
        [options]="options()"
        [value]="custom() ? 'custom' : form().freq"
        [disabled]="isDisabled()"
        (change)="onFreq($event)"
      />

      @if (custom()) {
        <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">{{ loc.t("recurrencePicker.replaceCustom") }}</p>
      }

      @if (editing()) {
        <div class="zen-flex zen-items-center zen-gap-2">
          <label [attr.for]="uid + '-interval'" class="zen-text-sm zen-text-zen-foreground">{{ loc.t("recurrencePicker.every") }}</label>
          <zen-number-field
            [id]="uid + '-interval'"
            class="zen-w-24"
            [min]="1"
            [max]="maxInterval"
            [value]="form().interval"
            [disabled]="isDisabled()"
            (valueChange)="$event !== null && patch({ interval: $event })"
          />
          <span class="zen-text-sm zen-text-zen-muted-fg">{{ unitLabel() }}</span>
        </div>

        @if (form().freq === "WEEKLY") {
          <div class="zen-flex zen-flex-col zen-gap-1">
            <span [id]="uid + '-days'" class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ loc.t("recurrencePicker.onDays") }}</span>
            <div role="group" [attr.aria-labelledby]="uid + '-days'" class="zen-flex zen-flex-wrap zen-gap-1">
              @for (d of weekOrder(); track d) {
                <button
                  type="button"
                  [attr.aria-pressed]="form().weekdays.includes(d)"
                  [attr.aria-label]="longName(d)"
                  [disabled]="isDisabled()"
                  [class]="dayClass(form().weekdays.includes(d))"
                  (click)="toggleDay(d)"
                >{{ dayName(d, "short") }}</button>
              }
            </div>
          </div>
        }

        @if (form().freq === "MONTHLY") {
          <zen-radio-group
            [label]="loc.t('recurrencePicker.monthlyOn')"
            [value]="form().monthly"
            [disabled]="isDisabled()"
            (valueChange)="patch({ monthly: $any($event) })"
          >
            @for (c of monthly(); track c.mode) {
              <zen-radio-group-item [value]="c.mode" [label]="choiceLabel(c)" />
            }
          </zen-radio-group>
        }

        <zen-radio-group
          [label]="loc.t('recurrencePicker.ends')"
          [value]="form().end"
          [disabled]="isDisabled()"
          (valueChange)="patch({ end: $any($event) })"
        >
          <zen-radio-group-item value="never" [label]="loc.t('recurrencePicker.never')" />
          <zen-radio-group-item value="count" [label]="loc.t('recurrencePicker.after')" />
          <zen-radio-group-item value="until" [label]="loc.t('recurrencePicker.onDate')" />
        </zen-radio-group>

        <!-- The control for the chosen end sits beside the choice, not inside its
             label: an input inside a radio's label is unreachable and toggles the radio. -->
        @if (form().end === "count") {
          <div class="zen-flex zen-items-center zen-gap-2 zen-ps-6">
            <zen-number-field
              [aria-label]="occurrences()"
              class="zen-w-24"
              [min]="1"
              [max]="maxCount"
              [value]="form().count"
              [disabled]="isDisabled()"
              (valueChange)="$event !== null && patch({ count: $event })"
            />
            <span class="zen-text-sm zen-text-zen-muted-fg">{{ occurrences() }}</span>
          </div>
        }
        @if (form().end === "until") {
          <div class="zen-ps-6">
            <zen-date-picker
              [value]="form().until"
              [placeholder]="loc.t('recurrencePicker.endDate')"
              [disabled]="isDisabled() ? true : { before: startDay() }"
              (valueChange)="patch({ until: $event })"
            />
          </div>
        }
      }

      <p [id]="uid + '-summary'" class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite" data-recurrence-summary="">{{ summary() }}</p>
    </fieldset>
  `,
})
export class RecurrencePicker implements OnInit, ControlValueAccessor, FormValueControl<string | null> {
  /** The first occurrence: what weekly, monthly and yearly are measured from. */
  readonly start = input.required<Date>();
  /** Two-way: `[(value)]` — the RRULE, or null for "does not repeat". */
  readonly value = model<string | null>(null);
  /** The rule an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<string | null>();
  /** The field's name. Default "Repeat". */
  readonly label = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Order of the weekday buttons. Default 1 (Monday). */
  readonly weekStartsOn = input<Weekday>();
  readonly name = input<string>("");
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onChange`: the new rule, or null. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the inner fields' native change is stopped at the fieldset.
  readonly change = output<string | null>();

  protected readonly loc = injectLocale();
  protected readonly uid = uniqueId("zen-recurrence");
  protected readonly maxInterval = MAX_INTERVAL;
  protected readonly maxCount = MAX_COUNT;
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly parsed = computed(() => recurrenceFormFromRule(this.value(), this.start()));
  protected readonly custom = computed(() => this.parsed().custom);

  /**
   * The form being edited. Re-read from the value only when the value moves
   * to something this form did not write (a new event, a reset), so a field
   * mid-edit is never yanked back.
   */
  protected readonly form = linkedSignal<{ value: string | null; start: Date }, RecurrenceForm>({
    source: () => ({ value: this.value(), start: this.start() }),
    computation: (src, prev) => {
      const parsed = recurrenceFormFromRule(src.value, src.start);
      if (prev && !parsed.custom && ruleFromRecurrenceForm(prev.value, src.start) === (src.value || null)) return prev.value;
      return parsed.form;
    },
  });

  protected readonly editing = computed(() => !this.custom() && this.form().freq !== "none");
  protected readonly options = computed<SelectOption[]>(() => [
    ...(this.custom() ? [{ value: CUSTOM, label: this.loc.t("recurrence.custom") }] : []),
    { value: "none", label: this.loc.t("recurrence.none") },
    ...FREQS.map((f) => ({ value: f, label: this.loc.t(FREQ_LABEL[f]) })),
  ]);
  protected readonly unitLabel = computed(() => {
    const f = this.form().freq;
    return f === "none" ? "" : this.loc.t(UNIT[f], { n: this.form().interval });
  });
  protected readonly occurrences = computed(() => this.loc.t("recurrencePicker.occurrences", { n: this.form().count }));
  protected readonly weekOrder = computed(() => {
    const first = this.weekStartsOn() ?? 1;
    return Array.from({ length: 7 }, (_, i) => ((first + i) % 7) as Weekday);
  });
  protected readonly monthly = computed(() => monthlyChoices(this.start()));
  protected readonly startDay = computed(() => {
    const s = this.start();
    return new Date(s.getFullYear(), s.getMonth(), s.getDate());
  });
  protected readonly summary = computed(() =>
    describeRule(this.value(), this.start(), {
      locale: this.loc.locale(),
      t: (key, values) => this.loc.t(key, values),
    }),
  );
  protected readonly classes = computed(() =>
    cn("zen-m-0 zen-flex zen-min-w-0 zen-flex-col zen-gap-3 zen-border-0 zen-p-0", this.userClass()),
  );

  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // This component's words live outside the base catalogue (see message-registry).
    registerMessages(CALENDAR_MESSAGES);
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
  }

  protected dayName(d: Weekday, width: "short" | "long"): string {
    return weekdayName(d, width, this.loc.locale());
  }

  protected longName(d: Weekday): string {
    return this.dayName(d, "long");
  }

  protected dayClass(on: boolean): string {
    return cn(
      "zen-h-8 zen-min-w-10 zen-rounded-zen-md zen-border zen-border-solid zen-px-2 zen-text-xs zen-font-medium zen-cursor-pointer",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50",
      on
        ? "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg"
        : "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted",
    );
  }

  protected choiceLabel(c: MonthlyChoice): string {
    if (c.mode === "day") return this.loc.t("recurrencePicker.monthlyDay", { day: c.day! });
    if (c.mode === "lastDay") return this.loc.t("recurrencePicker.monthlyLastDay");
    return this.loc.t("recurrencePicker.monthlyNth", {
      nth: this.loc.t(NTH[c.mode === "lastWeekday" ? -1 : c.nth!]!),
      weekday: this.dayName(c.weekday!, "long"),
    });
  }

  private emit(next: RecurrenceForm): void {
    this.form.set(next);
    const rule = ruleFromRecurrenceForm(next, this.start());
    this.value.set(rule);
    this.onChange(rule);
    this.change.emit(rule);
  }

  protected patch(changes: Partial<RecurrenceForm>): void {
    this.emit({ ...this.form(), ...changes });
  }

  protected onFreq(next: string | null): void {
    if (!next || next === CUSTOM) return;
    this.patch({ freq: next as RecurrenceFrequencyChoice });
  }

  protected toggleDay(d: Weekday): void {
    const days = this.form().weekdays;
    // A weekly rule keeps at least one day: unpressing the last one does nothing.
    if (days.includes(d) && days.length === 1) return;
    this.patch({ weekdays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] });
  }

  protected markTouched(): void {
    this.touched.set(true);
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" && v ? v : null);
  }
  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

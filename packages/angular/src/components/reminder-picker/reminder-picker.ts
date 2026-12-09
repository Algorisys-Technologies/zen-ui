import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  type OnInit,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { CALENDAR_MESSAGES } from "@algorisys/zen-ui-core/messages-calendar";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import {
  REMINDER_PRESETS,
  describeReminder as describeMinutes,
  normalizeReminders,
  reminderToMinutes,
  type ReminderUnit,
} from "@algorisys/zen-ui-core/recurrence-form";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { NumberField } from "../number-field/number-field";
import { Select, type SelectOption } from "../select/select";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

const UNITS: ReminderUnit[] = ["minutes", "hours", "days", "weeks"];
const UNIT_LABEL: Record<ReminderUnit, MessageKey> = {
  minutes: "reminderPicker.unit.minutes",
  hours: "reminderPicker.unit.hours",
  days: "reminderPicker.unit.days",
  weeks: "reminderPicker.unit.weeks",
};
const CUSTOM = "custom";
const optionalCount = (v: unknown): number | undefined => {
  const n = typeof v === "string" && v !== "" ? Number(v) : v;
  return typeof n === "number" && !Number.isNaN(n) ? n : undefined;
};

/**
 * "10 minutes before", "1 day before", "At the start" — core's
 * `describeReminder`, registering the calendar words it reads first (see
 * RecurrencePicker's `describeRecurrence`).
 */
export function describeReminder(...args: Parameters<typeof describeMinutes>): string {
  registerMessages(CALENDAR_MESSAGES);
  return describeMinutes(...args);
}

/**
 * ReminderPicker — the Angular port of React's `<ReminderPicker>`: "10 minutes
 * before, 1 day before".
 *
 *   <zen-reminder-picker [(value)]="reminders" />
 *   <zen-reminder-picker [formControl]="reminders" [max]="3" />
 *
 * Edits a list of minutes before the start, the shape EventCalendar's
 * `reminders` takes. The list it hands back is always sorted, de-duplicated
 * and whole (core's `normalizeReminders`). Presets cover the usual choices;
 * "Custom…" takes any amount of minutes, hours, days or weeks. Removing a
 * reminder moves focus to the next one, else the previous, else the Add
 * control. At `max` the Add control goes away. It edits reminders; it does
 * not send them.
 *
 * React's `onChange` is `(change)`; `[(value)]` is the two-way form, plus a
 * ControlValueAccessor and signal forms. `max` keeps React's name as an alias
 * (signal forms reserve `max` for a value-typed bound). The host is React's
 * `<div role="group">`.
 */
@Component({
  selector: "zen-reminder-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Icon, NumberField, Select],
  providers: [provideValueAccessor(ReminderPicker)],
  host: {
    role: "group",
    "[attr.aria-labelledby]": "uid + '-label'",
    "[attr.max]": "null",
    "[attr.disabled]": "null",
    "[attr.label]": "null",
    "[attr.name]": "null",
    "[class]": "classes()",
  },
  template: `
    <span [id]="uid + '-label'" class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ label() ?? loc.t("reminderPicker.reminders") }}</span>

    @if (list().length > 0) {
      <ul #items class="zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-gap-1.5 zen-p-0">
        @for (m of list(); track m; let i = $index) {
          <li
            [attr.data-reminder]="m"
            class="zen-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-muted zen-ps-2.5 zen-pe-1 zen-text-xs zen-text-zen-foreground"
          >
            <svg zenIcon name="bell" [size]="12" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
            <span>{{ describe(m) }}</span>
            <button
              type="button"
              [attr.aria-label]="loc.t('reminderPicker.remove', { label: describe(m) })"
              [disabled]="isDisabled()"
              (click)="remove(m, i)"
              [class]="removeClass"
            >
              <svg zenIcon name="x" [size]="12"></svg>
            </button>
          </li>
        }
      </ul>
    } @else {
      <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ loc.t("reminderPicker.none") }}</p>
    }

    @if (list().length < limit()) {
      <!-- (change) stops here: the amount field's native change must not reach a caller's (change). -->
      <div #add class="zen-flex zen-flex-wrap zen-items-end zen-gap-2" (change)="$event.stopPropagation()">
        <zen-select
          #addSelect
          class="zen-w-56"
          [aria-label]="loc.t('reminderPicker.add')"
          [placeholder]="loc.t('reminderPicker.add')"
          [options]="addOptions()"
          [value]="null"
          [disabled]="isDisabled()"
          (change)="onAdd($event)"
        />
        @if (customOpen()) {
          <zen-number-field
            class="zen-w-24"
            [aria-label]="loc.t('reminderPicker.amount')"
            [min]="0"
            [max]="999"
            [(value)]="amount"
            [disabled]="isDisabled()"
          />
          <zen-select
            class="zen-w-40"
            [aria-label]="loc.t('reminderPicker.unit')"
            [options]="unitOptions()"
            [value]="unit()"
            [disabled]="isDisabled()"
            (change)="onUnit($event)"
          />
          <button zenButton type="button" variant="outline" [disabled]="isDisabled() || amount() === null" (click)="addCustom()">
            {{ loc.t("reminderPicker.addCustom") }}
          </button>
        }
      </div>
    }
  `,
})
export class ReminderPicker implements OnInit, ControlValueAccessor, FormValueControl<number[]> {
  /** Two-way: `[(value)]` — minutes before the start. */
  readonly value = model<number[]>([]);
  /** The list an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<number[]>();
  /** What the Add list offers, in minutes. Default 0, 5, 10, 15, 30 minutes, 1 and 2 hours, 1 and 2 days, 1 week. */
  readonly presets = input<readonly number[]>();
  /** Most reminders allowed (React's `max`); Add disappears at the limit. Default 5. */
  readonly maxCount = input<number | undefined, unknown>(undefined, { alias: "max", transform: optionalCount });
  /** The field's name. Default "Reminders". */
  readonly label = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly name = input<string>("");
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onChange`: the whole list, sorted and de-duplicated, after each edit. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the inner field's native change is stopped inside the template.
  readonly change = output<number[]>();

  protected readonly loc = injectLocale();
  protected readonly uid = uniqueId("zen-reminders");
  private readonly injector = inject(Injector);
  private readonly items = viewChild<ElementRef<HTMLUListElement>>("items");
  private readonly add = viewChild<ElementRef<HTMLDivElement>>("add");
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly list = computed(() => normalizeReminders(this.value()));
  protected readonly limit = computed(() => Math.max(1, this.maxCount() ?? 5));
  protected readonly customOpen = signal(false);
  protected readonly amount = signal<number | null>(1);
  protected readonly unit = signal<ReminderUnit>("hours");
  /** The Add list (its value is cleared after every choice). */
  private readonly addSelect = viewChild<Select>("addSelect");
  protected readonly classes = computed(() => cn("zen-flex zen-min-w-0 zen-flex-col zen-gap-2", this.userClass()));
  protected readonly removeClass = cn(
    "zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-full hover:zen-bg-zen-background",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-opacity-50",
    // Border and background as React's preflight leaves them; padding (1px 6px) and the default cursor stay the platform's, as in React (measured).
    "zen-border-0 zen-bg-transparent zen-text-inherit",
  );
  protected readonly addOptions = computed<SelectOption[]>(() => {
    const chosen = this.list();
    return [
      ...(this.presets() ?? REMINDER_PRESETS).filter((m) => !chosen.includes(m)).map((m) => ({ value: String(m), label: this.describe(m) })),
      { value: CUSTOM, label: this.loc.t("reminderPicker.custom") },
    ];
  });
  protected readonly unitOptions = computed<SelectOption[]>(() => UNITS.map((u) => ({ value: u, label: this.loc.t(UNIT_LABEL[u]) })));

  private onChange: (v: number[]) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // This component's words live outside the base catalogue (see message-registry).
    registerMessages(CALENDAR_MESSAGES);
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value().length === 0) seedModel(this.value, normalizeReminders(d));
  }

  protected describe(m: number): string {
    return describeMinutes(m, (key, values) => this.loc.t(key, values));
  }

  private set(next: number[]): void {
    const clean = normalizeReminders(next);
    this.value.set(clean);
    this.onChange(clean);
    this.onTouched();
    this.touched.set(true);
    this.change.emit(clean);
  }

  protected remove(m: number, index: number): void {
    this.set(this.list().filter((x) => x !== m));
    // The button pressed no longer exists: the next reminder's, else the previous, else Add.
    afterNextRender(
      () => {
        const buttons = this.items()?.nativeElement.querySelectorAll<HTMLButtonElement>("button") ?? [];
        const next = buttons[Math.min(index, buttons.length - 1)];
        (next ?? this.add()?.nativeElement.querySelector<HTMLElement>("button"))?.focus();
      },
      { injector: this.injector },
    );
  }

  protected onAdd(next: string | null): void {
    // The Add list always shows its placeholder: the choice is applied, then cleared.
    this.addSelect()?.value.set(null);
    if (!next) return;
    if (next === CUSTOM) this.customOpen.set(true);
    else this.set([...this.list(), Number(next)]);
  }

  protected onUnit(u: string | null): void {
    if (u) this.unit.set(u as ReminderUnit);
  }

  protected addCustom(): void {
    const amount = this.amount();
    if (amount === null || amount < 0) return;
    this.set([...this.list(), reminderToMinutes(amount, this.unit())]);
    this.customOpen.set(false);
  }

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? normalizeReminders(v as number[]) : []);
  }
  registerOnChange(fn: (v: number[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

import { ChangeDetectionStrategy, Component, type OnInit, computed, input, model, signal } from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { Calendar, type Matcher, focusableDay } from "../calendar/calendar";
import { injectLocale } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

/** `disabled`: `true` / a bare attribute locks the trigger; a Matcher disables those days. */
export const toDisabled = (v: unknown): boolean | Matcher | Matcher[] => (v === "" || v === "true" ? true : v === "false" || v == null ? false : (v as Matcher));

/**
 * DatePicker — the Angular port of React's `<DatePicker>`: an outline button
 * that opens a Calendar in a Popover.
 *
 *   <zen-date-picker [(value)]="date" />
 *   <zen-date-picker [formControl]="due" [disabled]="{ before: today }" />
 *
 * Choosing a day sets the value and closes the popover; focus goes back to the
 * button (Escape closes it the same way). Choosing the chosen day again clears
 * it and leaves the popover open, as React's does. `disabled` is React's
 * union: `true` (or the bare attribute) locks the button; a Matcher
 * (`{ before: today }`, `{ dayOfWeek: [0, 6] }`, a predicate…) disables those
 * days in the calendar instead.
 *
 * React's `undefined` ("no date") is `null` here (PORTING.md). Value: React's
 * controlled / uncontrolled pair is `[(value)]` / `[defaultValue]`, plus a
 * ControlValueAccessor for `[formControl]` / `[(ngModel)]` / signal forms. Under
 * signal forms the field's disabled state owns `disabled`, so a Matcher there
 * is replaced by the field's boolean.
 *
 * The host is `display: contents`; `class` lands on the button, as React's
 * `className` does.
 */
@Component({
  selector: "zen-date-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, Calendar],
  providers: [provideValueAccessor(DatePicker)],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <zen-popover [(open)]="open">
      <button
        zenButton
        zenPopoverTrigger
        variant="outline"
        color="neutral"
        [disabled]="locked()"
        [class]="triggerClass()"
      >
        <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        {{ label() }}
      </button>
      <ng-template zenPopoverContent panelClass="zen-w-auto zen-p-0" align="start" (openAutoFocus)="onOpenAutoFocus($event)" (closeAutoFocus)="onTouched()">
        <zen-calendar
          mode="single"
          [selected]="value() ?? undefined"
          [defaultMonth]="initialFocus() === 'selected' ? (value() ?? undefined) : undefined"
          [disabled]="dayRules()"
          [captionLayout]="captionLayout()" [startMonth]="startMonth()" [endMonth]="endMonth()"
          (selectedChange)="update($event)"
        />
      </ng-template>
    </zen-popover>
  `,
})
export class DatePicker implements OnInit, ControlValueAccessor {
  /** Two-way: `[(value)]` — the chosen date, or null. */
  readonly value = model<Date | null>(null);
  /** The date an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<Date | null>();
  /** Shown while no date is chosen. Default: the catalogue's "Pick a date". */
  readonly placeholder = input<string>();
  /** `true` locks the button; a Matcher disables those days in the calendar. */
  readonly disabled = input<boolean | Matcher | Matcher[], unknown>(false, { transform: toDisabled });
  /** Format shown on the button. Default: `toLocaleDateString()`. */
  readonly formatDate = input<(date: Date) => string>();
  /**
   * Where focus lands when the calendar opens. "first" (default): the first
   * control, "Previous month". "selected": the chosen day (else today), so the
   * arrow keys move between days at once; the calendar then opens on the
   * chosen day's month.
   */
  readonly initialFocus = input<"first" | "selected">("first");
  /** As Calendar's: "dropdown" puts a month and a year select in the header. */
  readonly captionLayout = input<"label" | "dropdown">("label");
  /** As Calendar's: the earliest month the user can reach. */
  readonly startMonth = input<Date>();
  /** As Calendar's: the latest month the user can reach. */
  readonly endMonth = input<Date>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly loc = injectLocale();
  protected readonly open = signal(false);
  private readonly formDisabled = signal(false);
  protected readonly locked = computed(() => this.disabled() === true || this.formDisabled());
  protected readonly dayRules = computed(() => {
    const d = this.disabled();
    return typeof d === "boolean" ? undefined : d;
  });
  protected readonly label = computed(() => {
    const d = this.value();
    if (!d) return this.placeholder() ?? this.loc.t("datePicker.placeholder");
    return (this.formatDate() ?? ((x: Date) => x.toLocaleDateString()))(d);
  });
  protected readonly triggerClass = computed(() =>
    cn("zen-w-60 zen-justify-between zen-font-normal", !this.value() && "zen-text-zen-muted-fg", this.userClass()),
  );

  private onChange: (v: Date | null) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
  }

  protected update(d: unknown): void {
    const next = d instanceof Date ? d : null;
    this.value.set(next);
    this.onChange(next);
    if (next) this.open.set(false);
  }

  protected onOpenAutoFocus(e: Event): void {
    if (this.initialFocus() !== "selected") return; // the first control, as in React
    const day = focusableDay(e.target as HTMLElement);
    if (day) {
      e.preventDefault();
      day.focus();
    }
  }

  writeValue(v: unknown): void {
    this.value.set(v instanceof Date ? v : null);
  }
  registerOnChange(fn: (v: Date | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

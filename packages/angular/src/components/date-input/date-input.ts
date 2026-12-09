import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  effect,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  addDays,
  addMonths,
  formatDateInput,
  orderForLocale,
  parseDateInput,
  patternFor,
  type DateOrder,
} from "@algorisys/zen-ui-core/date-input";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type { DateOrder };

const sameDay = (a: Date | null | undefined, b: Date | null | undefined) =>
  (!a && !b) ||
  (!!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate());

/**
 * DateInput — the Angular port of React's `<DateInput>`: a date you type.
 *
 *   <label for="due">Due</label>
 *   <zen-date-input id="due" locale="en-IN" [(value)]="due" (invalidInput)="rejected = $event" />
 *   <zen-date-input [formControl]="due" />   ·   <zen-date-input [formField]="f.due" />
 *
 * Read in the locale's order (day first for en-IN): 15/03/2026, 15-3-26,
 * 150326, 1503 (this year), 15 (this month), or ISO 2026-03-15. Shortcuts:
 * t today, y yesterday, +7 / -1 days, +2w, +1m, +1y. ↑ ↓ move a day (with
 * Shift, a month); Esc undoes what was typed. Text that is not a date, or a
 * date outside min / max / isDateDisabled, is kept as typed and marked
 * aria-invalid, never silently changed. The reading is
 * `@algorisys/zen-ui-core/date-input` (check:date-input), shared with every
 * binding.
 *
 * The host is the field's frame (React's PopoverAnchor <div>), so `id`,
 * `aria-label` and `aria-labelledby` are forwarded to the <input> and removed
 * from the host — `<label for>` names the input.
 *
 * NOT YET PORTED: React's calendar button and Alt+↓ ("the calendar as a second
 * way in") need Calendar, which Angular does not have yet. Every prop is here;
 * the typed half is complete. The button arrives with the Calendar port rather
 * than as a control that opens nothing.
 */
@Component({
  selector: "zen-date-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(DateInput)],
  host: {
    "[class]": "hostClasses()",
    "[style.width]": "width() ?? 'var(--zen-date-input-width)'",
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
  },
  template: `
    <input
      #field
      type="text"
      inputmode="text"
      autocomplete="off"
      spellcheck="false"
      [attr.id]="id() ?? null"
      [attr.name]="name() || null"
      [value]="text()"
      [attr.placeholder]="placeholder() ?? patternText()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="hintId"
      [attr.aria-invalid]="bad() || invalid() ? 'true' : null"
      [class]="fieldClasses"
      (input)="onText(field.value)"
      (blur)="onBlur()"
      (keydown)="onKeyDown($event)"
    />
    <span [id]="hintId" class="zen-sr-only">{{ hint() }}</span>
  `,
})
export class DateInput implements OnInit, ControlValueAccessor, FormValueControl<Date | null> {
  /** Two-way: `[(value)]` — a date, or null when the field is cleared. Not set for text that is not a date. */
  readonly value = model<Date | null>(null);
  readonly defaultValue = input<Date | null>();
  /** The order dates are read and shown in, from this locale. Default: the browser's. */
  readonly locale = input<string>();
  /** Overrides the locale's order. */
  readonly order = input<DateOrder>();
  /** The earliest date accepted. */
  readonly min = input<Date | undefined>();
  /** The latest date accepted. */
  readonly max = input<Date | undefined>();
  /** Dates that cannot be chosen (holidays, say). */
  readonly isDateDisabled = input<(date: Date) => boolean>();
  /** Default: the order's pattern, DD/MM/YYYY. */
  readonly placeholder = input<string>();
  /** Marked invalid by the form (the field marks typed text that is not a date itself). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Lands on the input, so `<label for>` names it. */
  readonly id = input<string>();
  /** Submitted with a native <form> as the typed text. Typed `string`: signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  /** Width of the field. Default: the --zen-date-input-width token. */
  readonly width = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Fired with the text when what was typed is not an acceptable date. */
  readonly invalidInput = output<string>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly loc = injectLocale();
  protected readonly hintId = uniqueId("zen-date-input-hint");
  /** The value: the bound one, or what the user committed since. */
  private readonly current = linkedSignal(() => this.value());
  protected readonly resolvedOrder = computed<DateOrder>(() => this.order() ?? orderForLocale(this.locale()));
  protected readonly patternText = computed(() => patternFor(this.resolvedOrder()));
  protected readonly hint = computed(() => this.loc.t("dateInput.hint", { pattern: this.patternText() }));
  /** What the field holds — the value formatted, or what is being typed. */
  protected readonly text = signal("");
  /** What was typed is not an acceptable date (kept, marked). */
  protected readonly bad = signal(false);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly dayKey = computed(() => this.current()?.getTime() ?? null);

  protected readonly hostClasses = computed(() =>
    cn(
      "zen-inline-flex zen-h-zen-control zen-items-center zen-gap-1 zen-rounded-zen-md zen-border zen-border-solid zen-bg-zen-background zen-px-zen-control-x",
      "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
      this.bad() || this.invalid() ? "zen-border-zen-error" : "zen-border-zen-border",
      this.isDisabled() && "zen-cursor-not-allowed zen-opacity-50",
      this.userClass(),
    ),
  );
  protected readonly fieldClasses =
    "zen-min-w-0 zen-flex-1 zen-border-0 zen-bg-transparent zen-text-sm zen-tabular-nums zen-text-zen-foreground zen-outline-none placeholder:zen-text-zen-muted-fg";

  private onChange: (v: Date | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // A value set from outside (or a new order) shows, unless the user is
    // mid-edit. Keyed on the day, not the Date object's identity.
    effect(() => {
      this.dayKey();
      this.resolvedOrder();
      untracked(() => {
        const el = this.field().nativeElement;
        if (document.activeElement !== el) {
          this.text.set(this.show(this.current()));
          this.bad.set(false);
        }
      });
    });
  }

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled field once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
    this.text.set(this.show(this.current()));
  }

  private show(d: Date | null): string {
    return d ? formatDateInput(d, this.resolvedOrder()) : "";
  }

  private acceptable(d: Date): boolean {
    const min = this.min();
    const max = this.max();
    return (
      !(min && d < new Date(min.getFullYear(), min.getMonth(), min.getDate())) &&
      !(max && d > new Date(max.getFullYear(), max.getMonth(), max.getDate())) &&
      !this.isDateDisabled()?.(d)
    );
  }

  private set(d: Date | null): void {
    this.bad.set(false);
    this.text.set(this.show(d));
    if (sameDay(d, this.current())) return;
    this.current.set(d);
    this.value.set(d);
    this.onChange(d);
  }

  /** Read what was typed: a date (set), nothing (cleared), or not a date (kept, marked). */
  private commit(): boolean {
    const typed = this.text();
    const result = parseDateInput(typed, this.resolvedOrder(), new Date());
    if (result === "invalid" || (result && !this.acceptable(result))) {
      this.bad.set(true);
      this.invalidInput.emit(typed);
      return false;
    }
    this.set(result);
    return true;
  }

  protected onText(text: string): void {
    this.text.set(text);
    this.bad.set(false);
  }

  protected onBlur(): void {
    this.commit();
    this.touched.set(true);
    this.onTouched();
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      this.commit();
      return;
    }
    const shown = this.show(this.current());
    if (e.key === "Escape" && this.text() !== shown) {
      e.preventDefault();
      this.text.set(shown);
      this.bad.set(false);
      return;
    }
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !e.altKey && !e.ctrlKey && !e.metaKey) {
      // Step from what is typed if it is a date, else from the value, else today.
      const typed = parseDateInput(this.text(), this.resolvedOrder(), new Date());
      const from = typed instanceof Date ? typed : (this.current() ?? new Date());
      const dir = e.key === "ArrowUp" ? 1 : -1;
      const next = e.shiftKey ? addMonths(from, dir) : addDays(from, dir);
      e.preventDefault();
      if (this.acceptable(next)) this.set(next);
    }
  }

  /** Focus the field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  writeValue(v: unknown): void {
    const d = v instanceof Date ? v : null;
    this.current.set(d);
    this.value.set(d);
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

/** Whether a date-input's text reads as a date: for a form's own validation. */
export const isTypedDate = (text: string, order: DateOrder = orderForLocale()): boolean =>
  parseDateInput(text, order, new Date()) instanceof Date;

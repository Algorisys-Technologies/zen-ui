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
  afterNextRender,
  inject,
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
import { Calendar, focusableDay } from "../calendar/calendar";
import { injectLocale } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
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
 * Shift, a month); Alt+↓ opens the calendar; Esc undoes what was typed. Text
 * that is not a date, or a date outside min / max / isDateDisabled, is kept as
 * typed and marked aria-invalid, never silently changed. The reading is
 * `@algorisys/zen-ui-core/date-input` (check:date-input), shared with every
 * binding.
 *
 * The calendar is the second way in: the button at the end (out of the tab
 * order, as in React) or Alt+↓ opens it on the chosen day, else today, with
 * focus on that day; min / max / isDateDisabled disable days in it too.
 * Choosing a day, or Escape, closes it and puts focus back in the field — not
 * on the button: the field is the control.
 *
 * The host is the field's frame (React's PopoverAnchor <div>), so `id`,
 * `aria-label` and `aria-labelledby` are forwarded to the <input> and removed
 * from the host — `<label for>` names the input.
 */
@Component({
  selector: "zen-date-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Calendar],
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
    <zen-popover [(open)]="open">
      <button
        type="button"
        tabindex="-1"
        zenPopoverTrigger
        [disabled]="isDisabled()"
        [attr.aria-label]="loc.t('dateInput.chooseDate')"
        class="zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-border-0 zen-bg-transparent zen-p-0.5 zen-text-zen-muted-fg hover:zen-text-zen-foreground"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>
      <ng-template
        zenPopoverContent
        panelClass="zen-w-auto zen-p-0"
        align="start"
        (openAutoFocus)="onOpenAutoFocus($event)"
        (closeAutoFocus)="onCloseAutoFocus($event)"
      >
        <zen-calendar
          mode="single"
          [selected]="current() ?? undefined"
          [defaultMonth]="current() ?? undefined"
          [disabled]="notAcceptable"
          (selectedChange)="pick($event)"
        />
      </ng-template>
    </zen-popover>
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
  private readonly popover = viewChild.required(Popover);
  protected readonly loc = injectLocale();
  /** The calendar is open. */
  protected readonly open = signal(false);
  /** For the calendar: the days the field would refuse. */
  protected readonly notAcceptable = (d: Date): boolean => !this.acceptable(d);
  protected readonly hintId = uniqueId("zen-date-input-hint");
  /** The value: the bound one, or what the user committed since. */
  protected readonly current = linkedSignal(() => this.value());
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
    // The popover hangs from the whole field (React's PopoverAnchor), not the button.
    const frame = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    afterNextRender(() => (this.popover().anchor = frame));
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
    // Alt+↓ moved focus into the calendar: what was typed is not finished.
    if (!this.open()) this.commit();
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
    if (e.key === "ArrowDown" && e.altKey) {
      e.preventDefault();
      this.open.set(true);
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

  /** A day chosen in the calendar. */
  protected pick(d: unknown): void {
    if (d instanceof Date && this.acceptable(d)) this.set(d);
    this.open.set(false);
  }

  /** Open on the chosen day (else today), not on "Previous month": the dates are what the keys are for. */
  protected onOpenAutoFocus(e: Event): void {
    const day = focusableDay(e.target as HTMLElement);
    if (day) {
      e.preventDefault();
      day.focus();
    }
  }

  /** Back to the field, not the calendar button: the field is the control. */
  protected onCloseAutoFocus(e: Event): void {
    e.preventDefault();
    this.field().nativeElement.focus();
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

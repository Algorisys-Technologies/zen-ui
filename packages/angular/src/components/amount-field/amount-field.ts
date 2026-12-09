import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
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
  currencyPrecision,
  editText,
  formatAmount,
  formatNumber,
  parseNumber,
  roundTo,
} from "@algorisys/zen-ui-core/number-format";
import { injectLocale, type LocaleContextValue } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { uniqueId } from "../../lib/id";

type Adornment = { text: string; before: boolean } | null;

/** Where a locale puts a currency's symbol, and the symbol: ₹ before in en-IN, € after in de-DE. */
function currencyAdornment(currency: string, locale?: string): Adornment {
  try {
    const parts = new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(1);
    const at = parts.findIndex((p) => p.type === "currency");
    const num = parts.findIndex((p) => p.type === "integer");
    return { text: parts[at]!.value, before: at < num };
  } catch {
    return { text: currency, before: false };
  }
}
function currencyName(currency: string, locale?: string): string {
  try {
    return new Intl.DisplayNames(locale ? [locale] : undefined, { type: "currency" }).of(currency) ?? currency;
  } catch {
    return currency;
  }
}

/** A number attribute that may be absent: `[precision]="3"`, `precision="3"`, or unset. */
const optionalNumber = (v: unknown): number | undefined =>
  v === undefined || v === null || v === "" ? undefined : Number(v);

/**
 * The shared field under AmountField and QuantityField (React's `NumberText`):
 * raw digits while editing, formatted at rest. Not exported from the package.
 *
 * The host is React's wrapper <div> (so `class` and `width` land there); `id`,
 * `name`, `placeholder` and `aria-label` / `-labelledby` are forwarded to the
 * <input> and stripped from the host, so `<label for>` names the field.
 */
@Directive({
  host: {
    "[class]": "hostClasses()",
    "[style.width]": "width() ?? '100%'",
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
  },
})
export abstract class NumberText implements OnInit, ControlValueAccessor, FormValueControl<number | null> {
  /** Two-way: `[(value)]` — the number, rounded to the field's precision, or null when emptied. Not emitted for text that is not a number. */
  readonly value = model<number | null>(null);
  readonly defaultValue = input<number | null>();
  /** Emitted with the text when what was typed is not an acceptable number (React's `onInvalidInput`). */
  readonly invalidInput = output<string>();
  /** Default: the LocaleProvider's, else the browser's. */
  readonly locale = input<string>();
  readonly min = input<number | undefined>();
  readonly max = input<number | undefined>();
  /** Read 2.5k, 2L (lakh), 1.2Cr (crore), 3M. Default true. */
  readonly shorthand = input(true, { transform: booleanAttribute });
  readonly placeholder = input<string>();
  /** Marked invalid by the form (the field marks text it cannot read itself). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Lands on the input, so `<label for>` names it. */
  readonly id = input<string>();
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  /** Width of the field. Default 100%. */
  readonly width = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Decimal places. AmountField: the currency's own; QuantityField: 0. */
  readonly precision = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Allow values below zero. Default false: a negative amount is usually a mistake on a form. */
  readonly allowNegative = input(false, { transform: booleanAttribute });

  protected readonly ctx: LocaleContextValue = injectLocale();
  private readonly injector = inject(Injector);
  private readonly fieldRef = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly formDisabled = signal(false);
  protected readonly hintId = uniqueId("amount-hint");
  protected readonly loc = computed(() => this.locale() ?? this.ctx.locale());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly editing = signal(false);
  private readonly text = signal("");
  /** Text that was typed and could not be read: kept on screen and marked. */
  protected readonly bad = signal<string | null>(null);
  protected readonly current = linkedSignal(() => this.value());

  /** The precision this field rounds to. */
  protected abstract readonly digits: () => number;
  /** A currency to strip while parsing. */
  protected readonly currencyCode: () => string | undefined = () => undefined;
  /** Formatted for display when not editing. */
  protected abstract display(n: number): string;
  /** Before or after the number, and its text. */
  protected abstract readonly adornment: () => Adornment;
  /** For assistive tech: "Amount in Indian rupees." */
  protected abstract readonly hint: () => string;

  protected readonly shown = computed(() => {
    if (this.editing() || this.bad() !== null) return this.text();
    const v = this.current();
    return v === null || v === undefined ? "" : this.display(v);
  });
  protected readonly isInvalid = computed(() => this.bad() !== null || this.invalid());
  protected readonly hostClasses = computed(() =>
    cn(
      "zen-flex zen-h-zen-control zen-items-center zen-gap-1.5 zen-rounded-zen-md zen-border zen-border-solid zen-bg-zen-background zen-px-zen-control-x",
      "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
      this.isInvalid() ? "zen-border-zen-error" : "zen-border-zen-border",
      this.isDisabled() && "zen-cursor-not-allowed zen-opacity-50",
      this.userClass(),
    ),
  );

  private onChange: (v: number | null) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // A value set from outside while not editing clears a stale "invalid".
    // Not on the first run: only a CHANGE of value does it.
    let first = true;
    effect(() => {
      this.value();
      if (first) {
        first = false;
        return;
      }
      untracked(() => {
        if (!this.editing()) this.bad.set(null);
      });
    });
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    // Seeds the model itself, silently: emptying back to null must still emit.
    if (d !== undefined && d !== null && this.value() === null) seedModel(this.value, d);
  }

  private raw(): string {
    return editText(this.current(), { locale: this.loc(), precision: this.digits() });
  }

  private accept(n: number): boolean {
    const min = this.min();
    const max = this.max();
    return (this.allowNegative() || n >= 0) && (min === undefined || n >= min) && (max === undefined || n <= max);
  }

  /** Read what was typed: a number (set), nothing (cleared), or not a number (kept as typed, marked). */
  private commit(): void {
    const typed = this.text();
    const precision = this.digits();
    const parsed = parseNumber(typed, { locale: this.loc(), shorthand: this.shorthand(), currency: this.currencyCode() });
    if (parsed === "invalid" || (parsed !== null && !this.accept(roundTo(parsed, precision)))) {
      this.bad.set(typed);
      this.invalidInput.emit(typed);
      return;
    }
    this.bad.set(null);
    const next = parsed === null ? null : roundTo(parsed, precision);
    if (next !== this.current()) {
      this.current.set(next);
      this.value.set(next);
      this.onChange(next);
    }
  }

  protected onFocus(el: HTMLInputElement): void {
    if (this.bad() === null) this.text.set(this.raw());
    this.editing.set(true);
    // Select the raw digits once the focus render has put them in the input
    // (React's layout effect): selecting first loses it to the value write.
    afterNextRender(() => el.select(), { injector: this.injector });
  }
  protected onInput(v: string): void {
    this.text.set(v);
    this.bad.set(null);
  }
  protected onBlur(): void {
    this.editing.set(false);
    this.commit();
    this.touched.set(true);
    this.onTouched();
  }
  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === "Enter") this.commit();
    else if (e.key === "Escape" && (this.text() !== this.raw() || this.bad() !== null)) {
      e.preventDefault();
      this.bad.set(null);
      this.text.set(this.raw());
    }
  }

  /** Focus the field. */
  focus(): void {
    this.fieldRef().nativeElement.focus();
  }

  writeValue(v: unknown): void {
    const n = typeof v === "number" && Number.isFinite(v) ? v : null;
    this.current.set(n);
    this.value.set(n);
  }
  registerOnChange(fn: (v: number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

/** Both fields render the same DOM as React's NumberText. */
const TEMPLATE = `
  @if (adornment()?.before) {
    <span class="zen-shrink-0 zen-text-sm zen-text-zen-muted-fg" aria-hidden="true">{{ adornment()!.text }}</span>
  }
  <input
    #field
    type="text"
    inputmode="decimal"
    autocomplete="off"
    spellcheck="false"
    [attr.id]="id() ?? null"
    [attr.name]="name() || null"
    [value]="shown()"
    [attr.placeholder]="placeholder() ?? null"
    [disabled]="isDisabled()"
    [readOnly]="readOnly()"
    [attr.aria-label]="ariaLabel() ?? null"
    [attr.aria-labelledby]="ariaLabelledby() ?? null"
    [attr.aria-describedby]="hintId"
    [attr.aria-invalid]="isInvalid() ? 'true' : null"
    (focus)="onFocus(field)"
    (input)="onInput(field.value)"
    (blur)="onBlur()"
    (keydown)="onKeydown($event)"
    class="zen-min-w-0 zen-flex-1 zen-border-0 zen-bg-transparent zen-text-end zen-text-sm zen-tabular-nums zen-text-zen-foreground zen-outline-none placeholder:zen-text-zen-muted-fg"
  />
  @if (adornment() && !adornment()!.before) {
    <span class="zen-shrink-0 zen-text-sm zen-text-zen-muted-fg" aria-hidden="true">{{ adornment()!.text }}</span>
  }
  <span [id]="hintId" class="zen-sr-only">{{ hint() }}</span>
`;

/**
 * AmountField — the Angular port of React's `<AmountField>`: an amount in a
 * currency, ₹1,25,000.00 at rest and 125000 while you edit it, at the
 * currency's own precision.
 *
 *   <zen-amount-field currency="INR" [(value)]="rate" />
 *   <zen-amount-field [formControl]="rate" />   ·   <zen-amount-field [formField]="f.rate" />
 *
 * Type it the way clerks do: 125000, 1,25,000, 2.5L, 1.2Cr, 15k (shorthand on
 * by default). Text that is not one number in the locale, or is outside
 * min / max (or below zero, unless allowNegative), is kept as typed, marked
 * aria-invalid and emitted as `(invalidInput)` — never quietly changed into
 * something else. Esc undoes the typing. The value is a number, rounded half
 * away from zero to the precision (1.005 is 1.01). Formatting and parsing are
 * `@algorisys/zen-ui-core/number-format` (check:number-format), shared with
 * every binding.
 */
@Component({
  selector: "zen-amount-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(AmountField)],
  template: TEMPLATE,
})
export class AmountField extends NumberText {
  /** ISO 4217: "INR". Default: the LocaleProvider's. Without one, no symbol, two places. */
  readonly currency = input<string>();

  private readonly code = computed(() => this.currency() ?? this.ctx.currency());
  protected readonly digits = computed(() => {
    const c = this.code();
    return this.precision() ?? (c ? currencyPrecision(c) : 2);
  });
  protected override readonly currencyCode = () => this.code();
  protected readonly adornment = computed(() => {
    const c = this.code();
    return c ? currencyAdornment(c, this.loc()) : null;
  });
  protected readonly hint = computed(() => {
    const c = this.code();
    return `${c ? `${this.ctx.t("amountField.inCurrency", { currency: currencyName(c, this.loc()) })} ` : ""}${this.ctx.t("amountField.shorthand")}`;
  });
  protected display(n: number): string {
    const c = this.code();
    const locale = this.loc();
    const precision = this.digits();
    return c ? formatAmount(n, c, { locale, display: "none", precision }) : formatNumber(n, { locale, precision });
  }
}

/**
 * QuantityField — the Angular port of React's `<QuantityField>`: a quantity in
 * a unit, 1,250.500 Kg at rest and 1250.5 while editing, at the precision the
 * unit counts in (default 0). Same typing and validation as AmountField.
 *
 *   <zen-quantity-field unit="Kg" [precision]="3" [(value)]="qty" />
 */
@Component({
  selector: "zen-quantity-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(QuantityField)],
  template: TEMPLATE,
})
export class QuantityField extends NumberText {
  /** Shown after the number: "Kg", "Nos", "Ltr". */
  readonly unit = input<string>();

  protected readonly digits = computed(() => this.precision() ?? 0);
  protected readonly adornment = computed<Adornment>(() => {
    const u = this.unit();
    return u ? { text: u, before: false } : null;
  });
  protected readonly hint = computed(() => {
    const u = this.unit();
    return `${u ? `${this.ctx.t("quantityField.inUnit", { unit: u })} ` : ""}${this.ctx.t("quantityField.shorthand")}`;
  });
  protected display(n: number): string {
    return formatNumber(n, { locale: this.loc(), precision: this.digits() });
  }
}

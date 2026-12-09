import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  model,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { Input } from "../input/input";
import { Select, type SelectOption } from "../select/select";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { COUNTRY_CODES, COUNTRY_NAMES } from "./phone-input.constants";

export interface PhoneValue {
  /** Dial code with leading "+" (e.g. "+91"). */
  country: string;
  /** Local national number (no country prefix). */
  number: string;
}

/** One selectable country. */
type Country = { dialCode: string; name: string; iso?: string };

/**
 * Every named country that has a dial code. Built on first use, never at
 * import (the package is one module: a top-level loop ships in every app).
 *
 * COUNTRY_CODES already carries the "+" ("+93"). React, Solid and vanilla
 * prefix another one, so their default list reads "++93 — Afghanistan" and a
 * value of "+91" matches no option (measured on React's demo: the trigger is
 * blank). Here the code is taken as written.
 */
let allCountries: Country[] | undefined;
const defaultCountries = (): Country[] =>
  (allCountries ??= Object.entries(COUNTRY_NAMES)
    .map(([iso, name]) => {
      const dial = COUNTRY_CODES[iso] ?? "";
      return { dialCode: dial && !dial.startsWith("+") ? `+${dial}` : dial, name };
    })
    .filter((c) => c.dialCode));

/**
 * PhoneInput — the Angular port of React's `<PhoneInput>`: a composition of
 * the data-driven Select (dial code) and Input (national number), nothing
 * re-implemented.
 *
 *   <zen-phone-input [(value)]="phone" />          phone = signal({ country: "+91", number: "" })
 *   <zen-phone-input [formControl]="phone" />  ·  <zen-phone-input [formField]="f.phone" />
 *
 * As measured on React's: a flex row with an 8px gap, the country column 120px
 * wide beside a w-full number field (both shrink in a narrow box), a
 * `type="tel"` `inputmode="numeric"` field that keeps only digits, spaces and
 * hyphens, `disabled` on both children and `name` on the number. React's
 * forwarded ref to the number field is `focus()` here. With no value it shows
 * the first country and an empty number, as React's uncontrolled state does.
 */
@Component({
  selector: "zen-phone-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Select, Input],
  providers: [provideValueAccessor(PhoneInput)],
  host: {
    "[class]": "hostClasses()",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
  },
  template: `
    <div style="width: 120px">
      <zen-select [options]="options()" [value]="shown().country" [disabled]="isDisabled()" (change)="onCountry($event)" />
    </div>
    <input
      #field
      zenInput
      type="tel"
      inputmode="numeric"
      [attr.placeholder]="placeholderText()"
      [value]="shown().number"
      [disabled]="isDisabled()"
      [attr.name]="name() || null"
      (input)="onNumber($event)"
      (blur)="touched.set(true); onTouched()"
    />
  `,
})
export class PhoneInput implements OnInit, ControlValueAccessor, FormValueControl<PhoneValue | null> {
  /** Two-way: `[(value)]`. null shows the first country and an empty number. */
  readonly value = model<PhoneValue | null>(null);
  readonly defaultValue = input<PhoneValue>();
  /** Restrict the selectable list. Defaults to every country in COUNTRY_CODES. */
  readonly countries = input<Country[]>();
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Typed `string` (not optional): signal forms bind the field name into it. Lands on the number field. */
  readonly name = input<string>("");
  readonly userClass = input<string>("", { alias: "class" });

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly list = computed(() => this.countries() ?? defaultCountries());
  protected readonly options = computed<SelectOption[]>(() =>
    this.list().map((c) => ({ value: c.dialCode, label: `${c.dialCode} — ${c.name}` })),
  );
  protected readonly shown = computed<PhoneValue>(() => this.value() ?? { country: this.list()[0]?.dialCode ?? "+1", number: "" });
  protected readonly placeholderText = computed(() => this.placeholder() ?? this.locale.t("phoneInput.placeholder"));
  protected readonly hostClasses = computed(() => cn("zen-flex zen-items-stretch zen-gap-2", this.userClass()));

  private onChange: (v: PhoneValue | null) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled field once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value() === null) seedModel(this.value, d);
  }

  /** Focus the number field (React forwards its ref there). */
  focus(): void {
    this.field().nativeElement.focus();
  }

  private update(next: PhoneValue): void {
    this.value.set(next);
    this.onChange(next);
  }

  protected onCountry(country: string | null): void {
    if (country !== null) this.update({ ...this.shown(), country });
  }

  protected onNumber(e: Event): void {
    const el = e.target as HTMLInputElement;
    const number = el.value.replace(/[^\d\s-]/g, "");
    // React re-renders a controlled input with the cleaned text; when the
    // cleaned value equals the last one the binding does not change, so write it.
    el.value = number;
    this.update({ ...this.shown(), number });
  }

  writeValue(v: unknown): void {
    this.value.set(v && typeof v === "object" ? (v as PhoneValue) : null);
  }
  registerOnChange(fn: (v: PhoneValue | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

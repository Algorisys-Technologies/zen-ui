import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { formatAmount, formatNumber, formatPercent } from "@algorisys/zen-ui-core/number-format";
import { LocaleProvider } from "../components/locale/locale";
import { AmountField, QuantityField } from "../components/amount-field/amount-field";
import { Label } from "../components/label/label";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const LOCALES = [
  { value: "en-IN", label: "India", currency: "INR" },
  { value: "en-US", label: "US", currency: "USD" },
  { value: "de-DE", label: "Germany", currency: "EUR" },
  { value: "fr-FR", label: "France", currency: "EUR" },
  { value: "ja-JP", label: "Japan", currency: "JPY" },
  { value: "ar-EG", label: "Egypt", currency: "EGP" },
];

const CODE = {
  invoice: `<zen-locale-provider locale="en-IN" currency="INR">
  <zen-amount-field [(value)]="rate" aria-label="Rate" />
  <zen-quantity-field unit="Kg" [precision]="3" [(value)]="qty" aria-label="Quantity" />
  <zen-object-number [number]="total()" currency="INR" emphasized />
</zen-locale-provider>`,
  precision: `<zen-amount-field currency="INR" … />   <!-- 2 places -->
<zen-amount-field currency="JPY" … />   <!-- 0 -->
<zen-amount-field currency="KWD" … />   <!-- 3 -->`,
  formats: `<zen-object-number [number]="125000" currency="INR" />        <!-- 1,25,000.00 INR -->
<zen-object-number value="1,25,000.00" unit="INR" />          <!-- as before -->
formatAmount(125000, "INR", { locale: "en-IN" })           // ₹1,25,000.00
formatPercent(18, { locale: "de-DE" })                      // 18 %`,
};

/**
 * AmountField and QuantityField demo — the same sections and examples as
 * React's demos/amount-field.tsx.
 *
 * Stand-ins for components not yet ported to Angular: React's SegmentedButton
 * (the locale picker) is a radiogroup of zenButtons here, and ObjectNumber is
 * its markup written out (a number span plus a smaller unit span, the same
 * classes). Both go when those components land.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocaleProvider, AmountField, QuantityField, Label, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>AmountField and QuantityField</h1>
      <p class="lede">
        Amounts and quantities as people read and type them: raw digits while editing, formatted at rest, in the locale's
        grouping (1,00,000 in India, 1.000 in Germany) and the currency's own precision. LocaleProvider sets the locale and
        currency once; without it, nothing changes.
      </p>

      <section class="demo-section">
        <h2>1. An invoice line, in any locale</h2>
        <zen-code-example
          title="LocaleProvider sets the locale and currency once"
          description="Pick a country. Click into a field: the digits come back raw; leave it and they are formatted. Type 2.5L, 1.2Cr or 15k. Text that is not a number (or a negative amount) is kept and marked, never quietly changed."
          [code]="code.invoice"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <!-- Stand-in for SegmentedButton (not yet ported). -->
            <div role="radiogroup" aria-label="Locale" class="zen-inline-flex zen-flex-wrap zen-gap-1 zen-self-start">
              @for (l of locales; track l.value) {
                <button
                  zenButton
                  size="sm"
                  role="radio"
                  [variant]="loc() === l.value ? 'solid' : 'outline'"
                  [attr.aria-checked]="loc() === l.value"
                  (click)="loc.set(l.value)"
                >{{ l.label }}</button>
              }
            </div>
            <zen-locale-provider [locale]="loc()" [currency]="current().currency">
              <div class="zen-grid zen-max-w-3xl zen-grid-cols-1 zen-gap-4 md:zen-grid-cols-3">
                <div class="zen-flex zen-flex-col zen-gap-1.5">
                  <label zenLabel for="rate">Rate</label>
                  <zen-amount-field id="rate" [(value)]="rate" (valueChange)="rejected.set('')" (invalidInput)="rejected.set($event)" />
                </div>
                <div class="zen-flex zen-flex-col zen-gap-1.5">
                  <label zenLabel for="qty">Quantity</label>
                  <zen-quantity-field id="qty" unit="Kg" [precision]="3" [(value)]="qty" />
                </div>
                <div class="zen-flex zen-flex-col zen-gap-1.5">
                  <label zenLabel for="tax">GST %</label>
                  <zen-quantity-field id="tax" unit="%" [precision]="2" [max]="100" [(value)]="tax" />
                </div>
              </div>
              <div class="zen-flex zen-items-baseline zen-gap-3">
                <span class="zen-text-sm zen-text-zen-muted-fg">Line total</span>
                <!-- Stand-in for ObjectNumber (not yet ported): its markup, emphasized. -->
                <span class="zen-inline-flex zen-items-baseline zen-gap-1 zen-tabular-nums zen-text-lg zen-font-semibold" data-testid="total">
                  <span>{{ totalText() }}</span>
                  <span class="zen-text-xs zen-font-normal zen-opacity-80">{{ current().currency }}</span>
                </span>
              </div>
            </zen-locale-provider>
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
              Values: rate <span data-testid="rate-value">{{ str(rate()) }}</span>, quantity
              <span data-testid="qty-value">{{ str(qty()) }}</span>
              @if (rejected()) {
                · not read: <span data-testid="rejected">{{ rejected() }}</span>
              }
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Each currency's own precision</h2>
        <zen-code-example
          title="Rupees in paise, yen in whole yen, dinars in fils"
          description="The same field, three currencies: two places for INR, none for JPY, three for KWD. Rounding is half away from zero, in decimal (1.005 rounds to 1.01, where Math.round(1.005 * 100) / 100 gives 1)."
          [code]="code.precision"
        >
          <div class="zen-grid zen-max-w-3xl zen-grid-cols-1 zen-gap-4 md:zen-grid-cols-3">
            <div class="zen-flex zen-flex-col zen-gap-1.5">
              <label zenLabel for="inr">Rupees</label>
              <zen-amount-field id="inr" locale="en-IN" currency="INR" [(value)]="inr" />
            </div>
            <div class="zen-flex zen-flex-col zen-gap-1.5">
              <label zenLabel for="jpy">Yen</label>
              <zen-amount-field id="jpy" locale="ja-JP" currency="JPY" [(value)]="jpy" />
            </div>
            <div class="zen-flex zen-flex-col zen-gap-1.5">
              <label zenLabel for="kwd">Kuwaiti dinar</label>
              <zen-amount-field id="kwd" locale="en-US" currency="KWD" [(value)]="kwd" />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Formatting without a field</h2>
        <zen-code-example
          title="ObjectNumber formats a number; core's helpers format anywhere"
          description="ObjectNumber still shows a value you have formatted yourself (value=); give it number= instead and it formats it. The same helpers are in @algorisys/zen-ui-core/number-format for tables, totals and print."
          [code]="code.formats"
        >
          <dl class="zen-m-0 zen-grid zen-grid-cols-[auto_1fr] zen-gap-x-6 zen-gap-y-2 zen-text-sm" data-testid="formats">
            <dt class="zen-text-zen-muted-fg">ObjectNumber number=</dt>
            <dd class="zen-m-0">
              <span class="zen-inline-flex zen-items-baseline zen-gap-1 zen-tabular-nums zen-text-sm zen-font-medium">
                <span>{{ f.objectNumber }}</span><span class="zen-text-xs zen-font-normal zen-opacity-80">INR</span>
              </span>
            </dd>
            <dt class="zen-text-zen-muted-fg">ObjectNumber value= (unchanged)</dt>
            <dd class="zen-m-0">
              <span class="zen-inline-flex zen-items-baseline zen-gap-1 zen-tabular-nums zen-text-sm zen-font-medium">
                <span>1,25,000.00</span><span class="zen-text-xs zen-font-normal zen-opacity-80">INR</span>
              </span>
            </dd>
            <dt class="zen-text-zen-muted-fg">formatAmount, en-IN</dt>
            <dd class="zen-m-0 zen-tabular-nums">{{ f.inr }}</dd>
            <dt class="zen-text-zen-muted-fg">formatAmount, de-DE</dt>
            <dd class="zen-m-0 zen-tabular-nums">{{ f.eur }}</dd>
            <dt class="zen-text-zen-muted-fg">accounting negative</dt>
            <dd class="zen-m-0 zen-tabular-nums">{{ f.accounting }}</dd>
            <dt class="zen-text-zen-muted-fg">formatNumber, Devanagari digits</dt>
            <dd class="zen-m-0 zen-tabular-nums">{{ f.deva }}</dd>
            <dt class="zen-text-zen-muted-fg">formatPercent (takes 18, not 0.18)</dt>
            <dd class="zen-m-0 zen-tabular-nums">{{ f.percent }}</dd>
          </dl>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class AmountFieldDemo {
  protected readonly code = CODE;
  protected readonly locales = LOCALES;
  protected readonly loc = signal("en-IN");
  protected readonly current = computed(() => LOCALES.find((l) => l.value === this.loc())!);
  protected readonly rate = signal<number | null>(1250.5);
  protected readonly qty = signal<number | null>(12.5);
  protected readonly tax = signal<number | null>(18);
  protected readonly rejected = signal("");
  protected readonly total = computed(() => (this.rate() ?? 0) * (this.qty() ?? 0) * (1 + (this.tax() ?? 0) / 100));
  protected readonly totalText = computed(() => formatAmount(this.total(), this.current().currency, { locale: this.loc(), display: "none" }));
  protected readonly inr = signal<number | null>(1.005);
  protected readonly jpy = signal<number | null>(125000);
  protected readonly kwd = signal<number | null>(12.3456);
  protected readonly f = {
    objectNumber: formatAmount(125000, "INR", { locale: "en-IN", display: "none" }),
    inr: formatAmount(12345678.9, "INR", { locale: "en-IN" }),
    eur: formatAmount(12345678.9, "EUR", { locale: "de-DE" }),
    accounting: formatAmount(-1250, "USD", { locale: "en-US", accounting: true }),
    deva: formatNumber(1234567.5, { locale: "hi-IN-u-nu-deva", precision: 2 }),
    percent: formatPercent(18, { locale: "de-DE" }),
  };

  protected str(v: number | null): string {
    return String(v);
  }
}

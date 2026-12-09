import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NumberField } from "../components/number-field/number-field";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `qty = signal<number | null>(1);

<zen-number-field [(value)]="qty" [min]="0" [max]="10" />`,
  uncontrolled: `<zen-number-field [defaultValue]="5" [min]="0" [max]="20" />`,
  step: `<zen-number-field [defaultValue]="0" [min]="0" [max]="20" [step]="5" />`,
  decimal: `<zen-number-field [defaultValue]="0.5" [min]="0" [max]="1" [step]="0.1" />`,
  clamp: `<zen-number-field [defaultValue]="5" [min]="0" [max]="5" />`,
  disabled: `<zen-number-field [defaultValue]="3" disabled />`,
};

/**
 * NumberField demo — the same sections and examples as React's
 * demos/number-field.tsx. React's `value` + `onValueChange` is `[(value)]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NumberField, CodeExample],
  template: `
    <div class="demo-page">
      <h1>NumberField (new — shadcn-style)</h1>
      <p class="lede">
        Stepper input: number <code>&lt;input&gt;</code> with −/+ buttons. No Radix primitive yet (planned upstream);
        clamps to min/max, keyboard arrows on the input still work natively.
      </p>

      <section class="demo-section">
        <h2>1. Basic (controlled)</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.basic">
          <zen-number-field [(value)]="qty" [min]="0" [max]="10" />
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            qty: {{ qty() ?? "(empty)" }}
          </span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled</h2>
        <zen-code-example title="defaultValue" [code]="code.uncontrolled">
          <zen-number-field [defaultValue]="5" [min]="0" [max]="20" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Custom step</h2>
        <zen-code-example title="step=5 snaps to 0/5/10/15/20" [code]="code.step">
          <zen-number-field [defaultValue]="0" [min]="0" [max]="20" [step]="5" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Decimal step</h2>
        <zen-code-example title="step=0.1 for fractional values" [code]="code.decimal">
          <zen-number-field [defaultValue]="0.5" [min]="0" [max]="1" [step]="0.1" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Min / max clamping</h2>
        <zen-code-example title="−/+ disable at bounds; typing past max clamps back" [code]="code.clamp">
          <zen-number-field [defaultValue]="5" [min]="0" [max]="5" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled</h2>
        <zen-code-example title="disabled prop on the wrapper" [code]="code.disabled">
          <zen-number-field [defaultValue]="3" disabled />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class NumberFieldDemo {
  protected readonly code = CODE;
  protected readonly qty = signal<number | null>(1);
}

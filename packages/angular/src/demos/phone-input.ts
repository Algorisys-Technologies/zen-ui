import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { PhoneInput, type PhoneValue } from "../components/phone-input/phone-input";
import { CodeExample } from "./demo-helpers";

const RESTRICTED = [
  { dialCode: "+91", name: "India" },
  { dialCode: "+1", name: "United States" },
  { dialCode: "+44", name: "United Kingdom" },
];

const CODE = {
  basic: `phone = signal<PhoneValue | null>({ country: "+91", number: "" });

<zen-phone-input [(value)]="phone" />`,
  uncontrolled: `<zen-phone-input [defaultValue]="{ country: '+1', number: '555-0100' }" />`,
  restricted: `<zen-phone-input
  [countries]="[
    { dialCode: '+91', name: 'India' },
    { dialCode: '+1', name: 'United States' },
    { dialCode: '+44', name: 'United Kingdom' },
  ]"
/>`,
  disabled: `<zen-phone-input [defaultValue]="{ country: '+91', number: '9876543210' }" disabled />`,
};

/**
 * PhoneInput demo — the same sections and examples as React's
 * demos/phone-input.tsx. React's `value` + `onValueChange` pair is `[(value)]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PhoneInput, CodeExample],
  template: `
    <div class="demo-page">
      <h1>PhoneInput (new — composition)</h1>
      <p class="lede">
        Country dial-code <code>Select</code> + national-number <code>Input</code>. No god-component: the same building
        blocks you'd use anywhere else. <code>focus()</code> focuses the number input.
      </p>

      <section class="demo-section">
        <h2>1. Basic (controlled)</h2>
        <zen-code-example title="value = { country, number }" [code]="code.basic">
          <div style="width: 360px">
            <zen-phone-input [(value)]="phone" />
          </div>
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">{{ phone()?.country }} {{ phone()?.number || "(empty)" }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled</h2>
        <zen-code-example title="defaultValue" [code]="code.uncontrolled">
          <div style="width: 360px">
            <zen-phone-input [defaultValue]="{ country: '+1', number: '555-0100' }" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Restricted country list</h2>
        <zen-code-example title="Pass a custom countries input" [code]="code.restricted">
          <div style="width: 360px">
            <zen-phone-input [countries]="restricted" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="disabled applies to both children" [code]="code.disabled">
          <div style="width: 360px">
            <zen-phone-input [defaultValue]="{ country: '+91', number: '9876543210' }" disabled />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PhoneInputDemo {
  protected readonly code = CODE;
  protected readonly restricted = RESTRICTED;
  protected readonly phone = signal<PhoneValue | null>({ country: "+91", number: "" });
}

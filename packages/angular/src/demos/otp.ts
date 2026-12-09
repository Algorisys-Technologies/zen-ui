import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "../components/otp/otp";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `code = signal("");

<zen-input-otp [maxLength]="6" [(value)]="code">
  <zen-input-otp-group>
    <input zenInputOTPSlot [index]="0" />
    <input zenInputOTPSlot [index]="1" />
    <input zenInputOTPSlot [index]="2" />
    <input zenInputOTPSlot [index]="3" />
    <input zenInputOTPSlot [index]="4" />
    <input zenInputOTPSlot [index]="5" />
  </zen-input-otp-group>
</zen-input-otp>`,
  grouped: `<zen-input-otp [maxLength]="6">
  <zen-input-otp-group>
    <input zenInputOTPSlot [index]="0" />
    <input zenInputOTPSlot [index]="1" />
    <input zenInputOTPSlot [index]="2" />
  </zen-input-otp-group>
  <zen-input-otp-separator />
  <zen-input-otp-group>
    <input zenInputOTPSlot [index]="3" />
    <input zenInputOTPSlot [index]="4" />
    <input zenInputOTPSlot [index]="5" />
  </zen-input-otp-group>
</zen-input-otp>`,
  pin: `<zen-input-otp [maxLength]="4">
  <zen-input-otp-group>
    <input zenInputOTPSlot [index]="0" />
    <input zenInputOTPSlot [index]="1" />
    <input zenInputOTPSlot [index]="2" />
    <input zenInputOTPSlot [index]="3" />
  </zen-input-otp-group>
</zen-input-otp>`,
  disabled: `<zen-input-otp [maxLength]="4" disabled value="1234">…</zen-input-otp>`,
  complete: `<zen-input-otp
  [maxLength]="6"
  (complete)="verify($event)"
>
  ...
</zen-input-otp>

verify(value: string) {
  alert("Verifying " + value);
}`,
};

/** InputOTP demo — the same sections and examples as React's demos/otp.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator, CodeExample],
  template: `
    <div class="demo-page">
      <h1>InputOTP</h1>
      <p class="lede">
        One-time-code input — one <code>&lt;input&gt;</code> per digit, zero dependencies. Handles paste, keyboard nav,
        mobile autocomplete (<code>one-time-code</code>), and backspace-across-slots. Themed via <code>--zen-*</code>.
      </p>

      <section class="demo-section">
        <h2>1. 6-digit OTP</h2>
        <zen-code-example title="Basic 6-slot OTP, controlled" [code]="code.basic">
          <div style="display: flex; flex-direction: column; gap: 8px; align-items: flex-start">
            <zen-input-otp [maxLength]="6" [(value)]="otp">
              <zen-input-otp-group>
                <input zenInputOTPSlot [index]="0" />
                <input zenInputOTPSlot [index]="1" />
                <input zenInputOTPSlot [index]="2" />
                <input zenInputOTPSlot [index]="3" />
                <input zenInputOTPSlot [index]="4" />
                <input zenInputOTPSlot [index]="5" />
              </zen-input-otp-group>
            </zen-input-otp>
            <span style="font-size: 0.8125rem; color: var(--zen-color-muted-fg)">value: "{{ otp() }}"</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Grouped with separator</h2>
        <zen-code-example title="Two 3-slot groups divided by a separator (like 123-456)" [code]="code.grouped">
          <zen-input-otp [maxLength]="6">
            <zen-input-otp-group>
              <input zenInputOTPSlot [index]="0" />
              <input zenInputOTPSlot [index]="1" />
              <input zenInputOTPSlot [index]="2" />
            </zen-input-otp-group>
            <zen-input-otp-separator />
            <zen-input-otp-group>
              <input zenInputOTPSlot [index]="3" />
              <input zenInputOTPSlot [index]="4" />
              <input zenInputOTPSlot [index]="5" />
            </zen-input-otp-group>
          </zen-input-otp>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. 4-digit PIN</h2>
        <zen-code-example title="Any length" [code]="code.pin">
          <zen-input-otp [maxLength]="4">
            <zen-input-otp-group>
              <input zenInputOTPSlot [index]="0" />
              <input zenInputOTPSlot [index]="1" />
              <input zenInputOTPSlot [index]="2" />
              <input zenInputOTPSlot [index]="3" />
            </zen-input-otp-group>
          </zen-input-otp>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="disabled prop disables the whole input" [code]="code.disabled">
          <zen-input-otp [maxLength]="4" disabled value="1234">
            <zen-input-otp-group>
              <input zenInputOTPSlot [index]="0" />
              <input zenInputOTPSlot [index]="1" />
              <input zenInputOTPSlot [index]="2" />
              <input zenInputOTPSlot [index]="3" />
            </zen-input-otp-group>
          </zen-input-otp>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Auto-submit on complete</h2>
        <zen-code-example title="(complete) fires when all slots are filled" [code]="code.complete">
          <zen-input-otp [maxLength]="6" (complete)="verify($event)">
            <zen-input-otp-group>
              <input zenInputOTPSlot [index]="0" />
              <input zenInputOTPSlot [index]="1" />
              <input zenInputOTPSlot [index]="2" />
              <input zenInputOTPSlot [index]="3" />
              <input zenInputOTPSlot [index]="4" />
              <input zenInputOTPSlot [index]="5" />
            </zen-input-otp-group>
          </zen-input-otp>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class OTPDemo {
  protected readonly code = CODE;
  protected readonly otp = signal("");

  protected verify(value: string): void {
    alert(`Verifying ${value}`);
  }
}

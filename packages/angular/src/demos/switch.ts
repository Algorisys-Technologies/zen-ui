import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Switch } from "../components/switch/switch";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `enabled = signal(false);

<button zenSwitch [(checked)]="enabled"></button>`,
  uncontrolled: `<button zenSwitch defaultChecked></button>`,
  sizes: `<button zenSwitch size="sm" defaultChecked></button>
<button zenSwitch size="md" defaultChecked></button>
<button zenSwitch size="lg" defaultChecked></button>`,
  label: `<label style="display: inline-flex; align-items: center; gap: 8px">
  <button zenSwitch [(checked)]="autosave"></button>
  <span>Autosave drafts</span>
</label>`,
  disabled: `<button zenSwitch disabled></button>
<button zenSwitch disabled defaultChecked></button>`,
  custom: `<button zenSwitch
  defaultChecked
  class="data-[state=checked]:bg-zen-success"
></button>
<button zenSwitch
  defaultChecked
  class="data-[state=checked]:bg-zen-error"
></button>`,
  form: `<form (submit)="submit($event)">
  <label style="display: inline-flex; align-items: center; gap: 8px">
    <button zenSwitch name="notifications" value="on" defaultChecked></button>
    <span>Email notifications</span>
  </label>
  <button type="submit">Submit</button>
</form>

submit(e: SubmitEvent) {
  e.preventDefault();
  const fd = new FormData(e.target as HTMLFormElement);
  alert("notifications = " + fd.get("notifications"));
}`,
};

/**
 * Switch demo — the same sections and examples as React's demos/switch.tsx.
 * React's `checked` + `onCheckedChange` pair is `[(checked)]` here.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Switch, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Switch</h1>
      <p class="lede">
        Boolean toggle on the native <code>&lt;button role="switch"&gt;</code>, the same DOM as Radix's. Controlled
        (<code>[(checked)]</code>, reactive forms, signal forms) or uncontrolled, keyboard (space &amp; enter), ARIA
        (<code>role="switch"</code>, <code>aria-checked</code>), and form submission via <code>name</code>/<code>value</code>.
      </p>

      <section class="demo-section">
        <h2>1. Basic (controlled)</h2>
        <zen-code-example title="[(checked)] — or [formControl] / [formField]" [code]="code.basic">
          <button zenSwitch aria-label="Enabled" [(checked)]="enabled"></button>
          <span style="margin-left: 0.75rem; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            {{ enabled() ? "On" : "Off" }}
          </span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled with defaultChecked</h2>
        <zen-code-example title="Internal state" [code]="code.uncontrolled">
          <button zenSwitch defaultChecked aria-label="Uncontrolled"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="sm · md · lg" [code]="code.sizes">
          <button zenSwitch size="sm" defaultChecked aria-label="Small"></button>
          <button zenSwitch size="md" defaultChecked aria-label="Medium"></button>
          <button zenSwitch size="lg" defaultChecked aria-label="Large"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With label</h2>
        <zen-code-example
          title="Use a native <label> for proper a11y"
          description="The switch is a keyboard-focusable button; pairing it with a label gives click-to-toggle behaviour and screen-reader text."
          [code]="code.label"
        >
          <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.875rem">
            <button zenSwitch [(checked)]="autosave"></button>
            <span>Autosave drafts</span>
          </label>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled</h2>
        <zen-code-example title="disabled input" [code]="code.disabled">
          <button zenSwitch disabled aria-label="Disabled"></button>
          <button zenSwitch disabled defaultChecked aria-label="Disabled, on"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Custom colors via class</h2>
        <zen-code-example title="Override token defaults with utility classes" [code]="code.custom">
          <button zenSwitch defaultChecked aria-label="Success" class="data-[state=checked]:zen-bg-zen-success"></button>
          <button zenSwitch defaultChecked aria-label="Error" class="data-[state=checked]:zen-bg-zen-error"></button>
          <button zenSwitch defaultChecked aria-label="Warning" class="data-[state=checked]:zen-bg-zen-warning"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Form submission</h2>
        <zen-code-example
          title="name + value lets Switch participate in a native form"
          description="The switch renders a hidden input while it is on, so the form submission includes its state."
          [code]="code.form"
        >
          <form (submit)="submit($event)" style="display: inline-flex; align-items: center; gap: 0.75rem">
            <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.875rem">
              <button zenSwitch name="notifications" value="on" defaultChecked></button>
              <span>Email notifications</span>
            </label>
            <button
              type="submit"
              style="padding: 0.375rem 0.75rem; background: var(--zen-color-primary); color: white; border: 0; border-radius: 6px; cursor: pointer; font-size: 0.8125rem"
            >
              Submit
            </button>
          </form>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SwitchDemo {
  protected readonly code = CODE;
  protected readonly enabled = signal(false);
  protected readonly autosave = signal(true);

  protected submit(e: SubmitEvent): void {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    alert(`notifications = ${fd.get("notifications") || "(unchecked)"}`);
  }
}

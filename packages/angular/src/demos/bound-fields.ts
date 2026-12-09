import { ChangeDetectionStrategy, Component } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { Form } from "../components/form-builder/form";
import {
  BoundCheckbox,
  BoundInput,
  BoundRadioGroup,
  BoundSelect,
  BoundSlider,
  BoundSwitch,
  BoundTextarea,
} from "../components/form-builder/bound-fields";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = `<form zenForm [formGroup]="settings" (ngSubmit)="submit()">
  <zen-bound-input        name="email"         label="Email" required [rules]="{ required: 'Required' }" />
  <zen-bound-select       name="plan"          label="Plan"  [options]="planOptions" />
  <zen-bound-radio-group  name="priority"      label="Priority" [options]="priorityOpts" orientation="horizontal" />
  <zen-bound-slider       name="volume"        label="Volume" [min]="0" [max]="100" />
  <zen-bound-textarea     name="bio"           label="Bio" />
  <zen-bound-switch       name="notifications" label="Email notifications" />
  <zen-bound-checkbox     name="newsletter"    label="Subscribe to newsletter" />
  <zen-bound-checkbox     name="agree"         label="I agree to the terms" [rules]="{ required: 'Required' }" />
  <button zenButton type="submit">Submit</button>
</form>`;

const IDIOMS = `<!-- Bound* — config-driven, dense, fastest to write -->
<zen-bound-input name="email" label="Email" required />

<!-- Compound (FormField + zenFormControl) — when you want custom layout / per-field markup -->
<zen-form-field name="email">
  <zen-form-item>
    <label zenFormLabel>Email</label>
    <input zenInput zenFormControl type="email" formControlName="email" />
    <zen-form-message />
  </zen-form-item>
</zen-form-field>

Both read the same [formGroup] (or a signal-forms [field]); mix freely in the same form.`;

/**
 * Bound* fields demo — React's demos/bound-fields.tsx section for section.
 * React's Zod schema becomes `rules` (react-hook-form's RegisterOptions shape,
 * which the Bound* fields turn into validators on the FormGroup's controls).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    Form,
    BoundInput,
    BoundTextarea,
    BoundSelect,
    BoundCheckbox,
    BoundSwitch,
    BoundRadioGroup,
    BoundSlider,
    Button,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>Bound* fields (config-driven shortcut)</h1>
      <p class="lede">
        Thin adapters over the compound Form primitives that find their control by <code>name</code> in the surrounding
        <code>[formGroup]</code> and render label + control + error in one shot. Same Angular forms underneath as
        <code>&lt;zen-form-field&gt;</code>; less boilerplate per field. Useful when your form is generated from a JSON /
        config schema.
      </p>

      <section class="demo-section">
        <h2>1. Every Bound* field in one form</h2>
        <zen-code-example
          title="Pass name, label, rules — no per-field wiring"
          description="Each Bound* reads its control and state from the surrounding [formGroup]; rules become validators on that control. Compose with the existing Form / FormField primitives if you need fully custom layout."
          [code]="code"
        >
          <form zenForm [formGroup]="settings" (ngSubmit)="onSubmit()" style="display: grid; gap: 1rem; max-width: 520px">
            <zen-bound-input
              name="email"
              label="Email"
              required
              placeholder="you@algorisys.com"
              description="We'll never share it."
              [rules]="emailRules"
            />
            <zen-bound-select name="plan" label="Plan" [options]="plans" />
            <zen-bound-radio-group name="priority" label="Priority" orientation="horizontal" [options]="priorities" />
            <zen-bound-slider name="volume" label="Notification volume" [min]="0" [max]="100" />
            <zen-bound-textarea name="bio" label="Bio" [rows]="3" description="160 characters max." [rules]="bioRules" />
            <zen-bound-switch name="notifications" label="Email notifications" description="Send a Monday summary." />
            <zen-bound-checkbox name="newsletter" label="Subscribe to the Algorisys newsletter" />
            <zen-bound-checkbox name="agree" label="I agree to the terms" [rules]="agreeRules" />
            <div style="display: flex; gap: 8px">
              <button zenButton type="submit">Submit</button>
              <button zenButton type="button" variant="outline" color="neutral" (click)="reset()">Reset</button>
            </div>
          </form>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. When to use Bound* vs the compound API</h2>
        <zen-code-example title="Two valid idioms — pick what fits the call site" [code]="idioms">
          <p style="color: var(--zen-color-muted-fg); font-size: 0.8125rem; margin: 0">See the code snippet for the rundown.</p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class BoundFieldsDemo {
  protected readonly code = CODE;
  protected readonly idioms = IDIOMS;
  protected readonly emailRules = {
    required: "Enter a valid email",
    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" },
  };
  protected readonly bioRules = { maxLength: { value: 160, message: "Keep it under 160 characters" } };
  protected readonly agreeRules = { validate: (v: unknown) => v === true || "You must accept the terms" };
  protected readonly plans = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
    { value: "team", label: "Team" },
  ];
  protected readonly priorities = [
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
  ];
  private readonly initial = {
    email: "",
    bio: "",
    plan: "free",
    priority: "medium",
    volume: [50],
    notifications: true,
    newsletter: false,
    agree: false,
  };
  protected readonly settings = new FormGroup({
    email: new FormControl(this.initial.email),
    bio: new FormControl(this.initial.bio),
    plan: new FormControl<string | null>(this.initial.plan),
    priority: new FormControl(this.initial.priority),
    volume: new FormControl(this.initial.volume),
    notifications: new FormControl(this.initial.notifications),
    newsletter: new FormControl(this.initial.newsletter),
    agree: new FormControl(this.initial.agree),
  });

  protected onSubmit(): void {
    if (this.settings.invalid) return;
    alert(JSON.stringify(this.settings.getRawValue(), null, 2));
  }

  protected reset(): void {
    this.settings.reset(this.initial);
  }
}

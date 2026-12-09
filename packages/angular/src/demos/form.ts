import { ChangeDetectionStrategy, Component } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormControl as NgFormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form-builder/form";
import { Input } from "../components/input/input";
import { Textarea } from "../components/textarea/textarea";
import { Checkbox } from "../components/checkbox/checkbox";
import { Switch } from "../components/switch/switch";
import { Select } from "../components/select/select";
import { RadioGroup, RadioGroupItem } from "../components/radio-group/radio-group";
import { Slider } from "../components/slider/slider";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = `profile = new FormGroup({
  email: new FormControl("", [Validators.required, Validators.email]),
  plan: new FormControl("free"),
  agree: new FormControl(false, Validators.requiredTrue),
  // …
});

<form zenForm [formGroup]="profile" (ngSubmit)="submit()">
  <zen-form-field name="email" [messages]="{ email: 'Enter a valid email' }">
    <zen-form-item>
      <label zenFormLabel>Email</label>
      <input zenInput zenFormControl type="email" formControlName="email" />
      <p zenFormDescription>We'll never share it.</p>
      <zen-form-message />
    </zen-form-item>
  </zen-form-field>
  <!-- …same shape for every other field… -->
  <button zenButton type="submit">Submit</button>
</form>

<!-- signal forms: <zen-form-field [field]="f.email"> and [formField]="f.email" on the control -->`;

const NOTES = `Form primitives + Angular forms →

- <label zenFormLabel>    gets the right for= via DI (no manual id)
- zenFormControl          puts id, aria-describedby and aria-invalid on the
                          control — on Select / Checkbox / RadioGroup, on the
                          element inside that really is the control
- <p zenFormDescription>  is auto-linked via aria-describedby
- <zen-form-message>      renders the field's validation message once the
                          field is touched or the form submitted, and joins
                          aria-describedby; hidden when there is none

A validator's error value that is a string (or has a string message, as
signal forms' errors do) IS the message. Angular's built-ins carry none
({ required: true }): give their words with [messages]="{ required: '…' }".
Reactive forms or signal forms — the primitives read either.`;

/**
 * Form demo — React's demos/form.tsx section for section. React validates
 * with react-hook-form + Zod; here the same schema is a FormGroup with
 * Angular validators, and the Zod messages are the FormFields' [messages].
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    Form,
    FormField,
    FormItem,
    FormLabel,
    FormControl,
    FormDescription,
    FormMessage,
    Input,
    Textarea,
    Checkbox,
    Switch,
    Select,
    RadioGroup,
    RadioGroupItem,
    Slider,
    Button,
    CodeExample,
  ],
  styles: `
    .choice { display: inline-flex; align-items: center; gap: 6px; font-size: 0.8125rem; }
  `,
  template: `
    <div class="demo-page">
      <h1>Form (shadcn pattern on Angular forms)</h1>
      <p class="lede">
        Validation stays where Angular keeps it — a <code>FormGroup</code> (reactive forms) or <code>form()</code> (signal
        forms). The <code>Form*</code> primitives wire labels, descriptions, and error messages to the right input via
        <code>id</code> / <code>aria-describedby</code> / <code>aria-invalid</code> automatically — no hand-wiring per
        field.
      </p>

      <section class="demo-section">
        <h2>1. Composing every primitive</h2>
        <zen-code-example
          title="Single form, every new component, with validation"
          description="Submit with invalid values to see field-level errors. The submit shows the validated values."
          [code]="code"
        >
          <form
            zenForm
            [formGroup]="profile"
            (ngSubmit)="onSubmit()"
            style="display: grid; gap: 1rem; width: 100%; max-width: 520px"
          >
            <zen-form-field name="email" [messages]="{ required: 'Enter a valid email', email: 'Enter a valid email' }">
              <zen-form-item>
                <label zenFormLabel>Email</label>
                <input zenInput zenFormControl type="email" placeholder="you@algorisys.com" formControlName="email" />
                <p zenFormDescription>We'll never share it.</p>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="fullName" [messages]="{ required: nameMessage, minlength: nameMessage }">
              <zen-form-item>
                <label zenFormLabel>Full name</label>
                <input zenInput zenFormControl placeholder="Jane Doe" formControlName="fullName" />
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="plan">
              <zen-form-item>
                <label zenFormLabel>Plan</label>
                <zen-select zenFormControl [options]="plans" formControlName="plan" />
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="priority">
              <zen-form-item>
                <label zenFormLabel>Priority</label>
                <zen-radio-group zenFormControl formControlName="priority" style="display: flex; flex-direction: row; gap: 0.75rem">
                  @for (v of priorities; track v) {
                    <label class="choice">
                      <zen-radio-group-item [value]="v" />
                      <span style="text-transform: capitalize">{{ v }}</span>
                    </label>
                  }
                </zen-radio-group>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="volume">
              <zen-form-item>
                <label zenFormLabel>Notification volume</label>
                <zen-slider zenFormControl formControlName="volume" [min]="0" [max]="100" [step]="1" />
                <p zenFormDescription>Current: {{ volume()?.[0] }}</p>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="bio" [messages]="{ maxlength: 'Keep it under 120 characters' }">
              <zen-form-item>
                <label zenFormLabel>Bio</label>
                <textarea zenTextarea zenFormControl rows="3" maxlength="120" formControlName="bio"></textarea>
                <p zenFormDescription>{{ bio()?.length ?? 0 }} / 120</p>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="notifications">
              <zen-form-item style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
                <div>
                  <label zenFormLabel>Email notifications</label>
                  <p zenFormDescription>Send a summary every Monday morning.</p>
                </div>
                <button zenSwitch zenFormControl formControlName="notifications"></button>
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="newsletter">
              <zen-form-item style="display: flex; align-items: center; gap: 8px">
                <button zenCheckbox zenFormControl formControlName="newsletter"></button>
                <label zenFormLabel style="margin: 0">Subscribe to the Algorisys newsletter</label>
              </zen-form-item>
            </zen-form-field>

            <zen-form-field name="agree" [messages]="{ required: 'You must accept the terms' }">
              <zen-form-item>
                <div style="display: flex; align-items: center; gap: 8px">
                  <button zenCheckbox zenFormControl formControlName="agree"></button>
                  <label zenFormLabel style="margin: 0">I agree to the terms of service</label>
                </div>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>

            <div style="display: flex; gap: 8px; margin-top: 4px">
              <button zenButton type="submit">Submit</button>
              <button zenButton type="button" variant="outline" color="neutral" (click)="reset()">Reset</button>
            </div>
          </form>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Notes</h2>
        <zen-code-example title="What the Form primitives give you for free" [code]="notes">
          <p style="color: var(--zen-color-muted-fg); margin: 0; font-size: 0.8125rem">See the code snippet for the rundown.</p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class FormDemo {
  protected readonly code = CODE;
  protected readonly notes = NOTES;
  protected readonly nameMessage = "Name must be at least 2 characters";
  protected readonly priorities = ["low", "medium", "high"] as const;
  protected readonly plans = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
    { value: "team", label: "Team" },
  ];
  private readonly initial = {
    email: "",
    fullName: "",
    plan: "free",
    priority: "medium",
    bio: "",
    newsletter: false,
    notifications: true,
    volume: [50],
    agree: false,
  };
  protected readonly profile = new FormGroup({
    email: new NgFormControl(this.initial.email, [Validators.required, Validators.email]),
    fullName: new NgFormControl(this.initial.fullName, [Validators.required, Validators.minLength(2)]),
    plan: new NgFormControl<string | null>(this.initial.plan, Validators.required),
    priority: new NgFormControl(this.initial.priority, Validators.required),
    bio: new NgFormControl(this.initial.bio, Validators.maxLength(120)),
    newsletter: new NgFormControl(this.initial.newsletter),
    notifications: new NgFormControl(this.initial.notifications),
    volume: new NgFormControl(this.initial.volume),
    agree: new NgFormControl(this.initial.agree, Validators.requiredTrue),
  });
  protected readonly volume = toSignal(this.profile.controls.volume.valueChanges, { initialValue: this.initial.volume });
  protected readonly bio = toSignal(this.profile.controls.bio.valueChanges, { initialValue: this.initial.bio });

  protected onSubmit(): void {
    if (this.profile.invalid) return;
    alert(JSON.stringify(this.profile.getRawValue(), null, 2));
  }

  protected reset(): void {
    this.profile.reset(this.initial);
  }
}

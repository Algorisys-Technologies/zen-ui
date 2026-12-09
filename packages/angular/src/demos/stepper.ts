import { ChangeDetectionStrategy, Component, input, signal } from "@angular/core";
import { FormControl as NgFormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import {
  Stepper,
  StepperList,
  StepperNavigation,
  StepperPanel,
  injectStepper,
  type StepperStep,
} from "../components/stepper/stepper";
import { Input } from "../components/input/input";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../components/form-builder/form";
import { Checkbox } from "../components/checkbox/checkbox";
import { Select, type SelectOption } from "../components/select/select";
import { Alert, AlertDescription, AlertTitle } from "../components/alert/alert";
import { CodeExample } from "./demo-helpers";

const STEPS: StepperStep[] = [
  { value: "basic", label: "Basics", description: "Name + email" },
  { value: "address", label: "Address", description: "Where you live" },
  { value: "identity", label: "Identity", description: "Government ID" },
  { value: "review", label: "Review", description: "Confirm and submit" },
];

const COUNTRIES: SelectOption[] = [
  { value: "IN", label: "India" },
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
];

const ID_TYPES: SelectOption[] = [
  { value: "passport", label: "Passport" },
  { value: "drivers_license", label: "Driver's license" },
  { value: "national_id", label: "National ID" },
];

/** "Step N of M", from injectStepper() — React's useStepper() caption. */
@Component({
  selector: "zen-demo-step-caption",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="zen-text-xs zen-text-zen-muted-fg zen-mt-3">Step {{ stepper.currentIndex() + 1 }} of {{ stepper.steps().length }}</p>`,
})
class StepCaption {
  protected readonly stepper = injectStepper();
}

/**
 * The onboarding flow. React's demo composes react-hook-form + zod with its
 * Form parts; here the same Form parts sit on Angular's reactive forms, and
 * Zod's messages are each FormField's [messages].
 */
@Component({
  selector: "zen-demo-onboarding",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    Stepper,
    StepperList,
    StepperPanel,
    StepperNavigation,
    StepCaption,
    Input,
    Checkbox,
    Select,
    FormField,
    FormItem,
    FormLabel,
    FormControl,
    FormDescription,
    FormMessage,
    Alert,
    AlertTitle,
    AlertDescription,
  ],
  host: { style: "display: block; width: 100%" },
  template: `
    <!-- React wraps no <form> (its Form is a context provider): [formGroup] on a div. -->
    <div [formGroup]="form">
      <zen-stepper [steps]="steps" [(value)]="step" [orientation]="orientation()">
        <ol zenStepperList></ol>

        <zen-stepper-panel value="basic">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Basic info</h3>
          <div class="zen-grid zen-gap-4">
            <zen-form-field name="name" [messages]="messages.name">
              <zen-form-item>
                <label zenFormLabel>Full name</label>
                <input zenInput zenFormControl placeholder="Ada Lovelace" formControlName="name" />
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>
            <zen-form-field name="email" [messages]="messages.email">
              <zen-form-item>
                <label zenFormLabel>Email</label>
                <input zenInput zenFormControl type="email" placeholder="you@algorisys.com" formControlName="email" />
                <p zenFormDescription>We'll send your account verification here.</p>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>
          </div>
          <zen-stepper-navigation [onBeforeNext]="checks.basic" />
          <zen-demo-step-caption />
        </zen-stepper-panel>

        <zen-stepper-panel value="address">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Address</h3>
          <div class="zen-grid zen-gap-4">
            <zen-form-field name="street" [messages]="messages.street">
              <zen-form-item>
                <label zenFormLabel>Street</label>
                <input zenInput zenFormControl placeholder="221B Baker Street" formControlName="street" />
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>
            <div class="zen-grid zen-grid-cols-2 zen-gap-4">
              <zen-form-field name="city" [messages]="messages.city">
                <zen-form-item>
                  <label zenFormLabel>City</label>
                  <input zenInput zenFormControl placeholder="Mumbai" formControlName="city" />
                  <zen-form-message />
                </zen-form-item>
              </zen-form-field>
              <zen-form-field name="country" [messages]="messages.country">
                <zen-form-item>
                  <label zenFormLabel>Country</label>
                  <zen-select zenFormControl placeholder="Pick one" [options]="countries" formControlName="country" />
                  <zen-form-message />
                </zen-form-item>
              </zen-form-field>
            </div>
          </div>
          <zen-stepper-navigation [onBeforeNext]="checks.address" />
        </zen-stepper-panel>

        <zen-stepper-panel value="identity">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Government ID</h3>
          <div class="zen-grid zen-gap-4">
            <zen-form-field name="idType" [messages]="messages.idType">
              <zen-form-item>
                <label zenFormLabel>ID type</label>
                <zen-select zenFormControl placeholder="Pick one" [options]="idTypes" formControlName="idType" />
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>
            <zen-form-field name="idNumber" [messages]="messages.idNumber">
              <zen-form-item>
                <label zenFormLabel>ID number</label>
                <input zenInput zenFormControl placeholder="A1234567" formControlName="idNumber" />
                <p zenFormDescription>Stored only after you submit on the final step.</p>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>
          </div>
          <zen-stepper-navigation [onBeforeNext]="checks.identity" />
        </zen-stepper-panel>

        <zen-stepper-panel value="review">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Review and submit</h3>
          @if (submitted()) {
            <zen-alert color="success">
              <zen-alert-title>Submitted</zen-alert-title>
              <zen-alert-description>Your onboarding has been submitted. We'll email you when the review is complete.</zen-alert-description>
            </zen-alert>
          } @else {
            <dl class="zen-grid zen-grid-cols-2 zen-gap-x-6 zen-gap-y-2 zen-text-sm zen-border zen-border-zen-border zen-rounded-zen-md zen-p-4">
              <dt class="zen-text-zen-muted-fg">Name</dt>
              <dd>{{ form.value.name || "—" }}</dd>
              <dt class="zen-text-zen-muted-fg">Email</dt>
              <dd>{{ form.value.email || "—" }}</dd>
              <dt class="zen-text-zen-muted-fg">Address</dt>
              <dd>{{ form.value.street || "—" }}{{ form.value.city ? ", " + form.value.city : "" }}{{ form.value.country ? ", " + form.value.country : "" }}</dd>
              <dt class="zen-text-zen-muted-fg">ID</dt>
              <dd>{{ form.value.idType ? form.value.idType + " · " + (form.value.idNumber || "—") : "—" }}</dd>
            </dl>
            <zen-form-field name="agree" [messages]="messages.agree">
              <zen-form-item style="display: flex; align-items: center; gap: 8px; margin-top: 16px">
                <button zenCheckbox zenFormControl formControlName="agree"></button>
                <label zenFormLabel style="margin: 0">I confirm the details above are accurate.</label>
                <zen-form-message />
              </zen-form-item>
            </zen-form-field>
          }
          <zen-stepper-navigation
            [submitLabel]="submitted() ? 'Submitted ✓' : 'Submit application'"
            [onBeforeNext]="checks.review"
            [onSubmit]="submit"
          />
        </zen-stepper-panel>
      </zen-stepper>
    </div>
  `,
})
class Onboarding {
  readonly orientation = input<"horizontal" | "vertical">("horizontal");
  protected readonly steps = STEPS;
  protected readonly countries = COUNTRIES;
  protected readonly idTypes = ID_TYPES;
  protected readonly step = signal<string | undefined>("basic");
  protected readonly submitted = signal(false);

  protected readonly form = new FormGroup({
    name: new NgFormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    email: new NgFormControl("", { nonNullable: true, validators: [Validators.required, Validators.email] }),
    street: new NgFormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    city: new NgFormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    country: new NgFormControl<string | null>(null, { validators: [Validators.required] }),
    idType: new NgFormControl<string | null>(null, { validators: [Validators.required] }),
    idNumber: new NgFormControl("", {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(4), Validators.maxLength(40)],
    }),
    agree: new NgFormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
  });

  /** Zod's messages from React's schema, keyed by the Angular validator that fails. */
  protected readonly messages = {
    name: { required: "Name is required", minlength: "Name is required" },
    email: { required: "Enter a valid email", email: "Enter a valid email" },
    street: { required: "Street is required", minlength: "Street is required" },
    city: { required: "City is required", minlength: "City is required" },
    country: { required: "Pick a country" },
    idType: { required: "Invalid input" },
    idNumber: { required: "ID number must be at least 4 characters", minlength: "ID number must be at least 4 characters", maxlength: "Too long" },
    agree: { required: "You must accept to continue" },
  };

  /** React's `form.trigger([...])`: mark the step's fields touched, and pass only if they are valid. */
  protected validate(...names: (keyof Onboarding["form"]["controls"])[]): () => boolean {
    return () => {
      for (const n of names) this.form.controls[n].markAsTouched();
      return names.every((n) => this.form.controls[n].valid);
    };
  }

  /** One gate per step, made once (a new function per change detection would re-set the input every time). */
  protected readonly checks = {
    basic: this.validate("name", "email"),
    address: this.validate("street", "city", "country"),
    identity: this.validate("idType", "idNumber"),
    review: this.validate("agree"),
  };

  protected readonly submit = async (): Promise<void> => {
    await new Promise((r) => setTimeout(r, 600));
    this.submitted.set(true);
  };
}

const CODE = {
  minimal: `<zen-stepper [steps]="[
  { value: 'a', label: 'Welcome' },
  { value: 'b', label: 'Profile' },
  { value: 'c', label: 'Done' },
]" [(value)]="step">
  <ol zenStepperList></ol>
  <zen-stepper-panel value="a">…<zen-stepper-navigation /></zen-stepper-panel>
  <zen-stepper-panel value="b">…<zen-stepper-navigation /></zen-stepper-panel>
  <zen-stepper-panel value="c">…<zen-stepper-navigation submitLabel="Finish" /></zen-stepper-panel>
</zen-stepper>`,
  onboarding: `<div [formGroup]="form">
  <zen-stepper [steps]="steps" [(value)]="step">
    <ol zenStepperList></ol>
    <zen-stepper-panel value="basic">
      <zen-form-field name="name" [messages]="{ required: 'Name is required', minlength: 'Name is required' }">
        <zen-form-item>
          <label zenFormLabel>Full name</label>
          <input zenInput zenFormControl formControlName="name" />
          <zen-form-message />
        </zen-form-item>
      </zen-form-field>
      <!-- …email… -->
      <zen-stepper-navigation [onBeforeNext]="basicValid" />
    </zen-stepper-panel>
    <!-- …address, identity, review… -->
  </zen-stepper>
</div>

// mark the step's fields touched; continue only if they are valid
basicValid = () => {
  const names = ["name", "email"] as const;
  names.forEach((n) => this.form.controls[n].markAsTouched());
  return names.every((n) => this.form.controls[n].valid);
};`,
  vertical: `<zen-stepper [steps]="steps" orientation="vertical">…</zen-stepper>`,
  nonLinear: `<zen-stepper [steps]="steps" [linear]="false">…</zen-stepper>`,
  error: `steps = [
  { value: "a", label: "Account" },
  { value: "b", label: "Payment",
    description: "Card declined", status: "error" },
  { value: "c", label: "Confirmation" },
];`,
  inject: `@Component({
  selector: "app-my-panel",
  template: \`
    <p>Step {{ stepper.currentIndex() + 1 }} of {{ stepper.steps().length }}</p>
    <button zenButton (click)="stepper.goTo('review')">Skip to review</button>
  \`,
})
class MyPanel {
  protected readonly stepper = injectStepper();
}`,
};

/** Stepper demo — the same sections and examples as React's demos/stepper.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Stepper, StepperList, StepperPanel, StepperNavigation, Onboarding, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Stepper / Wizard</h1>
      <p class="lede">
        Multi-step navigation built for onboarding and data-collection journey apps. Compound API: a flat
        <code>steps</code> array feeds <code>&lt;zen-stepper&gt;</code>, <code>&lt;ol zenStepperList&gt;</code>
        auto-renders the visual strip, and each step's content lives in a <code>&lt;zen-stepper-panel&gt;</code>.
        Composes with Angular forms by validating the step's fields in <code>onBeforeNext</code> to gate forward
        navigation on per-step validation.
      </p>

      <section class="demo-section">
        <h2>1. Minimal</h2>
        <zen-code-example title="Three steps, no validation, default linear mode" [code]="code.minimal">
          <div style="width: 100%">
            <zen-stepper [steps]="simpleSteps" [(value)]="simple">
              <ol zenStepperList></ol>
              <zen-stepper-panel value="a">
                <p class="zen-text-sm zen-py-4">Welcome screen content.</p>
                <zen-stepper-navigation />
              </zen-stepper-panel>
              <zen-stepper-panel value="b">
                <p class="zen-text-sm zen-py-4">Profile fields would go here.</p>
                <zen-stepper-navigation />
              </zen-stepper-panel>
              <zen-stepper-panel value="c">
                <p class="zen-text-sm zen-py-4">All done — final screen.</p>
                <zen-stepper-navigation submitLabel="Finish" [onSubmit]="finish" />
              </zen-stepper-panel>
            </zen-stepper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Onboarding flow with Angular reactive forms</h2>
        <zen-code-example
          title="Per-step validation via onBeforeNext"
          description="Continue only fires after the current step's fields pass validation. The last step's Submit waits on the submission. State is preserved across navigation because the FormGroup holds the data."
          [code]="code.onboarding"
        >
          <zen-demo-onboarding orientation="horizontal" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Vertical orientation</h2>
        <zen-code-example
          title='orientation="vertical"'
          description="The list sits to the left of the panels; useful when the form is short per step but you want the full journey visible."
          [code]="code.vertical"
        >
          <zen-demo-onboarding orientation="vertical" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Non-linear navigation</h2>
        <zen-code-example
          title='[linear]="false" — any header is clickable'
          description='In linear mode (default) only completed + current steps are clickable. Setting [linear]="false" lets the user jump to any step.'
          [code]="code.nonLinear"
        >
          <div style="width: 100%">
            <zen-stepper [steps]="nonLinearSteps" [(value)]="nonLinear" [linear]="false">
              <ol zenStepperList></ol>
              <zen-stepper-panel value="planning">
                <p class="zen-text-sm zen-py-4">Click any step header — non-linear mode lets you jump around.</p>
                <zen-stepper-navigation />
              </zen-stepper-panel>
              <zen-stepper-panel value="design">
                <p class="zen-text-sm zen-py-4">Design content.</p>
                <zen-stepper-navigation />
              </zen-stepper-panel>
              <zen-stepper-panel value="build">
                <p class="zen-text-sm zen-py-4">Build content.</p>
                <zen-stepper-navigation />
              </zen-stepper-panel>
              <zen-stepper-panel value="ship">
                <p class="zen-text-sm zen-py-4">Ship content.</p>
                <zen-stepper-navigation submitLabel="Done" />
              </zen-stepper-panel>
            </zen-stepper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Error state on a step</h2>
        <zen-code-example
          title='Override status: "error" on any step to surface a problem'
          description="Useful when a downstream check fails (card declined, identity rejected) and you want the step header to flag it even after the user has moved past it."
          [code]="code.error"
        >
          <div style="width: 100%">
            <zen-stepper [steps]="errorSteps" [(value)]="errorStep" [linear]="false">
              <ol zenStepperList></ol>
              <zen-stepper-panel value="c">
                <p class="zen-text-sm zen-py-4">
                  The Payment step has <code>status: &quot;error&quot;</code>; its indicator turns red and the label uses
                  <code>--zen-color-error</code>.
                </p>
                <zen-stepper-navigation />
              </zen-stepper-panel>
            </zen-stepper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Programmatic control via injectStepper</h2>
        <zen-code-example
          title="Read + drive Stepper state from any descendant"
          description="injectStepper() in a component inside a panel (React's useStepper()) returns the Stepper itself — the same API the navigation buttons use: currentIndex(), isFirst(), isLast(), next(), prev(), goTo(value)."
          [code]="code.inject"
        >
          <p class="zen-text-xs zen-text-zen-muted-fg">
            The "Step N of M" caption under section 2's Basics step is rendered via <code>injectStepper()</code>.
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StepperDemo {
  protected readonly code = CODE;
  protected readonly simpleSteps: StepperStep[] = [
    { value: "a", label: "Welcome" },
    { value: "b", label: "Profile" },
    { value: "c", label: "Done" },
  ];
  protected readonly nonLinearSteps: StepperStep[] = [
    { value: "planning", label: "Planning" },
    { value: "design", label: "Design" },
    { value: "build", label: "Build" },
    { value: "ship", label: "Ship" },
  ];
  protected readonly errorSteps: StepperStep[] = [
    { value: "a", label: "Account" },
    { value: "b", label: "Payment", description: "Card declined", status: "error" },
    { value: "c", label: "Confirmation" },
  ];
  protected readonly simple = signal<string | undefined>("a");
  protected readonly nonLinear = signal<string | undefined>("planning");
  protected readonly errorStep = signal<string | undefined>("c");
  protected readonly finish = () => alert("Finished!");
}

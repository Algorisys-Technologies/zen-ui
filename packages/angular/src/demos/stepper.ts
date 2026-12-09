import { ChangeDetectionStrategy, Component, input, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import {
  Stepper,
  StepperList,
  StepperNavigation,
  StepperPanel,
  injectStepper,
  type StepperStep,
} from "../components/stepper/stepper";
import { Input } from "../components/input/input";
import { Label } from "../components/label/label";
import { Checkbox } from "../components/checkbox/checkbox";
import { Select, type SelectOption } from "../components/select/select";
import { Alert, AlertDescription, AlertTitle } from "../components/alert/alert";
import { uniqueId } from "../lib/id";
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
 * Form parts; Angular's own forms are the idiom here (reactive forms), and the
 * Form family is not in the Angular binding yet — so each field is a Label, the
 * control and a message, drawn with Form's classes.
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
    Label,
    Checkbox,
    Select,
    Alert,
    AlertTitle,
    AlertDescription,
  ],
  host: { style: "display: block; width: 100%" },
  template: `
    <form [formGroup]="form">
      <zen-stepper [steps]="steps" [(value)]="step" [orientation]="orientation()">
        <ol zenStepperList></ol>

        <zen-stepper-panel value="basic">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Basic info</h3>
          <div class="zen-grid zen-gap-4">
            <div class="zen-space-y-1.5">
              <label zenLabel [for]="id('name')" [class]="labelClass('name')">Full name</label>
              <input zenInput [id]="id('name')" placeholder="Ada Lovelace" formControlName="name" [attr.aria-invalid]="bad('name')" />
              @if (bad("name")) {
                <p class="zen-text-xs zen-font-medium zen-text-zen-error">Name is required</p>
              }
            </div>
            <div class="zen-space-y-1.5">
              <label zenLabel [for]="id('email')" [class]="labelClass('email')">Email</label>
              <input zenInput [id]="id('email')" type="email" placeholder="you@algorisys.com" formControlName="email" [attr.aria-invalid]="bad('email')" />
              <p class="zen-text-xs zen-text-zen-muted-fg">We'll send your account verification here.</p>
              @if (bad("email")) {
                <p class="zen-text-xs zen-font-medium zen-text-zen-error">Enter a valid email</p>
              }
            </div>
          </div>
          <zen-stepper-navigation [onBeforeNext]="checks.basic" />
          <zen-demo-step-caption />
        </zen-stepper-panel>

        <zen-stepper-panel value="address">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Address</h3>
          <div class="zen-grid zen-gap-4">
            <div class="zen-space-y-1.5">
              <label zenLabel [for]="id('street')" [class]="labelClass('street')">Street</label>
              <input zenInput [id]="id('street')" placeholder="221B Baker Street" formControlName="street" [attr.aria-invalid]="bad('street')" />
              @if (bad("street")) {
                <p class="zen-text-xs zen-font-medium zen-text-zen-error">Street is required</p>
              }
            </div>
            <div class="zen-grid zen-grid-cols-2 zen-gap-4">
              <div class="zen-space-y-1.5">
                <label zenLabel [for]="id('city')" [class]="labelClass('city')">City</label>
                <input zenInput [id]="id('city')" placeholder="Mumbai" formControlName="city" [attr.aria-invalid]="bad('city')" />
                @if (bad("city")) {
                  <p class="zen-text-xs zen-font-medium zen-text-zen-error">City is required</p>
                }
              </div>
              <zen-select
                label="Country"
                placeholder="Pick one"
                [options]="countries"
                formControlName="country"
                [invalid]="bad('country')"
                [errorMessage]="bad('country') ? 'Pick a country' : undefined"
              />
            </div>
          </div>
          <zen-stepper-navigation [onBeforeNext]="checks.address" />
        </zen-stepper-panel>

        <zen-stepper-panel value="identity">
          <h3 class="zen-text-base zen-font-semibold zen-mb-3">Government ID</h3>
          <div class="zen-grid zen-gap-4">
            <zen-select
              label="ID type"
              placeholder="Pick one"
              [options]="idTypes"
              formControlName="idType"
              [invalid]="bad('idType')"
              [errorMessage]="bad('idType') ? 'Pick an ID type' : undefined"
            />
            <div class="zen-space-y-1.5">
              <label zenLabel [for]="id('idNumber')" [class]="labelClass('idNumber')">ID number</label>
              <input zenInput [id]="id('idNumber')" placeholder="A1234567" formControlName="idNumber" [attr.aria-invalid]="bad('idNumber')" />
              <p class="zen-text-xs zen-text-zen-muted-fg">Stored only after you submit on the final step.</p>
              @if (bad("idNumber")) {
                <p class="zen-text-xs zen-font-medium zen-text-zen-error">ID number must be 4 to 40 characters</p>
              }
            </div>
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
            <div style="display: flex; align-items: center; gap: 8px; margin-top: 16px">
              <button zenCheckbox [id]="id('agree')" formControlName="agree"></button>
              <label zenLabel [for]="id('agree')" style="margin: 0" [class]="labelClass('agree')">I confirm the details above are accurate.</label>
              @if (bad("agree")) {
                <p class="zen-text-xs zen-font-medium zen-text-zen-error">You must accept to continue</p>
              }
            </div>
          }
          <zen-stepper-navigation
            [submitLabel]="submitted() ? 'Submitted ✓' : 'Submit application'"
            [onBeforeNext]="checks.review"
            [onSubmit]="submit"
          />
        </zen-stepper-panel>
      </zen-stepper>
    </form>
  `,
})
class Onboarding {
  readonly orientation = input<"horizontal" | "vertical">("horizontal");
  protected readonly steps = STEPS;
  protected readonly countries = COUNTRIES;
  protected readonly idTypes = ID_TYPES;
  protected readonly step = signal<string | undefined>("basic");
  protected readonly submitted = signal(false);
  private readonly uid = uniqueId("onboarding");

  protected readonly form = new FormGroup({
    name: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    email: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.email] }),
    street: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    city: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    country: new FormControl<string | null>(null, { validators: [Validators.required] }),
    idType: new FormControl<string | null>(null, { validators: [Validators.required] }),
    idNumber: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(4), Validators.maxLength(40)],
    }),
    agree: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
  });

  /** A field shows its error once touched, as react-hook-form's `mode: "onTouched"`. */
  protected bad(name: keyof Onboarding["form"]["controls"]): boolean {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }

  protected labelClass(name: keyof Onboarding["form"]["controls"]): string {
    return this.bad(name) ? "zen-text-zen-error" : "";
  }

  protected id(name: string): string {
    return `${this.uid}-${name}`;
  }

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
  onboarding: `<form [formGroup]="form">
  <zen-stepper [steps]="steps" [(value)]="step">
    <ol zenStepperList></ol>
    <zen-stepper-panel value="basic">
      <input zenInput formControlName="name" />
      <input zenInput formControlName="email" />
      <zen-stepper-navigation [onBeforeNext]="basicValid" />
    </zen-stepper-panel>
    <!-- …address, identity, review… -->
  </zen-stepper>
</form>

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

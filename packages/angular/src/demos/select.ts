import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Select, type SelectOption } from "../components/select/select";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `fruit = signal<string | null>(null);

<zen-select
  placeholder="Pick a fruit"
  aria-label="Fruit"
  [options]="[
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'cherry', label: 'Cherry' },
  ]"
  [(value)]="fruit"
/>`,
  uncontrolled: `<zen-select aria-label="Letter" defaultValue="b" [options]="[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]" />`,
  disabledItems: `{ value: "team", label: "Team (waitlist)", disabled: true }`,
  disabled: `<zen-select disabled placeholder="Locked" aria-label="Locked" [options]="options" />`,
  form: `<form (submit)="submit($event)">
  <zen-select name="plan" defaultValue="pro" aria-label="Plan" [options]="plans" />
  <button type="submit">Submit</button>
</form>

submit(e: SubmitEvent) {
  e.preventDefault();
  const fd = new FormData(e.target as HTMLFormElement);
  alert("plan = " + fd.get("plan"));
}`,
  invalid: `<zen-select invalid placeholder="Payment terms" aria-label="Payment terms" [options]="[
  { value: 'net30', label: 'Net 30' },
  { value: 'net60', label: 'Net 60' },
]" />`,
  options: `country = signal<string | null>(null);
scope = signal<string | null>("");

<zen-select
  label="Country"
  placeholder="Choose a country"
  [options]="[
    { value: 'us', label: 'United States' },
    { value: 'ca', label: 'Canada' },
    { value: 'uk', label: 'United Kingdom' },
    { value: 'au', label: 'Australia' },
  ]"
  [(value)]="country"
/>
<zen-select
  label="Scope"
  [options]="[{ value: '', label: 'All' }, { value: 'mine', label: 'Mine' }]"
  [(value)]="scope"
  [errorMessage]="scope() === 'mine' ? 'Only a manager can narrow the scope' : undefined"
/>`,
};

/**
 * Select demo — React's demos/select.tsx section for section. React's
 * sections 1–7 are written with Radix's compound parts, which exist only in
 * React (the converged data-driven Select is what every other binding takes);
 * here each is the same example in the data-driven call. Section 3 (groups)
 * has no data-driven form in any binding, and says so.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Select, CodeExample],
  styles: `
    .note { margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg); }
    .submit {
      padding: 0.375rem 0.75rem; background: var(--zen-color-primary); color: white;
      border: 0; border-radius: 6px; cursor: pointer; font-size: 0.8125rem;
    }
  `,
  template: `
    <div class="demo-page">
      <h1>Select</h1>
      <p class="lede">
        Form-input single-select with Radix Select's behaviour: positioning, keyboard navigation (Arrow / typeahead /
        Home / End), focus held in the list, dismissal, and form submission through a hidden native
        <code>&lt;select&gt;</code>. It takes the data-driven call every binding shares — <code>[options]</code>,
        <code>label</code>, <code>placeholder</code>, <code>errorMessage</code> — and works with
        <code>[(value)]</code>, reactive forms and signal forms. Single-select only; multi-select is Combobox's job.
      </p>

      <section class="demo-section">
        <h2>1. Basic (controlled)</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.basic">
          <div style="width: 240px">
            <zen-select placeholder="Pick a fruit" aria-label="Fruit" [options]="fruits" [(value)]="fruit" />
          </div>
          <span class="note">value: {{ fruit() ?? "(none)" }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled</h2>
        <zen-code-example title="defaultValue" [code]="code.uncontrolled">
          <div style="width: 240px">
            <zen-select aria-label="Letter" defaultValue="b" [options]="letters" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Grouped options</h2>
        <p>
          Category headers and separators inside the list are React-only: they are written with Radix's compound parts
          (<code>SelectGroup</code>, <code>SelectLabel</code>, <code>SelectSeparator</code>), and the data-driven Select
          that the Angular, Solid and vanilla bindings take draws a flat list. For a long, categorised list, use Combobox,
          which filters as you type.
        </p>
      </section>

      <section class="demo-section">
        <h2>4. Disabled items</h2>
        <zen-code-example title="Per-option disabled" [code]="code.disabledItems">
          <div style="width: 240px">
            <zen-select placeholder="Pick a plan" aria-label="Plan" [options]="plansWithWaitlist" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled trigger</h2>
        <zen-code-example title="disabled on the Select" [code]="code.disabled">
          <div style="width: 240px">
            <zen-select disabled placeholder="Locked" aria-label="Locked" [options]="letters.slice(0, 1)" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Form submission</h2>
        <zen-code-example title="name on Select participates in form submission" [code]="code.form">
          <form style="display: flex; align-items: center; gap: 12px" (submit)="submit($event)">
            <div style="width: 200px">
              <zen-select name="plan" defaultValue="pro" aria-label="Plan" [options]="plans" />
            </div>
            <button type="submit" class="submit">Submit</button>
          </form>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Invalid without a message</h2>
        <zen-code-example
          title="invalid: the form shows its own message"
          description="invalid on the Select marks its trigger aria-invalid with the error border, for a form that lays out its messages itself."
          [code]="code.invalid"
        >
          <div class="zen-w-64" data-testid="select-invalid">
            <zen-select invalid placeholder="Payment terms" aria-label="Payment terms" [options]="terms" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Data-driven: an options list</h2>
        <zen-code-example
          title="options, label, (change) — the same call as the Solid and vanilla bindings"
          description="Pass options and the trigger, list, label and error message are drawn for you, so a form written for the Solid or vanilla binding reads the same here. (change) hands back the chosen value string, or null; [(value)] is the two-way form. An option whose value is the empty string, such as All, works and can be chosen again. errorMessage marks the trigger invalid and is read with it: choose Mine to see it."
          [code]="code.options"
        >
          <div class="zen-flex zen-flex-wrap zen-gap-6" data-testid="select-options">
            <zen-select
              class="zen-w-64"
              label="Country"
              placeholder="Choose a country"
              [options]="countries"
              [(value)]="country"
            />
            <zen-select
              class="zen-w-64"
              label="Scope"
              [options]="scopes"
              [(value)]="scope"
              [errorMessage]="scope() === 'mine' ? 'Only a manager can narrow the scope' : undefined"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SelectDemo {
  protected readonly code = CODE;
  protected readonly fruit = signal<string | null>(null);
  protected readonly country = signal<string | null>(null);
  protected readonly scope = signal<string | null>("");
  protected readonly fruits: SelectOption[] = [
    { value: "apple", label: "Apple" },
    { value: "banana", label: "Banana" },
    { value: "cherry", label: "Cherry" },
  ];
  protected readonly letters: SelectOption[] = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
  protected readonly plans: SelectOption[] = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
    { value: "team", label: "Team" },
  ];
  protected readonly plansWithWaitlist: SelectOption[] = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
    { value: "team", label: "Team (waitlist)", disabled: true },
  ];
  protected readonly terms: SelectOption[] = [
    { value: "net30", label: "Net 30" },
    { value: "net60", label: "Net 60" },
  ];
  protected readonly countries: SelectOption[] = [
    { value: "us", label: "United States" },
    { value: "ca", label: "Canada" },
    { value: "uk", label: "United Kingdom" },
    { value: "au", label: "Australia" },
  ];
  protected readonly scopes: SelectOption[] = [
    { value: "", label: "All" },
    { value: "mine", label: "Mine" },
  ];

  protected submit(e: SubmitEvent): void {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    alert(`plan = ${fd.get("plan")}`);
  }
}

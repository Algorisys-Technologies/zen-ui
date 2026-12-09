import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { Checkbox } from "../components/checkbox/checkbox";
import { CodeExample } from "./demo-helpers";

const TOPICS = ["Updates", "Promotions", "Security"] as const;

const CODE = {
  basic: `agreed = signal(false);

<label style="display: inline-flex; align-items: center; gap: 8px">
  <button zenCheckbox [(checked)]="agreed"></button>
  <span>I agree to the terms</span>
</label>`,
  uncontrolled: `<button zenCheckbox defaultChecked aria-label="Subscribed"></button>`,
  sizes: `<button zenCheckbox size="sm" defaultChecked></button>
<button zenCheckbox size="md" defaultChecked></button>
<button zenCheckbox size="lg" defaultChecked></button>`,
  disabled: `<button zenCheckbox disabled></button>
<button zenCheckbox disabled defaultChecked></button>
<button zenCheckbox disabled indeterminate></button>`,
  indeterminate: `all = computed(() => selected().length === topics.length);
some = computed(() => selected().length > 0 && !all());

<button zenCheckbox
  [checked]="all()"
  [indeterminate]="some()"
  (checkedChange)="selected.set($event ? [...topics] : [])"
></button>`,
  custom: `<button zenCheckbox
  defaultChecked
  class="data-[state=checked]:bg-zen-success data-[state=checked]:border-zen-success"
></button>`,
  form: `<form (submit)="submit($event)">
  <button zenCheckbox name="interests" value="design"></button> Design
  <button zenCheckbox name="interests" value="dev"></button>    Dev
  <button type="submit">Submit</button>
</form>

submit(e: SubmitEvent) {
  e.preventDefault();
  const fd = new FormData(e.target as HTMLFormElement);
  alert(fd.getAll("interests").join(", "));
}`,
};

/**
 * Checkbox demo — the same sections and examples as React's
 * demos/checkbox.tsx. React's `checked="indeterminate"` is the
 * `indeterminate` input here (see the component's DIVERGES note).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Checkbox, CodeExample],
  styles: `label { display: inline-flex; align-items: center; gap: 8px; }`,
  template: `
    <div class="demo-page">
      <h1>Checkbox</h1>
      <p class="lede">
        On the native <code>&lt;button role="checkbox"&gt;</code>, the same DOM as Radix, so <code>&lt;label for&gt;</code>
        names and toggles it. Tri-state (checked / unchecked / <code>indeterminate</code>); Space toggles; works with
        <code>[(checked)]</code>, reactive forms, signal forms and a plain native <code>&lt;form&gt;</code>.
      </p>

      <section class="demo-section">
        <h2>1. Basic (controlled)</h2>
        <zen-code-example title="[(checked)] — or [formControl] / [formField]" [code]="code.basic">
          <label style="font-size: 0.875rem">
            <button zenCheckbox [(checked)]="agreed"></button>
            <span>I agree to the terms</span>
          </label>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled</h2>
        <zen-code-example title="defaultChecked" [code]="code.uncontrolled">
          <button zenCheckbox defaultChecked aria-label="Subscribed"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="sm · md · lg" [code]="code.sizes">
          <button zenCheckbox size="sm" defaultChecked aria-label="Small"></button>
          <button zenCheckbox size="md" defaultChecked aria-label="Medium"></button>
          <button zenCheckbox size="lg" defaultChecked aria-label="Large"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="disabled input" [code]="code.disabled">
          <button zenCheckbox disabled aria-label="Disabled"></button>
          <button zenCheckbox disabled defaultChecked aria-label="Disabled, checked"></button>
          <button zenCheckbox disabled indeterminate aria-label="Disabled, mixed"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Indeterminate / parent-child pattern</h2>
        <zen-code-example
          title="indeterminate — tri-state as one more input"
          description="Parent checkbox is checked / unchecked / indeterminate based on children. Toggling parent flips all children."
          [code]="code.indeterminate"
        >
          <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.875rem">
            <label>
              <button zenCheckbox [checked]="all()" [indeterminate]="some()" (checkedChange)="selected.set($event ? topics.slice() : [])"></button>
              <strong>All topics</strong>
            </label>
            <div style="display: flex; flex-direction: column; gap: 6px; padding-left: 1.5rem">
              @for (t of topics; track t) {
                <label>
                  <button zenCheckbox [checked]="selected().includes(t)" (checkedChange)="toggle(t, $event)"></button>
                  <span>{{ t }}</span>
                </label>
              }
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Custom colors via class</h2>
        <zen-code-example title="Override the checked-state colors with utility classes" [code]="code.custom">
          <button zenCheckbox defaultChecked aria-label="Success" class="data-[state=checked]:zen-bg-zen-success data-[state=checked]:zen-border-zen-success"></button>
          <button zenCheckbox defaultChecked aria-label="Warning" class="data-[state=checked]:zen-bg-zen-warning data-[state=checked]:zen-border-zen-warning"></button>
          <button zenCheckbox defaultChecked aria-label="Error" class="data-[state=checked]:zen-bg-zen-error data-[state=checked]:zen-border-zen-error"></button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Form submission</h2>
        <zen-code-example title="name + value participate in a native form" [code]="code.form">
          <form (submit)="submit($event)" style="display: flex; align-items: center; gap: 0.75rem; font-size: 0.875rem">
            <label style="gap: 6px"><button zenCheckbox name="interests" value="design"></button> Design</label>
            <label style="gap: 6px"><button zenCheckbox name="interests" value="dev"></button> Dev</label>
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
export default class CheckboxDemo {
  protected readonly code = CODE;
  protected readonly topics: string[] = [...TOPICS];
  protected readonly agreed = signal(false);
  protected readonly selected = signal<string[]>(["Updates"]);
  protected readonly all = computed(() => this.selected().length === TOPICS.length);
  protected readonly some = computed(() => this.selected().length > 0 && !this.all());

  protected toggle(t: string, on: boolean): void {
    this.selected.update((prev) => (on ? [...prev, t] : prev.filter((x) => x !== t)));
  }
  protected submit(e: SubmitEvent): void {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    alert(`interests = ${fd.getAll("interests").join(", ") || "(none)"}`);
  }
}

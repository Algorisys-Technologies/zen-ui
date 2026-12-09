import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { RadioGroup, RadioGroupItem } from "../components/radio-group/radio-group";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `plan = signal("pro");

<zen-radio-group [(value)]="plan">
  <label style="display: flex; align-items: center; gap: 8px">
    <zen-radio-group-item value="free" id="r-free" />
    <span>Free</span>
  </label>
  <label style="display: flex; align-items: center; gap: 8px">
    <zen-radio-group-item value="pro" id="r-pro" />
    <span>Pro</span>
  </label>
  <label style="display: flex; align-items: center; gap: 8px">
    <zen-radio-group-item value="team" id="r-team" />
    <span>Team</span>
  </label>
</zen-radio-group>`,
  uncontrolled: `<zen-radio-group defaultValue="b">
  <zen-radio-group-item value="a" id="ua" /> <label for="ua">A</label>
  <zen-radio-group-item value="b" id="ub" /> <label for="ub">B</label>
</zen-radio-group>`,
  sizes: `<zen-radio-group-item size="sm" value="a" />
<zen-radio-group-item size="md" value="b" />
<zen-radio-group-item size="lg" value="c" />`,
  horizontal: `<zen-radio-group style="display: flex; flex-direction: row; gap: 1rem">
  ...
</zen-radio-group>`,
  disabled: `<zen-radio-group-item value="locked" disabled />`,
  form: `<form (submit)="submit($event)">
  <zen-radio-group name="priority" defaultValue="medium">
    ...
  </zen-radio-group>
  <button type="submit">Submit</button>
</form>

submit(e: SubmitEvent) {
  e.preventDefault();
  const fd = new FormData(e.target as HTMLFormElement);
  alert("priority = " + fd.get("priority"));
}`,
  labelled: `<zen-radio-group
  defaultValue="standard"
  label="Shipping speed"
  description="Express orders placed before 2 pm leave the same day."
>
  <zen-radio-group-item value="standard" label="Standard" />
  <zen-radio-group-item value="express" label="Express" />
</zen-radio-group>`,
};

/**
 * RadioGroup demo — the same sections and examples as React's
 * demos/radio-group.tsx.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RadioGroup, RadioGroupItem, CodeExample],
  styles: `
    .row { display: flex; align-items: center; gap: 8px; font-size: 0.875rem; }
    .inline { display: inline-flex; align-items: center; gap: 6px; font-size: 0.875rem; }
  `,
  template: `
    <div class="demo-page">
      <h1>RadioGroup</h1>
      <p class="lede">
        Mutually-exclusive selection with Radix RadioGroup's behaviour: one tab stop (roving tabindex), arrow keys that move
        and select, ARIA, and native form submission. Each item is a <code>&lt;button role="radio"&gt;</code>, so
        <code>&lt;label for&gt;</code> names and selects it. Works with <code>[(value)]</code>, reactive forms and signal
        forms.
      </p>

      <section class="demo-section">
        <h2>1. Basic (controlled)</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.basic">
          <zen-radio-group [(value)]="plan">
            <label class="row"><zen-radio-group-item value="free" id="r-free" /><span>Free</span></label>
            <label class="row"><zen-radio-group-item value="pro" id="r-pro" /><span>Pro</span></label>
            <label class="row"><zen-radio-group-item value="team" id="r-team" /><span>Team</span></label>
          </zen-radio-group>
          <span style="margin-left: 0.75rem; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">selected: {{ plan() }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled</h2>
        <zen-code-example title="defaultValue" [code]="code.uncontrolled">
          <zen-radio-group defaultValue="b">
            <label class="row"><zen-radio-group-item value="a" id="ua" /><span>A</span></label>
            <label class="row"><zen-radio-group-item value="b" id="ub" /><span>B</span></label>
          </zen-radio-group>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="size sm · md · lg on RadioGroupItem" [code]="code.sizes">
          <zen-radio-group defaultValue="b" aria-label="Sizes" style="display: flex; flex-direction: row; gap: 0.75rem">
            <zen-radio-group-item size="sm" value="a" id="sz-a" aria-label="Small" />
            <zen-radio-group-item size="md" value="b" id="sz-b" aria-label="Medium" />
            <zen-radio-group-item size="lg" value="c" id="sz-c" aria-label="Large" />
          </zen-radio-group>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Horizontal layout</h2>
        <zen-code-example title="Override the default grid gap with a row layout" [code]="code.horizontal">
          <zen-radio-group defaultValue="opt2" style="display: flex; flex-direction: row; gap: 1rem">
            <label class="inline"><zen-radio-group-item value="opt1" id="h1" /> Option 1</label>
            <label class="inline"><zen-radio-group-item value="opt2" id="h2" /> Option 2</label>
            <label class="inline"><zen-radio-group-item value="opt3" id="h3" /> Option 3</label>
          </zen-radio-group>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled options</h2>
        <zen-code-example title="Per-item disabled prop" [code]="code.disabled">
          <zen-radio-group defaultValue="a">
            <label class="row"><zen-radio-group-item value="a" id="d-a" /> Available</label>
            <label class="row" style="color: var(--zen-color-muted-fg)"><zen-radio-group-item value="locked" id="d-b" disabled /> Locked</label>
          </zen-radio-group>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Form submission</h2>
        <zen-code-example title="name on RadioGroup serializes to a single FormData entry" [code]="code.form">
          <form (submit)="submit($event)" style="display: flex; flex-direction: column; gap: 12px">
            <zen-radio-group name="priority" defaultValue="medium" style="display: flex; flex-direction: row; gap: 0.75rem">
              <label class="inline"><zen-radio-group-item value="low" id="p-low" /> Low</label>
              <label class="inline"><zen-radio-group-item value="medium" id="p-med" /> Medium</label>
              <label class="inline"><zen-radio-group-item value="high" id="p-high" /> High</label>
            </zen-radio-group>
            <button
              type="submit"
              style="width: fit-content; padding: 0.375rem 0.75rem; background: var(--zen-color-primary); color: white; border: 0; border-radius: 6px; cursor: pointer; font-size: 0.8125rem"
            >
              Submit
            </button>
          </form>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Group label and description</h2>
        <zen-code-example title="label names the group; description is its help text" [code]="code.labelled">
          <zen-radio-group
            defaultValue="standard"
            label="Shipping speed"
            description="Express orders placed before 2 pm leave the same day."
          >
            <zen-radio-group-item value="standard" label="Standard" />
            <zen-radio-group-item value="express" label="Express" />
          </zen-radio-group>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class RadioGroupDemo {
  protected readonly code = CODE;
  protected readonly plan = signal("pro");

  protected submit(e: SubmitEvent): void {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    alert(`priority = ${fd.get("priority")}`);
  }
}

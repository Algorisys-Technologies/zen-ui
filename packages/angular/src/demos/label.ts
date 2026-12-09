import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Label } from "../components/label/label";
import { Input } from "../components/input/input";
import { Checkbox } from "../components/checkbox/checkbox";
import { CodeExample } from "./demo-helpers";

const CODE = {
  control: `<div class="zen-space-y-1.5 zen-w-72">
  <label zenLabel for="email">Email</label>
  <input zenInput id="email" type="email" placeholder="you@example.com" />
</div>`,
  required: `<label zenLabel for="legal-name" required>Legal name</label>
<input zenInput id="legal-name" />`,
  sizes: `<label zenLabel size="sm">Small</label>
<label zenLabel size="md">Medium</label>
<label zenLabel size="lg">Large</label>`,
  peer: `<div class="zen-flex zen-items-center zen-gap-2">
  <button zenCheckbox id="terms" disabled></button>
  <label zenLabel for="terms">Accept the terms</label>
</div>`,
  disabled: `<label zenLabel for="frozen" disabled>Employee ID</label>
<input zenInput id="frozen" value="EMP-0041" disabled />`,
};

/** Label demo — the same sections and examples as React's demos/label.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Label, Input, Checkbox, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Label</h1>
      <p class="lede">
        The <code>&lt;label&gt;</code> for a control that is not inside a Form. Inside <code>&lt;Form&gt;</code>, FormLabel is
        the right one — it reads the field context, wires <code>for</code> to the generated item id, and turns red on error.
        This is the other half: the label for a control the form-builder does not own.
      </p>

      <section class="demo-section">
        <h2>1. With a control</h2>
        <zen-code-example
          title="for names the control"
          description="Clicking the label focuses the input it names — the whole reason to use a <label> rather than a <span>."
          [code]="code.control"
        >
          <div class="zen-space-y-1.5 zen-w-72">
            <label zenLabel for="email">Email</label>
            <input zenInput id="email" type="email" placeholder="you@example.com" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Required</h2>
        <zen-code-example
          title="required"
          description="The asterisk is decoration — aria-hidden — because a bare '*' is not a word a screen reader conveys as 'required'. The requirement is stated in sr-only text beside it."
          [code]="code.required"
        >
          <div class="zen-space-y-1.5 zen-w-72">
            <label zenLabel for="legal-name" required>Legal name</label>
            <input zenInput id="legal-name" placeholder="As printed on your passport" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example
          title="sm / md / lg"
          description="md is the default and matches FormLabel, so a page mixing bound and unbound fields stays on one type scale."
          [code]="code.sizes"
        >
          <div class="zen-flex zen-items-baseline zen-gap-6">
            <!-- eslint-disable @angular-eslint/template/label-has-associated-control -- a type-scale specimen: the labels name nothing on purpose, as in React's demo -->
            <label zenLabel size="sm">Small</label>
            <label zenLabel size="md">Medium</label>
            <label zenLabel size="lg">Large</label>
            <!-- eslint-enable @angular-eslint/template/label-has-associated-control -->
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Beside a disabled control</h2>
        <zen-code-example
          title="peer-disabled"
          description="Checkbox is a native button carrying zen-peer, and a button matches :disabled — so a sibling label dims with no input. This does NOT hold in the Solid binding, where Kobalte nests its control inside a wrapper."
          [code]="code.peer"
        >
          <div class="zen-space-y-3">
            <div class="zen-flex zen-items-center zen-gap-2">
              <button zenCheckbox id="terms-on"></button>
              <label zenLabel for="terms-on">Accept the terms</label>
            </div>
            <div class="zen-flex zen-items-center zen-gap-2">
              <button zenCheckbox id="terms-off" disabled></button>
              <label zenLabel for="terms-off">Accept the terms</label>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled</h2>
        <zen-code-example
          title="disabled"
          description="Dims the label. It disables nothing — a label takes no input. This is the portable way to dim one, since the peer rules above cannot fire in every binding."
          [code]="code.disabled"
        >
          <div class="zen-space-y-1.5 zen-w-72">
            <label zenLabel for="frozen" disabled>Employee ID</label>
            <input zenInput id="frozen" value="EMP-0041" disabled />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LabelDemo {
  protected readonly code = CODE;
}

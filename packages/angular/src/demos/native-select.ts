import { ChangeDetectionStrategy, Component } from "@angular/core";
import { NativeSelect } from "../components/native-select/native-select";
import { Label } from "../components/label/label";
import { Input } from "../components/input/input";
import { CodeExample } from "./demo-helpers";

const CODE = {
  form: `<form>
  <select zenNativeSelect name="dept_id" defaultValue="eng">
    <option value="">Choose a department</option>
    <option value="eng">Engineering</option>
    <option value="sales">Sales</option>
  </select>
</form>`,
  input: `<input zenInput placeholder="Amount" />
<select zenNativeSelect defaultValue="inr">…</select>`,
  placeholder: `<select zenNativeSelect defaultValue="">
  <option value="">Select a shift</option>
  …
</select>`,
  grouped: `<select zenNativeSelect disabled>…</select>

<select zenNativeSelect>
  <optgroup label="Earnings">…</optgroup>
  <optgroup label="Deductions">…</optgroup>
</select>`,
};

/** NativeSelect demo — the same sections and examples as React's demos/native-select.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NativeSelect, Label, Input, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Native Select</h1>
      <p class="lede">
        A styled <code>&lt;select&gt;</code>. Not a lesser Select — a different control for a different job.
        <strong>Select</strong> is a listbox: reach for it when the options need what the platform cannot draw (icons,
        two-line rows, groups, a search field), or when the open state must be controlled. <strong>NativeSelect</strong> is
        the platform control: it submits inside a plain <code>&lt;form&gt;</code> with no hidden input and no JavaScript, and
        it opens as the OS picker on a phone.
      </p>

      <section class="demo-section">
        <h2>1. In a form</h2>
        <zen-code-example
          title="name + defaultValue"
          description="No hidden input and no change handler needed — the browser puts the value in the FormData, which is the whole point of reaching for this over a listbox."
          [code]="code.form"
        >
          <div class="zen-w-72 zen-space-y-1.5">
            <label zenLabel for="dept">Department</label>
            <select zenNativeSelect id="dept" name="dept_id" defaultValue="eng">
              <option value="">Choose a department</option>
              <option value="eng">Engineering</option>
              <option value="sales">Sales</option>
              <option value="ops">Operations</option>
            </select>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Beside an Input</h2>
        <zen-code-example
          title="Same height, same border, same focus ring"
          description="It borrows Input's exact class list, which is the reason it exists — an unstyled browser select next to a styled Input is the mismatch this removes."
          [code]="code.input"
        >
          <div class="zen-flex zen-gap-2 zen-w-96">
            <input zenInput placeholder="Amount" aria-label="Amount" />
            <select zenNativeSelect defaultValue="inr" class="zen-w-32" aria-label="Currency">
              <option value="inr">INR</option>
              <option value="usd">USD</option>
              <option value="eur">EUR</option>
            </select>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Placeholder option</h2>
        <zen-code-example
          title='An option with value=""'
          description="The usual way to say 'nothing chosen yet' in a native select, and it pairs with required so the browser blocks submission until something is picked. It is NOT greyed: styling the closed control based on which option is selected needs a :has() selector the utility layer does not generate, and dead CSS is worse than none."
          [code]="code.placeholder"
        >
          <div class="zen-w-72">
            <select zenNativeSelect defaultValue="" aria-label="Shift">
              <option value="">Select a shift</option>
              <option value="general">General (09:00–18:00)</option>
              <option value="night">Night (22:00–06:00)</option>
            </select>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled and grouped</h2>
        <zen-code-example
          title="Everything a <select> already does"
          description="optgroup, disabled options, required — all of it works, because this is the platform control with a class list on it."
          [code]="code.grouped"
        >
          <div class="zen-flex zen-gap-3 zen-w-full">
            <select zenNativeSelect disabled defaultValue="locked" class="zen-w-48" aria-label="Locked">
              <option value="locked">Locked</option>
            </select>
            <select zenNativeSelect defaultValue="basic" class="zen-w-56" aria-label="Pay component">
              <optgroup label="Earnings">
                <option value="basic">Basic</option>
                <option value="hra">HRA</option>
              </optgroup>
              <optgroup label="Deductions">
                <option value="pf">Provident Fund</option>
                <option value="tds" disabled>TDS (auto)</option>
              </optgroup>
            </select>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class NativeSelectDemo {
  protected readonly code = CODE;
}

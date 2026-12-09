import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Input } from "../components/input/input";
import { Textarea } from "../components/textarea/textarea";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<input zenInput placeholder="Your name" />`,
  controlled: `name = signal("");

<input zenInput [(ngModel)]="name" />   <!-- or [formControl] / [formField] -->`,
  types: `<input zenInput type="email" placeholder="you@algorisys.com" />
<input zenInput type="password" placeholder="Password" />
<input zenInput type="search" placeholder="Search…" />
<input zenInput type="number" placeholder="0" />
<input zenInput type="date" />
<input zenInput type="file" />`,
  label: `<label class="flex flex-col gap-1">
  <span class="text-sm font-medium">Email</span>
  <input zenInput type="email" placeholder="you@algorisys.com" />
  <span class="text-xs text-zen-muted-fg">We'll never share your email.</span>
</label>`,
  error: `<input
  zenInput
  type="email"
  aria-invalid="true"
  class="border-zen-error focus-visible:ring-zen-error"
/>
<span class="text-xs text-zen-error">Not a valid email.</span>`,
  disabled: `<input zenInput disabled defaultValue="Disabled" />
<input zenInput readonly defaultValue="Read-only" />`,
  ref: `<!-- The directive sits on the native <input>, so a template
     reference IS the element: no forwardRef needed. -->
<input zenInput #field placeholder="Click button to focus" />
<button zenButton (click)="field.focus()">Focus input</button>`,
  textarea: `<textarea zenTextarea placeholder="Tell us more…" rows="4"></textarea>`,
  counter: `<label class="flex flex-col gap-1">
  <span>Bio</span>
  <textarea zenTextarea maxlength="120" rows="3" [(ngModel)]="bio"></textarea>
  <span class="text-xs">{{ bio().length }} / 120</span>
</label>`,
  invalid: `<input zenInput aria-invalid="true" placeholder="GSTIN" />`,
};

/**
 * Input + Textarea demo — the same sections and examples as React's
 * demos/input.tsx. React's `value` + `onChange` pair is `[(ngModel)]` here (or
 * `[formControl]` / `[formField]`); its `ref` is a template reference, since
 * the directive's host is the native element.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Input, Textarea, Button, FormsModule, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Input + Textarea (new — shadcn-style)</h1>
      <p class="lede">
        Plain styled <code>&lt;input&gt;</code> / <code>&lt;textarea&gt;</code> primitives. No config, no built-in
        label/error/icon scaffolding — compose those at the call site.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="Defaults" [code]="code.basic">
          <input zenInput placeholder="Your name" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled</h2>
        <zen-code-example title="[(ngModel)] (React's value + onChange)" [code]="code.controlled">
          <input zenInput placeholder="Type here…" [(ngModel)]="name" />
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">value: {{ name() || "(empty)" }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Input types</h2>
        <zen-code-example title="Pass any native type attribute" [code]="code.types">
          <div style="display: grid; gap: 10px; width: 100%; max-width: 360px">
            <input zenInput type="email" placeholder="you@algorisys.com" />
            <input zenInput type="password" placeholder="Password" />
            <input zenInput type="search" placeholder="Search…" />
            <input zenInput type="number" placeholder="0" />
            <input zenInput type="date" />
            <input zenInput type="file" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With label + helper text</h2>
        <zen-code-example title="Compose at the call site" [code]="code.label">
          <label style="display: flex; flex-direction: column; gap: 6px; max-width: 360px; width: 100%">
            <span style="font-size: 0.8125rem; font-weight: 500; color: var(--zen-color-foreground)">Email</span>
            <input zenInput type="email" placeholder="you@algorisys.com" />
            <span style="font-size: 0.75rem; color: var(--zen-color-muted-fg)">We'll never share your email.</span>
          </label>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Error state</h2>
        <zen-code-example title="Compose with a class override on Input + helper text" [code]="code.error">
          <div style="display: flex; flex-direction: column; gap: 4px; max-width: 360px; width: 100%">
            <input zenInput type="email" aria-invalid="true" defaultValue="invalid@" class="zen-border-zen-error focus-visible:zen-ring-zen-error" />
            <span style="font-size: 0.75rem; color: var(--zen-color-error)">Not a valid email.</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled / readOnly</h2>
        <zen-code-example title="Standard HTML attributes" [code]="code.disabled">
          <div style="display: grid; gap: 10px; width: 100%; max-width: 360px">
            <input zenInput disabled defaultValue="Disabled" />
            <input zenInput readonly defaultValue="Read-only" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Element reference (React's forwardRef)</h2>
        <zen-code-example title="Programmatic focus — the template reference is the native input" [code]="code.ref">
          <div style="display: flex; gap: 10px; align-items: center; max-width: 360px; width: 100%">
            <input zenInput #field placeholder="Click button to focus" />
            <button zenButton (click)="field.focus()">Focus</button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Textarea — basic</h2>
        <zen-code-example title="Same primitive shape, taller minimum height" [code]="code.textarea">
          <textarea zenTextarea placeholder="Tell us more…" rows="4" style="max-width: 480px"></textarea>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. Textarea — with label + counter</h2>
        <zen-code-example title="Compose counter, helper text, error in the parent" [code]="code.counter">
          <label style="display: flex; flex-direction: column; gap: 6px; max-width: 480px; width: 100%">
            <span style="font-size: 0.8125rem; font-weight: 500">Bio</span>
            <textarea zenTextarea rows="3" maxlength="120" placeholder="A short bio…" [(ngModel)]="bio"></textarea>
            <span style="font-size: 0.75rem; color: var(--zen-color-muted-fg); align-self: flex-end">{{ bio().length }} / 120</span>
          </label>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. Invalid</h2>
        <zen-code-example
          title='aria-invalid="true"'
          description="A field the form has marked invalid takes the error border, as Select and Combobox do."
          [code]="code.invalid"
        >
          <div class="zen-w-64" data-testid="input-invalid">
            <input zenInput aria-invalid="true" placeholder="GSTIN" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class InputDemo {
  protected readonly code = CODE;
  protected readonly name = signal("");
  protected readonly bio = signal("");
}

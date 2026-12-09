import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Textarea } from "../components/textarea/textarea";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<textarea zenTextarea placeholder="Tell us more…" rows="4"></textarea>   <!-- just a <textarea> -->`,
  counter: `bio = signal("");

<label>
  <span>Bio</span>
  <textarea
    zenTextarea
    rows="3"
    maxlength="120"
    placeholder="A short bio…"
    [(ngModel)]="bio"
  ></textarea>
  <span>{{ bio().length }} / 120</span>
</label>`,
  disabled: `<textarea zenTextarea disabled defaultValue="Disabled"></textarea>
<textarea zenTextarea readonly defaultValue="Read-only"></textarea>`,
};

/**
 * Textarea demo — the same sections and examples as React's
 * demos/textarea.tsx. React's `value` + `onChange` pair is `[(ngModel)]` here
 * (or `[formControl]` / `[formField]`).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Textarea, FormsModule, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Textarea</h1>
      <p class="lede">
        Plain styled &lt;textarea&gt; primitive. No config, no built-in label/error/counter scaffolding — compose those at the
        call site. Same primitive shape as Input, with a taller minimum height.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="Same primitive shape, taller minimum height" [code]="code.basic">
          <textarea zenTextarea placeholder="Tell us more…" rows="4" style="max-width: 480px"></textarea>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. With label + counter</h2>
        <zen-code-example
          title="Compose counter, helper text, error in the parent"
          description="The primitive ships no counter. Hold the value in a signal bound with [(ngModel)]; the counter renders from the same signal."
          [code]="code.counter"
        >
          <label style="display: flex; flex-direction: column; gap: 6px; max-width: 480px; width: 100%">
            <span class="zen-text-sm zen-font-medium">Bio</span>
            <textarea zenTextarea rows="3" maxlength="120" placeholder="A short bio…" [(ngModel)]="bio"></textarea>
            <span class="zen-text-xs zen-text-zen-muted-fg" style="align-self: flex-end">{{ bio().length }} / 120</span>
          </label>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Disabled / readOnly</h2>
        <zen-code-example title="Standard HTML attributes" [code]="code.disabled">
          <div style="display: grid; gap: 10px; width: 100%; max-width: 480px">
            <textarea zenTextarea rows="2" disabled defaultValue="Disabled"></textarea>
            <textarea zenTextarea rows="2" readonly defaultValue="Read-only"></textarea>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TextareaDemo {
  protected readonly code = CODE;
  protected readonly bio = signal("");
}

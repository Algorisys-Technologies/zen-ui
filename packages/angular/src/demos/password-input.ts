import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { PasswordInput } from "../components/password-input/password-input";
import { Input } from "../components/input/input";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-password-input placeholder="Password" />`,
  controlled: `pw = signal("");
<zen-password-input [(value)]="pw" />`,
  form: `<form>
  <input zenInput type="email" placeholder="you@algorisys.com" autocomplete="username" />
  <zen-password-input placeholder="Password" autocomplete="current-password" required />
  <button zenButton type="submit">Sign in</button>
</form>`,
  disabled: `<zen-password-input disabled defaultValue="secret" />`,
};

/**
 * PasswordInput demo — the same sections and examples as React's
 * demos/password-input.tsx. React's `value` + `onChange` pair is `[(value)]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PasswordInput, Input, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>PasswordInput</h1>
      <p class="lede">
        A password field with a show/hide toggle. The toggle is a real <code>&lt;button&gt;</code> — keyboard reachable,
        labelled, and <code>aria-pressed</code> reflects whether the value is visible — rather than an icon only a mouse
        can hit. It wraps a native <code>&lt;input&gt;</code>, so <code>name</code>, <code>required</code>,
        <code>autocomplete</code> and form submission all work unchanged.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="Defaults" [code]="code.basic">
          <div style="width: 100%; max-width: 320px">
            <zen-password-input placeholder="Password" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled, with a strength hint</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.controlled">
          <div style="width: 100%; max-width: 320px">
            <zen-password-input [(value)]="pw" placeholder="Choose a password" autocomplete="new-password" />
            <span
              style="display: block; margin-top: 8px; font-size: 0.8125rem"
              [style.color]="strong() ? 'var(--zen-color-success)' : 'var(--zen-color-muted-fg)'"
            >{{ hint() }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. In a sign-in form</h2>
        <zen-code-example title="Composes with Input and native form semantics" [code]="code.form">
          <form (submit)="$event.preventDefault()" style="display: grid; gap: 10px; width: 100%; max-width: 320px">
            <input zenInput type="email" placeholder="you@algorisys.com" autocomplete="username" />
            <zen-password-input placeholder="Password" autocomplete="current-password" required />
            <button zenButton type="submit">Sign in</button>
          </form>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="disabled" [code]="code.disabled">
          <div style="width: 100%; max-width: 320px">
            <zen-password-input disabled defaultValue="secret" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PasswordInputDemo {
  protected readonly code = CODE;
  protected readonly pw = signal("");
  protected readonly strong = computed(() => this.pw().length >= 8);
  protected readonly hint = computed(() => {
    const n = this.pw().length;
    return n === 0 ? "At least 8 characters." : n >= 8 ? "Looks good." : `${8 - n} more to go.`;
  });
}

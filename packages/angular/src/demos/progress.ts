import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from "@angular/core";
import { Progress } from "../components/progress/progress";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-progress [value]="42" />`,
  colors: `<zen-progress [value]="70" color="primary" />
<zen-progress [value]="70" color="success" />
<zen-progress [value]="70" color="warning" />
<zen-progress [value]="70" color="error" />`,
  sizes: `<zen-progress [value]="55" size="sm" />
<zen-progress [value]="55" size="md" />
<zen-progress [value]="55" size="lg" />`,
  animated: `readonly v = signal(0);
constructor() {
  const id = setInterval(() => this.v.update((p) => (p >= 100 ? 0 : p + 7)), 400);
  inject(DestroyRef).onDestroy(() => clearInterval(id));
}

<zen-progress [value]="v()" />`,
  label: `<div>
  <div style="display: flex; justify-content: space-between">
    <span>Uploading</span>
    <span>{{ value }}%</span>
  </div>
  <zen-progress [value]="value" />
</div>`,
};

/** Progress demo — the same sections and examples as React's demos/progress.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Progress, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Progress</h1>
      <p class="lede">
        Determinate progress indicator with Radix Progress's semantics: <code>role="progressbar"</code> +
        <code>aria-valuenow</code>/<code>aria-valuemax</code>.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="value 0–100" [code]="code.basic">
          <div style="width: 100%; max-width: 480px">
            <zen-progress [value]="42" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Colors</h2>
        <zen-code-example title="primary · neutral · info · success · warning · error" [code]="code.colors">
          <div style="width: 100%; max-width: 480px; display: grid; gap: 0.375rem">
            <zen-progress [value]="70" color="primary" />
            <zen-progress [value]="70" color="neutral" />
            <zen-progress [value]="70" color="info" />
            <zen-progress [value]="70" color="success" />
            <zen-progress [value]="70" color="warning" />
            <zen-progress [value]="70" color="error" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="sm · md · lg" [code]="code.sizes">
          <div style="width: 100%; max-width: 480px; display: grid; gap: 0.375rem">
            <zen-progress [value]="55" size="sm" />
            <zen-progress [value]="55" size="md" />
            <zen-progress [value]="55" size="lg" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Animated</h2>
        <zen-code-example title="Drive value from a signal — aria-valuenow follows" [code]="code.animated">
          <div style="width: 100%; max-width: 480px; display: grid; gap: 0.5rem">
            <zen-progress [value]="animated()" />
            <span style="font-size: 0.8125rem; color: var(--zen-color-muted-fg)">value: {{ animated() }}%</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. With label</h2>
        <zen-code-example title="Combine with surrounding markup" [code]="code.label">
          <div style="width: 100%; max-width: 480px">
            <div style="display: flex; justify-content: space-between; font-size: 0.8125rem; margin-bottom: 6px">
              <span>Uploading dataset.csv</span>
              <span>68%</span>
            </div>
            <zen-progress [value]="68" color="info" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ProgressDemo {
  protected readonly code = CODE;
  protected readonly animated = signal(13);

  constructor() {
    const id = setInterval(() => this.animated.update((v) => (v >= 100 ? 0 : v + 7)), 400);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}

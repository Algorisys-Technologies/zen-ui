import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Button } from "../components/button/button";
import { Loading } from "../components/loading/loading";
import { CodeExample } from "./demo-helpers";

const COLORS = ["primary", "neutral", "info", "success", "warning", "error"] as const;

const CODE = {
  default: `<zen-loading />`,
  sizes: `<zen-loading size="sm" />
<zen-loading size="md" />
<zen-loading size="lg" />
<zen-loading size="xl" />`,
  colors: `<zen-loading color="primary" />
<zen-loading color="success" />
<zen-loading color="error" />
<zen-loading color="current" />`,
  button: `<button zenButton disabled>
  <zen-loading color="current" size="sm" label="" />
  Saving…
</button>`,
  decorative: `<div aria-busy="true">
  <zen-loading label="" />
  <span>Fetching results…</span>
</div>`,
  overlay: `<div style="position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: grid; place-items: center">
  <zen-loading size="xl" color="current" />
</div>`,
};

/** Loading demo — the same sections and examples as React's demos/loading.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Loading, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Loading</h1>
      <p class="lede">
        Animated spinner: a plain SVG with <code>animate-spin</code>. Has a visually-hidden label so screen readers
        announce "Loading".
      </p>

      <section class="demo-section">
        <h2>1. Default</h2>
        <zen-code-example title="md primary spinner with sr-only 'Loading' label" [code]="code.default">
          <zen-loading />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Sizes</h2>
        <zen-code-example title="sm · md · lg · xl" [code]="code.sizes">
          <zen-loading size="sm" />
          <zen-loading size="md" />
          <zen-loading size="lg" />
          <zen-loading size="xl" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Colors</h2>
        <zen-code-example
          title="primary · neutral · info · success · warning · error · current"
          description='Use "current" to inherit the surrounding text color — useful when nesting Loading inside a Button.'
          [code]="code.colors"
        >
          @for (c of colors; track c) {
            <zen-loading [color]="c" size="lg" [label]="'Loading ' + c" />
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Inside a Button</h2>
        <zen-code-example title='color="current" inherits the button&#39;s text color' [code]="code.button">
          <button zenButton disabled>
            <zen-loading color="current" size="sm" label="" />
            Saving…
          </button>
          <button zenButton variant="outline" disabled>
            <zen-loading color="current" size="sm" label="" />
            Loading…
          </button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Decorative (no announcement)</h2>
        <zen-code-example
          title='label="" marks it presentational so the parent provides semantics'
          description='Useful when the surrounding element already says "Loading" or carries aria-busy.'
          [code]="code.decorative"
        >
          <div aria-busy="true" style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.875rem">
            <zen-loading label="" />
            <span>Fetching results…</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Full-page overlay pattern</h2>
        <zen-code-example title="Compose with a wrapper for blocking states" [code]="code.overlay">
          <div
            style="position: relative; width: 240px; height: 80px; background: var(--zen-color-muted); border-radius: var(--zen-radius-md); display: grid; place-items: center"
          >
            <zen-loading size="lg" color="primary" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LoadingDemo {
  protected readonly code = CODE;
  protected readonly colors = COLORS;
}

import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Rating } from "../components/survey/rating";
import { CodeExample } from "./demo-helpers";

const CODE = {
  half: `rating = signal(2.5);

<zen-rating allowHalf [(value)]="rating" label="Rate the venue" showValue />`,
  uncontrolled: `<zen-rating
  [defaultValue]="0"
  (valueChange)="log($event)"
  label="Rate the support agent"
/>`,
  controlled: `stars = signal(0);
<zen-rating [(value)]="stars" />`,
  sizes: `<zen-rating size="sm" [defaultValue]="3" />
<zen-rating size="md" [defaultValue]="3" />
<zen-rating size="lg" [defaultValue]="3" />`,
  max: `<zen-rating max="3" [defaultValue]="2" />
<zen-rating max="10" [defaultValue]="7" size="sm" showValue />`,
  readOnly: `<zen-rating [value]="4" readOnly />`,
  disabled: `<zen-rating [value]="3" disabled />`,
};

/** Rating demo — the same sections and examples as React's demos/rating.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Rating, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Rating</h1>
      <p class="lede">
        5-star (or N-star) rating input. Hover preview tints stars up to the pointer; click commits. Click an
        already-selected star to clear (toggle via <code>allowClear</code>). Semantically a radiogroup so screen readers
        announce "1 of 5" / "2 of 5" on arrow-key nav.
      </p>

      <section class="demo-section">
        <h2>0. Half stars</h2>
        <zen-code-example
          title="allowHalf — each star becomes two options"
          description="The stars stay whole; it is the options that halve. Each star grows a left and a right hit target, the arrow keys step by 0.5, and the radios announce '2.5 stars' rather than a bare number. Everything else — hover preview, click-to-clear, the radiogroup — is unchanged."
          [code]="code.half"
        >
          <div style="display: flex; flex-direction: column; gap: 10px">
            <zen-rating allowHalf [(value)]="half" label="Rate the venue" size="lg" showValue />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">value → <code>{{ half() }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>1. Default — uncontrolled</h2>
        <zen-code-example title="defaultValue + listen via (valueChange)" [code]="code.uncontrolled">
          <zen-rating [defaultValue]="0" label="Rate the support agent" showValue />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled</h2>
        <zen-code-example title="[(value)] for external state — or [formControl] / [formField]" [code]="code.controlled">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-rating [(value)]="stars" label="Rate your last delivery" showValue />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">Current rating: <code>{{ stars() }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title='size="sm" | "md" | "lg"' [code]="code.sizes">
          <div style="display: flex; flex-direction: column; gap: 8px">
            @for (s of sizes; track s) {
              <div style="display: flex; align-items: center; gap: 12px">
                <code style="width: 50px; font-size: 0.75rem; color: var(--zen-color-muted-fg)">{{ s }}</code>
                <zen-rating [size]="s" [defaultValue]="3" [label]="'Size ' + s + ' demo'" />
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Custom max</h2>
        <zen-code-example
          title="max changes the star count"
          description="Useful for 3-point feedback (good / mid / bad) or 10-point reviews."
          [code]="code.max"
        >
          <div style="display: flex; flex-direction: column; gap: 12px">
            <zen-rating max="3" [defaultValue]="2" label="3-point rating" />
            <zen-rating max="10" [defaultValue]="7" size="sm" showValue label="10-point rating" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Read-only (display)</h2>
        <zen-code-example
          title="readOnly disables interaction but stays full opacity"
          description="Use when displaying an existing rating in a list or detail page."
          [code]="code.readOnly"
        >
          <div style="display: flex; flex-direction: column; gap: 6px">
            <zen-rating [value]="4" readOnly label="Driver rating" showValue />
            <zen-rating [value]="5" readOnly label="Product rating" showValue />
            <zen-rating [value]="2" readOnly label="Experience" showValue />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled</h2>
        <zen-code-example title="disabled + faded" [code]="code.disabled">
          <zen-rating [value]="3" disabled label="Locked rating" showValue />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class RatingDemo {
  protected readonly code = CODE;
  protected readonly sizes = ["sm", "md", "lg"] as const;
  protected readonly stars = signal(0);
  protected readonly half = signal(2.5);
}

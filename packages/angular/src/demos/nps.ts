import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NPS } from "../components/survey/nps";
import { CodeExample } from "./demo-helpers";

const CODE = {
  uncontrolled: `<zen-nps
  [defaultValue]="8"
  (valueChange)="log('nps:', $event)"
/>`,
  controlled: `score = signal<number | null>(null);
<zen-nps
  [(value)]="score"
  label="Would you recommend Algorisys to a colleague?"
/>`,
  anchors: `<zen-nps
  label="How satisfied were you with the onboarding?"
  lowLabel="Very dissatisfied"
  highLabel="Very satisfied"
/>`,
  noBucket: `<zen-nps [defaultValue]="6" [showBucket]="false" />`,
  readOnly: `<zen-nps [value]="9" readOnly />`,
  disabled: `<zen-nps [value]="7" disabled />`,
};

/**
 * NPS demo — the same sections and examples as React's demos/nps.tsx. An
 * unanswered score is `null` here, not `undefined` (see the component).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NPS, CodeExample],
  template: `
    <div class="demo-page">
      <h1>NPS</h1>
      <p class="lede">
        Net Promoter Score input — the canonical "How likely are you to recommend us?" question rendered as an 0–10 strip.
        Buckets are color-coded per the standard NPS definition (0–6 detractors, 7–8 passives, 9–10 promoters); the
        selected score gets the saturated equivalent of its bucket.
      </p>

      <section class="demo-section">
        <h2>1. Default — uncontrolled</h2>
        <zen-code-example title="defaultValue + listen via (valueChange)" [code]="code.uncontrolled">
          <zen-nps [defaultValue]="8" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled — feedback prompt</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.controlled">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-nps [(value)]="score" label="Would you recommend Algorisys to a colleague?" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              {{ score() === null ? "(no answer yet)" : "User answered " + score() + "." }}
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Custom anchor labels</h2>
        <zen-code-example title="Override the question and the low/high anchors" [code]="code.anchors">
          <zen-nps
            label="How satisfied were you with the onboarding?"
            lowLabel="Very dissatisfied"
            highLabel="Very satisfied"
            [defaultValue]="9"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Without bucket caption</h2>
        <zen-code-example
          title="[showBucket]=&quot;false&quot; hides the 'You're a Promoter' line"
          description="Useful when the survey aggregates results and you don't want to nudge the user with bucket labels."
          [code]="code.noBucket"
        >
          <zen-nps [defaultValue]="6" [showBucket]="false" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Read-only (display)</h2>
        <zen-code-example title="readOnly disables interaction; used for showing aggregated results" [code]="code.readOnly">
          <div style="display: flex; flex-direction: column; gap: 14px">
            <zen-nps [value]="9" readOnly label="Q1 NPS — last quarter" />
            <zen-nps [value]="5" readOnly label="Mobile NPS — last quarter" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled</h2>
        <zen-code-example title="disabled + faded" [code]="code.disabled">
          <zen-nps [value]="7" disabled />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class NpsDemo {
  protected readonly code = CODE;
  protected readonly score = signal<number | null>(null);
}

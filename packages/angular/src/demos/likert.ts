import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Likert, type LikertOption } from "../components/survey/likert";
import { CodeExample } from "./demo-helpers";

const FREQUENCY: LikertOption[] = [
  { value: "never", label: "Never" },
  { value: "rarely", label: "Rarely" },
  { value: "sometimes", label: "Sometimes" },
  { value: "often", label: "Often" },
  { value: "always", label: "Always" },
];

const IMPORTANCE: LikertOption[] = [
  { value: "not", label: "Not important" },
  { value: "slightly", label: "Slightly important" },
  { value: "moderately", label: "Moderately important" },
  { value: "very", label: "Very important" },
  { value: "critical", label: "Critical" },
];

/** The scale length is data. A 7-point scale is seven options, not a fork. */
const scalePoints = (n: number): LikertOption[] =>
  Array.from({ length: n }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));

const SENTIMENT: LikertOption[] = [
  { value: "1", label: "Very dissatisfied", renderOption: () => "😞" },
  { value: "2", label: "Dissatisfied", renderOption: () => "😐" },
  { value: "3", label: "Neutral", renderOption: () => "🙂" },
  { value: "4", label: "Satisfied", renderOption: () => "😊" },
  { value: "5", label: "Very satisfied", renderOption: () => "😄" },
];

const SHORT: LikertOption[] = [
  { value: "no", label: "No" },
  { value: "maybe", label: "Maybe" },
  { value: "yes", label: "Yes" },
];

const CODE = {
  basic: `<zen-likert
  question="The onboarding was easy to follow."
  (valueChange)="log($event)"
/>`,
  controlled: `answer = signal<string | null>(null);
<zen-likert
  [(value)]="answer"
  question="Our support response time meets your expectations."
/>`,
  stacked: `<zen-likert
  layout="stacked"
  question="How often do you use the mobile app?"
  [options]="FREQUENCY_OPTIONS"
/>`,
  importance: `IMPORTANCE: LikertOption[] = [
  { value: "not",         label: "Not important" },
  { value: "slightly",    label: "Slightly important" },
  { value: "moderately",  label: "Moderately important" },
  { value: "very",        label: "Very important" },
  { value: "critical",    label: "Critical" },
];

<zen-likert
  question="How important is end-to-end encryption to you?"
  [options]="IMPORTANCE"
  layout="stacked"
/>`,
  short: `<zen-likert
  question="Would you do this again?"
  [options]="[
    { value: 'no',    label: 'No' },
    { value: 'maybe', label: 'Maybe' },
    { value: 'yes',   label: 'Yes' },
  ]"
/>`,
  scale: `points = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));

<zen-likert
  layout="scale"
  [options]="points"
  minLabel="Strongly disagree"
  maxLabel="Strongly agree"
  question="I understand what is expected of me at work."
/>`,
  seven: `scalePoints = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));

<zen-likert layout="scale" [options]="scalePoints(7)" minLabel="Never" maxLabel="Always" />`,
  emoji: `<zen-likert
  layout="scale"
  [options]="[
    { value: '1', label: 'Very dissatisfied', renderOption: () => '😞' },
    { value: '2', label: 'Dissatisfied',      renderOption: () => '😐' },
    { value: '3', label: 'Neutral',           renderOption: () => '🙂' },
    { value: '4', label: 'Satisfied',         renderOption: () => '😊' },
    { value: '5', label: 'Very satisfied',    renderOption: () => '😄' },
  ]"
  question="How was your onboarding experience?"
/>
<!-- renderOption may also return a TemplateRef: () => this.iconTemplate() -->`,
  readOnly: `<zen-likert value="agree" readOnly question="…" />
<zen-likert value="disagree" disabled question="…" />`,
};

/**
 * Likert demo — the same sections and examples as React's demos/likert.tsx.
 * An unanswered scale is `null` here, not `undefined` (see the component).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Likert, CodeExample, RouterLink],
  template: `
    <div class="demo-page">
      <h1>Likert</h1>
      <p class="lede">
        n-point attitudinal scale — the canonical "Strongly disagree → Strongly agree" question shape. Third leg of the
        survey triplet alongside <a routerLink="/rating">Rating</a> and <a routerLink="/nps">NPS</a>. Two layouts ship out
        of the box: a compact <code>segmented</code> pill strip and a more readable <code>stacked</code> radio list.
      </p>

      <section class="demo-section">
        <h2>1. Default — 5-point agree/disagree</h2>
        <zen-code-example title="Segmented layout with the standard scale" [code]="code.basic">
          <zen-likert question="The onboarding was easy to follow." />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.controlled">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-likert [(value)]="answer" question="Our support response time meets your expectations." />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">Answer: <code>{{ answer() ?? "(none)" }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Stacked layout</h2>
        <zen-code-example
          title='layout="stacked" — vertical radios with full labels'
          description="Better for accessibility in narrow viewports and for long option labels that don't fit in a pill."
          [code]="code.stacked"
        >
          <zen-likert layout="stacked" question="How often do you use the mobile app?" [options]="frequency" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Custom scale — importance</h2>
        <zen-code-example
          title="Importance scale — Not important → Critical"
          description="Pass your own options array for any attitudinal scale: agreement, frequency, importance, ease, satisfaction, comfort."
          [code]="code.importance"
        >
          <zen-likert question="How important is end-to-end encryption to you?" [options]="importance" layout="stacked" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. 3-point variant</h2>
        <zen-code-example
          title="Custom 3-option scale"
          description="Shorter scales reduce cognitive load when the spectrum doesn't have meaningful in-between gradations."
          [code]="code.short"
        >
          <zen-likert question="Would you do this again?" [options]="short" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Numeric scale (layout="scale")</h2>
        <zen-code-example
          title="A linear scale, anchored at both ends"
          description="The mark sits above the control and minLabel / maxLabel name the ends — a bare 1–5 row means nothing without them. They are captions only; the radiogroup's accessible name still comes from question."
          [code]="code.scale"
        >
          <div style="display: flex; flex-direction: column; gap: 14px; width: 100%">
            <zen-likert
              layout="scale"
              [options]="five"
              minLabel="Strongly disagree"
              maxLabel="Strongly agree"
              [(value)]="scale"
              question="I understand what is expected of me at work."
            />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">answer → <code>{{ scale() ?? "—" }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Scale length is data, not markup</h2>
        <zen-code-example
          title="A 7-point scale is seven options"
          description="Nothing about the layout assumes five. Hardcoding [1,2,3,4,5] beside a variable-length data model is how a 7-point scale gets stored and rendered as 5, silently losing answers."
          [code]="code.seven"
        >
          <div style="display: flex; flex-direction: column; gap: 14px; width: 100%">
            <zen-likert
              layout="scale"
              [options]="seven"
              minLabel="Never"
              maxLabel="Always"
              [(value)]="sevenAnswer"
              question="How often do you get feedback on your work?"
            />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">answer → <code>{{ sevenAnswer() ?? "—" }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Emoji scale (renderOption)</h2>
        <zen-code-example
          title="A custom mark, with the answer still announced"
          description="renderOption replaces the option's visible text with text or an ng-template. It is rendered aria-hidden and label stays the accessible name — a screen reader announcing 'slightly smiling face' instead of 'Neutral' is not the answer the respondent gave. Keyboard nav is the same radiogroup as every other layout."
          [code]="code.emoji"
        >
          <div style="display: flex; flex-direction: column; gap: 14px; width: 100%">
            <zen-likert layout="scale" [options]="sentiment" [(value)]="sentimentAnswer" question="How was your onboarding experience?" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">answer → <code>{{ sentimentLabel() }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. Read-only / disabled</h2>
        <zen-code-example title="Display existing answers or lock the control" [code]="code.readOnly">
          <div style="display: flex; flex-direction: column; gap: 14px">
            <zen-likert value="agree" readOnly question="Q1 — Read-only display" />
            <zen-likert value="disagree" disabled question="Q2 — Disabled" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LikertDemo {
  protected readonly code = CODE;
  protected readonly frequency = FREQUENCY;
  protected readonly importance = IMPORTANCE;
  protected readonly short = SHORT;
  protected readonly five = scalePoints(5);
  protected readonly seven = scalePoints(7);
  protected readonly sentiment = SENTIMENT;
  protected readonly answer = signal<string | null>(null);
  protected readonly scale = signal<string | null>(null);
  protected readonly sevenAnswer = signal<string | null>(null);
  protected readonly sentimentAnswer = signal<string | null>(null);
  protected readonly sentimentLabel = computed(() => SENTIMENT.find((o) => o.value === this.sentimentAnswer())?.label ?? "—");
}

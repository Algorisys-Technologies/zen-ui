import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Slider, type SliderMark } from "../components/slider/slider";
import { CodeExample } from "./demo-helpers";

const FREQ_MARKS: SliderMark[] = [
  { value: 1, label: "Never" },
  { value: 2 },
  { value: 3, label: "Sometimes" },
  { value: 4 },
  { value: 5, label: "Always" },
];

const CODE = {
  marks: `<zen-slider
  [defaultValue]="[3]"
  [min]="1"
  [max]="5"
  [step]="1"
  [marks]="[
    { value: 1, label: 'Never' },
    { value: 2 },
    { value: 3, label: 'Sometimes' },
    { value: 4 },
    { value: 5, label: 'Always' },
  ]"
/>`,
  basic: `v = signal([50]);

<zen-slider [(value)]="v" [max]="100" [step]="1" />`,
  uncontrolled: `<zen-slider [defaultValue]="[33]" [max]="100" [step]="1" />`,
  range: `r = signal([20, 80]);

<zen-slider [(value)]="r" [min]="0" [max]="100" [step]="5" />`,
  step: `<zen-slider [defaultValue]="[40]" [min]="0" [max]="100" [step]="10" />`,
  disabled: `<zen-slider [defaultValue]="[60]" disabled />`,
  colors: `<zen-slider [defaultValue]="[60]" class="[&_[data-orientation=horizontal]>span]:bg-zen-success" />`,
  vertical: `<div style="height: 200px">
  <zen-slider orientation="vertical" [defaultValue]="[40]" />
</div>`,
  spoken: `const FREQUENCY = ["Never", "Rarely", "Sometimes", "Often", "Always"];
readonly frequencyText = (v: number) => FREQUENCY[v - 1];
readonly frequencyMarks = FREQUENCY.map((label, i) => ({ value: i + 1, label }));

<zen-slider
  aria-label="How often"
  [defaultValue]="[3]"
  [min]="1"
  [max]="5"
  [marks]="frequencyMarks"
  [getAriaValueText]="frequencyText"
/>`,
};

const FREQUENCY = ["Never", "Rarely", "Sometimes", "Often", "Always"];

/** Slider demo — the same sections and examples as React's demos/slider.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Slider, CodeExample],
  styles: `
    .box { width: 100%; max-width: 360px; }
    .readout { margin-top: 8px; font-size: 0.8125rem; color: var(--zen-color-muted-fg); }
  `,
  template: `
    <div class="demo-page">
      <h1>Slider</h1>
      <p class="lede">
        Single-thumb or multi-thumb range slider with Radix Slider's behaviour: keyboard control (Arrow / PgUp / PgDn / Home /
        End), pointer drag, ARIA, RTL, vertical orientation, and native form submission. Works with <code>[(value)]</code>,
        reactive forms and signal forms; <code>(valueCommit)</code> fires once when a drag or key press settles.
      </p>

      <section class="demo-section">
        <h2>0. Marks</h2>
        <zen-code-example
          title="Ticks along the track, with optional labels"
          description="Marks are decoration over the scale, not the scale itself — step still decides which values are reachable, so a mark at a value step cannot land on would draw a tick the thumb can never sit on. A mark with no label is just a tick. Horizontal only."
          [code]="code.marks"
        >
          <div style="width: 100%; max-width: 460px; padding-bottom: 8px">
            <zen-slider aria-label="How often" [(value)]="freq" [min]="1" [max]="5" [step]="1" [marks]="freqMarks" />
            <p class="zen-mt-8 zen-mb-0 zen-text-xs zen-text-zen-muted-fg">value → <code>{{ freq()[0] }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>1. Basic (single-thumb, controlled)</h2>
        <zen-code-example title="value as a [number] tuple" [code]="code.basic">
          <div class="box">
            <zen-slider aria-label="Volume" [(value)]="volume" [max]="100" [step]="1" />
            <div class="readout">volume: {{ volume()[0] }}</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Uncontrolled</h2>
        <zen-code-example title="defaultValue" [code]="code.uncontrolled">
          <div class="box"><zen-slider aria-label="Uncontrolled" [defaultValue]="[33]" [max]="100" [step]="1" /></div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Range (multi-thumb)</h2>
        <zen-code-example title="defaultValue with two numbers becomes a range" [code]="code.range">
          <div class="box">
            <zen-slider [(value)]="range" [min]="0" [max]="100" [step]="5" />
            <div class="readout">range: {{ range()[0] }} – {{ range()[1] }}</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Custom step</h2>
        <zen-code-example title="step=10 snaps to multiples of 10" [code]="code.step">
          <div class="box"><zen-slider aria-label="Step 10" [defaultValue]="[40]" [min]="0" [max]="100" [step]="10" /></div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled</h2>
        <zen-code-example title="disabled input" [code]="code.disabled">
          <div class="box"><zen-slider aria-label="Disabled" [defaultValue]="[60]" disabled /></div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Custom colors via class</h2>
        <zen-code-example title="Override the range fill" [code]="code.colors">
          <div class="box" style="display: grid; gap: 0.75rem">
            <zen-slider
              aria-label="Success"
              [defaultValue]="[60]"
              class="[&_[data-orientation=horizontal]>span]:zen-bg-zen-success [&_[role=slider]]:zen-border-zen-success"
            />
            <zen-slider
              aria-label="Warning"
              [defaultValue]="[40]"
              class="[&_[data-orientation=horizontal]>span]:zen-bg-zen-warning [&_[role=slider]]:zen-border-zen-warning"
            />
            <zen-slider
              aria-label="Error"
              [defaultValue]="[80]"
              class="[&_[data-orientation=horizontal]>span]:zen-bg-zen-error [&_[role=slider]]:zen-border-zen-error"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Vertical orientation</h2>
        <zen-code-example title='orientation="vertical"' description="Container must give the slider an explicit height." [code]="code.vertical">
          <div style="height: 180px; display: flex; align-items: center; justify-content: center; padding: 0 0.75rem">
            <zen-slider aria-label="Vertical" orientation="vertical" [defaultValue]="[40]" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Spoken values</h2>
        <zen-code-example
          title="getAriaValueText: what a screen reader says for the value"
          description="Without it a screen reader reads the number: 3. With it, the word the number stands for: Sometimes. It becomes each thumb's aria-valuetext, and gets the thumb's index too, for a range."
          [code]="code.spoken"
        >
          <div class="box" style="padding-bottom: 8px">
            <zen-slider
              aria-label="How often"
              [defaultValue]="[3]"
              [min]="1"
              [max]="5"
              [marks]="frequencyMarks"
              [getAriaValueText]="frequencyText"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SliderDemo {
  protected readonly code = CODE;
  protected readonly freqMarks = FREQ_MARKS;
  protected readonly volume = signal([50]);
  protected readonly range = signal([20, 80]);
  protected readonly freq = signal([3]);
  protected readonly frequencyMarks: SliderMark[] = FREQUENCY.map((label, i) => ({ value: i + 1, label }));
  protected readonly frequencyText = (v: number) => FREQUENCY[v - 1]!;
}

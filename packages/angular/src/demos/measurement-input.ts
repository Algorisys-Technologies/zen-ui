import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import type { MeasurementJudgement } from "@algorisys/zen-ui-core/measurement";
import { MeasurementInput } from "../components/measurement-input/measurement-input";
import { LocaleProvider } from "../components/locale/locale";
import { CodeExample } from "./demo-helpers";

const STACK = { display: "grid", gap: "24px", width: "100%" };
const bore = { nominal: 10, lower: 9.9, upper: 10.1, warnLower: 9.95, warnUpper: 10.05 };

const CODE = {
  twoSided: `<zen-measurement-input
  label="Bore diameter" unit="mm"
  [spec]="{ nominal: 10, lower: 9.9, upper: 10.1, warnLower: 9.95, warnUpper: 10.05 }"
  (change)="record($event.value, $event.judgement.verdict)"
/>`,
  oneSided: `<zen-measurement-input label="Bolt torque" unit="Nm" [spec]="{ lower: 40 }" />
<zen-measurement-input label="Burr height" unit="mm" [spec]="{ upper: 0.2, nominal: 0 }" />`,
  locale: `<zen-locale-provider locale="de-DE">
  <zen-measurement-input label="Bohrung" unit="mm" [spec]="bore" />
</zen-locale-provider>`,
};

/** MeasurementInput demo — the same sections and examples as React's demos/measurement-input.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MeasurementInput, LocaleProvider, CodeExample],
  template: `
    <div class="demo-page">
      <h1>MeasurementInput</h1>
      <p class="lede">
        An inspection reading checked against its limits as it is typed. The verdict is in words with an icon, and a scale
        shows the tolerance band, the warning band inside it, the nominal and the reading.
      </p>

      <section class="demo-section">
        <h2>1. Two-sided with a warning band</h2>
        <zen-code-example title="spec: nominal, limits, and an optional warning band" [code]="code.twoSided" [previewStyle]="stack">
          <p description>
            Try <code>10.02</code> (within tolerance), <code>10.07</code> (near the upper limit), <code>10.12</code> (out),
            and <code>1000</code>: the scale is built from the limits, so a typo is pinned to the end and marked off the
            scale instead of squashing the band to nothing.
          </p>
          <zen-measurement-input label="Bore diameter" unit="mm" [spec]="bore" [defaultValue]="10.02" (change)="last.set($event)" />
          <p class="zen-m-0 zen-text-sm zen-tabular-nums">onChange: {{ lastText() }}</p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. One-sided specs</h2>
        <zen-code-example title="a minimum or a maximum alone" [code]="code.oneSided" [previewStyle]="stack">
          <zen-measurement-input label="Bolt torque" unit="Nm" [spec]="{ lower: 40 }" [defaultValue]="38" />
          <zen-measurement-input label="Burr height" unit="mm" [spec]="{ upper: 0.2, nominal: 0 }" [defaultValue]="0.05" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Decimals in the user's locale</h2>
        <zen-code-example title="input and limits follow LocaleProvider" [code]="code.locale" [previewStyle]="stack">
          <p description>In German the decimal separator is a comma: type <code>10,07</code>.</p>
          <zen-locale-provider locale="de-DE">
            <zen-measurement-input label="Bohrung" unit="mm" [spec]="bore" />
          </zen-locale-provider>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class MeasurementInputDemo {
  protected readonly code = CODE;
  protected readonly stack = STACK;
  protected readonly bore = bore;
  protected readonly last = signal<{ value: number | null; judgement: MeasurementJudgement } | undefined>(undefined);
  protected lastText(): string {
    const l = this.last();
    return l ? `${l.value} → ${l.judgement.verdict ?? "no verdict"}` : "—";
  }
}

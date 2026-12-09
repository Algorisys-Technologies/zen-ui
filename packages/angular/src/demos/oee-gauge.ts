import { ChangeDetectionStrategy, Component } from "@angular/core";
import { oeeFromCounts } from "@algorisys/zen-ui-core/oee";
import { OeeGauge } from "../components/oee-gauge/oee-gauge";
import { CodeExample } from "./demo-helpers";

const ROW = { display: "flex", "flex-wrap": "wrap", gap: "32px", "align-items": "flex-start" };

const CODE = {
  bands: `<zen-oee-gauge [value]="0.52" />
<zen-oee-gauge [value]="0.724" />
<zen-oee-gauge [value]="0.88" />
<zen-oee-gauge [value]="null" />`,
  counts: `const r = oeeFromCounts({
  plannedTime: 480,   // minutes scheduled
  runTime: 420,       // minutes it actually ran
  idealCycleTime: 1,  // fastest minutes per part
  totalCount: 380,
  goodCount: 361,
});

<zen-oee-gauge label="Press 4" [value]="r.oee" [factors]="r" />`,
  hide: `oeeFromCounts({ plannedTime: 480, runTime: 0, idealCycleTime: 1, totalCount: 0, goodCount: 0 });
// { availability: 0, performance: null, quality: null, oee: 0 }`,
  sizes: `<zen-oee-gauge size="sm" [value]="0.724" />
<zen-oee-gauge size="lg" [value]="0.724" />`,
  targets: `<zen-oee-gauge [value]="0.724" [bands]="{ fair: 0.55, good: 0.7 }" />`,
};

/** OeeGauge demo — the same sections and examples as React's demos/oee-gauge.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OeeGauge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>OeeGauge</h1>
      <p class="lede">
        Overall Equipment Effectiveness as a half-circle gauge: Availability × Performance × Quality. The number is always
        printed and the band always named in words, so the colour repeats them rather than carrying them alone.
      </p>

      <section class="demo-section">
        <h2>1. The three bands, and no data</h2>
        <zen-code-example
          title="value is a fraction; null means nothing to show"
          description="The ring outside the track marks where the bands change. null draws an empty track and a dash — never a 0, which would read as the worst shift of the year for one nobody measured."
          [code]="code.bands"
          [previewStyle]="row"
        >
          <zen-oee-gauge [value]="0.52" />
          <zen-oee-gauge [value]="0.724" />
          <zen-oee-gauge [value]="0.88" />
          <zen-oee-gauge [value]="null" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. From counts and times</h2>
        <zen-code-example title="oeeFromCounts gives OEE and its factors; pass both" [code]="code.counts" [previewStyle]="row">
          <zen-oee-gauge label="Press 4" [value]="shift.oee" [factors]="shift" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. What it will not hide</h2>
        <zen-code-example
          title="unknown factors are dashes; Performance over 100% is printed as it is"
          description="A machine that never ran has an OEE of 0 but no Performance or Quality — there was no run to measure. On the right, the ideal cycle time is set slower than the machine really runs, so Performance reads 113% and OEE an impossible 103%. The gauge fills its arc and prints both as they are, rather than clamping to 100%, because those numbers are how anyone finds the bad master data."
          [code]="code.hide"
          [previewStyle]="row"
        >
          <zen-oee-gauge label="Never ran" [value]="neverRan.oee" [factors]="neverRan" />
          <zen-oee-gauge label="Ideal cycle too slow" [value]="overspeed.oee" [factors]="overspeed" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Sizes</h2>
        <zen-code-example title="sm for a tile, md by default, lg for a wall board" [code]="code.sizes" [previewStyle]="rowEnd">
          <zen-oee-gauge size="sm" [value]="0.724" />
          <zen-oee-gauge size="md" [value]="0.724" />
          <zen-oee-gauge size="lg" [value]="0.724" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. A plant's own targets</h2>
        <zen-code-example
          title="bands moves where near and on target start"
          description="85% and 65% are the figures usually quoted, not a standard. The same 72.4% is on target for a plant whose goal is 70%."
          [code]="code.targets"
          [previewStyle]="row"
        >
          <zen-oee-gauge label="Default targets" [value]="0.724" />
          <zen-oee-gauge label="Target 70%" [value]="0.724" [bands]="{ fair: 0.55, good: 0.7 }" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class OeeGaugeDemo {
  protected readonly code = CODE;
  protected readonly row = ROW;
  protected readonly rowEnd = { ...ROW, "align-items": "flex-end" };
  // 480 min planned, 420 run, ideal 1 min/part, 380 made, 361 good.
  protected readonly shift = oeeFromCounts({ plannedTime: 480, runTime: 420, idealCycleTime: 1, totalCount: 380, goodCount: 361 });
  protected readonly neverRan = oeeFromCounts({ plannedTime: 480, runTime: 0, idealCycleTime: 1, totalCount: 0, goodCount: 0 });
  protected readonly overspeed = oeeFromCounts({ plannedTime: 480, runTime: 450, idealCycleTime: 1.5, totalCount: 340, goodCount: 330 });
}

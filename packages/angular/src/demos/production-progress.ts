import { ChangeDetectionStrategy, Component } from "@angular/core";
import { ProductionProgress } from "../components/production-progress/production-progress";
import { CodeExample } from "./demo-helpers";

const STACK = { display: "grid", gap: "20px", width: "100%", "max-width": "36rem" };

const CODE = {
  basic: `<zen-production-progress label="WO-10042 · Bracket" [target]="500" [good]="361" [scrap]="19" />`,
  ends: `<zen-production-progress [target]="5000" [good]="3" />
<zen-production-progress [target]="500" [good]="512" [scrap]="8" />`,
  cartons: `<zen-production-progress
  label="WO-10042 · packing"
  [target]="500" [good]="361"
  [segments]="{ size: 12, count: 42, unit: 'cartons' }"
/>`,
  row: `<zen-production-progress size="sm" hideText [target]="500" [good]="361" [scrap]="19" />`,
};

/** ProductionProgress demo — the same sections and examples as React's demos/production-progress.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductionProgress, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ProductionProgress</h1>
      <p class="lede">
        A work order's good and scrap counts against its target. Colour says what the parts are — good or scrap — not how
        far along the order is: whether 60% is on time is the schedule's question, not the bar's.
      </p>

      <section class="demo-section">
        <h2>1. Good, scrap and what is left</h2>
        <zen-code-example
          title="scrap is drawn, and does not count toward the target"
          description="The second order has made 480 parts, but 40 were scrap: 60 to go, not 20."
          [code]="code.basic"
          [previewStyle]="stack"
        >
          <zen-production-progress label="WO-10042 · Bracket" [target]="500" [good]="361" [scrap]="19" />
          <zen-production-progress label="WO-10043 · Hinge plate" [target]="500" [good]="440" [scrap]="40" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The ends</h2>
        <zen-code-example
          title="not started, barely started, done, and over"
          description="3 of 5,000 still gets a 2px sliver: an empty bar means nobody has begun, which is a different fact. Past the target the bar is full and the line says by how much."
          [code]="code.ends"
          [previewStyle]="stack"
        >
          <zen-production-progress label="Not started" [target]="5000" [good]="0" />
          <zen-production-progress label="Barely started" [target]="5000" [good]="3" />
          <zen-production-progress label="Done" [target]="500" [good]="500" [scrap]="6" />
          <zen-production-progress label="Over target" [target]="500" [good]="512" [scrap]="8" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Counting cartons</h2>
        <zen-code-example title="segments: a row of units the good count fills" [code]="code.cartons" [previewStyle]="stack">
          <zen-production-progress
            label="WO-10042 · packing"
            [target]="500"
            [good]="361"
            [segments]="{ size: 12, count: 42, unit: 'cartons' }"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. In a table row</h2>
        <zen-code-example title="size sm with hideText; the counts stay in the accessible text" [code]="code.row" [previewStyle]="stack">
          <zen-production-progress size="sm" hideText label="WO-10042" [target]="500" [good]="361" [scrap]="19" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ProductionProgressDemo {
  protected readonly code = CODE;
  protected readonly stack = STACK;
}

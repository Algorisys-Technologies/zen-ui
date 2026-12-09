import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
  MicroBarChart,
  MicroBulletChart,
  MicroDeltaChart,
  MicroLineChart,
  MicroRadialChart,
} from "../components/micro-chart/micro-chart";
import { CodeExample } from "./demo-helpers";

const REVENUE = [12, 15, 11, 18, 16, 22, 19, 25];
const CHURN = [8, 7, 9, 6, 7, 5, 6, 4];

const ROWS = [
  { name: "EMEA", series: [12, 15, 11, 18, 16, 22], quota: 82, target: 75, from: 40, to: 52 },
  { name: "Americas", series: [20, 18, 21, 17, 15, 14], quota: 61, target: 75, from: 55, to: 47 },
  { name: "APAC", series: [5, 8, 9, 12, 14, 19], quota: 94, target: 75, from: 22, to: 38 },
];

const CODE = {
  shapes: `<zen-micro-line-chart   [values]="[12, 15, 11, 18, 16, 22]" />
<zen-micro-bar-chart    [values]="[12, 15, 11, 18, 16, 22]" />
<zen-micro-bullet-chart [value]="82" [target]="75" />
<zen-micro-delta-chart  [from]="40" [to]="52" />
<zen-micro-radial-chart [value]="72" showValue />`,
  delta: `<zen-micro-delta-chart [from]="40" [to]="52" />              <!-- up   -> success -->
<zen-micro-delta-chart [from]="55" [to]="47" />              <!-- down -> error -->

<!-- up is bad here, so say so: -->
<zen-micro-delta-chart [from]="2.1" [to]="3.4" color="error" />`,
  table: `<td><zen-micro-line-chart [values]="row.series" [width]="64" [height]="20" /></td>
<td><zen-micro-bullet-chart [value]="row.quota" [target]="75" [width]="64" /></td>`,
  colour: `<zen-micro-line-chart [values]="data" color="success" />
<zen-micro-line-chart [values]="data" area />

<!-- or just inherit: -->
<span class="zen-text-zen-warning"><zen-micro-bar-chart [values]="data" /></span>`,
  a11y: `<zen-micro-bullet-chart [value]="82" [target]="75" />
<!-- -> aria-label="82 of 100, target 75" -->

<zen-micro-line-chart [values]="data" label="Revenue, last 8 quarters" />`,
};

/** Micro charts demo — the same sections and examples as React's demos/micro-chart.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MicroLineChart, MicroBarChart, MicroBulletChart, MicroDeltaChart, MicroRadialChart, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Micro charts</h1>
      <p class="lede">
        Trend marks small enough to live inside something else — a table cell, a card, a list row. Not small versions of
        <code>Chart</code>: there is no axis, no legend and no tooltip, because everything that would explain the number
        is already in the row around it.
      </p>

      <section class="demo-section">
        <h2>1. The five shapes</h2>
        <zen-code-example
          title="Each answers a different question"
          description="Line for a series you read as a shape; bar for a series where the individual values matter; bullet for one value against a target; delta for a comparison of exactly two; radial for one value as a proportion of a whole. Fiori ships nine — Harvey ball, comparison and stacked bar are restatements of radial and bar with fewer affordances, so they are not here."
          [code]="code.shapes"
        >
          <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-8">
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-line-chart [values]="revenue" />
              <span class="zen-text-xs zen-text-zen-muted-fg">line</span>
            </div>
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-bar-chart [values]="revenue" />
              <span class="zen-text-xs zen-text-zen-muted-fg">bar</span>
            </div>
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-bullet-chart [value]="82" [target]="75" />
              <span class="zen-text-xs zen-text-zen-muted-fg">bullet</span>
            </div>
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-delta-chart [from]="40" [to]="52" />
              <span class="zen-text-xs zen-text-zen-muted-fg">delta</span>
            </div>
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-radial-chart [value]="72" showValue />
              <span class="zen-text-xs zen-text-zen-muted-fg">radial</span>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Delta colours itself</h2>
        <zen-code-example
          title="Direction is the point, so the caller does not paint it"
          description="A rise is success and a fall is error, derived from the numbers rather than passed in — letting a caller paint a fall green would defeat the component. Pass color explicitly only when up is bad: cost, error rate, latency, churn. That is the one case where the default would lie."
          [code]="code.delta"
        >
          <div class="zen-flex zen-flex-wrap zen-items-end zen-gap-8">
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-delta-chart [from]="40" [to]="52" />
              <span class="zen-text-xs zen-text-zen-muted-fg">40 → 52</span>
            </div>
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-delta-chart [from]="55" [to]="47" />
              <span class="zen-text-xs zen-text-zen-muted-fg">55 → 47</span>
            </div>
            <div class="zen-flex zen-flex-col zen-items-center zen-gap-1">
              <zen-micro-delta-chart [from]="2.1" [to]="3.4" color="error" />
              <span class="zen-text-xs zen-text-zen-muted-fg">churn up (bad)</span>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Where they actually go</h2>
        <zen-code-example
          title="Inside a table cell"
          description="This is the case micro charts exist for. They are sized in px and sit in text flow, so they align on the baseline of the row without stretching the cell. A percentage width would collapse in a cell that has not been measured, which is why there isn't one."
          [code]="code.table"
        >
          <table class="zen-w-full zen-text-sm">
            <thead>
              <tr class="zen-border-b zen-border-zen-border zen-text-xs zen-text-zen-muted-fg">
                <th class="zen-px-2 zen-py-2 zen-text-start">Region</th>
                <th class="zen-px-2 zen-py-2 zen-text-start">Trend</th>
                <th class="zen-px-2 zen-py-2 zen-text-start">Quota</th>
                <th class="zen-px-2 zen-py-2 zen-text-start">Change</th>
              </tr>
            </thead>
            <tbody>
              @for (r of rows; track r.name) {
                <tr class="zen-border-b zen-border-zen-border last:zen-border-0">
                  <td class="zen-px-2 zen-py-3">{{ r.name }}</td>
                  <td class="zen-px-2 zen-py-3"><zen-micro-line-chart [values]="r.series" [width]="64" [height]="20" /></td>
                  <td class="zen-px-2 zen-py-3"><zen-micro-bullet-chart [value]="r.quota" [target]="r.target" [width]="64" /></td>
                  <td class="zen-px-2 zen-py-3"><zen-micro-delta-chart [from]="r.from" [to]="r.to" [width]="48" [height]="20" /></td>
                </tr>
              }
            </tbody>
          </table>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Colour and area</h2>
        <zen-code-example
          title="color takes the semantic scale, not a hex"
          description="The same six words the rest of the library uses — primary, success, warning, error, info, muted — so a micro chart cannot drift away from the theme. Fill comes from currentColor, so wrapping one in anything that sets a text colour works too. area fills under a line; it is off by default because at this size it muddies the shape more than it helps."
          [code]="code.colour"
        >
          <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-6">
            <zen-micro-line-chart [values]="revenue" color="success" />
            <zen-micro-line-chart [values]="churn" color="error" />
            <zen-micro-line-chart [values]="revenue" area />
            <zen-micro-bar-chart [values]="churn" color="warning" />
            <zen-micro-radial-chart [value]="40" color="warning" showValue />
            <zen-micro-radial-chart [value]="95" color="success" showValue />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Screen readers get the number</h2>
        <zen-code-example
          title="role='img' with a derived label"
          description="Each chart builds its own label from its data — 'Line chart, 8 points, rising', '82 of 100, target 75', '40 to 52, up 12'. An unlabelled chart is decoration, and a sighted-only trend mark in a table cell is a column a screen-reader user cannot read at all. Override label when the surrounding text does not already say what is being measured."
          [code]="code.a11y"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            Inspect any chart on this page — every one carries <code>role="img"</code> and an <code>aria-label</code>.
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class MicroChartDemo {
  protected readonly code = CODE;
  protected readonly revenue = REVENUE;
  protected readonly churn = CHURN;
  protected readonly rows = ROWS;
}

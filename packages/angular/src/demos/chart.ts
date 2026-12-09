import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Chart } from "../components/chart/chart";
import { CodeExample } from "./demo-helpers";

const DATA = [
  { month: "Jan", spend: 4200, budget: 5000 },
  { month: "Feb", spend: 3800, budget: 5000 },
  { month: "Mar", spend: 5100, budget: 5000 },
  { month: "Apr", spend: 4600, budget: 5200 },
  { month: "May", spend: 6100, budget: 5200 },
  { month: "Jun", spend: 5400, budget: 5500 },
];

const SERIES = [
  { key: "spend", label: "Spend" },
  { key: "budget", label: "Budget" },
];

/** A pie asks a different question, so it gets a different shape of data. */
const RESPONSES = [
  { answer: "Strongly agree", n: 42 },
  { answer: "Agree", n: 68 },
  { answer: "Neutral", n: 31 },
  { answer: "Disagree", n: 14 },
  { answer: "Strongly disagree", n: 5 },
];

const AGREEMENT = [
  "var(--zen-color-success)",
  "var(--zen-color-info)",
  "var(--zen-color-neutral)",
  "var(--zen-color-warning)",
  "var(--zen-color-error)",
];

const CODE = {
  line: `<zen-chart type="line" [data]="data" xKey="month"
  [series]="[{ key: 'spend', label: 'Spend' }, { key: 'budget', label: 'Budget' }]" />`,
  area: `<zen-chart type="area" [data]="data" xKey="month" [series]="series" />`,
  bar: `<zen-chart type="bar" [data]="data" xKey="month" [series]="series" />`,
  pie: `const RESPONSES = [
  { answer: "Strongly agree", n: 42 },
  { answer: "Agree", n: 68 },
  …
];

<zen-chart type="pie" [data]="RESPONSES" xKey="answer" [series]="[{ key: 'n' }]" />`,
  donut: `<zen-chart
  type="donut"
  [data]="RESPONSES"
  xKey="answer"
  [series]="[{ key: 'n' }]"
  [colors]="['var(--zen-color-success)', 'var(--zen-color-info)', 'var(--zen-color-neutral)', 'var(--zen-color-warning)', 'var(--zen-color-error)']"
/>`,
  table: `<!-- rendered by <zen-chart type="pie" …>, visually hidden: -->
<table class="zen-sr-only">
  <caption>Chart data</caption>
  <thead><tr><th>answer</th><th>Value</th><th>Share</th></tr></thead>
  <tbody>
    <tr><th scope="row">Agree</th><td>68</td><td>42.5%</td></tr>
    …
  </tbody>
</table>`,
};

/** Chart demo — the same sections and examples as React's demos/chart.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Chart</h1>
      <p class="lede">
        Line, area, bar, pie and donut, drawn as <strong>native SVG</strong>: this binding uses no chart library at all,
        so there is nothing to install. The layout follows React's (which draws with <code>recharts</code>): five value
        ticks from zero, a dashed grid, monotone curves, the legend underneath. The pie and donut maths lives in
        <code>&#64;algorisys/zen-ui-core/chart</code>, shared with every binding, so they all agree about what a
        percentage is. The plot is one tab stop: arrow keys walk the points, and each is announced.
      </p>

      <section class="demo-section">
        <h2>1. Line</h2>
        <zen-code-example title='type="line"' [code]="code.line">
          <div style="width: 100%">
            <zen-chart type="line" [data]="data" xKey="month" [series]="series" [height]="280" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Area</h2>
        <zen-code-example title='type="area"' [code]="code.area">
          <div style="width: 100%">
            <zen-chart type="area" [data]="data" xKey="month" [series]="series" [height]="280" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Bar</h2>
        <zen-code-example title='type="bar"' [code]="code.bar">
          <div style="width: 100%">
            <zen-chart type="bar" [data]="data" xKey="month" [series]="series" [height]="280" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Pie</h2>
        <zen-code-example
          title='type="pie"'
          description="A pie asks parts-of-a-whole rather than value-over-a-range, so every row is a slice — but it needs no new props for that: xKey already names the label and the first series already names the value. A second series would be a second pie, so only the first is read."
          [code]="code.pie"
        >
          <div style="width: 100%">
            <zen-chart type="pie" [data]="responses" xKey="answer" [series]="[{ key: 'n' }]" [height]="300" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Donut</h2>
        <zen-code-example
          title='type="donut"'
          description="A donut is a pie with a hole, and the hole is the only difference — so it is implied by the type rather than a radius to get wrong. Pass colors to map slices onto meaning: below, agreement is green through red rather than whatever the palette happened to hand out."
          [code]="code.donut"
        >
          <div style="width: 100%">
            <zen-chart type="donut" [data]="responses" xKey="answer" [series]="[{ key: 'n' }]" [colors]="agreement" [height]="300" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. What a screen reader gets</h2>
        <zen-code-example
          title="Every pie ships a data table"
          description="A pie chart is the least accessible thing in a dashboard: the shape carries all of the meaning and none of it survives into audio. An aria-label can say 'Agree 39%, Neutral 18%' — but a listener cannot navigate a sentence, compare two numbers inside it, or come back to one. So the slice data is also published as a real, visually-hidden table. It is in the DOM above; inspect it, or listen to it."
          [code]="code.table"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            The pies above each carry one. Nothing to switch on — an accessible chart that is opt-in is a chart that is
            inaccessible.
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ChartDemo {
  protected readonly data = DATA;
  protected readonly series = SERIES;
  protected readonly responses = RESPONSES;
  protected readonly agreement = AGREEMENT;
  protected readonly code = CODE;
}

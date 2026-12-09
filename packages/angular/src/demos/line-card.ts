import { ChangeDetectionStrategy, Component } from "@angular/core";
import { LineCard } from "../components/line-card/line-card";
import { CodeExample } from "./demo-helpers";

// 10:30 in Pune.
const NOW = Date.UTC(2026, 10, 13, 5, 0);
const M = 60_000;
const GRID = {
  display: "grid",
  gap: "12px",
  width: "100%",
  "align-items": "stretch",
  "grid-template-columns": "repeat(auto-fill, minmax(min(18rem, 100%), 1fr))",
};

const CODE = {
  plant: `<zen-line-card
  name="Line A" href="/lines/a"
  state="running" [since]="stateSince"
  [order]="{ code: 'WO-10042', product: 'Bracket', target: 500, good: 361, scrap: 19 }"
  [perHour]="278" [oee]="0.72" timeZone="Asia/Kolkata"
/>`,
};

/**
 * LineCard demo — the same sections and examples as React's demos/line-card.tsx.
 *
 * The card links are "line-card#line-x", not React's "#line-x": under the demo's
 * <base href> a bare fragment resolves against the base and would leave the page.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineCard, CodeExample],
  template: `
    <div class="demo-page">
      <h1>LineCard</h1>
      <p class="lede">
        One production line at a glance. The last line answers what a supervisor scanning a wall of these is asking: when
        will it finish — or, if it is not moving, what it is doing instead, for how long, and why. Never an ETA from a rate
        the line is not making.
      </p>

      <section class="demo-section">
        <h2>1. A plant's lines</h2>
        <zen-code-example title="state, the order, a rate; href makes the card a link" [code]="code.plant" [previewStyle]="grid">
          <zen-line-card name="Line A" href="line-card#line-a" [now]="now" timeZone="Asia/Kolkata" state="running" [since]="now - 50 * m" [perHour]="278" [oee]="0.72"
            [order]="{ code: 'WO-10042', product: 'Bracket', target: 500, good: 361, scrap: 19 }" />
          <zen-line-card name="Line B" href="line-card#line-b" [now]="now" timeZone="Asia/Kolkata" state="fault" [since]="now - 23 * m" cause="Hydraulic pressure low" [perHour]="240" [oee]="0.48"
            [order]="{ code: 'WO-10051', product: 'Hinge plate', target: 800, good: 412, scrap: 6 }" />
          <zen-line-card name="Line C" href="line-card#line-c" [now]="now" timeZone="Asia/Kolkata" state="setup" [since]="now - 11 * m" cause="Changeover to SKU 4471"
            [order]="{ code: 'WO-10060', product: 'Cover', target: 1200, good: 0 }" />
          <zen-line-card name="Line D" href="line-card#line-d" [now]="now" timeZone="Asia/Kolkata" state="running" [since]="now - 3 * m"
            [order]="{ code: 'WO-10063', product: 'Spacer', target: 300, good: 4 }" />
          <zen-line-card name="Line E" href="line-card#line-e" [now]="now" timeZone="Asia/Kolkata" state="idle" [since]="now - 40 * m"
            [order]="{ code: 'WO-10044', product: 'Bracket', target: 500, good: 500, scrap: 7 }" />
          <zen-line-card name="Line F" href="line-card#line-f" [now]="now" timeZone="Asia/Kolkata" state="unknown" [since]="now - 5 * m - 12000" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LineCardDemo {
  protected readonly code = CODE;
  protected readonly grid = GRID;
  protected readonly now = NOW;
  protected readonly m = M;
}

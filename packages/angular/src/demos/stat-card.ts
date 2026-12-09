import { ChangeDetectionStrategy, Component, computed, input, signal } from "@angular/core";
import { StatCard } from "../components/stat-card/stat-card";
import { Icon } from "../components/icon/icon";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

/**
 * STAND-IN for MicroBarChart, which the Angular binding has not ported yet:
 * the same bars on a zero baseline, at the same size, named the same way. It
 * exists to show StatCard's `chart` slot, not to be a chart component.
 */
@Component({
  selector: "zen-demo-bars",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg role="img" [attr.aria-label]="label()" [attr.width]="width()" [attr.height]="height()" [attr.viewBox]="'0 0 ' + width() + ' ' + height()" style="display: block; max-width: 100%">
      @for (b of bars(); track $index) {
        <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="1" fill="var(--zen-color-primary)" />
      }
    </svg>
  `,
})
class DemoBars {
  readonly values = input.required<number[]>();
  readonly width = input(320);
  readonly height = input(56);
  readonly label = input.required<string>();
  protected readonly bars = computed(() => {
    const v = this.values();
    const max = Math.max(...v, 1);
    const slot = this.width() / v.length;
    const w = Math.max(1, slot - 3);
    return v.map((n, i) => {
      const h = (n / max) * this.height();
      return { x: i * slot, y: this.height() - h, w, h };
    });
  });
}

const GRID = "display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); width: 100%";

const CODE = {
  basic: `<zen-stat-card label="Total responses" value="1,284" />`,
  colour: `<zen-stat-card label="Completion rate" value="87%" color="success">
  <svg zenIcon icon name="check-circle" [size]="22"></svg>
</zen-stat-card>`,
  trend: `<zen-stat-card label="Responses" value="1,284" [trend]="{ value: '+12%', direction: 'up' }" />

<!-- churn going up is not good news, so say so -->
<zen-stat-card
  label="Churn"
  value="3.1%"
  [trend]="{ value: '+0.4%', direction: 'up', color: 'error' }"
/>`,
  link: `<a zenStatCard label="Responses" value="1,284" href="/responses"></a>
<button zenStatCard label="Drafts" value="3" (click)="open('drafts')"></button>`,
  loading: `<zen-stat-card label="Completion rate" [value]="rate" [loading]="isLoading" />`,
  hero: `<a
  zenStatCard
  size="lg"
  label="Revenue · trailing 12 months"
  value="₹4,82,10,000"
  [trend]="{ value: '+8.2%', direction: 'up' }"
  href="#revenue"
>
  <zen-micro-bar-chart chart [values]="monthly" [width]="320" [height]="56" baseline="zero" label="Monthly revenue, last 12 months" />
</a>`,
};

/** StatCard demo — the same sections and examples as React's demos/stat-card.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatCard, Icon, Button, DemoBars, CodeExample],
  template: `
    <div class="demo-page">
      <h1>StatCard</h1>
      <p class="lede">
        A labelled figure, optionally with an icon, a delta and somewhere to go. <code>Card</code> is a bare surface,
        so every app rebuilds this on top of it and each copy drifts. The surface here <em>is</em> Card's —
        <code>cardVariants</code>, not a second set of class strings — so a change to the card reaches this too.
      </p>

      <section class="demo-section">
        <h2>1. Label and value</h2>
        <zen-code-example
          title="The whole component, minus the optional parts"
          description="Everything except label and value is opt-in. No icon, no delta, no link."
          [code]="code.basic"
        >
          <div [style]="grid">
            <zen-stat-card label="Total responses" value="1,284" />
            <zen-stat-card label="Active surveys" value="7" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Colour and icon</h2>
        <zen-code-example
          title="color tints the icon; the icon stays bare"
          description="color maps to --zen-* tokens, so it retints with the theme. The card this replaces computed Bootstrap class names at runtime instead — a string no CSS purge can see. The icon is rendered bare on purpose: an icon inside a tinted tile is the most recognisable machine-made card there is."
          [code]="code.colour"
        >
          <div [style]="grid">
            <zen-stat-card label="Completion rate" value="87%" color="success">
              <svg zenIcon icon name="check-circle" [size]="22"></svg>
            </zen-stat-card>
            <zen-stat-card label="Awaiting review" value="23" color="warning">
              <svg zenIcon icon name="inbox" [size]="22"></svg>
            </zen-stat-card>
            <zen-stat-card label="Failed invites" value="4" color="error">
              <svg zenIcon icon name="x-circle" [size]="22"></svg>
            </zen-stat-card>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Trend</h2>
        <zen-code-example
          title="Up is not universally good"
          description="direction draws the arrow and names it for a screen reader. It also picks a colour — up reads as success, down as error — but that is only a convention: churn, cost and error rate all read the other way. trend.color overrides it, because the caller is the one who knows what the number means."
          [code]="code.trend"
        >
          <div [style]="grid">
            <zen-stat-card label="Responses" value="1,284" [trend]="{ value: '+12%', direction: 'up' }" />
            <zen-stat-card label="Churn" value="3.1%" [trend]="{ value: '+0.4%', direction: 'up', color: 'error' }" />
            <zen-stat-card label="Time to complete" value="4m 12s" [trend]="{ value: 'no change', direction: 'flat' }" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Somewhere to go</h2>
        <zen-code-example
          title="On an <a> it is a link; on a <button>, a button"
          description="Not a div with a click handler bolted on — an interactive card is a real control, so it is focusable and reachable from the keyboard for free. You put it on the element it should be, as with Button: href or routerLink on an <a zenStatCard>, (click) on a <button zenStatCard>. It shifts tone on hover rather than lifting off the page."
          [code]="code.link"
        >
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            <div [style]="grid">
              <a zenStatCard label="Responses" value="1,284" href="#stat-card-link">
                <svg zenIcon icon name="users" [size]="22"></svg>
              </a>
              <button zenStatCard label="Drafts" value="3" color="primary" (click)="went.set('clicked Drafts')">
                <svg zenIcon icon name="folder-open" [size]="22"></svg>
              </button>
            </div>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              (click) → <code>{{ went() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Loading</h2>
        <zen-code-example
          title="The label stays; the figure is what you do not know yet"
          description="loading swaps the figure for a skeleton and marks the card aria-busy. The label is not a mystery, so it does not shimmer."
          [code]="code.loading"
        >
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            <div [style]="grid">
              <zen-stat-card label="Completion rate" value="87%" color="success" [trend]="{ value: '+12%', direction: 'up' }" [loading]="loading()">
                <svg zenIcon icon name="check-circle" [size]="22"></svg>
              </zen-stat-card>
              <zen-stat-card label="Total responses" value="1,284" [loading]="loading()" />
            </div>
            <button zenButton size="sm" variant="outline" color="neutral" (click)="loading.set(!loading())">
              {{ loading() ? "Resolve" : "Simulate loading" }}
            </button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Hero figure with a chart</h2>
        <zen-code-example
          title='size="lg" and chart: the lead figure of a dashboard row'
          description="The hero carries a larger figure and the trend behind it, under the figure and across the card; the KPIs beside it stay as they are. While loading, the chart is a skeleton too. (The bars here are a stand-in: MicroBarChart is not in the Angular binding yet.)"
          [code]="code.hero"
        >
          <div style="display: grid; grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr)); gap: 16px; width: 100%" data-testid="hero-row">
            <a zenStatCard size="lg" label="Revenue · trailing 12 months" value="₹4,82,10,000" [trend]="{ value: '+8.2%', direction: 'up' }" href="#revenue">
              <zen-demo-bars
                chart
                [values]="monthly"
                [width]="320"
                [height]="56"
                label="Monthly revenue, last 12 months, rising from 31 to 55 lakh"
              />
            </a>
            <a zenStatCard label="Receivables" value="₹38,20,500" description="62 invoices outstanding" href="#receivables"></a>
            <a zenStatCard label="Stock value" value="₹1,12,40,000" [trend]="{ value: '-1.4%', direction: 'down' }" href="#stock"></a>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StatCardDemo {
  protected readonly code = CODE;
  protected readonly grid = GRID;
  protected readonly went = signal("—");
  protected readonly loading = signal(false);
  protected readonly monthly = [31, 34, 29, 38, 41, 37, 44, 46, 42, 48, 51, 55];
}

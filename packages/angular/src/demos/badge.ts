import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const COLORS = ["primary", "neutral", "info", "success", "warning", "error"] as const;
const VARIANTS = ["solid", "soft", "outline"] as const;

const CODE = {
  default: `<zen-badge>New</zen-badge>`,
  variants: `<zen-badge variant="solid" color="primary">primary</zen-badge>
<zen-badge variant="soft" color="success">success</zen-badge>
<zen-badge variant="outline" color="error">error</zen-badge>`,
  icon: `<zen-badge color="success">
  <svg …><!-- check --></svg> Verified
</zen-badge>`,
  asChild: `<a zenBadge color="info" href="https://algorisys.com">Visit site →</a>`,
  custom: `<zen-badge class="bg-zen-accent-purple text-white">Beta</zen-badge>
<zen-badge class="bg-zen-accent-magenta text-white">New</zen-badge>
<zen-badge class="bg-zen-accent-orange text-zen-foreground">Hot</zen-badge>
<zen-badge class="bg-zen-accent-cream text-zen-foreground">Soft</zen-badge>`,
  useCases: `<h3>Dashboard <zen-badge color="success">live</zen-badge></h3>
<p>Storage usage <zen-badge variant="outline" color="warning">85%</zen-badge></p>`,
};

/** Badge demo — the same sections and examples as React's demos/badge.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Badge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Badge</h1>
      <p class="lede">
        Small status / label pill. As an element (<code>&lt;zen-badge&gt;</code>) or as an attribute on an element you
        already have, for clickable badges; themed via <code>--zen-*</code> tokens.
      </p>

      <section class="demo-section">
        <h2>1. Default (soft + primary)</h2>
        <zen-code-example title="Defaults" [code]="code.default">
          <zen-badge>New</zen-badge>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Variants × colors</h2>
        <zen-code-example title="solid · soft · outline" [code]="code.variants">
          @for (variant of variants; track variant) {
            <div style="display: flex; gap: 6px; margin-bottom: 6px; flex-wrap: wrap">
              <span style="width: 70px; color: var(--zen-color-muted-fg); font-size: 0.8125rem; align-self: center">{{ variant }}</span>
              @for (c of colors; track c) {
                <zen-badge [variant]="variant" [color]="c">{{ c }}</zen-badge>
              }
            </div>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. With icon</h2>
        <zen-code-example title="Icons go in the content as siblings" [code]="code.icon">
          <zen-badge color="success">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            Verified
          </zen-badge>
          <zen-badge color="warning">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12" y2="16" /></svg>
            Pending
          </zen-badge>
          <zen-badge color="error">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            Failed
          </zen-badge>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. On a link — clickable badge</h2>
        <zen-code-example title="Put zenBadge on an <a> or an <a routerLink>" [code]="code.asChild">
          <a zenBadge color="info" href="https://algorisys.com" target="_blank" rel="noreferrer">Visit site →</a>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Custom colors via class</h2>
        <zen-code-example title="class wins over CVA defaults (tailwind-merge)" [code]="code.custom">
          <zen-badge class="zen-bg-zen-accent-purple zen-text-white">Beta</zen-badge>
          <zen-badge class="zen-bg-zen-accent-magenta zen-text-white">New</zen-badge>
          <zen-badge class="zen-bg-zen-accent-orange zen-text-zen-foreground">Hot</zen-badge>
          <zen-badge class="zen-bg-zen-accent-cream zen-text-zen-foreground">Soft</zen-badge>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Use cases</h2>
        <zen-code-example title="Inline with surrounding text and components" [code]="code.useCases">
          <div style="display: flex; flex-direction: column; gap: 8px; align-items: flex-start">
            <h3 style="margin: 0; font-size: 1rem">Dashboard <zen-badge color="success">live</zen-badge></h3>
            <p style="margin: 0; font-size: 0.875rem">Storage usage <zen-badge variant="outline" color="warning">85%</zen-badge></p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class BadgeDemo {
  protected readonly code = CODE;
  protected readonly colors = COLORS;
  protected readonly variants = VARIANTS;
}

import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  Banner,
  BannerActions,
  BannerClose,
  BannerContent,
  BannerDescription,
  BannerIcon,
  BannerTitle,
} from "../components/banner/banner";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const COLORS = ["info", "success", "warning", "destructive", "primary", "neutral"] as const;

const CODE = {
  default: `<zen-banner>
  <zen-banner-icon><svg …><!-- info --></svg></zen-banner-icon>
  <zen-banner-content>
    <zen-banner-title>New feature.</zen-banner-title>
    <zen-banner-description>
      You can now schedule reports from the dashboard.
    </zen-banner-description>
  </zen-banner-content>
  <button zenBannerClose></button>
</zen-banner>`,
  colors: `<zen-banner color="warning">…</zen-banner>
<zen-banner color="destructive">…</zen-banner>`,
  action: `<zen-banner color="warning">
  <zen-banner-icon><svg …><!-- warn --></svg></zen-banner-icon>
  <zen-banner-content>
    <zen-banner-title>Verification required.</zen-banner-title>
    <zen-banner-description>
      Verify your email before continuing.
    </zen-banner-description>
  </zen-banner-content>
  <zen-banner-actions>
    <button zenButton size="sm" variant="outline" color="warning">Verify now</button>
  </zen-banner-actions>
  <button zenBannerClose></button>
</zen-banner>`,
  dismissible: `show = signal(true);

@if (show()) {
  <zen-banner color="info">
    <zen-banner-content>
      <zen-banner-title>Reminder.</zen-banner-title>
      <zen-banner-description>Click ✕ to dismiss this.</zen-banner-description>
    </zen-banner-content>
    <button zenBannerClose (click)="show.set(false)"></button>
  </zen-banner>
} @else {
  <button zenButton (click)="show.set(true)">Show banner again</button>
}`,
  sticky: `<zen-banner color="destructive" sticky>
  <zen-banner-icon><svg …><!-- warn --></svg></zen-banner-icon>
  <zen-banner-content>
    <zen-banner-title>Impersonating ada@algorisys.com.</zen-banner-title>
  </zen-banner-content>
  <zen-banner-actions>
    <button zenButton size="sm" variant="outline">Stop</button>
  </zen-banner-actions>
</zen-banner>`,
};

/** Banner demo — the same sections and examples as React's demos/banner.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Banner,
    BannerIcon,
    BannerContent,
    BannerTitle,
    BannerDescription,
    BannerActions,
    BannerClose,
    Button,
    CodeExample,
    NgTemplateOutlet,
  ],
  template: `
    <ng-template #infoIcon>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="8" />
      </svg>
    </ng-template>
    <ng-template #warnIcon>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12" y2="17" />
      </svg>
    </ng-template>

    <div class="demo-page">
      <h1>Banner</h1>
      <p class="lede">
        Page-top persistent callout for app-wide context — onboarding reminders, maintenance windows, role impersonation,
        missing verification. Compound API mirrors <code>&lt;zen-alert&gt;</code> but the banner spans its container's full
        width and can <code>sticky</code> to the viewport top.
      </p>

      <section class="demo-section">
        <h2>1. Default</h2>
        <zen-code-example title="Title + description + close" [code]="code.default">
          <zen-banner>
            <zen-banner-icon><ng-container [ngTemplateOutlet]="infoIcon" /></zen-banner-icon>
            <zen-banner-content>
              <zen-banner-title>New feature.</zen-banner-title>
              <zen-banner-description>You can now schedule reports from the dashboard.</zen-banner-description>
            </zen-banner-content>
            <button zenBannerClose></button>
          </zen-banner>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Colors</h2>
        <zen-code-example title="All six color tokens" [code]="code.colors">
          <div style="display: flex; flex-direction: column; gap: 8px; width: 100%">
            @for (c of colors; track c) {
              <zen-banner [color]="c">
                <zen-banner-icon><ng-container [ngTemplateOutlet]="infoIcon" /></zen-banner-icon>
                <zen-banner-content>
                  <zen-banner-title>{{ c }}.</zen-banner-title>
                  <zen-banner-description>Banner with color={{ c }}.</zen-banner-description>
                </zen-banner-content>
              </zen-banner>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. With action</h2>
        <zen-code-example title="Call-to-action button in the trailing slot" [code]="code.action">
          <zen-banner color="warning">
            <zen-banner-icon><ng-container [ngTemplateOutlet]="warnIcon" /></zen-banner-icon>
            <zen-banner-content>
              <zen-banner-title>Verification required.</zen-banner-title>
              <zen-banner-description>Verify your email before continuing.</zen-banner-description>
            </zen-banner-content>
            <zen-banner-actions>
              <button zenButton size="sm" variant="outline" color="warning">Verify now</button>
            </zen-banner-actions>
            <button zenBannerClose></button>
          </zen-banner>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Dismissible</h2>
        <zen-code-example
          title="Hide the banner from caller-managed state"
          description="BannerClose just renders a styled ✕ button — wire its (click) to your own visibility state."
          [code]="code.dismissible"
        >
          @if (show()) {
            <zen-banner color="info">
              <zen-banner-content>
                <zen-banner-title>Reminder.</zen-banner-title>
                <zen-banner-description>Click ✕ on the right to dismiss this banner.</zen-banner-description>
              </zen-banner-content>
              <button zenBannerClose (click)="show.set(false)"></button>
            </zen-banner>
          } @else {
            <button zenButton size="sm" (click)="show.set(true)">Show banner again</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Sticky to viewport top</h2>
        <zen-code-example
          title="sticky pins the banner to the top of the scroll viewport"
          description="Use for app-wide context that should remain in view as the user scrolls. Pair with a tall page below to feel the effect."
          [code]="code.sticky"
        >
          <p class="zen-text-xs zen-text-zen-muted-fg">
            (Scroll the demo page to see the example sticky at top of this section's preview area — wired in the page
            chrome of real apps via <code>&lt;zen-banner sticky&gt;</code> at the layout root.)
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class BannerDemo {
  protected readonly code = CODE;
  protected readonly colors = COLORS;
  protected readonly show = signal(true);
}

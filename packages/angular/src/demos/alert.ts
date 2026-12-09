import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  Alert,
  AlertActions,
  AlertClose,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
} from "../components/alert/alert";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const COLORS = ["neutral", "primary", "info", "success", "warning", "destructive"] as const;

const TITLES: Record<(typeof COLORS)[number], string> = {
  neutral: "Heads up",
  primary: "New release",
  info: "FYI",
  success: "All good",
  warning: "Be careful",
  destructive: "Something went wrong",
};

const CODE = {
  default: `<zen-alert>
  <zen-alert-icon><svg …><!-- info --></svg></zen-alert-icon>
  <zen-alert-content>
    <p zenAlertTitle>Heads up</p>
    <p zenAlertDescription>Your trial expires in 3 days.</p>
  </zen-alert-content>
  <button zenAlertClose (click)="dismiss()"></button>
</zen-alert>`,
  colors: `<zen-alert color="success">…</zen-alert>
<zen-alert color="destructive">…</zen-alert>
<zen-alert color="warning">…</zen-alert>`,
  outline: `<zen-alert variant="outline" color="warning">
  <zen-alert-icon><svg …><!-- warn --></svg></zen-alert-icon>
  <zen-alert-content>
    <p zenAlertTitle>Watch out</p>
    <p zenAlertDescription>Disk usage above 80%.</p>
  </zen-alert-content>
</zen-alert>`,
  actions: `<zen-alert color="primary">
  <zen-alert-icon><svg …><!-- info --></svg></zen-alert-icon>
  <zen-alert-content>
    <p zenAlertTitle>Update available</p>
    <p zenAlertDescription>v3.0.0 includes breaking changes — read the migration guide.</p>
  </zen-alert-content>
  <zen-alert-actions>
    <button zenButton variant="ghost" size="sm">Skip</button>
    <button zenButton size="sm">Read guide</button>
  </zen-alert-actions>
  <button zenAlertClose (click)="dismiss()"></button>
</zen-alert>`,
  partial: `<zen-alert>
  <zen-alert-icon><svg …><!-- check --></svg></zen-alert-icon>
  <zen-alert-content><p zenAlertTitle>Saved</p></zen-alert-content>
</zen-alert>

<zen-alert color="neutral">
  <zen-alert-content>
    <p zenAlertDescription>System maintenance window: 22:00–23:00 IST.</p>
  </zen-alert-content>
</zen-alert>`,
  dismissible: `visible = signal(true);

@if (visible()) {
  <zen-alert color="warning">
    <zen-alert-icon><svg …><!-- warn --></svg></zen-alert-icon>
    <zen-alert-content>
      <p zenAlertTitle>Almost out of seats</p>
      <p zenAlertDescription>You have 1 seat remaining.</p>
    </zen-alert-content>
    <button zenAlertClose (click)="visible.set(false)"></button>
  </zen-alert>
}`,
};

/** Alert demo — the same sections and examples as React's demos/alert.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription, AlertActions, AlertClose, Button, CodeExample, NgTemplateOutlet],
  template: `
    <ng-template #infoIcon>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="8" />
      </svg>
    </ng-template>
    <ng-template #checkIcon>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </ng-template>
    <ng-template #warnIcon>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12" y2="17" />
      </svg>
    </ng-template>
    <ng-template #dotIcon>
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6" /></svg>
    </ng-template>

    <div class="demo-page">
      <h1>Alert (Zen theme spec)</h1>
      <p class="lede">
        Banner / inline feedback. Compound API — all parts (icon, title, description, actions, close) are opt-in. Soft and
        outline visual styles per the Zen theme alert artifact.
      </p>

      <section class="demo-section">
        <h2>1. Default</h2>
        <zen-code-example title="Soft + info — title + description + close" [code]="code.default">
          <zen-alert>
            <zen-alert-icon><ng-container [ngTemplateOutlet]="infoIcon" /></zen-alert-icon>
            <zen-alert-content>
              <p zenAlertTitle>Heads up</p>
              <p zenAlertDescription>Your trial expires in 3 days.</p>
            </zen-alert-content>
            <button zenAlertClose></button>
          </zen-alert>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Colors × soft variant</h2>
        <zen-code-example title="All six color tokens" [code]="code.colors">
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            @for (c of colors; track c) {
              <zen-alert [color]="c">
                <zen-alert-icon><ng-container [ngTemplateOutlet]="dotIcon" /></zen-alert-icon>
                <zen-alert-content>
                  <p zenAlertTitle>{{ titles[c] }}</p>
                  <p zenAlertDescription>Alert with color={{ c }}. Body text demonstrates contrast.</p>
                </zen-alert-content>
              </zen-alert>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Outline variant</h2>
        <zen-code-example
          title="White surface with a colored left border"
          description="The Zen theme &quot;Opaque Bg&quot; style — neutral text on background, ring color via border."
          [code]="code.outline"
        >
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            @for (c of colors; track c) {
              <zen-alert variant="outline" [color]="c">
                <zen-alert-icon><ng-container [ngTemplateOutlet]="dotIcon" /></zen-alert-icon>
                <zen-alert-content>
                  <p zenAlertTitle>{{ titles[c] }}</p>
                  <p zenAlertDescription>variant="outline" color="{{ c }}"</p>
                </zen-alert-content>
              </zen-alert>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With actions + close</h2>
        <zen-code-example title="Action 1 + Action 2 + dismiss button" [code]="code.actions">
          <zen-alert color="primary">
            <zen-alert-icon><ng-container [ngTemplateOutlet]="infoIcon" /></zen-alert-icon>
            <zen-alert-content>
              <p zenAlertTitle>Update available</p>
              <p zenAlertDescription>v3.0.0 includes breaking changes — read the migration guide.</p>
            </zen-alert-content>
            <zen-alert-actions>
              <button zenButton variant="ghost" size="sm" color="primary">Skip</button>
              <button zenButton size="sm">Read guide</button>
            </zen-alert-actions>
            <button zenAlertClose></button>
          </zen-alert>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Title only / body only</h2>
        <zen-code-example title="Every part is opt-in — render whatever you need" [code]="code.partial">
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            <zen-alert color="success">
              <zen-alert-icon><ng-container [ngTemplateOutlet]="checkIcon" /></zen-alert-icon>
              <zen-alert-content>
                <p zenAlertTitle>Saved</p>
              </zen-alert-content>
            </zen-alert>
            <zen-alert color="neutral">
              <zen-alert-content>
                <p zenAlertDescription>System maintenance window: 22:00–23:00 IST.</p>
              </zen-alert-content>
            </zen-alert>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Dismissible</h2>
        <zen-code-example title="Hide on AlertClose" [code]="code.dismissible">
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            @if (visible()) {
              <zen-alert color="warning">
                <zen-alert-icon><ng-container [ngTemplateOutlet]="warnIcon" /></zen-alert-icon>
                <zen-alert-content>
                  <p zenAlertTitle>Almost out of seats</p>
                  <p zenAlertDescription>You have 1 seat remaining.</p>
                </zen-alert-content>
                <button zenAlertClose (click)="visible.set(false)"></button>
              </zen-alert>
            } @else {
              <button zenButton size="sm" variant="outline" color="neutral" (click)="visible.set(true)">Show alert again</button>
            }
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class AlertDemo {
  protected readonly code = CODE;
  protected readonly colors = COLORS;
  protected readonly titles = TITLES;
  protected readonly visible = signal(true);
}

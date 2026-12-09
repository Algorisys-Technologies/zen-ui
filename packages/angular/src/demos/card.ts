import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/card/card";
import { SelectableCard, SelectableCardGroup } from "../components/card/selectable-card";
import { Button } from "../components/button/button";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const CODE = {
  base: `<zen-card>
  <zen-card-header>
    <h3 zenCardTitle>Account</h3>
    <p zenCardDescription>Your billing + contact info.</p>
  </zen-card-header>
  <zen-card-content>
    <p>You're on the Pro plan, renewing 14 Jun 2026.</p>
  </zen-card-content>
  <zen-card-footer>
    <button zenButton>Manage</button>
    <button zenButton variant="outline" color="neutral">Cancel plan</button>
  </zen-card-footer>
</zen-card>`,
  variants: `<zen-card variant="elevated" padding="md">…</zen-card>
<zen-card variant="outlined" padding="md">…</zen-card>
<zen-card variant="ghost" padding="md">…</zen-card>`,
  goal: `goal = signal("invoice");

<zen-selectable-card-group
  [(value)]="goal"
  aria-label="What do you want to do first?"
>
  <zen-selectable-card value="invoice" title="Send invoices">
    <svg icon …></svg>
    Bill customers and track payments.
  </zen-selectable-card>
  <zen-selectable-card value="track" title="Track expenses">
    <svg icon …></svg>
    Log receipts and categorize spending.
  </zen-selectable-card>
  <zen-selectable-card value="report" title="File taxes">
    <svg icon …></svg>
    Generate GST + income-tax-ready exports.
  </zen-selectable-card>
</zen-selectable-card-group>`,
  plan: `<zen-selectable-card value="pro" title="Pro">
  <zen-badge badge color="success" variant="soft">Most popular</zen-badge>
  ₹999 / month — unlimited invoices, custom branding, GST exports.
</zen-selectable-card>`,
  disabled: `<zen-selectable-card value="enterprise" title="Enterprise" disabled>
  Contact sales for Enterprise pricing.
</zen-selectable-card>`,
};

/** Card demo — the same sections and examples as React's demos/card.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Button, Badge, CodeExample, SelectableCardGroup, SelectableCard],
  template: `
    <div class="demo-page">
      <h1>Card</h1>
      <p class="lede">
        Generic surface primitive plus a <code>SelectableCard</code> variant for "pick one" onboarding questions.
        Selectable cards beat radio lists for goal pickers / plan selectors / use-case choices — bigger tap targets,
        room for an icon + description, and they read as decisions rather than options.
      </p>

      <section class="demo-section">
        <h2>1. Base — compound API</h2>
        <zen-code-example title="Header / Content / Footer" [code]="code.base">
          <div style="width: 100%; max-width: 20rem">
            <zen-card>
              <zen-card-header>
                <h3 zenCardTitle>Account</h3>
                <p zenCardDescription>Your billing + contact info.</p>
              </zen-card-header>
              <zen-card-content>
                <p class="zen-text-sm zen-m-0">You're on the Pro plan, renewing 14 Jun 2026.</p>
              </zen-card-content>
              <zen-card-footer>
                <button zenButton>Manage</button>
                <button zenButton variant="outline" color="neutral">Cancel plan</button>
              </zen-card-footer>
            </zen-card>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Variants</h2>
        <zen-code-example title="elevated · outlined (default) · ghost" [code]="code.variants">
          <div style="width: 100%; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px">
            @for (v of variants; track v) {
              <zen-card [variant]="v" padding="md">
                <strong class="zen-text-sm">{{ v }}</strong>
                <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0 zen-mt-1">variant="{{ v }}" + padding="md"</p>
              </zen-card>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. SelectableCard — goal picker</h2>
        <zen-code-example title="Replaces a radio-button list with rich card choices" [code]="code.goal">
          <p description>
            Underlying radios are visually hidden but keyboard-navigable. data-state="checked" on the selected card
            paints the primary ring + soft tint + a small check indicator top-right.
          </p>
          <div style="width: 100%">
            <zen-selectable-card-group [(value)]="goal" aria-label="What do you want to do first?">
              <zen-selectable-card value="invoice" title="Send invoices">
                <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="9" y1="13" x2="15" y2="13" />
                  <line x1="9" y1="17" x2="15" y2="17" />
                </svg>
                Bill customers and track payments.
              </zen-selectable-card>
              <zen-selectable-card value="track" title="Track expenses">
                <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="6" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12" y2="16" />
                </svg>
                Log receipts and categorize spending.
              </zen-selectable-card>
              <zen-selectable-card value="report" title="File taxes">
                <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 3v18h18" />
                  <path d="M7 14l4-4 4 4 5-5" />
                </svg>
                Generate GST + income-tax-ready exports.
              </zen-selectable-card>
            </zen-selectable-card-group>
            <p class="zen-text-xs zen-text-zen-muted-fg zen-mt-3">
              Picked: <code>{{ goal() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. SelectableCard — plan picker with badges</h2>
        <zen-code-example title="Trailing Badge for 'Most popular' / 'Best value'" [code]="code.plan">
          <div style="width: 100%">
            <zen-selectable-card-group [(value)]="plan" aria-label="Pick a plan">
              <zen-selectable-card value="free" title="Free">
                ₹0 — 10 invoices/month, basic reporting.
              </zen-selectable-card>
              <zen-selectable-card value="pro" title="Pro">
                <zen-badge badge color="success" variant="soft">Most popular</zen-badge>
                ₹999/month — unlimited invoices, custom branding, GST exports.
              </zen-selectable-card>
              <zen-selectable-card value="team" title="Team">
                <zen-badge badge color="info" variant="soft">5+ users</zen-badge>
                ₹2,999/month — everything in Pro plus 5 user seats and SSO.
              </zen-selectable-card>
            </zen-selectable-card-group>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled card</h2>
        <zen-code-example title="disabled prop locks the option out" [code]="code.disabled">
          <div style="width: 100%">
            <zen-selectable-card-group [(value)]="tier" aria-label="Tier">
              <zen-selectable-card value="basic" title="Basic">
                Standard features for individuals.
              </zen-selectable-card>
              <zen-selectable-card value="enterprise" title="Enterprise" disabled>
                <zen-badge badge color="neutral" variant="outline">Contact sales</zen-badge>
                Custom pricing, dedicated CSM, SLA. Disabled here.
              </zen-selectable-card>
            </zen-selectable-card-group>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CardDemo {
  protected readonly code = CODE;
  protected readonly variants = ["elevated", "outlined", "ghost"] as const;
  protected readonly goal = signal("invoice");
  protected readonly plan = signal("pro");
  protected readonly tier = signal("basic");
}

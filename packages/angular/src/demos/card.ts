import { ChangeDetectionStrategy, Component, booleanAttribute, input, output, signal } from "@angular/core";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/card/card";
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

/** SelectableCard is not ported to Angular yet; the previews below use this. */
const PENDING = "SelectableCard is not ported to Angular yet: the code shows its planned API, and the preview is a plain-HTML stand-in (native radios) styled like React's.";

/**
 * Demo-only stand-in for React's SelectableCard: a native radio inside a
 * label, carrying React's classes and its data-state vocabulary. Not exported
 * from the library — it goes when SelectableCard is ported.
 */
@Component({
  selector: "zen-demo-selectable-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "zen-block" },
  template: `
    <label
      class="zen-group zen-relative zen-block zen-w-full zen-text-start zen-rounded-zen-md zen-border-2 zen-border-zen-border zen-bg-zen-background zen-p-4 zen-cursor-pointer zen-transition-colors hover:zen-border-zen-muted-fg data-[state=checked]:zen-border-zen-primary data-[state=checked]:zen-bg-zen-primary-soft data-[disabled]:zen-cursor-not-allowed data-[disabled]:zen-opacity-50 data-[disabled]:hover:zen-border-zen-border [&:has(:focus-visible)]:zen-ring-2 [&:has(:focus-visible)]:zen-ring-zen-ring [&:has(:focus-visible)]:zen-ring-offset-2"
      [attr.data-state]="checked() ? 'checked' : 'unchecked'"
      [attr.data-disabled]="disabled() ? '' : null"
    >
    <input
      type="radio"
      class="zen-sr-only"
      [name]="name()"
      [value]="value()"
      [checked]="checked()"
      [disabled]="disabled()"
      (change)="picked.emit(value())"
    />
    <div class="zen-flex zen-items-start zen-gap-3">
      @if (icon()) {
        <span
          aria-hidden="true"
          class="zen-inline-flex zen-items-center zen-justify-center zen-flex-shrink-0 zen-h-8 zen-w-8 zen-rounded-zen-sm zen-bg-zen-muted zen-text-zen-muted-fg group-data-[state=checked]:zen-bg-zen-primary group-data-[state=checked]:zen-text-zen-primary-fg"
        >
          <ng-content select="[icon]" />
        </span>
      }
      <div class="zen-flex-1 zen-min-w-0">
        <div class="zen-flex zen-items-center zen-gap-2">
          <span class="zen-text-sm zen-font-semibold zen-text-zen-foreground">{{ heading() }}</span>
          <span class="zen-ml-auto"><ng-content select="[badge]" /></span>
        </div>
        <div class="zen-text-xs zen-text-zen-muted-fg zen-mt-1 zen-leading-relaxed"><ng-content /></div>
      </div>
    </div>
    @if (checked()) {
      <span
        class="zen-absolute zen-top-2.5 zen-end-2.5 zen-inline-flex zen-items-center zen-justify-center zen-h-5 zen-w-5 zen-rounded-zen-full zen-bg-zen-primary zen-text-zen-primary-fg"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    }
    </label>
  `,
})
class DemoSelectableCard {
  readonly name = input.required<string>();
  readonly value = input.required<string>();
  readonly heading = input.required<string>();
  readonly checked = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether an `[icon]` is projected (content projection cannot be tested for emptiness). */
  readonly icon = input(false, { transform: booleanAttribute });
  readonly picked = output<string>();
}

/** Card demo — the same sections and examples as React's demos/card.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Button, Badge, CodeExample, DemoSelectableCard],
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
            paints the primary ring + soft tint + a small check indicator top-right. {{ pending }}
          </p>
          <div style="width: 100%">
            <div role="radiogroup" aria-label="What do you want to do first?" class="zen-grid zen-gap-3">
              <zen-demo-selectable-card name="goal" value="invoice" heading="Send invoices" icon [checked]="goal() === 'invoice'" (picked)="goal.set($event)">
                <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="9" y1="13" x2="15" y2="13" />
                  <line x1="9" y1="17" x2="15" y2="17" />
                </svg>
                Bill customers and track payments.
              </zen-demo-selectable-card>
              <zen-demo-selectable-card name="goal" value="track" heading="Track expenses" icon [checked]="goal() === 'track'" (picked)="goal.set($event)">
                <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="6" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12" y2="16" />
                </svg>
                Log receipts and categorize spending.
              </zen-demo-selectable-card>
              <zen-demo-selectable-card name="goal" value="report" heading="File taxes" icon [checked]="goal() === 'report'" (picked)="goal.set($event)">
                <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 3v18h18" />
                  <path d="M7 14l4-4 4 4 5-5" />
                </svg>
                Generate GST + income-tax-ready exports.
              </zen-demo-selectable-card>
            </div>
            <p class="zen-text-xs zen-text-zen-muted-fg zen-mt-3">
              Picked: <code>{{ goal() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. SelectableCard — plan picker with badges</h2>
        <zen-code-example title="Trailing Badge for 'Most popular' / 'Best value'" [description]="pending" [code]="code.plan">
          <div style="width: 100%">
            <div role="radiogroup" aria-label="Pick a plan" class="zen-grid zen-gap-3">
              <zen-demo-selectable-card name="plan" value="free" heading="Free" [checked]="plan() === 'free'" (picked)="plan.set($event)">
                ₹0 — 10 invoices/month, basic reporting.
              </zen-demo-selectable-card>
              <zen-demo-selectable-card name="plan" value="pro" heading="Pro" [checked]="plan() === 'pro'" (picked)="plan.set($event)">
                <zen-badge badge color="success" variant="soft">Most popular</zen-badge>
                ₹999/month — unlimited invoices, custom branding, GST exports.
              </zen-demo-selectable-card>
              <zen-demo-selectable-card name="plan" value="team" heading="Team" [checked]="plan() === 'team'" (picked)="plan.set($event)">
                <zen-badge badge color="info" variant="soft">5+ users</zen-badge>
                ₹2,999/month — everything in Pro plus 5 user seats and SSO.
              </zen-demo-selectable-card>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled card</h2>
        <zen-code-example title="disabled prop locks the option out" [description]="pending" [code]="code.disabled">
          <div style="width: 100%">
            <div role="radiogroup" aria-label="Tier" class="zen-grid zen-gap-3">
              <zen-demo-selectable-card name="tier" value="basic" heading="Basic" [checked]="tier() === 'basic'" (picked)="tier.set($event)">
                Standard features for individuals.
              </zen-demo-selectable-card>
              <zen-demo-selectable-card name="tier" value="enterprise" heading="Enterprise" disabled [checked]="tier() === 'enterprise'" (picked)="tier.set($event)">
                <zen-badge badge color="neutral" variant="outline">Contact sales</zen-badge>
                Custom pricing, dedicated CSM, SLA. Disabled here.
              </zen-demo-selectable-card>
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CardDemo {
  protected readonly code = CODE;
  protected readonly pending = PENDING;
  protected readonly variants = ["elevated", "outlined", "ghost"] as const;
  protected readonly goal = signal("invoice");
  protected readonly plan = signal("pro");
  protected readonly tier = signal("basic");
}

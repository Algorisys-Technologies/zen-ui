import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../components/collapsible/collapsible";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-collapsible>
  <button zenCollapsibleTrigger class="zen-text-sm zen-font-medium">
    Advanced settings
  </button>
  <zen-collapsible-content class="zen-pt-2 zen-text-zen-muted-fg">
    Retries, timeouts and backoff.
  </zen-collapsible-content>
</zen-collapsible>`,
  defaultOpen: `<zen-collapsible defaultOpen>
  <button zenCollapsibleTrigger>What is included</button>
  <zen-collapsible-content>Two seats, 10 GB, email support.</zen-collapsible-content>
</zen-collapsible>`,
  controlled: `open = signal(false);

<button zenButton size="sm" variant="outline" (click)="open.set(!open())">
  {{ open() ? "Hide" : "Show" }} the payload
</button>

<zen-collapsible [(open)]="open">
  <zen-collapsible-content>…</zen-collapsible-content>
</zen-collapsible>`,
  disabled: `<zen-collapsible disabled>
  <button zenCollapsibleTrigger>Locked section</button>
  <zen-collapsible-content>Never reachable.</zen-collapsible-content>
</zen-collapsible>`,
};

/** Collapsible demo — the same sections and examples as React's demos/collapsible.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Collapsible, CollapsibleTrigger, CollapsibleContent, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Collapsible</h1>
      <p class="lede">
        One region that shows and hides. Accordion is for a <em>set</em> of sections that coordinate — one open at a
        time, or several. Collapsible is the single independent disclosure: a "show more" on a card, an
        advanced-options block, a raw payload under a summary. Reaching for a one-item Accordion instead brings a value
        prop, a heading and an item wrapper for a region that has no siblings to coordinate with.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example
          title="Trigger + Content"
          description="The trigger renders unstyled — the disclosure surface is usually your own row or heading, not a button we should paint. It still gets the button reset, the focus ring and the cursor."
          [code]="code.basic"
        >
          <div class="zen-w-80">
            <zen-collapsible>
              <button zenCollapsibleTrigger class="zen-text-sm zen-font-medium">Advanced settings</button>
              <zen-collapsible-content class="zen-pt-2 zen-text-zen-muted-fg">
                Retries, timeouts and backoff.
              </zen-collapsible-content>
            </zen-collapsible>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Open by default</h2>
        <zen-code-example
          title="defaultOpen"
          description="Uncontrolled — the component owns the state after mount. Use when the content is the point of the section and collapsing is the exception."
          [code]="code.defaultOpen"
        >
          <div class="zen-w-80">
            <zen-collapsible defaultOpen>
              <button zenCollapsibleTrigger class="zen-text-sm zen-font-medium">What is included</button>
              <zen-collapsible-content class="zen-pt-2 zen-text-zen-muted-fg">
                Two seats, 10 GB, email support.
              </zen-collapsible-content>
            </zen-collapsible>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Controlled</h2>
        <zen-code-example
          title="[(open)]"
          description="The caller owns the state, so anything on the page can drive it — here a Button outside the Collapsible entirely."
          [code]="code.controlled"
        >
          <div class="zen-w-80 zen-space-y-2">
            <button zenButton size="sm" variant="outline" (click)="open.set(!open())">
              {{ open() ? "Hide" : "Show" }} the payload
            </button>
            <zen-collapsible [(open)]="open">
              <zen-collapsible-content class="zen-rounded-zen-md zen-bg-zen-muted zen-p-3 zen-font-mono zen-text-xs">
                {{ payload }}
              </zen-collapsible-content>
            </zen-collapsible>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example
          title="disabled"
          description="On the root, so the trigger stops responding to both click and Enter — a section gated behind a permission or a plan."
          [code]="code.disabled"
        >
          <div class="zen-w-80">
            <zen-collapsible disabled>
              <button zenCollapsibleTrigger class="zen-text-sm zen-font-medium">Locked section</button>
              <zen-collapsible-content class="zen-pt-2 zen-text-zen-muted-fg">Never reachable.</zen-collapsible-content>
            </zen-collapsible>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CollapsibleDemo {
  protected readonly code = CODE;
  protected readonly open = signal(false);
  protected readonly payload = '{ "employee_id": 41, "status": "active" }';
}

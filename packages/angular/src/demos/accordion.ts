import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/accordion/accordion";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const FAQ = [
  {
    q: "When will my account be approved?",
    a: "Most accounts are approved within one business day. KYC documents are reviewed by a real human, so we'll email you the moment the review finishes.",
  },
  {
    q: "Can I change my email later?",
    a: "Yes — go to Settings → Security → Email and follow the verification link sent to the new address.",
  },
  {
    q: "What if my document is rejected?",
    a: "We'll send you a specific reason (e.g. blurry photo, expired ID) and let you re-upload. There's no limit on retries.",
  },
  {
    q: "Is my data shared with anyone?",
    a: "No — KYC documents are encrypted at rest, accessed only by the review team, and deleted after the legally-mandated retention window (5 years).",
  },
];

const CODE = {
  single: `<zen-accordion type="single" collapsible defaultValue="0">
  <zen-accordion-item value="0">
    <zen-accordion-trigger>When will my account be approved?</zen-accordion-trigger>
    <zen-accordion-content>Most accounts are approved within…</zen-accordion-content>
  </zen-accordion-item>
  …
</zen-accordion>`,
  multiple: `<zen-accordion type="multiple" [defaultValue]="['0', '1']">
  …
</zen-accordion>`,
  rich: `<zen-accordion-trigger>
  <span class="inline-flex items-center gap-2">
    Personal info <zen-badge color="success" variant="soft">Complete</zen-badge>
  </span>
</zen-accordion-trigger>`,
  disabled: `<zen-accordion-item value="locked" disabled>
  <zen-accordion-trigger>Pro feature</zen-accordion-trigger>
  <zen-accordion-content>Upgrade to view.</zen-accordion-content>
</zen-accordion-item>`,
};

/** Accordion demo — the same sections and examples as React's demos/accordion.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Accordion, AccordionItem, AccordionTrigger, AccordionContent, Badge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Accordion</h1>
      <p class="lede">
        Collapsible-section list. Use for FAQ-style disclosures, long forms split into expandable sections, settings
        pages with grouped subsections, and "review your details" screens where the user wants to drill into specific
        groups without losing the surrounding context.
      </p>

      <section class="demo-section">
        <h2>1. Single (default) — one open at a time</h2>
        <zen-code-example
          title='type="single" collapsible'
          description="Only one section can be open. \`collapsible\` lets the user click the active section to close it (without it, one is always open)."
          [code]="code.single"
        >
          <div style="width: 100%">
            <zen-accordion type="single" collapsible defaultValue="0">
              @for (item of faq; track $index) {
                <zen-accordion-item [value]="'' + $index">
                  <zen-accordion-trigger>{{ item.q }}</zen-accordion-trigger>
                  <zen-accordion-content>{{ item.a }}</zen-accordion-content>
                </zen-accordion-item>
              }
            </zen-accordion>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Multiple — many open simultaneously</h2>
        <zen-code-example
          title='type="multiple"'
          description="Useful when the user might want context from multiple sections at once — e.g. a review screen that shows Basic info, Address, and ID side-by-side."
          [code]="code.multiple"
        >
          <div style="width: 100%">
            <zen-accordion type="multiple" [defaultValue]="['0', '1']">
              @for (item of faq; track $index) {
                <zen-accordion-item [value]="'' + $index">
                  <zen-accordion-trigger>{{ item.q }}</zen-accordion-trigger>
                  <zen-accordion-content>{{ item.a }}</zen-accordion-content>
                </zen-accordion-item>
              }
            </zen-accordion>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Trigger with rich content</h2>
        <zen-code-example
          title="Anything goes in the trigger — Badge, icons, status indicators"
          description="The chevron is appended automatically and rotates on open."
          [code]="code.rich"
        >
          <div style="width: 100%">
            <zen-accordion type="single" collapsible defaultValue="basic">
              <zen-accordion-item value="basic">
                <zen-accordion-trigger>
                  <span class="zen-inline-flex zen-items-center zen-gap-2">
                    Basic info <zen-badge color="success" variant="soft">Complete</zen-badge>
                  </span>
                </zen-accordion-trigger>
                <zen-accordion-content>Name, email, phone — all filled in.</zen-accordion-content>
              </zen-accordion-item>
              <zen-accordion-item value="address">
                <zen-accordion-trigger>
                  <span class="zen-inline-flex zen-items-center zen-gap-2">
                    Address <zen-badge color="warning" variant="soft">2 missing</zen-badge>
                  </span>
                </zen-accordion-trigger>
                <zen-accordion-content>Add your street and pin code to continue.</zen-accordion-content>
              </zen-accordion-item>
              <zen-accordion-item value="id">
                <zen-accordion-trigger>
                  <span class="zen-inline-flex zen-items-center zen-gap-2">
                    Identity <zen-badge color="error" variant="soft">Rejected</zen-badge>
                  </span>
                </zen-accordion-trigger>
                <zen-accordion-content>Re-upload your ID — the previous photo was too blurry.</zen-accordion-content>
              </zen-accordion-item>
            </zen-accordion>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled item</h2>
        <zen-code-example title="disabled on AccordionItem locks the section closed" [code]="code.disabled">
          <div style="width: 100%">
            <zen-accordion type="single" collapsible>
              <zen-accordion-item value="basic">
                <zen-accordion-trigger>Available section</zen-accordion-trigger>
                <zen-accordion-content>This one opens.</zen-accordion-content>
              </zen-accordion-item>
              <zen-accordion-item value="locked" disabled>
                <zen-accordion-trigger>Locked section (Pro)</zen-accordion-trigger>
                <zen-accordion-content>Pro-only content.</zen-accordion-content>
              </zen-accordion-item>
            </zen-accordion>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class AccordionDemo {
  protected readonly code = CODE;
  protected readonly faq = FAQ;
}

import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Button } from "../components/button/button";
import { Input } from "../components/input/input";
import { MessagePopover, type Message } from "../components/message-popover/message-popover";
import { CodeExample } from "./demo-helpers";

/** MessagePopover demo — the same sections and examples as React's demos/message-popover.tsx. */

const FIELDS = [
  { id: "mp-name", label: "Company name", required: true },
  { id: "mp-vat", label: "VAT number", required: true },
  { id: "mp-iban", label: "IBAN", required: true },
  { id: "mp-contact", label: "Contact email", required: false },
];

const MESSAGES: Message[] = [
  {
    id: "1",
    type: "error",
    title: "VAT number is not valid",
    subtitle: "VAT number",
    description: "Expected 9 digits after the country code, got 7.",
    targetId: "mp-vat",
  },
  { id: "2", type: "error", title: "IBAN is required for EUR payment terms", subtitle: "IBAN", targetId: "mp-iban" },
  {
    id: "3",
    type: "warning",
    title: "Contact email is missing",
    subtitle: "Contact email",
    description: "Approvals will be sent to the account owner instead.",
    targetId: "mp-contact",
  },
  { id: "4", type: "info", title: "Payment terms default to NET 30", subtitle: "Payment terms" },
];

const VOCABULARY: Message[] = [
  { id: "a", type: "error", title: "Error", subtitle: "Blocks submission" },
  { id: "b", type: "warning", title: "Warning", subtitle: "Worth a look" },
  { id: "c", type: "success", title: "Success", subtitle: "Passed a check" },
  { id: "d", type: "info", title: "Information", subtitle: "Just so you know" },
];

const CODE = {
  navigate: `messages: Message[] = [
  { id: "1", type: "error", title: "VAT number is not valid",
    subtitle: "VAT number", targetId: "vat" },
  { id: "3", type: "warning", title: "Contact email is missing",
    subtitle: "Contact email", targetId: "contact" },
];

<zen-message-popover [messages]="messages" />`,
  worst: `<!-- error > warning > success > info — the trigger shows the worst. -->
<zen-message-popover [messages]="messages()" />`,
  vocabulary: `type MessageType = "error" | "warning" | "success" | "info";`,
  empty: `<zen-message-popover [messages]="[]" emptyMessage="Nothing to fix" />`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MessagePopover, Button, Input, CodeExample],
  template: `
    <div class="demo-page">
      <h1>MessagePopover</h1>
      <p class="lede">
        The validation summary a long form owes its user. Twenty fields and three errors means hunting; this collects the
        messages into one button, counts them by severity, and takes you to the field when you click one.
      </p>

      <section class="demo-section">
        <h2>1. Click a message to land on the field</h2>
        <zen-code-example
          title="The navigation is the point"
          description="Open the popover and click a message: it closes, scrolls the offending field into view and focuses it. Focus matters as much as the scroll — scrollIntoView alone moves the page but leaves a keyboard user exactly where they were, which defeats the purpose. A target that is not focusable gets a temporary tabindex, removed on blur, so the DOM is left as it was found."
          [code]="code.navigate"
        >
          <div class="zen-flex zen-flex-col zen-gap-4">
            <div class="zen-flex zen-items-center zen-gap-3">
              <zen-message-popover [messages]="messages()" />
              <span class="zen-text-sm zen-text-zen-muted-fg">← open this, then click a message</span>
            </div>
            <div class="zen-grid zen-gap-3 sm:zen-grid-cols-2">
              @for (f of fields; track f.id) {
                <label class="zen-flex zen-flex-col zen-gap-1 zen-text-sm">
                  <span class="zen-font-medium zen-text-zen-foreground">
                    {{ f.label }}
                    @if (f.required) {
                      <span class="zen-text-zen-error"> *</span>
                    }
                  </span>
                  <input zenInput [id]="f.id" [placeholder]="f.label" />
                </label>
              }
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The trigger reports the worst thing present</h2>
        <zen-code-example
          title="Severity, not just a total"
          description="The button shows the count and the icon of the HIGHEST severity in the list, because '4 messages' is useless when one of them blocks submission. The severity filter appears only when more than one kind is present — a list of four errors does not need a chip that says 'Errors 4'. Clear the errors below and watch both the icon and the filter row change."
          [code]="code.worst"
        >
          <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-3">
            <zen-message-popover [messages]="messages()" />
            <button zenButton size="sm" variant="outline" (click)="messages.set(all)">Reset</button>
            <button zenButton size="sm" variant="outline" (click)="fixErrors()">Fix the errors</button>
            <button zenButton size="sm" variant="outline" (click)="messages.set([])">Clear all</button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Severity vocabulary</h2>
        <zen-code-example
          title="The same four words the rest of the library uses"
          description="error, warning, success and info — ObjectState minus 'none'. Deliberately not a fifth scale: a message reads the same here as it does in Alert, Banner and ObjectStatus, and a caller mapping their own validation output only has to learn it once."
          [code]="code.vocabulary"
        >
          <zen-message-popover [messages]="vocabulary" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Empty</h2>
        <zen-code-example
          title="Nothing to report"
          description="An empty list still renders the trigger, so the control does not appear and disappear as the user fixes things — a button that vanishes takes its own affordance with it."
          [code]="code.empty"
        >
          <zen-message-popover [messages]="[]" emptyMessage="Nothing to fix" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class MessagePopoverDemo {
  protected readonly code = CODE;
  protected readonly fields = FIELDS;
  protected readonly all = MESSAGES;
  protected readonly vocabulary = VOCABULARY;
  protected readonly messages = signal<Message[]>(MESSAGES);

  protected fixErrors(): void {
    this.messages.update((m) => m.filter((x) => x.type !== "error"));
  }
}

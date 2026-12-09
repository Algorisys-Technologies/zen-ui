import { ChangeDetectionStrategy, Component, type TemplateRef, computed, signal, viewChild } from "@angular/core";
import { Badge } from "../components/badge/badge";
import { DiffView } from "../components/diff-view/diff-view";
import { Timeline, type TimelineItem } from "../components/timeline/timeline";
import { CodeExample } from "./demo-helpers";

const BEFORE = {
  status: "pending",
  amount: 1200,
  currency: "EUR",
  vendor: "Rotterdam Freight BV",
  reference: null,
};
const AFTER = {
  status: "approved",
  amount: 1250,
  currency: "EUR",
  vendor: "Rotterdam Freight BV",
  reference: "PO-4417",
};

const CODE = {
  basic: `<zen-diff-view
  [before]="{ status: 'pending',  amount: 1200, currency: 'EUR' }"
  [after]="{  status: 'approved', amount: 1250, currency: 'EUR' }"
/>
<!-- two rows: status, amount. currency is identical, so it is not shown. -->`,
  nulls: `<zen-diff-view
  [before]="{ note: 'chase vendor', tag: 'urgent', ref: null }"
  [after]="{  note: null,           owner: 'R. Iyer' }"
/>`,
  strings: `<zen-diff-view [before]="log.old_value" [after]="log.new_value" />

<!-- '{"status":"pending"}'  -> field table
     '[{"code":"E12"}]'      -> shown whole, both sides
     'cancelled by operator' -> shown whole, as text
     ''                      -> "not set" on that side alone -->`,
  format: `<ng-template #status let-value>
  <zen-badge variant="soft" [color]="value === 'approved' ? 'success' : 'neutral'">{{ value }}</zen-badge>
</ng-template>

<zen-diff-view
  [before]="before"
  [after]="after"
  [keys]="['amount', 'status']"
  [labels]="{ amount: 'Amount (EUR)' }"
  [format]="money"
/>
<!-- format is a function returning text, or an <ng-template let-value let-key="key"> -->
money = (value: unknown, key: string) => (key === "amount" ? \`€\${value}\` : String(value));`,
  timeline: `<!-- children is a TemplateRef: the item's own body -->
<ng-template #diff let-e><zen-diff-view [before]="e.before" [after]="e.after" density="compact" /></ng-template>

items = log.map((e) => ({
  id: e.id,
  title: e.action,
  timestamp: e.at,
  collapsible: true,
  open: openId() === e.id,
  onOpenChange: (o: boolean) => openId.set(o ? e.id : null),
  children: this.diff(),
}));`,
  empty: `<zen-diff-view [before]="record" [after]="record" emptyMessage="Re-saved, nothing changed" />`,
};

/** DiffView demo — the same sections and examples as React's demos/diff-view.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DiffView, Timeline, Badge, CodeExample],
  template: `
    <ng-template #statusBadge let-value let-key="key">
      @if (key === "status") {
        <zen-badge variant="soft" [color]="value === 'approved' ? 'success' : 'neutral'">{{ value }}</zen-badge>
      } @else {<ng-container>{{ amount(value) }}</ng-container>}
    </ng-template>
    <ng-template #approved><zen-diff-view [before]="before" [after]="after" density="compact" /></ng-template>
    <ng-template #corrected><zen-diff-view [before]="{ amount: 1200, weight_kg: 840 }" [after]="{ amount: 1250, weight_kg: 862 }" density="compact" /></ng-template>
    <ng-template #created><zen-diff-view [after]="before" density="compact" /></ng-template>

    <div class="demo-page">
      <h1>DiffView</h1>
      <p class="lede">
        What changed between two snapshots of the same record — an audit payload, a revision, a form's dirty state. It
        renders a table, because that is what it is: the fields are rows and the two snapshots are columns.
      </p>

      <section class="demo-section">
        <h2>1. Two snapshots in, the changes out</h2>
        <zen-code-example
          title="Unchanged keys drop out"
          description="An audit entry is about what changed, so a field that stayed the same is noise — currency and vendor are identical here and never reach the table. Pass [changedOnly]=&quot;false&quot; for the full record, which is right for a side-by-side review screen and wrong for a history feed."
          [code]="code.basic"
        >
          <zen-diff-view [before]="before" [after]="after" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Added, removed, and cleared</h2>
        <zen-code-example
          title="\`null\` is a value; absence is not"
          description="Three different events that a naive diff collapses into one. A field set to null was cleared by someone and renders as the literal word. A field that is simply gone renders as a dash with a screen-reader label reading 'not set'. Kind is never signalled by colour alone: the replaced value is struck through, so the diff still reads in greyscale."
          [code]="code.nulls"
        >
          <zen-diff-view [before]="{ note: 'chase vendor', tag: 'urgent', ref: null }" [after]="{ note: null, owner: 'R. Iyer' }" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. What an audit column actually holds</h2>
        <zen-code-example
          title="Strings in, and not all of them are objects"
          description="A real audit table is nvarchar, not JSON: one row holds a serialised object, the next a bare array, the next a line of prose someone typed, and an empty string when there was no before at all. A bare JSON.parse takes the panel down on three of those. Pass the raw values — strings are parsed with a parse that never throws, empty means absence, and text that is not JSON stays the text it is. Two objects get the field table; anything else is shown whole."
          [code]="code.strings"
        >
          <div style="display: flex; flex-direction: column; gap: 16px; width: 100%">
            <zen-diff-view [before]="strings.objBefore" [after]="strings.objAfter" />
            <zen-diff-view before="" [after]="strings.array" />
            <zen-diff-view before="awaiting gate clearance" after="cancelled by operator" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Naming and formatting</h2>
        <zen-code-example
          title="\`keys\`, \`labels\` and \`format\`"
          description="keys selects and orders; a key you list that is absent from both snapshots yields no row, so you can hand it a fixed field list without filtering first. Neither labels nor humanising is applied by default — turning weight_kg into 'Weight kg' would be guessing at your wording, and the repo would rather print the key it actually compared."
          [code]="code.format"
        >
          <zen-diff-view
            [before]="before"
            [after]="after"
            [keys]="['amount', 'status']"
            [labels]="{ amount: 'Amount (EUR)', status: 'Approval' }"
            [format]="statusBadge"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Inside a Timeline</h2>
        <zen-code-example
          title="The reason it exists"
          description="An audit trail is a Timeline of events, each carrying the payload that changed. Put the DiffView in the item's children and set collapsible, and the events stay scannable while the detail is one click away. Pass open and onOpenChange to make it single-open, as an audit panel usually is."
          [code]="code.timeline"
        >
          <zen-timeline [items]="audit()" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Nothing changed</h2>
        <zen-code-example
          title="The common case, not an error"
          description="A re-save that touched nothing is a real event worth logging, and it should not render an empty table with three headings."
          [code]="code.empty"
        >
          <zen-diff-view [before]="after" [after]="after" emptyMessage="Re-saved, nothing changed" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DiffViewDemo {
  protected readonly code = CODE;
  protected readonly before = BEFORE;
  protected readonly after = AFTER;
  protected readonly strings = {
    objBefore: '{"status":"pending","qty":40}',
    objAfter: '{"status":"approved","qty":42}',
    array: '[{"code":"E12","field":"weight"},{"code":"E19","field":"po_ref"}]',
  };
  protected amount(value: unknown): string {
    return `€${Number(value).toLocaleString("en-IE")}`;
  }

  private readonly open = signal<string | null>(null);
  private readonly approved = viewChild<TemplateRef<unknown>>("approved");
  private readonly corrected = viewChild<TemplateRef<unknown>>("corrected");
  private readonly created = viewChild<TemplateRef<unknown>>("created");

  protected readonly audit = computed<TimelineItem[]>(() => {
    const items: TimelineItem[] = [
      { id: "3", group: "Today", state: "success", icon: "check-circle", title: "Approved", timestamp: "09:14", description: "R. Iyer · finance", collapsible: true, children: this.approved() },
      { id: "2", group: "Today", state: "warning", title: "Amount corrected", timestamp: "08:51", description: "S. Menon · gate", collapsible: true, children: this.corrected() },
      { id: "1", group: "Yesterday", state: "info", title: "Created", timestamp: "17:02", description: "Scanned at gate 3", collapsible: true, children: this.created() },
    ];
    return items.map((item) => ({
      ...item,
      open: this.open() === item.id,
      onOpenChange: (o: boolean) => this.open.set(o ? item.id : null),
    }));
  });
}

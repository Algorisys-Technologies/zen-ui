import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { DocumentTabs, type DocumentTab } from "../components/document-tabs/document-tabs";
import { CodeExample } from "./demo-helpers";

/**
 * DocumentTabs demo — the same sections and examples as React's
 * demos/document-tabs.tsx. The panels are the page's own (a workspace keeps
 * each document alive while it is hidden), so the demo shows the strip and
 * what it reports.
 */

const START: DocumentTab[] = [
  { id: "home", label: "Dashboard", pinned: true },
  { id: "si12", label: "SI/26/00012", description: "Sales Invoice", dirty: true },
  { id: "so4", label: "SO/26/00004", description: "Sales Order" },
  { id: "it", label: "STEEL-SHEET-2MM", description: "Item" },
  { id: "cu", label: "Flipkart Internet Private Limited", description: "Customer" },
];

const MANY: DocumentTab[] = Array.from({ length: 10 }, (_, i) => ({
  id: `t${i}`,
  label: `SI/26/0001${i}`,
  description: "Sales Invoice",
}));

const CODE = {
  working: `<zen-document-tabs
  [tabs]="tabs()"
  [activeId]="active()"
  [closeLabel]="closeHint"
  (select)="active.set($event)"
  (close)="close($event)"
  (pinChange)="pin($event.id, $event.pinned)"
/>

closeHint = () => "Close (Alt+W)";`,
  many: `<div style="width: 420px">
  <zen-document-tabs [tabs]="many" activeId="t7" (select)="…" (close)="…" />
</div>`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DocumentTabs, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Document tabs</h1>
      <p class="lede">
        A workspace's open documents as tabs: closable, pinnable, marked when they hold unsaved changes. The strip reports
        intent and the page owns the panels, so a hidden document keeps its state. <code>tabs</code> is data, as with
        Toolbar, because the "all tabs" menu needs every label.
      </p>

      <section class="demo-section">
        <h2>1. A working set</h2>
        <zen-code-example
          title="Select, close, pin"
          description="←/→ move, Enter opens, Delete closes; middle-click closes too. Pinned tabs cannot be closed."
          [code]="code.working"
        >
          <div class="zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-document-tabs
              [tabs]="tabs()"
              [activeId]="active()"
              [closeLabel]="closeHint"
              (select)="onSelect($event)"
              (close)="close($event)"
              (pinChange)="pin($event.id, $event.pinned)"
            />
            <p class="zen-m-0 zen-p-3 zen-text-sm zen-text-zen-muted-fg" role="status">{{ log() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. More than fit</h2>
        <zen-code-example
          title="The strip scrolls; the menu lists them all"
          description="The active tab is kept in view, and the ⌄ menu at the end opens any of them."
          [code]="code.many"
        >
          <div class="zen-rounded-zen-md zen-border zen-border-zen-border" style="width: 420px">
            <zen-document-tabs [tabs]="many" activeId="t7" (select)="noop()" (close)="noop()" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DocumentTabsDemo {
  protected readonly code = CODE;
  protected readonly many = MANY;
  protected readonly tabs = signal<DocumentTab[]>(START);
  protected readonly active = signal<string | null>("si12");
  protected readonly log = signal("Select, close (✕, middle-click, Delete) or pin a tab.");
  protected readonly closeHint = () => "Close (Alt+W)";

  protected noop(): void {
    // The second strip reports nothing: it shows the overflow.
  }

  protected onSelect(id: string): void {
    this.active.set(id);
    this.log.set(`selected ${id}`);
  }

  protected close(id: string): void {
    const tabs = this.tabs();
    const i = tabs.findIndex((t) => t.id === id);
    const next = tabs.filter((t) => t.id !== id);
    this.tabs.set(next);
    if (this.active() === id) this.active.set(next[Math.min(i, next.length - 1)]?.id ?? null);
    this.log.set(`closed ${id}`);
  }

  protected pin(id: string, pinned: boolean): void {
    const list = this.tabs().map((t) => (t.id === id ? { ...t, pinned } : t));
    // Pinned tabs first, as a browser keeps them.
    this.tabs.set([...list.filter((t) => t.pinned), ...list.filter((t) => !t.pinned)]);
    this.log.set(`${pinned ? "pinned" : "unpinned"} ${id}`);
  }
}

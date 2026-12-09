import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "../components/context-menu/context-menu";
import { CodeExample } from "./demo-helpers";

interface Doc {
  name: string;
  kind: string;
  party: string;
}

const DOCUMENTS: Doc[] = [
  { name: "SI/26/00012", kind: "Sales Invoice", party: "Acme Traders" },
  { name: "SO/26/00031", kind: "Sales Order", party: "Acme Traders" },
  { name: "PO/26/00007", kind: "Purchase Order", party: "Kaveri Steel" },
  { name: "DN/26/00019", kind: "Delivery Note", party: "Nilgiri Foods" },
];

const CODE = {
  basic: `<zen-context-menu>
  <div zenContextMenuTrigger class="…">Right-click here</div>
  <ng-template zenContextMenuContent>
    <zen-context-menu-item (select)="refresh()">Refresh<zen-context-menu-shortcut>F5</zen-context-menu-shortcut></zen-context-menu-item>
    <zen-context-menu-separator />
    <zen-context-menu-checkbox-item [(checked)]="grid">Show grid</zen-context-menu-checkbox-item>
    <zen-context-menu-radio-group [(value)]="sortBy">
      <zen-context-menu-label>Sort by</zen-context-menu-label>
      <zen-context-menu-radio-item value="name">Name</zen-context-menu-radio-item>
      <zen-context-menu-radio-item value="date">Date</zen-context-menu-radio-item>
    </zen-context-menu-radio-group>
    <zen-context-menu-sub>
      <zen-context-menu-sub-trigger>New</zen-context-menu-sub-trigger>
      <ng-template zenContextMenuSubContent>…</ng-template>
    </zen-context-menu-sub>
  </ng-template>
</zen-context-menu>`,
  list: `target = signal<Doc>(docs[0]);

<zen-context-menu>
  <div zenContextMenuTrigger (contextmenu)="pick($event)">
    @for (d of docs; track d.name) {
      <button [attr.data-doc]="d.name">…</button>
    }
  </div>
  <ng-template zenContextMenuContent>
    <zen-context-menu-label>{{ target().name }}</zen-context-menu-label>
    <zen-context-menu-item (select)="openInNewTab(target())">Open in new tab</zen-context-menu-item>
    …
  </ng-template>
</zen-context-menu>

pick(e: MouseEvent) {
  const el = (e.target as Element).closest<HTMLElement>("[data-doc]");
  const doc = this.docs.find((d) => d.name === el?.dataset["doc"]);
  if (doc) this.target.set(doc);
}`,
};

/** ContextMenu demo — the same sections and examples as React's demos/context-menu.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CodeExample,
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuCheckboxItem,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
    ContextMenuLabel,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubTrigger,
    ContextMenuSubContent,
  ],
  template: `
    <div class="demo-page">
      <h1>ContextMenu</h1>
      <p class="lede">
        The menu a right-click opens, at the pointer — and from the keyboard, with the menu key or Shift+F10. Its
        rows are DropdownMenu's rows under ContextMenu names: the same engine draws both.
      </p>

      <section class="demo-section">
        <h2>1. Right-click an area</h2>
        <zen-code-example
          title="Trigger + content + items"
          description="Right-click inside the box. Items, checkbox and radio items, submenus and shortcuts look and behave as DropdownMenu's, under ContextMenu names."
          [code]="code.basic"
        >
          <zen-context-menu>
            <div
              zenContextMenuTrigger
              class="zen-flex zen-h-40 zen-w-full zen-items-center zen-justify-center zen-rounded-zen-md zen-border zen-border-dashed zen-border-zen-border zen-text-sm zen-text-zen-muted-fg"
            >
              Right-click here
            </div>
            <ng-template zenContextMenuContent panelClass="zen-w-56">
              <zen-context-menu-item (select)="last.set('Refresh')">
                Refresh<zen-context-menu-shortcut>F5</zen-context-menu-shortcut>
              </zen-context-menu-item>
              <zen-context-menu-item (select)="last.set('Paste')">
                Paste<zen-context-menu-shortcut>Ctrl+V</zen-context-menu-shortcut>
              </zen-context-menu-item>
              <zen-context-menu-separator />
              <zen-context-menu-checkbox-item [(checked)]="grid">Show grid</zen-context-menu-checkbox-item>
              <zen-context-menu-radio-group [(value)]="sortBy">
                <zen-context-menu-label inset>Sort by</zen-context-menu-label>
                <zen-context-menu-radio-item value="name">Name</zen-context-menu-radio-item>
                <zen-context-menu-radio-item value="date">Date</zen-context-menu-radio-item>
              </zen-context-menu-radio-group>
              <zen-context-menu-separator />
              <zen-context-menu-sub>
                <zen-context-menu-sub-trigger>New</zen-context-menu-sub-trigger>
                <ng-template zenContextMenuSubContent>
                  <zen-context-menu-item (select)="last.set('New Sales Invoice')">Sales Invoice</zen-context-menu-item>
                  <zen-context-menu-item (select)="last.set('New Purchase Order')">Purchase Order</zen-context-menu-item>
                </ng-template>
              </zen-context-menu-sub>
            </ng-template>
          </zen-context-menu>
          <p class="zen-mt-2 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
            Grid {{ grid() ? "on" : "off" }} · sorted by {{ sortBy() }}
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. On the things it acts on, and from the keyboard</h2>
        <zen-code-example
          title="One menu for a list; the item is read from what was right-clicked"
          description="Right-click a document, or Tab to one and press the menu key or Shift+F10: the menu opens at that document, its first item active. Esc closes it and focus returns to the document."
          [code]="code.list"
        >
          <zen-context-menu>
            <div zenContextMenuTrigger class="zen-grid zen-w-full zen-max-w-xl zen-gap-1" (contextmenu)="pick($event)">
              @for (d of docs; track d.name) {
                <button
                  type="button"
                  [attr.data-doc]="d.name"
                  class="zen-flex zen-items-baseline zen-gap-3 zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-px-2 zen-py-2 zen-text-start zen-text-sm hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                >
                  <span class="zen-font-medium zen-tabular-nums">{{ d.name }}</span>
                  <span class="zen-text-zen-muted-fg">{{ d.kind }} · {{ d.party }}</span>
                </button>
              }
            </div>
            <ng-template zenContextMenuContent panelClass="zen-w-60">
              <zen-context-menu-label>{{ target().name }}</zen-context-menu-label>
              <zen-context-menu-item (select)="last.set('Opened ' + target().name + ' in a new tab')">
                Open in new tab<zen-context-menu-shortcut>Ctrl+Enter</zen-context-menu-shortcut>
              </zen-context-menu-item>
              <zen-context-menu-item (select)="last.set('Opened ' + target().name + ' beside')">Open beside</zen-context-menu-item>
              <zen-context-menu-item (select)="last.set('Copied &quot;' + target().name + '&quot;')">Copy name</zen-context-menu-item>
              <zen-context-menu-item (select)="last.set('Duplicated ' + target().name)">Duplicate</zen-context-menu-item>
              <zen-context-menu-separator />
              <zen-context-menu-item variant="destructive" (select)="last.set('Asked to delete ' + target().name)">
                Delete…
              </zen-context-menu-item>
            </ng-template>
          </zen-context-menu>
          <p class="zen-mt-2 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
            <span data-testid="last-action">{{ last() || "Nothing chosen yet." }}</span>
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ContextMenuDemo {
  protected readonly code = CODE;
  protected readonly docs = DOCUMENTS;
  protected readonly grid = signal(true);
  protected readonly sortBy = signal("name");
  protected readonly last = signal("");
  /** The document the menu was opened on: read from what was right-clicked (or focused). */
  protected readonly target = signal<Doc>(DOCUMENTS[0]);

  protected pick(e: MouseEvent): void {
    const el = (e.target as Element).closest<HTMLElement>("[data-doc]");
    const doc = DOCUMENTS.find((d) => d.name === el?.dataset["doc"]);
    if (doc) this.target.set(doc);
  }
}

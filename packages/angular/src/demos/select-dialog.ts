import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { SelectDialog, type SelectDialogItem } from "../components/select-dialog/select-dialog";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const SUPPLIERS: SelectDialogItem[] = [
  { id: "s1", label: "Nordwind Logistik", description: "Oslo, Norway", info: "Preferred", icon: "users" },
  { id: "s2", label: "Alpine Components", description: "Innsbruck, Austria", info: "Active", icon: "users" },
  { id: "s3", label: "Baltic Steel", description: "Gdansk, Poland", info: "Active", icon: "users" },
  { id: "s4", label: "Iberia Plastics", description: "Valencia, Spain", info: "On hold", icon: "users", disabled: true },
  { id: "s5", label: "Rhein Fittings", description: "Duisburg, Germany", info: "Active", icon: "users" },
  { id: "s6", label: "Loire Textiles", description: "Nantes, France", info: "Active", icon: "users" },
  { id: "s7", label: "Thames Instruments", description: "Reading, UK", info: "New", icon: "users" },
  { id: "s8", label: "Adria Marine", description: "Split, Croatia", info: "Active", icon: "users" },
];

const REGIONS: SelectDialogItem[] = [
  { id: "emea", label: "EMEA", description: "Europe, Middle East, Africa" },
  { id: "amer", label: "Americas", description: "North + South America" },
  { id: "apac", label: "APAC", description: "Asia Pacific" },
];

const label = (id: string) => SUPPLIERS.find((s) => s.id === id)?.label ?? id;

const CODE = {
  single: `open = signal(false);
supplier = signal<string | null>(null);

<zen-select-dialog
  [(open)]="open"
  title="Select supplier"
  description="Pick the supplier this order is raised against."
  [items]="suppliers"
  [selectedIds]="supplier() ? [supplier()!] : []"
  (confirm)="supplier.set($event[0])"
/>`,
  multi: `shortlist = signal<string[]>(["s2", "s5"]);

<zen-select-dialog
  multiple
  [(open)]="open"
  title="Shortlist suppliers"
  [items]="suppliers"
  [selectedIds]="shortlist()"
  (confirm)="shortlist.set($event)"
/>`,
  plain: `<zen-select-dialog
  [searchable]="false"
  emptyText="No suppliers match that name"
  [(open)]="open"
  title="Select region"
  [items]="regions"
  (confirm)="region.set($event[0])"
/>`,
};

/** SelectDialog demo — the same sections and examples as React's demos/select-dialog.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectDialog, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>SelectDialog</h1>
      <p>
        The list picker: a modal with a search field, a scrollable list and a footer. Single-select commits on click —
        picking <em>is</em> the answer, so there is no OK button. Multi-select draws checkboxes and defers everything to
        OK, so a mis-click costs nothing. Selection is drafted inside the dialog and only escapes through
        <code>(confirm)</code>.
      </p>

      <section class="demo-section">
        <h2>1. Single select — the click is the answer</h2>
        <zen-code-example
          title="No OK button"
          description="Picking a row confirms and closes. Cancel is the only footer action, because OK would be a second click that says nothing new. The current selection is marked when the dialog re-opens."
          [code]="code.single"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" (click)="singleOpen.set(true)">Select supplier</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              (confirm) → <code>{{ supplier() ? label(supplier()!) : "—" }}</code>
            </p>
            <zen-select-dialog
              [(open)]="singleOpen"
              title="Select supplier"
              description="Pick the supplier this order is raised against."
              [items]="suppliers"
              [selectedIds]="supplier() ? [supplier()!] : []"
              (confirm)="supplier.set($event[0])"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Multi select — nothing commits until OK</h2>
        <zen-code-example
          title="multiple + Clear"
          description="Checkbox rows, and a Clear that is disabled while the draft is empty. Cancel restores whatever was selected when the dialog opened — the ticks you made in between are thrown away, which is the whole point of a draft."
          [code]="code.multi"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" (click)="multiOpen.set(true)">Shortlist suppliers ({{ shortlist().length }})</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              (confirm) → <code>{{ shortlistText() }}</code>
            </p>
            <zen-select-dialog
              multiple
              [(open)]="multiOpen"
              title="Shortlist suppliers"
              description="Everything ticked here is committed on OK, not before."
              [items]="suppliers"
              [selectedIds]="shortlist()"
              (confirm)="shortlist.set($event)"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Without search, and the empty state</h2>
        <zen-code-example
          title='[searchable]="false"'
          description="For a short, fixed list a search field is furniture. Type a query that matches nothing in the sections above to see emptyText instead."
          [code]="code.plain"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" variant="outline" color="neutral" (click)="plainOpen.set(true)">Select region</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              (confirm) → <code>{{ plain() ?? "—" }}</code>
            </p>
            <zen-select-dialog
              [searchable]="false"
              [(open)]="plainOpen"
              title="Select region"
              [items]="regions"
              [selectedIds]="plain() ? [plain()!] : []"
              (confirm)="plain.set($event[0])"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SelectDialogDemo {
  protected readonly code = CODE;
  protected readonly suppliers = SUPPLIERS;
  protected readonly regions = REGIONS;
  protected readonly label = label;
  protected readonly singleOpen = signal(false);
  protected readonly supplier = signal<string | null>(null);
  protected readonly multiOpen = signal(false);
  protected readonly shortlist = signal<string[]>(["s2", "s5"]);
  protected readonly shortlistText = computed(() => this.shortlist().map(label).join(", ") || "—");
  protected readonly plainOpen = signal(false);
  protected readonly plain = signal<string | null>(null);
}

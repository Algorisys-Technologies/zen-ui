import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { LookupField, type LookupColumn } from "../components/lookup-field/lookup-field";
import { ValueHelp, type ValueHelpResult } from "../components/value-help/value-help";
import { Label } from "../components/label/label";
import { CodeExample } from "./demo-helpers";

type Item = { code: string; name: string; group: string; uom: string; stock: number; rate: number };
const ITEMS: Item[] = [
  { code: "ITM-0042", name: "Hex Bolt M8 x 40", group: "Fasteners", uom: "Nos", stock: 1240, rate: 4.5 },
  { code: "ITM-0043", name: "Hex Nut M8", group: "Fasteners", uom: "Nos", stock: 3100, rate: 1.2 },
  { code: "ITM-0044", name: "Flat Washer M8", group: "Fasteners", uom: "Nos", stock: 0, rate: 0.4 },
  { code: "ITM-0051", name: "Hex Bolt M10 x 50", group: "Fasteners", uom: "Nos", stock: 860, rate: 6.8 },
  { code: "ITM-0100", name: "Carbolt Adhesive", group: "Consumables", uom: "Kg", stock: 42, rate: 310 },
  { code: "ITM-0120", name: "Cutting Oil", group: "Consumables", uom: "Ltr", stock: 75, rate: 185 },
  { code: "ITM-0200", name: "MS Sheet 2mm", group: "Raw Material", uom: "Kg", stock: 5400, rate: 68 },
  { code: "ITM-0201", name: "MS Sheet 3mm", group: "Raw Material", uom: "Kg", stock: 2100, rate: 67.5 },
  { code: "ITM-0210", name: "SS Rod 12mm", group: "Raw Material", uom: "Kg", stock: 380, rate: 240 },
  { code: "ITM-0300", name: "Bearing 6204 ZZ", group: "Spares", uom: "Nos", stock: 64, rate: 145 },
  { code: "ITM-0301", name: "Bearing 6205 ZZ", group: "Spares", uom: "Nos", stock: 18, rate: 162 },
  { code: "ITM-0310", name: "V-Belt B-48", group: "Spares", uom: "Nos", stock: 25, rate: 210 },
  { code: "ITM-0400", name: "Café Table Top", group: "Finished Goods", uom: "Nos", stock: 12, rate: 4200 },
  { code: "ITM-0401", name: "Bolted Frame Assembly", group: "Finished Goods", uom: "Nos", stock: 7, rate: 8900 },
];
const qty = new Intl.NumberFormat("en-IN");
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const itemColumns: LookupColumn<Item>[] = [
  { key: "code", header: "Code", width: "6.5rem" },
  { key: "name", header: "Item" },
  { key: "group", header: "Group", width: "7.5rem" },
  { key: "stock", header: "In stock", align: "end", width: "5.5rem", value: (i) => `${qty.format(i.stock)} ${i.uom}`, searchable: false },
  { key: "rate", header: "Rate", align: "end", width: "6.5rem", value: (i) => inr.format(i.rate), searchable: false },
];

type Customer = { id: string; name: string; city: string; gstin: string };
const customerColumns: LookupColumn<Customer>[] = [
  { key: "id", header: "ID", width: "7rem" },
  { key: "name", header: "Customer" },
  { key: "city", header: "City", width: "6.5rem" },
  { key: "gstin", header: "GSTIN", width: "9.5rem" },
];
const CITIES = ["Mumbai", "Pune", "Chennai", "Delhi", "Bengaluru", "Ahmedabad", "Kolkata", "Hyderabad"];
const WORDS = ["Shree", "Ganesh", "Apex", "Sai", "Royal", "Metro", "Prime", "Sunrise", "National", "Om"];
const KINDS = ["Traders", "Industries", "Enterprises", "Engineering", "Agencies", "Steels"];
const CUSTOMERS: Customer[] = Array.from({ length: 2000 }, (_, n) => ({
  id: `CUST-${String(n + 1).padStart(5, "0")}`,
  name: `${WORDS[n % WORDS.length]} ${WORDS[(n * 7 + 3) % WORDS.length]} ${KINDS[n % KINDS.length]}`,
  city: CITIES[(n * 3) % CITIES.length],
  gstin: `27AAB${String((n * 7919) % 100000).padStart(5, "0")}Z${n % 10}`,
}));
/** A stand-in for a server: 400 ms away, searching 2,000 customers. */
const searchCustomers = (q: string, signal: AbortSignal) =>
  new Promise<Customer[]>((resolve, reject) => {
    const t = setTimeout(() => {
      const ws = q.toLowerCase().split(/\s+/).filter(Boolean);
      resolve(CUSTOMERS.filter((c) => ws.every((w) => `${c.id} ${c.name} ${c.city} ${c.gstin}`.toLowerCase().includes(w))).slice(0, 50));
    }, 400);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("aborted", "AbortError"));
    });
  });

const CODE = {
  items: `columns: LookupColumn<Item>[] = [
  { key: "code", header: "Code", width: "6.5rem" },
  { key: "name", header: "Item" },
  { key: "group", header: "Group", width: "7.5rem" },
  { key: "stock", header: "In stock", align: "end", value: (i) => \`\${qty.format(i.stock)} \${i.uom}\`, searchable: false },
  { key: "rate", header: "Rate", align: "end", value: (i) => inr.format(i.rate), searchable: false },
];

<label zenLabel for="item">Item</label>
<zen-lookup-field id="item" [columns]="columns" [rows]="items"
  [rowKey]="byCode" [rowLabel]="codeAndName"
  [(value)]="item" placeholder="Code, name or group" />`,
  customers: `<zen-lookup-field
  [columns]="[
    { key: 'id', header: 'ID', width: '7rem' },
    { key: 'name', header: 'Customer' },
    { key: 'city', header: 'City', width: '6.5rem' },
    { key: 'gstin', header: 'GSTIN', width: '9.5rem' },
  ]"
  [onSearch]="searchCustomers"     // (q, signal) => api.customers(q, { signal })
  [rowKey]="byId" [rowLabel]="byName"
  [(value)]="customer"
  aria-label="Customer" listWidth="40rem"
/>`,
  f4: `<zen-lookup-field [columns]="columns" [rows]="items" [rowKey]="byCode"
  [(value)]="part"
  (valueHelp)="helpQuery.set($event); helpOpen.set(true)" />
<zen-value-help [(open)]="helpOpen" title="Items"
  [items]="items.map((i) => ({ id: i.code, label: i.name, description: i.group }))"
  (confirm)="part.set(byCodeOf($event.ids[0]))" />`,
  states: `<zen-lookup-field invalid … aria-label="Required item" />
<zen-lookup-field disabled [defaultValue]="items[2]" … aria-label="Locked item" />`,
};

/** LookupField demo — the same sections and examples as React's demos/lookup-field.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LookupField, ValueHelp, Label, CodeExample],
  template: `
    <div class="demo-page">
      <h1>LookupField</h1>
      <p class="lede">
        Pick a row from a table of choices, seeing several facts at once: code, name, stock, rate. Type any part of any
        column, words in any order; the likeliest row comes first. The chosen row comes back whole, so its rate and UOM are
        there without a second lookup.
      </p>

      <section class="demo-section">
        <h2>1. Items, searched here</h2>
        <zen-code-example
          title="Columns, headers, search across them"
          description="Try bolt m8 (two words, two columns), itm-02 (a code prefix comes first), fast (a group), cafe (accents ignored). ↓ opens, ↑ ↓ PageUp PageDown move, Enter picks, Tab picks the active row after a search, Esc closes and then undoes the typing. Stock and Rate are shown, not searched."
          [code]="code.items"
        >
          <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-2">
            <label zenLabel for="item">Item</label>
            <zen-lookup-field
              id="item"
              [columns]="itemColumns"
              [rows]="items"
              [rowKey]="byCode"
              [rowLabel]="codeAndName"
              [(value)]="item"
              placeholder="Code, name or group"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" data-testid="item-value">{{ itemText() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Customers, from a server</h2>
        <zen-code-example
          title="onSearch: debounced, the stale request aborted"
          description="2,000 customers behind a 400 ms stand-in server. Search by name, city, ID or GSTIN (try sai pune, or 27AAB0). Typing quickly sends one request, not one per key; a slower earlier answer never replaces a newer one."
          [code]="code.customers"
        >
          <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-2">
            <zen-lookup-field
              [columns]="customerColumns"
              [onSearch]="search"
              [rowKey]="byId"
              [rowLabel]="byName"
              [(value)]="customer"
              aria-label="Customer"
              placeholder="Name, city, ID or GSTIN"
              listWidth="40rem"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
              <span data-testid="customer-value">{{ customerText() }}</span>
              · requests sent: <span data-testid="searches">{{ searches() }}</span>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. F4: the full search</h2>
        <zen-code-example
          title="(valueHelp) opens your ValueHelp with what was typed"
          description="Type something and press F4 (or the search button): the field hands its text to (valueHelp), and the app opens ValueHelp, then sets the value from what is confirmed there."
          [code]="code.f4"
        >
          <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-2">
            <zen-lookup-field
              [columns]="itemColumns"
              [rows]="items"
              [rowKey]="byCode"
              [rowLabel]="codeAndName"
              [(value)]="part"
              aria-label="Part"
              placeholder="Code or name; F4 for the full search"
              (valueHelp)="helpQuery.set($event); helpOpen.set(true)"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
              Part: <span data-testid="part-value">{{ part()?.code ?? "none" }}</span>
              @if (helpQuery()) {
                · F4 was pressed with “<span data-testid="help-query">{{ helpQuery() }}</span>”
              }
            </p>
            <zen-value-help
              [(open)]="helpOpen"
              title="Items"
              [description]="helpQuery() ? 'Searched for “' + helpQuery() + '” in the field' : undefined"
              [items]="helpItems"
              [selectedIds]="part() ? [part()!.code] : []"
              (confirm)="confirmPart($event)"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Invalid and disabled</h2>
        <zen-code-example title="Invalid and disabled" [code]="code.states">
          <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-3">
            <zen-lookup-field [columns]="itemColumns" [rows]="items" [rowKey]="byCode" invalid aria-label="Required item" placeholder="Required" />
            <zen-lookup-field
              [columns]="itemColumns"
              [rows]="items"
              [rowKey]="byCode"
              [rowLabel]="codeAndName"
              disabled
              [defaultValue]="items[2]"
              aria-label="Locked item"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LookupFieldDemo {
  protected readonly code = CODE;
  protected readonly items = ITEMS;
  protected readonly itemColumns = itemColumns;
  protected readonly customerColumns = customerColumns;
  protected readonly helpItems = ITEMS.map((i) => ({ id: i.code, label: `${i.code} · ${i.name}`, description: i.group, info: inr.format(i.rate) }));
  protected readonly byCode = (i: Item) => i.code;
  protected readonly codeAndName = (i: Item) => `${i.code} · ${i.name}`;
  protected readonly byId = (c: Customer) => c.id;
  protected readonly byName = (c: Customer) => c.name;

  protected readonly item = signal<Item | null>(ITEMS[0]);
  protected readonly customer = signal<Customer | null>(null);
  protected readonly searches = signal(0);
  protected readonly part = signal<Item | null>(null);
  protected readonly helpOpen = signal(false);
  protected readonly helpQuery = signal("");

  protected readonly search = (q: string, signal: AbortSignal) => {
    this.searches.update((n) => n + 1);
    return searchCustomers(q, signal);
  };

  protected itemText(): string {
    const i = this.item();
    return i ? `${i.code}: ${i.uom} at ${inr.format(i.rate)}, ${qty.format(i.stock)} in stock` : "No item";
  }
  protected customerText(): string {
    const c = this.customer();
    return c ? `${c.id} · ${c.name}, ${c.city} · GSTIN ${c.gstin}` : "No customer";
  }
  protected confirmPart(r: ValueHelpResult): void {
    this.part.set(ITEMS.find((i) => i.code === r.ids[0]) ?? null);
  }
}

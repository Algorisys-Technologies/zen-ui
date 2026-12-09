import { ChangeDetectionStrategy, Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { resolveDateRange, type DateRangeValue } from "@algorisys/zen-ui-core/date-range";
import { FilterBar, type FilterBarField } from "../components/filter-bar/filter-bar";
import { DataTable } from "../components/data-table/data-table";
import type { CellContext, ColumnDef, HeaderContext } from "../components/data-table/types";
import { DynamicDateRange } from "../components/dynamic-date-range/dynamic-date-range";
import { Combobox } from "../components/combobox/combobox";
import { NumberField } from "../components/number-field/number-field";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";
import {
  AS_OF,
  ORDERS,
  STATUS_OPTIONS,
  SUPPLIER_OPTIONS,
  money,
  statusColor,
  type Order,
} from "../components/patterns/list-report-data";

/** The filters, as one value. Draft and applied are the same shape. */
type Filters = {
  supplier: string;
  status: string;
  date?: DateRangeValue;
  minAmount?: number;
};

const EMPTY: Filters = { supplier: "", status: "", date: undefined, minAmount: undefined };

/** Named once, so neither state is seeded from the other. */
const INITIAL: Filters = { ...EMPTY, date: { operator: "LAST_MONTHS", count: 3 } };

const matches = (o: Order, f: Filters): boolean => {
  if (f.supplier && o.supplier !== f.supplier) return false;
  if (f.status && o.status !== f.status) return false;
  if (f.minAmount != null && o.amount < f.minAmount) return false;
  if (f.date) {
    // The saved value is a PERIOD; it becomes dates only here, at query time.
    const { from, to } = resolveDateRange(f.date, AS_OF);
    const d = new Date(o.date + "T12:00:00");
    if (from && d < from) return false;
    if (to && d > to) return false;
  }
  return true;
};

type OrderCell = TemplateRef<{ $implicit: CellContext<Order> }>;
type OrderHead = TemplateRef<{ $implicit: HeaderContext<Order> }>;

const CODE = {
  screen: `draft = signal(EMPTY);    // what the controls hold
applied = signal(EMPTY);  // what the table shows

rows = computed(() => ORDERS.filter((o) => matches(o, this.applied())));

<zen-filter-bar
  [fields]="fields()"
  (go)="applied.set(draft())"
  (clear)="draft.set(EMPTY); applied.set(EMPTY)"
/>
<zen-data-table [data]="rows()" [columns]="columns()" enableSorting enablePagination />`,
  owns: `// FilterBar never sees these:
draft = signal(EMPTY);

<ng-template #supplierField>
  <zen-combobox
    [value]="draft().supplier"
    (valueChange)="draft.update((d) => ({ ...d, supplier: $event }))"
  />
</ng-template>

fields = computed<FilterBarField[]>(() => [
  { id: "supplier", label: "Supplier", render: this.supplierField() },
]);

<zen-filter-bar [fields]="fields()" (go)="applied.set(draft())" />
<!--                                 ^ no arguments — you already have them -->`,
  period: `// stored in the view:
{ operator: "LAST_MONTHS", count: 3 }

// resolved when the query runs, never before:
const { from, to } = resolveDateRange(filters.date, new Date());
if (from && orderDate < from) return false;
if (to && orderDate > to) return false;`,
};

/**
 * Pattern · List Report — the same sections and examples as React's
 * demos/list-report.tsx. A composition, not a component: FilterBar over
 * DataTable, with the draft/applied split held here.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBar, DataTable, DynamicDateRange, Combobox, NumberField, Badge, CodeExample],
  template: `
    <!-- the FilterBar's field controls; each closes over the draft -->
    <ng-template #supplierField>
      <zen-combobox
        [options]="supplierOptions"
        [value]="draft().supplier"
        (valueChange)="patch({ supplier: $event })"
        placeholder="Any supplier"
      />
    </ng-template>
    <ng-template #statusField>
      <zen-combobox
        [options]="statusOptions"
        [value]="draft().status"
        (valueChange)="patch({ status: $event })"
        placeholder="Any status"
      />
    </ng-template>
    <ng-template #dateField>
      <zen-dynamic-date-range
        [value]="draft().date ?? null"
        (valueChange)="patch({ date: $event ?? undefined })"
        [now]="asOf"
        placeholder="Any time"
      />
    </ng-template>
    <ng-template #amountField>
      <zen-number-field
        [value]="draft().minAmount ?? 0"
        (valueChange)="patch({ minAmount: $event || undefined })"
        [min]="0"
        [step]="1000"
      />
    </ng-template>

    <!-- the DataTable's cell and header templates -->
    <ng-template #statusCell let-c>
      <zen-badge variant="soft" [color]="statusColor(c.row.original.status)">{{ c.row.original.status }}</zen-badge>
    </ng-template>
    <ng-template #amountHead><span class="zen-block zen-text-right">Amount</span></ng-template>
    <ng-template #amountCell let-c>
      <span class="zen-block zen-text-right zen-tabular-nums">{{ money(c.row.original.amount) }}</span>
    </ng-template>

    <div class="demo-page">
      <h1>Pattern · List Report</h1>
      <p class="lede">
        The screen a business app is mostly made of: filter a set, look at the result, act on a row. It is
        <code>FilterBar</code> + <code>DataTable</code> and nothing else — no new component, no list-report prop. Both
        <code>filter-bar.tsx</code> files have said since they were written that the gap analysis calls this screen
        unbuildable without them; this is the screen.
      </p>

      <section class="demo-section">
        <h2>1. The screen</h2>
        <zen-code-example
          title="FilterBar over DataTable"
          description="Change a filter and press Go. Add 'Amount at least' from Adapt filters — it starts off the bar. The date filter is a DynamicDateRange, so the saved filter means a period rather than two frozen dates."
          [code]="code.screen"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-3">
            <zen-filter-bar [fields]="fields()" (go)="go()" (clear)="clear()">
              <zen-badge ngProjectAs="[variant]" variant="soft">Standard view</zen-badge>
            </zen-filter-bar>
            <zen-data-table
              [data]="rows()"
              [columns]="columns()"
              [getRowId]="orderId"
              enableSorting
              enablePagination
              enableRowSelection
              enableExport
              exportFilename="orders"
              headerVariant="underline"
              [pageSize]="8"
              emptyMessage="No orders match these filters."
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Who owns what</h2>
        <zen-code-example
          title="FilterBar owns nothing, and that is the point"
          description="It has no onChange, and onGo takes no arguments. It is a layout and a reveal mechanism — it never sees a filter value, so it can never disagree with you about one. You hold the state, you close over it in render(), and Go is just a cue to run the query with values you already have. That is why the draft/applied split lives here and not inside the component: the bar could not implement it without owning the values, and a bar that owned the values could not host an arbitrary control."
          [code]="code.owns"
        >
          <div class="zen-flex zen-flex-col zen-gap-2 zen-text-xs">
            <div>
              draft → <code data-testid="draft">{{ json(draft()) }}</code>
            </div>
            <div class="zen-text-zen-muted-fg">
              applied → <code data-testid="applied">{{ json(applied()) }}</code>
            </div>
            <p class="zen-m-0 zen-text-zen-muted-fg">
              Edit a filter above without pressing Go: the two diverge, and the table keeps showing the old answer. That
              is deliberate — a filter that re-queries per keystroke is fine over 48 rows and hostile over 48,000.
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. The date filter is a period, not two dates</h2>
        <zen-code-example
          title="Why this composition wants DynamicDateRange"
          description="A saved List Report view is the whole reason FilterBar has a variant slot. Save two dates and the view means the same frozen fortnight forever; save a period and it still means the last three months next quarter. resolveDateRange turns the question into dates at query time — inside matches(), not inside the control."
          [code]="code.period"
        >
          <div class="zen-flex zen-flex-col zen-gap-1 zen-text-xs">
            <div>
              stored → <code>{{ stored() }}</code>
            </div>
            <div class="zen-text-zen-muted-fg">
              resolved (as of {{ asOfLabel }}) → <code>{{ resolved() }}</code>
            </div>
            <div class="zen-text-zen-muted-fg" data-testid="matching">
              matching {{ rows().length }} of {{ total }} orders
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ListReportDemo {
  protected readonly code = CODE;
  protected readonly asOf = AS_OF;
  protected readonly asOfLabel = AS_OF.toLocaleDateString();
  protected readonly total = ORDERS.length;
  protected readonly supplierOptions = SUPPLIER_OPTIONS;
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly statusColor = statusColor;
  protected readonly money = money;
  protected readonly orderId = (o: Order) => o.id;

  // Two states, not one. `draft` is what the controls hold; `applied` is what
  // the table is showing. Go copies one to the other. That split IS the List
  // Report contract — see section 2.
  protected readonly draft = signal<Filters>(INITIAL);
  protected readonly applied = signal<Filters>(INITIAL);

  protected readonly rows = computed(() => ORDERS.filter((o) => matches(o, this.applied())));

  protected readonly stored = computed(() => JSON.stringify(this.applied().date) ?? "undefined");
  protected readonly resolved = computed(() => {
    const r = resolveDateRange(this.applied().date, AS_OF);
    return r.from || r.to
      ? `${r.from?.toLocaleDateString() ?? "—"} … ${r.to?.toLocaleDateString() ?? "—"}`
      : "—";
  });

  private readonly supplierField = viewChild.required<TemplateRef<unknown>>("supplierField");
  private readonly statusField = viewChild.required<TemplateRef<unknown>>("statusField");
  private readonly dateField = viewChild.required<TemplateRef<unknown>>("dateField");
  private readonly amountField = viewChild.required<TemplateRef<unknown>>("amountField");
  protected readonly fields = computed<FilterBarField[]>(() => [
    { id: "supplier", label: "Supplier", render: this.supplierField() },
    { id: "status", label: "Status", render: this.statusField() },
    { id: "date", label: "Ordered", render: this.dateField() },
    // Off the bar until someone asks for it via Adapt filters — a filter
    // nobody uses is a filter in everybody's way.
    { id: "amount", label: "Amount at least", hiddenByDefault: true, render: this.amountField() },
  ]);

  private readonly statusCell = viewChild.required<OrderCell>("statusCell");
  private readonly amountHead = viewChild.required<OrderHead>("amountHead");
  private readonly amountCell = viewChild.required<OrderCell>("amountCell");
  protected readonly columns = computed<ColumnDef<Order>[]>(() => [
    { accessorKey: "id", header: "Order" },
    { accessorKey: "supplier", header: "Supplier" },
    { accessorKey: "city", header: "City" },
    { accessorKey: "status", header: "Status", cell: this.statusCell() },
    { accessorKey: "date", header: "Ordered" },
    { accessorKey: "amount", header: this.amountHead(), cell: this.amountCell() },
  ]);

  protected json(f: Filters): string {
    return JSON.stringify(f);
  }
  protected patch(p: Partial<Filters>): void {
    this.draft.update((d) => ({ ...d, ...p }));
  }
  protected go(): void {
    this.applied.set(this.draft());
  }
  protected clear(): void {
    this.draft.set(EMPTY);
    this.applied.set(EMPTY);
  }
}

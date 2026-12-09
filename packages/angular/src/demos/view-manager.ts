import { ChangeDetectionStrategy, Component, type OnInit, computed, signal } from "@angular/core";
import { describeFilter, filterPredicate, loadFilter, newGroup } from "@algorisys/zen-ui-core/filter";
import type { FilterField, FilterGroup } from "@algorisys/zen-ui-core/filter";
import { decodeView, withDefault } from "@algorisys/zen-ui-core/views";
import { ViewManager, type SavedView } from "../components/view-manager/view-manager";
import { Select } from "../components/select/select";
import { Checkbox } from "../components/checkbox/checkbox";
import { CodeExample } from "./demo-helpers";

type Invoice = { no: string; customer: string; status: string; amount: number; due: string };
const CUSTOMERS = [
  { value: "acme", label: "Acme Traders" },
  { value: "bharat", label: "Bharat Steels" },
  { value: "coastal", label: "Coastal Agencies" },
  { value: "deccan", label: "Deccan Engineering" },
];
const INVOICES: Invoice[] = [
  { no: "SI/26/0101", customer: "acme", status: "overdue", amount: 48500, due: "2026-10-05" },
  { no: "SI/26/0102", customer: "coastal", status: "overdue", amount: 236000, due: "2026-10-12" },
  { no: "SI/26/0103", customer: "deccan", status: "overdue", amount: 91200, due: "2026-10-20" },
  { no: "SI/26/0104", customer: "bharat", status: "paid", amount: 412000, due: "2026-09-30" },
  { no: "SI/26/0105", customer: "bharat", status: "overdue", amount: 17800, due: "2026-10-28" },
  { no: "SI/26/0106", customer: "coastal", status: "draft", amount: 152000, due: "2026-11-15" },
  { no: "SI/26/0107", customer: "acme", status: "paid", amount: 9400, due: "2026-10-01" },
  { no: "SI/26/0108", customer: "deccan", status: "overdue", amount: 128900, due: "2026-11-02" },
];
const FIELDS: FilterField[] = [
  { id: "customer", label: "Customer", type: "enum", options: CUSTOMERS },
  {
    id: "status",
    label: "Status",
    type: "enum",
    options: [
      { value: "draft", label: "Draft" },
      { value: "overdue", label: "Overdue" },
      { value: "paid", label: "Paid" },
    ],
  },
  { id: "amount", label: "Amount", type: "number" },
  { id: "due", label: "Due", type: "date" },
];
const COLUMNS = [
  { id: "customer", label: "Customer" },
  { id: "status", label: "Status" },
  { id: "amount", label: "Amount" },
  { id: "due", label: "Due" },
] as const;
const SORTS = [
  { value: "due:asc", label: "Due, soonest first" },
  { value: "due:desc", label: "Due, latest first" },
  { value: "amount:desc", label: "Amount, largest first" },
  { value: "no:asc", label: "Invoice number" },
];

/** Everything the screen needs to come back to, as one plain object. */
type ScreenState = { filter: FilterGroup; sort: string; columns: Record<string, boolean> };
const STANDARD: ScreenState = {
  filter: { kind: "group", id: "root", join: "and", children: [] },
  sort: "due:asc",
  columns: { customer: true, status: true, amount: true, due: true },
};
const STARTER: SavedView<ScreenState>[] = [
  {
    id: "overdue",
    name: "My overdue",
    state: {
      ...STANDARD,
      filter: { kind: "group", id: "root", join: "and", children: [{ kind: "condition", id: "c1", field: "status", op: "in", value: ["overdue"] }] },
    },
  },
  {
    id: "team-large",
    name: "Team: large unpaid",
    shared: true,
    readOnly: true,
    state: {
      ...STANDARD,
      sort: "amount:desc",
      columns: { ...STANDARD.columns, due: false },
      filter: {
        kind: "group",
        id: "root",
        join: "and",
        children: [
          { kind: "condition", id: "c1", field: "status", op: "notIn", value: ["paid"] },
          { kind: "condition", id: "c2", field: "amount", op: "gt", value: 100000 },
        ],
      },
    },
  },
];
// The demo's storage: views live in localStorage. A real app keeps them per user, on its server.
const KEY = "zenui.demo.invoice-views";
const load = (): SavedView<ScreenState>[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(raw) ? raw : STARTER;
  } catch {
    return STARTER;
  }
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const CODE = `<zen-view-manager
  [views]="views()" [activeId]="activeId()" [state]="screenState()" [standardState]="STANDARD"
  (select)="apply($event)"
  [onSave]="save"                                   // may return a Promise
  [onCreate]="create"                               // (v) => api.views.create(v).then(() => activeId.set(v.id))
  [onRename]="rename"                               // (id, name) => api.views.rename(id, name)
  [onDelete]="remove"                               // (id) => api.views.delete(id)
  [onDefaultChange]="setDefault"                    // (id) => api.views.setDefault(id)
  (share)="copy(location.origin + location.pathname + '?view=' + $event.token)"
/>

// On load: a shared link wins, then the default view.
const shared = decodeView(new URLSearchParams(location.search).get("view"));`;

/** ViewManager demo — the same sections and examples as React's demos/view-manager.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ViewManager, Select, Checkbox, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ViewManager</h1>
      <p class="lede">
        Named list setups a person keeps and returns to: filters, sort and columns as one object, picked beside the page
        title. It says when the screen has drifted from the view; storage is the app's, through callbacks (here,
        localStorage). A view shared by a colleague can be used and copied, not overwritten.
      </p>

      <section class="demo-section">
        <h2>1. A list screen with saved views</h2>
        <zen-code-example
          title="Change the filter, sort or columns, then Save, Save as, or switch views"
          description="The view name is the page title. Modified appears as soon as the screen differs from the view. Save as offers a free name and can make the view the one the screen opens with. Manage views renames, deletes (in two presses) and picks the default. Copy link puts the view in the address; open it in another tab."
          [code]="code"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-view-manager
              [views]="views()"
              [activeId]="activeId()"
              [state]="state()"
              [standardState]="standard"
              standardName="All invoices"
              aria-label="Invoices view"
              (select)="apply($event)"
              [onSave]="save"
              [onCreate]="create"
              [onRename]="rename"
              [onDelete]="remove"
              [onDefaultChange]="setDefault"
              (share)="share($event.token)"
            />
            @if (notice()) {
              <p class="zen-m-0 zen-rounded-zen-md zen-bg-zen-muted zen-px-3 zen-py-2 zen-text-sm" role="status" data-testid="notice">{{ notice() }}</p>
            }
            <!-- The filter, in words, as React's demo shows it; the view carries the filter either way. -->
            <p class="zen-m-0 zen-text-sm" data-testid="filter"><span class="zen-text-zen-muted-fg">Filter: </span>{{ filterText() }}</p>
            <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-x-6 zen-gap-y-2">
              <div class="zen-flex zen-items-center zen-gap-2">
                <span class="zen-text-sm zen-text-zen-muted-fg" id="sort-label">Sort</span>
                <zen-select class="zen-w-52" aria-label="Sort" [options]="sorts" [value]="state().sort" (change)="setSort($event)" />
              </div>
              <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-3" role="group" aria-label="Columns">
                <span class="zen-text-sm zen-text-zen-muted-fg">Columns</span>
                @for (c of columns; track c.id) {
                  <label class="zen-inline-flex zen-items-center zen-gap-2">
                    <button zenCheckbox [checked]="shown(c.id)" (checkedChange)="setColumn(c.id, $event)"></button>
                    <span class="zen-text-sm">{{ c.label }}</span>
                  </label>
                }
              </div>
            </div>
            <table class="zen-w-full zen-border-collapse zen-text-sm" data-testid="rows">
              <thead>
                <tr class="zen-text-xs zen-text-zen-muted-fg">
                  <th class="zen-px-3 zen-py-1.5 zen-text-start zen-font-medium">Invoice</th>
                  @if (shown("customer")) {
                    <th class="zen-px-3 zen-py-1.5 zen-text-start zen-font-medium">Customer</th>
                  }
                  @if (shown("status")) {
                    <th class="zen-px-3 zen-py-1.5 zen-text-start zen-font-medium">Status</th>
                  }
                  @if (shown("amount")) {
                    <th class="zen-px-3 zen-py-1.5 zen-text-end zen-font-medium">Amount</th>
                  }
                  @if (shown("due")) {
                    <th class="zen-px-3 zen-py-1.5 zen-text-start zen-font-medium">Due</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (r of rows(); track r.no) {
                  <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
                    <td class="zen-px-3 zen-py-1.5">{{ r.no }}</td>
                    @if (shown("customer")) {
                      <td class="zen-px-3 zen-py-1.5">{{ customer(r.customer) }}</td>
                    }
                    @if (shown("status")) {
                      <td class="zen-px-3 zen-py-1.5 zen-capitalize">{{ r.status }}</td>
                    }
                    @if (shown("amount")) {
                      <td class="zen-px-3 zen-py-1.5 zen-text-end zen-tabular-nums">{{ inr(r.amount) }}</td>
                    }
                    @if (shown("due")) {
                      <td class="zen-px-3 zen-py-1.5 zen-tabular-nums">{{ r.due }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
            <button
              type="button"
              class="zen-self-start zen-cursor-pointer zen-border-0 zen-bg-transparent zen-p-0 zen-text-xs zen-text-zen-muted-fg zen-underline"
              (click)="reset()"
            >
              Reset the demo's saved views
            </button>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ViewManagerDemo implements OnInit {
  protected readonly code = CODE;
  protected readonly standard = STANDARD;
  protected readonly sorts = SORTS;
  protected readonly columns = COLUMNS;
  protected readonly views = signal<SavedView<ScreenState>[]>(STARTER);
  protected readonly activeId = signal<string | null>(null);
  protected readonly state = signal<ScreenState>(clone(STANDARD));
  protected readonly notice = signal("");
  private readonly inrFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  protected readonly filterText = computed(() => describeFilter(this.state().filter, FIELDS) || "none");
  protected readonly rows = computed(() => {
    const s = this.state();
    const [key, dir] = s.sort.split(":");
    const k = key as keyof Invoice;
    return INVOICES.filter(filterPredicate(s.filter, FIELDS, (r, f) => r[f as keyof Invoice]))
      .slice()
      .sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * (dir === "desc" ? -1 : 1));
  });

  ngOnInit(): void {
    const stored = load();
    this.views.set(stored);
    // A shared link (?view=…) wins; else the default view; else Standard.
    const shared = decodeView(new URLSearchParams(location.search).get("view"));
    if (shared) {
      const s = shared.state as Partial<ScreenState>;
      const filter = loadFilter(s?.filter ?? newGroup(), FIELDS);
      this.state.set({
        filter: filter.filter,
        sort: SORTS.some((o) => o.value === s?.sort) ? s.sort! : STANDARD.sort,
        columns: { ...STANDARD.columns, ...(s?.columns ?? {}) },
      });
      this.activeId.set(null);
      this.notice.set(
        `Opened a shared view, “${shared.name}”. Save as to keep it.${filter.dropped.length ? ` Left out: ${filter.dropped.join("; ")}.` : ""}`,
      );
      return;
    }
    this.apply(stored.find((v) => v.isDefault) ?? null);
  }

  protected shown(c: string): boolean {
    return this.state().columns[c] !== false;
  }
  protected customer(id: string): string | undefined {
    return CUSTOMERS.find((c) => c.value === id)?.label;
  }
  protected inr(n: number): string {
    return this.inrFormat.format(n);
  }
  protected setSort(sort: string | null): void {
    if (sort && sort !== this.state().sort) this.state.set({ ...this.state(), sort });
  }
  protected setColumn(id: string, on: boolean): void {
    this.state.set({ ...this.state(), columns: { ...this.state().columns, [id]: on } });
  }

  /**
   * The callbacks read `views()` at call time, not a list closed over at
   * render: Save as, then make it the default, runs two in one action and the
   * second must build on the first's result (React keeps a ref for this).
   * Stored first: if storage refuses, the list on screen is not ahead of it, and the throw reaches ViewManager, which shows it. */
  private persist(next: SavedView<ScreenState>[]): void {
    localStorage.setItem(KEY, JSON.stringify(next));
    this.views.set(next);
  }

  protected apply(v: SavedView<ScreenState> | null): void {
    this.activeId.set(v?.id ?? null);
    // A saved filter is read against today's fields: anything that no longer exists is left out.
    const s = clone(v?.state ?? STANDARD);
    s.filter = loadFilter(s.filter, FIELDS).filter;
    this.state.set(s);
  }

  protected readonly save = (v: SavedView<ScreenState>): void =>
    this.persist(this.views().map((x) => (x.id === v.id ? clone(v) : x)));
  protected readonly create = (v: SavedView<ScreenState>): void => {
    this.persist([...this.views(), clone(v)]);
    this.activeId.set(v.id);
  };
  protected readonly rename = (id: string, name: string): void =>
    this.persist(this.views().map((x) => (x.id === id ? { ...x, name } : x)));
  protected readonly remove = (id: string): void => {
    this.persist(this.views().filter((x) => x.id !== id));
    if (this.activeId() === id) this.activeId.set(null);
  };
  protected readonly setDefault = (id: string | null): void => this.persist(withDefault(this.views(), id));

  protected share(token: string): void {
    const url = `${location.origin}${location.pathname}?view=${token}`;
    void navigator.clipboard?.writeText(url).catch(() => {});
    this.notice.set(`Link copied: ${url.length > 90 ? `${url.slice(0, 90)}…` : url}`);
  }

  protected reset(): void {
    localStorage.removeItem(KEY);
    this.views.set(STARTER);
    this.apply(null);
    this.notice.set("Demo views reset.");
  }
}

import { ChangeDetectionStrategy, Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { ExportFormat, ExportRequest } from "@algorisys/zen-ui-core/export-request";
import { DataTable } from "../components/data-table/data-table";
import type {
  CellContext,
  CellEditPayload,
  ColumnDef,
  ColumnFiltersState,
  DataTableBulkContext,
  DataTableManualPagination,
  DataTableMenuTarget,
  HeaderContext,
  Row,
  RowSelectionState,
  SortingState,
} from "../components/data-table/types";
import {
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "../components/context-menu/context-menu";
import { Badge } from "../components/badge/badge";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

/* -------------------------- sample data --------------------------- */
interface Person {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Manager" | "Member" | "Guest";
  status: "active" | "invited" | "suspended";
  lastSeen: string;
  /* extra columns used by the pinning demo to push the row width past
   * the viewport so horizontal scrolling actually happens. */
  department: string;
  location: string;
  phone: string;
  manager: string;
  salary: number;
  joinedYear: number;
}

const DEPARTMENTS = ["Engineering", "Product", "Design", "Sales", "Support", "Ops"];
const LOCATIONS = ["Bengaluru", "Mumbai", "Pune", "Delhi", "Hyderabad", "Chennai"];
const MANAGERS = ["Frances Allen", "Adele Goldberg", "Radia Perlman", "Barbara Liskov"];

const NAMES = [
  "Ada Lovelace", "Alan Turing", "Grace Hopper", "Edsger Dijkstra", "Donald Knuth",
  "Margaret Hamilton", "Tim Berners-Lee", "Linus Torvalds", "Barbara Liskov",
  "Brian Kernighan", "Dennis Ritchie", "Ken Thompson", "Niklaus Wirth",
  "Hedy Lamarr", "Bjarne Stroustrup", "John McCarthy", "Vint Cerf",
  "Frances Allen", "Adele Goldberg", "Radia Perlman",
];
const ROLES: Person["role"][] = ["Admin", "Manager", "Member", "Guest"];
const STATUSES: Person["status"][] = ["active", "invited", "suspended"];

const makePeople = (count: number): Person[] =>
  Array.from({ length: count }, (_, i) => {
    const name = NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : "");
    return {
      id: `p-${i + 1}`,
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@algorisys.com`,
      role: ROLES[i % ROLES.length],
      status: STATUSES[i % STATUSES.length],
      lastSeen: new Date(Date.now() - i * 86_400_000).toLocaleDateString(),
      department: DEPARTMENTS[i % DEPARTMENTS.length],
      location: LOCATIONS[i % LOCATIONS.length],
      phone: `+91 9${String(800000000 + i * 137).padStart(9, "0")}`,
      manager: MANAGERS[i % MANAGERS.length],
      salary: 60_000 + ((i * 1234) % 240_000),
      joinedYear: 2018 + (i % 8),
    };
  });

const SMALL = makePeople(8);
const MEDIUM = makePeople(40);
const LARGE = makePeople(2000);
const HUGE = makePeople(10_000);
const MENU_PEOPLE = HUGE.slice(0, 1000);

const statusBadgeColor = (s: Person["status"]) => (s === "active" ? "success" : s === "invited" ? "info" : "error");
const inr = (n: number) => n.toLocaleString("en-IN");

/* Templates the columns render through (a status badge, a Σ, an aligned number). */
type CellTpl<T> = TemplateRef<{ $implicit: CellContext<T> }>;
type HeadTpl<T> = TemplateRef<{ $implicit: HeaderContext<T> }>;
/** A template that reads only `getValue()`, typed for the row type of the table it renders in. */
const asCell = <T>(tpl: TemplateRef<unknown>) => tpl as CellTpl<T>;

/* -------------------------- section 6c: an order's lines ----------- */
interface Line {
  id: string;
  item: string;
  qty: number;
  rate: number;
  uom: string;
  note: string;
}
const UOMS = ["Nos", "Kg", "Box", "Litre"];
const makeLines = (count: number): Line[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `l-${i + 1}`,
    item: `ITEM-${String(1000 + i)}`,
    qty: 1 + (i % 12),
    rate: 50 + ((i * 37) % 950),
    uom: UOMS[i % UOMS.length],
    note: "",
  }));
const lineColumns: ColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item", meta: { editable: true } },
  { accessorKey: "qty", header: "Qty", meta: { editable: true, editVariant: "number" } },
  {
    accessorKey: "uom",
    header: "UOM",
    meta: { editable: true, editVariant: "select", editOptions: UOMS.map((u) => ({ label: u, value: u })) },
  },
  { accessorKey: "rate", header: "Rate (₹)", meta: { editable: true, editVariant: "number" } },
  {
    id: "amount",
    header: "Amount (₹)",
    accessorFn: (l) => l.qty * l.rate,
    cell: (info) => inr(info.getValue() as number),
  },
  { accessorKey: "note", header: "Note", meta: { editable: true } },
];

/* -------------------------- section 26: totals --------------------- */
interface TotalLine {
  item: string;
  customer: string;
  qty: number;
  rate: number;
  amount: number;
  due: string;
}
const TOTAL_CUSTOMERS = ["Acme Traders", "Bharat Steels", "Coastal Agencies"];
const TOTAL_ITEMS = ["Hex Bolt M8", "MS Sheet 2mm", "Cutting Oil", "Bearing 6204", "V-Belt B-48", "SS Rod 12mm"];
// Rates in paise-precise rupees: summing them as doubles drifts; the totals here do not.
const LINES: TotalLine[] = Array.from({ length: 60 }, (_, i) => {
  const qty = 1 + ((i * 7) % 23);
  const rate = Math.round((10.1 + ((i * 37) % 900) * 1.37) * 100) / 100;
  return {
    item: TOTAL_ITEMS[i % TOTAL_ITEMS.length],
    customer: TOTAL_CUSTOMERS[(i * 5) % 3],
    qty,
    rate,
    amount: Math.round(qty * rate * 100) / 100,
    due: `2026-${String(10 + (i % 3)).padStart(2, "0")}-${String(1 + ((i * 3) % 28)).padStart(2, "0")}`,
  };
});
const inrTotal = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* -------------------- sections 30–32: styling, frozen rows, RTL ------ */
const styledColumns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", meta: { className: "zen-font-medium" } },
  { accessorKey: "department", header: "Department" },
  {
    accessorKey: "salary",
    header: "Salary (₹)",
    cell: (info) => inr(info.row.original.salary),
    meta: {
      headerClassName: "zen-text-end",
      // A function of the row: per-cell styling.
      className: (p: Person) => cn("zen-text-end zen-tabular-nums", p.salary >= 65_000 && "zen-font-semibold zen-text-zen-success"),
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { className: (p: Person) => p.status === "suspended" && "zen-text-zen-error" },
  },
];
type IdLine = TotalLine & { id: string };
const frozenColumns: ColumnDef<IdLine>[] = [
  { accessorKey: "item", header: "Item", size: 160 },
  { accessorKey: "customer", header: "Customer", size: 200 },
  { accessorKey: "due", header: "Latest due", size: 140, meta: { aggregate: "max" } },
  { accessorKey: "qty", header: "Qty", size: 110, meta: { aggregate: "sum", className: "zen-text-end zen-tabular-nums", headerClassName: "zen-text-end" } },
  { accessorKey: "rate", header: "Rate", size: 130, meta: { aggregate: "avg", className: "zen-text-end zen-tabular-nums" }, cell: (c) => inrTotal.format(c.getValue() as number) },
  {
    accessorKey: "amount",
    header: "Amount",
    size: 160,
    meta: { aggregate: "sum", className: "zen-text-end zen-tabular-nums", formatTotal: (v) => `₹${inrTotal.format(v as number)}` },
    cell: (c) => inrTotal.format(c.getValue() as number),
  },
];
const LINES_WITH_IDS: IdLine[] = LINES.map((l, i) => ({ ...l, id: `L${i + 1}` }));
const RTL_LINES = LINES_WITH_IDS.slice(0, 12);
const footerColumns: ColumnDef<IdLine>[] = [
  { accessorKey: "item", header: "Item", footer: "60 lines, prices ex-tax" },
  { accessorKey: "customer", header: "Customer" },
  { accessorKey: "due", header: "Due" },
];

/* Section 24: a footer that totals the filtered rows. */
const footerTotalColumns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", footer: () => "TOTALS" },
  { accessorKey: "role", header: "Role" },
  {
    accessorKey: "salary",
    header: "Salary",
    cell: (info) => `$${(info.getValue() as number).toLocaleString()}`,
    footer: ({ table }) =>
      `$${table
        .getFilteredRowModel()
        .rows.reduce((sum, r) => sum + r.original.salary, 0)
        .toLocaleString()}`,
  },
];

/* Section 19: inline editing. */
const editColumns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", meta: { editable: true } },
  { accessorKey: "email", header: "Email", meta: { editable: true } },
  {
    accessorKey: "role",
    header: "Role",
    meta: { editable: true, editVariant: "select", editOptions: ROLES.map((r) => ({ label: r, value: r })) },
  },
  {
    accessorKey: "salary",
    header: "Salary (₹)",
    cell: ({ row }) => (typeof row.original.salary === "number" ? inr(row.original.salary) : row.original.salary),
    meta: { editable: true, editVariant: "number" },
  },
  { accessorKey: "lastSeen", header: "Last seen" },
];

/* -------------------------- section 27: export on the server ------- */
// A stand-in for your server: 100,000 ledger lines that never come to the browser.
// The table asks it for one page at a time; Export hands it an ExportRequest.
interface Entry {
  id: string;
  date: string;
  account: string;
  party: string;
  amount: number;
}
const LEDGER_SIZE = 100_000;
const ACCOUNTS = ["Sales", "Purchases", "Bank", "Cash", "Debtors", "Creditors"];
const PARTIES = ["Acme Traders", "Bharat Steels", "Coastal Agencies", "Deccan Engineering", "Eastern Mills"];
const entryAt = (i: number): Entry => ({
  id: `GL-${String(i + 1).padStart(6, "0")}`,
  date: `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + ((i * 7) % 28)).padStart(2, "0")}`,
  account: ACCOUNTS[(i * 13) % ACCOUNTS.length],
  party: PARTIES[(i * 7) % PARTIES.length],
  amount: Math.round(((i * 7919) % 2_500_000) + 99) / 100,
});
const mockServer = {
  /** The rows matching a search, column filters and sort: what a SQL query would select. */
  match(search: string, filters: readonly { id: string; value: unknown }[], sort: readonly { id: string; desc: boolean }[]) {
    const s = search.trim().toLowerCase();
    const textOf = (v: unknown) =>
      (v && typeof v === "object" && "value" in (v as object) ? String((v as { value: unknown }).value ?? "") : String(v ?? "")).toLowerCase();
    const idx: number[] = [];
    for (let i = 0; i < LEDGER_SIZE; i++) {
      const e = entryAt(i);
      if (s && !`${e.id} ${e.account} ${e.party}`.toLowerCase().includes(s)) continue;
      if (filters.some((f) => !String(e[f.id as keyof Entry]).toLowerCase().includes(textOf(f.value)))) continue;
      idx.push(i);
    }
    const [first] = sort;
    if (first) {
      const k = first.id as keyof Entry;
      idx.sort((a, b) => {
        const x = entryAt(a)[k],
          y = entryAt(b)[k];
        return (x < y ? -1 : x > y ? 1 : 0) * (first.desc ? -1 : 1);
      });
    }
    return idx;
  },
};
const LEDGER_CONTEXT = { ledger: "FY 2026-27" };
const LEDGER_PAGE_SIZE = 25;

/* -------------------------- code examples -------------------------- */
const CODE = {
  headerVariant: `<zen-data-table [data]="people" [columns]="columns" />                              <!-- plain -->
<zen-data-table [data]="people" [columns]="columns" headerVariant="underline" />
<zen-data-table [data]="people" [columns]="columns" headerVariant="branded" />`,
  minimal: `<zen-data-table [data]="people" [columns]="columns" />`,
  sorting: `<zen-data-table [data]="people" [columns]="columns" enableSorting />`,
  pagination: `<zen-data-table [data]="medium" [columns]="columns" enablePagination [pageSize]="10" />`,
  globalFilter: `<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableColumnFilters
  enableColumnVisibility
  enablePagination
  globalFilterPlaceholder="Search people…"
/>`,
  selection: `<zen-data-table [data]="small" [columns]="columns" enableRowSelection enablePagination />`,
  keyboard: `<zen-data-table
  [data]="small"
  [columns]="columns"
  enableRowSelection
  enableKeyboardNavigation
  (rowActivate)="open($event.row.original, { newTab: $event.event.ctrlKey || $event.event.metaKey })"
  [rowLabel]="rowLabel"
/>

rowLabel = (row: Row<Person>) => row.original.name;`,
  virtualized: `<zen-data-table
  [data]="largeDataset"
  [columns]="columns"
  enableSorting
  enableVirtualization
  [maxBodyHeight]="400"
/>`,
  rowVirtualization: `<ng-template #details let-row><app-details [person]="row.original" /></ng-template>

<zen-data-table
  [data]="tenThousandPeople"
  [columns]="columns"
  enableRowVirtualization
  enableSorting
  enableGrouping
  [(grouping)]="grouping"
  enableRowSelection
  enableKeyboardNavigation
  (rowActivate)="open($event.row.original)"
  [renderSubRow]="details"
  fillHeight
/>  <!-- fillHeight: inside a frame with a height; or [maxBodyHeight]="420" -->`,
  cellNavigation: `<zen-data-table
  [data]="lines()"
  [columns]="columns"
  [getRowId]="lineId"
  enableCellNavigation
  enableRowVirtualization
  (cellEdit)="apply([$event])"
  (cellsEdit)="apply($event)"
  fillHeight
/>
<!-- columns: meta: { editable: true, editVariant: "number" | "select" } -->
<!-- (cellsEdit): a paste, or Delete over a range -->`,
  contextMenu: `<ng-template #rowMenu let-t>
  <zen-context-menu-label>{{ t.selection.length > 1 ? t.selection.length + " rows" : t.row.original.name }}</zen-context-menu-label>
  <zen-context-menu-item (select)="openInNewTab(t.row.original)">Open in new tab</zen-context-menu-item>
  <zen-context-menu-item (select)="copy(t.selection)">Copy name</zen-context-menu-item>
  <zen-context-menu-separator />
  <zen-context-menu-item variant="destructive" (select)="remove(t.selection)">Delete…</zen-context-menu-item>
</ng-template>

<zen-data-table
  [data]="people"
  [columns]="columns"
  [getRowId]="personId"
  enableRowSelection
  enableKeyboardNavigation
  enableRowVirtualization
  [contextMenu]="rowMenu"
  fillHeight
/>`,
  manualPagination: `page = signal(0);
slice = resource({ params: () => this.page(), loader: ({ params }) => fetchPeople(params) });
manual = computed<DataTableManualPagination>(() => ({
  pageIndex: this.page(),
  pageCount: serverPageCount,
  pageSize: 10,
  onPageChange: (p) => this.page.set(p),
}));

<zen-data-table [data]="slice.value() ?? []" [columns]="columns" [manualPagination]="manual()" />`,
  separators: `<zen-data-table
  [data]="people"
  [columns]="columns"
  enableColumnSeparators
/>`,
  rowOrder: `data = signal(initial);

handleOrderChange(orderedIds: string[]) {
  const byId = new Map(this.data().map((d) => [d.id, d]));
  this.data.set(orderedIds.map((id) => byId.get(id)!));
}

<zen-data-table
  [data]="data()"
  [columns]="columns"
  [getRowId]="rowId"
  enableRowOrdering
  (rowOrderChange)="handleOrderChange($event)"
/>
<!-- rowId = (row) => row.id: stable identity across reorders -->`,
  multiSort: `<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableSorting
  enableMultiSort
  enablePagination
/>`,
  resizing: `<zen-data-table
  [data]="small"
  [columns]="columns"
  enableColumnResizing
/>`,
  ordering: `<zen-data-table
  [data]="small"
  [columns]="columns"
  enableColumnOrdering
  (columnOrderChange)="saveOrder($event)"
/>

saveOrder(order: string[]) {
  localStorage.setItem("cols", JSON.stringify(order));
}`,
  perColumnFilters: `<zen-data-table
  [data]="medium"
  [columns]="columns"
  enablePerColumnFilters
  enablePagination
/>`,
  export: `<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableRowSelection
  enableColumnFilters
  enablePagination
  enableExport
  exportFilename="people"
/>`,
  stickyHeader: `<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableSorting
  stickyHeader
  [maxBodyHeight]="280"
/>`,
  pinning: `<zen-data-table
  [data]="medium"
  [columns]="sizedColumns"
  enableColumnPinning
  [initialColumnPinning]="{ left: ['name'], right: ['lastSeen'] }"
  enableSorting
  enableColumnResizing
  stickyHeader
  [maxBodyHeight]="320"
/>
<!-- sizedColumns: 11 columns, all with an explicit size -->`,
  virtualAll: `<zen-data-table
  [data]="large"
  [columns]="sizedColumns"
  enableVirtualization
  enableColumnPinning
  [initialColumnPinning]="{ left: ['name'], right: ['lastSeen'] }"
  enableColumnResizing
  enableColumnOrdering
  enablePerColumnFilters
  enableSorting
  [maxBodyHeight]="360"
/>
<!-- sizedColumns: each column has size: <px> -->`,
  filterOperators: `const columns: ColumnDef<Person>[] = [
  { accessorKey: "name",   header: "Name",
    meta: { filterVariant: "text" } },
  { accessorKey: "role",   header: "Role",
    meta: { filterVariant: "select",
            filterOptions: [{ label: "Admin", value: "Admin" }, …] } },
  { accessorKey: "salary", header: "Salary",
    meta: { filterVariant: "numberRange" } },
  { accessorKey: "joinedYear", header: "Joined",
    meta: { filterVariant: "number" } },
];

<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableSorting
  enableColumnFilters
  enablePerColumnFilters
/>`,
  inlineEdit: `rows = signal(makePeople(8));

const columns: ColumnDef<Person>[] = [
  { accessorKey: "name",   header: "Name",   meta: { editable: true } },
  { accessorKey: "email",  header: "Email",  meta: { editable: true } },
  { accessorKey: "role",   header: "Role",
    meta: { editable: true, editVariant: "select",
            editOptions: ROLES.map(r => ({ label: r, value: r })) } },
  { accessorKey: "salary", header: "Salary",
    meta: { editable: true, editVariant: "number" } },
];

<zen-data-table [data]="rows()" [columns]="columns" [getRowId]="id"
  enablePagination pageSize="5" enableGrouping
  (cellEdit)="apply($event)" />

apply({ rowId, columnId, value }: CellEditPayload) {
  this.rows.update(prev => prev.map(r =>
    r.id === rowId ? { ...r, [columnId]: value } : r));
}`,
  bulk: `<ng-template #bulk let-b>
  <button zenButton size="sm" (click)="remove(b.rows)">Delete</button>
  <button zenButton size="sm" variant="outline" (click)="b.clear()">Cancel</button>
</ng-template>

<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableRowSelection
  enablePagination
  enableColumnFilters
  [renderBulkActions]="bulk"
/>`,
  subRow: `<ng-template #detail let-row>
  <div class="zen-px-6 zen-py-3 zen-text-sm">
    <strong>Email:</strong> {{ row.original.email }}<br />
    <strong>Department:</strong> {{ row.original.department }}<br />
    <strong>Manager:</strong> {{ row.original.manager }}
  </div>
</ng-template>

<zen-data-table [data]="small" [columns]="columns" [renderSubRow]="detail" />`,
  rowClass: `<zen-data-table
  [data]="small"
  [columns]="columns"
  [rowClass]="tint"
/>

tint = (row: Row<Person>) =>
  row.original.status === "suspended" ? "zen-bg-zen-error-soft"
  : row.original.status === "invited" ? "zen-bg-zen-info-soft"
  : undefined;`,
  grouping: `<ng-template #salarySum let-c><strong>Σ {{ c.getValue().toLocaleString("en-IN") }}</strong></ng-template>

cols = computed<ColumnDef<Person>[]>(() => [
  { accessorKey: "role",   header: "Role" },
  { accessorKey: "name",   header: "Name" },
  { accessorKey: "salary", header: "Salary (₹)",
    aggregationFn: "sum",
    cell: (info) => (info.getValue() as number).toLocaleString("en-IN"),
    aggregatedCell: this.salarySum() },
  { accessorKey: "status", header: "Status",
    aggregationFn: "count",
    aggregatedCell: (info) => \`\${info.getValue()} rows\` },
]);

<zen-data-table
  [data]="medium"
  [columns]="cols()"
  enableGrouping
  enableColumnVisibility
  [initialGrouping]="['role']"
/>
<!-- enableColumnVisibility shows the Group-by trigger in the toolbar -->`,
  footers: `const columns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", footer: "TOTALS" },
  {
    accessorKey: "salary",
    header: "Salary",
    cell: (i) => money(i.getValue()),
    footer: ({ table }) =>
      money(
        table
          .getFilteredRowModel()
          .rows.reduce((sum, r) => sum + r.original.salary, 0),
      ),
  },
];`,
  everything: `<zen-data-table
  [data]="medium"
  [columns]="columns"
  enableSorting
  enableMultiSort
  enablePagination
  enableColumnFilters
  enablePerColumnFilters
  enableRowSelection
  enableColumnVisibility
  enableColumnOrdering
  enableColumnResizing
  enableExport
/>`,
  totals: `const columns: ColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item" },                       // "Total" goes here
  { accessorKey: "qty", header: "Qty", meta: { aggregate: "sum" } },
  { accessorKey: "rate", header: "Rate", meta: { aggregate: "avg" } },
  { accessorKey: "amount", header: "Amount",
    meta: { aggregate: "sum", formatTotal: (v) => \`₹\${inr.format(v)}\` } },
  { accessorKey: "due", header: "Latest due", meta: { aggregate: "max" } },
];

<zen-data-table [data]="lines" [columns]="columns" fillHeight enablePerColumnFilters />`,
  totalsGrouped: `<zen-data-table [data]="lines" [columns]="columns" enableGrouping [initialGrouping]="['customer']" />`,
  serverExport: `<zen-data-table
  [data]="page.rows" [manualPagination]="…" manualSorting manualFiltering
  [getRowId]="entryId" enableRowSelection
  exportFilename="ledger" exportTitle="General ledger"
  [onExport]="exportLedger"
/>

exportLedger = (format: ExportFormat, request: ExportRequest) =>
  fetch("/api/method/myapp.export_ledger", {
    method: "POST", body: JSON.stringify(request),
  }).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.statusText))));

// The server (yours): read request.columns / filters / sort / scope,
// query the full ledger, write the .xlsx / .pdf / .csv, send it back.`,
  manageColumns: `<ng-template #salaryHead><span class="zen-block zen-text-end">Salary (₹)</span></ng-template>

columns = computed<ColumnDef<Person>[]>(() => [
  { accessorKey: "name", header: () => "Name", meta: { label: "Name" } },
  { accessorKey: "salary", header: this.salaryHead(), meta: { label: "Salary" } },
  …
]);

<zen-data-table [data]="people" [columns]="columns()" enableSorting
  enableColumnVisibility enableColumnOrdering enableColumnResizing
  persistKey="demo-manage-columns" />`,
  pagerToolbar: `<zen-data-table [data]="people" [columns]="columns" enableSorting enablePagination
  enableColumnVisibility toolbarPlacement="pagination" />`,
  styling: `const columns: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", meta: { className: "zen-font-medium" } },
  { accessorKey: "salary", header: "Salary (₹)",
    meta: {
      headerClassName: "zen-text-end",
      className: (p) => cn("zen-text-end", p.salary >= 65_000 && "zen-text-zen-success"),
    } },
  { accessorKey: "status", header: "Status",
    meta: { className: (p) => p.status === "suspended" && "zen-text-zen-error" } },
];

<zen-data-table [data]="people" [columns]="columns"
  style="--zen-table-cell-font-size: 13px; --zen-table-cell-line-height: 18px" />`,
  frozen: `<zen-data-table
  [data]="lines" [columns]="columns" [getRowId]="lineId"
  enableRowPinning [initialRowPinning]="{ top: ['L1'], bottom: ['L60'] }"
  enableColumnPinning [initialColumnPinning]="{ left: ['item'], right: ['amount'] }"
  stickyHeader [maxBodyHeight]="320"
/>`,
  stickyFooter: `<zen-data-table [data]="lines" [columns]="columns" stickyHeader stickyFooter [maxBodyHeight]="240" />
<!-- columns: { accessorKey: "item", header: "Item", footer: "60 lines, prices ex-tax" }, … -->`,
  rtl: `<div dir="rtl">
  <zen-data-table [data]="lines" [columns]="columns" enableColumnPinning
    [initialColumnPinning]="{ left: ['item'], right: ['amount'] }" stickyHeader />
</div>`,
};

/**
 * DataTable demo — the same sections, titles and examples as React's
 * demos/data-table.tsx, with every data-testid scripts/check-table-dom.mjs
 * drives. Rich cells (badges, Σ, right-aligned numbers) are templates the
 * column lists read through viewChild, so those lists are computed.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataTable, Badge, Button, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuShortcut, CodeExample],
  template: `
    <!-- cell and header templates the column lists use -->
    <ng-template #statusCell let-c>
      <zen-badge variant="soft" [color]="statusColor(c.row.original.status)">{{ c.row.original.status }}</zen-badge>
    </ng-template>
    <ng-template #salarySum let-c><strong>Σ {{ inr(c.getValue()) }}</strong></ng-template>
    <ng-template #numCell let-c><span class="zen-block zen-text-end zen-tabular-nums">{{ c.getValue() }}</span></ng-template>
    <ng-template #moneyCell let-c><span class="zen-block zen-text-end zen-tabular-nums">{{ money(c.getValue()) }}</span></ng-template>
    <ng-template #salaryHead><span class="zen-block zen-w-full zen-text-end">Salary (₹)</span></ng-template>
    <ng-template #salaryCell let-c><span class="zen-block zen-text-end zen-tabular-nums">{{ inr(c.row.original.salary) }}</span></ng-template>

    <!-- section 6b's detail panel -->
    <ng-template #virtDetail let-row>
      <div class="zen-px-4 zen-py-3 zen-text-sm zen-text-zen-muted-fg">
        {{ row.original.email }} · {{ row.original.department }}, {{ row.original.location }} · reports to
        {{ row.original.manager }}
      </div>
    </ng-template>

    <!-- section 6d's row menu -->
    <ng-template #rowMenu let-t>
      <zen-context-menu-label>{{ t.selection.length > 1 ? t.selection.length + " rows" : t.row.original.name }}</zen-context-menu-label>
      <zen-context-menu-item (select)="menuAction.set('Opened ' + t.row.original.name + ' in a new tab')">
        Open in new tab<zen-context-menu-shortcut>Ctrl+Enter</zen-context-menu-shortcut>
      </zen-context-menu-item>
      <zen-context-menu-item (select)="menuCopy(t)">Copy name</zen-context-menu-item>
      <zen-context-menu-item (select)="menuAction.set('Duplicated ' + t.row.original.name)">Duplicate</zen-context-menu-item>
      <zen-context-menu-separator />
      <zen-context-menu-item variant="destructive" (select)="menuDelete(t)">Delete…</zen-context-menu-item>
    </ng-template>

    <!-- section 20's bulk actions -->
    <ng-template #bulk let-b>
      <button zenButton size="sm" color="error" (click)="pretendDelete(b)">Delete</button>
      <button zenButton size="sm" variant="outline" color="neutral" (click)="b.clear()">Cancel</button>
    </ng-template>

    <!-- section 21's detail panel -->
    <ng-template #detail let-row>
      <div class="zen-grid zen-grid-cols-3 zen-gap-x-4 zen-gap-y-1.5 zen-px-4 zen-py-2.5 zen-text-[13px] zen-text-zen-foreground">
        <div><strong>Department:</strong> {{ row.original.department }}</div>
        <div><strong>Location:</strong> {{ row.original.location }}</div>
        <div><strong>Manager:</strong> {{ row.original.manager }}</div>
        <div><strong>Phone:</strong> {{ row.original.phone }}</div>
        <div><strong>Salary:</strong> ₹{{ inr(row.original.salary) }}</div>
        <div><strong>Joined:</strong> {{ row.original.joinedYear }}</div>
      </div>
    </ng-template>

    <div class="demo-page">
      <h1>DataTable</h1>
      <p class="lede">
        Sorting, filtering, paging, selection, grouping, totals, pinning and windowing over one table engine shared with
        every binding, wrapped in the styled <code>Table</code> markup and the rest of the primitives. Every capability is
        opt-in via a flag.
      </p>

      <section class="demo-section">
        <h2>0. headerVariant — brand intensity of the column header</h2>
        <zen-code-example
          title='headerVariant: "plain" (default) | "underline" | "branded"'
          description="Pick how much brand color shows up in the header. Plain keeps neutral chrome (recommended for tables that share the screen with other content). Underline adds a 2-px primary rule under the header row. Branded fills the band with primary-soft + dark-primary label text — best for tables that anchor a page."
          [code]="code.headerVariant"
        >
          <div class="zen-flex zen-flex-col zen-gap-6">
            <div>
              <h4 class="zen-m-0 zen-mb-1 zen-text-[13px] zen-text-zen-muted-fg">plain (default)</h4>
              <zen-data-table [data]="small" [columns]="columns()" />
            </div>
            <div>
              <h4 class="zen-m-0 zen-mb-1 zen-text-[13px] zen-text-zen-muted-fg">underline</h4>
              <zen-data-table [data]="small" [columns]="columns()" headerVariant="underline" />
            </div>
            <div>
              <h4 class="zen-m-0 zen-mb-1 zen-text-[13px] zen-text-zen-muted-fg">branded</h4>
              <zen-data-table [data]="small" [columns]="columns()" headerVariant="branded" />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>1. Minimal — no toggles</h2>
        <zen-code-example title="Just data + columns" [code]="code.minimal">
          <zen-data-table [data]="small" [columns]="columns()" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Sorting (per-column toggle in the header)</h2>
        <zen-code-example title="enableSorting" description="Click a column header to cycle asc → desc → unsorted." [code]="code.sorting">
          <zen-data-table [data]="small" [columns]="columns()" enableSorting />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Pagination (client-side)</h2>
        <zen-code-example title="enablePagination with page-size selector" [code]="code.pagination">
          <zen-data-table [data]="medium" [columns]="columns()" enablePagination [pageSize]="10" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Global filter + column visibility</h2>
        <zen-code-example
          title="enableColumnFilters (global) + enableColumnVisibility"
          description="The toolbar shows a search input and a Columns dropdown."
          [code]="code.globalFilter"
        >
          <zen-data-table
            [data]="medium"
            [columns]="columns()"
            enableColumnFilters
            enableColumnVisibility
            enablePagination
            globalFilterPlaceholder="Search people…"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Row selection</h2>
        <zen-code-example
          title="enableRowSelection prepends a select column"
          description="Header checkbox supports tri-state (none / some / all)."
          [code]="code.selection"
        >
          <zen-data-table [data]="small" [columns]="columns()" enableRowSelection enablePagination />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5b. Keyboard rows</h2>
        <zen-code-example
          title="enableKeyboardNavigation + onRowActivate"
          description="Tab into the table once, then ↑/↓, Home/End and PageUp/PageDown move between rows. Enter opens the row (Ctrl+Enter reports the modifier); Space selects it and Ctrl+A selects the page."
          [code]="code.keyboard"
        >
          <zen-data-table
            [data]="small"
            [columns]="columns()"
            enableRowSelection
            enableKeyboardNavigation
            (rowActivate)="onKbActivate($event)"
            [rowLabel]="personLabel"
          />
          <p class="zen-text-sm zen-text-zen-muted-fg zen-mt-2" aria-live="polite">
            Opened: <span data-testid="kb-activated">{{ activated() || "nothing yet" }}</span>
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Virtualized — 2 000 rows, no pagination</h2>
        <zen-code-example
          title="enableVirtualization renders only the visible window"
          description="Scroll the table body. Sticky header stays in view."
          [code]="code.virtualized"
        >
          <zen-data-table [data]="large" [columns]="columns()" enableSorting enableVirtualization [maxBodyHeight]="400" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6b. Row virtualization — 10 000 rows, every feature on</h2>
        <zen-code-example
          title="enableRowVirtualization keeps grouping, expanding, selection and the keyboard"
          description="Only the rows in view are rendered, inside the regular table. Group by role, expand a row, or click a row and move with ↑/↓, PageUp/PageDown and Home/End: the focused row is scrolled into view and stays mounted while you scroll away."
          [code]="code.rowVirtualization"
        >
          <div class="zen-flex zen-gap-2 zen-mb-3">
            <button zenButton size="sm" variant="outline" [attr.aria-pressed]="virtGrouping().length > 0" (click)="toggleVirtGrouping()">
              {{ virtGrouping().length ? "Ungroup" : "Group by role" }}
            </button>
          </div>
          <!-- fillHeight: the table fills this frame, as a list that is a page's main pane. -->
          <div class="zen-flex zen-h-[440px] zen-flex-col">
            <zen-data-table
              [data]="huge"
              [columns]="groupedColumns()"
              [getRowId]="personId"
              enableRowVirtualization
              enableSorting
              enableGrouping
              [(grouping)]="virtGrouping"
              enableRowSelection
              enableKeyboardNavigation
              [rowLabel]="groupOrPersonLabel"
              (rowActivate)="virtOpened.set($event.row.original.name)"
              [renderSubRow]="virtDetail"
              fillHeight
            />
          </div>
          <p class="zen-text-sm zen-text-zen-muted-fg zen-mt-2" aria-live="polite">
            Opened: <span data-testid="virt-activated">{{ virtOpened() || "nothing yet" }}</span>
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6c. Cell navigation — work in it like a spreadsheet</h2>
        <zen-code-example
          title="enableCellNavigation: cell by cell, ranges, copy and paste"
          description="Click a cell, then move with the arrows, PageUp/PageDown, Home/End and Ctrl+Home/End. Enter or F2 edits, or just type; Enter in the editor moves down, Tab across, Esc goes back. Shift+arrows, Shift+click or a drag selects a range. Copy it into a spreadsheet, or paste a block from one; Delete clears. A cell takes only what its editor could produce: Amount is computed, so paste and Delete leave it alone, and UOM is a select with no empty option, so Delete leaves it as it is and a paste must match one of its options."
          [code]="code.cellNavigation"
        >
          <div class="zen-flex zen-h-[420px] zen-flex-col">
            <zen-data-table
              [data]="lines()"
              [columns]="lineColumns"
              [getRowId]="lineId"
              enableCellNavigation
              enableRowVirtualization
              (cellEdit)="applyLineEdits([$event])"
              (cellsEdit)="applyLineEdits($event)"
              fillHeight
            />
          </div>
          <p class="zen-text-sm zen-text-zen-muted-fg zen-mt-2" aria-live="polite">
            <span data-testid="cells-edited">{{ lastEdit() || "No changes yet." }}</span>
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6d. Context menu on rows</h2>
        <zen-code-example
          title="contextMenu: a right-click menu for the row, or the selected rows"
          description="Right-click a row, or focus one (click it, then use the arrows) and press the menu key or Shift+F10. The row becomes the focused one and the menu is for it; select a few rows first and a right-click on one of them acts on all of them. The header keeps the browser's own menu."
          [code]="code.contextMenu"
        >
          <div class="zen-flex zen-h-[360px] zen-flex-col">
            <zen-data-table
              [data]="menuPeople"
              [columns]="columns()"
              [getRowId]="personId"
              enableRowSelection
              enableKeyboardNavigation
              enableRowVirtualization
              [rowLabel]="personLabel"
              [contextMenu]="rowMenu"
              fillHeight
            />
          </div>
          <p class="zen-text-sm zen-text-zen-muted-fg zen-mt-2" aria-live="polite">
            <span data-testid="menu-action">{{ menuAction() || "Nothing chosen yet." }}</span>
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Server-driven pagination (manual)</h2>
        <zen-code-example
          title="manualPagination overrides client-side paging"
          description="Pass { pageIndex, pageCount, onPageChange }. The DataTable shows the slice you give it; it does not slice further. Use this when fetching from an API."
          [code]="code.manualPagination"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <zen-data-table [data]="serverSlice()" [columns]="columns()" [manualPagination]="serverManual()" />
            <div class="zen-flex zen-gap-2">
              <button zenButton size="sm" variant="outline" (click)="serverPage.set(0)">Reset to page 1</button>
              <span class="zen-self-center zen-text-[13px] zen-text-zen-muted-fg">
                page {{ serverPage() + 1 }} / {{ serverPageCount }} (simulated server)
              </span>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Column separators (Zen theme opt-in)</h2>
        <zen-code-example
          title="enableColumnSeparators draws 1-px vertical dividers"
          description="Per Zen theme table spec — opt-in. Renders border-r on every cell except the last."
          [code]="code.separators"
        >
          <zen-data-table [data]="small" [columns]="columns()" enableColumnSeparators />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. Row reorder (drag handle)</h2>
        <zen-code-example
          title="enableRowOrdering + onRowOrderChange"
          description="Grip-handle column appears as the leading column. Drag a row up or down — the callback fires with the new ID order; caller re-arranges the source data. Not compatible with enableVirtualization (mutually exclusive)."
          [code]="code.rowOrder"
        >
          <zen-data-table
            [data]="orderable()"
            [columns]="columns()"
            [getRowId]="personId"
            enableRowOrdering
            (rowOrderChange)="handleRowOrderChange($event)"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. Multi-sort (Shift-click a second header)</h2>
        <zen-code-example
          title="enableSorting + enableMultiSort"
          description="Click one header to sort, then Shift-click another to add it as a secondary sort. A small priority badge (1, 2, …) appears next to the header label."
          [code]="code.multiSort"
        >
          <zen-data-table [data]="medium" [columns]="columns()" enableSorting enableMultiSort enablePagination />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>11. Column resizing (drag the right edge)</h2>
        <zen-code-example
          title="enableColumnResizing"
          description="A 4-px resize handle appears on the right edge of every header. Drag to resize; double-click handle to reset (TanStack default). Resize mode is \`onChange\` so the body updates while dragging."
          [code]="code.resizing"
        >
          <zen-data-table [data]="small" [columns]="columns()" enableColumnResizing />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>12. Column ordering (drag headers)</h2>
        <zen-code-example
          title="enableColumnOrdering + optional onColumnOrderChange"
          description="Drag a header sideways to reorder. The callback fires with the new column-id order — persist it to localStorage if you want it to stick across reloads."
          [code]="code.ordering"
        >
          <zen-data-table [data]="small" [columns]="columns()" enableColumnOrdering />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>13. Per-column filters</h2>
        <zen-code-example
          title="enablePerColumnFilters"
          description="A second header row renders an Input under every filterable column. Caller can combine with the global filter (\`enableColumnFilters\`) — both feed TanStack's filter model."
          [code]="code.perColumnFilters"
        >
          <zen-data-table [data]="medium" [columns]="columns()" enablePerColumnFilters enablePagination />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>14. CSV / JSON export</h2>
        <zen-code-example
          title="enableExport (+ exportFilename, exportOnlySelected)"
          description="Adds an Export menu to the toolbar with CSV and JSON items. Exports the currently filtered rows; set \`exportOnlySelected\` to limit to checked rows. The \`__select\` / \`__drag\` utility columns are excluded automatically."
          [code]="code.export"
        >
          <zen-data-table
            [data]="medium"
            [columns]="columns()"
            enableRowSelection
            enableColumnFilters
            enablePagination
            enableExport
            exportFilename="people"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>15. Sticky header</h2>
        <zen-code-example
          title="stickyHeader pins the <thead> while the body scrolls"
          description="Body is constrained to maxBodyHeight (default 480 px) so the sticky header has a real scroll context. In virtualized mode the header is already sticky and the prop is a no-op."
          [code]="code.stickyHeader"
        >
          <zen-data-table [data]="medium" [columns]="columns()" enableSorting stickyHeader [maxBodyHeight]="280" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>16. Column pinning</h2>
        <zen-code-example
          title="Freeze columns to the left or right edge"
          description="enableColumnPinning + initialColumnPinning={{ '{' }} left, right {{ '}' }}. Pinned cells get a 1-px divider + soft shadow on their inner edge. The 11 columns here total ~1900 px so scrolling sideways slides the middle columns past the pinned Name (left) and Last seen (right). Combine with stickyHeader for a 2-D freeze."
          [code]="code.pinning"
        >
          <zen-data-table
            [data]="medium"
            [columns]="sizedColumns()"
            enableColumnPinning
            [initialColumnPinning]="nameLastSeenPins"
            enableSorting
            enableColumnResizing
            stickyHeader
            [maxBodyHeight]="320"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>17. Virtualization + pinning + resize + reorder + filters</h2>
        <zen-code-example
          title="The virtualized grid now wires column resize, reorder, and per-column filters"
          description="Drag any header sideways to reorder; drag the right edge to resize (and the body re-flows because the grid template reads the live columnSizing state). Per-column filters render as a second sticky row under the header — pinned columns keep their offsets so the inputs travel with the column on horizontal scroll. All on 2 000 virtualized rows."
          [code]="code.virtualAll"
        >
          <zen-data-table
            [data]="large"
            [columns]="sizedColumns()"
            enableVirtualization
            enableColumnPinning
            [initialColumnPinning]="nameLastSeenPins"
            enableColumnResizing
            enableColumnOrdering
            enablePerColumnFilters
            enableSorting
            [maxBodyHeight]="360"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>18. Per-column filter operators</h2>
        <zen-code-example
          title="meta.filterVariant picks the input control + filterFn"
          description='Each column declares meta.filterVariant: "text" | "number" | "numberRange" | "select" | "boolean". The matching control renders in the filter row and the matching filterFn is wired in automatically. Text and number variants get a tiny op-select (=, ≠, >, <, ≥, ≤, contains, starts with, ends with).'
          [code]="code.filterOperators"
        >
          <zen-data-table [data]="medium" [columns]="variantColumns()" enableSorting enableColumnFilters enablePerColumnFilters />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>19. Inline cell editing</h2>
        <zen-code-example
          title="meta.editable opts a column in; onCellEdit gets the commit"
          description="Double-click (or focus + Enter / Space) any editable cell. Edit a row on page 2, or inside a group opened from Group by, and the table stays where you were. Text columns get an <Input>, number columns get <NumberField> (with ± steppers), select columns open the Select primitive. Enter or blur commits, Esc cancels. The caller owns the data array — onCellEdit returns the new value and you decide how to apply it."
          [code]="code.inlineEdit"
        >
          <zen-data-table [data]="editRows()" [columns]="editColumns" [getRowId]="personId" enablePagination pageSize="5" enableGrouping (cellEdit)="applyPersonEdit($event)" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>20. Bulk actions + select-all-across-pages</h2>
        <zen-code-example
          title="renderBulkActions shows when ≥ 1 row is selected"
          description='Caller supplies the action buttons; DataTable supplies the selected count, the dismiss ✕, and the "Select all N matching" link that appears when only the current page is fully checked but more rows match the filter.'
          [code]="code.bulk"
        >
          <zen-data-table
            [data]="medium"
            [columns]="columns()"
            enableRowSelection
            enablePagination
            enableColumnFilters
            [renderBulkActions]="bulk"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>21. Expandable rows</h2>
        <zen-code-example
          title="renderSubRow renders a full-width detail panel under each expanded row"
          description="Prepends a chevron toggle column. Click it (or press Enter/Space when focused) to reveal the sub-row. Caller controls the panel content; DataTable just owns the toggle + the slot. Not wired into virtualized mode in this release."
          [code]="code.subRow"
        >
          <zen-data-table [data]="small" [columns]="columns()" [renderSubRow]="detail" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>22. rowClassName — per-row styling</h2>
        <zen-code-example
          title="Tint rows based on data — e.g. suspended users get a red wash"
          description="The hook is called once per rendered body row. The returned string is merged after the built-in classes, so it composes with hover / selected styling instead of replacing it."
          [code]="code.rowClass"
        >
          <zen-data-table [data]="small" [columns]="columns()" [rowClass]="tint" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>23. Row grouping</h2>
        <zen-code-example
          title="enableGrouping + initialGrouping — group by one or more columns"
          description='Rows that share the grouped column&apos;s value are nested under a "▶ value (N)" header row; clicking it expands/collapses. Other columns can declare an aggregationFn ("sum" / "mean" / "count" / etc.) and an aggregatedCell render fn — those values appear in the header row. The toolbar "Group by" menu adds / removes columns; multi-grouping is supported.'
          [code]="code.grouping"
        >
          <zen-data-table [data]="medium" [columns]="groupedColumns()" enableGrouping enableColumnVisibility [initialGrouping]="roleGrouping" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>24. Column footers</h2>
        <zen-code-example
          title="\`footer\` on a ColumnDef"
          description="Declaring footer on any column gives the table a <tfoot>. Columns without one render an empty cell, so the row stays aligned. This is where a column total goes — the thing every financial table needs and TanStack has always carried."
          [code]="code.footers"
        >
          <zen-data-table [data]="small" [columns]="footerTotalColumns" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>25. Everything together</h2>
        <zen-code-example title="All toggles on, virtualization off (uses pagination instead)" [code]="code.everything">
          <zen-data-table
            [data]="medium"
            [columns]="columns()"
            enableSorting
            enableMultiSort
            enablePagination
            enableColumnFilters
            enablePerColumnFilters
            enableRowSelection
            enableColumnVisibility
            enableColumnOrdering
            enableColumnResizing
            enableExport
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>26. Totals</h2>
        <zen-code-example
          title="meta.aggregate: a total that computes itself, exact in decimal"
          description="Sum, count, avg, min, max or your own function, per column. The footer totals every row the filters let through (across pages; totalsOver=&quot;page&quot; for this page only), stays in view as the rows scroll, and a grouped table shows each group's subtotal from the same declaration. Filter the Customer column and watch the totals follow."
          [code]="code.totals"
        >
          <div class="zen-flex zen-h-80 zen-flex-col" data-testid="totals-table">
            <zen-data-table [data]="totalLines" [columns]="totalColumns()" fillHeight enableColumnFilters enablePerColumnFilters />
          </div>
        </zen-code-example>
        <zen-code-example title="Grouped: each customer's subtotal, from the same declaration" [code]="code.totalsGrouped">
          <div data-testid="totals-grouped">
            <zen-data-table [data]="totalLines" [columns]="totalColumns()" enableGrouping [initialGrouping]="customerGrouping" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>27. Export on the server</h2>
        <zen-code-example
          title="onExport: the browser describes, the server builds"
          description="For data too large for the browser. Export hands your server an ExportRequest: the visible columns (header, width, format, total), filters, sort, grouping, locale, and all matching rows or the selected ids (even on pages never loaded). Your endpoint queries the full data and returns the file. Try a search, a sort, or selecting rows on two pages, then Export."
          [code]="code.serverExport"
        >
          <div data-testid="server-ledger" class="zen-w-full">
            <div class="zen-flex zen-w-full zen-flex-col zen-gap-3">
              <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" data-testid="ledger-counts">
                The server holds <strong>{{ fmt.format(ledgerSize) }}</strong> entries; {{ fmt.format(ledgerMatching().length) }} match; the
                browser has <strong>{{ ledgerRows().length }}</strong>.
              </p>
              <zen-data-table
                [data]="ledgerRows()"
                [columns]="entryColumns()"
                [getRowId]="entryId"
                enableSorting
                manualSorting
                [sorting]="ledgerSorting()"
                (sortingChange)="ledgerSorting.set($event); ledgerPage.set(0)"
                enableColumnFilters
                enablePerColumnFilters
                manualFiltering
                [columnFilters]="ledgerFilters()"
                (columnFiltersChange)="ledgerFilters.set($event); ledgerPage.set(0)"
                [globalFilter]="ledgerSearch()"
                (globalFilterChange)="ledgerSearch.set($event); ledgerPage.set(0)"
                enableRowSelection
                [(rowSelection)]="ledgerSelection"
                enablePagination
                [pageSize]="ledgerPageSize"
                [manualPagination]="ledgerManual()"
                exportFilename="ledger"
                exportTitle="General ledger"
                [exportContext]="ledgerContext"
                [onExport]="serve"
              />
              <label class="zen-flex zen-items-center zen-gap-2 zen-text-sm">
                <input type="checkbox" [checked]="failChecked()" (change)="failChecked.set($any($event.target).checked)" />
                Make the next export fail (to see the error)
              </label>
              @if (serverSaid()) {
                <p class="zen-m-0 zen-rounded-zen-md zen-bg-zen-muted zen-px-3 zen-py-2 zen-text-sm" data-testid="server-said">{{ serverSaid() }}</p>
              }
              @if (lastRequest()) {
                <details open>
                  <summary class="zen-cursor-pointer zen-text-sm zen-text-zen-muted-fg">What your server received</summary>
                  <pre class="zen-m-0 zen-mt-2 zen-max-h-72 zen-overflow-auto zen-rounded-zen-md zen-bg-zen-muted zen-p-3 zen-text-xs" data-testid="export-request">{{ lastRequest() }}</pre>
                </details>
              }
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>28. Manage columns from the keyboard</h2>
        <zen-code-example
          title="meta.label, Reset columns, keyboard resize and reorder"
          description="Headers here are functions (the salary head is right-aligned), so meta.label names each column for the Columns menu, the sort and resize labels and export. Open Columns (Enter works): arrow to a column and press Alt+↑ or Alt+↓ to move it, Space to hide it; Reset columns restores order, widths, visibility and pinning. Tab to a header's right edge and use the arrow keys to resize it (Shift for bigger steps). The layout is remembered (persistKey) until you reset it."
          [code]="code.manageColumns"
        >
          <div data-testid="manage-columns" class="zen-w-full">
            <zen-data-table
              [data]="small"
              [columns]="labelledColumns()"
              enableSorting
              enableColumnVisibility
              enableColumnOrdering
              enableColumnResizing
              persistKey="demo-manage-columns"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>29. Toolbar buttons in the pager row</h2>
        <zen-code-example
          title='toolbarPlacement="pagination"'
          description="A table whose toolbar would be one button need not spend a row on it: Export, Group by and Columns move into the pager row, beside the page buttons. The search box, when there is one, stays above the table. Without a pager they stay on top."
          [code]="code.pagerToolbar"
        >
          <div data-testid="pager-toolbar" class="zen-w-full">
            <zen-data-table
              [data]="medium"
              [columns]="columns()"
              enableSorting
              enablePagination
              enableColumnVisibility
              toolbarPlacement="pagination"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>30. Styling columns and cells</h2>
        <zen-code-example
          title="meta.className, meta.headerClassName, --zen-table-cell-font-size"
          description="A column's className styles its cells — a string for all of them, or a function of the row for one cell at a time (salaries from ₹65,000 in green, a suspended status in red). headerClassName styles its header. The body text size and line height are tokens, set here through the table's style prop."
          [code]="code.styling"
        >
          <div data-testid="styled-cells" class="zen-w-full">
            <zen-data-table
              [data]="small"
              [columns]="styledColumns"
              style="--zen-table-cell-font-size: 13px; --zen-table-cell-line-height: 18px"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>31. Frozen rows, a sticky footer, pinned totals</h2>
        <zen-code-example
          title="enableRowPinning + rowPinning={{ '{' }} top, bottom {{ '}' }}"
          description="Pinned rows stay in view under the header (top) or above the footer (bottom) while the rest scroll, and stay even when a filter or the page would hide them. A pinned column's total stays with its column when you scroll sideways. stickyFooter does the same for a footer without totals."
          [code]="code.frozen"
        >
          <div data-testid="frozen-rows" class="zen-w-full zen-max-w-[640px]">
            <zen-data-table
              [data]="linesWithIds"
              [columns]="frozenColumns"
              [getRowId]="lineId"
              enableRowPinning
              [initialRowPinning]="firstLastPins"
              enableColumnPinning
              [initialColumnPinning]="itemAmountPins"
              enableColumnVisibility
              enableRowSelection
              stickyHeader
              [maxBodyHeight]="320"
            />
          </div>
        </zen-code-example>
        <zen-code-example title="stickyFooter: a footer without totals stays in view too" [code]="code.stickyFooter">
          <div data-testid="sticky-footer" class="zen-w-full">
            <zen-data-table
              [data]="linesWithIds"
              [columns]="footerColumns"
              [getRowId]="lineId"
              enableRowSelection
              stickyHeader
              stickyFooter
              [maxBodyHeight]="240"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>32. Right to left</h2>
        <zen-code-example
          title='Pinned columns follow the reading direction (dir="rtl")'
          description="Pinned to the left means pinned to the START: in a right-to-left page the column sticks on the right, where its row begins, and the edge shadow faces the scrolling columns."
          [code]="code.rtl"
        >
          <div data-testid="rtl-pinned" dir="rtl" class="zen-w-full zen-max-w-[640px]">
            <zen-data-table
              [data]="rtlLines"
              [columns]="frozenColumns"
              [getRowId]="lineId"
              enableColumnPinning
              [initialColumnPinning]="itemAmountPins"
              stickyHeader
              [maxBodyHeight]="260"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DataTableDemo {
  protected readonly code = CODE;

  /* data */
  protected readonly small = SMALL;
  protected readonly medium = MEDIUM;
  protected readonly large = LARGE;
  protected readonly huge = HUGE;
  protected readonly menuPeople = MENU_PEOPLE;
  protected readonly totalLines = LINES;
  protected readonly linesWithIds = LINES_WITH_IDS;
  protected readonly rtlLines = RTL_LINES;

  /* static column lists */
  protected readonly lineColumns = lineColumns;
  protected readonly styledColumns = styledColumns;
  protected readonly frozenColumns = frozenColumns;
  protected readonly footerColumns = footerColumns;
  protected readonly footerTotalColumns = footerTotalColumns;
  protected readonly editColumns = editColumns;

  /* stable option objects (a literal in a template would be a new one each check) */
  protected readonly nameLastSeenPins = { left: ["name"], right: ["lastSeen"] };
  protected readonly itemAmountPins = { left: ["item"], right: ["amount"] };
  protected readonly firstLastPins = { top: ["L1"], bottom: ["L60"] };
  protected readonly roleGrouping = ["role"];
  protected readonly customerGrouping = ["customer"];

  /* helpers the templates call */
  protected readonly inr = inr;
  protected readonly statusColor = statusBadgeColor;
  protected money(v: number): string {
    return inrTotal.format(v);
  }
  protected readonly personId = (p: Person) => p.id;
  protected readonly lineId = (l: { id: string }) => l.id;
  protected readonly entryId = (e: Entry) => e.id;
  protected readonly personLabel = (row: Row<Person>) => row.original.name;
  protected readonly groupOrPersonLabel = (row: Row<Person>) => (row.original as Person | undefined)?.name ?? "Group";
  protected readonly tint = (row: Row<Person>) =>
    row.original.status === "suspended" ? "zen-bg-zen-error-soft" : row.original.status === "invited" ? "zen-bg-zen-info-soft" : undefined;

  /* templates the column lists render through */
  private readonly statusCell = viewChild.required<CellTpl<Person>>("statusCell");
  private readonly salarySum = viewChild.required<CellTpl<Person>>("salarySum");
  /* Shared by tables of different row types: typed per use through asCell(). */
  private readonly numCell = viewChild.required<TemplateRef<unknown>>("numCell");
  private readonly moneyCell = viewChild.required<TemplateRef<unknown>>("moneyCell");
  private readonly salaryHead = viewChild.required<HeadTpl<Person>>("salaryHead");
  private readonly salaryCell = viewChild.required<CellTpl<Person>>("salaryCell");

  protected readonly columns = computed<ColumnDef<Person>[]>(() => [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "role", header: "Role" },
    { accessorKey: "status", header: "Status", cell: this.statusCell() },
    { accessorKey: "lastSeen", header: "Last seen" },
  ]);

  /* Filter-variant columns — show the per-column filter operators.
   * `meta.filterVariant` picks the input control AND wires the matching
   * filterFn automatically. `filterOptions` feeds the `select` variant. */
  protected readonly variantColumns = computed<ColumnDef<Person>[]>(() => [
    { accessorKey: "name", header: "Name", meta: { filterVariant: "text" } },
    { accessorKey: "email", header: "Email", meta: { filterVariant: "text" } },
    {
      accessorKey: "role",
      header: "Role",
      meta: { filterVariant: "select", filterOptions: ROLES.map((r) => ({ label: r, value: r })) },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: this.statusCell(),
      meta: { filterVariant: "select", filterOptions: STATUSES.map((s) => ({ label: s, value: s })) },
    },
    { accessorKey: "salary", header: "Salary (₹)", cell: ({ row }) => inr(row.original.salary), meta: { filterVariant: "numberRange" } },
    { accessorKey: "joinedYear", header: "Joined", meta: { filterVariant: "number" } },
  ]);

  /* Grouped columns — Role is the group key, Salary aggregates as a sum
   * (Σ), Status as a count. Other columns are passthrough so when a group
   * is expanded the sub-rows look like a normal slice of the table. */
  protected readonly groupedColumns = computed<ColumnDef<Person>[]>(() => [
    { accessorKey: "role", header: "Role" },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "salary",
      header: "Salary (₹)",
      aggregationFn: "sum",
      cell: ({ row }) => inr(row.original.salary),
      aggregatedCell: this.salarySum(),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: this.statusCell(),
      aggregationFn: "count",
      aggregatedCell: ({ getValue }) => `${getValue() as number} row${(getValue() as number) === 1 ? "" : "s"}`,
    },
  ]);

  /* Function headers, named by meta.label (section 28). */
  protected readonly labelledColumns = computed<ColumnDef<Person>[]>(() => [
    { accessorKey: "name", header: () => "Name", meta: { label: "Name" }, size: 180 },
    { accessorKey: "role", header: () => "Role", meta: { label: "Role" }, size: 120 },
    { accessorKey: "department", header: () => "Department", meta: { label: "Department" }, size: 150 },
    { accessorKey: "salary", header: this.salaryHead(), meta: { label: "Salary" }, size: 140, cell: this.salaryCell() },
  ]);

  /* Sized columns — every leaf has an explicit `size`, so the grid emits a
   * row wider than the viewport. That horizontal overflow is what column
   * pinning pins against. Eleven columns at ~1900 px total > the demo
   * viewport, so the middle columns scroll while pinned name (left) + last
   * seen (right) stay put. */
  protected readonly sizedColumns = computed<ColumnDef<Person>[]>(() => [
    { accessorKey: "name", header: "Name", size: 180 },
    { accessorKey: "email", header: "Email", size: 240 },
    { accessorKey: "phone", header: "Phone", size: 160 },
    { accessorKey: "role", header: "Role", size: 110 },
    { accessorKey: "status", header: "Status", size: 120, cell: this.statusCell() },
    { accessorKey: "department", header: "Department", size: 140 },
    { accessorKey: "location", header: "Location", size: 130 },
    { accessorKey: "manager", header: "Manager", size: 180 },
    { accessorKey: "salary", header: "Salary (₹)", size: 130, cell: ({ row }) => inr(row.original.salary) },
    { accessorKey: "joinedYear", header: "Joined", size: 100 },
    { accessorKey: "lastSeen", header: "Last seen", size: 140 },
  ]);

  protected readonly totalColumns = computed<ColumnDef<TotalLine>[]>(() => [
    { accessorKey: "item", header: "Item" },
    { accessorKey: "customer", header: "Customer" },
    { accessorKey: "qty", header: "Qty", meta: { aggregate: "sum" }, cell: asCell<TotalLine>(this.numCell()) },
    { accessorKey: "rate", header: "Rate", meta: { aggregate: "avg" }, cell: asCell<TotalLine>(this.moneyCell()) },
    {
      accessorKey: "amount",
      header: "Amount",
      meta: { aggregate: "sum", formatTotal: (v) => `₹${inrTotal.format(v as number)}` },
      cell: asCell<TotalLine>(this.moneyCell()),
    },
    { accessorKey: "due", header: "Latest due", meta: { aggregate: "max" } },
  ]);

  protected readonly entryColumns = computed<ColumnDef<Entry>[]>(() => [
    { accessorKey: "id", header: "Entry" },
    { accessorKey: "date", header: "Date", meta: { exportFormat: { kind: "date" } } },
    { accessorKey: "account", header: "Account" },
    { accessorKey: "party", header: "Party" },
    {
      accessorKey: "amount",
      header: "Amount",
      meta: { exportFormat: { kind: "amount", currency: "INR", precision: 2 } },
      cell: asCell<Entry>(this.moneyCell()),
    },
  ]);

  /* ---- 5b, 6b: activation ---- */
  protected readonly activated = signal("");
  protected onKbActivate(e: { row: Row<Person>; event: KeyboardEvent }): void {
    this.activated.set(`${e.row.original.name}${e.event.ctrlKey || e.event.metaKey ? " (Ctrl+Enter)" : ""}`);
  }
  protected readonly virtGrouping = signal<string[]>([]);
  protected readonly virtOpened = signal("");
  protected toggleVirtGrouping(): void {
    this.virtGrouping.set(this.virtGrouping().length ? [] : ["role"]);
  }

  /* ---- 6c: cell navigation ---- */
  protected readonly lines = signal(makeLines(2000));
  protected readonly lastEdit = signal("");
  protected applyLineEdits(edits: CellEditPayload[]): void {
    const byRow = new Map<string, Record<string, unknown>>();
    for (const e of edits) byRow.set(e.rowId, { ...byRow.get(e.rowId), [e.columnId]: e.value });
    this.lines.update((prev) => prev.map((l) => (byRow.has(l.id) ? { ...l, ...byRow.get(l.id) } : l)));
    this.lastEdit.set(`${edits.length} cell${edits.length === 1 ? "" : "s"} changed`);
  }

  /* ---- 6d: context menu ---- */
  protected readonly menuAction = signal("");
  protected menuCopy(t: DataTableMenuTarget<Person>): void {
    this.menuAction.set(`Copied ${t.selection.map((r) => r.original.name).join(", ")}`);
  }
  protected menuDelete(t: DataTableMenuTarget<Person>): void {
    const n = t.selection.length;
    this.menuAction.set(`Asked to delete ${n} row${n === 1 ? "" : "s"}`);
  }

  /* ---- 7: server-driven pagination ---- */
  protected readonly serverPage = signal(0);
  private readonly serverPageSize = 10;
  protected readonly serverPageCount = Math.ceil(LARGE.length / this.serverPageSize);
  protected readonly serverSlice = computed(() =>
    LARGE.slice(this.serverPage() * this.serverPageSize, (this.serverPage() + 1) * this.serverPageSize),
  );
  protected readonly serverManual = computed<DataTableManualPagination>(() => ({
    pageIndex: this.serverPage(),
    pageCount: this.serverPageCount,
    pageSize: this.serverPageSize,
    onPageChange: (p) => this.serverPage.set(p),
  }));

  /* ---- 9: row reorder ----
   * We own the data array; on drag-end we re-arrange it. Stable IDs are
   * critical: without getRowId the table would key by row index (which
   * changes after a reorder) and the orderedIds → Person.id lookup below
   * would silently come back empty. */
  protected readonly orderable = signal<Person[]>(makePeople(6));
  protected handleRowOrderChange(orderedIds: string[]): void {
    this.orderable.update((prev) => {
      const byId = new Map(prev.map((p) => [p.id, p]));
      return orderedIds.map((id) => byId.get(id)).filter((p): p is Person => !!p);
    });
  }

  /* ---- 19: inline editing ----
   * Owns its own data so (cellEdit) can patch it. Stable IDs (Person.id)
   * mean the editing-cell pointer survives re-renders even after a commit
   * updates the row. */
  protected readonly editRows = signal<Person[]>(makePeople(8));
  protected applyPersonEdit({ rowId, columnId, value }: CellEditPayload): void {
    this.editRows.update((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [columnId]: columnId === "salary" ? Number(value ?? 0) : value } : r)),
    );
  }

  /* ---- 20: bulk actions ---- */
  protected pretendDelete(b: DataTableBulkContext<Person>): void {
    alert(`Pretend-deleting ${b.rows.length} row(s)`);
    b.clear();
  }

  /* ---- 27: export on the server ---- */
  protected readonly fmt = new Intl.NumberFormat("en-IN");
  protected readonly ledgerSize = LEDGER_SIZE;
  protected readonly ledgerPageSize = LEDGER_PAGE_SIZE;
  protected readonly ledgerContext = LEDGER_CONTEXT;
  protected readonly ledgerPage = signal(0);
  protected readonly ledgerSorting = signal<SortingState>([]);
  protected readonly ledgerFilters = signal<ColumnFiltersState>([]);
  protected readonly ledgerSearch = signal("");
  protected readonly ledgerSelection = signal<RowSelectionState>({});
  protected readonly lastRequest = signal("");
  protected readonly serverSaid = signal("");
  /** Make the next export fail; cleared by the failure it causes. */
  protected readonly failChecked = signal(false);
  protected readonly ledgerMatching = computed(() => mockServer.match(this.ledgerSearch(), this.ledgerFilters(), this.ledgerSorting()));
  protected readonly ledgerRows = computed(() =>
    this.ledgerMatching()
      .slice(this.ledgerPage() * LEDGER_PAGE_SIZE, (this.ledgerPage() + 1) * LEDGER_PAGE_SIZE)
      .map(entryAt),
  );
  protected readonly ledgerManual = computed<DataTableManualPagination>(() => ({
    pageIndex: this.ledgerPage(),
    pageCount: Math.max(1, Math.ceil(this.ledgerMatching().length / LEDGER_PAGE_SIZE)),
    pageSize: LEDGER_PAGE_SIZE,
    onPageChange: (p) => this.ledgerPage.set(p),
  }));
  /** The mock server's export endpoint. */
  protected readonly serve = async (format: ExportFormat, request: ExportRequest): Promise<Blob | void> => {
    this.lastRequest.set(JSON.stringify(request, null, 2));
    await new Promise((r) => setTimeout(r, 700)); // the server at work
    if (this.failChecked()) {
      this.failChecked.set(false);
      throw new Error("the server is busy, try again");
    }
    const rows =
      request.scope.kind === "selected"
        ? request.scope.ids.length
        : mockServer.match(request.filters.search ?? "", request.filters.columns, request.sort).length;
    if (format !== "csv") {
      this.serverSaid.set(
        `Your server would now build ledger.${format} from this request: ${this.fmt.format(rows)} rows. (This demo has no ${format} writer; CSV below is real.)`,
      );
      return;
    }
    // CSV: built from ALL the matching rows, not the page.
    const ids =
      request.scope.kind === "selected"
        ? request.scope.ids
        : mockServer.match(request.filters.search ?? "", request.filters.columns, request.sort).map((i) => entryAt(i).id);
    const byId = (id: string) => entryAt(Number(id.slice(3)) - 1);
    const cols = request.columns;
    const lines = [cols.map((c) => c.header).join(","), ...ids.map((id) => cols.map((c) => String(byId(id)[c.id as keyof Entry])).join(","))];
    this.serverSaid.set(`The server built ledger.csv: ${this.fmt.format(ids.length)} rows.`);
    return new Blob([lines.join("\n")], { type: "text/csv" });
  };
}

import { type AfterViewInit, Component, TemplateRef, signal, viewChild } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { DataTable } from "./data-table";
import type { CellEditPayload, ColumnDef, SortingState } from "./types";
import { ContextMenuItem } from "../context-menu/context-menu";

interface Order {
  id: string;
  customer: string;
  qty: number;
}
const data: Order[] = [
  { id: "o1", customer: "Brightline", qty: 30 },
  { id: "o2", customer: "Acme", qty: 5 },
  { id: "o3", customer: "Cobalt", qty: 12 },
];
const columns: ColumnDef<Order>[] = [
  { accessorKey: "customer", header: "Customer" },
  { accessorKey: "qty", header: "Qty", cell: (c) => `${c.getValue()} pcs` },
];

interface Person {
  id: string;
  name: string;
  role: string;
  salary: number;
  active: boolean;
}
const ROLES = ["Admin", "Member", "Guest"];
const people: Person[] = Array.from({ length: 25 }, (_, i) => ({
  id: `p${i + 1}`,
  name: `Person ${String(i + 1).padStart(2, "0")}`,
  role: ROLES[i % 3]!,
  salary: 1000 + i * 100,
  active: i % 2 === 0,
}));
const peopleCols: ColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "role", header: "Role" },
  { accessorKey: "salary", header: "Salary" },
];
const getId = (p: { id: string }) => p.id;

const bodyRows = () => screen.getAllByRole("row").filter((r) => r.closest("tbody") && !r.hasAttribute("data-virtual-spacer"));
const bodyText = (col: number) => bodyRows().map((r) => within(r).getAllByRole("cell")[col]!.textContent!.trim());
// From the DOM, not the accessibility tree: an open (modal) menu hides the table from it.
const headerTexts = () => [...document.querySelectorAll("thead tr:first-child th")].map((h) => h.textContent!.trim());

// Angular reports some template mistakes (NG0100, NG0950…) through console.error
// and carries on; a spec that does not look would pass over them.
let ng0: string[] = [];
const origError = console.error;
beforeEach(() => {
  ng0 = [];
  console.error = (...args: unknown[]) => {
    const text = args.map(String).join(" ");
    if (text.includes("NG0")) ng0.push(text);
    origError(...args);
  };
});
afterEach(() => {
  console.error = origError;
  expect(ng0).toEqual([]);
});

describe("DataTable", () => {
  it("renders headers and rows; a missing header falls back to the accessorKey", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" />`, {
      imports: [DataTable],
      componentProperties: { data, columns: [...columns, { accessorKey: "id" }] },
    });
    expect(headerTexts()).toEqual(["Customer", "Qty", "id"]);
    expect(bodyText(0)).toEqual(["Brightline", "Acme", "Cobalt"]);
    expect(bodyText(1)).toEqual(["30 pcs", "5 pcs", "12 pcs"]);
  });

  it("sorting is off by default, as React's", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" />`, { imports: [DataTable], componentProperties: { data, columns } });
    expect(screen.queryByRole("button", { name: /Sort by/ })).toBeNull();
  });

  it("a header click sorts asc, desc, then off, with aria-sort and a spoken label", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" enableSorting />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    await userEvent.click(screen.getByRole("button", { name: "Sort by Customer, currently none" }));
    expect(bodyText(0)).toEqual(["Acme", "Brightline", "Cobalt"]);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("aria-sort", "ascending");
    await userEvent.click(screen.getByRole("button", { name: "Sort by Customer, currently ascending" }));
    expect(bodyText(0)).toEqual(["Cobalt", "Brightline", "Acme"]);
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(bodyText(0)).toEqual(["Brightline", "Acme", "Cobalt"]);
    expect(screen.getAllByRole("columnheader")[0]).not.toHaveAttribute("aria-sort");
  });

  it("numbers sort descending first; Shift adds a second column with priorities shown", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" enableSorting enableMultiSort />`, {
      imports: [DataTable],
      componentProperties: { data: [...data, { id: "o4", customer: "Acme", qty: 40 }], columns },
    });
    await userEvent.click(screen.getByRole("button", { name: /Sort by Qty/ }));
    expect(bodyText(1)).toEqual(["40 pcs", "30 pcs", "12 pcs", "5 pcs"]);
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(bodyText(0)).toEqual(["Acme", "Acme", "Brightline", "Cobalt"]);
    expect(bodyText(1)).toEqual(["5 pcs", "40 pcs", "30 pcs", "12 pcs"]);
    const user = userEvent.setup();
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("button", { name: /Sort by Qty/ }));
    await user.keyboard("{/Shift}");
    expect(bodyText(1)).toEqual(["40 pcs", "5 pcs", "30 pcs", "12 pcs"]);
    expect(screen.getByTitle("Sort priority 1")).toHaveTextContent("1");
    expect(screen.getByTitle("Sort priority 2")).toHaveTextContent("2");
  });

  it("controlled sorting: the input drives the order, clicks emit sortingChange", async () => {
    const seen: SortingState[] = [];
    await render(`<zen-data-table [data]="data" [columns]="columns" enableSorting [sorting]="sorting" (sortingChange)="seen.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { data, columns, sorting: [{ id: "qty", desc: false }] as SortingState, seen },
    });
    expect(bodyText(1)).toEqual(["5 pcs", "12 pcs", "30 pcs"]);
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(seen).toEqual([[{ id: "customer", desc: false }]]);
  });

  it("manualSorting leaves the caller's order alone", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" enableSorting manualSorting [sorting]="[{ id: 'customer', desc: false }]" />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    expect(bodyText(0)).toEqual(["Brightline", "Acme", "Cobalt"]);
  });

  it("a TemplateRef cell renderer gets the cell context", async () => {
    @Component({
      imports: [DataTable],
      template: `<ng-template #qtyCell let-c><b data-testid="qty">{{ c.getValue() }}×</b></ng-template>
        <zen-data-table [data]="data" [columns]="cols()" />`,
    })
    class Host implements AfterViewInit {
      data = data;
      readonly qtyCell = viewChild.required<TemplateRef<unknown>>("qtyCell");
      readonly cols = signal<ColumnDef<Order>[]>([]);
      ngAfterViewInit() {
        this.cols.set([{ accessorKey: "qty", header: "Qty", cell: this.qtyCell() as ColumnDef<Order>["cell"] }]);
      }
    }
    await render(Host);
    expect((await screen.findAllByTestId("qty")).map((b) => b.textContent)).toEqual(["30×", "5×", "12×"]);
  });

  it("empty: one full-width row with the message; loading says so and marks the table busy", async () => {
    const { rerender, container } = await render(`<zen-data-table [data]="[]" [columns]="columns" [loading]="loading" />`, {
      imports: [DataTable],
      componentProperties: { columns, loading: false },
    });
    expect(screen.getByRole("cell", { name: "No results." })).toHaveAttribute("colspan", "2");
    await rerender({ componentProperties: { columns, loading: true } });
    expect(screen.getByRole("cell", { name: "Loading…" })).toBeInTheDocument();
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("client pagination: page of pages, next / previous / first / last, rows per page", async () => {
    await render(`<zen-data-table [data]="people" [columns]="cols" enablePagination [pageSize]="10" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols },
    });
    expect(bodyRows()).toHaveLength(10);
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(bodyText(0)[0]).toBe("Person 11");
    await userEvent.click(screen.getByRole("button", { name: "Last page" }));
    expect(bodyRows()).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "First page" }));
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    await realUser.click(screen.getByRole("combobox", { name: "Rows per page" }));
    await realUser.click(await screen.findByRole("option", { name: "20" }));
    expect(bodyRows()).toHaveLength(20);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("client pagination: an edit keeps the page; a sort, filter or grouping goes back to page 1; a page that went away clamps", async () => {
    const { rerender } = await render(
      `<zen-data-table [data]="people" [columns]="cols" [getRowId]="getId" enablePagination enableSorting enableColumnFilters enableGrouping [grouping]="grouping" [pageSize]="10" />`,
      { imports: [DataTable], componentProperties: { people, cols: peopleCols, getId, grouping: [] as string[] } },
    );
    const next = () => userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await next();
    // An edit is a new `data` with one row changed: the page stays.
    const edited = people.map((p) => (p.id === "p12" ? { ...p, name: "Edited" } : p));
    await rerender({ componentProperties: { people: edited, cols: peopleCols, getId, grouping: [] } });
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(bodyText(1)[1]).toBe("Edited"); // column 0 is the group toggle
    // A sort is a different order: page 1 of it.
    await userEvent.click(within(screen.getAllByRole("columnheader")[1]!).getByRole("button"));
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    await next();
    await userEvent.type(screen.getByPlaceholderText("Search…"), "Person");
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    await next();
    // Grouping from page 2 used to show "Page 2 of 1" over an empty table.
    await rerender({ componentProperties: { people: edited, cols: peopleCols, getId, grouping: ["role"] } });
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    await rerender({ componentProperties: { people: edited, cols: peopleCols, getId, grouping: [] } });
    await userEvent.click(screen.getByRole("button", { name: "Last page" }));
    expect(screen.getByText("Page 3 of 3")).toBeInTheDocument();
    // Rows deleted from the last page: the last page that is left, not an empty one.
    await rerender({ componentProperties: { people: edited.slice(0, 12), cols: peopleCols, getId, grouping: [] } });
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(1); // 11 rows: the "Person" search still hides "Edited"
  });

  it("manual pagination: the data is the page; the server's page count; a page change goes to onPageChange", async () => {
    const pages: number[] = [];
    await render(`<zen-data-table [data]="page" [columns]="cols" [manualPagination]="mp" />`, {
      imports: [DataTable],
      componentProperties: { page: people.slice(0, 5), cols: peopleCols, mp: { pageIndex: 2, pageCount: 9, onPageChange: (n: number) => pages.push(n) } },
    });
    expect(bodyRows()).toHaveLength(5);
    expect(screen.getByText("Page 3 of 9")).toBeInTheDocument();
    expect(screen.queryByText("Rows per page")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await userEvent.click(screen.getByRole("button", { name: "Last page" }));
    expect(pages).toEqual([3, 8]);
  });

  it("selection: the header box selects every row across pages; the bulk bar counts them and clears", async () => {
    const changes: Record<string, boolean>[] = [];
    @Component({
      imports: [DataTable],
      template: `<ng-template #bulk let-b><button type="button" (click)="took = b.rows.length">Archive</button></ng-template>
        <zen-data-table [data]="people" [columns]="cols" [getRowId]="getId" enableRowSelection enablePagination [pageSize]="10"
          [renderBulkActions]="bulk" (rowSelectionChange)="changes.push($event)" />`,
    })
    class Host {
      people = people;
      cols = peopleCols;
      getId = getId;
      changes = changes;
      took = 0;
    }
    const { fixture } = await render(Host);
    expect(screen.getByText("0 of 25 row(s) selected.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(screen.getByText("25 of 25 row(s) selected.")).toBeInTheDocument();
    expect(Object.keys(changes.at(-1)!)).toHaveLength(25);
    const bar = screen.getByRole("toolbar", { name: "Bulk actions for selected rows" });
    expect(within(bar).getByText("25 selected")).toBeInTheDocument();
    await userEvent.click(within(bar).getByRole("button", { name: "Archive" }));
    expect(fixture.componentInstance.took).toBe(25);
    await userEvent.click(within(bar).getByRole("button", { name: "Clear selection" }));
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(changes.at(-1)).toEqual({});
  });

  it("selection: a whole page selected offers every matching row", async () => {
    await render(
      `<ng-template #bulk><span>x</span></ng-template><zen-data-table [data]="people" [columns]="cols" [getRowId]="getId" enableRowSelection enablePagination enableKeyboardNavigation [pageSize]="10" [renderBulkActions]="bulk" />`,
      { imports: [DataTable], componentProperties: { people, cols: peopleCols, getId } },
    );
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) await userEvent.click(screen.getByRole("checkbox", { name: `Select row ${n}` }));
    expect(screen.getByText("10 selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Select all 25 matching" }));
    expect(screen.getByText("25 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select all rows" })).toHaveAttribute("aria-checked", "true");
  });

  it("the search filters every text and number column, shows a chip, and Clear all empties it", async () => {
    const seen: string[] = [];
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnFilters (globalFilterChange)="seen.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols, seen },
    });
    await userEvent.type(screen.getByPlaceholderText("Search…"), "person 1");
    expect(bodyText(0)).toEqual(["Person 10", "Person 11", "Person 12", "Person 13", "Person 14", "Person 15", "Person 16", "Person 17", "Person 18", "Person 19"]);
    expect(seen.at(-1)).toBe("person 1");
    const chips = screen.getByRole("group", { name: "Active filters" });
    expect(within(chips).getByText("Search: person 1")).toBeInTheDocument();
    await userEvent.click(within(chips).getByRole("button", { name: "Clear all" }));
    expect(bodyRows()).toHaveLength(25);
    expect(screen.queryByRole("group", { name: "Active filters" })).toBeNull();
  });

  it("per-column filters: text with an operator, number range, select, boolean", async () => {
    const cols: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "role", header: "Role", meta: { filterVariant: "select", filterOptions: ROLES.map((r) => ({ label: r, value: r })) } },
      { accessorKey: "salary", header: "Salary", meta: { filterVariant: "numberRange" } },
      { accessorKey: "active", header: "Active", meta: { filterVariant: "boolean" } },
    ];
    await render(`<zen-data-table [data]="people" [columns]="cols" enablePerColumnFilters />`, {
      imports: [DataTable],
      componentProperties: { people, cols },
    });
    await userEvent.type(screen.getByRole("textbox", { name: "Filter Name" }), "5");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Name filter operator" }), "ends");
    expect(bodyText(0)).toEqual(["Person 05", "Person 15", "Person 25"]);
    expect(screen.getByText("Name: …a 5")).toBeInTheDocument();
    await userEvent.clear(screen.getByRole("textbox", { name: "Filter Name" }));
    await userEvent.type(screen.getByRole("spinbutton", { name: "Salary minimum" }), "3000");
    await userEvent.tab();
    expect(bodyText(2)).toEqual(["3000", "3100", "3200", "3300", "3400"]);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Filter Active" }), "true");
    expect(bodyText(2)).toEqual(["3000", "3200", "3400"]);
    expect(screen.getByText("Active: Yes")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Active: Yes" }));
    expect(bodyRows()).toHaveLength(5);
  });

  it("Columns menu: hide a column; columnVisibilityChange reports it", async () => {
    const seen: Record<string, boolean>[] = [];
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnVisibility (columnVisibilityChange)="seen.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols, seen },
    });
    await realUser.click(screen.getByRole("button", { name: "Columns" }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByText("Toggle columns")).toBeInTheDocument();
    await realUser.click(within(menu).getByRole("menuitemcheckbox", { name: "Role" }));
    expect(headerTexts()).toEqual(["Name", "Salary"]);
    expect(seen.at(-1)).toEqual({ role: false });
    // The menu stays open: a column toggle is a setting, not a command.
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("Columns menu with ordering: Alt+ArrowDown moves the highlighted column", async () => {
    const orders: string[][] = [];
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnVisibility enableColumnOrdering (columnOrderChange)="orders.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols, orders },
    });
    await realUser.click(screen.getByRole("button", { name: "Columns" }));
    const menu = await screen.findByRole("menu");
    const name = within(menu).getByRole("menuitemcheckbox", { name: "Name" });
    name.focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(headerTexts()).toEqual(["Role", "Name", "Salary"]);
    expect(orders.at(-1)).toEqual(["role", "name", "salary"]);
    await vi.waitFor(() => expect(within(screen.getByRole("menu")).getByRole("menuitemcheckbox", { name: "Name" })).toHaveFocus());
  });

  it("pinning: a left-pinned column sticks with its offset, the select column pinned before it", async () => {
    await render(
      `<zen-data-table [data]="people" [columns]="cols" enableRowSelection enableColumnPinning [initialColumnPinning]="{ left: ['name'], right: ['salary'] }" />`,
      { imports: [DataTable], componentProperties: { people, cols: [{ ...peopleCols[0], size: 200 }, peopleCols[1], { ...peopleCols[2], size: 120 }] } },
    );
    const [select, name, role, salary] = screen.getAllByRole("columnheader");
    expect(select!.style.position).toBe("sticky");
    expect(select!.style.insetInlineStart).toBe("0px");
    expect(name!.style.insetInlineStart).toBe("36px");
    expect(name!.style.boxShadow).toContain("var(--zen-pin-dir, 1)");
    expect(role!.style.position).not.toBe("sticky");
    expect(salary!.style.insetInlineEnd).toBe("0px");
    expect(name!.style.minWidth).toBe("200px");
  });

  it("Columns menu with pinning: each column is a submenu to show and pin it", async () => {
    const pins: unknown[] = [];
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnVisibility enableColumnPinning (columnPinningChange)="pins.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols, pins },
    });
    await realUser.click(screen.getByRole("button", { name: "Columns" }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByText("Manage columns")).toBeInTheDocument();
    await realUser.click(within(menu).getByRole("menuitem", { name: "Role" }));
    // Simulated, not CDP: a real pointer travelling to the submenu can cross the
    // page and close it before the click lands (seen once under load).
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Pin to right" }));
    expect(pins.at(-1)).toEqual({ left: [], right: ["role"] });
    expect(headerTexts().at(-1)).toBe("Role");
  });

  it("totals: a sum under its column over the filtered rows, 'Total' in the first label column", async () => {
    const cols: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "salary", header: "Salary", meta: { aggregate: "sum" } },
    ];
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnFilters enablePagination [pageSize]="5" />`, {
      imports: [DataTable],
      componentProperties: { people, cols },
    });
    const foot = document.querySelector("tfoot")!;
    expect(foot).toHaveAttribute("data-totals");
    const cells = within(foot as HTMLElement).getAllByRole("cell");
    expect(cells.map((c) => c.textContent!.trim())).toEqual(["Total", "55,000"]);
    expect(cells[1]).toHaveClass("zen-text-end");
    await userEvent.type(screen.getByPlaceholderText("Search…"), "Person 0");
    expect(within(foot as HTMLElement).getAllByRole("cell")[1]).toHaveTextContent("12,600");
  });

  it("grouping: one row per value with its count and sums; opening a group shows its rows", async () => {
    const cols: ColumnDef<Person>[] = [
      { accessorKey: "role", header: "Role" },
      { accessorKey: "name", header: "Name" },
      { accessorKey: "salary", header: "Salary", aggregationFn: "sum" },
    ];
    const seen: string[][] = [];
    await render(`<zen-data-table [data]="people" [columns]="cols" enableGrouping [initialGrouping]="['role']" (groupingChange)="seen.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { people, cols, seen },
    });
    const groups = bodyRows();
    expect(groups).toHaveLength(3);
    expect(groups[0]).toHaveAttribute("data-grouped", "true");
    // Grouped columns move to the front, ahead of the expand column, as TanStack's "reorder" mode does.
    expect(headerTexts()[0]).toBe("Role");
    expect(within(groups[0]!).getAllByRole("cell")[0]!.textContent!.replace(/\s+/g, "")).toBe("Admin(9)");
    expect(within(groups[0]!).getAllByRole("cell")[3]).toHaveTextContent(String(people.filter((p) => p.role === "Admin").reduce((s, p) => s + p.salary, 0)));
    await userEvent.click(within(groups[1]!).getByRole("button", { name: "Expand group" }));
    expect(bodyRows()).toHaveLength(3 + 8);
    await realUser.click(screen.getByRole("button", { name: "Group by (1)" }));
    await realUser.click(await screen.findByRole("menuitemcheckbox", { name: "Role" }));
    expect(seen.at(-1)).toEqual([]);
  });

  it("renderSubRow: the expand column opens a detail panel; expandedChange reports it", async () => {
    const seen: unknown[] = [];
    await render(
      `<ng-template #detail let-row><p data-testid="detail">Detail of {{ row.original.customer }}</p></ng-template>
       <zen-data-table [data]="data" [columns]="columns" [getRowId]="getId" [renderSubRow]="detail" (expandedChange)="seen.push($event)" />`,
      { imports: [DataTable], componentProperties: { data, columns, getId, seen } },
    );
    const toggle = screen.getAllByRole("button", { name: "Expand row" })[1]!;
    await userEvent.click(toggle);
    expect(screen.getByTestId("detail")).toHaveTextContent("Detail of Acme");
    expect(screen.getByTestId("detail").closest("tr")).toHaveAttribute("data-expanded-of", "o2");
    expect(seen).toEqual([{ o2: true }]);
    expect(screen.getByRole("button", { name: "Collapse row" })).toHaveAttribute("aria-expanded", "true");
  });

  it("keyboard rows: one tab stop, arrows move it, Enter activates, Space selects", async () => {
    const activated: string[] = [];
    await render(
      `<zen-data-table [data]="data" [columns]="columns" [getRowId]="getId" enableKeyboardNavigation enableRowSelection [rowLabel]="label" (rowActivate)="activated.push($event.row.id)" />`,
      { imports: [DataTable], componentProperties: { data, columns, getId, activated, label: (r: { original: Order }) => r.original.customer } },
    );
    const rows = bodyRows();
    expect(rows.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    expect(rows[0]).toHaveAccessibleName("Brightline");
    rows[0]!.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(rows[1]).toHaveFocus();
    expect(bodyRows().map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    await userEvent.keyboard("{Enter}");
    expect(activated).toEqual(["o2"]);
    await userEvent.keyboard(" ");
    expect(rows[1]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{End}");
    expect(rows[2]).toHaveFocus();
  });

  it("cell navigation: a grid with one active cell; Enter edits, Enter commits to cellEdit", async () => {
    const edits: CellEditPayload[] = [];
    const cols: ColumnDef<Order>[] = [
      { accessorKey: "customer", header: "Customer", meta: { editable: true } },
      { accessorKey: "qty", header: "Qty", meta: { editable: true, editVariant: "number" } },
    ];
    await render(`<zen-data-table [data]="data" [columns]="cols" [getRowId]="getId" enableCellNavigation (cellEdit)="edits.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { data, cols, getId, edits },
    });
    expect(screen.getByRole("grid")).toHaveAttribute("aria-multiselectable", "true");
    const cells = screen.getAllByRole("gridcell");
    expect(cells.filter((c) => c.tabIndex === 0)).toEqual([cells[0]]);
    cells[0]!.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    expect(cells[3]).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    const input = await screen.findByRole("spinbutton");
    // Real keystrokes (CDP): the simulated ones race the editor's focus-on-open.
    await realUser.fill(input, "42");
    await realUser.keyboard("{Enter}");
    expect(edits).toEqual([{ rowId: "o2", columnId: "qty", value: 42 }]);
    await vi.waitFor(() => expect(cells[5]).toHaveFocus());
    await userEvent.keyboard("{ArrowUp}{ArrowLeft}a");
    const text = await screen.findByRole("textbox");
    expect(text).toHaveValue("a");
    await userEvent.keyboard("{Escape}");
    expect(edits).toHaveLength(1);
  });

  // Typing on a number cell opens its editor seeded with the digit. The editor
  // then called setSelectionRange on the <input type="number">, which throws:
  // an uncaught error on every type-to-edit of a number cell.
  it("cell navigation: typing digits on a number cell edits it, without an error", async () => {
    const edits: CellEditPayload[] = [];
    const cols: ColumnDef<Order>[] = [
      { accessorKey: "customer", header: "Customer" },
      { accessorKey: "qty", header: "Qty", meta: { editable: true, editVariant: "number" } },
    ];
    await render(`<zen-data-table [data]="data" [columns]="cols" [getRowId]="getId" enableCellNavigation (cellEdit)="edits.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { data, cols, getId, edits },
    });
    const cells = screen.getAllByRole("gridcell");
    cells[0]!.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(cells[1]).toHaveFocus();
    await realUser.keyboard("1");
    const input = await screen.findByRole("spinbutton");
    await vi.waitFor(() => expect(input).toHaveFocus());
    await realUser.keyboard("2{Enter}");
    expect(edits).toEqual([{ rowId: "o1", columnId: "qty", value: 12 }]);
  });

  // The editor is rendered and focused before the opening keydown returns.
  // It used to wait for the next render, and Chrome runs queued input ahead of
  // that task: fast typing sent the next keys to the cell, whose Enter
  // re-opened the edit unseeded, so nothing was committed.
  it("cell navigation: the editor has focus in the same task as the key that opened it", async () => {
    const cols: ColumnDef<Order>[] = [
      { accessorKey: "customer", header: "Customer", meta: { editable: true } },
      { accessorKey: "qty", header: "Qty", meta: { editable: true, editVariant: "number" } },
    ];
    await render(`<zen-data-table [data]="data" [columns]="cols" [getRowId]="getId" enableCellNavigation />`, {
      imports: [DataTable],
      componentProperties: { data, cols, getId },
    });
    const cells = screen.getAllByRole("gridcell");
    const press = (cell: HTMLElement, key: string) => {
      cell.focus();
      cell.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      return document.activeElement as HTMLInputElement | null;
    };
    // Typed digit: seeded, focused, not selected (the next digit appends).
    const num = press(cells[1]!, "7");
    expect([num?.tagName, num?.type]).toEqual(["INPUT", "number"]);
    expect(num?.value).toBe("7");
    await userEvent.keyboard("{Escape}");
    // Enter: the current text, focused and selected (typing replaces it).
    const text = press(cells[0]!, "Enter");
    expect(text?.tagName).toBe("INPUT");
    expect(text?.value).toBe(data[0]!.customer);
    expect([text?.selectionStart, text?.selectionEnd]).toEqual([0, data[0]!.customer.length]);
    // …and the next render does not select it again over what was typed.
    text!.setSelectionRange(text!.value.length, text!.value.length);
    await new Promise((r) => setTimeout(r, 50));
    expect(text?.selectionStart).toBe(data[0]!.customer.length);
  });

  it("an editable cell without cell navigation: a button that opens its editor", async () => {
    const edits: CellEditPayload[] = [];
    const cols: ColumnDef<Order>[] = [
      { accessorKey: "customer", header: "Customer", meta: { editable: (o: Order) => o.qty > 10 } },
    ];
    await render(`<zen-data-table [data]="data" [columns]="cols" [getRowId]="getId" (cellEdit)="edits.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { data, cols, getId, edits },
    });
    const buttons = screen.getAllByRole("button", { name: "Edit Customer" });
    expect(buttons).toHaveLength(2);
    buttons[0]!.focus();
    await userEvent.keyboard("{Enter}");
    const input = await screen.findByRole("textbox");
    await realUser.fill(input, "Brightline Ltd");
    await realUser.keyboard("{Enter}");
    expect(edits).toEqual([{ rowId: "o1", columnId: "customer", value: "Brightline Ltd" }]);
  });

  it("a context menu built for the row under the pointer", async () => {
    @Component({
      imports: [DataTable, ContextMenuItem],
      template: `<ng-template #menu let-t><zen-context-menu-item (select)="picked = t.row.id + ':' + t.column?.id">Open {{ t.row.original.customer }}</zen-context-menu-item></ng-template>
        <zen-data-table [data]="data" [columns]="columns" [getRowId]="getId" [contextMenu]="menu" />`,
    })
    class Host {
      data = data;
      columns = columns;
      getId = getId;
      picked = "";
    }
    const { fixture } = await render(Host);
    const cell = within(bodyRows()[2]!).getAllByRole("cell")[1]!;
    const r = cell.getBoundingClientRect();
    cell.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 4, clientY: r.top + 4, button: 2 }));
    const item = await screen.findByRole("menuitem", { name: "Open Cobalt" });
    await realUser.click(item);
    expect(fixture.componentInstance.picked).toBe("o3:qty");
  });

  it("persistKey: the column layout is restored, and saved as it changes", async () => {
    // React's storage key: the prefix, then persistKey.
    const STORED = "zen-dt:" + "spec-people";
    localStorage.setItem(STORED, JSON.stringify({ v: 1, columnVisibility: { salary: false }, columnOrder: ["role"] }));
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnVisibility persistKey="spec-people" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols },
    });
    expect(headerTexts()).toEqual(["Role", "Name"]);
    await realUser.click(screen.getByRole("button", { name: "Columns" }));
    await realUser.click(await screen.findByRole("menuitemcheckbox", { name: "Salary" }));
    await vi.waitFor(() =>
      expect(JSON.parse(localStorage.getItem(STORED)!)).toMatchObject({ v: 1, columnOrder: ["role"], columnVisibility: { salary: true } }),
    );
    localStorage.removeItem(STORED);
  });

  it("row pinning: pinned rows lead (and trail) the body, marked for the sticky styles", async () => {
    await render(
      `<zen-data-table [data]="people" [columns]="cols" [getRowId]="getId" enableRowPinning stickyHeader [initialRowPinning]="{ top: ['p5'], bottom: ['p1'] }" enablePagination [pageSize]="5" />`,
      { imports: [DataTable], componentProperties: { people, cols: peopleCols, getId } },
    );
    const rows = bodyRows();
    expect(bodyText(0)).toEqual(["Person 05", "Person 02", "Person 03", "Person 04", "Person 01"]);
    expect(rows[0]).toHaveAttribute("data-pinned-row", "p5");
    await vi.waitFor(() => expect(rows[0]!.style.position).toBe("sticky"));
    expect(rows.at(-1)).toHaveAttribute("data-pinned-row", "p1");
  });

  it("resizing from the keyboard: the separator grows its column by 16px", async () => {
    await render(`<zen-data-table [data]="people" [columns]="cols" enableColumnResizing />`, {
      imports: [DataTable],
      componentProperties: { people, cols: [{ ...peopleCols[0], size: 180 }, peopleCols[1]] },
    });
    const handle = screen.getByRole("separator", { name: "Resize Name" });
    expect(handle).toHaveAttribute("aria-valuenow", "180");
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(handle).toHaveAttribute("aria-valuenow", "196");
    expect(screen.getAllByRole("columnheader")[0]!.style.width).toBe("196px");
  });

  it("row ordering from the keyboard: pick up a row's handle, move it, drop it", async () => {
    const orders: string[][] = [];
    await render(`<zen-data-table [data]="data" [columns]="columns" [getRowId]="getId" enableRowOrdering (rowOrderChange)="orders.push($event)" />`, {
      imports: [DataTable],
      componentProperties: { data, columns, getId, orders },
    });
    const handles = screen.getAllByRole("button", { name: "Drag to reorder row" });
    handles[0]!.focus();
    await userEvent.keyboard(" ");
    expect(handles[0]).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{ArrowDown}{ArrowDown} ");
    expect(orders).toEqual([["o2", "o3", "o1"]]);
  });

  it("export: CSV of the visible rows and columns", async () => {
    const blobs: Blob[] = [];
    const create = vi.spyOn(URL, "createObjectURL").mockImplementation((b) => {
      blobs.push(b as Blob);
      return "blob:x";
    });
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await render(`<zen-data-table [data]="data" [columns]="columns" enableExport exportFilename="orders" />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    await realUser.click(screen.getByRole("button", { name: "Export" }));
    await realUser.click(await screen.findByRole("menuitem", { name: "CSV (.csv)" }));
    expect(await blobs[0]!.text()).toBe("Customer,Qty\nBrightline,30\nAcme,5\nCobalt,12");
    create.mockRestore();
    revoke.mockRestore();
    click.mockRestore();
  });

  it("server export: onExport gets the format and a request naming the view", async () => {
    const calls: [string, { columns: { id: string }[]; sort: unknown }][] = [];
    await render(`<zen-data-table [data]="data" [columns]="columns" enableSorting [sorting]="[{ id: 'qty', desc: true }]" [onExport]="onExport" />`, {
      imports: [DataTable],
      componentProperties: { data, columns, onExport: (f: string, r: never) => void calls.push([f, r]) },
    });
    await realUser.click(screen.getByRole("button", { name: "Export" }));
    await realUser.click(await screen.findByRole("menuitem", { name: "Excel (.xlsx)" }));
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]![0]).toBe("xlsx");
    expect(calls[0]![1].columns.map((c) => c.id)).toEqual(["customer", "qty"]);
    expect(calls[0]![1].sort).toEqual([{ id: "qty", desc: true }]);
  });

  it("row virtualization: a window of rows between spacers, not all of them", async () => {
    const many = Array.from({ length: 2000 }, (_, i) => ({ id: `p${i}`, name: `Row ${i}`, role: "x", salary: i, active: true }));
    await render(`<zen-data-table [data]="many" [columns]="cols" enableRowVirtualization [maxBodyHeight]="300" [rowEstimatedHeight]="40" />`, {
      imports: [DataTable],
      componentProperties: { many, cols: peopleCols },
    });
    await vi.waitFor(() => expect(bodyRows().length).toBeGreaterThan(5));
    expect(bodyRows().length).toBeLessThan(60);
    const scroller = document.querySelector("table")!.parentElement!;
    expect(scroller.scrollHeight).toBeGreaterThan(2000 * 30);
    scroller.scrollTop = 40 * 1000;
    scroller.dispatchEvent(new Event("scroll"));
    await vi.waitFor(() => expect(bodyText(0).some((t) => t === "Row 1000" || t === "Row 1001")).toBe(true));
  });

  it("styling hooks: rowClass, meta.className per cell, headerClassName, branded header, separators", async () => {
    const cols: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "salary", header: "Salary", meta: { className: (p: Person) => (p.salary >= 3000 ? "zen-font-semibold" : undefined), headerClassName: "zen-text-end" } },
    ];
    await render(`<zen-data-table [data]="people" [columns]="cols" [rowClass]="rowClass" headerVariant="branded" enableColumnSeparators />`, {
      imports: [DataTable],
      componentProperties: { people, cols, rowClass: (r: { original: Person }) => (r.original.active ? "active-row" : undefined) },
    });
    const rows = bodyRows();
    expect(rows[0]).toHaveClass("active-row");
    expect(rows[1]).not.toHaveClass("active-row");
    expect(within(rows[20]!).getAllByRole("cell")[1]).toHaveClass("zen-font-semibold");
    expect(within(rows[0]!).getAllByRole("cell")[1]).not.toHaveClass("zen-font-semibold");
    expect(screen.getAllByRole("columnheader")[1]).toHaveClass("zen-text-end");
    expect(screen.getAllByRole("columnheader")[0]!.closest("tr")).toHaveClass("zen-bg-zen-primary-soft");
    expect(within(rows[0]!).getAllByRole("cell")[0]).toHaveClass("zen-border-r");
  });

  it("stickyHeader: the scroller is capped at maxBodyHeight and the header row sticks", async () => {
    await render(`<zen-data-table [data]="people" [columns]="cols" stickyHeader [maxBodyHeight]="200" />`, {
      imports: [DataTable],
      componentProperties: { people, cols: peopleCols },
    });
    const table = document.querySelector("table")!;
    expect(table.parentElement!.style.maxHeight).toBe("200px");
    expect(screen.getAllByRole("columnheader")[0]!.closest("tr")).toHaveClass("zen-sticky", "zen-top-0");
  });

  // A DOM event handler whose expression evaluates to `false` makes Angular
  // call preventDefault. `(keydown)="keyboard() && onRowKey(…)"` therefore
  // swallowed every key in every row while keyboard rows were off — the cell
  // editor could not be typed into, and committed its old value.
  describe("keys inside a row reach their target", () => {
    type P = { id: string; email: string };
    it("the cell editor takes typing: dblclick, type, Enter commits the new text", async () => {
      const seen: CellEditPayload[] = [];
      @Component({
        imports: [DataTable],
        template: `<zen-data-table [data]="rows()" [columns]="cols" [getRowId]="rid" (cellEdit)="apply($event)" />`,
      })
      class Host {
        rows = signal<P[]>([{ id: "a", email: "old@x" }]);
        cols: ColumnDef<P>[] = [{ accessorKey: "email", header: "Email", meta: { editable: true } }];
        rid = (p: P) => p.id;
        apply(e: CellEditPayload) {
          seen.push(e);
          this.rows.update((r) => r.map((x) => (x.id === e.rowId ? { ...x, [e.columnId]: e.value as string } : x)));
        }
      }
      await render(Host);
      await realUser.dblClick(screen.getByText("old@x"));
      await vi.waitFor(() => expect(document.activeElement?.tagName).toBe("INPUT"));
      await realUser.keyboard("Zed{Enter}");
      await vi.waitFor(() => expect(seen).toEqual([{ rowId: "a", columnId: "email", value: "Zed" }]));
      await vi.waitFor(() => expect(screen.getByText("Zed")).toBeInTheDocument());
    });

    it("a key on a row or a header is not default-prevented when keyboard rows and column ordering are off", async () => {
      @Component({
        imports: [DataTable],
        template: `<zen-data-table [data]="rows" [columns]="cols" />`,
      })
      class Host {
        rows: P[] = [{ id: "a", email: "a@x" }];
        cols: ColumnDef<P>[] = [{ accessorKey: "email", header: "Email" }];
      }
      const { container } = await render(Host);
      for (const el of [container.querySelector("tbody tr")!, container.querySelector("thead th")!]) {
        const e = new KeyboardEvent("keydown", { key: "x", bubbles: true, cancelable: true });
        el.dispatchEvent(e);
        expect(e.defaultPrevented).toBe(false);
        const p = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
        el.dispatchEvent(p);
        expect(p.defaultPrevented).toBe(false);
      }
    });
  });
});

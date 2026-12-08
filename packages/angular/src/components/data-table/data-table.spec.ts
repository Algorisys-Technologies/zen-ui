import { type AfterViewInit, Component, TemplateRef, signal, viewChild } from "@angular/core";
import type { ColumnDef, SortingState } from "@tanstack/angular-table";
import { render, screen, within } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { LocaleProvider } from "../locale/locale";
import { DataTable } from "./data-table";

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
const columns: ColumnDef<Order, unknown>[] = [
  { accessorKey: "customer", header: "Customer" },
  { accessorKey: "qty", header: "Qty", cell: (c) => `${c.getValue()} pcs` },
];

const bodyText = (col: number) =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[col]!.textContent!.trim());

describe("DataTable", () => {
  it("renders headers and rows, cell renderers applied", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent!.trim())).toEqual(["Customer", "Qty"]);
    expect(bodyText(0)).toEqual(["Brightline", "Acme", "Cobalt"]);
    expect(bodyText(1)).toEqual(["30 pcs", "5 pcs", "12 pcs"]);
  });

  it("header click sorts asc, desc, then off, with aria-sort and a spoken label", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    const sortCustomer = screen.getByRole("button", { name: "Sort by Customer, currently none" });
    await userEvent.click(sortCustomer);
    expect(bodyText(0)).toEqual(["Acme", "Brightline", "Cobalt"]);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("button", { name: "Sort by Customer, currently ascending" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(bodyText(0)).toEqual(["Cobalt", "Brightline", "Acme"]);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("aria-sort", "descending");
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(bodyText(0)).toEqual(["Brightline", "Acme", "Cobalt"]);
    expect(screen.getAllByRole("columnheader")[0]).not.toHaveAttribute("aria-sort");
  });

  it("numeric columns sort numerically (desc first, as TanStack does for numbers)", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    await userEvent.click(screen.getByRole("button", { name: /Sort by Qty/ }));
    expect(bodyText(1)).toEqual(["30 pcs", "12 pcs", "5 pcs"]);
  });

  it("controlled sorting: input drives order, clicks emit sortingChange", async () => {
    const changed = vi.fn();
    const sorting: SortingState = [{ id: "qty", desc: false }];
    await render(`<zen-data-table [data]="data" [columns]="columns" [sorting]="sorting" (sortingChange)="changed($event)" />`, {
      imports: [DataTable],
      componentProperties: { data, columns, sorting, changed },
    });
    expect(bodyText(1)).toEqual(["5 pcs", "12 pcs", "30 pcs"]);
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(changed).toHaveBeenLastCalledWith([{ id: "customer", desc: false }]);
  });

  it("manualSorting leaves the caller's order alone", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" manualSorting />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    await userEvent.click(screen.getByRole("button", { name: /Sort by Customer/ }));
    expect(bodyText(0)).toEqual(["Brightline", "Acme", "Cobalt"]);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("aria-sort", "ascending");
  });

  it("enableSorting=false renders plain headers", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" [enableSorting]="false" />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("a TemplateRef cell renderer gets the cell context", async () => {
    @Component({
      imports: [DataTable],
      template: `
        <ng-template #qty let-ctx><strong>{{ ctx.getValue() }}</strong></ng-template>
        <zen-data-table [data]="rows" [columns]="cols()" />`,
    })
    class Host implements AfterViewInit {
      rows = data;
      qtyTpl = viewChild.required<TemplateRef<unknown>>("qty");
      cols = signal<ColumnDef<Order, unknown>[]>([]);
      ngAfterViewInit() {
        this.cols.set([{ accessorKey: "customer", header: "Customer" }, { accessorKey: "qty", header: "Qty", cell: () => this.qtyTpl() }]);
      }
    }
    await render(Host);
    await vi.waitFor(() => expect(screen.getAllByRole("strong").map((s) => s.textContent)).toEqual(["30", "5", "12"]));
  });

  it("empty: one full-width row with the message, localised by default", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'dataTable.noResults': 'Keine Ergebnisse.' }">
         <zen-data-table [data]="[]" [columns]="columns" />
       </zen-locale-provider>`,
      { imports: [DataTable, LocaleProvider], componentProperties: { columns } },
    );
    const cell = screen.getByRole("cell", { name: "Keine Ergebnisse." });
    expect(cell).toHaveAttribute("colspan", "2");
  });

  it("emptyMessage overrides the default", async () => {
    await render(`<zen-data-table [data]="[]" [columns]="columns" emptyMessage="No orders yet" />`, {
      imports: [DataTable],
      componentProperties: { columns },
    });
    expect(screen.getByRole("cell", { name: "No orders yet" })).toBeInTheDocument();
  });

  it("loading marks the table busy", async () => {
    await render(`<zen-data-table [data]="data" [columns]="columns" loading />`, {
      imports: [DataTable],
      componentProperties: { data, columns },
    });
    expect(screen.getByRole("table").closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
  });
});

import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import {
  UrlDataTable,
  parseFilterParam,
  parseSortParam,
  serializeFilterParam,
  serializeSortParam,
  type UrlDataTableColumn,
} from "./url-data-table";

interface Ticket extends Record<string, unknown> {
  id: string;
  title: string;
  status: string;
  open: boolean;
  due: string | null;
}
const rows: Ticket[] = [
  { id: "t1", title: "Printer jam", status: "open", open: true, due: "2026-03-04" },
  { id: "t2", title: "VPN down", status: "closed", open: false, due: null },
];
const columns: UrlDataTableColumn<Ticket>[] = [
  { key: "title", label: "Title", sort: true, search: true },
  { key: "status", label: "Status", highlight: true },
  { key: "open", label: "Open" },
  { key: "due", label: "Due", isDate: true },
];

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

const cellsOf = (i: number) =>
  within(screen.getAllByRole("row").filter((r) => r.closest("tbody"))[i]!)
    .getAllByRole("cell")
    .map((c) => c.textContent!.trim());

describe("UrlDataTable wire format", () => {
  it("sort round-trips, dropping half-written pairs", () => {
    expect(parseSortParam("name:asc,createdAt:desc,bad,x:up")).toEqual([
      { id: "name", desc: false },
      { id: "createdAt", desc: true },
    ]);
    expect(serializeSortParam([{ id: "a", desc: true }, { id: "b", desc: false }])).toBe("a:desc,b:asc");
    expect(parseSortParam(null)).toEqual([]);
  });

  it("filters keep their operator; empty operands are dropped", () => {
    expect(parseFilterParam("question:contains:how,status:active,url:http://x")).toEqual([
      { id: "question", value: { op: "contains", value: "how" } },
      { id: "status", value: "active" },
      { id: "url", value: "http://x" },
    ]);
    expect(
      serializeFilterParam([
        { id: "q", value: { op: "contains", value: "how" } },
        { id: "e", value: { op: "eq", value: "" } },
        { id: "s", value: "active" },
        { id: "blank", value: "  " },
      ]),
    ).toBe("q:contains:how,s:active");
  });
});

describe("UrlDataTable", () => {
  it("renders cells as React does: badge, Yes/No, dash for empty, toDateString for dates", async () => {
    await render(`<zen-url-data-table [columns]="cols" [rows]="rows" [params]="params" [totalCount]="40" />`, {
      imports: [UrlDataTable],
      componentProperties: { cols: columns, rows, params: new URLSearchParams() },
    });
    expect(cellsOf(0)).toEqual(["Printer jam", "open", "Yes", new Date("2026-03-04").toDateString()]);
    expect(cellsOf(1)).toEqual(["VPN down", "closed", "No", "—"]);
    expect(screen.getByText("open").className).toContain("zen-rounded");
    expect(screen.getByText("Showing 2 of 40")).toBeInTheDocument();
  });

  it("reads the sort from the URL and writes a header click back, resetting the page", async () => {
    const seen: string[] = [];
    @Component({
      imports: [UrlDataTable],
      template: `<zen-url-data-table [columns]="cols" [rows]="rows" [(params)]="params" (paramsChange)="seen.push($event.toString())" [page]="2" [pageCount]="5" />`,
    })
    class Host {
      cols = columns;
      rows = rows;
      params = signal(new URLSearchParams("sort=title:asc&page=2&keep=1"));
      seen = seen;
    }
    await render(Host);
    const title = screen.getByRole("columnheader", { name: /Title/ });
    expect(title).toHaveAttribute("aria-sort", "ascending");
    await userEvent.click(within(title).getByRole("button"));
    expect(seen).toEqual(["sort=title%3Adesc&keep=1"]);
    expect(screen.getByRole("columnheader", { name: /Title/ })).toHaveAttribute("aria-sort", "descending");
  });

  it("a page change keeps the other params and writes the 1-based page", async () => {
    const seen: string[] = [];
    await render(
      `<zen-url-data-table [columns]="cols" [rows]="rows" [params]="params" (paramsChange)="seen.push($event.toString())" [page]="2" [pageCount]="5" />`,
      { imports: [UrlDataTable], componentProperties: { cols: columns, rows, params: new URLSearchParams("sort=title:asc&page=2"), seen } },
    );
    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(seen).toEqual(["sort=title%3Aasc&page=3"]);
  });

  it("search is debounced into the URL; a dropdown filter commits once", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const seen: string[] = [];
      await render(
        `<zen-url-data-table [columns]="cols" [rows]="rows" [params]="params" (paramsChange)="seen.push($event.toString())" search
           [filters]="[{ key: 'status', label: 'Status', values: [{ label: 'Open', value: 'open' }, { label: 'Closed', value: 'closed' }] }]" />`,
        { imports: [UrlDataTable], componentProperties: { cols: columns, rows, params: new URLSearchParams("page=4"), seen } },
      );
      const box = screen.getByRole("searchbox", { name: "Search…" });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.type(box, "acme");
      expect(seen).toEqual([]);
      await vi.advanceTimersByTimeAsync(400);
      expect(seen).toEqual(["search=acme"]);
      await user.selectOptions(screen.getByRole("combobox", { name: "Status" }), "closed");
      await vi.advanceTimersByTimeAsync(400);
      // The model kept the search it committed, and the page stays reset.
      expect(seen.at(-1)).toBe("search=acme&filters=status%3Aclosed");
      expect(seen).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("an actions template gets the row", async () => {
    @Component({
      imports: [UrlDataTable],
      template: `<ng-template #act let-row><button type="button">Edit {{ row.id }}</button></ng-template>
        <zen-url-data-table [columns]="cols" [rows]="rows" [params]="params" [actions]="act" actionsLabel="Do" />`,
    })
    class Host {
      cols = columns;
      rows = rows;
      params = new URLSearchParams();
    }
    await render(Host);
    expect(screen.getByRole("button", { name: "Edit t2" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Do" })).toBeInTheDocument();
  });
});

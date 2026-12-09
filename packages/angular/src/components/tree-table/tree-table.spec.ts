import { render, screen, within } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { TreeTable } from "./tree-table";
import type { ColumnDef, ExpandedState, Row, RowSelectionState, SortingState } from "../data-table/types";

interface Item {
  id: string;
  name: string;
  size: number;
  children?: Item[];
}
const tree: Item[] = [
  {
    id: "src",
    name: "src",
    size: 30,
    children: [
      { id: "app", name: "app.ts", size: 12 },
      { id: "lib", name: "lib", size: 18, children: [{ id: "cn", name: "cn.ts", size: 18 }] },
    ],
  },
  { id: "docs", name: "docs", size: 5, children: [{ id: "readme", name: "readme.md", size: 5 }] },
  { id: "pkg", name: "package.json", size: 2 },
];
const cols: ColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "size", header: "Size", cell: (c) => `${c.getValue()} kB` },
];
const getId = (r: Item) => r.id;
const bodyRows = () => within(screen.getByRole("treegrid").querySelector("tbody")!).getAllByRole("row");
const names = () => bodyRows().map((r) => within(r).getAllByRole("cell")[0]!.textContent!.trim());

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

describe("TreeTable", () => {
  it("a treegrid of the roots: level, position, set size and expandability on each row", async () => {
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId },
    });
    expect(screen.getByRole("treegrid")).toBeInTheDocument();
    expect(names()).toEqual(["src", "docs", "package.json"]);
    const [src, docs, pkg] = bodyRows();
    expect(src).toHaveAttribute("aria-level", "1");
    expect(src).toHaveAttribute("aria-posinset", "1");
    expect(docs).toHaveAttribute("aria-posinset", "2");
    expect(src).toHaveAttribute("aria-setsize", "3");
    expect(src).toHaveAttribute("aria-expanded", "false");
    expect(pkg).not.toHaveAttribute("aria-expanded");
    // One tab stop: the first row.
    expect(bodyRows().map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    expect(within(src!).getAllByRole("cell")[1]).toHaveTextContent("30 kB");
  });

  it("the chevron opens a row; its children are indented one level deeper", async () => {
    const changes: ExpandedState[] = [];
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" [indent]="24" (expandedChange)="changes.push($event)" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId, changes },
    });
    const chevron = bodyRows()[0]!.querySelector("button[aria-hidden='true']") as HTMLButtonElement;
    await userEvent.click(chevron);
    expect(names()).toEqual(["src", "app.ts", "lib", "docs", "package.json"]);
    expect(changes).toEqual([{ src: true }]);
    const app = bodyRows()[1]!;
    expect(app).toHaveAttribute("aria-level", "2");
    expect(app).toHaveAttribute("aria-setsize", "2");
    expect(app).toHaveAttribute("data-depth", "1");
    const indent = within(app).getAllByRole("cell")[0]!.firstElementChild as HTMLElement;
    expect(indent.style.paddingInlineStart).toBe("24px");
  });

  it("keyboard: arrows walk rows; Right opens then enters, Left closes then climbs; Home / End", async () => {
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId },
    });
    bodyRows()[0]!.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(bodyRows()[0]).toHaveAttribute("aria-expanded", "true");
    expect(bodyRows()[0]).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(bodyRows()[1]).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    expect(names()).toContain("cn.ts");
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(bodyRows()[3]);
    expect(bodyRows()[3]).toHaveAttribute("aria-level", "3");
    // Left on a leaf goes to its parent; Left again closes it.
    await userEvent.keyboard("{ArrowLeft}");
    expect(bodyRows()[2]).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(names()).not.toContain("cn.ts");
    await userEvent.keyboard("{End}");
    expect(bodyRows().at(-1)).toHaveFocus();
    expect(bodyRows().at(-1)!.tabIndex).toBe(0);
    await userEvent.keyboard("{Home}");
    expect(bodyRows()[0]).toHaveFocus();
    // Enter toggles a row when nobody listens for rowClick.
    await userEvent.keyboard("{Enter}");
    expect(bodyRows()[0]).toHaveAttribute("aria-expanded", "false");
  });

  it("Enter and a click report rowClick instead of toggling, when it is listened to", async () => {
    const clicked: string[] = [];
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" (rowClick)="clicked.push($event.id)" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId, clicked },
    });
    bodyRows()[1]!.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(within(bodyRows()[2]!).getAllByRole("cell")[1]!);
    expect(clicked).toEqual(["docs", "pkg"]);
    expect(bodyRows()[1]).toHaveAttribute("aria-expanded", "false");
  });

  it("Expand all opens every level and turns into Collapse all", async () => {
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId },
    });
    const button = screen.getByRole("button", { name: "Expand all" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(names()).toEqual(["src", "app.ts", "lib", "cn.ts", "docs", "readme.md", "package.json"]);
    await userEvent.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(names()).toEqual(["src", "docs", "package.json"]);
  });

  it("sorting reorders siblings within each parent, never across levels", async () => {
    const sorts: SortingState[] = [];
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" [defaultExpanded]="all" (sortingChange)="sorts.push($event)" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId, sorts, all: true },
    });
    await userEvent.click(screen.getByRole("button", { name: "Size" }));
    // Numbers sort descending first.
    expect(sorts).toEqual([[{ id: "size", desc: true }]]);
    expect(screen.getByRole("columnheader", { name: "Size" })).toHaveAttribute("aria-sort", "descending");
    expect(names()).toEqual(["src", "lib", "cn.ts", "app.ts", "docs", "readme.md", "package.json"]);
  });

  it("the search keeps an ancestor whose descendant matches", async () => {
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" enableGlobalFilter [defaultExpanded]="all" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId, all: true },
    });
    await userEvent.type(screen.getByRole("textbox", { name: "Search" }), "cn.");
    expect(names()).toEqual(["src", "lib", "cn.ts"]);
  });

  it("pagination pages the roots, each with its open subtree", async () => {
    const pages: unknown[] = [];
    await render(
      `<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" enablePagination [pageSize]="2" [defaultExpanded]="all" (paginationChange)="pages.push($event)" />`,
      { imports: [TreeTable], componentProperties: { tree, cols, getId, all: true, pages } },
    );
    expect(names()).toEqual(["src", "app.ts", "lib", "cn.ts", "docs", "readme.md"]);
    expect(screen.getByText("Page 1 of 2 · 3 top-level rows")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(names()).toEqual(["package.json"]);
    expect(pages).toEqual([{ pageIndex: 1, pageSize: 2 }]);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("selection: a parent's box selects its subtree; a partly selected parent is mixed", async () => {
    const selections: RowSelectionState[] = [];
    await render(
      `<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" enableRowSelection [defaultExpanded]="all" (rowSelectionChange)="selections.push($event)" />`,
      { imports: [TreeTable], componentProperties: { tree, cols, getId, all: true, selections } },
    );
    const box = (name: string) => within(bodyRows().find((r) => r.textContent!.includes(name))!).getByRole("checkbox");
    await userEvent.click(box("cn.ts"));
    expect(selections.at(-1)).toEqual({ cn: true });
    // The state holds cn only. src is mixed; lib (whose ONLY child is cn) reads as
    // unchecked — React's rule: a parent is checked when it AND its subtree are
    // selected, mixed when only some of its subtree is.
    expect(box("lib")).toHaveAttribute("aria-checked", "false");
    expect(box("src")).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(box("docs"));
    expect(selections.at(-1)).toEqual({ cn: true, docs: true, readme: true });
    expect(box("docs")).toHaveAttribute("aria-checked", "true");
    expect(bodyRows().find((r) => r.textContent!.includes("readme"))).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("checkbox", { name: "Select all rows" })).toHaveAttribute("aria-checked", "mixed");
  });

  it("lazy children: a row that says it has some is openable, and loads them once on first open", async () => {
    const lazy: Item[] = [{ id: "remote", name: "remote", size: 1 }];
    let calls = 0;
    let release!: (kids: Item[]) => void;
    const loadChildren = (row: Item) => {
      calls++;
      return new Promise<Item[]>((r) => (release = r)).then((kids) => kids.map((k) => ({ ...k, id: `${row.id}/${k.id}` })));
    };
    await render(`<zen-tree-table [data]="lazy" [columns]="cols" [getRowId]="getId" [hasChildren]="has" [loadChildren]="load" />`, {
      imports: [TreeTable],
      componentProperties: { lazy, cols, getId, has: () => true, load: loadChildren },
    });
    const row = bodyRows()[0]!;
    expect(row).toHaveAttribute("aria-expanded", "false");
    row.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(calls).toBe(1);
    expect(row.querySelector("[aria-busy='true']")).not.toBeNull();
    release([{ id: "a", name: "a.txt", size: 1 }]);
    await vi.waitFor(() => expect(names()).toEqual(["remote", "a.txt"]));
    expect(row.querySelector("[aria-busy='true']")).toBeNull();
    await userEvent.keyboard("{ArrowLeft}{ArrowRight}");
    expect(calls).toBe(1);
  });

  it("a failed load is reported through loadChildrenError, and the row can be tried again", async () => {
    const errors: unknown[] = [];
    let calls = 0;
    const load = () => {
      calls++;
      return Promise.reject(new Error("offline"));
    };
    await render(
      `<zen-tree-table [data]="lazy" [columns]="cols" [getRowId]="getId" [hasChildren]="has" [loadChildren]="load" (loadChildrenError)="errors.push($event)" />`,
      { imports: [TreeTable], componentProperties: { lazy: [{ id: "r", name: "r", size: 1 }], cols, getId, has: () => true, load, errors } },
    );
    bodyRows()[0]!.focus();
    await userEvent.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(errors).toHaveLength(1));
    expect((errors[0] as { error: Error }).error.message).toBe("offline");
    expect((errors[0] as { row: Item }).row.id).toBe("r");
    await userEvent.keyboard("{ArrowLeft}{ArrowRight}");
    await vi.waitFor(() => expect(calls).toBe(2));
  });

  it("empty state", async () => {
    await render(`<zen-tree-table [data]="[]" [columns]="cols" emptyMessage="Nothing here" />`, { imports: [TreeTable], componentProperties: { cols } });
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("loading state: a status row, and the grid is busy", async () => {
    await render(`<zen-tree-table [data]="tree" [columns]="cols" loading />`, { imports: [TreeTable], componentProperties: { tree, cols } });
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(screen.getByRole("treegrid")).toHaveAttribute("aria-busy", "true");
  });

  it("rowClass styles rows; hierarchyColumnId puts the chevron in another column", async () => {
    const rowClass = (r: Row<Item>) => (r.original.size > 10 ? "big-row" : undefined);
    await render(`<zen-tree-table [data]="tree" [columns]="cols" [getRowId]="getId" [rowClass]="rowClass" hierarchyColumnId="size" />`, {
      imports: [TreeTable],
      componentProperties: { tree, cols, getId, rowClass },
    });
    expect(bodyRows()[0]).toHaveClass("big-row");
    expect(bodyRows()[1]).not.toHaveClass("big-row");
    expect(within(bodyRows()[0]!).getAllByRole("cell")[0]!.querySelector("button")).toBeNull();
    expect(within(bodyRows()[0]!).getAllByRole("cell")[1]!.querySelector("button")).not.toBeNull();
  });

  it("virtualization renders a window of a long tree, not every row", async () => {
    const many: Item[] = Array.from({ length: 300 }, (_, i) => ({ id: `n${i}`, name: `node ${i}`, size: i }));
    await render(`<zen-tree-table [data]="many" [columns]="cols" [getRowId]="getId" enableVirtualization [maxBodyHeight]="300" [rowEstimatedHeight]="40" />`, {
      imports: [TreeTable],
      componentProperties: { many, cols, getId },
    });
    await vi.waitFor(() => expect(bodyRows().filter((r) => r.hasAttribute("aria-level")).length).toBeGreaterThan(0));
    const shown = bodyRows().filter((r) => r.hasAttribute("aria-level"));
    expect(shown.length).toBeLessThan(40);
    expect(screen.getByRole("treegrid")).toHaveAttribute("aria-rowcount", "300");
    expect(shown[0]).toHaveAttribute("aria-rowindex", "1");
  });
});

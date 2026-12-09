/**
 * The table engine's pure contract (packages/core/src/table-model.ts): the row
 * models the Angular DataTable and TreeTable render, written without TanStack.
 * Each assertion is a behaviour React's TanStack-backed DataTable shows.
 *
 *   bun run check:table-model
 */
import {
  buildRows,
  createTable,
  expandRows,
  filterRows,
  groupRows,
  groupedColumnOrder,
  initialTableState,
  modelColumns,
  nextSorting,
  pinColumn,
  pinOffsets,
  setRowSelected,
  sortRows,
  subRowSelection,
  toggleExpandedState,
  type ColumnDefCore,
  type TableOptions,
  type TableState,
} from "../packages/core/src/table-model";
import { rowWindow } from "../packages/core/src/virtual-window";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(70)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};

interface P {
  id: string;
  name: string;
  role: string;
  salary: number;
  joined?: Date;
  code?: string;
}
const people: P[] = [
  { id: "p1", name: "Grace", role: "Admin", salary: 70, code: "Item 10" },
  { id: "p2", name: "ada", role: "Member", salary: 50, code: "Item 9" },
  { id: "p3", name: "Linus", role: "Admin", salary: 50, code: "Item 2" },
  { id: "p4", name: "Barbara", role: "Guest", salary: 90, code: "Item 1" },
  { id: "p5", name: "Ada", role: "Member", salary: 60 },
];
const cols: ColumnDefCore<P>[] = [
  { accessorKey: "name" },
  { accessorKey: "role" },
  { accessorKey: "salary" },
  { accessorKey: "code" },
  { id: "display" },
];
const mc = modelColumns(cols);
const base = buildRows(people, { columns: mc, getRowId: (p) => p.id });
const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

console.log("rows");
t(ids(base.rows), ["p1", "p2", "p3", "p4", "p5"], "one row per datum, ids from getRowId");
t(buildRows(people, { columns: mc }).rows.map((r) => r.id), ["0", "1", "2", "3", "4"], "without getRowId the id is the index");
t(base.rows[0]!.getValue("salary"), 70, "getValue reads the accessor");
t(base.rows[0]!.getValue("display"), undefined, "a display column has no value");
const dotted = buildRows([{ a: { b: 7 } }], { columns: modelColumns([{ accessorKey: "a.b" }]) });
t(dotted.rows[0]!.getValue("a_b"), 7, "a dotted accessorKey reads the nested value (id a_b)");
const tree = buildRows(
  [{ id: "a", kids: [{ id: "a1" }, { id: "a2", kids: [{ id: "a2x" }] }] }, { id: "b" }] as { id: string; kids?: unknown[] }[],
  { columns: modelColumns([{ accessorKey: "id" }]), getSubRows: (r) => r.kids as { id: string }[] | undefined },
);
t(tree.flatRows.map((r) => `${r.id}@${r.depth}`), ["0@0", "0.0@1", "0.1@1", "0.1.0@2", "1@0"], "sub-rows: ids parent.index, depth counted");
t(tree.rowsById["0.1.0"]!.getParentRows().map((r) => r.id), ["0", "0.1"], "a row knows its ancestors");

console.log("\nsorting");
t(ids(sortRows(base, [{ id: "salary", desc: false }], mc).rows), ["p2", "p3", "p5", "p1", "p4"], "numbers ascending; equal values keep data order (stable)");
t(ids(sortRows(base, [{ id: "salary", desc: true }], mc).rows), ["p4", "p1", "p5", "p2", "p3"], "descending keeps ties in data order too");
t(ids(sortRows(base, [{ id: "name", desc: false }], mc).rows), ["p2", "p5", "p4", "p1", "p3"], "text ignores case (ada, Ada, Barbara…)");
t(ids(sortRows(base, [{ id: "code", desc: false }], mc).rows), ["p4", "p3", "p2", "p1", "p5"], "digits sort naturally (Item 9 before Item 10); undefined last");
t(ids(sortRows(base, [{ id: "code", desc: true }], mc).rows), ["p5", "p1", "p2", "p3", "p4"], "…and undefined first when descending");
t(
  ids(sortRows(base, [{ id: "role", desc: false }, { id: "salary", desc: true }], mc).rows),
  ["p1", "p3", "p4", "p5", "p2"],
  "multi-column: role, then salary descending within a role",
);
const byLength = modelColumns<P>([{ accessorKey: "name", sortingFn: (a, b) => a.original.name.length - b.original.name.length }]);
t(ids(sortRows(base, [{ id: "name", desc: false }], byLength).rows), ["p2", "p5", "p1", "p3", "p4"], "a custom sortingFn decides the order");
const sortedTree = sortRows(tree, [{ id: "id", desc: true }], modelColumns([{ accessorKey: "id" }]));
t(sortedTree.rows.map((r) => [r.id, r.subRows.map((s) => s.id)]), [["1", []], ["0", ["0.1", "0.0"]]], "children sort within their parent, never across levels");
t(tree.rows[0]!.subRows.map((s) => s.id), ["0.0", "0.1"], "the unsorted model is not mutated");

console.log("\nnextSorting (a header click)");
t(nextSorting([], "name", { firstDesc: false }), [{ id: "name", desc: false }], "first click: the first direction (asc for text)");
t(nextSorting([], "salary", { firstDesc: true }), [{ id: "salary", desc: true }], "…desc first for a number");
t(nextSorting([{ id: "name", desc: false }], "name", { firstDesc: false }), [{ id: "name", desc: true }], "second click flips it");
t(nextSorting([{ id: "name", desc: true }], "name", { firstDesc: false }), [], "third click removes it");
t(nextSorting([{ id: "name", desc: true }], "name", { firstDesc: false, enableRemoval: false }), [{ id: "name", desc: false }], "with removal off it flips back instead");
t(nextSorting([{ id: "name", desc: false }], "role", { firstDesc: false }), [{ id: "role", desc: false }], "another column without Shift replaces the sort");
t(nextSorting([{ id: "name", desc: false }], "role", { firstDesc: false, multi: true }), [{ id: "name", desc: false }, { id: "role", desc: false }], "Shift adds it after");
t(nextSorting([{ id: "name", desc: false }, { id: "role", desc: false }], "name", { firstDesc: false, multi: true }), [{ id: "name", desc: true }, { id: "role", desc: false }], "Shift on a sorted column cycles it in place");
t(nextSorting([{ id: "name", desc: true }, { id: "role", desc: false }], "name", { firstDesc: false, multi: true }), [{ id: "role", desc: false }], "…and removes it after its last direction");
t(nextSorting([{ id: "name", desc: false }, { id: "role", desc: false }], "name", { firstDesc: false }), [{ id: "name", desc: true }], "a plain click on an earlier sorted column replaces, cycling it");

console.log("\nfiltering");
t(ids(filterRows(base, { columns: mc, globalFilter: "ADA" }).rows), ["p2", "p5"], "the search matches any text or number column, ignoring case");
t(ids(filterRows(base, { columns: mc, globalFilter: "60" }).rows), ["p5"], "…numbers as text");
t(ids(filterRows(base, { columns: mc, columnFilters: [{ id: "role", value: "adm" }] }).rows), ["p1", "p3"], "a text column filters by substring");
t(ids(filterRows(base, { columns: mc, columnFilters: [{ id: "salary", value: [55, 80] }] }).rows), ["p1", "p5"], "a number column filters by range");
t(
  ids(filterRows(base, { columns: mc, columnFilters: [{ id: "role", value: "Admin" }, { id: "salary", value: [60, null] }] }).rows),
  ["p1"],
  "every column filter must pass",
);
t(
  ids(filterRows(base, { columns: mc, columnFilters: [{ id: "role", value: "x" }], filterFnFor: () => () => true }).rows).length,
  5,
  "the binding's filterFnFor wins (filter variants)",
);
const tcol = modelColumns([{ accessorKey: "id" }]);
const named = buildRows(
  [{ id: "Eng", kids: [{ id: "Infra", kids: [{ id: "SRE" }] }, { id: "Web" }] }, { id: "Ops" }] as { id: string; kids?: unknown[] }[],
  { columns: tcol, getSubRows: (r) => r.kids as { id: string }[] | undefined, getRowId: (r) => r.id },
);
t(
  filterRows(named, { columns: tcol, globalFilter: "sre", fromLeafRows: true }).flatRows.map((r) => r.id),
  ["Eng", "Infra", "SRE"],
  "fromLeafRows: a hit deep down keeps its whole path",
);
t(filterRows(named, { columns: tcol, globalFilter: "sre" }).flatRows.map((r) => r.id), [], "without it a failing parent drops its subtree");
t(
  filterRows(named, { columns: tcol, globalFilter: "e", fromLeafRows: true }).flatRows.map((r) => r.id),
  ["Eng", "Infra", "SRE", "Web"],
  "a kept parent keeps only the children that match",
);

console.log("\ngrouping");
const g = groupRows(base, ["role"], mc);
t(g.rows.map((r) => `${r.id}(${r.subRows.length})`), ["role:Admin(2)", "role:Member(2)", "role:Guest(1)"], "one group per value, first-seen order, ids column:value");
t(g.rows[0]!.getValue("salary"), 120, "a number column sums by default on the group row");
t(g.rows[0]!.getValue("name"), undefined, "a text column has no aggregate by default");
t(g.rows[0]!.getValue("role"), "Admin", "the grouped column reads the group's value");
t(g.rows[0]!.subRows.map((r) => [r.id, r.depth, r.parentId]), [["p1", 1, "role:Admin"], ["p3", 1, "role:Admin"]], "leaf rows sit one level down, under their group");
const counted = groupRows(base, ["role"], modelColumns<P>([{ accessorKey: "role" }, { accessorKey: "salary", aggregationFn: "count" }, { accessorKey: "name", aggregationFn: "uniqueCount" }]));
t([counted.rows[1]!.getValue("salary"), counted.rows[1]!.getValue("name")], [2, 2], "count and uniqueCount over the group's rows");
const mean = groupRows(base, ["role"], modelColumns<P>([{ accessorKey: "role" }, { accessorKey: "salary", aggregationFn: "mean" }]));
t(mean.rows[1]!.getValue("salary"), 55, "mean");
const two = groupRows(base, ["role", "salary"], mc);
t(two.rows[0]!.subRows.map((r) => r.id), ["role:Admin>salary:70", "role:Admin>salary:50"], "nested groups join ids with >");
t(two.rows[0]!.getValue("salary"), 70, "the second grouped column reads its first row's value on the outer group");
t(groupedColumnOrder(["__select__", "name", "role"], ["role"]), ["role", "__select__", "name"], "grouped columns move first");
t(ids(sortRows(g, [{ id: "salary", desc: true }], mc).rows), ["role:Admin", "role:Member", "role:Guest"], "groups sort by their aggregate");

console.log("\nexpansion");
t(expandRows(g.rows, {}).map((r) => r.id), ["role:Admin", "role:Member", "role:Guest"], "collapsed: only group rows");
t(expandRows(g.rows, { "role:Member": true }).map((r) => r.id), ["role:Admin", "role:Member", "p2", "p5", "role:Guest"], "one group open");
t(expandRows(g.rows, true).length, 8, "true opens everything");
t(toggleExpandedState(true, "a", false, ["a", "b", "c"]), { b: true, c: true }, "collapsing one row under 'all' lists the others");
t(toggleExpandedState({ a: true }, "a", undefined, []), {}, "toggling an open row closes it");

console.log("\nselection");
const r0 = named.rows[0]!;
const sel1 = setRowSelected({}, r0, true);
t(Object.keys(sel1).sort(), ["Eng", "Infra", "SRE", "Web"], "selecting a parent selects its subtree");
t(subRowSelection(r0, sel1), "all", "…every sub-row selected");
const sel2 = setRowSelected(sel1, named.rowsById["Infra"]!, false);
t([subRowSelection(r0, sel2), !!sel2["Eng"]], ["some", true], "unticking a child leaves the parent's own entry and 'some'");
t(Object.keys(setRowSelected({}, r0, true, { selectChildren: false })), ["Eng"], "selectChildren false selects the row alone");
t(Object.keys(setRowSelected({ x: true }, r0, true, { selectChildren: false, multi: false })), ["Eng"], "single selection drops the rest");

console.log("\ncolumns");
t(pinColumn({ left: ["a"], right: [] }, "b", "left"), { left: ["a", "b"], right: [] }, "pinning left appends");
t(pinColumn({ left: ["a", "b"], right: ["z"] }, "b", "right"), { left: ["a"], right: ["b", "z"] }, "pinning right moves the column to the right group's start");
t(pinOffsets(["a", "b"], ["y", "z"], (id) => ({ a: 36, b: 100, y: 80, z: 120 })[id]!), { start: { a: 0, b: 36 }, after: { z: 0, y: 120 } }, "sticky offsets: widths before (start) and after (end)");

console.log("\ncreateTable");
let state: TableState = initialTableState();
const changes: string[] = [];
const store = {
  getState: () => state,
  setState: <K extends keyof TableState>(key: K, value: TableState[K]) => {
    changes.push(key);
    state = { ...state, [key]: value };
  },
};
const opts: TableOptions<P> = {
  data: people,
  columns: cols,
  getRowId: (p: P) => p.id,
  enableSorting: true,
  enableMultiSort: true,
  enableRowSelection: true,
  enablePagination: true,
  enableColumnPinning: true,
  enableGrouping: true,
  enableColumnFilters: true,
};
let o = { ...opts };
const table = createTable<P>(() => o, store);
state = { ...state, pagination: { pageIndex: 0, pageSize: 2 } };
t(ids(table.getRowModel().rows), ["p1", "p2"], "client pagination: the first page");
t(table.getPageCount(), 3, "…3 pages of 2");
table.nextPage();
t([state.pagination.pageIndex, ids(table.getRowModel().rows)], [1, ["p3", "p4"]], "nextPage");
table.setPageIndex(99);
t(state.pagination.pageIndex, 2, "setPageIndex clamps to the last page");
t(table.getCanNextPage(), false, "no next page on the last");
table.setPageSize(3);
t(state.pagination, { pageSize: 3, pageIndex: 1 }, "a new page size keeps the first row on screen in view");
const core1 = table.getCoreRowModel();
table.getColumn("salary")!.toggleSorting();
t(state.sorting, [{ id: "salary", desc: true }], "a number column sorts descending first (React's first click)");
t(table.getCoreRowModel() === core1, true, "sorting does not rebuild the rows (memoised)");
const sorted1 = table.getSortedRowModel();
table.getRow("p1").toggleSelected();
t(table.getSortedRowModel() === sorted1, true, "selecting does not re-sort");
t(table.getRow("p1").getIsSelected(), true, "row.toggleSelected selects it");
state = { ...state, pagination: { pageIndex: 0, pageSize: 2 }, sorting: [] };
table.toggleAllPageRowsSelected(true);
t(Object.keys(state.rowSelection).sort(), ["p1", "p2"], "select all on the page selects just the page");
t([table.getIsAllPageRowsSelected(), table.getIsAllRowsSelected(), table.getIsSomeRowsSelected()], [true, false, true], "page all, table some");
table.toggleAllRowsSelected(true);
t(Object.keys(state.rowSelection).length, 5, "select all rows selects across pages");
table.getColumn("role")!.setFilterValue("Admin");
t(state.columnFilters, [{ id: "role", value: "Admin" }], "setFilterValue writes the filter");
table.toggleAllRowsSelected(false);
t(Object.keys(state.rowSelection).sort(), ["p2", "p4", "p5"], "deselect all clears only the rows the filter shows");
table.getColumn("role")!.setFilterValue("");
t(state.columnFilters, [], "an empty value removes the filter");
o = { ...opts, manualPagination: true, pageCount: 40 };
t([ids(table.getRowModel().rows).length, table.getPageCount(), table.getCanNextPage()], [5, 40, true], "manual pagination: the data is the page; the owner's page count");
o = { ...opts };
table.getColumn("name")!.pin("left");
table.getColumn("code")!.pin("right");
t(table.getVisibleLeafColumns().map((c) => c.id), ["name", "role", "salary", "display", "code"], "left pins, then the rest, then right pins");
t([table.getColumn("role")!.getStart("center"), table.getColumn("salary")!.getStart("center")], [0, 150], "default size 150");
table.setColumnSizing({ name: 220, role: 10 });
t([table.getColumn("name")!.getSize(), table.getColumn("role")!.getSize()], [220, 20], "a resize wins, clamped to minSize 20");
table.getColumn("salary")!.toggleVisibility(false);
t(table.getVisibleLeafColumns().map((c) => c.id), ["name", "role", "display", "code"], "a hidden column leaves the layout");
table.setColumnOrder(["display", "role"]);
t(table.getAllLeafColumns().map((c) => c.id), ["display", "role", "name", "salary", "code"], "column order: named first, then definition order");
table.setGrouping(["role"]);
t(table.getAllLeafColumns()[0]!.id, "role", "grouping moves the grouped column first");
state = { ...state, pagination: { pageIndex: 0, pageSize: 10 } };
t(ids(table.getRowModel().rows), ["role:Admin", "role:Member", "role:Guest"], "grouped rows, collapsed");
table.getRow("role:Member").toggleExpanded();
t(ids(table.getRowModel().rows), ["role:Admin", "role:Member", "p2", "p5", "role:Guest"], "a group opens in place");
t(table.getRow("role:Member").getIsExpanded(), true, "…and reports it");
state = { ...state, pagination: { pageIndex: 0, pageSize: 2 } };
t(ids(table.getRowModel().rows), ["role:Admin", "role:Member"], "pages count expanded rows (DataTable)");
table.setGrouping([]);
table.setRowPinning({ top: ["p4"], bottom: ["p1"] });
t([ids(table.getTopRows()), ids(table.getCenterRows()), ids(table.getBottomRows())], [["p4"], ["p2"], ["p1"]], "pinned rows come off the page and stay");
t(changes.includes("rowSelection") && changes.includes("pagination"), true, "every change goes through the store");

console.log("\ncreateTable: a tree paged by its roots (TreeTable)");
let ts: TableState = initialTableState({ pagination: { pageIndex: 0, pageSize: 1 } });
const treeTable = createTable<{ id: string; kids?: unknown[] }>(
  () => ({
    data: [{ id: "Eng", kids: [{ id: "Infra" }, { id: "Web" }] }, { id: "Ops" }] as { id: string; kids?: unknown[] }[],
    columns: [{ accessorKey: "id" }],
    getRowId: (r) => r.id,
    getSubRows: (r) => r.kids as { id: string }[] | undefined,
    enablePagination: true,
    paginateExpandedRows: false,
    filterFromLeafRows: true,
  }),
  { getState: () => ts, setState: (k, v) => (ts = { ...ts, [k]: v }) },
);
t(ids(treeTable.getRowModel().rows), ["Eng"], "page 1 is the first root");
treeTable.getRow("Eng").toggleExpanded();
t(ids(treeTable.getRowModel().rows), ["Eng", "Infra", "Web"], "…with its whole subtree when open");
t(treeTable.getPageCount(), 2, "pages count roots");
t(treeTable.getIsAllRowsExpanded(), false, "every parent open is not 'all expanded' (leaves count, as React's)");
treeTable.toggleAllRowsExpanded();
t([ts.expanded, treeTable.getIsAllRowsExpanded()], [true, true], "expand all");
treeTable.getRow("Eng").toggleExpanded(false);
t(ts.expanded, { Infra: true, Web: true, Ops: true }, "collapsing one under 'all' keeps the rest open");

console.log("\nrowWindow (core/virtual-window)");
const w = rowWindow(1000, () => 40, 4000, 400, 2);
t([w.start, w.end, w.before, w.after, w.total], [98, 111, 3920, 35520, 40000], "fixed rows: the window and the spacers around it");
const tall = rowWindow(5, (i) => (i === 1 ? 200 : 40), 0, 100, 0);
t([tall.start, tall.end, tall.total], [0, 1, 360], "a measured tall row counts its own height");
t(rowWindow(0, () => 40, 0, 400).end, -1, "an empty list renders nothing");
const end = rowWindow(100, () => 40, 99999, 400, 0);
t([end.end, end.after], [99, 0], "scrolled past the end: the last rows, no space after");

console.log(f ? `\n${f} of ${n} FAILED` : `\nall ${n} passed`);
process.exit(f ? 1 : 0);

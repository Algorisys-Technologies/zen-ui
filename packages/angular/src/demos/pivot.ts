import { ChangeDetectionStrategy, Component, computed, input, signal } from "@angular/core";
import type { PivotFilterSelection, PivotLayout, SortDirection } from "@algorisys/zen-ui-core/pivot";
import { PivotFilterMenu } from "../components/pivot/pivot-filter-menu";
import { PivotGrid } from "../components/pivot/pivot-grid";
import { PivotWorkbench } from "../components/pivot/pivot-workbench";
import { CodeExample } from "./demo-helpers";
import { PIVOT_FIELDS, cellSeed, dimensionValueAt, formatMeasure, loadMembers, memberCount } from "./pivot-demo-data";

// --- Section 7: sorting from the filter menu ---------------------------------
// The menu sorts nothing: it reports the direction picked and shows the one it
// is given. Here the "data" is the department list, ordered by that state.
const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "HR", "Finance", "Product"];

@Component({
  selector: "zen-demo-pivot-sorting-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PivotFilterMenu],
  template: `
    <div style="display: flex; flex-direction: column; gap: 8px">
      <div style="display: flex; align-items: center; gap: 4px; font-size: 14px">
        <span>Department</span>
        <zen-pivot-filter-menu
          columnKey="department"
          label="Department"
          [selection]="selection()"
          (change)="selection.set($event ?? undefined)"
          [sortDirection]="sort()"
          (sort)="sort.set($event ?? undefined)"
          [loadOptions]="loadOptions"
        />
      </div>
      <p style="margin: 0; font-size: 12px; color: var(--zen-color-muted-fg)">Sort: <code data-testid="pivot-sort-state">{{ sort() ?? "none" }}</code> → {{ shown() }}</p>
    </div>
  `,
})
class SortingMenu {
  protected readonly sort = signal<SortDirection | undefined>(undefined);
  protected readonly selection = signal<PivotFilterSelection | undefined>(undefined);
  protected readonly shown = computed(() => {
    const sort = this.sort();
    const shown = [...DEPARTMENTS];
    if (sort) shown.sort((a, b) => (sort === "asc" ? a.localeCompare(b) : b.localeCompare(a)));
    return shown.join(", ");
  });
  protected readonly loadOptions = async (columnKey: string, optionSearch: string, page?: { offset: number; limit: number }) => {
    const res = await loadMembers({ fieldKey: columnKey, search: optionSearch, ...page });
    return { ...res, total: res.total ?? res.values.length };
  };
}

// --- Section 5: totals and right to left -------------------------------------
// A fixed layout, so the totals show without building one first. A cell's
// "salary" comes from its seed, as getCell's does; the totals add up exactly
// those numbers.
const TOTALS_LAYOUT: PivotLayout = {
  rows: ["department", "name"],
  columns: ["country", "gender"],
  values: [{ id: "salary", aggregation: "sum" }],
  filters: {},
};
const T_ROWS = memberCount("department") * memberCount("name");
const T_COLS = memberCount("country") * memberCount("gender");
const salaryAt = (row: number, col: number) => Math.round(cellSeed(row, col) * 45.4 + 40000);
const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const ROW_TOTALS = Array.from({ length: T_ROWS }, (_, r) => {
  let sum = 0;
  for (let c = 0; c < T_COLS; c++) sum += salaryAt(r, c);
  return sum;
});
const COL_TOTALS = Array.from({ length: T_COLS }, (_, c) => {
  let sum = 0;
  for (let r = 0; r < T_ROWS; r++) sum += salaryAt(r, c);
  return sum;
});
const GRAND_TOTAL = ROW_TOTALS.reduce((a, b) => a + b, 0);

const totalsGetCell = (r: number, c: number) => ({ value: money(salaryAt(r, c)) });
const totalsRowHeader = (r: number, d: number) => ({ value: dimensionValueAt(TOTALS_LAYOUT.rows[d], r, d, TOTALS_LAYOUT.rows) });
const totalsColHeader = (d: number, c: number) =>
  d < 2 ? { value: dimensionValueAt(TOTALS_LAYOUT.columns[d], c, d, TOTALS_LAYOUT.columns) } : { value: "Salary" };

@Component({
  selector: "zen-demo-pivot-plain-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PivotGrid],
  template: `
    <div data-testid="pivot-unfrozen">
      <zen-pivot-grid
        [layout]="layout"
        [height]="300"
        [totalRows]="rows"
        [totalCols]="cols"
        [rowHeaderDepth]="2"
        [colHeaderDepth]="3"
        [colWidth]="130"
        [getCell]="getCell"
        [getRowHeader]="getRowHeader"
        [getColHeader]="getColHeader"
        headerClass="zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg"
        rowHeaderClass="zen-font-semibold"
        [stickyHeader]="false"
        [stickyRowHeaders]="false"
      />
    </div>
  `,
})
class PlainGrid {
  protected readonly layout = TOTALS_LAYOUT;
  protected readonly rows = T_ROWS;
  protected readonly cols = T_COLS;
  protected readonly getCell = totalsGetCell;
  protected readonly getRowHeader = totalsRowHeader;
  protected readonly getColHeader = totalsColHeader;
}

@Component({
  selector: "zen-demo-pivot-totals-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PivotGrid],
  host: { style: "display: block" },
  template: `
    <div [attr.dir]="dir() ?? null" [attr.data-testid]="dir() === 'rtl' ? 'pivot-rtl' : 'pivot-totals'">
      <zen-pivot-grid
        [layout]="layout"
        [height]="360"
        [totalRows]="rows"
        [totalCols]="cols"
        [rowHeaderDepth]="2"
        [colHeaderDepth]="3"
        [colWidth]="130"
        [getCell]="getCell"
        [getRowHeader]="getRowHeader"
        [getColHeader]="getColHeader"
        [totals]="totals"
      />
    </div>
  `,
})
class TotalsGrid {
  readonly dir = input<"rtl">();
  protected readonly layout = TOTALS_LAYOUT;
  protected readonly rows = T_ROWS;
  protected readonly cols = T_COLS;
  protected readonly getCell = totalsGetCell;
  protected readonly getRowHeader = totalsRowHeader;
  protected readonly getColHeader = totalsColHeader;
  protected readonly totals = {
    row: (r: number) => ({ value: money(ROW_TOTALS[r]) }),
    column: (c: number) => ({ value: money(COL_TOTALS[c]) }),
    grand: () => ({ value: money(GRAND_TOTAL) }),
  };
}

const CODE = {
  workbench: `layout = signal<PivotLayout | null>(null);

<zen-pivot-workbench
  [fields]="PIVOT_FIELDS"
  [loadMembers]="loadMembers"        // the filter menus page their options in
  (layoutApply)="layout.set($event)"  // fires on "View Data", not on every drag
  [totalRows]="totalRows()"
  [totalCols]="totalCols()"
>
  @if (layout(); as l) { <zen-pivot-grid [layout]="l" [getCell]="getCell" … /> }
</zen-pivot-workbench>`,
  layout: `// what (layoutApply) hands you:
{
  rows: ["country", "city"],        // field keys, outermost first
  columns: ["department"],
  values: [{ id: "salary", aggregation: "sum" }],
  filters: { … }
}`,
  cells: `// the caller's half of the contract:
getCell = (row: number, col: number) => {
  const measure = layout.values[col % layout.values.length];
  return { value: format(measure.id, lookup(row, col)) };
};

getRowHeader = (row: number, depth: number) => ({ value: memberAt(layout.rows[depth], row, depth) });
getColHeader = (depth: number, col: number) => ({ value: memberAt(layout.columns[depth], col, depth) });

// and the size of the thing you are claiming to have:
totalRows = computed(() => layout.rows.reduce((n, key) => n * memberCount(key), 1));`,
  model: `import {
  moveFieldToZone, zoneOf, describeMove,
  type PivotLayout, type PivotMembersRequest,
} from "@algorisys/zen-ui-core/pivot";

// the same call, in any binding:
const next = moveFieldToZone(layout, "country", "rows", { index: 0 });`,
  totals: `<zen-pivot-grid
  [layout]="layout" [height]="360"
  [totalRows]="rows" [totalCols]="cols" [rowHeaderDepth]="2" [colHeaderDepth]="3"
  [getCell]="getCell" [getRowHeader]="getRowHeader" [getColHeader]="getColHeader"
  [totals]="{
    row: rowTotal,       // (row) => ({ value }) — the totals column
    column: colTotal,    // (col) => ({ value }) — the totals row
    grand: grandTotal,
  }"
/>

<div dir="rtl"><zen-pivot-grid … /></div>`,
  styling: `<zen-pivot-grid
  [layout]="layout" [height]="300" …
  headerClass="zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg"
  rowHeaderClass="zen-font-semibold"
  [stickyHeader]="false"
  [stickyRowHeaders]="false"
/>`,
  sorting: `sort = signal<SortDirection | undefined>(undefined);

<zen-pivot-filter-menu
  columnKey="department"
  label="Department"
  [selection]="selection()"
  (change)="selection.set($event ?? undefined)"
  [sortDirection]="sort()"
  (sort)="sort.set($event ?? undefined)"
  [loadOptions]="loadOptions"
/>`,
};

/** Pivot demo — the same sections and examples as React's demos/pivot.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PivotWorkbench, PivotGrid, CodeExample, SortingMenu, PlainGrid, TotalsGrid],
  template: `
    <div class="demo-page">
      <h1>Pivot</h1>
      <p class="lede">
        A drag-and-drop builder for a pivot layout, and a grid that windows in two dimensions. The workbench computes
        nothing and holds no data: you drag fields into zones, it hands back a&ngsp;<code>PivotLayout</code>, and your
        code answers&ngsp;<code>getCell(row, col)</code>. That split is what lets the same component sit over 50 rows or 50
        million.
      </p>

      <section class="demo-section">
        <h2>1. The workbench</h2>
        <zen-code-example
          title="Fields in, a layout out"
          description="Drag from Available Fields into Rows, Columns or Values, then press View Data. Or skip the drag entirely: every chip's ⋮ handle opens a menu of zones, which is the keyboard path. The grid is passed as children — the workbench renders it, but never talks to it."
          [code]="code.workbench"
        >
          <div class="zen-flex zen-h-[800px] zen-w-full zen-flex-col zen-gap-4">
            <zen-pivot-workbench
              [fields]="fields"
              (layoutApply)="layout.set($event)"
              [loadMembers]="loadMembers"
              [totalRows]="totalRows()"
              [totalCols]="totalCols()"
            >
              @if (layout(); as l) {
                <zen-pivot-grid
                  [layout]="l"
                  [totalRows]="totalRows()"
                  [totalCols]="totalCols()"
                  [rowHeaderDepth]="rowHeaderDepth()"
                  [colHeaderDepth]="colHeaderDepth()"
                  [getCell]="getCell"
                  [getRowHeader]="getRowHeader"
                  [getColHeader]="getColHeader"
                />
              } @else {
                <div class="zen-flex zen-h-full zen-items-center zen-justify-center zen-rounded-zen-md zen-border zen-border-dashed zen-border-zen-border zen-text-zen-muted-fg">
                  Drag a dimension into Rows and a measure into Values, then press “View Data”.
                </div>
              }
            </zen-pivot-workbench>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The layout it hands back</h2>
        <zen-code-example
          title="Draft, and applied"
          description="Dragging edits a DRAFT the workbench keeps to itself; (layoutApply) fires only when View Data is pressed. That is the same split the List Report makes between the filter bar and the table, and for the same reason: re-querying a pivot on every drag is fine over 48 rows and hostile over 48 million. The value below only moves when you press the button."
          [code]="code.layout"
        >
          <div class="zen-flex zen-flex-col zen-gap-1 zen-text-xs">
            @if (layout(); as l) {
              <div>applied →&ngsp;<code>{{ appliedJson() }}</code></div>
              <div class="zen-text-zen-muted-fg">
                which asks for a grid of {{ totalRows().toLocaleString() }} × {{ totalCols().toLocaleString() }} =
                {{ (totalRows() * totalCols()).toLocaleString() }} cells — of which the grid will ask you for the few dozen on
                screen.
              </div>
            } @else {
              <span class="zen-text-zen-muted-fg">Nothing applied yet — press “View Data”.</span>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Answering for the cells</h2>
        <zen-code-example
          title="getCell is a coordinate, not a row"
          description="The grid never sees your data. It works out which coordinates are visible and asks for those, so what you return can come from memory, a cache or a request in flight. totalRows/totalCols are the product of each field's member count — that is how a two-dimension pivot reaches millions of cells without anything holding them."
          [code]="code.cells"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            This demo answers from a hash of the coordinates rather than a table, so the numbers are stable but meaningless —
            nothing here aggregates, and&ngsp;<code>sum</code> and&ngsp;<code>avg</code> return the same figure. Swapping in a real
            backend means changing&ngsp;<code>getCell</code> and nothing else.
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. The same component, twice</h2>
        <zen-code-example
          title="The bindings share the model, not the renderer"
          description="This binding drags with Angular CDK's DragDrop, React's with @dnd-kit and Solid's with @thisbeyond/solid-dnd — they share no drag code at all. Every rule about what a drop MEANS lives in @algorisys/zen-ui-core/pivot instead: which zone a field is in, what moving it does, what a screen reader is told. The demos are then driven by one file, scripts/check-pivot-ui.mjs, so parity is measured rather than hoped for."
          [code]="code.model"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            The model is pinned by&ngsp;<code>bun run check:pivot</code> (60 checks) and the window maths by&ngsp;<code>check:virtual-window</code>
            — neither needs a browser, because neither is about rendering.
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Totals, height and right to left</h2>
        <zen-code-example
          title="[totals]=&quot;{ row, column, grand }&quot;"
          description="A totals column pinned to the end edge and a totals row pinned to the bottom, both in view while the grid scrolls both ways. The grid adds nothing up itself — an average's total is not the sum of the averages, and the data may be on a server — so each total is an accessor, like getCell; columns gives one totals column per value field. height sizes the grid without a sized parent. In a right-to-left page the row labels freeze on the right."
          [code]="code.totals"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-demo-pivot-totals-grid />
            <zen-demo-pivot-totals-grid dir="rtl" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Header styling, and switching the freeze off</h2>
        <zen-code-example
          title="headerClass, rowHeaderClass, stickyHeader, stickyRowHeaders"
          description="headerClass styles every column-header cell — the corner and a totals header too — and rowHeaderClass every row label, each after its own classes, so yours win. The headers stay put while the grid scrolls by default; [stickyHeader]=&quot;false&quot; and [stickyRowHeaders]=&quot;false&quot; let them scroll away with the cells, for a short grid that is read whole or printed."
          [code]="code.styling"
        >
          <div class="zen-w-full">
            <zen-demo-pivot-plain-grid />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Sorting from the filter menu</h2>
        <zen-code-example
          title="sortDirection and (sort) on PivotFilterMenu"
          description="Bind (sort) and the menu gains Sort ascending and Sort descending above the search, and the trigger shows an arrow for the current direction. Picking the direction already in force emits null, so the same item turns the sort off. The menu orders nothing itself — it reports what was picked and shows the sortDirection it is given; the caller owns the order."
          [code]="code.sorting"
        >
          <zen-demo-pivot-sorting-menu />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PivotDemo {
  protected readonly code = CODE;
  protected readonly fields = PIVOT_FIELDS;
  protected readonly loadMembers = loadMembers;
  protected readonly layout = signal<PivotLayout | null>(null);

  // The pivot computes nothing and stores nothing: it hands you a layout and
  // asks for cells by coordinate. Everything below is the CALLER's half.
  protected readonly totalRows = computed(() => {
    const layout = this.layout();
    if (!layout || layout.rows.length === 0) return 1;
    return layout.rows.reduce((n, key) => n * memberCount(key), 1);
  });
  protected readonly totalCols = computed(() => {
    const layout = this.layout();
    if (!layout) return 1;
    const dims = layout.columns.reduce((n, key) => n * memberCount(key), 1);
    return dims * Math.max(1, layout.values.length);
  });
  protected readonly rowHeaderDepth = computed(() => Math.max(1, this.layout()?.rows.length ?? 0));
  protected readonly colHeaderDepth = computed(() => {
    const layout = this.layout();
    return Math.max(1, (layout?.columns.length ?? 0) + ((layout?.values.length ?? 0) > 0 ? 1 : 0));
  });
  protected readonly appliedJson = computed(() => {
    const l = this.layout();
    return l ? JSON.stringify({ rows: l.rows, columns: l.columns, values: l.values }) : "";
  });

  // Each reads the layout signal, so the grid re-asks when a new one is applied.
  protected readonly getCell = (row: number, col: number) => {
    const layout = this.layout();
    if (!layout || layout.values.length === 0) return { value: "" };
    const measure = layout.values[col % layout.values.length];
    return { value: formatMeasure(measure.id, cellSeed(row, col)) };
  };
  protected readonly getRowHeader = (row: number, depth: number) => {
    const layout = this.layout();
    const fieldKey = layout?.rows[depth];
    if (!layout || !fieldKey) return null;
    return { value: dimensionValueAt(fieldKey, row, depth, layout.rows) };
  };
  protected readonly getColHeader = (depth: number, col: number) => {
    const layout = this.layout();
    if (!layout) return null;
    if (depth < layout.columns.length) {
      return { value: dimensionValueAt(layout.columns[depth], col, depth, layout.columns, Math.max(1, layout.values.length)) };
    }
    // Below the column dimensions sits the measure row: one header per value field.
    const measure = layout.values[col % Math.max(1, layout.values.length)];
    if (!measure) return { value: "" };
    return { value: PIVOT_FIELDS.find((f) => f.key === measure.id)?.label ?? measure.id };
  };
}

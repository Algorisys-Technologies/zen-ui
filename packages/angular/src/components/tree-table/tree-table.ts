import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  type TemplateRef,
  afterEveryRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { columnCellClass, columnHeaderClass } from "@algorisys/zen-ui-core/columns";
import { rowWindow } from "@algorisys/zen-ui-core/virtual-window";
import {
  createTable,
  type ExpandedState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type TableState,
} from "@algorisys/zen-ui-core/table-model";
import { injectLocale } from "../locale/locale";
import { Button } from "../button/button";
import { Checkbox } from "../checkbox/checkbox";
import { Icon } from "../icon/icon";
import { Input } from "../input/input";
import { isListened } from "../../lib/listened";
import { seedModel } from "../../lib/seed-model";
import { arrowStep } from "../survey/radio-keys";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../data-table/table";
import type { CellContext, Column, ColumnDef, DataTableApi, HeaderContext, Renderable, Row } from "../data-table/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- columns of any value type
type AnyColumnDef<T> = ColumnDef<T, any>;

/** What `loadChildrenError` reports: React's `onLoadChildrenError(error, row)` as one value. */
export interface TreeTableLoadError<TData> {
  error: unknown;
  row: TData;
}

const EMPTY_EXPANDED: ExpandedState = {};
const defaultGetSubRows = <T,>(row: T): T[] | undefined => (row as { children?: T[] }).children;

/**
 * TreeTable — a data table whose rows nest: a hierarchy column carries the
 * indent and the expand chevron, and the rows are a WAI-ARIA treegrid (one tab
 * stop; ↑/↓ walk the visible rows, → opens then enters, ← closes then climbs).
 *
 * Built on the same engine as DataTable. Three tree-specific rules:
 * - sorting reorders siblings within each parent, never across levels;
 * - the search keeps an ancestor whose descendant matches (so a hit is never
 *   orphaned from its path);
 * - pagination pages the ROOT rows, each with its open subtree, so opening a
 *   row never pushes its siblings onto the next page.
 *
 * Children can be lazy: `hasChildren` says a row has some it does not carry
 * yet, and `loadChildren` fetches them the first time the row is opened.
 */
@Component({
  selector: "zen-tree-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Button, Checkbox, Icon, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow],
  host: { "[class]": "hostClass()" },
  template: `
    @if (enableGlobalFilter() || enableExpandAll()) {
      <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
        @if (enableGlobalFilter()) {
          <input zenInput class="zen-max-w-xs" [value]="globalFilter() ?? ''" (input)="api.setGlobalFilter($any($event.target).value)"
            [placeholder]="globalFilterPlaceholder() ?? loc.t('dataTable.search')" [attr.aria-label]="loc.t('treeTable.search')" />
        }
        @if (enableExpandAll()) {
          <button zenButton variant="outline" size="sm" [attr.aria-expanded]="allExpanded()" (click)="api.toggleAllRowsExpanded()">
            <svg zenIcon [name]="allExpanded() ? 'chevron-down' : 'chevron-right'" [size]="14"></svg>
            {{ loc.t(allExpanded() ? "treeTable.collapseAll" : "treeTable.expandAll") }}
          </button>
        }
      </div>
    }

    <zen-table [containerClass]="maxBodyHeight() ? 'zen-overflow-auto' : ''" [containerStyle]="containerStyle()">
      <thead zenTableHeader [class]="headerVariant() === 'underline' ? '[&_tr:last-child]:zen-border-b-2 [&_tr:last-child]:zen-border-zen-primary' : ''">
        <tr zenTableRow [class]="headRowClass()">
          @for (column of visibleColumns(); track column.id) {
            <th zenTableHead [class]="headClass(column)" [style]="column.getSize() ? 'width: ' + column.getSize() + 'px' : ''" [attr.aria-sort]="ariaSort(column)">
              @if (column.id === "__select__") {
                <button zenCheckbox [checked]="api.getIsAllRowsSelected()" [indeterminate]="!api.getIsAllRowsSelected() && api.getIsSomeRowsSelected()"
                  (checkedChange)="api.toggleAllRowsSelected($event === true)" [attr.aria-label]="loc.t('dataTable.selectAll')"></button>
              } @else if (column.getCanSort()) {
                <button type="button" [class]="sortButtonClass" (click)="column.toggleSorting(undefined, $any($event).shiftKey)">
                  <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.header ?? defaultHeader(column), ctx: headerCtx(column) }" />
                  @if (column.getIsSorted(); as dir) {
                    <svg zenIcon [name]="dir === 'asc' ? 'chevron-up' : 'chevron-down'" [size]="12"></svg>
                  }
                </button>
              } @else {
                <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.header ?? defaultHeader(column), ctx: headerCtx(column) }" />
              }
            </th>
          }
        </tr>
      </thead>
      <tbody zenTableBody>
        @if (loading() || rows().length === 0) {
          <tr zenTableRow>
            <td zenTableCell [attr.colspan]="visibleColumns().length" class="zen-h-24 zen-text-center zen-text-zen-muted-fg">
              {{ loading() ? loc.t("treeTable.loading") : (emptyMessage() ?? loc.t("dataTable.noResults")) }}
            </td>
          </tr>
        } @else {
          @if (virtual().before > 0) {
            <tr aria-hidden="true" data-virtual-spacer=""><td [attr.colspan]="visibleColumns().length" [style]="'height: ' + virtual().before + 'px; padding: 0; border: 0'"></td></tr>
          }
          @for (row of renderedRows(); track row.id) {
            @let info = siblingInfo().get(row.id);
            <tr zenTableRow [attr.data-row-id]="row.id" [class]="rowClasses(row)"
              [attr.data-index]="virtualEnabled() ? indexOf(row.id) : null" [attr.aria-rowindex]="virtualEnabled() ? indexOf(row.id) + 1 : null"
              [attr.data-state]="row.getIsSelected() ? 'selected' : null" [attr.data-depth]="row.depth"
              [attr.aria-level]="row.depth + 1" [attr.aria-expanded]="row.getCanExpand() ? row.getIsExpanded() : null"
              [attr.aria-posinset]="info?.pos ?? null" [attr.aria-setsize]="info?.size ?? null"
              [attr.aria-selected]="enableRowSelection() ? row.getIsSelected() : null"
              [attr.tabindex]="activeId() === row.id ? 0 : -1"
              (focus)="focusedId.set(row.id)" (keydown)="onRowKey($event, row)" (click)="onRowClick(row)">
              @for (column of visibleColumns(); track column.id) {
                <td zenTableCell [class]="cellClass(column, row)">
                  @if (column.id === "__select__") {
                    <button zenCheckbox [checked]="selectState(row) === true" [indeterminate]="selectState(row) === 'mixed'"
                      (checkedChange)="row.toggleSelected($event === true)" (click)="$event.stopPropagation()"
                      [attr.aria-label]="loc.t('dataTable.selectRow', { n: row.index + 1 })"></button>
                  } @else if (column.id === hierarchyId()) {
                    <span class="zen-flex zen-items-center zen-gap-1" [style]="'padding-inline-start: ' + row.depth * indent() + 'px'">
                      @if (row.getCanExpand()) {
                        <button type="button" tabindex="-1" aria-hidden="true" [attr.aria-busy]="isRowLoading(row) || null" [class]="chevronClass"
                          (click)="$event.stopPropagation(); setRowExpanded(row, !row.getIsExpanded())">
                          @if (isRowLoading(row)) {
                            <span class="zen-inline-block zen-h-3 zen-w-3 zen-animate-spin zen-rounded-zen-full zen-border zen-border-zen-border zen-border-t-zen-primary"></span>
                          } @else {
                            <svg zenIcon name="chevron-right" [size]="14" [class]="row.getIsExpanded() ? 'zen-transition-transform zen-rotate-90' : 'zen-transition-transform'"></svg>
                          }
                        </button>
                      } @else {
                        <span class="zen-inline-block zen-w-4 zen-shrink-0"></span>
                      }
                      <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.cell, ctx: cellCtx(row, column) }" />
                    </span>
                  } @else {
                    <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.cell, ctx: cellCtx(row, column) }" />
                  }
                </td>
              }
            </tr>
          }
          @if (virtual().after > 0) {
            <tr aria-hidden="true" data-virtual-spacer=""><td [attr.colspan]="visibleColumns().length" [style]="'height: ' + virtual().after + 'px; padding: 0; border: 0'"></td></tr>
          }
        }
      </tbody>
    </zen-table>

    @if (enablePagination()) {
      <div class="zen-flex zen-flex-wrap zen-items-center zen-justify-between zen-gap-2">
        <!-- Roots, not rows: "rows" would contradict what the user counts on screen once anything is open. -->
        <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ pageText() }}</p>
        <div class="zen-flex zen-items-center zen-gap-2">
          @if (pageSizeOptions()?.length) {
            <select class="zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-2 zen-py-1 zen-text-sm"
              [attr.aria-label]="loc.t('dataTable.rowsPerPage')" (change)="api.setPageSize(+$any($event.target).value)">
              @for (n of pageSizeOptions(); track n) {
                <option [value]="n" [selected]="n === pagination().pageSize">{{ loc.t("treeTable.perPage", { n }) }}</option>
              }
            </select>
          }
          <button zenButton variant="outline" size="sm" [disabled]="!api.getCanPreviousPage()" (click)="api.previousPage()">{{ loc.t("treeTable.previous") }}</button>
          <button zenButton variant="outline" size="sm" [disabled]="!api.getCanNextPage()" (click)="api.nextPage()">{{ loc.t("treeTable.next") }}</button>
        </div>
      </div>
    }

    <!-- A header / cell renderer: a template, a function, or text. -->
    <ng-template #out let-content let-ctx="ctx">
      @if (isTemplate(content)) {
        <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="wrapped(ctx)" />
      } @else {<ng-container>{{ textOf(content, ctx) }}</ng-container>}
    </ng-template>
  `,
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows of any shape unless typed by [data]
export class TreeTable<TData = any> implements OnInit {
  readonly data = input<readonly TData[]>([]);
  readonly columns = input<AnyColumnDef<TData>[]>([]);
  /** A row's children. Default: its `children` field. */
  readonly getSubRows = input<(row: TData) => readonly TData[] | undefined>();
  readonly getRowId = input<(originalRow: TData, index: number, parent?: Row<TData>) => string>();

  /* lazy children — fetch a subtree the first time it is opened */
  /** The row has children it does not carry yet. Needs `loadChildren`, and a row id (`getRowId` or an `id` field). */
  readonly hasChildren = input<(row: TData) => boolean>();
  readonly loadChildren = input<(row: TData) => Promise<TData[]>>();
  /** A `loadChildren` rejected. Unlistened, the rejection is rethrown (React's default). */
  readonly loadChildrenError = output<TreeTableLoadError<TData>>();

  /* expansion */
  readonly expanded = model<ExpandedState>(EMPTY_EXPANDED);
  /** The initial expansion when `expanded` is not bound (`true` opens every row). */
  readonly defaultExpanded = input<ExpandedState>();
  readonly enableExpandAll = input(true, { transform: booleanAttribute });

  /* sorting — within each parent's children */
  readonly enableSorting = input(true, { transform: booleanAttribute });
  readonly sorting = model<SortingState>([]);

  /* pagination — of the ROOT rows */
  readonly enablePagination = input(false, { transform: booleanAttribute });
  readonly pageSize = input(10, { transform: numberAttribute });
  readonly pageSizeOptions = input<number[]>();
  readonly paginationChange = output<PaginationState>();

  /* filtering */
  readonly enableGlobalFilter = input(false, { transform: booleanAttribute });
  readonly globalFilter = model<string | undefined>(undefined);
  readonly globalFilterPlaceholder = input<string>();

  /* selection */
  readonly enableRowSelection = input(false, { transform: booleanAttribute });
  /** Selecting a parent selects its subtree (default true). */
  readonly enableSubRowSelection = input(true, { transform: booleanAttribute });
  readonly rowSelection = model<RowSelectionState>({});

  /* presentation */
  /** The column carrying the indent and chevron. Default: the first visible data column. */
  readonly hierarchyColumnId = input<string>();
  /** Pixels of indent per level. */
  readonly indent = input(20, { transform: numberAttribute });
  /** Render only the rows in view. Needs `maxBodyHeight` (the bounded scroller). */
  readonly enableVirtualization = input(false, { transform: booleanAttribute });
  readonly rowEstimatedHeight = input(44, { transform: numberAttribute });
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  readonly headerVariant = input<"plain" | "underline" | "branded">("plain");
  readonly maxBodyHeight = input<number | undefined>(undefined);
  readonly rowClass = input<(row: Row<TData>) => string | undefined>();
  readonly rowClick = output<Row<TData>>();
  readonly emptyMessage = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly tableRef = viewChild(Table, { read: ElementRef });
  protected readonly hostClass = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));

  ngOnInit(): void {
    const initial = this.defaultExpanded();
    if (initial !== undefined && this.expanded() === EMPTY_EXPANDED) seedModel(this.expanded, initial);
    this.innerPagination.set({ pageIndex: 0, pageSize: this.pageSize() });
    if (this.enableVirtualization() && !this.maxBodyHeight()) {
      console.warn("[TreeTable] `enableVirtualization` needs `maxBodyHeight` — without a bounded scroller there is no window. Rendering all rows.");
    }
  }

  /* -------------------------------------------------------- lazy children */

  private readonly loadedKids = signal<Readonly<Record<string, TData[]>>>({});
  private readonly loadingIds = signal<ReadonlySet<string>>(new Set());
  private lazyKey(row: TData): string | undefined {
    return this.getRowId()?.(row, 0) ?? (row as { id?: string }).id;
  }
  private canLazyLoad(row: TData): boolean {
    if (!this.loadChildren() || !this.hasChildren()?.(row)) return false;
    const key = this.lazyKey(row);
    return key !== undefined && this.loadedKids()[key] === undefined;
  }
  private async loadFor(row: TData): Promise<void> {
    const key = this.lazyKey(row);
    const load = this.loadChildren();
    if (key === undefined || !load) return;
    if (this.loadingIds().has(key) || this.loadedKids()[key] !== undefined) return;
    this.loadingIds.update((s) => new Set(s).add(key));
    try {
      const kids = await load(row);
      this.loadedKids.update((m) => ({ ...m, [key]: kids }));
    } catch (error) {
      if (isListened(this.loadChildrenError)) this.loadChildrenError.emit({ error, row });
      else throw error;
    } finally {
      this.loadingIds.update((s) => {
        const next = new Set(s);
        next.delete(key);
        return next;
      });
    }
  }
  protected isRowLoading(row: Row<TData>): boolean {
    const key = this.lazyKey(row.original);
    return key !== undefined && this.loadingIds().has(key);
  }
  /** A new function whenever a subtree arrives, so the engine rebuilds its rows. */
  private readonly resolvedGetSubRows = computed(() => {
    const loaded = this.loadedKids();
    const own = this.getSubRows() ?? defaultGetSubRows;
    return (row: TData): readonly TData[] | undefined => {
      const key = this.lazyKey(row);
      return key !== undefined && loaded[key] !== undefined ? loaded[key] : own(row);
    };
  });
  protected setRowExpanded(row: Row<TData>, open: boolean): void {
    if (open && this.canLazyLoad(row.original)) void this.loadFor(row.original);
    row.toggleExpanded(open);
  }

  /* ---------------------------------------------------------------- engine */

  private readonly innerPagination = signal<PaginationState>({ pageIndex: 0, pageSize: 10 });
  protected readonly pagination = this.innerPagination.asReadonly();
  private readonly augmentedColumns = computed<AnyColumnDef<TData>[]>(() => {
    const columns = this.columns();
    if (!this.enableRowSelection()) return columns;
    return [{ id: "__select__", enableSorting: false, enableHiding: false, size: 36 }, ...columns];
  });
  private readonly state = computed<TableState>(() => ({
    sorting: this.sorting(),
    columnFilters: [],
    globalFilter: this.globalFilter() ?? "",
    rowSelection: this.rowSelection(),
    expanded: this.expanded(),
    grouping: [],
    columnVisibility: {},
    columnOrder: [],
    columnPinning: { left: [], right: [] },
    rowPinning: { top: [], bottom: [] },
    columnSizing: {},
    pagination: this.innerPagination(),
  }));
  private readonly store = {
    getState: (): TableState => this.state(),
    setState: <K extends keyof TableState>(key: K, value: TableState[K]) => {
      if (key === "expanded") this.expanded.set(value as ExpandedState);
      else if (key === "sorting") this.sorting.set(value as SortingState);
      else if (key === "rowSelection") this.rowSelection.set(value as RowSelectionState);
      else if (key === "globalFilter") this.globalFilter.set(value as string);
      else if (key === "pagination") {
        this.innerPagination.set(value as PaginationState);
        this.paginationChange.emit(value as PaginationState);
      }
    },
  };
  /** The engine — the `table` React's render props reach. */
  readonly api: DataTableApi<TData> = createTable<TData, AnyColumnDef<TData>>(
    () => ({
      data: this.data(),
      columns: this.augmentedColumns(),
      getSubRows: this.resolvedGetSubRows(),
      getRowId: this.getRowId(),
      // A row that says it has children is expandable before it has any.
      getRowCanExpand: (row) => row.subRows.length > 0 || this.canLazyLoad(row.original),
      enableSorting: this.enableSorting(),
      enableRowSelection: this.enableRowSelection(),
      enableSubRowSelection: this.enableSubRowSelection(),
      // Keep an ancestor whose descendant matches, so a hit keeps its path.
      filterFromLeafRows: true,
      manualFiltering: !this.enableGlobalFilter(),
      enableGlobalFilter: true,
      enablePagination: this.enablePagination(),
      // Page the roots: opening a row must not push its siblings to the next page.
      paginateExpandedRows: !this.enablePagination(),
    }),
    this.store,
  );

  protected readonly visibleColumns = computed(() => this.api.getVisibleLeafColumns());
  protected readonly rows = computed(() => this.api.getRowModel().rows);
  protected readonly hierarchyId = computed(() => this.hierarchyColumnId() ?? this.visibleColumns().find((c) => !c.id.startsWith("__"))?.id);
  protected readonly allExpanded = computed(() => this.api.getIsAllRowsExpanded());
  protected readonly pageText = computed(() =>
    this.loc.t("treeTable.pageOf", {
      page: this.pagination().pageIndex + 1,
      pages: Math.max(1, this.api.getPageCount()),
      roots: this.api.getPreFilteredRowModel().rows.filter((r) => r.depth === 0).length,
    }),
  );

  /** aria-posinset / aria-setsize among the siblings on screen. */
  protected readonly siblingInfo = computed(() => {
    const info = new Map<string, { pos: number; size: number }>();
    const byParent = new Map<string, Row<TData>[]>();
    for (const row of this.rows()) {
      const key = row.parentId ?? "";
      const list = byParent.get(key);
      if (list) list.push(row);
      else byParent.set(key, [row]);
    }
    for (const list of byParent.values()) list.forEach((row, i) => info.set(row.id, { pos: i + 1, size: list.length }));
    return info;
  });
  private readonly indexById = computed(() => new Map(this.rows().map((r, i) => [r.id, i] as const)));
  protected indexOf(id: string): number {
    return this.indexById().get(id) ?? 0;
  }

  /* ---------------------------------------------------------- presentation */

  protected readonly containerStyle = computed(() => {
    const h = this.maxBodyHeight();
    return h ? `max-height: ${h}px; overflow-anchor: none` : "";
  });
  protected readonly headRowClass = computed(() =>
    cn(
      this.headerVariant() === "branded" && "zen-bg-zen-primary-soft [&>th]:zen-text-zen-primary-soft-fg [&>th]:zen-font-semibold",
      this.stickyHeader() && (this.headerVariant() === "branded" ? "zen-sticky zen-top-0 zen-z-10" : "zen-sticky zen-top-0 zen-z-10 zen-bg-zen-background"),
    ),
  );
  protected readonly sortButtonClass =
    "zen-inline-flex zen-items-center zen-gap-1 zen-border-0 zen-bg-transparent zen-p-0 zen-font-inherit zen-text-inherit zen-cursor-pointer focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";
  protected readonly chevronClass =
    "zen-inline-flex zen-w-4 zen-shrink-0 zen-items-center zen-justify-center zen-border-0 zen-bg-transparent zen-p-0 zen-cursor-pointer zen-text-zen-muted-fg";
  protected headClass(column: Column<TData>): string {
    return columnHeaderClass(column.columnDef.meta) ?? "";
  }
  protected cellClass(column: Column<TData>, row: Row<TData>): string {
    return columnCellClass(column.columnDef.meta, row) ?? "";
  }
  protected rowClasses(row: Row<TData>): string {
    return cn(
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
      this.rowClickListened && "zen-cursor-pointer",
      this.rowClass()?.(row),
    );
  }
  protected ariaSort(column: Column<TData>): string | null {
    const sorted = column.getIsSorted();
    return sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : column.getCanSort() ? "none" : null;
  }
  /** A parent's box is checked only when its whole subtree is; mixed when part of it is. */
  protected selectState(row: Row<TData>): boolean | "mixed" {
    const parent = row.subRows.length > 0;
    const checked = parent ? row.getIsSelected() && row.getIsAllSubRowsSelected() : row.getIsSelected();
    if (checked) return true;
    return row.getIsSomeSelected() || (parent && row.getIsSelected()) ? "mixed" : false;
  }

  /* ------------------------------------------------------------- rendering */

  protected isTemplate(content: unknown): content is TemplateRef<unknown> {
    return !!content && typeof content === "object" && "createEmbeddedView" in content;
  }
  private readonly wrappedCache = new WeakMap<object, { $implicit: unknown }>();
  protected wrapped(ctx: object): { $implicit: unknown } {
    let w = this.wrappedCache.get(ctx);
    if (!w) this.wrappedCache.set(ctx, (w = { $implicit: ctx }));
    return w;
  }
  protected textOf(content: Renderable<unknown> | undefined, ctx: CellContext<TData> | HeaderContext<TData>): string {
    if (typeof content === "string") return content;
    if (typeof content === "function") {
      const v = content(ctx);
      return v === null || v === undefined ? "" : String(v);
    }
    if ("getValue" in ctx) {
      const v = ctx.getValue();
      return v === null || v === undefined ? "" : String(v);
    }
    return "";
  }
  protected defaultHeader(column: Column<TData>): string {
    return column.columnDef.accessorKey ?? (column.columnDef.accessorFn ? column.id : "");
  }
  private readonly headerCtxCache = new WeakMap<object, HeaderContext<TData>>();
  protected headerCtx(column: Column<TData>): HeaderContext<TData> {
    let ctx = this.headerCtxCache.get(column);
    if (!ctx) {
      ctx = { table: this.api, column, header: { id: column.id, column, isPlaceholder: false, colSpan: 1 } };
      this.headerCtxCache.set(column, ctx);
    }
    return ctx;
  }
  private readonly cellCtxCache = new WeakMap<object, Map<string, CellContext<TData>>>();
  protected cellCtx(row: Row<TData>, column: Column<TData>): CellContext<TData> {
    let byColumn = this.cellCtxCache.get(row);
    if (!byColumn) this.cellCtxCache.set(row, (byColumn = new Map()));
    let ctx = byColumn.get(column.id);
    if (!ctx || ctx.column !== column) {
      ctx = {
        table: this.api,
        row,
        column,
        cell: { id: `${row.id}_${column.id}`, getIsGrouped: () => false, getIsPlaceholder: () => false, getIsAggregated: () => false },
        getValue: () => row.getValue(column.id),
        renderValue: () => row.getValue(column.id),
      };
      byColumn.set(column.id, ctx);
    }
    return ctx;
  }

  /* ------------------------------------------- roving focus (treegrid rows) */

  protected readonly focusedId = signal<string | null>(null);
  protected readonly activeId = computed(() => {
    const id = this.focusedId();
    return id !== null && this.indexById().has(id) ? id : this.rows()[0]?.id;
  });
  private get rowClickListened(): boolean {
    return isListened(this.rowClick);
  }
  private focusRow(id: string | null | undefined): void {
    if (!id) return;
    this.focusedId.set(id);
    if (this.virtualEnabled()) this.scrollToIndex(this.indexOf(id));
    // After the render that mounts the row (a just-opened child, a scrolled window).
    queueMicrotask(() => this.rowEl(id)?.focus({ preventScroll: this.virtualEnabled() }));
  }
  private rowEl(id: string): HTMLElement | null {
    return [...this.host.querySelectorAll<HTMLElement>("tbody tr[data-row-id]")].find((tr) => tr.dataset["rowId"] === id) ?? null;
  }
  private moveBy(from: Row<TData>, delta: number): void {
    const rows = this.rows();
    const i = rows.findIndex((r) => r.id === from.id);
    this.focusRow(rows[i + delta]?.id);
  }
  protected onRowKey(e: KeyboardEvent, row: Row<TData>): void {
    if (e.target !== e.currentTarget) return;
    const step = arrowStep(e.key, e.currentTarget as Element);
    const rows = this.rows();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.moveBy(row, 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.moveBy(row, -1);
    } else if (step === 1) {
      e.preventDefault();
      if (row.getCanExpand() && !row.getIsExpanded()) this.setRowExpanded(row, true);
      else if (row.getIsExpanded()) this.moveBy(row, 1);
    } else if (step === -1) {
      e.preventDefault();
      if (row.getIsExpanded()) this.setRowExpanded(row, false);
      else if (row.parentId) this.focusRow(row.parentId);
    } else if (e.key === "Home") {
      e.preventDefault();
      this.focusRow(rows[0]?.id);
    } else if (e.key === "End") {
      e.preventDefault();
      this.focusRow(rows[rows.length - 1]?.id);
    } else if (e.key === "Enter" || e.key === " ") {
      if (this.rowClickListened) {
        e.preventDefault();
        this.rowClick.emit(row);
      } else if (row.getCanExpand()) {
        e.preventDefault();
        this.setRowExpanded(row, !row.getIsExpanded());
      }
    }
  }
  protected onRowClick(row: Row<TData>): void {
    if (this.rowClickListened) this.rowClick.emit(row);
  }

  /* -------------------------------------------------------- virtualization */

  protected readonly virtualEnabled = computed(() => this.enableVirtualization() && !!this.maxBodyHeight());
  private readonly sizes = signal<ReadonlyMap<string, number>>(new Map());
  private readonly scrollTop = signal(0);
  private readonly viewport = signal(0);
  protected readonly virtual = computed(() => {
    const rows = this.rows();
    if (!this.virtualEnabled()) return { start: 0, end: rows.length - 1, before: 0, after: 0 };
    const sizes = this.sizes();
    const est = this.rowEstimatedHeight();
    const w = rowWindow(rows.length, (i) => sizes.get(rows[i]!.id) ?? est, this.scrollTop(), this.viewport() || this.maxBodyHeight()!, 8);
    const endAt = w.end >= w.start ? w.starts[w.end]! + (sizes.get(rows[w.end]!.id) ?? est) : 0;
    return { start: w.start, end: w.end, before: w.starts[w.start] ?? 0, after: Math.max(0, w.total - endAt) };
  });
  protected readonly renderedRows = computed(() => {
    const rows = this.rows();
    if (!this.virtualEnabled()) return rows;
    const { start, end } = this.virtual();
    const out = rows.slice(start, end + 1);
    // The tab stop stays mounted out of view, or Tab could not reach the grid.
    const stop = this.activeId();
    const i = stop === undefined ? -1 : this.indexOf(stop);
    if (i >= 0 && (i < start || i > end)) return i < start ? [rows[i]!, ...out] : [...out, rows[i]!];
    return out;
  });
  private scrollerBound: HTMLElement | null = null;
  private scroller(): HTMLElement | null {
    return (this.tableRef()?.nativeElement as HTMLElement | undefined)?.querySelector("div") ?? null;
  }
  private scrollToIndex(index: number): void {
    const scroller = this.scroller();
    if (!scroller || index < 0) return;
    const rows = this.rows();
    const est = this.rowEstimatedHeight();
    let start = 0;
    for (let i = 0; i < index; i++) start += this.sizes().get(rows[i]!.id) ?? est;
    const size = this.sizes().get(rows[index]!.id) ?? est;
    const head = scroller.querySelector("thead")?.offsetHeight ?? 0;
    if (start < scroller.scrollTop) scroller.scrollTop = start;
    else if (start + size > scroller.scrollTop + scroller.clientHeight - head) scroller.scrollTop = start + size - scroller.clientHeight + head;
    this.scrollTop.set(scroller.scrollTop);
  }

  constructor() {
    afterEveryRender(() => {
      const scroller = this.scroller();
      const table = scroller?.querySelector("table");
      if (!scroller || !table) return;
      if (this.virtualEnabled()) table.setAttribute("aria-rowcount", String(this.rows().length));
      else table.removeAttribute("aria-rowcount");
      table.setAttribute("role", "treegrid");
      if (this.loading()) table.setAttribute("aria-busy", "true");
      else table.removeAttribute("aria-busy");
      if (!this.virtualEnabled()) return;
      if (scroller !== this.scrollerBound) {
        this.scrollerBound = scroller;
        const onScroll = () => {
          this.scrollTop.set(scroller.scrollTop);
          this.viewport.set(scroller.clientHeight);
        };
        scroller.addEventListener("scroll", onScroll, { passive: true });
        const ro = new ResizeObserver(onScroll);
        ro.observe(scroller);
        this.destroyRef.onDestroy(() => {
          scroller.removeEventListener("scroll", onScroll);
          ro.disconnect();
        });
        onScroll();
      }
      const prev = this.sizes();
      let next: Map<string, number> | null = null;
      for (const tr of table.querySelectorAll<HTMLElement>("tbody tr[data-row-id]")) {
        const id = tr.dataset["rowId"]!;
        const h = tr.getBoundingClientRect().height;
        if (h > 0 && Math.abs((prev.get(id) ?? -1) - h) > 0.5) (next ??= new Map(prev)).set(id, h);
      }
      if (next) this.sizes.set(next);
    });
  }
}

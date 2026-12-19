/**
 * The table engine: rows, sorting, filtering, grouping, expansion, selection,
 * pagination and the column layout, for a binding with no table library.
 *
 *   bun run check:table-model
 *
 * React and Solid build DataTable and TreeTable on TanStack Table. The Angular
 * binding may not take a third-party runtime dependency, so this is the same
 * job written from the behaviour React's DataTable shows (its demo, its props,
 * what a user sees), not from TanStack's source. The NAMES a column definition
 * and a row offer are the ones a React user already writes — `accessorKey`,
 * `row.original`, `getValue()`, `row.getIsSelected()` — so a column list moves
 * between the bindings unchanged; that is API compatibility, not shared code.
 *
 * Two layers:
 *  - pure functions over plain data (`sortRows`, `filterRows`, `groupRows`,
 *    `expandRows`, `nextSorting`, the selection reducers, `pinOffsets`…), each
 *    pinned by the check;
 *  - `createTable()`, which wires them to a state store the binding owns
 *    (Angular signals) and memoises each stage on the identity of its inputs,
 *    so a selection change does not re-sort, and a sort does not rebuild rows.
 *
 * Nothing here runs at import: every value is a function or a literal.
 */
export interface ColumnSort {
    id: string;
    desc: boolean;
}
export type SortingState = ColumnSort[];
export interface ColumnFilter {
    id: string;
    value: unknown;
}
export type ColumnFiltersState = ColumnFilter[];
/** Selected row ids: `{ [rowId]: true }`. */
export type RowSelectionState = Record<string, boolean>;
/** `true` expands every row; otherwise `{ [rowId]: true }`. */
export type ExpandedState = true | Record<string, boolean>;
/** `{ [columnId]: false }` hides a column. */
export type VisibilityState = Record<string, boolean>;
/** Grouped column ids, outermost first. */
export type GroupingState = string[];
export type ColumnOrderState = string[];
export type ColumnSizingState = Record<string, number>;
export interface ColumnPinningState {
    left?: string[];
    right?: string[];
}
export interface RowPinningState {
    top?: string[];
    bottom?: string[];
}
export interface PaginationState {
    pageIndex: number;
    pageSize: number;
}
export interface TableState {
    sorting: SortingState;
    columnFilters: ColumnFiltersState;
    globalFilter: string;
    rowSelection: RowSelectionState;
    expanded: ExpandedState;
    grouping: GroupingState;
    columnVisibility: VisibilityState;
    columnOrder: ColumnOrderState;
    columnPinning: ColumnPinningState;
    rowPinning: RowPinningState;
    columnSizing: ColumnSizingState;
    pagination: PaginationState;
}
export type Updater<T> = T | ((old: T) => T);
export declare const applyUpdater: <T>(updater: Updater<T>, old: T) => T;
export type BuiltInSortingFn = "auto" | "alphanumeric" | "alphanumericCaseSensitive" | "text" | "textCaseSensitive" | "datetime" | "basic";
export type BuiltInFilterFn = "auto" | "includesString" | "includesStringSensitive" | "equalsString" | "equals" | "weakEquals" | "inNumberRange" | "arrIncludes";
export type BuiltInAggregationFn = "auto" | "sum" | "min" | "max" | "extent" | "mean" | "median" | "unique" | "uniqueCount" | "count";
export type SortingFn<T> = (a: TableRow<T>, b: TableRow<T>, columnId: string) => number;
export type FilterFn<T> = ((row: TableRow<T>, columnId: string, value: unknown) => boolean) & {
    /** True when this value filters nothing: the filter is dropped from the state. */
    autoRemove?: (value: unknown) => boolean;
};
export type AggregationFn<T> = (columnId: string, leafRows: TableRow<T>[], childRows: TableRow<T>[]) => unknown;
/**
 * What the engine reads from a column definition. A binding's own ColumnDef
 * extends it with its renderers (`header`, `cell`, `footer`, …), which the
 * engine never looks at.
 */
export interface ColumnDefCore<T> {
    id?: string;
    /** A key of the row (dotted for a nested value). */
    accessorKey?: string;
    /** A computed value: React's `accessorFn`. */
    accessorFn?: (row: T, index: number) => unknown;
    /** Only read to name a column that has neither id nor accessorKey. */
    header?: unknown;
    enableSorting?: boolean;
    enableMultiSort?: boolean;
    sortingFn?: BuiltInSortingFn | SortingFn<T>;
    /** First click sorts descending. Default: descending unless the first value is a string. */
    sortDescFirst?: boolean;
    /** Where undefined values sort. Default 1: after in ascending, before in descending. */
    sortUndefined?: false | -1 | 1 | "first" | "last";
    invertSorting?: boolean;
    enableColumnFilter?: boolean;
    filterFn?: BuiltInFilterFn | FilterFn<T>;
    enableGlobalFilter?: boolean;
    enableHiding?: boolean;
    enablePinning?: boolean;
    enableResizing?: boolean;
    enableGrouping?: boolean;
    aggregationFn?: BuiltInAggregationFn | AggregationFn<T>;
    getGroupingValue?: (row: T) => unknown;
    size?: number;
    minSize?: number;
    maxSize?: number;
    meta?: unknown;
}
/** The size a column has before anyone sizes it, and its default limits. */
export declare const DEFAULT_COLUMN_SIZE = 150;
export declare const DEFAULT_MIN_COLUMN_SIZE = 20;
/** A column's id: `id`, else `accessorKey` (dots as underscores), else a string header. */
export declare function columnIdOf(def: ColumnDefCore<unknown>): string;
/** A column's value reader, or undefined for a display-only column. */
export declare function columnAccessor<T>(def: ColumnDefCore<T>): ((row: T, index: number) => unknown) | undefined;
/** `size` clamped to the column's limits; `sizing` (a resize) wins over the definition. */
export declare function columnSize(def: Pick<ColumnDefCore<unknown>, "size" | "minSize" | "maxSize">, id: string, sizing?: ColumnSizingState): number;
/**
 * What a row asks its table about state. The engine's rows answer
 * `row.getIsSelected()` and friends through these, so the same row object
 * stays correct as the selection changes (and a binding's reactive reads are
 * tracked where the row is asked, not where it was built).
 */
export interface RowStateHooks<T> {
    isSelected(row: TableRow<T>): boolean;
    canSelect(row: TableRow<T>): boolean;
    toggleSelected(row: TableRow<T>, value?: boolean, opts?: {
        selectChildren?: boolean;
    }): void;
    isExpanded(row: TableRow<T>): boolean;
    canExpand(row: TableRow<T>): boolean;
    toggleExpanded(row: TableRow<T>, value?: boolean): void;
    pinned(row: TableRow<T>): "top" | "bottom" | false;
    pin(row: TableRow<T>, side: "top" | "bottom" | false): void;
    selection(): RowSelectionState;
}
export interface TableRow<T> {
    id: string;
    /** Index among its parent's children (or the data). */
    index: number;
    original: T;
    depth: number;
    parentId?: string;
    subRows: TableRow<T>[];
    /** A group row: the column it groups by, and the value it groups. */
    groupingColumnId?: string;
    groupingValue?: unknown;
    getValue<V = unknown>(columnId: string): V;
    renderValue<V = unknown>(columnId: string): V;
    getParentRow(): TableRow<T> | undefined;
    getParentRows(): TableRow<T>[];
    getLeafRows(): TableRow<T>[];
    getIsGrouped(): boolean;
    getGroupingValue(columnId: string): unknown;
    getIsSelected(): boolean;
    getIsSomeSelected(): boolean;
    getIsAllSubRowsSelected(): boolean;
    getCanSelect(): boolean;
    getCanSelectSubRows(): boolean;
    toggleSelected(value?: boolean, opts?: {
        selectChildren?: boolean;
    }): void;
    getIsExpanded(): boolean;
    getCanExpand(): boolean;
    getIsAllParentsExpanded(): boolean;
    toggleExpanded(value?: boolean): void;
    getToggleExpandedHandler(): () => void;
    getIsPinned(): "top" | "bottom" | false;
    pin(side: "top" | "bottom" | false): void;
}
export interface RowModel<T> {
    /** Top-level rows. */
    rows: TableRow<T>[];
    /** Every row, depth-first. */
    flatRows: TableRow<T>[];
    rowsById: Record<string, TableRow<T>>;
}
/** The engine's view of one column: id, definition and value reader. */
export interface ModelColumn<T> {
    id: string;
    def: ColumnDefCore<T>;
    accessor?: (row: T, index: number) => unknown;
}
export declare function modelColumns<T>(defs: readonly ColumnDefCore<T>[]): ModelColumn<T>[];
export declare function flattenRows<T>(rows: readonly TableRow<T>[]): TableRow<T>[];
/**
 * The rows of `data`: ids from `getRowId` (default: the index, "parent.index"
 * below the top), children from `getSubRows` (a tree).
 */
export declare function buildRows<T>(data: readonly T[], opts: {
    columns: readonly ModelColumn<T>[];
    getRowId?: (row: T, index: number, parent?: TableRow<T>) => string;
    getSubRows?: (row: T, index: number) => readonly T[] | undefined;
    hooks?: RowStateHooks<T>;
}): RowModel<T>;
export declare const SORTING_FNS: {
    alphanumeric: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => number;
    alphanumericCaseSensitive: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => number;
    text: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => number;
    textCaseSensitive: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => number;
    datetime: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => number;
    basic: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => number;
};
/** The comparator a column sorts by when it names none: from the kind of values it holds. */
export declare function autoSortingFn<T>(rows: readonly TableRow<T>[], columnId: string): SortingFn<T>;
/** A column's first sort direction: ascending for text, descending for anything else. */
export declare function firstSortDesc<T>(column: ModelColumn<T>, firstRow: TableRow<T> | undefined): boolean;
/**
 * The sorting after a header click: the column cycles first direction → the
 * other → off. Without `multi` a click replaces the sort (a click on the last
 * of several sorted columns cycles it alone); with it (Shift), the column is
 * added at the end, cycled in place, or removed.
 */
export declare function nextSorting(sorting: SortingState, columnId: string, opts: {
    multi?: boolean;
    firstDesc: boolean;
    enableRemoval?: boolean;
    desc?: boolean;
}): SortingState;
/**
 * The rows in `sorting` order, children sorted within their parent (never
 * across levels). Stable: equal rows keep their order.
 */
export declare function sortRows<T>(model: RowModel<T>, sorting: SortingState, columns: readonly ModelColumn<T>[]): RowModel<T>;
export declare const FILTER_FNS: Record<Exclude<BuiltInFilterFn, "auto">, FilterFn<unknown>>;
/** The filter a column uses when it names none: from the kind of its first value. */
export declare function autoFilterFn<T>(firstValue: unknown): FilterFn<T>;
export declare function resolveFilterFn<T>(column: ModelColumn<T>, firstRow: TableRow<T> | undefined): FilterFn<T>;
/** True when setting this value on the column should remove its filter instead. */
export declare function filterValueIsEmpty<T>(fn: FilterFn<T> | undefined, value: unknown): boolean;
/** May the search box look in this column? It must have a value, and that value text or a number. */
export declare function canGlobalFilter<T>(column: ModelColumn<T>, firstRow: TableRow<T> | undefined): boolean;
/**
 * The rows that pass every column filter and, when there is a search, match it
 * in at least one searchable column.
 *
 * `fromLeafRows` (TreeTable): a row stays when it passes OR any descendant
 * does, so a hit three levels down keeps its path. Otherwise a row that fails
 * takes its subtree with it. Either way a kept row keeps only children that
 * pass (or lead to one that does).
 */
export declare function filterRows<T>(model: RowModel<T>, opts: {
    columns: readonly ModelColumn<T>[];
    columnFilters?: ColumnFiltersState;
    globalFilter?: string;
    /** The column filter function for a column (the binding's defaults: filter variants). */
    filterFnFor?: (column: ModelColumn<T>) => FilterFn<T>;
    fromLeafRows?: boolean;
}): RowModel<T>;
export declare const AGGREGATION_FNS: Record<Exclude<BuiltInAggregationFn, "auto">, AggregationFn<unknown>>;
/** The aggregation a column uses: its own, else a sum for numbers (none for text). */
export declare function aggregationFnOf<T>(column: ModelColumn<T>, firstLeaf: TableRow<T> | undefined): AggregationFn<T> | undefined;
/**
 * Rows nested under group rows, one level per grouped column. A group row's id
 * is `column:value` (under its parent's, joined with ">"), it counts its rows
 * as `subRows`, reads the grouped column as the group's value and every other
 * column through the column's aggregation over its leaf rows.
 */
export declare function groupRows<T>(model: RowModel<T>, grouping: GroupingState, columns: readonly ModelColumn<T>[], hooks?: RowStateHooks<T>): RowModel<T>;
/**
 * Columns in display order with grouped columns moved first, in grouping
 * order — the grouped column leads its group rows' chevron.
 */
export declare function groupedColumnOrder(ids: readonly string[], grouping: GroupingState): string[];
export declare function isRowExpanded(expanded: ExpandedState, id: string): boolean;
/**
 * The expansion after toggling one row. Collapsing a row under "everything
 * expanded" turns `true` into the explicit list of every other row.
 */
export declare function toggleExpandedState(expanded: ExpandedState, id: string, value: boolean | undefined, allIds: readonly string[]): ExpandedState;
/** The rows on screen: each row, then (when it is open) its children, depth-first. */
export declare function expandRows<T>(rows: readonly TableRow<T>[], expanded: ExpandedState): TableRow<T>[];
export declare function pageCountOf(rowCount: number, pageSize: number): number;
export declare function pageOf<T>(rows: readonly T[], pagination: PaginationState): T[];
/** A page index inside 0 … pageCount - 1 (0 when there are no pages). */
export declare function clampPageIndex(index: number, pageCount: number): number;
/** How much of a row's subtree is selected: every row in it, some, or none. */
export declare function subRowSelection<T>(row: TableRow<T>, selection: RowSelectionState): "all" | "some" | false;
/** Select or deselect a row, and (by default) its whole subtree. */
export declare function setRowSelected<T>(selection: RowSelectionState, row: TableRow<T>, value: boolean, opts?: {
    selectChildren?: boolean;
    canSelect?: (row: TableRow<T>) => boolean;
    multi?: boolean;
}): RowSelectionState;
/** Every selectable row in `flatRows` selected (and there is at least one). */
export declare function allRowsSelected<T>(flatRows: readonly TableRow<T>[], selection: RowSelectionState, canSelect?: (row: TableRow<T>) => boolean): boolean;
/** Some, but not all, of `flatRows` selected. */
export declare function someRowsSelected<T>(flatRows: readonly TableRow<T>[], selection: RowSelectionState): boolean;
/** Select or deselect every row in `rows` (and their subtrees); other selections are kept. */
export declare function setRowsSelected<T>(selection: RowSelectionState, rows: readonly TableRow<T>[], value: boolean, canSelect?: (row: TableRow<T>) => boolean): RowSelectionState;
/** The selected rows of a model, depth-first. */
export declare function selectedRows<T>(model: RowModel<T>, selection: RowSelectionState): TableRow<T>[];
export declare function pinColumn(state: ColumnPinningState, id: string, side: "left" | "right" | false): {
    left: string[];
    right: string[];
};
export declare function columnPinSide(state: ColumnPinningState, id: string): "left" | "right" | false;
/**
 * Sticky offsets of pinned columns: a left-pinned column's distance from the
 * start edge (the widths of the pinned columns before it) and a right-pinned
 * column's from the end edge (those after it).
 */
export declare function pinOffsets(left: readonly string[], right: readonly string[], sizeOf: (id: string) => number): {
    start: Record<string, number>;
    after: Record<string, number>;
};
/** A column as a header, cell or menu sees it. */
export interface TableColumn<T, D extends ColumnDefCore<T> = ColumnDefCore<T>> {
    id: string;
    columnDef: D;
    accessorFn?: (row: T, index: number) => unknown;
    getIsSorted(): "asc" | "desc" | false;
    getSortIndex(): number;
    getCanSort(): boolean;
    getCanMultiSort(): boolean;
    getFirstSortDir(): "asc" | "desc";
    getNextSortingOrder(): "asc" | "desc" | false;
    toggleSorting(desc?: boolean, multi?: boolean): void;
    clearSorting(): void;
    getToggleSortingHandler(): (event?: {
        shiftKey?: boolean;
    }) => void;
    getIsVisible(): boolean;
    getCanHide(): boolean;
    toggleVisibility(value?: boolean): void;
    getIsPinned(): "left" | "right" | false;
    getCanPin(): boolean;
    pin(side: "left" | "right" | false): void;
    getIsFirstColumn(position?: "left" | "center" | "right"): boolean;
    getIsLastColumn(position?: "left" | "center" | "right"): boolean;
    getSize(): number;
    getStart(position?: "left" | "center" | "right"): number;
    getAfter(position?: "left" | "center" | "right"): number;
    getCanResize(): boolean;
    getIsResizing(): boolean;
    resetSize(): void;
    getCanFilter(): boolean;
    getCanGlobalFilter(): boolean;
    getFilterValue(): unknown;
    setFilterValue(value: Updater<unknown>): void;
    getIsFiltered(): boolean;
    getCanGroup(): boolean;
    getIsGrouped(): boolean;
    getGroupedIndex(): number;
    toggleGrouping(): void;
    getAggregationFn(): AggregationFn<T> | undefined;
}
export interface TableOptions<T, D extends ColumnDefCore<T> = ColumnDefCore<T>> {
    data: readonly T[];
    columns: readonly D[];
    getRowId?: (row: T, index: number, parent?: TableRow<T>) => string;
    getSubRows?: (row: T, index: number) => readonly T[] | undefined;
    /** A row may open although it has no children (a detail panel; children still to load). */
    getRowCanExpand?: (row: TableRow<T>) => boolean;
    enableRowSelection?: boolean | ((row: TableRow<T>) => boolean);
    enableMultiRowSelection?: boolean;
    enableSubRowSelection?: boolean;
    enableSorting?: boolean;
    enableMultiSort?: boolean;
    enableSortingRemoval?: boolean;
    enableColumnFilters?: boolean;
    enableGlobalFilter?: boolean;
    enableHiding?: boolean;
    enableColumnPinning?: boolean;
    enableColumnResizing?: boolean;
    enableGrouping?: boolean;
    enableExpanding?: boolean;
    enablePagination?: boolean;
    /** The data is already sorted / filtered / paged by its owner (a server). */
    manualSorting?: boolean;
    manualFiltering?: boolean;
    manualPagination?: boolean;
    /** With manualPagination: how many pages the owner has. */
    pageCount?: number;
    /** Count expanded rows toward a page (default); false pages the top-level rows, each with its subtree. */
    paginateExpandedRows?: boolean;
    /** Keep a row that fails a filter when a descendant passes (a tree). */
    filterFromLeafRows?: boolean;
    /** A column's filter when it names none (the binding's defaults). */
    filterFnFor?: (column: ModelColumn<T>) => FilterFn<T> | undefined;
    /** Move grouped columns first (default true). */
    groupedColumnsFirst?: boolean;
}
/** Where the table's state lives and how it changes: the binding's store (signals, a reducer…). */
export interface TableStore {
    getState(): TableState;
    /** One slice changed. The binding applies it (or not, when controlled) and tells its caller. */
    setState<K extends keyof TableState>(key: K, value: TableState[K]): void;
    /** Which column is being drag-resized, if any. */
    resizing?(): string | null;
}
export interface TableApi<T, D extends ColumnDefCore<T> = ColumnDefCore<T>> {
    options(): TableOptions<T, D>;
    getState(): TableState;
    getAllLeafColumns(): TableColumn<T, D>[];
    getAllColumns(): TableColumn<T, D>[];
    getVisibleLeafColumns(): TableColumn<T, D>[];
    getLeftVisibleLeafColumns(): TableColumn<T, D>[];
    getCenterVisibleLeafColumns(): TableColumn<T, D>[];
    getRightVisibleLeafColumns(): TableColumn<T, D>[];
    getColumn(id: string): TableColumn<T, D> | undefined;
    getCoreRowModel(): RowModel<T>;
    getPreFilteredRowModel(): RowModel<T>;
    getFilteredRowModel(): RowModel<T>;
    getGroupedRowModel(): RowModel<T>;
    getSortedRowModel(): RowModel<T>;
    getExpandedRowModel(): RowModel<T>;
    getPrePaginationRowModel(): RowModel<T>;
    getRowModel(): RowModel<T>;
    getSelectedRowModel(): RowModel<T>;
    getRow(id: string, searchAll?: boolean): TableRow<T>;
    getTopRows(): TableRow<T>[];
    getCenterRows(): TableRow<T>[];
    getBottomRows(): TableRow<T>[];
    setSorting(u: Updater<SortingState>): void;
    resetSorting(): void;
    setColumnFilters(u: Updater<ColumnFiltersState>): void;
    resetColumnFilters(): void;
    setGlobalFilter(u: Updater<string>): void;
    setRowSelection(u: Updater<RowSelectionState>): void;
    resetRowSelection(): void;
    getIsAllRowsSelected(): boolean;
    getIsSomeRowsSelected(): boolean;
    getIsAllPageRowsSelected(): boolean;
    getIsSomePageRowsSelected(): boolean;
    toggleAllRowsSelected(value?: boolean): void;
    toggleAllPageRowsSelected(value?: boolean): void;
    setExpanded(u: Updater<ExpandedState>): void;
    getIsAllRowsExpanded(): boolean;
    getIsSomeRowsExpanded(): boolean;
    toggleAllRowsExpanded(value?: boolean): void;
    setGrouping(u: Updater<GroupingState>): void;
    setColumnVisibility(u: Updater<VisibilityState>): void;
    setColumnOrder(u: Updater<ColumnOrderState>): void;
    setColumnPinning(u: Updater<ColumnPinningState>): void;
    setRowPinning(u: Updater<RowPinningState>): void;
    setColumnSizing(u: Updater<ColumnSizingState>): void;
    setPagination(u: Updater<PaginationState>): void;
    setPageIndex(u: Updater<number>): void;
    setPageSize(u: Updater<number>): void;
    getPageCount(): number;
    getCanPreviousPage(): boolean;
    getCanNextPage(): boolean;
    previousPage(): void;
    nextPage(): void;
    firstPage(): void;
    lastPage(): void;
}
/**
 * The table: row models and columns derived from the binding's options and
 * store, each stage memoised. The binding reads it through getters (inside
 * its own reactive scope), and writes only through the store.
 */
export declare function createTable<T, D extends ColumnDefCore<T> = ColumnDefCore<T>>(getOptions: () => TableOptions<T, D>, store: TableStore): TableApi<T, D>;
/** The state a table starts from. */
export declare function initialTableState(partial?: Partial<TableState>): TableState;

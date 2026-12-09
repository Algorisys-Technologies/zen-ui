import type { TemplateRef } from "@angular/core";
import type {
  ColumnDefCore,
  TableApi,
  TableColumn,
  TableRow,
} from "@algorisys/zen-ui-core/table-model";
import type { FilterVariant } from "@algorisys/zen-ui-core/column-filter";
import type { AggregateKind } from "@algorisys/zen-ui-core/aggregate";
import type { ExportColumnFormat } from "@algorisys/zen-ui-core/export-request";

export type {
  ColumnFilter,
  ColumnFiltersState,
  ColumnOrderState,
  ColumnPinningState,
  ColumnSizingState,
  ColumnSort,
  ExpandedState,
  GroupingState,
  PaginationState,
  RowPinningState,
  RowSelectionState,
  SortingState,
  Updater,
  VisibilityState,
} from "@algorisys/zen-ui-core/table-model";
export type {
  FilterVariant,
  NumberFilterValue,
  NumberOp,
  NumberRangeFilterValue,
  TextFilterValue,
  TextOp,
} from "@algorisys/zen-ui-core/column-filter";

/**
 * What a header, cell or footer shows. A string is shown as is; a function
 * gets the context and returns the text; a template gets the context as its
 * `$implicit` (`<ng-template #qty let-c>{{ c.getValue() }} pcs</ng-template>`)
 * — React's `flexRender` over a string, a function or a component.
 */
export type Renderable<C> = string | ((ctx: C) => unknown) | TemplateRef<{ $implicit: C }>;

/** The cell an Angular template renders: React's `Cell`, reduced to what a renderer reads. */
export interface DataTableCell {
  id: string;
  getIsGrouped(): boolean;
  getIsAggregated(): boolean;
  getIsPlaceholder(): boolean;
}

export interface CellContext<TData, TValue = unknown> {
  table: DataTableApi<TData>;
  row: Row<TData>;
  column: Column<TData>;
  cell: DataTableCell;
  getValue(): TValue;
  renderValue(): TValue;
}

export interface HeaderContext<TData> {
  table: DataTableApi<TData>;
  column: Column<TData>;
  header: { id: string; column: Column<TData>; isPlaceholder: boolean; colSpan: number };
}

/** Edit kinds a cell can open (React's `meta.editVariant`). */
export type EditVariant = "text" | "number" | "select";

/** One committed edit: which row, which column, the new value. */
export interface CellEditPayload {
  rowId: string;
  columnId: string;
  value: unknown;
}

/**
 * What a column's `meta` may say, as React's `ColumnMeta` augmentation does:
 * its name, its filter, its total, its export format, its classes, and
 * whether its cells can be edited.
 */
export interface ColumnMeta<TData = unknown> {
  label?: string;
  filterVariant?: FilterVariant;
  filterOptions?: { label: string; value: string }[];
  aggregate?: AggregateKind | ((values: unknown[], rows: unknown[]) => unknown);
  formatTotal?: (value: unknown) => string;
  exportFormat?: ExportColumnFormat;
  className?: string | ((row: TData) => string | undefined | false | null);
  headerClassName?: string;
  editable?: boolean | ((row: TData) => boolean);
  editVariant?: EditVariant;
  editOptions?: { label: string; value: string }[];
  [key: string]: unknown;
}

/**
 * A column. The engine's fields (`accessorKey`, `accessorFn`, `sortingFn`,
 * `size`, …) are React's TanStack names, so a React column list ports by
 * swapping its JSX renderers for strings, functions or templates.
 */
export interface ColumnDef<TData, TValue = unknown> extends ColumnDefCore<TData> {
  accessorFn?: (row: TData, index: number) => TValue;
  header?: Renderable<HeaderContext<TData>>;
  cell?: Renderable<CellContext<TData, TValue>>;
  footer?: Renderable<HeaderContext<TData>>;
  /** A group row's cell in this column (grouping). Default: the aggregate as text. */
  aggregatedCell?: Renderable<CellContext<TData, TValue>>;
  meta?: ColumnMeta<TData>;
}

export type Row<TData> = TableRow<TData>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a column of any value type
export type Column<TData> = TableColumn<TData, ColumnDef<TData, any>>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a table of columns of any value type
export type DataTableApi<TData> = TableApi<TData, ColumnDef<TData, any>>;

/** What a row's context menu is for: the row, the column under the pointer, and the rows it acts on. */
export interface DataTableMenuTarget<TData> {
  row: Row<TData>;
  column?: Column<TData>;
  /** The selection when the row is part of it, else just the row. */
  selection: Row<TData>[];
}

/** Server pagination: the page the server sent, how many there are, and how to ask for another. */
export interface DataTableManualPagination {
  pageIndex: number;
  pageCount: number;
  pageSize?: number;
  onPageChange: (next: number) => void;
}

/** What `renderBulkActions` receives. */
export interface DataTableBulkContext<TData> {
  table: DataTableApi<TData>;
  rows: Row<TData>[];
  clear: () => void;
}

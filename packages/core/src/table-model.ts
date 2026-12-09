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

/* ------------------------------------------------------------------ state */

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
export const applyUpdater = <T>(updater: Updater<T>, old: T): T =>
  typeof updater === "function" ? (updater as (old: T) => T)(old) : updater;

/* ---------------------------------------------------------------- columns */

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
export const DEFAULT_COLUMN_SIZE = 150;
export const DEFAULT_MIN_COLUMN_SIZE = 20;

/** A column's id: `id`, else `accessorKey` (dots as underscores), else a string header. */
export function columnIdOf(def: ColumnDefCore<unknown>): string {
  if (def.id) return def.id;
  if (def.accessorKey) return def.accessorKey.replace(/\./g, "_");
  if (typeof def.header === "string") return def.header;
  throw new Error("[table-model] a column needs an id, an accessorKey or a string header");
}

/** A column's value reader, or undefined for a display-only column. */
export function columnAccessor<T>(def: ColumnDefCore<T>): ((row: T, index: number) => unknown) | undefined {
  if (def.accessorFn) return def.accessorFn;
  const key = def.accessorKey;
  if (key === undefined) return undefined;
  if (!key.includes(".")) return (row) => (row as Record<string, unknown> | null)?.[key];
  const path = key.split(".");
  return (row) => {
    const own = (row as Record<string, unknown> | null)?.[key];
    if (own !== undefined) return own;
    let v: unknown = row;
    for (const p of path) v = (v as Record<string, unknown> | null | undefined)?.[p];
    return v;
  };
}

/** `size` clamped to the column's limits; `sizing` (a resize) wins over the definition. */
export function columnSize(def: Pick<ColumnDefCore<unknown>, "size" | "minSize" | "maxSize">, id: string, sizing: ColumnSizingState = {}): number {
  const raw = sizing[id] ?? def.size ?? DEFAULT_COLUMN_SIZE;
  const min = def.minSize ?? DEFAULT_MIN_COLUMN_SIZE;
  const max = def.maxSize ?? Number.MAX_SAFE_INTEGER;
  return Math.min(Math.max(raw, min), max);
}

/* ------------------------------------------------------------------- rows */

/**
 * What a row asks its table about state. The engine's rows answer
 * `row.getIsSelected()` and friends through these, so the same row object
 * stays correct as the selection changes (and a binding's reactive reads are
 * tracked where the row is asked, not where it was built).
 */
export interface RowStateHooks<T> {
  isSelected(row: TableRow<T>): boolean;
  canSelect(row: TableRow<T>): boolean;
  toggleSelected(row: TableRow<T>, value?: boolean, opts?: { selectChildren?: boolean }): void;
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
  toggleSelected(value?: boolean, opts?: { selectChildren?: boolean }): void;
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

export function modelColumns<T>(defs: readonly ColumnDefCore<T>[]): ModelColumn<T>[] {
  return defs.map((def) => ({ id: columnIdOf(def as ColumnDefCore<unknown>), def, accessor: columnAccessor(def) }));
}

const NO_HOOKS: RowStateHooks<never> = {
  isSelected: () => false,
  canSelect: () => true,
  toggleSelected: () => {},
  isExpanded: () => false,
  canExpand: (row) => row.subRows.length > 0,
  toggleExpanded: () => {},
  pinned: () => false,
  pin: () => {},
  selection: () => ({}),
};

interface RowInit<T> {
  id: string;
  index: number;
  original: T;
  depth: number;
  parentId?: string;
  subRows?: TableRow<T>[];
}

/**
 * One row. Methods read `this`, so a copy (a filter or a sort keeps a row and
 * gives it other children; grouping moves a row under a group) answers for
 * itself: its own parent, its own children.
 */
class RowImpl<T> implements TableRow<T> {
  subRows: TableRow<T>[];
  groupingColumnId?: string;
  groupingValue?: unknown;
  /** @internal */ _leaves?: TableRow<T>[];
  /** @internal */ _groupLeaves?: TableRow<T>[];
  constructor(
    public id: string,
    public index: number,
    public original: T,
    public depth: number,
    public parentId: string | undefined,
    /** @internal */ public _values: (row: TableRow<T>, columnId: string) => unknown,
    /** @internal */ public _lookup: (id: string) => TableRow<T> | undefined,
    /** @internal */ public _hooks: RowStateHooks<T>,
    /** @internal */ public _cache: Map<string, unknown> = new Map(),
    subRows: TableRow<T>[] = [],
  ) {
    this.subRows = subRows;
  }
  getValue<V = unknown>(columnId: string): V {
    if (!this._cache.has(columnId)) this._cache.set(columnId, this._values(this, columnId));
    return this._cache.get(columnId) as V;
  }
  renderValue<V = unknown>(columnId: string): V {
    return this.getValue<V>(columnId);
  }
  getParentRow(): TableRow<T> | undefined {
    return this.parentId === undefined ? undefined : this._lookup(this.parentId);
  }
  getParentRows(): TableRow<T>[] {
    const out: TableRow<T>[] = [];
    for (let p = this.getParentRow(); p; p = p.getParentRow()) out.unshift(p);
    return out;
  }
  getLeafRows(): TableRow<T>[] {
    return this._groupLeaves ?? (this._leaves ??= flattenRows(this.subRows));
  }
  getIsGrouped(): boolean {
    return this.groupingColumnId !== undefined;
  }
  getGroupingValue(columnId: string): unknown {
    return this.getValue(columnId);
  }
  getIsSelected(): boolean {
    return this._hooks.isSelected(this);
  }
  getIsSomeSelected(): boolean {
    return subRowSelection(this, this._hooks.selection()) === "some";
  }
  getIsAllSubRowsSelected(): boolean {
    return subRowSelection(this, this._hooks.selection()) === "all";
  }
  getCanSelect(): boolean {
    return this._hooks.canSelect(this);
  }
  getCanSelectSubRows(): boolean {
    return this._hooks.canSelect(this);
  }
  toggleSelected(value?: boolean, opts?: { selectChildren?: boolean }): void {
    this._hooks.toggleSelected(this, value, opts);
  }
  getIsExpanded(): boolean {
    return this._hooks.isExpanded(this);
  }
  getCanExpand(): boolean {
    return this._hooks.canExpand(this);
  }
  getIsAllParentsExpanded(): boolean {
    return this.getParentRows().every((p) => p.getIsExpanded());
  }
  toggleExpanded(value?: boolean): void {
    this._hooks.toggleExpanded(this, value);
  }
  getToggleExpandedHandler(): () => void {
    return () => {
      if (this._hooks.canExpand(this)) this._hooks.toggleExpanded(this);
    };
  }
  getIsPinned(): "top" | "bottom" | false {
    return this._hooks.pinned(this);
  }
  pin(side: "top" | "bottom" | false): void {
    this._hooks.pin(this, side);
  }
}

function makeRow<T>(
  init: RowInit<T>,
  values: (row: TableRow<T>, columnId: string) => unknown,
  lookup: (id: string) => TableRow<T> | undefined,
  hooks: RowStateHooks<T>,
): RowImpl<T> {
  return new RowImpl(init.id, init.index, init.original, init.depth, init.parentId, values, lookup, hooks, new Map(), init.subRows ?? []);
}

/** A copy of a row with some fields replaced (its values cache is shared: same data, same columns). */
function copyRow<T>(row: TableRow<T>, patch: Partial<Pick<TableRow<T>, "subRows" | "depth" | "parentId">>): TableRow<T> {
  const copy = Object.assign(Object.create(Object.getPrototypeOf(row)) as RowImpl<T>, row, patch);
  if (patch.subRows) copy._leaves = undefined;
  return copy;
}

/** A row with other children (a filter or a sort keeps the row and replaces its subRows). */
function withSubRows<T>(row: TableRow<T>, subRows: TableRow<T>[]): TableRow<T> {
  return subRows === row.subRows ? row : copyRow(row, { subRows });
}

export function flattenRows<T>(rows: readonly TableRow<T>[]): TableRow<T>[] {
  const out: TableRow<T>[] = [];
  const walk = (list: readonly TableRow<T>[]) => {
    for (const r of list) {
      out.push(r);
      if (r.subRows.length) walk(r.subRows);
    }
  };
  walk(rows);
  return out;
}

const modelOf = <T>(rows: TableRow<T>[]): RowModel<T> => {
  const flatRows = flattenRows(rows);
  const rowsById: Record<string, TableRow<T>> = {};
  for (const r of flatRows) rowsById[r.id] = r;
  return { rows, flatRows, rowsById };
};

/**
 * The rows of `data`: ids from `getRowId` (default: the index, "parent.index"
 * below the top), children from `getSubRows` (a tree).
 */
export function buildRows<T>(
  data: readonly T[],
  opts: {
    columns: readonly ModelColumn<T>[];
    getRowId?: (row: T, index: number, parent?: TableRow<T>) => string;
    getSubRows?: (row: T, index: number) => readonly T[] | undefined;
    hooks?: RowStateHooks<T>;
  },
): RowModel<T> {
  const hooks = opts.hooks ?? (NO_HOOKS as RowStateHooks<T>);
  const byId = new Map(opts.columns.map((c) => [c.id, c] as const));
  const rowsById: Record<string, TableRow<T>> = {};
  const flatRows: TableRow<T>[] = [];
  const values = (row: TableRow<T>, columnId: string) => byId.get(columnId)?.accessor?.(row.original, row.index);
  const lookup = (id: string) => rowsById[id];
  const build = (list: readonly T[], depth: number, parent?: TableRow<T>): TableRow<T>[] =>
    list.map((original, index) => {
      const id = opts.getRowId ? opts.getRowId(original, index, parent) : parent ? `${parent.id}.${index}` : String(index);
      const row = makeRow({ id, index, original, depth, parentId: parent?.id }, values, lookup, hooks);
      rowsById[id] = row;
      flatRows.push(row);
      const kids = opts.getSubRows?.(original, index);
      if (kids?.length) row.subRows = build(kids, depth + 1, row);
      return row;
    });
  const rows = build(data, 0);
  return { rows, flatRows, rowsById };
}

/* ---------------------------------------------------------------- sorting */

const DIGITS = /([0-9]+)/;

/** Natural order: "Item 9" before "Item 10". */
function compareAlphanumeric(a: string, b: string): number {
  const xs = a.split(DIGITS).filter(Boolean);
  const ys = b.split(DIGITS).filter(Boolean);
  while (xs.length && ys.length) {
    const x = xs.shift()!;
    const y = ys.shift()!;
    const xn = Number.parseInt(x, 10);
    const yn = Number.parseInt(y, 10);
    const bothNumbers = !Number.isNaN(xn) && !Number.isNaN(yn) && /^\d/.test(x) && /^\d/.test(y);
    if (bothNumbers) {
      if (xn !== yn) return xn > yn ? 1 : -1;
    } else if (x !== y) {
      return x > y ? 1 : -1;
    }
  }
  return xs.length - ys.length;
}

const plain = (a: unknown, b: unknown): number => (a === b ? 0 : (a as number) > (b as number) ? 1 : -1);
const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v));

export const SORTING_FNS = {
  alphanumeric: <T>(a: TableRow<T>, b: TableRow<T>, id: string) =>
    compareAlphanumeric(str(a.getValue(id)).toLowerCase(), str(b.getValue(id)).toLowerCase()),
  alphanumericCaseSensitive: <T>(a: TableRow<T>, b: TableRow<T>, id: string) =>
    compareAlphanumeric(str(a.getValue(id)), str(b.getValue(id))),
  text: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => plain(str(a.getValue(id)).toLowerCase(), str(b.getValue(id)).toLowerCase()),
  textCaseSensitive: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => plain(str(a.getValue(id)), str(b.getValue(id))),
  datetime: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => plain(a.getValue(id), b.getValue(id)),
  basic: <T>(a: TableRow<T>, b: TableRow<T>, id: string) => plain(a.getValue(id), b.getValue(id)),
};

/** The comparator a column sorts by when it names none: from the kind of values it holds. */
export function autoSortingFn<T>(rows: readonly TableRow<T>[], columnId: string): SortingFn<T> {
  let sawString = false;
  for (const row of rows.slice(0, 10)) {
    const v = row.getValue(columnId);
    if (v instanceof Date) return SORTING_FNS.datetime;
    if (typeof v === "string") {
      sawString = true;
      if (DIGITS.test(v)) return SORTING_FNS.alphanumeric;
    }
  }
  return sawString ? SORTING_FNS.text : SORTING_FNS.basic;
}

function sortingFnOf<T>(column: ModelColumn<T>, rows: readonly TableRow<T>[]): SortingFn<T> {
  const fn = column.def.sortingFn ?? "auto";
  if (typeof fn === "function") return fn;
  if (fn === "auto") return autoSortingFn(rows, column.id);
  return SORTING_FNS[fn];
}

/** A column's first sort direction: ascending for text, descending for anything else. */
export function firstSortDesc<T>(column: ModelColumn<T>, firstRow: TableRow<T> | undefined): boolean {
  if (column.def.sortDescFirst !== undefined) return column.def.sortDescFirst;
  return typeof firstRow?.getValue(column.id) !== "string";
}

/**
 * The sorting after a header click: the column cycles first direction → the
 * other → off. Without `multi` a click replaces the sort (a click on the last
 * of several sorted columns cycles it alone); with it (Shift), the column is
 * added at the end, cycled in place, or removed.
 */
export function nextSorting(
  sorting: SortingState,
  columnId: string,
  opts: { multi?: boolean; firstDesc: boolean; enableRemoval?: boolean; desc?: boolean },
): SortingState {
  const index = sorting.findIndex((s) => s.id === columnId);
  const current = index >= 0 ? (sorting[index]!.desc ? "desc" : "asc") : false;
  const first = opts.firstDesc ? "desc" : "asc";
  let next: "asc" | "desc" | false;
  if (opts.desc !== undefined) next = opts.desc ? "desc" : "asc";
  else if (!current) next = first;
  else if (current !== first && (opts.enableRemoval ?? true)) next = false;
  else next = current === "desc" ? "asc" : "desc";

  let action: "add" | "toggle" | "remove" | "replace";
  if (sorting.length && opts.multi) action = index >= 0 ? "toggle" : "add";
  else if (sorting.length && index >= 0 && index !== sorting.length - 1) action = "replace";
  else action = index >= 0 ? "toggle" : "replace";
  if (action === "toggle" && next === false) action = "remove";

  const entry = { id: columnId, desc: next === "desc" };
  switch (action) {
    case "add":
      return [...sorting, entry];
    case "toggle":
      return sorting.map((s) => (s.id === columnId ? entry : s));
    case "remove":
      return sorting.filter((s) => s.id !== columnId);
    case "replace":
      return next === false ? [] : [entry];
  }
}

/**
 * The rows in `sorting` order, children sorted within their parent (never
 * across levels). Stable: equal rows keep their order.
 */
export function sortRows<T>(model: RowModel<T>, sorting: SortingState, columns: readonly ModelColumn<T>[]): RowModel<T> {
  const entries = sorting
    .map((s) => {
      const column = columns.find((c) => c.id === s.id);
      return column?.accessor ? { s, column, fn: sortingFnOf(column, model.flatRows) } : null;
    })
    .filter(<X>(x: X | null): x is X => x !== null);
  if (entries.length === 0) return model;
  const compare = (a: TableRow<T>, b: TableRow<T>): number => {
    for (const { s, column, fn } of entries) {
      let result = 0;
      const undef = column.def.sortUndefined ?? 1;
      if (undef !== false) {
        const au = a.getValue(s.id) === undefined;
        const bu = b.getValue(s.id) === undefined;
        if (au || bu) {
          if (undef === "first") {
            if (au !== bu) return au ? -1 : 1;
            continue;
          }
          if (undef === "last") {
            if (au !== bu) return au ? 1 : -1;
            continue;
          }
          result = au && bu ? 0 : au ? undef : -undef;
        }
      }
      if (result === 0) result = fn(a, b, s.id);
      if (result !== 0) {
        if (s.desc) result *= -1;
        if (column.def.invertSorting) result *= -1;
        return result;
      }
    }
    return a.index - b.index;
  };
  const sortList = (rows: readonly TableRow<T>[]): TableRow<T>[] =>
    rows
      .map((r, i) => ({ r, i }))
      .sort((x, y) => compare(x.r, y.r) || x.i - y.i)
      .map(({ r }) => (r.subRows.length ? withSubRows(r, sortList(r.subRows)) : r));
  return modelOf(sortList(model.rows));
}

/* -------------------------------------------------------------- filtering */

const lower = (v: unknown) => str(v).toLowerCase();
/** A filter function carrying its autoRemove rule. A plain function, called
 * `@__PURE__` below: an `Object.assign` in a top-level table is a call the
 * bundler must keep, so it would ride into every app that imports nothing
 * from this module (measured: 774 B in an Angular Button-only app). */
function withAutoRemove(fn: FilterFn<unknown>, autoRemove: (value: unknown) => boolean): FilterFn<unknown> {
  fn.autoRemove = autoRemove;
  return fn;
}

export const FILTER_FNS: Record<Exclude<BuiltInFilterFn, "auto">, FilterFn<unknown>> = {
  includesString: /* @__PURE__ */ withAutoRemove(
    (row: TableRow<unknown>, id: string, value: unknown) => lower(row.getValue(id)).includes(lower(value)),
    (v: unknown) => v === undefined || v === null || v === "",
  ),
  includesStringSensitive: /* @__PURE__ */ withAutoRemove(
    (row: TableRow<unknown>, id: string, value: unknown) => str(row.getValue(id)).includes(str(value)),
    (v: unknown) => v === undefined || v === null || v === "",
  ),
  equalsString: /* @__PURE__ */ withAutoRemove(
    (row: TableRow<unknown>, id: string, value: unknown) => lower(row.getValue(id)) === lower(value),
    (v: unknown) => v === undefined || v === null || v === "",
  ),
  equals: (row: TableRow<unknown>, id: string, value: unknown) => row.getValue(id) === value,
  // eslint-disable-next-line eqeqeq -- the point of weakEquals
  weakEquals: (row: TableRow<unknown>, id: string, value: unknown) => row.getValue(id) == value,
  inNumberRange: /* @__PURE__ */ withAutoRemove(
    (row: TableRow<unknown>, id: string, value: unknown) => {
      const [min, max] = (Array.isArray(value) ? value : []) as unknown[];
      const n = Number(row.getValue(id));
      const lo = min === null || min === undefined || min === "" ? -Infinity : Number(min);
      const hi = max === null || max === undefined || max === "" ? Infinity : Number(max);
      return n >= lo && n <= hi;
    },
    (v: unknown) => !Array.isArray(v) || v.every((x) => x === null || x === undefined || x === ""),
  ),
  arrIncludes: (row: TableRow<unknown>, id: string, value: unknown) => {
    const cell = row.getValue(id);
    return Array.isArray(cell) && cell.includes(value);
  },
};

/** The filter a column uses when it names none: from the kind of its first value. */
export function autoFilterFn<T>(firstValue: unknown): FilterFn<T> {
  const f = FILTER_FNS as unknown as Record<string, FilterFn<T>>;
  if (typeof firstValue === "string") return f["includesString"]!;
  if (typeof firstValue === "number") return f["inNumberRange"]!;
  if (typeof firstValue === "boolean") return f["equals"]!;
  if (Array.isArray(firstValue)) return f["arrIncludes"]!;
  if (firstValue !== null && typeof firstValue === "object") return f["equals"]!;
  return f["weakEquals"]!;
}

export function resolveFilterFn<T>(column: ModelColumn<T>, firstRow: TableRow<T> | undefined): FilterFn<T> {
  const fn = column.def.filterFn ?? "auto";
  if (typeof fn === "function") return fn;
  if (fn === "auto") return autoFilterFn(firstRow?.getValue(column.id));
  return (FILTER_FNS as unknown as Record<string, FilterFn<T>>)[fn]!;
}

/** True when setting this value on the column should remove its filter instead. */
export function filterValueIsEmpty<T>(fn: FilterFn<T> | undefined, value: unknown): boolean {
  if (value === undefined || (typeof value === "string" && value === "")) return true;
  return fn?.autoRemove?.(value) ?? false;
}

/** May the search box look in this column? It must have a value, and that value text or a number. */
export function canGlobalFilter<T>(column: ModelColumn<T>, firstRow: TableRow<T> | undefined): boolean {
  if (!column.accessor || column.def.enableGlobalFilter === false) return false;
  const v = firstRow?.getValue(column.id);
  return typeof v === "string" || typeof v === "number";
}

/**
 * The rows that pass every column filter and, when there is a search, match it
 * in at least one searchable column.
 *
 * `fromLeafRows` (TreeTable): a row stays when it passes OR any descendant
 * does, so a hit three levels down keeps its path. Otherwise a row that fails
 * takes its subtree with it. Either way a kept row keeps only children that
 * pass (or lead to one that does).
 */
export function filterRows<T>(
  model: RowModel<T>,
  opts: {
    columns: readonly ModelColumn<T>[];
    columnFilters?: ColumnFiltersState;
    globalFilter?: string;
    /** The column filter function for a column (the binding's defaults: filter variants). */
    filterFnFor?: (column: ModelColumn<T>) => FilterFn<T>;
    fromLeafRows?: boolean;
  },
): RowModel<T> {
  const first = model.flatRows[0];
  const active = (opts.columnFilters ?? [])
    .map((f) => {
      const column = opts.columns.find((c) => c.id === f.id);
      if (!column?.accessor) return null;
      const fn = opts.filterFnFor?.(column) ?? resolveFilterFn(column, first);
      return { f, fn };
    })
    .filter(<X>(x: X | null): x is X => x !== null);
  const search = opts.globalFilter ?? "";
  const searchable = search === "" ? [] : opts.columns.filter((c) => canGlobalFilter(c, first));
  if (active.length === 0 && searchable.length === 0 && search === "") return model;
  const passes = (row: TableRow<T>) => {
    for (const { f, fn } of active) if (!fn(row, f.id, f.value)) return false;
    if (search !== "") {
      const needle = search.toLowerCase();
      if (!searchable.some((c) => lower(row.getValue(c.id)).includes(needle))) return false;
    }
    return true;
  };
  const walk = (rows: readonly TableRow<T>[]): TableRow<T>[] => {
    const out: TableRow<T>[] = [];
    for (const row of rows) {
      if (opts.fromLeafRows && row.subRows.length) {
        const kids = walk(row.subRows);
        if (passes(row) || kids.length) out.push(withSubRows(row, kids));
      } else if (passes(row)) {
        out.push(row.subRows.length ? withSubRows(row, walk(row.subRows)) : row);
      }
    }
    return out;
  };
  return modelOf(walk(model.rows));
}

/* --------------------------------------------------------------- grouping */

const numbersIn = (values: unknown[]) => values.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));

export const AGGREGATION_FNS: Record<Exclude<BuiltInAggregationFn, "auto">, AggregationFn<unknown>> = {
  // Over the children: a group of groups adds its groups' sums.
  sum: (id, _leaf, child) => child.reduce((s, r) => s + (typeof r.getValue(id) === "number" ? (r.getValue(id) as number) : 0), 0),
  min: (id, _leaf, child) => {
    const ns = numbersIn(child.map((r) => r.getValue(id)));
    return ns.length ? Math.min(...ns) : undefined;
  },
  max: (id, _leaf, child) => {
    const ns = numbersIn(child.map((r) => r.getValue(id)));
    return ns.length ? Math.max(...ns) : undefined;
  },
  extent: (id, _leaf, child) => {
    const ns = numbersIn(child.map((r) => r.getValue(id)));
    return ns.length ? [Math.min(...ns), Math.max(...ns)] : undefined;
  },
  mean: (id, leaf) => {
    const ns = numbersIn(leaf.map((r) => r.getValue(id)));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : undefined;
  },
  median: (id, leaf) => {
    const ns = numbersIn(leaf.map((r) => r.getValue(id))).sort((a, b) => a - b);
    if (!ns.length) return undefined;
    const mid = Math.floor(ns.length / 2);
    return ns.length % 2 ? ns[mid] : (ns[mid - 1]! + ns[mid]!) / 2;
  },
  unique: (id, leaf) => [...new Set(leaf.map((r) => r.getValue(id)))],
  uniqueCount: (id, leaf) => new Set(leaf.map((r) => r.getValue(id))).size,
  count: (_id, leaf) => leaf.length,
};

/** The aggregation a column uses: its own, else a sum for numbers (none for text). */
export function aggregationFnOf<T>(column: ModelColumn<T>, firstLeaf: TableRow<T> | undefined): AggregationFn<T> | undefined {
  const fn = column.def.aggregationFn ?? "auto";
  if (typeof fn === "function") return fn;
  const builtIns = AGGREGATION_FNS as unknown as Record<string, AggregationFn<T>>;
  if (fn !== "auto") return builtIns[fn];
  const v = firstLeaf?.getValue(column.id);
  if (typeof v === "number") return builtIns["sum"];
  if (v instanceof Date) return builtIns["extent"];
  return undefined;
}

/**
 * Rows nested under group rows, one level per grouped column. A group row's id
 * is `column:value` (under its parent's, joined with ">"), it counts its rows
 * as `subRows`, reads the grouped column as the group's value and every other
 * column through the column's aggregation over its leaf rows.
 */
export function groupRows<T>(
  model: RowModel<T>,
  grouping: GroupingState,
  columns: readonly ModelColumn<T>[],
  hooks: RowStateHooks<T> = NO_HOOKS as RowStateHooks<T>,
): RowModel<T> {
  const groupBy = grouping.filter((id) => columns.some((c) => c.id === id && c.accessor));
  if (groupBy.length === 0 || model.rows.length === 0) return model;
  const byId: Record<string, TableRow<T>> = {};
  const lookup = (id: string) => byId[id] ?? model.rowsById[id];
  const firstLeaf = model.flatRows[0];
  const aggregators = new Map(columns.map((c) => [c.id, aggregationFnOf(c, firstLeaf)] as const));
  const groupingValue = (row: TableRow<T>, columnId: string) => {
    const def = columns.find((c) => c.id === columnId)?.def;
    return def?.getGroupingValue ? def.getGroupingValue(row.original) : row.getValue(columnId);
  };

  const level = (rows: readonly TableRow<T>[], depth: number, parentId?: string): TableRow<T>[] => {
    if (depth >= groupBy.length) {
      return rows.map((r) => {
        const leaf = copyRow(r, { depth, parentId }) as RowImpl<T>;
        leaf._lookup = lookup;
        return leaf;
      });
    }
    const columnId = groupBy[depth]!;
    const buckets = new Map<string, TableRow<T>[]>();
    for (const r of rows) {
      const key = `${groupingValue(r, columnId)}`;
      const list = buckets.get(key);
      if (list) list.push(r);
      else buckets.set(key, [r]);
    }
    return [...buckets.entries()].map(([value, members], index) => {
      const id = parentId ? `${parentId}>${columnId}:${value}` : `${columnId}:${value}`;
      const subRows = level(members, depth + 1, id);
      const leafRows = members;
      const values = (row: TableRow<T>, col: string) => {
        if (groupBy.includes(col)) return members[0]?.getValue(col);
        return aggregators.get(col)?.(col, leafRows, subRows);
      };
      const row = makeRow({ id, index, original: members[0]!.original, depth, parentId, subRows }, values, lookup, hooks);
      row.groupingColumnId = columnId;
      row.groupingValue = value;
      row._groupLeaves = leafRows;
      byId[id] = row;
      return row;
    });
  };
  return modelOf(level(model.rows, 0));
}

/**
 * Columns in display order with grouped columns moved first, in grouping
 * order — the grouped column leads its group rows' chevron.
 */
export function groupedColumnOrder(ids: readonly string[], grouping: GroupingState): string[] {
  if (!grouping.length) return [...ids];
  const lead = grouping.filter((g) => ids.includes(g));
  return [...lead, ...ids.filter((id) => !lead.includes(id))];
}

/* -------------------------------------------------------------- expansion */

export function isRowExpanded(expanded: ExpandedState, id: string): boolean {
  return expanded === true || !!expanded[id];
}

/**
 * The expansion after toggling one row. Collapsing a row under "everything
 * expanded" turns `true` into the explicit list of every other row.
 */
export function toggleExpandedState(expanded: ExpandedState, id: string, value: boolean | undefined, allIds: readonly string[]): ExpandedState {
  const open = value ?? !isRowExpanded(expanded, id);
  if (expanded === true) {
    if (open) return true;
    const next: Record<string, boolean> = {};
    for (const other of allIds) if (other !== id) next[other] = true;
    return next;
  }
  if (open === !!expanded[id]) return expanded;
  const next = { ...expanded };
  if (open) next[id] = true;
  else delete next[id];
  return next;
}

/** The rows on screen: each row, then (when it is open) its children, depth-first. */
export function expandRows<T>(rows: readonly TableRow<T>[], expanded: ExpandedState): TableRow<T>[] {
  const out: TableRow<T>[] = [];
  const walk = (list: readonly TableRow<T>[]) => {
    for (const r of list) {
      out.push(r);
      if (r.subRows.length && isRowExpanded(expanded, r.id)) walk(r.subRows);
    }
  };
  walk(rows);
  return out;
}

/* ------------------------------------------------------------- pagination */

export function pageCountOf(rowCount: number, pageSize: number): number {
  return pageSize > 0 ? Math.ceil(rowCount / pageSize) : 0;
}

export function pageOf<T>(rows: readonly T[], pagination: PaginationState): T[] {
  const start = pagination.pageIndex * pagination.pageSize;
  return rows.slice(start, start + pagination.pageSize);
}

/** A page index inside 0 … pageCount - 1 (0 when there are no pages). */
export function clampPageIndex(index: number, pageCount: number): number {
  return Math.max(0, Math.min(index, Math.max(pageCount - 1, 0)));
}

/* -------------------------------------------------------------- selection */

/** How much of a row's subtree is selected: every row in it, some, or none. */
export function subRowSelection<T>(row: TableRow<T>, selection: RowSelectionState): "all" | "some" | false {
  if (!row.subRows.length) return false;
  let all = true;
  let some = false;
  for (const sub of row.subRows) {
    if (selection[sub.id]) some = true;
    else all = false;
    if (sub.subRows.length) {
      const inner = subRowSelection(sub, selection);
      if (inner === "all") some = true;
      else if (inner === "some") {
        some = true;
        all = false;
      } else all = false;
    }
  }
  return all ? "all" : some ? "some" : false;
}

/** Select or deselect a row, and (by default) its whole subtree. */
export function setRowSelected<T>(
  selection: RowSelectionState,
  row: TableRow<T>,
  value: boolean,
  opts: { selectChildren?: boolean; canSelect?: (row: TableRow<T>) => boolean; multi?: boolean } = {},
): RowSelectionState {
  const canSelect = opts.canSelect ?? (() => true);
  const next: RowSelectionState = value && opts.multi === false ? {} : { ...selection };
  const apply = (r: TableRow<T>, children: boolean) => {
    if (value && canSelect(r)) next[r.id] = true;
    else if (!value) delete next[r.id];
    if (children) for (const sub of r.subRows) apply(sub, true);
  };
  apply(row, opts.selectChildren ?? true);
  return next;
}

/** Every selectable row in `flatRows` selected (and there is at least one). */
export function allRowsSelected<T>(flatRows: readonly TableRow<T>[], selection: RowSelectionState, canSelect: (row: TableRow<T>) => boolean = () => true): boolean {
  const selectable = flatRows.filter(canSelect);
  return selectable.length > 0 && Object.keys(selection).length > 0 && selectable.every((r) => selection[r.id]);
}

/** Some, but not all, of `flatRows` selected. */
export function someRowsSelected<T>(flatRows: readonly TableRow<T>[], selection: RowSelectionState): boolean {
  const n = flatRows.filter((r) => selection[r.id]).length;
  return n > 0 && n < flatRows.length;
}

/** Select or deselect every row in `rows` (and their subtrees); other selections are kept. */
export function setRowsSelected<T>(
  selection: RowSelectionState,
  rows: readonly TableRow<T>[],
  value: boolean,
  canSelect: (row: TableRow<T>) => boolean = () => true,
): RowSelectionState {
  let next = selection;
  for (const r of rows) next = setRowSelected(next, r, value, { canSelect });
  return next === selection ? { ...selection } : next;
}

/** The selected rows of a model, depth-first. */
export function selectedRows<T>(model: RowModel<T>, selection: RowSelectionState): TableRow<T>[] {
  return model.flatRows.filter((r) => selection[r.id]);
}

/* ----------------------------------------------------------- column pins */

export function pinColumn(state: ColumnPinningState, id: string, side: "left" | "right" | false): { left: string[]; right: string[] } {
  const left = (state.left ?? []).filter((c) => c !== id);
  const right = (state.right ?? []).filter((c) => c !== id);
  if (side === "left") left.push(id);
  if (side === "right") right.unshift(id);
  return { left, right };
}

export function columnPinSide(state: ColumnPinningState, id: string): "left" | "right" | false {
  if (state.left?.includes(id)) return "left";
  if (state.right?.includes(id)) return "right";
  return false;
}

/**
 * Sticky offsets of pinned columns: a left-pinned column's distance from the
 * start edge (the widths of the pinned columns before it) and a right-pinned
 * column's from the end edge (those after it).
 */
export function pinOffsets(left: readonly string[], right: readonly string[], sizeOf: (id: string) => number): { start: Record<string, number>; after: Record<string, number> } {
  const start: Record<string, number> = {};
  const after: Record<string, number> = {};
  let s = 0;
  for (const id of left) {
    start[id] = s;
    s += sizeOf(id);
  }
  let a = 0;
  for (let i = right.length - 1; i >= 0; i--) {
    after[right[i]!] = a;
    a += sizeOf(right[i]!);
  }
  return { start, after };
}

/* ------------------------------------------------------------- the table */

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
  getToggleSortingHandler(): (event?: { shiftKey?: boolean }) => void;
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
 * Memoise on the identity of what a value is computed from, the way a
 * spreadsheet recalculates only cells whose inputs changed.
 */
function memo<A extends readonly unknown[], R>(deps: () => A, compute: (args: A) => R): () => R {
  let last: A | undefined;
  let value: R;
  return () => {
    const next = deps();
    if (!last || next.length !== last.length || next.some((d, i) => !Object.is(d, last![i]))) {
      last = next;
      value = compute(next);
    }
    return value;
  };
}

/**
 * The table: row models and columns derived from the binding's options and
 * store, each stage memoised. The binding reads it through getters (inside
 * its own reactive scope), and writes only through the store.
 */
export function createTable<T, D extends ColumnDefCore<T> = ColumnDefCore<T>>(
  getOptions: () => TableOptions<T, D>,
  store: TableStore,
): TableApi<T, D> {
  const o = getOptions;
  const st = () => store.getState();
  const set = <K extends keyof TableState>(key: K, u: Updater<TableState[K]>) => store.setState(key, applyUpdater(u, st()[key]));

  const model = memo(() => [o().columns] as const, ([defs]) => modelColumns(defs as readonly ColumnDefCore<T>[]));
  const columnById = (id: string) => model().find((c) => c.id === id);

  let api!: TableApi<T, D>;

  const canSelectRow = (row: TableRow<T>) => {
    const e = o().enableRowSelection;
    return typeof e === "function" ? e(row) : !!e;
  };
  const hooks: RowStateHooks<T> = {
    isSelected: (row) => !!st().rowSelection[row.id],
    canSelect: canSelectRow,
    selection: () => st().rowSelection,
    toggleSelected: (row, value, opts) => {
      const sel = st().rowSelection;
      const on = value ?? !sel[row.id];
      set(
        "rowSelection",
        setRowSelected(sel, row, on, {
          selectChildren: (opts?.selectChildren ?? true) && (o().enableSubRowSelection ?? true),
          canSelect: canSelectRow,
          multi: o().enableMultiRowSelection,
        }),
      );
    },
    isExpanded: (row) => isRowExpanded(st().expanded, row.id),
    canExpand: (row) => o().getRowCanExpand?.(row) ?? ((o().enableExpanding ?? true) && row.subRows.length > 0),
    toggleExpanded: (row, value) =>
      set("expanded", toggleExpandedState(st().expanded, row.id, value, Object.keys(api.getRowModel().rowsById))),
    pinned: (row) => {
      const p = st().rowPinning;
      return p.top?.includes(row.id) ? "top" : p.bottom?.includes(row.id) ? "bottom" : false;
    },
    pin: (row, side) => {
      const p = st().rowPinning;
      const top = (p.top ?? []).filter((id) => id !== row.id);
      const bottom = (p.bottom ?? []).filter((id) => id !== row.id);
      if (side === "top") top.push(row.id);
      if (side === "bottom") bottom.unshift(row.id);
      set("rowPinning", { top, bottom });
    },
  };

  const core = memo(
    () => [o().data, model(), o().getRowId, o().getSubRows] as const,
    ([data, columns, getRowId, getSubRows]) => buildRows(data, { columns, getRowId, getSubRows, hooks }),
  );
  const filtered = memo(
    () => [core(), st().columnFilters, st().globalFilter, o().manualFiltering, o().enableColumnFilters, o().enableGlobalFilter, o().filterFromLeafRows] as const,
    ([m, filters, search, manual, colOn, globalOn, fromLeaf]) =>
      manual
        ? m
        : filterRows(m, {
            columns: model(),
            columnFilters: colOn === false ? [] : filters,
            globalFilter: globalOn === false ? "" : search,
            filterFnFor: (c) => o().filterFnFor?.(c) ?? resolveFilterFn(c, m.flatRows[0]),
            fromLeafRows: fromLeaf,
          }),
  );
  const grouped = memo(
    () => [filtered(), st().grouping, o().enableGrouping] as const,
    ([m, grouping, on]) => (on ? groupRows(m, grouping, model(), hooks) : m),
  );
  const sorted = memo(
    () => [grouped(), st().sorting, o().manualSorting, o().enableSorting] as const,
    ([m, sorting, manual, on]) => (manual || on === false ? m : sortRows(m, sorting, model())),
  );
  const paginateExpanded = () => o().paginateExpandedRows ?? true;
  const expanded = memo(
    () => [sorted(), st().expanded, paginateExpanded()] as const,
    ([m, exp, flat]) => {
      if (!flat) return m;
      const rows = expandRows(m.rows, exp);
      return { rows, flatRows: m.flatRows, rowsById: m.rowsById };
    },
  );
  const paged = memo(
    () => [expanded(), st().pagination, o().manualPagination, o().enablePagination, st().expanded, paginateExpanded()] as const,
    ([m, pg, manual, on, exp, flat]) => {
      if (manual || !on) return flat ? m : { ...m, rows: expandRows(m.rows, exp) };
      const page = pageOf(m.rows, pg);
      return { rows: flat ? page : expandRows(page, exp), flatRows: m.flatRows, rowsById: m.rowsById };
    },
  );
  const selected = memo(
    () => [core(), st().rowSelection] as const,
    ([m, sel]) => {
      const rows = selectedRows(m, sel);
      const rowsById: Record<string, TableRow<T>> = {};
      for (const r of rows) rowsById[r.id] = r;
      return { rows, flatRows: rows, rowsById };
    },
  );

  /* columns */
  const isVisible = (id: string) => st().columnVisibility[id] !== false;
  const leafIds = memo(
    () => [model(), st().columnOrder, st().grouping, o().enableGrouping, o().groupedColumnsFirst] as const,
    ([cols, order, grouping, groupOn, groupFirst]) => {
      const ordered = orderIds(cols.map((c) => c.id), order);
      return groupOn && groupFirst !== false ? groupedColumnOrder(ordered, grouping) : ordered;
    },
  );
  const layout = memo(
    () => [leafIds(), st().columnVisibility, st().columnPinning, o().enableColumnPinning] as const,
    ([ids, vis, pinning, on]) => {
      const visible = ids.filter((id) => vis[id] !== false);
      if (!on) return { left: [] as string[], center: visible, right: [] as string[] };
      const pick = (list: readonly string[] = []) => list.filter((id, i) => visible.includes(id) && list.indexOf(id) === i);
      const left = pick(pinning.left);
      const right = pick(pinning.right).filter((id) => !left.includes(id));
      const pinned = new Set([...left, ...right]);
      return { left, center: visible.filter((id) => !pinned.has(id)), right };
    },
  );
  const sizeOf = (id: string) => {
    const c = columnById(id);
    return c ? columnSize(c.def, id, st().columnSizing) : DEFAULT_COLUMN_SIZE;
  };
  const groupOf = (id: string): "left" | "center" | "right" => {
    const l = layout();
    return l.left.includes(id) ? "left" : l.right.includes(id) ? "right" : "center";
  };
  const idsIn = (position: "left" | "center" | "right" | undefined) => {
    const l = layout();
    return position ? l[position] : [...l.left, ...l.center, ...l.right];
  };

  const columnApi = memo(
    () => [model()] as const,
    ([cols]) => {
      const out = new Map<string, TableColumn<T, D>>();
      for (const mc of cols) {
        const def = mc.def as D;
        const id = mc.id;
        const sortIndex = () => st().sorting.findIndex((s) => s.id === id);
        const column: TableColumn<T, D> = {
          id,
          columnDef: def,
          accessorFn: mc.accessor,
          getIsSorted: () => {
            const s = st().sorting.find((x) => x.id === id);
            return s ? (s.desc ? "desc" : "asc") : false;
          },
          getSortIndex: sortIndex,
          getCanSort: () => !!mc.accessor && (def.enableSorting ?? true) && (o().enableSorting ?? true),
          getCanMultiSort: () => (def.enableMultiSort ?? true) && !!o().enableMultiSort,
          getFirstSortDir: () => (firstSortDesc(mc, filtered().flatRows[0]) ? "desc" : "asc"),
          getNextSortingOrder: () => {
            const cur = column.getIsSorted();
            const first = column.getFirstSortDir();
            if (!cur) return first;
            if (cur !== first && (o().enableSortingRemoval ?? true)) return false;
            return cur === "desc" ? "asc" : "desc";
          },
          toggleSorting: (desc, multi) =>
            set(
              "sorting",
              nextSorting(st().sorting, id, {
                multi: multi && column.getCanMultiSort(),
                firstDesc: column.getFirstSortDir() === "desc",
                enableRemoval: o().enableSortingRemoval,
                desc,
              }),
            ),
          clearSorting: () => set("sorting", st().sorting.filter((s) => s.id !== id)),
          getToggleSortingHandler: () => (event) => {
            if (!column.getCanSort()) return;
            column.toggleSorting(undefined, !!event?.shiftKey);
          },
          getIsVisible: () => isVisible(id),
          getCanHide: () => (def.enableHiding ?? true) && (o().enableHiding ?? true),
          toggleVisibility: (value) => {
            if (!column.getCanHide()) return;
            set("columnVisibility", { ...st().columnVisibility, [id]: value ?? !isVisible(id) });
          },
          getIsPinned: () => columnPinSide(st().columnPinning, id),
          getCanPin: () => (def.enablePinning ?? true) && (o().enableColumnPinning ?? true),
          pin: (side) => set("columnPinning", pinColumn(st().columnPinning, id, side)),
          getIsFirstColumn: (position) => idsIn(position)[0] === id,
          getIsLastColumn: (position) => {
            const ids = idsIn(position);
            return ids[ids.length - 1] === id;
          },
          getSize: () => sizeOf(id),
          getStart: (position) => {
            const ids = idsIn(position ?? groupOf(id));
            let s = 0;
            for (const other of ids) {
              if (other === id) break;
              s += sizeOf(other);
            }
            return s;
          },
          getAfter: (position) => {
            const ids = idsIn(position ?? groupOf(id));
            let s = 0;
            for (let i = ids.length - 1; i >= 0 && ids[i] !== id; i--) s += sizeOf(ids[i]!);
            return s;
          },
          getCanResize: () => (def.enableResizing ?? true) && (o().enableColumnResizing ?? false),
          getIsResizing: () => store.resizing?.() === id,
          resetSize: () => {
            const next = { ...st().columnSizing };
            delete next[id];
            set("columnSizing", next);
          },
          getCanFilter: () => !!mc.accessor && (def.enableColumnFilter ?? true) && (o().enableColumnFilters ?? true),
          getCanGlobalFilter: () => canGlobalFilter(mc, core().flatRows[0]),
          getFilterValue: () => st().columnFilters.find((f) => f.id === id)?.value,
          setFilterValue: (u) => {
            const old = st().columnFilters;
            const value = applyUpdater(u, old.find((f) => f.id === id)?.value);
            const fn = o().filterFnFor?.(mc) ?? resolveFilterFn(mc, core().flatRows[0]);
            const rest = old.filter((f) => f.id !== id);
            if (filterValueIsEmpty(fn, value)) set("columnFilters", rest);
            else {
              const at = old.findIndex((f) => f.id === id);
              const next = [...old];
              if (at >= 0) next[at] = { id, value };
              else next.push({ id, value });
              set("columnFilters", next);
            }
          },
          getIsFiltered: () => st().columnFilters.some((f) => f.id === id),
          getCanGroup: () => !!mc.accessor && (def.enableGrouping ?? true) && !!o().enableGrouping,
          getIsGrouped: () => st().grouping.includes(id),
          getGroupedIndex: () => st().grouping.indexOf(id),
          toggleGrouping: () => {
            const g = st().grouping;
            set("grouping", g.includes(id) ? g.filter((x) => x !== id) : [...g, id]);
          },
          getAggregationFn: () => aggregationFnOf(mc, core().flatRows[0]),
        };
        out.set(id, column);
      }
      return out;
    },
  );
  const leafColumns = memo(() => [columnApi(), leafIds()] as const, ([map, ids]) => ids.map((id) => map.get(id)!));
  const visibleColumns = memo(() => [columnApi(), layout()] as const, ([map, l]) => ({
    left: l.left.map((id) => map.get(id)!),
    center: l.center.map((id) => map.get(id)!),
    right: l.right.map((id) => map.get(id)!),
    all: [...l.left, ...l.center, ...l.right].map((id) => map.get(id)!),
  }));

  const pageCount = () => {
    if (o().manualPagination) return o().pageCount ?? -1;
    const pg = st().pagination;
    return pageCountOf(expanded().rows.length, pg.pageSize);
  };
  const setPagination = (u: Updater<PaginationState>) => set("pagination", applyUpdater(u, st().pagination));

  api = {
    options: o,
    getState: st,
    getAllLeafColumns: () => leafColumns(),
    getAllColumns: () => leafColumns(),
    getVisibleLeafColumns: () => visibleColumns().all,
    getLeftVisibleLeafColumns: () => visibleColumns().left,
    getCenterVisibleLeafColumns: () => visibleColumns().center,
    getRightVisibleLeafColumns: () => visibleColumns().right,
    getColumn: (id) => columnApi().get(id),
    getCoreRowModel: core,
    getPreFilteredRowModel: core,
    getFilteredRowModel: filtered,
    getGroupedRowModel: grouped,
    getSortedRowModel: sorted,
    getExpandedRowModel: expanded,
    getPrePaginationRowModel: expanded,
    getRowModel: paged,
    getSelectedRowModel: selected,
    getRow: (id, searchAll) => {
      const row = (searchAll ? undefined : paged().rowsById[id]) ?? grouped().rowsById[id] ?? core().rowsById[id];
      if (!row) throw new Error(`[table-model] no row with id "${id}"`);
      return row;
    },
    getTopRows: () => pinnedRowOrder(api, "top"),
    getBottomRows: () => pinnedRowOrder(api, "bottom"),
    getCenterRows: () => {
      const p = st().rowPinning;
      const pinned = new Set([...(p.top ?? []), ...(p.bottom ?? [])]);
      return paged().rows.filter((r) => !pinned.has(r.id));
    },
    setSorting: (u) => set("sorting", u),
    resetSorting: () => set("sorting", []),
    setColumnFilters: (u) => set("columnFilters", u),
    resetColumnFilters: () => set("columnFilters", []),
    setGlobalFilter: (u) => set("globalFilter", u),
    setRowSelection: (u) => set("rowSelection", u),
    resetRowSelection: () => set("rowSelection", {}),
    getIsAllRowsSelected: () => allRowsSelected(filtered().flatRows, st().rowSelection, canSelectRow),
    getIsSomeRowsSelected: () => {
      const n = Object.keys(st().rowSelection).filter((k) => st().rowSelection[k]).length;
      return n > 0 && n < filtered().flatRows.length;
    },
    getIsAllPageRowsSelected: () => {
      const rows = flattenRows(paged().rows).filter(canSelectRow);
      return rows.length > 0 && rows.every((r) => st().rowSelection[r.id]);
    },
    getIsSomePageRowsSelected: () =>
      !api.getIsAllPageRowsSelected() && flattenRows(paged().rows).some((r) => st().rowSelection[r.id]),
    toggleAllRowsSelected: (value) => {
      const on = value ?? !api.getIsAllRowsSelected();
      const next = { ...st().rowSelection };
      for (const r of filtered().flatRows) {
        if (!canSelectRow(r)) continue;
        if (on) next[r.id] = true;
        else delete next[r.id];
      }
      set("rowSelection", next);
    },
    toggleAllPageRowsSelected: (value) => {
      const on = value ?? !api.getIsAllPageRowsSelected();
      set("rowSelection", setRowsSelected(st().rowSelection, paged().rows, on, canSelectRow));
    },
    setExpanded: (u) => set("expanded", u),
    getIsAllRowsExpanded: () => {
      const e = st().expanded;
      if (e === true) return true;
      if (!Object.keys(e).length) return false;
      // Every row, leaves included: opening each parent by hand is not "all".
      return core().flatRows.every((r) => e[r.id]);
    },
    getIsSomeRowsExpanded: () => {
      const e = st().expanded;
      return e === true || Object.values(e).some(Boolean);
    },
    toggleAllRowsExpanded: (value) => set("expanded", (value ?? !api.getIsAllRowsExpanded()) ? true : {}),
    setGrouping: (u) => set("grouping", u),
    setColumnVisibility: (u) => set("columnVisibility", u),
    setColumnOrder: (u) => set("columnOrder", u),
    setColumnPinning: (u) => set("columnPinning", u),
    setRowPinning: (u) => set("rowPinning", u),
    setColumnSizing: (u) => set("columnSizing", u),
    setPagination,
    setPageIndex: (u) =>
      setPagination((p) => {
        const want = applyUpdater(u, p.pageIndex);
        const count = pageCount();
        return { ...p, pageIndex: count < 0 ? Math.max(0, want) : clampPageIndex(want, count) };
      }),
    setPageSize: (u) =>
      setPagination((p) => {
        const size = Math.max(1, applyUpdater(u, p.pageSize));
        // Keep the first row on screen in view: the page that now holds it.
        const firstRow = p.pageIndex * p.pageSize;
        return { pageSize: size, pageIndex: Math.floor(firstRow / size) };
      }),
    getPageCount: pageCount,
    getCanPreviousPage: () => st().pagination.pageIndex > 0,
    getCanNextPage: () => {
      const count = pageCount();
      if (count === -1) return true;
      return st().pagination.pageIndex < count - 1;
    },
    previousPage: () => api.setPageIndex((i) => i - 1),
    nextPage: () => api.setPageIndex((i) => i + 1),
    firstPage: () => api.setPageIndex(0),
    lastPage: () => api.setPageIndex(pageCount() - 1),
  };
  return api;
}

/** Ids `order` names first (those that exist), then the rest in definition order. */
function orderIds(ids: readonly string[], order: readonly string[]): string[] {
  const known = new Set(ids);
  const first = order.filter((id, i) => known.has(id) && order.indexOf(id) === i);
  const listed = new Set(first);
  return [...first, ...ids.filter((id) => !listed.has(id))];
}

/**
 * Pinned rows, top or bottom, in pin order: found among every row (a filter or
 * the page does not unpin a row), and shown only while their parents are open.
 */
function pinnedRowOrder<T>(api: TableApi<T, ColumnDefCore<T>> | TableApi<T, never>, side: "top" | "bottom"): TableRow<T>[] {
  const ids = api.getState().rowPinning[side] ?? [];
  const out: TableRow<T>[] = [];
  for (const id of ids) {
    let row: TableRow<T> | undefined;
    try {
      row = (api as TableApi<T>).getRow(id, true);
    } catch {
      continue;
    }
    if (row.getIsAllParentsExpanded()) out.push(row);
  }
  return out;
}

/** The state a table starts from. */
export function initialTableState(partial: Partial<TableState> = {}): TableState {
  return {
    sorting: [],
    columnFilters: [],
    globalFilter: "",
    rowSelection: {},
    expanded: {},
    grouping: [],
    columnVisibility: {},
    columnOrder: [],
    columnPinning: { left: [], right: [] },
    rowPinning: { top: [], bottom: [] },
    columnSizing: {},
    pagination: { pageIndex: 0, pageSize: 10 },
    ...partial,
  };
}

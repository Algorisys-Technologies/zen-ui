import { createSignal, type Accessor } from "solid-js";
import type { Cell, Row } from "@tanstack/solid-table";

/**
 * One lasting object per row id, so an edited row keeps its <tr>.
 *
 * TanStack builds new Row objects whenever `data` changes, and <For> keys by
 * object. core's row-reuse keeps the rows that did not change; the row that
 * did still got a new object, so its <tr> and every cell in it were unmounted
 * and mounted again (measured: an edit kept 5 of 6 rows; it now keeps all 6,
 * and the edited row's unchanged cells). Keyboard focus survived that only
 * because the table re-focuses a remounted row.
 *
 * The object returned for an id is a proxy whose every property reads the
 * latest Row from a signal. Reads inside the row's bindings (`row.getIsSelected()`,
 * `rowClassName(row)`, `row.getVisibleCells()`) are tracked, so they follow
 * the new Row while the DOM stays. TanStack's row methods are closures over
 * their own row, not `this`, so calling them through the proxy is the same as
 * calling them on the latest Row.
 *
 * A row gets a fresh object (and fresh DOM, as before) when it is or becomes
 * a group row, or its sub-row count changes: group rows carry aggregates the
 * engine caches, and core's row-reuse never keeps them either.
 */
export function createStableRows<TData>(): (rows: readonly Row<TData>[]) => Row<TData>[] {
  type Entry = { proxy: Row<TData>; current: Row<TData>; set: (r: Row<TData>) => void };
  let byId = new Map<string, Entry>();

  const make = (row: Row<TData>): Entry => {
    const [latest, set] = createSignal(row, { equals: false });
    const target = {} as Row<TData>;
    const proxy = new Proxy(target, {
      get: (_t, key) => Reflect.get(latest() as object, key),
      has: (_t, key) => key in (latest() as object),
      ownKeys: () => Reflect.ownKeys(latest() as object),
      getOwnPropertyDescriptor: (_t, key) => {
        const d = Reflect.getOwnPropertyDescriptor(latest() as object, key);
        return d && { ...d, configurable: true };
      },
    });
    return { proxy, current: row, set };
  };

  const structural = (a: Row<TData>, b: Row<TData>) =>
    a.getIsGrouped() || b.getIsGrouped() || a.subRows.length !== b.subRows.length;

  return (rows) => {
    const next = new Map<string, Entry>();
    const out = rows.map((row) => {
      // A duplicate id gets its own object; one object must never appear twice.
      if (next.has(row.id) || row.getIsGrouped()) return row;
      let entry = byId.get(row.id);
      if (!entry || structural(entry.current, row)) entry = make(row);
      else if (entry.current !== row) {
        entry.current = row;
        entry.set(row);
      }
      next.set(row.id, entry);
      return entry.proxy;
    });
    byId = next;
    return out;
  };
}

/**
 * A row's visible cells, keeping the previous Cell (and its DOM) where the new
 * one would draw the same thing.
 *
 * That is known only for a cell drawn by TanStack's default renderer, which
 * shows its value and nothing else: it is kept while its value is unchanged. A
 * custom `cell` renderer can read any field of the row, so its cell is drawn
 * again whenever the row changes; so is a cell whose `meta.editable` is a
 * function of the row, which EditableCell asks with the cell's own row. Group,
 * aggregated and placeholder cells are never kept.
 */
export function keepCells<TData>(
  cells: Accessor<Cell<TData, unknown>[]>,
  defaultRenderer: () => unknown,
): (prev: Cell<TData, unknown>[] | undefined) => Cell<TData, unknown>[] {
  const plain = (c: Cell<TData, unknown>) => !c.getIsGrouped() && !c.getIsAggregated() && !c.getIsPlaceholder();
  return (prev) => {
    const next = cells();
    if (!prev) return next;
    const old = new Map(prev.map((c) => [c.column.id, c]));
    return next.map((c) => {
      const p = old.get(c.column.id);
      if (!p || p === c) return c;
      const keep =
        p.column === c.column &&
        c.column.columnDef.cell === defaultRenderer() &&
        typeof (c.column.columnDef.meta as { editable?: unknown } | undefined)?.editable !== "function" &&
        plain(p) &&
        plain(c) &&
        Object.is(p.getValue(), c.getValue());
      return keep ? p : c;
    });
  };
}

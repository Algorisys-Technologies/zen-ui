/**
 * Row reuse — keep a table row's object across a data change when the row
 * did not change, so a renderer keyed by object redraws only the rows that did.
 *
 *   bun run check:row-reuse
 *
 * The table engine builds every row afresh whenever `data` is a new array, so
 * a one-cell edit hands the renderer all-new rows: Solid's <For> unmounts and
 * remounts every visible row, and React re-renders all of them. A row is
 * reused when its id, its source object, its sub-row count and every cell
 * value are the same as last time. The values are compared as well as the
 * object because a record edited in place keeps its identity (Solid's
 * `reconcile` does exactly that).
 *
 * Group rows are never reused: their values are aggregates over other rows,
 * and the engine owns how those are cached.
 */
/** The slice of a table row this needs; TanStack's `Row` satisfies it. */
export interface ReusableRow {
    id: string;
    original: unknown;
    subRows: readonly unknown[];
    getIsGrouped(): boolean;
    getAllCells(): readonly {
        getValue(): unknown;
    }[];
}
/**
 * A function that maps each new list of rows to the same list with unchanged
 * rows swapped for their previous objects. It remembers only the last list,
 * so a removed row is not held.
 */
export declare function createRowReuser<R extends ReusableRow>(): (rows: readonly R[]) => R[];

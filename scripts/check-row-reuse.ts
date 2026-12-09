/**
 * Row reuse contract.
 *
 *   bun run check:row-reuse
 *
 * A table engine builds every row object afresh when `data` changes, and a
 * renderer that keys rows by object (Solid's <For>, React.memo) then redraws
 * every visible row for a one-cell edit. `createRowReuser` hands back the
 * PREVIOUS object for a row that has not changed — same id, same source
 * object, same cell values — so only the rows that did change are redrawn.
 *
 * Same source object is not enough on its own: a caller who edits a record in
 * place and passes a new array (Solid's `reconcile` does exactly this) keeps
 * the object and changes its values. The values are compared too.
 */
import { createRowReuser, type ReusableRow } from "../packages/core/src/row-reuse";

let f = 0;
const t = (got: unknown, want: unknown, name: string) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(68)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};

type Rec = { id: string; name: string; qty: number; kids?: Rec[] };
let built = 0;
/** What an engine does on every data change: new row objects for everything. */
const model = (data: Rec[], opts: { grouped?: string[]; cols?: (keyof Rec)[] } = {}): (ReusableRow & { n: number })[] =>
  data.map((r) => {
    const n = ++built;
    const cols = opts.cols ?? ["name", "qty"];
    // Read once, as the engine caches a row's values when it builds the row:
    // the OLD row still shows the old value after an in-place edit.
    const values = cols.map((c) => r[c]);
    return {
      n,
      id: r.id,
      original: r,
      subRows: r.kids ?? [],
      getIsGrouped: () => !!opts.grouped?.includes(r.id),
      getAllCells: () => values.map((v) => ({ getValue: () => v })),
    };
  });
const ns = (rows: { n: number }[]) => rows.map((r) => r.n);

const a = { id: "a", name: "Ada", qty: 1 };
const b = { id: "b", name: "Bo", qty: 2 };
const c = { id: "c", name: "Cy", qty: 3 };

console.log("\nunchanged rows keep their object");
{
  built = 0;
  const reuse = createRowReuser<ReturnType<typeof model>[number]>();
  const first = reuse(model([a, b, c]));
  t(ns(first), [1, 2, 3], "first call: the rows as given");
  const b2 = { ...b, qty: 20 };
  const second = reuse(model([a, b2, c]));
  t(ns(second), [1, 5, 3], "one row edited: only it is new; the other two are the SAME objects");
  t([second[0] === first[0], second[2] === first[2]], [true, true], "identity, not just equality");
  t(ns(reuse(model([c, a, b2]))), [3, 1, 5], "reordered: every row kept, in the new order");
  t(ns(reuse(model([c, b2]))), [3, 5], "a row removed: the rest kept");
  t(ns(reuse(model([c, b2, a]))), [3, 5, 14], "a removed row that comes back is new (nothing is held for it)");
}

console.log("\nwhat counts as changed");
{
  built = 0;
  const reuse = createRowReuser<ReturnType<typeof model>[number]>();
  reuse(model([a, b]));
  const sameValues = { ...a };
  t(ns(reuse(model([sameValues, b]))), [3, 2], "a new source object, same values: new (a renderer may read other fields)");
  sameValues.qty = 99; // edited in place, then a new array
  t(ns(reuse(model([sameValues, b]))), [5, 2], "same object edited in place: new (its values differ)");
  t(ns(reuse(model([sameValues, b], { cols: ["name"] }))), [7, 8], "the columns changed: every row is new (cell count/values differ)");
}

console.log("\nrows it never reuses");
{
  built = 0;
  const reuse = createRowReuser<ReturnType<typeof model>[number]>();
  reuse(model([a, b], { grouped: ["a"] }));
  t(ns(reuse(model([a, b], { grouped: ["a"] }))), [3, 2], "a group row is always new (its values are aggregates of other rows)");
  const p = { id: "p", name: "P", qty: 1, kids: [a] };
  const before = reuse(model([p]));
  t(reuse(model([p]))[0] === before[0], true, "a parent with the same sub-rows is kept");
  p.kids = [a, b]; // a child added in place
  t(reuse(model([p]))[0] === before[0], false, "a row whose sub-rows changed in number is new");
}

console.log("\nids");
{
  built = 0;
  const reuse = createRowReuser<ReturnType<typeof model>[number]>();
  reuse(model([a, b]));
  const out = reuse(model([a, a]));
  t(ns(out), [1, 4], "a duplicate id: the first takes the old row, the second is new (never one object twice)");
  t(ns(reuse([])), [], "empty");
}

console.log(`\n${f === 0 ? "all passed" : `${f} FAILED`}`);
process.exit(f === 0 ? 0 : 1);

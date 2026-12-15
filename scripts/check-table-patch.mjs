/**
 * Vanilla DataTable's in-place data update (patchData), driven in a browser.
 *
 *   node scripts/check-table-patch.mjs
 *
 * An edit used to rebuild vanilla's whole <table>. patchData() now updates a
 * data-only change in place, and falls back to the rebuild for anything it
 * does not cover. check:table-dom proves the edited row is kept on the demo;
 * this covers what no demo shows: the totals footer, rowClassName and a
 * `cell` renderer following the row, a row object changed in place, a sorted
 * edit that moves the row (rebuilt, in the new order), a deleted row, and the
 * same array passed again (rebuilt: it may have been changed in place).
 * On the code before patchData, 4 of its 12 assertions fail (every "kept").
 *
 * It bundles a small page from vanilla's SOURCE with `bun build`, so it needs
 * no demo build; Chromium comes from Playwright. Not in `bun run check`, which
 * runs with no browser; ship:check runs it for vanilla and web-components.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { chromium } from "playwright";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ENTRY = `import { DataTable } from "__DATATABLE__";
type R = { id: string; name: string; qty: number; flag: boolean };
let data: R[] = Array.from({ length: 6 }, (_, i) => ({ id: \`r\${i}\`, name: \`N\${i}\`, qty: i + 1, flag: false }));
const table = DataTable<R>({
  data,
  columns: [
    { accessorKey: "name", header: "Name", meta: { editable: true } },
    { accessorKey: "qty", header: "Qty", meta: { editable: true, editVariant: "number", aggregate: "sum" } },
    { id: "badge", header: "Badge", accessorFn: (r) => r.name, cell: ({ row }) => (row.flag ? "FLAG" : "-") },
  ],
  getRowId: (r) => r.id,
  enableSorting: true,
  enableRowSelection: true,
  rowClassName: (r) => (r.flag ? "is-flagged" : "not-flagged"),
});
document.body.append(table.el);
(window as any).T = {
  table,
  set(fn: (r: R) => R) { data = data.map(fn); table.update({ data }); },
  replace(next: R[]) { data = next; table.update({ data }); },
  get data() { return data; },
};
`;
const dir = mkdtempSync(join(tmpdir(), "zen-table-patch-"));
const source = resolve("packages/vanilla/src/components/data-table/data-table.ts");
writeFileSync(join(dir, "entry.ts"), ENTRY.replace("__DATATABLE__", source));
const built = spawnSync("bun", ["build", join(dir, "entry.ts"), "--outfile", join(dir, "out.js"), "--target", "browser"], { stdio: "inherit" });
if (built.status !== 0) {
  console.error("bun build failed");
  process.exit(1);
}
const js = readFileSync(join(dir, "out.js"), "utf8");
rmSync(dir, { recursive: true, force: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.setContent("<!doctype html><html><body></body></html>");
await page.addScriptTag({ content: js, type: "module" });
await page.waitForFunction(() => window.T);
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${name} ${ok ? "" : JSON.stringify(got) + " want " + JSON.stringify(want)}`); };
const mark = () => page.evaluate(() => { const tb = document.querySelector("table"); tb.__p = 1; tb.querySelectorAll("tr, td").forEach((e) => (e.__p = 1)); });
const state = () => page.evaluate(() => {
  const tb = document.querySelector("table");
  const rows = [...tb.querySelectorAll("tbody tr")];
  return {
    tableKept: tb.__p === 1,
    rows: rows.map((r) => ({ kept: r.__p === 1, text: [...r.children].slice(1).map((c) => c.textContent.trim()), cls: r.classList.contains("is-flagged") ? "F" : r.classList.contains("not-flagged") ? "n" : "?", sel: r.getAttribute("data-state") })),
    foot: tb.querySelector("tfoot")?.textContent.trim(),
  };
});
await mark();
let s = await state();
t("start: 6 rows, total 21", [s.rows.length, s.foot], [6, "Total21"]);
// select row 2 via its checkbox
await page.locator("tbody tr").nth(2).getByRole("checkbox").click();
await mark();
// 1. a value edit: row kept, total redrawn, selection kept
await page.evaluate(() => T.set((r) => (r.id === "r2" ? { ...r, qty: 30 } : r)));
s = await state();
t("edit qty: table kept, all rows kept", [s.tableKept, s.rows.every((r) => r.kept)], [true, true]);
t("edit qty: shows 30, total 48, still selected", [s.rows[2].text[1], s.foot, s.rows[2].sel], ["30", "Total48", "selected"]);
// 2. rowClassName and a custom cell follow the row
await page.evaluate(() => T.set((r) => (r.id === "r1" ? { ...r, flag: true } : r)));
s = await state();
t("flag: row kept, class F, badge FLAG", [s.rows[1].kept, s.rows[1].cls, s.rows[1].text[2]], [true, "F", "FLAG"]);
t("flag: other rows keep class n", s.rows.filter((_, i) => i !== 1).map((r) => r.cls), ["n", "n", "n", "n", "n"]);
// 3. sorted by qty: an edit that reorders falls back to a rebuild, in the right order
await page.getByRole("button", { name: /Qty/ }).first().click();
await mark();
s = await state();
const before = s.rows.map((r) => r.text[0]);
await page.evaluate(() => T.set((r) => (r.id === "r0" ? { ...r, qty: 100 } : r)));
s = await state();
t("sorted edit that moves the row: order follows (rebuilt)", s.rows.map((r) => r.text[0]).at(-1), "N0");
console.log("   order before", before.join(","), "after", s.rows.map((r) => r.text[0]).join(","), "tableKept", s.tableKept);
// 4. sorted edit that does NOT move the row: in place
await mark();
await page.evaluate(() => T.set((r) => (r.id === "r0" ? { ...r, name: "N0x" } : r)));
s = await state();
t("sorted edit, same order: kept, shows N0x", [s.tableKept, s.rows.at(-1).kept, s.rows.at(-1).text[0]], [true, true, "N0x"]);
// 5. row removed: rebuild
await page.evaluate(() => T.replace(T.data.filter((r) => r.id !== "r3")));
s = await state();
t("delete a row: 5 rows, total follows", [s.rows.length, s.foot], [5, "Total" + String(30 + 2 + 100 + 5 + 6)]);
// 6. the same array again may have been changed in place: a full rebuild, as before
await mark();
await page.evaluate(() => { T.data[0].name = "Mut0"; T.table.update({ data: T.data }); });
s = await state();
t("same array, changed in place: rebuilt and shows it", [s.tableKept, s.rows.some((r) => r.text[0] === "Mut0")], [false, true]);
// 6b. a row object changed in place, passed in a NEW array: caught by the drawn values
await mark();
await page.evaluate(() => { const r = T.data.find((x) => x.id === "r4"); r.name = "N4m"; r.flag = true; T.replace([...T.data]); });
s = await state();
const r4 = s.rows.find((r) => r.text[0] === "N4m");
t("object changed in place, new array: kept, name N4m, class F, badge FLAG", [s.tableKept, r4?.kept, r4?.cls, r4?.text[2]], [true, true, "F", "FLAG"]);
// 7. a non-data change still rebuilds (sanity): emptyMessage
await page.evaluate(() => T.table.update({ data: T.data, rowClassName: () => "zz" }));
s = await state();
t("data + another prop: full rebuild", s.tableKept, false);
t("no page errors", errors, []);
console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall passed — ${n} assertions`);
await browser.close();
process.exit(bad ? 1 : 0);

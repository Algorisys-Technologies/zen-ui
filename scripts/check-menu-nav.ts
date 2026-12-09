/**
 * Menu navigation contract — typeahead and the submenu grace area.
 *
 *   bun run check:menu-nav
 *
 * The cases are Radix's behaviour (@radix-ui/react-menu `getNextMatch` and
 * `isPointInGraceArea`), so a hand-written menu finds the same item for the
 * same keys and keeps the same submenu open on the same pointer path.
 */
import { graceArea, pointInPolygon, typeaheadIndex } from "../packages/core/src/menu-nav";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(64)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};

const L = ["Profile", "Billing", "Settings", "Sign out", "Keyboard shortcuts", "support"];

console.log("typeahead");
t(typeaheadIndex(L, "s", -1), 2, "nothing focused: first match from the top");
t(typeaheadIndex(L, "s", 2), 3, "same letter again moves to the NEXT match");
t(typeaheadIndex(L, "s", 3), 5, "…and on, case-insensitively");
t(typeaheadIndex(L, "s", 5), 2, "…wrapping round to the first");
t(typeaheadIndex(L, "sss", 2), 3, "a held key (repeated char) cycles like one char");
t(typeaheadIndex(L, "si", 2), 3, "a longer search may match the current-or-later item");
t(typeaheadIndex(L, "se", 2), -1, "a multi-char search that matches the CURRENT item stays put");
t(typeaheadIndex(L, "bi", 4), 1, "multi-char search wraps from the current item");
t(typeaheadIndex(L, "x", 0), -1, "no match: stay put");
t(typeaheadIndex(L, "", 0), -1, "empty search: stay put");
t(typeaheadIndex([], "a", -1), -1, "no items");
t(typeaheadIndex(["Only"], "o", 0), -1, "the only match is current: stay put");
t(typeaheadIndex(["  Padded"], "p", -1), 0, "labels are trimmed");

console.log("grace area");
const sub = { top: 100, right: 400, bottom: 300, left: 250 };
const right = graceArea({ x: 240, y: 120 }, sub, "right");
t(right[0], { x: 235, y: 120 }, "exit point bleeds 5px back toward the trigger (right)");
t(pointInPolygon({ x: 245, y: 150 }, right), true, "diagonal toward the submenu: inside");
t(pointInPolygon({ x: 245, y: 60 }, right), false, "above the triangle: outside");
t(pointInPolygon({ x: 230, y: 120 }, right), false, "behind the exit point: outside");
t(pointInPolygon({ x: 300, y: 200 }, right), true, "within the submenu itself: inside");
const left = graceArea({ x: 410, y: 120 }, { top: 100, right: 400, bottom: 300, left: 250 }, "left");
t(left[0], { x: 415, y: 120 }, "exit point bleeds toward the trigger (left / RTL)");
t(pointInPolygon({ x: 405, y: 200 }, left), true, "RTL diagonal toward the submenu: inside");
t(pointInPolygon({ x: 420, y: 200 }, left), false, "RTL moving away: outside");

console.log(`\n${n - f}/${n} passed`);
if (n === 0 || f > 0) process.exit(1);

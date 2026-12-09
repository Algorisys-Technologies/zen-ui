/**
 * Menu navigation — the pure half of a Radix-style menu: typeahead matching
 * and the submenu "grace area" (the triangle the pointer may cross on its way
 * from a sub-trigger to its open submenu without the submenu closing).
 *
 *   bun run check:menu-nav
 *
 * Both reproduce @radix-ui/react-menu's rules, so a binding that hand-writes
 * its menu (Angular, which has no Radix) behaves the way React's does: the
 * same key finds the same item, and the same diagonal pointer path keeps the
 * same submenu open.
 */

export interface Point {
  x: number;
  y: number;
}

/**
 * The index typeahead moves to, or -1 to stay put.
 *
 * `labels` are the enabled items' text in DOM order; `current` is the
 * focused item's index (-1 when none). Matching is a case-insensitive prefix
 * of `search`, starting from the current item and wrapping. A one-character
 * search skips the current item, so pressing the same letter again moves to
 * the NEXT item starting with it; a search of one character repeated ("ppp")
 * is treated as that one character, so holding a key cycles too.
 */
export function typeaheadIndex(labels: readonly string[], search: string, current: number): number {
  if (!search || labels.length === 0) return -1;
  const repeated = search.length > 1 && Array.from(search).every((c) => c === search[0]);
  const needle = (repeated ? search[0] : search).toLowerCase();
  const start = Math.max(current, 0);
  const excludeCurrent = needle.length === 1;
  for (let k = 0; k < labels.length; k++) {
    const i = (start + k) % labels.length;
    if (excludeCurrent && i === current) continue;
    if (labels[i].trim().toLowerCase().startsWith(needle)) return i === current ? -1 : i;
  }
  return -1;
}

/** Ray casting; a point exactly on an edge may land either side, as in Radix. */
export function pointInPolygon(point: Point, polygon: readonly Point[]): boolean {
  const { x, y } = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export interface RectLike {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * The polygon from where the pointer left the sub-trigger to the far side of
 * the open submenu. `side` is the side the submenu sits on (physical). The
 * exit point is bled 5px back toward the trigger so a pointer leaving at the
 * very edge is still inside.
 */
export function graceArea(exit: Point, submenu: RectLike, side: "left" | "right"): Point[] {
  const right = side === "right";
  const bleed = right ? -5 : 5;
  const near = right ? submenu.left : submenu.right;
  const far = right ? submenu.right : submenu.left;
  return [
    { x: exit.x + bleed, y: exit.y },
    { x: near, y: submenu.top },
    { x: far, y: submenu.top },
    { x: far, y: submenu.bottom },
    { x: near, y: submenu.bottom },
  ];
}

/** How long a typeahead search accumulates characters, in ms (Radix). */
export const TYPEAHEAD_RESET_MS = 1000;
/** How long the grace area lasts after the pointer leaves a sub-trigger (Radix). */
export const SUBMENU_GRACE_MS = 300;
/** Hover delay before a sub-trigger opens its submenu (Radix). */
export const SUBMENU_OPEN_DELAY_MS = 100;

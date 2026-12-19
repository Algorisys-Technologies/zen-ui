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
export declare function typeaheadIndex(labels: readonly string[], search: string, current: number): number;
/** Ray casting; a point exactly on an edge may land either side, as in Radix. */
export declare function pointInPolygon(point: Point, polygon: readonly Point[]): boolean;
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
export declare function graceArea(exit: Point, submenu: RectLike, side: "left" | "right"): Point[];
/** How long a typeahead search accumulates characters, in ms (Radix). */
export declare const TYPEAHEAD_RESET_MS = 1000;
/** How long the grace area lasts after the pointer leaves a sub-trigger (Radix). */
export declare const SUBMENU_GRACE_MS = 300;
/** Hover delay before a sub-trigger opens its submenu (Radix). */
export declare const SUBMENU_OPEN_DELAY_MS = 100;

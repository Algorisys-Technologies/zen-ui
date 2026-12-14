/**
 * Spread onto the root element of every non-modal panel that is portalled to
 * <body>: a popover, a tooltip, a listbox.
 *
 * While a modal Kobalte Dialog (Dialog, AlertDialog, Sheet) is open, it sets
 * `aria-hidden="true"` on everything outside itself, and a MutationObserver
 * keeps doing that to every node added to <body> later. A panel opened from
 * inside the modal is portalled to <body> after it, so it was hidden too: the
 * user could open a Select inside a Sheet and a screen reader could not read
 * or reach a single option. Mouse and keyboard users saw nothing wrong.
 *
 * Kobalte's hide-outside leaves any node with `data-kb-top-layer`, and its
 * ancestors, visible. Its own modal menus do not need this (they run their own
 * hide-outside, which exempts them), so DropdownMenu and ContextMenu are fine.
 *
 * Measured in a browser inside a Sheet: Popover, Tooltip, Select, Combobox,
 * MultiCombobox, LookupField and TreeSelect were all hidden before this.
 */
export const TOP_LAYER = { "data-kb-top-layer": "" } as const;

type FocusHandler = (event: Event) => void;
/**
 * Focus restore for Radix dialog content, for dialogs opened without a
 * `<DialogTrigger>` (from state, a row action, a menu item). Radix returns
 * focus to its trigger ref on close, and with no trigger that is nothing, so
 * focus fell to `<body>` and a keyboard user started again from the top.
 *
 * It remembers what had focus when the dialog opened and returns there. It
 * stands aside when the caller's own handler prevents the default, when that
 * element has left the page (Radix's trigger fallback runs instead), and when
 * focus has already moved somewhere else (a non-modal dialog closed by a click
 * outside keeps the click's focus).
 */
export declare function useRestoreFocus(onOpenAutoFocus?: FocusHandler, onCloseAutoFocus?: FocusHandler): {
    onOpenAutoFocus: (event: Event) => void;
    onCloseAutoFocus: (event: Event) => void;
};
export {};
//# sourceMappingURL=restore-focus.d.ts.map
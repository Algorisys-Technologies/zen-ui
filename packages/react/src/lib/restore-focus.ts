import * as React from "react";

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
export function useRestoreFocus(onOpenAutoFocus?: FocusHandler, onCloseAutoFocus?: FocusHandler) {
  const opener = React.useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (event: Event) => {
      // Runs before Radix moves focus into the content.
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      const el = opener.current;
      opener.current = null;
      if (event.defaultPrevented || !el || !el.isConnected) return;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      event.preventDefault();
      el.focus();
    },
  };
}

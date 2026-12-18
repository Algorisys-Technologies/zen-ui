type FocusHandlers = {
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
};

/**
 * Focus restore for Kobalte dialog content, for dialogs opened without a
 * trigger (from state, a row action, a menu item). Kobalte returns focus to its
 * trigger ref on close, and with no trigger that is nothing, so focus fell to
 * `<body>` and a keyboard user started again from the top.
 *
 * It remembers what had focus when the dialog opened and returns there. It
 * stands aside when the caller's own handler prevents the default, when that
 * element has left the page, and when focus has already moved somewhere else
 * (a non-modal dialog closed by a click outside keeps the click's focus).
 *
 * `props` is read when the events fire, not when this is called, so a handler
 * the caller swaps later is the one that runs.
 */
export function restoreFocus(props: FocusHandlers): Required<FocusHandlers> {
  let opener: HTMLElement | null = null;
  return {
    onOpenAutoFocus: (event) => {
      // Fires before Kobalte moves focus into the content.
      const active = document.activeElement;
      opener = active instanceof HTMLElement && active !== document.body ? active : null;
      props.onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus: (event) => {
      // Kobalte can arrive with the event already prevented, so only a
      // prevent by the caller's own handler counts as the caller opting out.
      const before = event.defaultPrevented;
      props.onCloseAutoFocus?.(event);
      const el = opener;
      opener = null;
      if ((!before && event.defaultPrevented) || !el || !el.isConnected) return;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      event.preventDefault();
      el.focus();
    },
  };
}

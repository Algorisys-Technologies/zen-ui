/**
 * Hide everything except `keep` from assistive technology — the `aria-hidden`
 * package's `hideOthers`, which Radix applies while a modal menu (or
 * select/popover) is open, so a screen reader cannot wander into the page
 * behind it. Walks from `keep` up to <body>, marking every sibling on the way
 * `aria-hidden="true"`, and returns the undo.
 *
 * Left alone: anything already aria-hidden (so undo cannot unhide what the
 * page hid itself), live regions (an announcement must still be heard — CDK's
 * LiveAnnouncer lives at the body level), and script/style/template.
 */
export function hideOthers(keep: Element): () => void {
  const hidden: Element[] = [];
  let node: Element | null = keep;
  while (node && node !== document.body && node.parentElement) {
    const parent: Element = node.parentElement;
    for (const sib of Array.from(parent.children)) {
      if (sib === node || sib.hasAttribute("aria-hidden") || sib.hasAttribute("aria-live")) continue;
      if (sib.tagName === "SCRIPT" || sib.tagName === "STYLE" || sib.tagName === "TEMPLATE") continue;
      sib.setAttribute("aria-hidden", "true");
      hidden.push(sib);
    }
    node = parent;
  }
  return () => {
    for (const el of hidden) el.removeAttribute("aria-hidden");
  };
}

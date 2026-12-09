import { DestroyRef, type Signal, afterNextRender, inject, signal } from "@angular/core";

/**
 * Whether a content slot received anything — React's `startColumn != null`.
 *
 * Projection cannot tell a template whether a `<ng-content select>` matched,
 * and for most slots `empty:zen-hidden` on the wrapper is enough (PORTING.md).
 * It is not enough when the ANSWER feeds logic — FlexibleColumnLayout gives an
 * absent column's room to the others, ObjectPageLayout drops its title bar —
 * so this reads the wrapper's nodes once rendered and again whenever they
 * change (a slot filled by `@if` comes and goes). An `@if` leaves a comment
 * anchor behind, so only elements and non-blank text count.
 *
 * Call in an injection context; `el` returns the wrapper once it exists.
 */
export function projectedContent(el: () => HTMLElement | undefined): Signal<boolean> {
  const present = signal(false);
  let mo: MutationObserver | null = null;
  afterNextRender(() => {
    const node = el();
    if (!node) return;
    const read = () => present.set(hasContent(node));
    read();
    mo = new MutationObserver(read);
    mo.observe(node, { childList: true, characterData: true, subtree: true });
  });
  inject(DestroyRef).onDestroy(() => mo?.disconnect());
  return present.asReadonly();
}

function hasContent(node: HTMLElement): boolean {
  for (const c of Array.from(node.childNodes)) {
    if (c.nodeType === Node.ELEMENT_NODE) return true;
    if (c.nodeType === Node.TEXT_NODE && c.textContent?.trim()) return true;
  }
  return false;
}

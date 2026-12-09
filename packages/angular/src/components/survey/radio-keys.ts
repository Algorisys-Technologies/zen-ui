/**
 * Shared by the survey radiogroups (Rating, NPS, Likert): core's `arrowStep`,
 * which core exports only from its root entry — and the root would drag every
 * core module into this binding's one-module FESM. Same contract: `1` forward,
 * `-1` back, `0` not a horizontal arrow, against the element's EFFECTIVE
 * direction, so in RTL ArrowLeft is forward.
 */
export function arrowStep(key: string, el: Element): -1 | 0 | 1 {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return 0;
  const rtl = getComputedStyle(el).direction === "rtl";
  return key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : -1;
}

/**
 * React's survey groups move the CHECKED radio on an arrow key and leave focus
 * where it was (on a radio that is now tabindex=-1). Here focus follows the
 * selection, as WAI-ARIA's radio group asks, so a screen reader announces the
 * new answer. Called with the index the tab stop now belongs to.
 */
export function focusRadio(host: HTMLElement, index: number): void {
  host.querySelectorAll<HTMLElement>('[role="radio"]')[index]?.focus();
}

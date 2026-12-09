import { DestroyRef, ElementRef, inject } from "@angular/core";

/**
 * For a wrapper element whose `(click)` stands for the click of a button
 * inside it (FAB, SplitButton): swallow clicks that land on the WRAPPER
 * itself. A disabled zen button has `pointer-events: none`, so a click on it
 * lands on whatever is underneath — the wrapper — and the caller's `(click)`
 * would fire for a disabled button (measured on FAB and SplitButton).
 *
 * A CAPTURE listener on the element: at the target, capture listeners run
 * before bubble ones, so `stopImmediatePropagation` keeps the click from the
 * caller's `(click)` whatever order Angular registered listeners in (a host
 * listener did not: the caller's ran first, measured). Call in a constructor.
 */
export function swallowOwnClicks(): void {
  const el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  const swallow = (event: Event) => {
    if (event.target === el) event.stopImmediatePropagation();
  };
  el.addEventListener("click", swallow, true);
  inject(DestroyRef).onDestroy(() => el.removeEventListener("click", swallow, true));
}

import { effect, signal, type Signal } from "@angular/core";

/**
 * `Date.now()` as a signal, advancing every `ms` while `enabled()` — React's
 * `useState(Date.now) + setInterval` that the shop-floor components share.
 *
 * Keyed on `enabled` rather than decided once, so a component whose `now`
 * input comes or goes later starts or stops its own clock (React's
 * `[ticking]` effect dependency). Call in an injection context; the interval
 * stops with the component.
 */
export function injectClock(ms: number, enabled: () => boolean = () => true): Signal<number> {
  const now = signal(Date.now());
  effect((onCleanup) => {
    if (!enabled()) return;
    now.set(Date.now());
    const timer = setInterval(() => now.set(Date.now()), ms);
    onCleanup(() => clearInterval(timer));
  });
  return now.asReadonly();
}

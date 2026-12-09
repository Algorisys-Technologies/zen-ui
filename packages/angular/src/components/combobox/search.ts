import { type Signal, effect, signal, untracked } from "@angular/core";
import type { ComboboxOption } from "./combobox-list";

/**
 * The async half Combobox and MultiCombobox share (React duplicates it in
 * both): while the panel is open, every change of the query (and the opening
 * itself) calls `fetch` after `debounceMs`, and a response that is not the
 * latest is dropped. `loading` is true from the keystroke, not from when the
 * debounce fires — the list on screen is the previous query's until the answer
 * lands, and it should say so. A rejected search shows no results.
 *
 * Must be called in an injection context (it creates an effect). Internal.
 */
export function asyncSearch(opts: {
  fetch: Signal<((query: string) => Promise<ComboboxOption[]>) | undefined>;
  open: Signal<boolean>;
  query: Signal<string>;
  debounceMs: Signal<number>;
}) {
  const results = signal<ComboboxOption[]>([]);
  const loading = signal(false);
  let seq = 0;

  effect((onCleanup) => {
    const fetch = opts.fetch();
    if (typeof fetch !== "function" || !opts.open()) return;
    const query = opts.query();
    const mine = ++seq;
    let stale = false;
    untracked(() => loading.set(true));
    const settle = (list: ComboboxOption[]) => {
      if (stale || mine !== seq) return;
      results.set(list);
      loading.set(false);
    };
    const timer = setTimeout(() => {
      fetch(query).then(settle, () => settle([]));
    }, opts.debounceMs());
    onCleanup(() => {
      clearTimeout(timer);
      stale = true;
    });
  });

  return { results: results.asReadonly(), loading: loading.asReadonly() };
}

/**
 * What the list draws in async mode while a search is in flight: the PREVIOUS
 * query's results, narrowed by label and keywords — else typing "Sv" over the
 * starter list shows every row until the response. Same test as every binding.
 */
export function narrowWhileSearching(options: ComboboxOption[], searching: boolean, query: string): ComboboxOption[] {
  if (!searching) return options;
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter((o) => `${o.label} ${(o.keywords ?? []).join(" ")}`.toLowerCase().includes(q));
}

/** React's `style={{ width }}`: a number is px. */
export const widthCss = (w: number | string): string => (typeof w === "number" ? `${w}px` : w);

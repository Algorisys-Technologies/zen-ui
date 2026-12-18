import { For, Show, batch, createEffect, createMemo, createSignal, onCleanup, splitProps } from "solid-js";
import { Combobox as KCombobox } from "@kobalte/core/combobox";
import { cn } from "../../lib/cn";
import { TOP_LAYER } from "../../lib/top-layer";
import type { ComboboxOption } from "./combobox";
import { useLocale } from "../locale/locale";

/**
 * MultiCombobox — searchable multi-select built on Kobalte Combobox
 * with `multiple`. Selected values render as removable chips inside the
 * trigger.
 *
 *   const [picks, setPicks] = createSignal<string[]>([]);
 *   <MultiCombobox
 *     options={…}
 *     value={picks()}
 *     onValueChange={setPicks}
 *     placeholder="Pick some"
 *   />
 *
 * Async mode, as in Combobox: pass `onSearch` instead of `options`. Chips keep
 * their labels after the result page they came from has rotated away, and a
 * selection the current page does not contain is kept, not dropped.
 *
 *   <MultiCombobox onSearch={async (q) => (await fetch(…)).json()} debounceMs={250} />
 */

export type MultiComboboxProps = {
  options?: ComboboxOption[];
  /** Async options: called with the typed text (and "" on first open). */
  onSearch?: (query: string) => Promise<ComboboxOption[]>;
  /** Wait this long after the last keystroke before calling onSearch. Default 250. */
  debounceMs?: number;
  value?: string[];
  defaultValue?: string[];
  /** The new values, and their options (resolved from every page seen). */
  onValueChange?: (value: string[], options: ComboboxOption[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  /**
   * Offer to create the typed text when it matches no option's label.
   * Needs `onCreate` to do anything.
   */
  creatable?: boolean;
  /**
   * Called with the typed text when the create row is chosen. Adding the
   * option to your list is always yours — the component cannot know where the
   * list lives or what a new `value` should be.
   *
   * RETURN the new option and it is APPENDED to the selection, which is what
   * "create a tag" almost always means. Return nothing and the selection is
   * left alone. Mirrors Combobox, where returning selects instead of appends —
   * the difference is the selection model, not the contract.
   */
  onCreate?: (label: string) => ComboboxOption | void;
  /** Verb on the create row — `Create "foo"`. Default "Create". */
  createLabel?: string;
  width?: number | string;
  /**
   * Show at most this many chips, then "+N more". Unset, every chip shows,
   * as Solid always has (React defaults to 3; a default here would collapse
   * chips on pages already in production).
   */
  maxDisplayed?: number;
  /**
   * A "Clear all (N)" row under the options while anything is selected.
   * Default false in Solid, for the same reason (React defaults to true).
   */
  showClearAll?: boolean;
  disabled?: boolean;
  /** Names the field for assistive tech, when no visible label does. */
  "aria-label"?: string;
  /** Ids of the elements that describe the field (a hint, an error), read after its name. */
  "aria-describedby"?: string;
  class?: string;
};

/** See combobox.tsx: Kobalte builds the list from `options`, so the create row
 *  has to be one — that is what keeps it arrow-navigable. */
const CREATE_SENTINEL = "__zen_create__";

export const MultiCombobox = (rawProps: MultiComboboxProps) => {
  const loc = useLocale();
  const [props] = splitProps(rawProps, [
    "options",
    "onSearch",
    "debounceMs",
    "maxDisplayed",
    "showClearAll",
    "value",
    "defaultValue",
    "onValueChange",
    "placeholder",
    "searchPlaceholder",
    "emptyMessage",
    "creatable",
    "onCreate",
    "createLabel",
    "width",
    "disabled",
    "aria-label",
    "aria-describedby",
    "class",
  ]);

  const isControlled = () => props.value !== undefined;
  const [internalValues, setInternalValues] = createSignal<string[]>(
    props.defaultValue ?? [],
  );
  const selectedValues = createMemo<string[]>(() =>
    isControlled() ? (props.value as string[]) : internalValues(),
  );
  // Async: the same debounce, token and settle as Combobox (see there).
  const isAsync = () => typeof props.onSearch === "function";
  const [asyncOptions, setAsyncOptions] = createSignal<ComboboxOption[]>([]);
  const [asyncLoading, setAsyncLoading] = createSignal(false);
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let lastQueryToken = 0;
  onCleanup(() => clearTimeout(debounceTimer));
  const baseOptions = createMemo<ComboboxOption[]>(() =>
    isAsync() ? asyncOptions() : (props.options ?? []),
  );

  // Every option seen, so a chip keeps its label once its result page has
  // rotated away. Plain Map, read through the memo below: labels only ever get
  // added, and the memo re-runs whenever the options or the selection change.
  //
  // Same values, same array: a search answering re-runs this memo, and a NEW
  // array reaches Kobalte as a changed selection, which clears what the user
  // is typing (measured: type "150" after one pick and the input empties as the
  // results land). Compared by value, since a real fetch returns fresh objects.
  const seen = new Map<string, ComboboxOption>();
  const selectedOptions = createMemo<ComboboxOption[]>(
    () => {
      for (const o of baseOptions()) seen.set(o.value, o);
      return selectedValues().map((v) => seen.get(v) ?? { value: v, label: v });
    },
    [],
    { equals: (a, b) => a.length === b.length && a.every((o, i) => o.value === b[i].value && o.label === b[i].label) },
  );

  const setValues = (next: string[]) => {
    if (!isControlled()) setInternalValues(next);
    props.onValueChange?.(next, next.map((v) => seen.get(v) ?? { value: v, label: v }));
  };

  const remove = (v: string) => setValues(selectedValues().filter((x) => x !== v));

  const [query, setQuery] = createSignal("");
  const matchesTyped = (o: ComboboxOption, q: string) =>
    !q || `${o.label} ${(o.keywords ?? []).join(" ")}`.toLowerCase().includes(q.toLowerCase());
  const runSearch = (q: string) => {
    if (!props.onSearch) return;
    const token = ++lastQueryToken;
    setAsyncLoading(true);
    const settle = (res: ComboboxOption[]) => {
      if (token !== lastQueryToken) return;
      batch(() => {
        setAsyncOptions(res);
        setAsyncLoading(false);
      });
    };
    void props.onSearch(q).then(settle, () => settle([]));
  };
  const onInputChange = (q: string) => {
    setQuery(q);
    if (!isAsync()) return;
    setAsyncLoading(true);
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(q), props.debounceMs ?? 250);
  };
  createEffect(() => {
    if (isAsync()) runSearch("");
  });
  // Compared against the LABEL, not the value: the user is typing what they
  // read, and "already exists" has to mean the same thing to them as to us.
  const typed = () => query().trim();
  const showCreate = createMemo(
    () =>
      Boolean(props.creatable && props.onCreate) &&
      typed().length > 0 &&
      !baseOptions().some(
        (o) => o.label.trim().toLowerCase() === typed().toLowerCase(),
      ),
  );
  const effectiveOptions = createMemo<ComboboxOption[]>(() =>
    showCreate()
      ? [
          ...baseOptions(),
          { value: CREATE_SENTINEL, label: loc.t("combobox.createOption", { verb: props.createLabel ?? loc.t("combobox.create"), text: typed() }) },
        ]
      : baseOptions(),
  );

  const shownChips = createMemo(() =>
    props.maxDisplayed === undefined ? selectedOptions() : selectedOptions().slice(0, props.maxDisplayed),
  );
  const overflow = () => selectedOptions().length - shownChips().length;

  return (
    <KCombobox<ComboboxOption, ComboboxOption>
      multiple
      options={effectiveOptions()}
      // Async: see Combobox. Open on an empty list while the first page loads,
      // and do not re-filter what the server already matched.
      allowsEmptyCollection={isAsync()}
      defaultFilter={
        isAsync() ? (opt, input) => !asyncLoading() || matchesTyped(opt, input) : "contains"
      }
      optionValue="value"
      optionTextValue="label"
      optionLabel="label"
      optionDisabled="disabled"
      value={selectedOptions()}
      onInputChange={onInputChange}
      onChange={(opts) => {
        const list = opts ?? [];
        // Kobalte hands back the selection it can SEE. In async mode a chip
        // whose option is not on the current result page is missing from it,
        // and would be dropped by toggling something else; keep those.
        const visible = new Set(effectiveOptions().map((o) => o.value));
        const hidden = selectedValues().filter((v) => !visible.has(v));
        // Kobalte hands back the whole selection, so the sentinel arrives IN
        // it. Strip it or the create row becomes a chip.
        const picked = list.filter((o) => o.value !== CREATE_SENTINEL).map((o) => o.value);
        const rest = [...hidden, ...picked.filter((v) => !hidden.includes(v))];
        if (!list.some((o) => o.value === CREATE_SENTINEL)) {
          setValues(rest);
          return;
        }
        const created = props.onCreate?.(typed());
        setQuery("");
        setValues(created && !rest.includes(created.value) ? [...rest, created.value] : rest);
      }}
      disabled={props.disabled}
      placeholder={props.placeholder ?? loc.t("combobox.placeholder")}
      itemComponent={(itemProps) => (
        <KCombobox.Item
          item={itemProps.item}
          class={cn(
            "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-rounded-zen-sm zen-py-1.5 zen-pl-8 zen-pr-2 zen-text-sm zen-outline-none",
            "data-[highlighted]:zen-bg-zen-muted",
            "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
          )}
        >
          <KCombobox.ItemIndicator class="zen-absolute zen-start-2 zen-flex zen-h-3.5 zen-w-3.5 zen-items-center zen-justify-center">
            <CheckIcon />
          </KCombobox.ItemIndicator>
          <KCombobox.ItemLabel>
            {itemProps.item.rawValue.content ?? itemProps.item.rawValue.label}
          </KCombobox.ItemLabel>
        </KCombobox.Item>
      )}
      class={props.class}
    >
      <KCombobox.Control<ComboboxOption>
        class={cn(
          "zen-inline-flex zen-flex-wrap zen-items-center zen-gap-1 zen-min-h-10 zen-px-2 zen-py-1",
          "zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background",
          "focus-within:zen-outline-none focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
        )}
        style={{ width: typeof props.width === "number" ? `${props.width}px` : (props.width ?? "320px") }}
      >
        <For each={shownChips()}>
          {(opt) => (
            <span
              class={cn(
                "zen-inline-flex zen-items-center zen-gap-1 zen-px-2 zen-py-0.5 zen-text-xs zen-font-medium",
                "zen-rounded-zen-full zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
              )}
            >
              <span>{opt.label}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(opt.value);
                }}
                aria-label={loc.t("combobox.remove", { label: opt.label })}
                class="zen-inline-flex zen-items-center zen-justify-center zen-h-4 zen-w-4 zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer zen-opacity-70 hover:zen-opacity-100"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </span>
          )}
        </For>
        <Show when={overflow() > 0}>
          <span class="zen-text-xs zen-text-zen-muted-fg zen-ms-0.5">
            {loc.t("multiCombobox.more", { count: overflow() })}
          </span>
        </Show>
        <KCombobox.Input
          aria-label={props["aria-label"]}
          aria-describedby={props["aria-describedby"]}
          class="zen-flex-1 zen-min-w-[6rem] zen-bg-transparent zen-border-0 zen-outline-none zen-text-sm placeholder:zen-text-zen-muted-fg"
          placeholder={
            selectedValues().length === 0
              ? (props.searchPlaceholder ?? loc.t("combobox.searchPlaceholder"))
              : ""
          }
        />
        <KCombobox.Trigger class="zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-zen-muted-fg">
          <KCombobox.Icon>
            <ChevronDown />
          </KCombobox.Icon>
        </KCombobox.Trigger>
      </KCombobox.Control>
      <KCombobox.Portal>
        <KCombobox.Content
          {...TOP_LAYER}
          class={cn(
            "zen-z-[var(--zen-z-overlay,50)] zen-min-w-44 zen-overflow-hidden zen-rounded-zen-md zen-border zen-bg-zen-background zen-p-1 zen-text-zen-foreground zen-shadow-md",
          )}
        >
          {/* The Listbox is a <ul>: without preflight it keeps the browser's 40px inline padding and 1em block margin. */}
          <KCombobox.Listbox class="zen-m-0 zen-p-0 zen-list-none zen-max-h-72 zen-overflow-y-auto" />
          <Show when={baseOptions().length === 0}>
            <div class="zen-py-1.5 zen-px-2 zen-text-sm zen-text-zen-muted-fg">
              {isAsync() && asyncLoading()
                ? loc.t("combobox.searching")
                : (props.emptyMessage ?? loc.t("combobox.noResults"))}
            </div>
          </Show>
          <Show when={props.showClearAll && selectedValues().length > 0}>
            <div class="zen-border-t zen-border-zen-border zen-mt-1 zen-pt-1">
              <button
                type="button"
                onClick={() => setValues([])}
                class={cn(
                  "zen-w-full zen-text-start zen-text-xs zen-px-2 zen-py-1 zen-rounded-zen-sm",
                  "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
                  "zen-bg-transparent zen-border-0 zen-cursor-pointer",
                  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                )}
              >
                {loc.t("multiCombobox.clearAll", { count: selectedValues().length })}
              </button>
            </div>
          </Show>
        </KCombobox.Content>
      </KCombobox.Portal>
    </KCombobox>
  );
};

const ChevronDown = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

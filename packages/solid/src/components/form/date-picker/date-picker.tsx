import { For, Show, createMemo, createSignal, splitProps } from "solid-js";
import { cn } from "../../../lib/cn";
import { Button } from "../../button/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover/popover";
import { useLocale } from "../../locale/locale";

/**
 * Calendar — custom month-grid built for the Solid binding (no
 * react-day-picker port exists). Single, multiple, and range selection
 * supported via `mode`. Keyboard nav: arrows move focus, Enter selects.
 *
 * For inline use, render <Calendar> directly. For the typical
 * popover-anchored picker, use <DatePicker>.
 */

export type CalendarMode = "single" | "multiple" | "range";
export type DateRange = { from?: Date; to?: Date };

export type CalendarProps =
  | (CommonCalendarProps & {
      mode?: "single";
      selected?: Date;
      onSelect?: (date: Date | undefined) => void;
    })
  | (CommonCalendarProps & {
      mode: "multiple";
      selected?: Date[];
      onSelect?: (dates: Date[]) => void;
    })
  | (CommonCalendarProps & {
      mode: "range";
      selected?: DateRange;
      onSelect?: (range: DateRange | undefined) => void;
      numberOfMonths?: number;
    });

interface CommonCalendarProps {
  /** Disable specific dates (or all when boolean true). */
  disabled?: boolean | ((d: Date) => boolean);
  /**
   * The month on screen, CONTROLLED. Pass it with `onMonthChange` to drive
   * navigation yourself — and to make the view follow a `selected` that moves to
   * another month, which it does not do on its own.
   */
  month?: Date;
  /** Called with the new month when the user navigates. */
  onMonthChange?: (month: Date) => void;
  /**
   * The month to open on, UNCONTROLLED. Read once. Defaults to the month of
   * `selected`, then to today.
   */
  defaultMonth?: Date;
  /**
   * How the header names the month. "label" (default, as before): the month
   * and year as text. "dropdown": a month and a year select, so a date of
   * birth is two picks rather than hundreds of clicks on "Previous month".
   */
  captionLayout?: "label" | "dropdown";
  /**
   * The earliest month the user can reach, by any means: the arrows, the
   * keyboard, the year select. With `captionLayout="dropdown"` it defaults to
   * January 100 years ago; otherwise there is no limit.
   */
  startMonth?: Date;
  /**
   * The latest month the user can reach. With `captionLayout="dropdown"` it
   * defaults to December of the current year; otherwise there is no limit.
   */
  endMonth?: Date;
  class?: string;
}

// Column headers, Sunday first. Catalogue keys, so a translated app names its own days.
const WEEKDAYS = [
  "calendar.weekday.su",
  "calendar.weekday.mo",
  "calendar.weekday.tu",
  "calendar.weekday.we",
  "calendar.weekday.th",
  "calendar.weekday.fr",
  "calendar.weekday.sa",
] as const;

const sameDay = (a: Date | undefined, b: Date | undefined): boolean =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const inRange = (d: Date, r: DateRange | undefined): boolean => {
  if (!r?.from) return false;
  if (!r.to) return sameDay(d, r.from);
  return d >= startOfDay(r.from) && d <= startOfDay(r.to);
};

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const MONTH_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const NAV_BUTTON = cn(
  "zen-h-7 zen-w-7 zen-inline-flex zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer hover:zen-bg-zen-muted",
  "disabled:zen-opacity-30 disabled:zen-cursor-not-allowed disabled:hover:zen-bg-transparent",
);

const CAPTION_SELECT = cn(
  "zen-h-7 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-1",
  "zen-text-sm zen-font-medium zen-text-zen-foreground zen-cursor-pointer",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
);

const monthMatrix =(anchor: Date): Date[][] => {
  const first = monthStart(anchor);
  const offset = first.getDay();
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const row: Date[] = [];
    for (let d = 0; d < 7; d++) {
      row.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d));
    }
    weeks.push(row);
  }
  return weeks;
};

export const Calendar = (props: CalendarProps) => {
  const loc = useLocale();
  // Seeds which MONTH opens, once: `defaultMonth`, else the month of `selected`,
  // else today. `props.selected` is read reactively further down (isSelected /
  // inRange / the day cells), so the SELECTION renders correctly regardless —
  // it is only the visible month that is seeded.
  const seedMonth = (): Date => {
    if (props.defaultMonth) return props.defaultMonth;
    if (props.mode === "range") return props.selected?.from ?? new Date();
    if (props.mode === "multiple") return props.selected?.[0] ?? new Date();
    return props.selected ?? new Date();
  };
  const numberOfMonths = () =>
    props.mode === "range" ? (props as { numberOfMonths?: number }).numberOfMonths ?? 1 : 1;

  // The reachable months. react-day-picker's defaults for its dropdown, so the
  // two bindings offer the same years; with the label caption and no bounds
  // passed, both are undefined and navigation is unlimited, as before.
  const bounds = createMemo(() => {
    const dropdown = props.captionLayout === "dropdown";
    const year = new Date().getFullYear();
    const start = props.startMonth ? monthStart(props.startMonth) : dropdown ? new Date(year - 100, 0, 1) : undefined;
    const end = props.endMonth ? monthStart(props.endMonth) : dropdown ? new Date(year, 11, 1) : undefined;
    return { start, end };
  });
  const outOfBounds = (m: Date): boolean => {
    const { start, end } = bounds();
    return (!!start && m < start) || (!!end && m > end);
  };
  // The first month on screen, pulled inside the bounds: with several months
  // shown, the LAST of them must not pass `endMonth`.
  const clampFirst = (m: Date): Date => {
    const { start, end } = bounds();
    const lastFirst = end && addMonths(end, -(numberOfMonths() - 1));
    if (lastFirst && m > lastFirst) m = lastFirst;
    if (start && m < start) m = start;
    return m;
  };

  const [uncontrolledMonth, setUncontrolledMonth] = createSignal<Date>(clampFirst(seedMonth()));

  /**
   * The month on screen. `month` makes it controlled — that is the escape hatch
   * for "I want the view to follow the selection", which nothing does on its
   * own: react-day-picker (the React binding) does not even seed from
   * `selected`, it opens on today unless you pass `defaultMonth`.
   *
   * Solid seeding from `selected` is a deliberate divergence and the nicer
   * default; what was missing was any way to override it.
   */
  const viewMonth = (): Date => props.month ?? uncontrolledMonth();
  const setViewMonth = (m: Date) => {
    props.onMonthChange?.(m);
    if (props.month === undefined) setUncontrolledMonth(m);
  };
  const goTo = (m: Date) => setViewMonth(clampFirst(monthStart(m)));
  const atStart = () => !!bounds().start && monthStart(viewMonth()) <= bounds().start!;
  // The year select's options: the bounds' years, stretched to cover a
  // controlled `month` that sits outside them so the select never shows blank.
  const years = createMemo(() => {
    const { start, end } = bounds();
    const shown = viewMonth().getFullYear();
    const from = Math.min(start?.getFullYear() ?? shown, shown);
    const to = Math.max(end?.getFullYear() ?? shown, shown);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });
  const atEnd = () => !!bounds().end && addMonths(viewMonth(), numberOfMonths() - 1) >= bounds().end!;

  const disabledFn = (d: Date): boolean => {
    const fn = props.disabled;
    if (typeof fn === "function") return fn(d);
    if (fn === true) return true;
    return false;
  };

  const handleSelect = (d: Date) => {
    if (disabledFn(d)) return;
    if (props.mode === "multiple") {
      const sel = props.selected ?? [];
      const exists = sel.some((s) => sameDay(s, d));
      const next = exists ? sel.filter((s) => !sameDay(s, d)) : [...sel, d];
      props.onSelect?.(next);
    } else if (props.mode === "range") {
      const sel = props.selected;
      if (!sel?.from || sel.to) {
        props.onSelect?.({ from: d, to: undefined });
      } else if (d < sel.from) {
        props.onSelect?.({ from: d, to: sel.from });
      } else {
        props.onSelect?.({ from: sel.from, to: d });
      }
    } else {
      const sameAsSelected = sameDay(d, props.selected);
      props.onSelect?.(sameAsSelected ? undefined : d);
    }
  };

  const isSelected = (d: Date): boolean => {
    if (props.mode === "multiple") {
      return (props.selected ?? []).some((s) => sameDay(s, d));
    }
    if (props.mode === "range") {
      return inRange(d, props.selected);
    }
    return sameDay(d, props.selected);
  };

  const isRangeEdge = (d: Date): "from" | "to" | false => {
    if (props.mode !== "range" || !props.selected) return false;
    if (sameDay(d, props.selected.from)) return "from";
    if (sameDay(d, props.selected.to)) return "to";
    return false;
  };

  /**
   * Keys between days, as in any date grid: ← → a day (mirrored right to
   * left), ↑ ↓ a week, Home / End the week's ends, PageUp / PageDown a month
   * (with Shift, a year). Crossing the visible months turns the page. These
   * keys did nothing before, so nothing that worked changes.
   */
  let root: HTMLDivElement | undefined;
  const onDayKey = (e: KeyboardEvent, from: Date) => {
    const rtl = getComputedStyle(e.currentTarget as Element).direction === "rtl";
    const day = (n: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
    const month = (n: number) => {
      const t = new Date(from.getFullYear(), from.getMonth() + n, 1);
      const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
      return new Date(t.getFullYear(), t.getMonth(), Math.min(from.getDate(), last));
    };
    let target: Date | null = null;
    switch (e.key) {
      case "ArrowLeft": target = day(rtl ? 1 : -1); break;
      case "ArrowRight": target = day(rtl ? -1 : 1); break;
      case "ArrowUp": target = day(-7); break;
      case "ArrowDown": target = day(7); break;
      case "Home": target = day(-from.getDay()); break;
      case "End": target = day(6 - from.getDay()); break;
      case "PageUp": target = month(e.shiftKey ? -12 : -1); break;
      case "PageDown": target = month(e.shiftKey ? 12 : 1); break;
    }
    if (!target) return;
    e.preventDefault();
    if (outOfBounds(monthStart(target))) return; // past startMonth / endMonth: stay put
    const first = viewMonth();
    const lastShown = addMonths(first, numberOfMonths() - 1);
    const t = target;
    if (t < new Date(first.getFullYear(), first.getMonth(), 1)) setViewMonth(new Date(t.getFullYear(), t.getMonth(), 1));
    else if (t > new Date(lastShown.getFullYear(), lastShown.getMonth() + 1, 0)) setViewMonth(addMonths(new Date(t.getFullYear(), t.getMonth(), 1), -(numberOfMonths() - 1)));
    // After the page has turned: the in-month copy of the day (neighbouring months show greyed copies).
    queueMicrotask(() => {
      const label = t.toDateString();
      const btn =
        root?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]:not([data-outside])`) ?? // i18n-ignore (a selector)
        root?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`); // i18n-ignore (a selector)
      btn?.focus();
    });
  };

  return (
    <div ref={root} class={cn("zen-p-3 zen-inline-block", props.class)}>
      <div class="zen-flex zen-gap-4">
        <For each={Array.from({ length: numberOfMonths() }, (_, i) => i)}>
          {(monthOffset) => {
            const month = createMemo(() => addMonths(viewMonth(), monthOffset));
            const weeks = createMemo(() => monthMatrix(month()));
            const monthLabel = createMemo(() =>
              month().toLocaleDateString(undefined, { month: "long", year: "numeric" }),
            );
            return (
              <div>
                <Show when={monthOffset === 0}>
                  <div class="zen-flex zen-items-center zen-justify-between zen-mb-2">
                    <button
                      type="button"
                      disabled={atStart()}
                      onClick={() => goTo(addMonths(viewMonth(), -1))}
                      class={NAV_BUTTON}
                      aria-label={loc.t("calendar.previousMonth")}
                    >
                      ‹
                    </button>
                    <Show
                      when={props.captionLayout === "dropdown"}
                      fallback={
                        <div class="zen-text-sm zen-font-medium" aria-live="polite">
                          {monthLabel()}
                        </div>
                      }
                    >
                      <div class="zen-flex zen-gap-1">
                        <select
                          aria-label={loc.t("calendar.month")}
                          class={CAPTION_SELECT}
                          onChange={(e) => goTo(new Date(month().getFullYear(), Number(e.currentTarget.value), 1))}
                        >
                          <For each={MONTH_INDEXES}>
                            {(i) => (
                              <option
                                value={i}
                                selected={i === month().getMonth()}
                                disabled={outOfBounds(new Date(month().getFullYear(), i, 1))}
                              >
                                {new Date(2000, i, 1).toLocaleDateString(undefined, { month: "short" })}
                              </option>
                            )}
                          </For>
                        </select>
                        <select
                          aria-label={loc.t("calendar.year")}
                          class={CAPTION_SELECT}
                          onChange={(e) => goTo(new Date(Number(e.currentTarget.value), month().getMonth(), 1))}
                        >
                          <For each={years()}>
                            {(y) => (
                              <option value={y} selected={y === month().getFullYear()}>
                                {y}
                              </option>
                            )}
                          </For>
                        </select>
                      </div>
                      {/* The selects announce themselves; this announces the arrows and the keys. */}
                      <div class="zen-sr-only" aria-live="polite">
                        {monthLabel()}
                      </div>
                    </Show>
                    <button
                      type="button"
                      disabled={atEnd()}
                      onClick={() => goTo(addMonths(viewMonth(), 1))}
                      class={NAV_BUTTON}
                      aria-label={loc.t("calendar.nextMonth")}
                    >
                      ›
                    </button>
                  </div>
                </Show>
                <Show when={monthOffset > 0}>
                  <div class="zen-text-sm zen-font-medium zen-mb-2 zen-text-center">{monthLabel()}</div>
                </Show>
                <table class="zen-border-collapse zen-text-sm">
                  <thead>
                    <tr>
                      <For each={WEEKDAYS}>
                        {(d) => (
                          <th class="zen-h-8 zen-w-8 zen-text-xs zen-font-normal zen-text-zen-muted-fg">{loc.t(d)}</th>
                        )}
                      </For>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={weeks()}>
                      {(week) => (
                        <tr>
                          <For each={week}>
                            {(d) => {
                              const isOutside = () => d.getMonth() !== month().getMonth();
                              const isSel = () => isSelected(d);
                              const isToday = () => sameDay(d, new Date());
                              const edge = () => isRangeEdge(d);
                              const isDisabled = () => disabledFn(d);
                              return (
                                <td class="zen-p-0">
                                  <button
                                    type="button"
                                    disabled={isDisabled()}
                                    aria-label={d.toDateString()}
                                    aria-pressed={isSel()}
                                    data-outside={isOutside() ? "" : undefined}
                                    onClick={() => handleSelect(d)}
                                    onKeyDown={(e) => onDayKey(e, d)}
                                    class={cn(
                                      "zen-h-8 zen-w-8 zen-inline-flex zen-items-center zen-justify-center zen-rounded-zen-sm",
                                      "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-sm zen-transition-colors",
                                      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                                      isOutside() && "zen-text-zen-muted-fg zen-opacity-60",
                                      !isSel() && !isOutside() && "hover:zen-bg-zen-muted",
                                      isSel() && props.mode !== "range" && "zen-bg-zen-primary zen-text-zen-primary-fg",
                                      isSel() && props.mode === "range" && !edge() && "zen-bg-zen-primary-soft",
                                      edge() && "zen-bg-zen-primary zen-text-zen-primary-fg",
                                      isToday() && !isSel() && "zen-border zen-border-zen-border",
                                      isDisabled() && "zen-opacity-30 zen-cursor-not-allowed",
                                    )}
                                  >
                                    {d.getDate()}
                                  </button>
                                </td>
                              );
                            }}
                          </For>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            );
          }}
        </For>
      </div>
    </div>
  );
};

/* ---------------------------- DatePicker ---------------------------- */

export type DatePickerProps = {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean | ((d: Date) => boolean);
  class?: string;
  formatDate?: (date: Date) => string;
  /**
   * Where focus lands when the calendar opens. "first" (default, as before):
   * the first control, "Previous month". "selected": the chosen day (else
   * today), so the arrow keys move between days at once. "selected" becomes the
   * default in the next major version.
   */
  initialFocus?: "first" | "selected";
  /** As Calendar's: "dropdown" puts a month and a year select in the header. */
  captionLayout?: "label" | "dropdown";
  /** As Calendar's: the earliest month the user can reach. */
  startMonth?: Date;
  /** As Calendar's: the latest month the user can reach. */
  endMonth?: Date;
};

export const DatePicker = (rawProps: DatePickerProps) => {
  const loc = useLocale();
  const [props] = splitProps(rawProps, [
    "value",
    "defaultValue",
    "onValueChange",
    "placeholder",
    "disabled",
    "class",
    "formatDate",
    "initialFocus",
    "captionLayout",
    "startMonth",
    "endMonth",
  ]);
  const isControlled = () => props.value !== undefined;
  const [open, setOpen] = createSignal(false);
  const [inner, setInner] = createSignal<Date | undefined>(props.defaultValue);
  const date = createMemo<Date | undefined>(() =>
    isControlled() ? props.value : inner(),
  );
  const update = (d: Date | undefined) => {
    if (!isControlled()) setInner(d);
    props.onValueChange?.(d);
    if (d) setOpen(false);
  };
  const fmt = (d: Date) => (props.formatDate ?? ((x: Date) => x.toLocaleDateString()))(d);

  return (
    <Popover open={open()} onOpenChange={setOpen}>
      <PopoverTrigger
        as={Button}
        variant="outline"
        color="neutral"
        disabled={props.disabled === true}
        iconLeft={<CalendarIcon />}
        class={cn(
          "zen-w-60 zen-justify-between zen-font-normal",
          !date() && "zen-text-zen-muted-fg",
          props.class,
        )}
      >
        {date() ? fmt(date()!) : (props.placeholder ?? loc.t("datePicker.placeholder"))}
      </PopoverTrigger>
      <PopoverContent
        class="zen-w-auto zen-p-0"
        onOpenAutoFocus={(e: Event) => {
          if (props.initialFocus !== "selected") return; // the first control, as before
          const panel = e.currentTarget as HTMLElement;
          const day =
            panel.querySelector<HTMLButtonElement>('button[aria-pressed="true"]:not(:disabled)') ??
            panel.querySelector<HTMLButtonElement>(`button[aria-label="${new Date().toDateString()}"]:not(:disabled)`); // i18n-ignore (a selector, not text)
          if (day) {
            e.preventDefault();
            day.focus();
          }
        }}
      >
        <Calendar
          mode="single"
          selected={date()}
          onSelect={update}
          disabled={typeof props.disabled === "function" ? props.disabled : undefined}
          captionLayout={props.captionLayout}
          startMonth={props.startMonth}
          endMonth={props.endMonth}
        />
      </PopoverContent>
    </Popover>
  );
};

const CalendarIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

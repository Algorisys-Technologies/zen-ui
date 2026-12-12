import { cn } from "../../../lib/cn";
import {
  Disposer,
  type Child,
  type ZenComponent,
} from "../../../lib/component";
import { controllable } from "../../../lib/state";
import { Button } from "../../button/button";
import { Popover } from "../../popover/popover";
import { useLocale, withLocale } from "../../locale/locale";

/**
 * Calendar + DatePicker — the vanilla binding's port.
 *
 * React backs its Calendar with `react-day-picker` and its DatePicker with a
 * Radix Popover. There is no react-day-picker for a no-framework binding, so —
 * exactly as the Solid binding did — the calendar month-grid is written out:
 * single / multiple / range selection via `mode`, month navigation, disabled
 * days, and the same `--zen-*`-driven class strings React's day-picker theme
 * maps onto. The public API (prop names, exported names) mirrors React and
 * Solid; only the internals differ, because the dependency cannot be ported.
 *
 *   const cal = Calendar({ mode: "single", selected: date, onSelect: setDate });
 *   host.append(cal.el);
 *
 *   const picker = DatePicker({ value: date, onValueChange: setDate });
 *   host.append(picker.el);
 */

export type CalendarMode = "single" | "multiple" | "range";
export type DateRange = { from?: Date; to?: Date };

/** What a Calendar's `selected` holds, keyed off `mode`. */
export type CalendarSelected = Date | Date[] | DateRange;

export interface CalendarProps {
  /** "single" (default), "multiple", or "range". */
  mode?: CalendarMode;
  /** Date for "single", Date[] for "multiple", {from,to} for "range". */
  selected?: CalendarSelected;
  /** Fired with the next selection: Date|undefined, Date[], or DateRange|undefined. */
  onSelect?: (value: CalendarSelected | undefined) => void;
  /** Months shown side by side. Only honoured in "range" mode. Default 1. */
  numberOfMonths?: number;
  /** Disable every day (boolean true) or specific days (predicate). */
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
   * keyboard, the year select. With `captionLayout: "dropdown"` it defaults to
   * January 100 years ago; otherwise there is no limit.
   */
  startMonth?: Date;
  /**
   * The latest month the user can reach. With `captionLayout: "dropdown"` it
   * defaults to December of the current year; otherwise there is no limit.
   */
  endMonth?: Date;
  class?: string;
}

const WEEKDAYS = ["su", "mo", "tu", "we", "th", "fr", "sa"] as const;

const sameDay = (a: Date | undefined, b: Date | undefined): boolean =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const startOfDay = (d: Date): Date => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const inRange = (d: Date, r: DateRange | undefined): boolean => {
  if (!r?.from) return false;
  if (!r.to) return sameDay(d, r.from);
  return d >= startOfDay(r.from) && d <= startOfDay(r.to);
};

const monthStart = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth() + n, 1);

/** Six weeks of Dates covering the month `anchor` falls in, Sunday-first. */
const MONTH_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const CAPTION_SELECT = cn(
  "zen-h-7 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-1",
  "zen-text-sm zen-font-medium zen-text-zen-foreground zen-cursor-pointer",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
);

const monthMatrix = (anchor: Date): Date[][] => {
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

/**
 * Our own trusted markup (never a caller's string — PORTING.md). Matches React's
 * inline CalendarIcon exactly.
 */
const CALENDAR_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;

const calendarIcon = (): Node => {
  const t = document.createElement("template");
  t.innerHTML = CALENDAR_ICON;
  return t.content.firstChild!;
};

export function Calendar(props: CalendarProps): ZenComponent<CalendarProps> {
  let current: CalendarProps = { ...props };
  const loc = useLocale();
  const root = document.createElement("div");
  const disposer = new Disposer();

  // The viewed month is UI state, not a prop: it survives update() so a caller
  // pushing a new `selected` does not yank the user back off the month they
  // navigated to. Seeded once from `defaultMonth`, else the initial selection.
  //
  // `month` overrides all of that and makes it controlled — the escape hatch for
  // a caller who DOES want the view to follow the selection. Matches the Solid
  // binding, and react-day-picker before it.
  // The reachable months. react-day-picker's defaults for its dropdown, so every
  // binding offers the same years; with the label caption and no bounds passed,
  // both are undefined and navigation is unlimited, as before.
  function bounds(): { start?: Date; end?: Date } {
    const dropdown = current.captionLayout === "dropdown";
    const year = new Date().getFullYear();
    const start = current.startMonth ? monthStart(current.startMonth) : dropdown ? new Date(year - 100, 0, 1) : undefined;
    const end = current.endMonth ? monthStart(current.endMonth) : dropdown ? new Date(year, 11, 1) : undefined;
    return { start, end };
  }
  function outOfBounds(m: Date): boolean {
    const { start, end } = bounds();
    return (!!start && m < start) || (!!end && m > end);
  }
  // The first month on screen, pulled inside the bounds: with several months
  // shown, the LAST of them must not pass `endMonth`.
  function clampFirst(m: Date): Date {
    const { start, end } = bounds();
    const shown = current.mode === "range" ? current.numberOfMonths ?? 1 : 1;
    const lastFirst = end && addMonths(end, -(shown - 1));
    if (lastFirst && m > lastFirst) m = lastFirst;
    if (start && m < start) m = start;
    return m;
  }

  let uncontrolledMonth = clampFirst(initialView(current));
  const viewMonth = (): Date => current.month ?? uncontrolledMonth;
  const setViewMonth = (m: Date) => {
    current.onMonthChange?.(m);
    if (current.month === undefined) uncontrolledMonth = m;
  };
  const goTo = (m: Date) => setViewMonth(clampFirst(monthStart(m)));

  function initialView(p: CalendarProps): Date {
    if (p.defaultMonth) return p.defaultMonth;
    if (p.mode === "range") return (p.selected as DateRange | undefined)?.from ?? new Date();
    if (p.mode === "multiple") return (p.selected as Date[] | undefined)?.[0] ?? new Date();
    return (p.selected as Date | undefined) ?? new Date();
  }

  const disabledFn = (d: Date): boolean => {
    const fn = current.disabled;
    if (typeof fn === "function") return fn(d);
    if (fn === true) return true;
    return false;
  };

  const isSelected = (d: Date): boolean => {
    if (current.mode === "multiple") {
      return ((current.selected as Date[] | undefined) ?? []).some((s) => sameDay(s, d));
    }
    if (current.mode === "range") {
      return inRange(d, current.selected as DateRange | undefined);
    }
    return sameDay(d, current.selected as Date | undefined);
  };

  const isRangeEdge = (d: Date): "from" | "to" | false => {
    if (current.mode !== "range") return false;
    const sel = current.selected as DateRange | undefined;
    if (!sel) return false;
    if (sameDay(d, sel.from)) return "from";
    if (sameDay(d, sel.to)) return "to";
    return false;
  };

  const handleSelect = (d: Date): void => {
    if (disabledFn(d)) return;
    if (current.mode === "multiple") {
      const sel = (current.selected as Date[] | undefined) ?? [];
      const exists = sel.some((s) => sameDay(s, d));
      const next = exists ? sel.filter((s) => !sameDay(s, d)) : [...sel, d];
      current.onSelect?.(next);
    } else if (current.mode === "range") {
      const sel = current.selected as DateRange | undefined;
      if (!sel?.from || sel.to) {
        current.onSelect?.({ from: d, to: undefined });
      } else if (d < sel.from) {
        current.onSelect?.({ from: d, to: sel.from });
      } else {
        current.onSelect?.({ from: sel.from, to: d });
      }
    } else {
      const same = sameDay(d, current.selected as Date | undefined);
      current.onSelect?.(same ? undefined : d);
    }
  };

  const numberOfMonths = (): number =>
    current.mode === "range" ? current.numberOfMonths ?? 1 : 1;

  const navButton = (dir: -1 | 1): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cn(
      "zen-h-7 zen-w-7 zen-inline-flex zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer hover:zen-bg-zen-muted",
      "disabled:zen-opacity-30 disabled:zen-cursor-not-allowed disabled:hover:zen-bg-transparent",
    );
    b.setAttribute("aria-label", loc.t(dir < 0 ? "calendar.previousMonth" : "calendar.nextMonth"));
    b.textContent = dir < 0 ? "‹" : "›";
    // At startMonth / endMonth (the last of several shown months, for "next").
    const { start, end } = bounds();
    b.disabled =
      dir < 0
        ? !!start && monthStart(viewMonth()) <= start
        : !!end && addMonths(viewMonth(), numberOfMonths() - 1) >= end;
    b.addEventListener("click", () => {
      goTo(addMonths(viewMonth(), dir));
      render();
    });
    return b;
  };

  /**
   * The day buttons of the current render, so a key can find the one to focus
   * after the page turns. Rebuilt by render(); the in-month copy of a day is
   * preferred over the greyed copy a neighbouring month shows.
   */
  let dayButtons: { date: Date; btn: HTMLButtonElement; outside: boolean }[] = [];

  /**
   * Keys between days, as in any date grid and as React's react-day-picker
   * does them: ← → a day (mirrored right to left), ↑ ↓ a week, Home / End the
   * week's ends (Sunday-first, as the grid), PageUp / PageDown a month, and
   * with Shift: ← → a month, ↑ ↓ and PageUp / PageDown a year. Crossing the
   * visible months turns the page. A disabled day is stepped over in the same
   * direction, as react-day-picker does, so focus never lands on nothing.
   * These keys did nothing before, so nothing that worked changes.
   */
  const onDayKey = (e: KeyboardEvent, from: Date): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const rtl = getComputedStyle(e.currentTarget as Element).direction === "rtl";
    const byDay = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    // A month or a year on, keeping the day where the target month has it (31 Jan -> 28 Feb).
    const byMonth = (d: Date, n: number) => {
      const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
      const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
      return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last));
    };
    const ahead = rtl ? -1 : 1;
    let step: ((d: Date) => Date) | null = null;
    // Where a disabled target sends focus next: on in the same direction.
    let onward: ((d: Date) => Date) | null = null;
    switch (e.key) {
      case "ArrowLeft":
        step = e.shiftKey ? (d) => byMonth(d, -ahead) : (d) => byDay(d, -ahead);
        break;
      case "ArrowRight":
        step = e.shiftKey ? (d) => byMonth(d, ahead) : (d) => byDay(d, ahead);
        break;
      case "ArrowUp":
        step = e.shiftKey ? (d) => byMonth(d, -12) : (d) => byDay(d, -7);
        break;
      case "ArrowDown":
        step = e.shiftKey ? (d) => byMonth(d, 12) : (d) => byDay(d, 7);
        break;
      case "PageUp":
        step = (d) => byMonth(d, e.shiftKey ? -12 : -1);
        break;
      case "PageDown":
        step = (d) => byMonth(d, e.shiftKey ? 12 : 1);
        break;
      case "Home":
        step = (d) => byDay(d, -d.getDay());
        onward = (d) => byDay(d, -1);
        break;
      case "End":
        step = (d) => byDay(d, 6 - d.getDay());
        onward = (d) => byDay(d, 1);
        break;
    }
    if (!step) return;
    e.preventDefault();
    let target = step(from);
    const next = onward ?? step;
    for (let i = 0; i < 365 && disabledFn(target); i++) target = next(target);
    if (disabledFn(target)) return;
    if (outOfBounds(monthStart(target))) return; // past startMonth / endMonth: stay put

    const first = monthStart(viewMonth());
    const lastShown = addMonths(first, numberOfMonths() - 1);
    const lastDay = new Date(lastShown.getFullYear(), lastShown.getMonth() + 1, 0);
    if (target < first) {
      setViewMonth(monthStart(target));
      render();
    } else if (target > lastDay) {
      setViewMonth(addMonths(monthStart(target), -(numberOfMonths() - 1)));
      render();
    }
    const t = target;
    const match = dayButtons.filter((b) => sameDay(b.date, t));
    (match.find((b) => !b.outside) ?? match[0])?.btn.focus();
  };

  const dayButton = (d: Date, month: Date): HTMLTableCellElement => {
    const td = document.createElement("td");
    td.className = "zen-p-0";
    const btn = document.createElement("button");
    btn.type = "button";

    const isOutside = d.getMonth() !== month.getMonth();
    const isSel = isSelected(d);
    const isToday = sameDay(d, new Date());
    const edge = isRangeEdge(d);
    const isDisabled = disabledFn(d);

    btn.disabled = isDisabled;
    btn.setAttribute("aria-label", d.toDateString());
    btn.setAttribute("aria-pressed", String(isSel));
    btn.className = cn(
      "zen-h-8 zen-w-8 zen-inline-flex zen-items-center zen-justify-center zen-rounded-zen-sm",
      "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-sm zen-transition-colors",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      isOutside && "zen-text-zen-muted-fg zen-opacity-60",
      !isSel && !isOutside && "hover:zen-bg-zen-muted",
      isSel && current.mode !== "range" && "zen-bg-zen-primary zen-text-zen-primary-fg",
      isSel && current.mode === "range" && !edge && "zen-bg-zen-primary-soft",
      edge && "zen-bg-zen-primary zen-text-zen-primary-fg",
      isToday && !isSel && "zen-border zen-border-zen-border",
      isDisabled && "zen-opacity-30 zen-cursor-not-allowed",
    );
    btn.textContent = String(d.getDate());
    btn.addEventListener("click", () => handleSelect(d));
    btn.addEventListener("keydown", (e) => onDayKey(e, d));
    dayButtons.push({ date: d, btn, outside: isOutside });
    td.append(btn);
    return td;
  };

  /**
   * The month and year selects of captionLayout "dropdown". Every render
   * rebuilds them, so the one just used is focused again afterwards.
   */
  const captionSelects = (month: Date): HTMLElement => {
    const wrap = document.createElement("div");
    wrap.className = "zen-flex zen-gap-1";
    const select = (key: "month" | "year", options: { value: number; text: string; disabled?: boolean }[], selected: number, pick: (v: number) => Date) => {
      const el = document.createElement("select");
      el.className = CAPTION_SELECT;
      el.dataset.caption = key;
      el.setAttribute("aria-label", loc.t(`calendar.${key}`));
      for (const o of options) {
        const opt = document.createElement("option");
        opt.value = String(o.value);
        opt.textContent = o.text;
        opt.disabled = !!o.disabled;
        opt.selected = o.value === selected;
        el.append(opt);
      }
      el.addEventListener("change", () => {
        goTo(pick(Number(el.value)));
        render();
        root.querySelector<HTMLSelectElement>(`select[data-caption="${key}"]`)?.focus();
      });
      return el;
    };
    const year = month.getFullYear();
    const { start, end } = bounds();
    // The bounds' years, stretched to cover a controlled `month` outside them so the select never shows blank.
    const from = Math.min(start?.getFullYear() ?? year, year);
    const to = Math.max(end?.getFullYear() ?? year, year);
    wrap.append(
      select(
        "month",
        MONTH_INDEXES.map((i) => ({
          value: i,
          text: new Date(2000, i, 1).toLocaleDateString(undefined, { month: "short" }),
          disabled: outOfBounds(new Date(year, i, 1)),
        })),
        month.getMonth(),
        (i) => new Date(year, i, 1),
      ),
      select(
        "year",
        Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, text: String(from + i) })),
        year,
        (y) => new Date(y, month.getMonth(), 1),
      ),
    );
    return wrap;
  };

  const monthEl = (monthOffset: number): HTMLElement => {
    const month = addMonths(viewMonth(), monthOffset);
    const weeks = monthMatrix(month);
    const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

    const col = document.createElement("div");

    if (monthOffset === 0) {
      const header = document.createElement("div");
      header.className = "zen-flex zen-items-center zen-justify-between zen-mb-2";
      const label = document.createElement("div");
      label.className = "zen-text-sm zen-font-medium";
      label.setAttribute("aria-live", "polite");
      label.textContent = monthLabel;
      if (current.captionLayout === "dropdown") {
        // The selects announce themselves; the label stays, hidden, to announce the arrows and keys.
        label.className = "zen-sr-only";
        header.append(navButton(-1), captionSelects(month), label, navButton(1));
      } else {
        header.append(navButton(-1), label, navButton(1));
      }
      col.append(header);
    } else {
      const label = document.createElement("div");
      label.className = "zen-text-sm zen-font-medium zen-mb-2 zen-text-center";
      label.textContent = monthLabel;
      col.append(label);
    }

    const table = document.createElement("table");
    table.className = "zen-border-collapse zen-text-sm";

    const thead = document.createElement("thead");
    const hrow = document.createElement("tr");
    for (const day of WEEKDAYS) {
      const wd = loc.t(`calendar.weekday.${day}`);
      const th = document.createElement("th");
      th.className = "zen-h-8 zen-w-8 zen-text-xs zen-font-normal zen-text-zen-muted-fg";
      th.textContent = wd;
      hrow.append(th);
    }
    thead.append(hrow);

    const tbody = document.createElement("tbody");
    for (const week of weeks) {
      const tr = document.createElement("tr");
      for (const d of week) tr.append(dayButton(d, month));
      tbody.append(tr);
    }

    table.append(thead, tbody);
    col.append(table);
    return col;
  };

  function render(): void {
    root.className = cn("zen-p-3 zen-inline-block", current.class);
    const container = document.createElement("div");
    container.className = "zen-flex zen-gap-4";
    const n = numberOfMonths();
    dayButtons = [];
    for (let i = 0; i < n; i++) container.append(monthEl(i));
    // Day/nav buttons are recreated every render, so their listeners die with
    // the discarded nodes — nothing document-level is registered to leak.
    root.replaceChildren(container);
  }

  render();

  return {
    el: root,
    update(next) {
      current = { ...current, ...next };
      render();
    },
    destroy() {
      disposer.dispose();
      root.remove();
    },
  };
}

/* ---------------------------- DatePicker ---------------------------- */

export interface DatePickerProps {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date | undefined) => void;
  placeholder?: string;
  /** `true` disables the trigger; a predicate disables individual days. */
  disabled?: boolean | ((d: Date) => boolean);
  class?: string;
  /** Format shown in the trigger. Defaults to `toLocaleDateString()`. */
  formatDate?: (date: Date) => string;
  /**
   * Where focus lands when the calendar opens. "first" (default, as before):
   * the calendar panel itself, as this binding always has. "selected": the
   * chosen day (else today), so the arrow keys move between days at once; the
   * calendar then opens on the chosen day's month. "selected" becomes the
   * default in the next major version.
   */
  initialFocus?: "first" | "selected";
  /** As Calendar's: "dropdown" puts a month and a year select in the header. */
  captionLayout?: "label" | "dropdown";
  /** As Calendar's: the earliest month the user can reach. */
  startMonth?: Date;
  /** As Calendar's: the latest month the user can reach. */
  endMonth?: Date;
}

/**
 * The day a calendar panel should open on: the chosen one, else today. Read
 * from the day buttons' state, not their words, so it holds in any language.
 */
export const focusableDay = (panel: HTMLElement): HTMLButtonElement | null =>
  panel.querySelector<HTMLButtonElement>('button[aria-pressed="true"]:not(:disabled)') ??
  panel.querySelector<HTMLButtonElement>(`button[aria-label="${new Date().toDateString()}"]:not(:disabled)`);

export function DatePicker(props: DatePickerProps): ZenComponent<DatePickerProps> {
  let current: DatePickerProps = { ...props };
  const loc = useLocale();

  const state = controllable<Date | undefined>({
    value: current.value,
    defaultValue: current.defaultValue,
    onChange: (d) => current.onValueChange?.(d),
  });

  const fmt = (d: Date): string =>
    (current.formatDate ?? ((x: Date) => x.toLocaleDateString()))(d);

  const label = (): Child => {
    const d = state.get();
    return d ? fmt(d) : current.placeholder ?? loc.t("datePicker.placeholder");
  };

  const buttonClass = (): string =>
    cn(
      "zen-w-60 zen-justify-between zen-font-normal",
      !state.get() && "zen-text-zen-muted-fg",
      current.class,
    );

  const triggerDisabled = (): boolean | undefined =>
    typeof current.disabled === "boolean" ? current.disabled : undefined;

  const dayDisabled = (): ((d: Date) => boolean) | undefined =>
    typeof current.disabled === "function" ? current.disabled : undefined;

  // Calendar's captionLayout / startMonth / endMonth, handed through as given.
  const caption = () => ({
    captionLayout: current.captionLayout,
    startMonth: current.startMonth,
    endMonth: current.endMonth,
  });

  const button = Button({
    variant: "outline",
    color: "neutral",
    disabled: triggerDisabled(),
    class: buttonClass(),
    iconLeft: calendarIcon(),
    children: label(),
  });

  // Built later than the factory call, so inside the locale it was built in (see withLocale).
  const makeCalendar = () => withLocale(loc, makeCalendarNow);
  const makeCalendarNow = () =>
    Calendar({
      mode: "single",
      selected: state.get(),
      onSelect: (d) => {
        state.set(d as Date | undefined);
        // A controlled caller has not changed `value` yet, so state.get() is stale
        // for one tick; refresh from what was just picked so the trigger tracks it
        // uncontrolled and mirrors React's `if (d) setOpen(false)`.
        if (d) popover.close();
      },
      disabled: dayDisabled(),
      ...caption(),
    });
  let calendar = makeCalendar();

  const refresh = (): void => {
    button.update({
      children: label(),
      class: buttonClass(),
      disabled: triggerDisabled(),
    });
    calendar.update({ selected: state.get(), disabled: dayDisabled(), ...caption() });
  };

  const popover = Popover({
    trigger: button,
    children: calendar,
    align: "start",
    class: "zen-w-auto zen-p-0",
    onOpenChange: (open) => {
      if (!open || current.initialFocus !== "selected") return; // the panel, as before
      // A fresh calendar, so it opens on the chosen day's month (React's
      // defaultMonth), not wherever the last visit left it.
      calendar.destroy();
      calendar = makeCalendar();
      popover.update({ children: calendar });
      // The popover focuses its panel as it opens, after this; then the day.
      queueMicrotask(() => {
        if (popover.isOpen) focusableDay(calendar.el)?.focus();
      });
    },
  });

  const disposer = new Disposer();
  disposer.add(state.subscribe(() => refresh()));
  disposer.add(() => popover.destroy());
  disposer.add(() => button.destroy());
  disposer.add(() => calendar.destroy());

  return {
    el: popover.el,
    update(next) {
      current = { ...current, ...next };
      if (next.value !== undefined) state.sync(next.value);
      refresh();
    },
    destroy() {
      disposer.dispose();
    },
  };
}

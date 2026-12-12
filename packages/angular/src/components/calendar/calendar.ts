import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { addDays, addMonths, formatDateInput } from "@algorisys/zen-ui-core/date-input";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { injectLocale } from "../locale/locale";

/** A pair of dates: what range mode selects. The same shape react-day-picker exports. */
export type DateRange = { from: Date | undefined; to?: Date | undefined };

/**
 * Which days a rule matches — react-day-picker's `Matcher`, which React's
 * `disabled` / `hidden` take: `true`, a Date, Dates, a range, `{ before }`,
 * `{ after }`, both, `{ dayOfWeek }`, or a predicate. An array matches any.
 */
export type Matcher =
  | boolean
  | ((date: Date) => boolean)
  | Date
  | Date[]
  | DateRange
  | { before: Date; after: Date }
  | { before: Date }
  | { after: Date }
  | { dayOfWeek: number | number[] };

/** What `selected` holds: a Date (single), Dates (multiple), a DateRange (range). */
export type CalendarSelected = Date | Date[] | DateRange;

// Weekday column headers by getDay(), from the catalogue (React's day-picker
// shows the same two letters for en-US).
const WEEKDAY_KEYS: readonly MessageKey[] = [
  "calendar.weekday.su",
  "calendar.weekday.mo",
  "calendar.weekday.tu",
  "calendar.weekday.we",
  "calendar.weekday.th",
  "calendar.weekday.fr",
  "calendar.weekday.sa",
];

const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const sameDay = (a: Date | undefined | null, b: Date | undefined | null) =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Whole calendar days from b to a (a − b), daylight saving notwithstanding. */
const dayDiff = (a: Date, b: Date) => Math.round((day0(a).getTime() - day0(b).getTime()) / 86_400_000);
const monthDiff = (a: Date, b: Date) => (a.getFullYear() - b.getFullYear()) * 12 + a.getMonth() - b.getMonth();
const iso = (d: Date) => formatDateInput(d, "ymd");
const weekStart = (d: Date, wso: number) => addDays(d, -((d.getDay() - wso + 7) % 7));
const weekEnd = (d: Date, wso: number) => addDays(weekStart(d, wso), 6);

const isRange = (v: unknown): v is DateRange =>
  !!v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && ("from" in v || "to" in v);

/** Whether a range holds a day; with `excludeEnds`, its ends do not count. React's day-picker rangeIncludesDate. */
function rangeIncludes(r: DateRange, d: Date, excludeEnds = false): boolean {
  let { from, to } = r;
  if (from && to) {
    if (dayDiff(to, from) < 0) [from, to] = [to, from];
    return dayDiff(d, from) >= (excludeEnds ? 1 : 0) && dayDiff(to, d) >= (excludeEnds ? 1 : 0);
  }
  if (!excludeEnds && to) return sameDay(to, d);
  if (!excludeEnds && from) return sameDay(from, d);
  return false;
}

/** Whether a day matches any of the rules — react-day-picker's dateMatchModifiers. */
function matches(d: Date, rules: Matcher | Matcher[] | undefined): boolean {
  if (rules === undefined) return false;
  const list: Matcher[] = Array.isArray(rules) && !rules.every((r) => r instanceof Date) ? (rules as Matcher[]) : [rules as Matcher];
  return list.some((m) => {
    if (typeof m === "boolean") return m;
    if (m instanceof Date) return sameDay(d, m);
    if (Array.isArray(m)) return m.some((x) => sameDay(d, x));
    if (typeof m === "function") return m(d);
    if (isRange(m)) return rangeIncludes(m, d);
    if ("dayOfWeek" in m) return Array.isArray(m.dayOfWeek) ? m.dayOfWeek.includes(d.getDay()) : m.dayOfWeek === d.getDay();
    if ("before" in m && "after" in m) {
      const before = dayDiff(m.before, d) > 0;
      const after = dayDiff(m.after, d) < 0;
      return dayDiff(m.before, m.after) > 0 ? before && after : before || after;
    }
    if ("after" in m) return dayDiff(d, m.after) > 0;
    if ("before" in m) return dayDiff(m.before, d) > 0;
    return false;
  });
}

/**
 * The next range when a day is clicked — react-day-picker's addToRange, so a
 * range is anchored, extended and re-anchored exactly as React's is.
 */
function addToRange(d: Date, r: DateRange | undefined, min = 0, max = 0, required = false): DateRange | undefined {
  const { from, to } = r ?? { from: undefined };
  let next: DateRange | undefined;
  if (!from && !to) next = { from: d, to: min > 0 ? undefined : d };
  else if (from && !to) {
    if (sameDay(from, d)) next = min === 0 ? { from, to: d } : required ? { from, to: undefined } : undefined;
    else if (dayDiff(d, from) < 0) next = { from: d, to: from };
    else next = { from, to: d };
  } else if (from && to) {
    if (sameDay(from, d) && sameDay(to, d)) next = required ? { from, to } : undefined;
    else if (sameDay(from, d)) next = { from, to: min > 0 ? undefined : d };
    else if (sameDay(to, d)) next = { from: d, to: min > 0 ? undefined : d };
    else if (dayDiff(d, from) < 0) next = { from: d, to };
    else next = { from, to: d };
  } else next = { from: d, to: undefined };
  if (next?.from && next.to) {
    const diff = dayDiff(next.to, next.from);
    if ((max > 0 && diff > max) || (min > 1 && diff < min)) next = { from: d, to: undefined };
  }
  return next;
}

/** One cell: a date in one displayed month, with react-day-picker's modifiers. */
interface DayCell {
  date: Date;
  iso: string;
  /** The month the cell is in (yyyy-mm), when the date is outside it. */
  outsideMonth: string | null;
  outside: boolean;
  hidden: boolean;
  disabled: boolean;
  today: boolean;
  selected: boolean;
  focused: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  rangeMiddle: boolean;
}
interface MonthView {
  key: string;
  caption: string;
  /** captionLayout "dropdown": the month's place among those shown, its month and year, the month select's options. */
  offset: number;
  monthIndex: number;
  year: number;
  monthOptions: { value: number; label: string; disabled: boolean }[];
  weeks: { key: string; days: DayCell[] }[];
}

type MoveBy = "day" | "week" | "month" | "year" | "startOfWeek" | "endOfWeek";

/**
 * The day a calendar panel should open on: the chosen one, else today. The
 * cells the calendar marks, not a label, so it holds in any language.
 */
export const focusableDay = (panel: HTMLElement): HTMLButtonElement | null =>
  panel.querySelector<HTMLButtonElement>("[data-selected]:not([data-outside]) button:not(:disabled)") ??
  panel.querySelector<HTMLButtonElement>("[data-today]:not([data-outside]) button:not(:disabled)");

/**
 * react-day-picker's stylesheet (v10, MIT — © Giampaolo Bellavite and
 * contributors), which React's Calendar imports, cut to the parts this DOM
 * uses, plus React's calendar.css. Two changes. The variable defaults sit in
 * `:where(.rdp-root)`, at zero specificity: this sheet is injected after the
 * library's, so at `.rdp-root` they beat the `zen-[--rdp-accent-color:…]`
 * utilities that theme the calendar (measured: blue days instead of
 * --zen-color-primary). And `[dir="rtl"]` on the root is `:dir(rtl)`, so the
 * chevrons and the range band mirror in a right-to-left page as the arrow keys
 * already do (React's only mirror with a `dir` prop).
 */
const CALENDAR_CSS = `
:where(.rdp-root) {
  --rdp-accent-color: blue;
  --rdp-accent-background-color: #f0f0ff;
  --rdp-day-height: 44px;
  --rdp-day-width: 44px;
  --rdp-day_button-border-radius: 100%;
  --rdp-day_button-border: 2px solid transparent;
  --rdp-day_button-height: 42px;
  --rdp-day_button-width: 42px;
  --rdp-selected-border: 2px solid var(--rdp-accent-color);
  --rdp-disabled-opacity: 0.5;
  --rdp-outside-opacity: 0.75;
  --rdp-today-color: var(--rdp-accent-color);
  --rdp-dropdown-gap: 0.5rem;
  --rdp-months-gap: 2rem;
  --rdp-nav_button-disabled-opacity: 0.5;
  --rdp-nav_button-height: 2.25rem;
  --rdp-nav_button-width: 2.25rem;
  --rdp-nav-height: 2.75rem;
  --rdp-range_middle-background-color: var(--rdp-accent-background-color);
  --rdp-range_middle-color: inherit;
  --rdp-range_start-color: white;
  --rdp-range_start-background: linear-gradient(var(--rdp-gradient-direction), transparent 50%, var(--rdp-range_middle-background-color) 50%);
  --rdp-range_start-date-background-color: var(--rdp-accent-color);
  --rdp-range_end-background: linear-gradient(var(--rdp-gradient-direction), var(--rdp-range_middle-background-color) 50%, transparent 50%);
  --rdp-range_end-color: white;
  --rdp-range_end-date-background-color: var(--rdp-accent-color);
  --rdp-weekday-opacity: 0.75;
  --rdp-weekday-padding: 0.5rem 0rem;
  --rdp-weekday-text-align: center;
  --rdp-gradient-direction: 90deg;
}
:where(.rdp-root:dir(rtl)) { --rdp-gradient-direction: -90deg; }
.rdp-root { position: relative; box-sizing: border-box; }
.rdp-root * { box-sizing: border-box; }
.rdp-day { width: var(--rdp-day-width); height: var(--rdp-day-height); text-align: center; }
.rdp-day_button {
  background: none; padding: 0; margin: 0; cursor: pointer; font: inherit; color: inherit;
  justify-content: center; align-items: center; display: flex;
  width: var(--rdp-day_button-width); height: var(--rdp-day_button-height);
  border: var(--rdp-day_button-border); border-radius: var(--rdp-day_button-border-radius);
}
.rdp-day_button:disabled { cursor: revert; }
.rdp-caption_label { z-index: 1; position: relative; display: inline-flex; align-items: center; white-space: nowrap; border: 0; }
.rdp-button_next, .rdp-button_previous {
  border: none; background: none; padding: 0; margin: 0; cursor: pointer; font: inherit; color: inherit;
  -moz-appearance: none; -webkit-appearance: none; display: inline-flex; align-items: center; justify-content: center;
  position: relative; appearance: none; width: var(--rdp-nav_button-width); height: var(--rdp-nav_button-height);
}
.rdp-button_next[aria-disabled="true"], .rdp-button_previous[aria-disabled="true"] { cursor: revert; opacity: var(--rdp-nav_button-disabled-opacity); }
.rdp-chevron { display: inline-block; fill: var(--rdp-accent-color); }
.rdp-root:dir(rtl) .rdp-nav .rdp-chevron { transform: rotate(180deg); transform-origin: 50%; }
.rdp-dropdowns { position: relative; display: inline-flex; align-items: center; gap: var(--rdp-dropdown-gap); }
.rdp-dropdown {
  z-index: 2; opacity: 0; appearance: none; position: absolute; inset-block-start: 0; inset-block-end: 0;
  inset-inline-start: 0; width: 100%; margin: 0; padding: 0; cursor: inherit; border: none; line-height: inherit;
}
.rdp-dropdown:focus-visible ~ .rdp-caption_label { outline: 5px auto Highlight; outline: 5px auto -webkit-focus-ring-color; }
.rdp-dropdown_root { position: relative; display: inline-flex; align-items: center; }
.rdp-dropdown_root[data-disabled="true"] .rdp-chevron { opacity: var(--rdp-disabled-opacity); }
.rdp-month_caption { display: flex; align-content: center; height: var(--rdp-nav-height); font-weight: bold; font-size: large; }
.rdp-months { position: relative; display: flex; flex-wrap: wrap; gap: var(--rdp-months-gap); max-width: fit-content; }
.rdp-month_grid { border-collapse: collapse; }
.rdp-nav { position: absolute; inset-block-start: 0; inset-inline-end: 0; display: flex; align-items: center; height: var(--rdp-nav-height); }
.rdp-weekday {
  opacity: var(--rdp-weekday-opacity); padding: var(--rdp-weekday-padding); font-weight: 500; font-size: smaller;
  text-align: var(--rdp-weekday-text-align); text-transform: var(--rdp-weekday-text-transform);
}
.rdp-today:not(.rdp-outside) { color: var(--rdp-today-color); }
.rdp-selected { font-weight: bold; font-size: large; }
.rdp-selected .rdp-day_button { border: var(--rdp-selected-border); }
.rdp-outside { opacity: var(--rdp-outside-opacity); }
.rdp-disabled:not(.rdp-selected) { opacity: var(--rdp-disabled-opacity); }
.rdp-hidden { visibility: hidden; color: var(--rdp-range_start-color); }
.rdp-range_start { background: var(--rdp-range_start-background); }
.rdp-range_start .rdp-day_button { background-color: var(--rdp-range_start-date-background-color); color: var(--rdp-range_start-color); }
.rdp-range_middle { background-color: var(--rdp-range_middle-background-color); }
.rdp-range_middle .rdp-day_button { border: unset; border-radius: unset; color: var(--rdp-range_middle-color); }
.rdp-range_end { background: var(--rdp-range_end-background); color: var(--rdp-range_end-color); }
.rdp-range_end .rdp-day_button { color: var(--rdp-range_start-color); background-color: var(--rdp-range_end-date-background-color); }
.rdp-range_start.rdp-range_end { background: revert; }
.zen-calendar .rdp-day_button, .zen-calendar .rdp-weekday { font-size: 14px; }
`;

/**
 * Calendar — the Angular port of React's `<Calendar>`, which is
 * react-day-picker styled. There is no day-picker for Angular, so the month
 * grid is written out to react-day-picker's DOM, classes, ARIA and keys, and
 * its stylesheet ships with the component: the same 44px cells, the same
 * `rdp-*` hooks, the same `data-*` modifiers a test or a stylesheet reads.
 *
 *   <zen-calendar mode="single" [(selected)]="date" />
 *   <zen-calendar mode="range" [(selected)]="range" [numberOfMonths]="2" />
 *   <zen-calendar [disabled]="{ before: today }" [weekStartsOn]="1" locale="de-DE" />
 *
 * Each month is a `role="grid"` table labelled by its caption (a polite live
 * region, so turning the page is announced); a chosen day's cell carries
 * `aria-selected`, a disabled day's button is disabled. One day is the tab
 * stop — the focused one, else the chosen one, else today. Keys between days:
 * ← → a day (mirrored right to left), ↑ ↓ a week, Home / End the week's ends,
 * PageUp / PageDown a month (Shift: a year), Enter / Space choose. Crossing
 * the shown months turns the page; disabled and hidden days are skipped.
 *
 * `(selectedChange)` is React's `onSelect`, `(monthChange)` its `onMonthChange`.
 * A range is anchored and re-anchored by react-day-picker's own rule (a click
 * before the start moves the start; a click after it moves the end). As in
 * React there is no hover preview of the range being picked.
 *
 * Locale: `locale` is a BCP 47 tag (React's day-picker takes a date-fns locale
 * object). It names the month captions and the day labels and, unless
 * `weekStartsOn` is set, picks the first day of the week. Without it the
 * nearest LocaleProvider's locale is used, else en-US as in React, and the
 * weekday headers come from the message catalogue (`calendar.weekday.*`).
 */
@Component({
  selector: "zen-calendar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: CALENDAR_CSS,
  host: {
    "[class]": "classes()",
    "[attr.lang]": "lang()",
    "[attr.dir]": "dir() ?? null",
    "[attr.data-mode]": "mode()",
    "[attr.data-required]": "required() ? 'true' : null",
    "[attr.data-multiple-months]": "numberOfMonths() > 1 ? 'true' : null",
  },
  template: `
    <div class="rdp-months">
      <nav class="rdp-nav">
        <button
          type="button"
          class="rdp-button_previous"
          [attr.tabindex]="previousMonth() ? null : -1"
          [attr.aria-disabled]="previousMonth() ? null : 'true'"
          [attr.aria-label]="loc.t('calendar.previousMonth')"
          (click)="goToPrevious()"
        >
          <svg class="rdp-chevron" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <polygon points="16 18.112 9.81111111 12 16 5.87733333 14.0888889 4 6 12 14.0888889 20" />
          </svg>
        </button>
        <button
          type="button"
          class="rdp-button_next"
          [attr.tabindex]="nextMonth() ? null : -1"
          [attr.aria-disabled]="nextMonth() ? null : 'true'"
          [attr.aria-label]="loc.t('calendar.nextMonth')"
          (click)="goToNext()"
        >
          <svg class="rdp-chevron" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <polygon points="8 18.112 14.18888889 12 8 5.87733333 9.91111111 4 18 12 9.91111111 20" />
          </svg>
        </button>
      </nav>
      @for (m of months(); track m.key) {
        <div class="rdp-month">
          <div class="rdp-month_caption">
            @if (captionLayout() === "dropdown") {
              <!-- react-day-picker's DropdownNav: each select sits invisibly over its label, so the label is what shows. -->
              <div class="rdp-dropdowns" [style.flex-direction]="yearFirst() ? 'row-reverse' : null">
                <span class="rdp-dropdown_root">
                  <select class="rdp-dropdown rdp-months_dropdown" [attr.aria-label]="loc.t('calendar.month')" (change)="onCaptionSelect($event, m, 'month')">
                    @for (o of m.monthOptions; track o.value) {
                      <option [value]="o.value" [selected]="o.value === m.monthIndex" [disabled]="o.disabled">{{ o.label }}</option>
                    }
                  </select>
                  <span class="rdp-caption_label" aria-hidden="true">{{ m.monthOptions[m.monthIndex]!.label }}<svg class="rdp-chevron" width="18" height="18" viewBox="0 0 24 24"><polygon points="6.77 8 12.5 13.57 18.24 8 20 9.72 12.5 17 5 9.72" /></svg></span>
                </span>
                <span class="rdp-dropdown_root">
                  <select class="rdp-dropdown rdp-years_dropdown" [attr.aria-label]="loc.t('calendar.year')" (change)="onCaptionSelect($event, m, 'year')">
                    @for (y of years(); track y) {
                      <option [value]="y" [selected]="y === m.year">{{ y }}</option>
                    }
                  </select>
                  <span class="rdp-caption_label" aria-hidden="true">{{ m.year }}<svg class="rdp-chevron" width="18" height="18" viewBox="0 0 24 24"><polygon points="6.77 8 12.5 13.57 18.24 8 20 9.72 12.5 17 5 9.72" /></svg></span>
                </span>
                <span role="status" aria-live="polite" style="border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; width: 1px; white-space: nowrap; word-wrap: normal">{{ m.caption }}</span>
              </div>
            } @else {
              <span class="rdp-caption_label" role="status" aria-live="polite">{{ m.caption }}</span>
            }
          </div>
          <table role="grid" class="rdp-month_grid" [attr.aria-multiselectable]="mode() !== 'single'" [attr.aria-label]="m.caption">
            <thead aria-hidden="true">
              <tr class="rdp-weekdays">
                @for (w of weekdays(); track w.day) {
                  <th class="rdp-weekday" scope="col" [attr.aria-label]="w.long">{{ w.short }}</th>
                }
              </tr>
            </thead>
            <tbody class="rdp-weeks">
              @for (week of m.weeks; track week.key) {
                <tr class="rdp-week">
                  @for (d of week.days; track d.iso) {
                    <td
                      role="gridcell"
                      [attr.class]="dayClass(d)"
                      [attr.aria-selected]="d.selected || null"
                      [attr.data-day]="d.iso"
                      [attr.data-month]="d.outsideMonth"
                      [attr.data-selected]="d.selected || null"
                      [attr.data-disabled]="d.disabled || null"
                      [attr.data-hidden]="d.hidden || null"
                      [attr.data-outside]="d.outside || null"
                      [attr.data-focused]="d.focused || null"
                      [attr.data-today]="d.today || null"
                    >
                      @if (!d.hidden) {
                        <button
                          type="button"
                          class="rdp-day_button"
                          [disabled]="!d.focused && d.disabled"
                          [attr.aria-disabled]="(d.focused && d.disabled) || null"
                          [attr.aria-current]="d.today ? 'date' : null"
                          [tabIndex]="isFocusTarget(d) ? 0 : -1"
                          [attr.aria-label]="dayLabel(d.date)"
                          (click)="onDayClick(d)"
                          (focus)="focused.set(d.date)"
                          (blur)="onDayBlur(d)"
                          (keydown)="onDayKeyDown($event, d)"
                        >
                          {{ d.date.getDate() }}
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class Calendar implements OnInit {
  /** "single" (default), "multiple" or "range": what a click selects. */
  readonly mode = input<"single" | "multiple" | "range">("single");
  /** Two-way: `[(selected)]` — a Date (single), Dates (multiple), a DateRange (range). */
  readonly selected = model<CalendarSelected | undefined>(undefined);
  /** A selection cannot be cleared by clicking it again. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Range: the fewest nights / multiple: the fewest days. */
  readonly min = input(0, { transform: numberAttribute });
  /** Range: the most nights / multiple: the most days. */
  readonly max = input(0, { transform: numberAttribute });
  /** Range: a range that would span a disabled day starts over at the clicked day. */
  readonly excludeDisabled = input(false, { transform: booleanAttribute });
  /** Days that cannot be chosen: a Matcher, or several. */
  readonly disabled = input<Matcher | Matcher[]>();
  /** Days not shown at all. */
  readonly hidden = input<Matcher | Matcher[]>();
  /** Two-way: `[(month)]` — the first month shown (controlled). */
  readonly month = model<Date | undefined>(undefined);
  /** The month to open on, read once. Default: today's month. */
  readonly defaultMonth = input<Date>();
  /** The earliest month navigation reaches. With captionLayout "dropdown", default January 100 years back. */
  readonly startMonth = input<Date>();
  /** The latest month navigation reaches. With captionLayout "dropdown", default December this year. */
  readonly endMonth = input<Date>();
  /**
   * How a month is named. "label" (default, as before): the month and year as
   * text. "dropdown": a month and a year select, react-day-picker's, so a date
   * of birth is two picks rather than hundreds of clicks on "Previous month".
   */
  readonly captionLayout = input<"label" | "dropdown">("label");
  /** Months shown side by side. Default 1. */
  readonly numberOfMonths = input(1, { transform: numberAttribute });
  /** Show the neighbouring months' days in the first and last weeks. */
  readonly showOutsideDays = input(false, { transform: booleanAttribute });
  /** Always six weeks a month, so the height never jumps. */
  readonly fixedWeeks = input(false, { transform: booleanAttribute });
  /** First day of the week, 0 (Sunday) to 6. Default: the locale's when `locale` is set, else Sunday. */
  readonly weekStartsOn = input<number | undefined>(undefined);
  /** BCP 47 tag for month and day names (React's day-picker takes a date-fns locale). */
  readonly locale = input<string>();
  /** Writes `dir` on the calendar. The arrow keys follow the direction the calendar is laid out in either way. */
  readonly dir = input<"ltr" | "rtl">();
  /** The day marked as today. Default: now. */
  readonly today = input<Date>();
  /** Focus the tab-stop day when the calendar is first shown. */
  readonly autoFocus = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /** The day that has focus. */
  protected readonly focused = signal<Date | null>(null);
  private readonly lastFocused = signal<Date | null>(null);

  protected readonly classes = computed(() =>
    cn(
      "rdp-root zen-calendar zen-block zen-p-3 zen-[--rdp-accent-color:var(--zen-color-primary)] zen-[--rdp-accent-background-color:var(--zen-color-primary-soft)]",
      this.userClass(),
    ),
  );
  protected readonly lang = computed(() => this.locale() ?? this.loc.locale() ?? "en-US");
  private readonly wso = computed(() => {
    const set = this.weekStartsOn();
    if (set !== undefined) return ((set % 7) + 7) % 7;
    const tag = this.locale();
    if (!tag) return 0;
    try {
      const l = new Intl.Locale(tag) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
      const first = l.getWeekInfo?.().firstDay ?? l.weekInfo?.firstDay;
      return first === undefined ? 0 : first % 7;
    } catch {
      return 0;
    }
  });
  private readonly dayFormat = computed(
    () => new Intl.DateTimeFormat(this.lang(), { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
  );
  protected readonly weekdays = computed(() => {
    const named = this.locale() ?? this.loc.locale();
    const long = new Intl.DateTimeFormat(this.lang(), { weekday: "long" });
    const short = new Intl.DateTimeFormat(this.lang(), { weekday: "short" });
    // 2026-03-01 is a Sunday.
    return Array.from({ length: 7 }, (_, i) => {
      const day = (this.wso() + i) % 7;
      const date = new Date(2026, 2, 1 + day);
      return { day, long: long.format(date), short: named ? short.format(date) : this.loc.t(WEEKDAY_KEYS[day]!) };
    });
  });

  /** The first month shown. */
  protected readonly firstMonth = computed(() => monthStart(this.month() ?? this.initialMonth()));
  // react-day-picker's getNavMonths: the dropdown's year select needs both ends.
  private readonly navStart = computed(() => {
    const s = this.startMonth();
    if (s) return monthStart(s);
    if (this.captionLayout() !== "dropdown") return undefined;
    return new Date((this.today() ?? new Date()).getFullYear() - 100, 0, 1);
  });
  private readonly navEnd = computed(() => {
    const e = this.endMonth();
    if (e) return monthStart(e);
    if (this.captionLayout() !== "dropdown") return undefined;
    return new Date((this.today() ?? new Date()).getFullYear(), 11, 1);
  });
  /** The year select's options: navStart's year to navEnd's. */
  protected readonly years = computed(() => {
    const from = this.navStart()?.getFullYear() ?? this.firstMonth().getFullYear();
    const to = this.navEnd()?.getFullYear() ?? this.firstMonth().getFullYear();
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
  });
  /** The locale writes the year before the month (ja, zh, ko, hu…): react-day-picker's getMonthYearOrder. */
  protected readonly yearFirst = computed(() => {
    const parts = new Intl.DateTimeFormat(this.lang(), { month: "long", year: "numeric" }).formatToParts(new Date(2026, 0, 1));
    return parts.findIndex((p) => p.type === "year") < parts.findIndex((p) => p.type === "month");
  });
  protected readonly previousMonth = computed(() => {
    const prev = addMonths(this.firstMonth(), -1);
    const start = this.navStart();
    return start && monthDiff(this.firstMonth(), start) <= 0 ? null : prev;
  });
  protected readonly nextMonth = computed(() => {
    const end = this.navEnd();
    if (end && monthDiff(end, this.firstMonth()) < this.numberOfMonths()) return null;
    return addMonths(this.firstMonth(), 1);
  });

  private readonly todayDate = computed(() => day0(this.today() ?? new Date()));

  /** Every month shown, its weeks and the modifiers of each day. */
  protected readonly months = computed<MonthView[]>(() => {
    const wso = this.wso();
    const caption = new Intl.DateTimeFormat(this.lang(), { month: "long", year: "numeric" });
    const monthName = new Intl.DateTimeFormat(this.lang(), { month: "long" });
    const sel = this.selected();
    const mode = this.mode();
    const focused = this.focused();
    const start = this.navStart();
    const endBound = this.navEnd() ? addDays(addMonths(this.navEnd()!, 1), -1) : undefined;
    const out: MonthView[] = [];
    for (let i = 0; i < Math.max(1, this.numberOfMonths()); i++) {
      const m = addMonths(this.firstMonth(), i);
      const last = addDays(addMonths(m, 1), -1);
      const first = weekStart(m, wso);
      let n = dayDiff(weekEnd(last, wso), first) + 1;
      if (this.fixedWeeks() && n < 42) n = 42;
      const weeks: MonthView["weeks"] = [];
      for (let w = 0; w < n / 7; w++) {
        const days: DayCell[] = [];
        for (let k = 0; k < 7; k++) {
          const date = addDays(first, w * 7 + k);
          const outside = date.getMonth() !== m.getMonth();
          const hidden =
            matches(date, this.hidden()) ||
            (!!start && dayDiff(date, start) < 0) ||
            (!!endBound && dayDiff(date, endBound) > 0) ||
            (!this.showOutsideDays() && outside);
          const range = mode === "range" && isRange(sel) ? sel : undefined;
          days.push({
            date,
            iso: iso(date),
            outsideMonth: outside ? iso(date).slice(0, 7) : null,
            outside,
            hidden,
            disabled: matches(date, this.disabled()),
            today: sameDay(date, this.todayDate()),
            selected: this.isSelected(date, sel, mode),
            focused: !hidden && sameDay(date, focused) && !outside,
            rangeStart: !!range?.from && !!range.to && sameDay(date, range.from),
            rangeEnd: !!range?.from && !!range.to && sameDay(date, range.to),
            rangeMiddle: !!range && rangeIncludes(range, date, true),
          });
        }
        weeks.push({ key: iso(days[0]!.date), days });
      }
      // react-day-picker's getMonthOptions: the twelve months of the shown year, those outside navigation disabled.
      const monthOptions = Array.from({ length: 12 }, (_, k) => {
        const at = new Date(m.getFullYear(), k, 1);
        return {
          value: k,
          label: monthName.format(at),
          disabled: (!!start && monthDiff(at, start) < 0) || (!!this.navEnd() && monthDiff(at, this.navEnd()!) > 0),
        };
      });
      out.push({ key: iso(m), caption: caption.format(m), weeks, offset: i, monthIndex: m.getMonth(), year: m.getFullYear(), monthOptions });
    }
    return out;
  });

  /** The day that is the tab stop — react-day-picker's calculateFocusTarget. */
  private readonly focusTarget = computed<Date | null>(() => {
    const days = this.months().flatMap((m) => m.weeks.flatMap((w) => w.days));
    const focusable = days.filter((d) => !d.disabled && !d.hidden && !d.outside);
    const last = this.lastFocused();
    let best: DayCell | undefined;
    let rank = -1;
    for (const d of focusable) {
      const r = d.focused ? 3 : sameDay(last, d.date) ? 2 : d.selected ? 1 : d.today ? 0 : -1;
      if (r > rank) {
        best = d;
        rank = r;
      }
    }
    return (best ?? focusable[0])?.date ?? null;
  });

  private initialMonth = signal<Date>(new Date());

  constructor() {
    // React's DayButton focuses itself when it becomes the focused day.
    afterRenderEffect(() => {
      const f = this.focused();
      if (!f) return;
      const btn = this.dayButton(f);
      if (btn && document.activeElement !== btn) btn.focus();
    });
  }

  ngOnInit(): void {
    // react-day-picker's getInitialMonth: month, else defaultMonth, else today; kept in range.
    let m = monthStart(this.month() ?? this.defaultMonth() ?? this.today() ?? new Date());
    const end = this.navEnd();
    const n = this.numberOfMonths();
    if (end && monthDiff(end, m) < n - 1) m = addMonths(end, -(n - 1));
    const start = this.navStart();
    if (start && monthDiff(m, start) < 0) m = start;
    this.initialMonth.set(m);
    if (this.autoFocus()) this.focused.set(this.focusTarget());
  }

  private isSelected(d: Date, sel: CalendarSelected | undefined, mode: string): boolean {
    if (!sel) return false;
    if (mode === "multiple") return Array.isArray(sel) && sel.some((s) => sameDay(s, d));
    if (mode === "range") return isRange(sel) && rangeIncludes(sel, d);
    return sel instanceof Date && sameDay(sel, d);
  }

  protected isFocusTarget(d: DayCell): boolean {
    return !d.outside && sameDay(this.focusTarget(), d.date);
  }

  protected dayClass(d: DayCell): string {
    // react-day-picker's order: the day, then focused, disabled, hidden, outside, today, then the selection.
    const c = ["rdp-day"];
    if (d.focused) c.push("rdp-focused");
    if (d.disabled) c.push("rdp-disabled");
    if (d.hidden) c.push("rdp-hidden");
    if (d.outside) c.push("rdp-outside");
    if (d.today) c.push("rdp-today");
    if (d.selected) c.push("rdp-selected");
    if (d.rangeStart) c.push("rdp-range_start");
    if (d.rangeEnd) c.push("rdp-range_end");
    if (d.rangeMiddle) c.push("rdp-range_middle");
    return c.join(" ");
  }

  protected dayLabel(d: Date): string {
    return this.dayFormat().format(d);
  }

  private dayButton(d: Date): HTMLButtonElement | null {
    const at = iso(d);
    return (
      this.host.querySelector<HTMLButtonElement>(`td[data-day="${at}"]:not([data-outside]) > button`) ??
      this.host.querySelector<HTMLButtonElement>(`td[data-day="${at}"] > button`)
    );
  }

  /** Show `date`'s month first, within startMonth / endMonth. */
  goToMonth(date: Date): void {
    let m = monthStart(date);
    const start = this.navStart();
    const end = this.navEnd();
    if (start && monthDiff(m, start) < 0) m = start;
    if (end && monthDiff(m, end) > 0) m = end;
    this.month.set(m);
  }

  /** react-day-picker's handleMonthChange / handleYearChange: the picked month, less this one's place among those shown. */
  protected onCaptionSelect(e: Event, m: MonthView, part: "month" | "year"): void {
    const v = Number((e.target as HTMLSelectElement).value);
    const picked = part === "month" ? new Date(m.year, v, 1) : new Date(v, m.monthIndex, 1);
    this.goToMonth(addMonths(picked, -m.offset));
  }

  protected goToPrevious(): void {
    const p = this.previousMonth();
    if (p) this.goToMonth(p);
  }

  protected goToNext(): void {
    const n = this.nextMonth();
    if (n) this.goToMonth(n);
  }

  protected onDayBlur(d: DayCell): void {
    // A key already moved the focused day on (its button may be leaving the
    // DOM with the page it was on): that blur is not focus leaving the grid.
    if (!sameDay(this.focused(), d.date)) return;
    this.lastFocused.set(d.date);
    this.focused.set(null);
  }

  protected onDayClick(d: DayCell): void {
    this.focused.set(d.date);
    const sel = this.selected();
    const mode = this.mode();
    if (mode === "multiple") {
      const list = Array.isArray(sel) ? sel : [];
      if (list.some((s) => sameDay(s, d.date))) {
        if (list.length === this.min() || (this.required() && list.length === 1)) return;
        this.selected.set(list.filter((s) => !sameDay(s, d.date)));
      } else {
        this.selected.set(this.max() && list.length === this.max() ? [d.date] : [...list, d.date]);
      }
      return;
    }
    if (mode === "range") {
      let next = addToRange(d.date, isRange(sel) ? sel : undefined, this.min(), this.max(), this.required());
      const rules = this.disabled();
      if (this.excludeDisabled() && rules && next?.from && next.to) {
        for (let x = next.from; dayDiff(next.to, x) >= 0; x = addDays(x, 1)) {
          if (matches(x, rules)) {
            next = { from: d.date, to: undefined };
            break;
          }
        }
      }
      this.selected.set(next);
      return;
    }
    const current = sel instanceof Date ? sel : undefined;
    this.selected.set(!this.required() && sameDay(current, d.date) ? undefined : d.date);
  }

  protected onDayKeyDown(e: KeyboardEvent, d: DayCell): void {
    const rtl = this.dir() === "rtl" || getComputedStyle(e.currentTarget as Element).direction === "rtl";
    const keys: Record<string, [MoveBy, 1 | -1]> = {
      ArrowLeft: [e.shiftKey ? "month" : "day", rtl ? 1 : -1],
      ArrowRight: [e.shiftKey ? "month" : "day", rtl ? -1 : 1],
      ArrowDown: [e.shiftKey ? "year" : "week", 1],
      ArrowUp: [e.shiftKey ? "year" : "week", -1],
      PageUp: [e.shiftKey ? "year" : "month", -1],
      PageDown: [e.shiftKey ? "year" : "month", 1],
      Home: ["startOfWeek", -1],
      End: ["endOfWeek", 1],
    };
    const move = keys[e.key];
    if (!move) return;
    e.preventDefault();
    e.stopPropagation();
    const next = this.nextFocus(move[0], move[1], d.date);
    if (!next) return;
    // Turn the page when the day is not in a month on screen.
    const shown = this.months().some((m) => m.weeks.some((w) => w.days.some((x) => !x.outside && sameDay(x.date, next))));
    if (!shown) this.goToMonth(next);
    this.focused.set(next);
    // On this page already: focus it now, so a key pressed before the next
    // render (Enter, straight after an arrow) lands on the new day.
    if (shown) this.dayButton(next)?.focus();
  }

  /** react-day-picker's getNextFocus: the move, kept within the months navigation reaches, skipping disabled and hidden days. */
  private nextFocus(by: MoveBy, dir: 1 | -1, from: Date, attempt = 0): Date | null {
    if (attempt > 365) return null;
    const wso = this.wso();
    let to =
      by === "day"
        ? addDays(from, dir)
        : by === "week"
          ? addDays(from, 7 * dir)
          : by === "month"
            ? addMonths(from, dir)
            : by === "year"
              ? addMonths(from, 12 * dir)
              : by === "startOfWeek"
                ? weekStart(from, wso)
                : weekEnd(from, wso);
    const start = this.navStart();
    const endM = this.navEnd();
    if (dir < 0 && start && dayDiff(to, start) < 0) to = start;
    if (dir > 0 && endM) {
      const end = addDays(addMonths(endM, 1), -1);
      if (dayDiff(to, end) > 0) to = end;
    }
    if (matches(to, this.disabled()) || matches(to, this.hidden())) {
      if (sameDay(to, from)) return null;
      return this.nextFocus(by, dir, to, attempt + 1);
    }
    return to;
  }

  /** Focus the tab-stop day (the chosen one, else today). */
  focus(): void {
    const t = this.focusTarget();
    if (t) this.focused.set(t);
  }
}

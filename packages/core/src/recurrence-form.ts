/**
 * The logic behind RecurrencePicker and ReminderPicker, with no DOM in it.
 *
 * A recurrence picker is a form over an RRULE string. The dangerous part is
 * not drawing the form; it is the round trip. A picker that opens a rule it
 * cannot show and writes back its own nearest guess has silently changed the
 * caller's data ("every second Wednesday" saved as "every Wednesday"). So a
 * rule this form cannot represent comes back as `custom: true` and the picker
 * keeps it, untouched, until the user deliberately picks something else.
 *
 * Every binding renders these functions; scripts/check-recurrence-form.ts pins
 * them.
 */
import {
  formatRRule,
  parseRRule,
  type RecurrenceRule,
  type Weekday,
} from "./event-calendar";
import type { MessageKey } from "./messages";
import { registerMessages } from "./message-registry";
import { CALENDAR_MESSAGES } from "./messages-calendar";

// describeRecurrence and describeReminder are public on their own, so the words
// they ask for are registered here too, not only by the pickers.
registerMessages(CALENDAR_MESSAGES);

export type RecurrenceFrequencyChoice = "none" | "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
export type MonthlyMode = "day" | "nth" | "lastWeekday" | "lastDay";
export type RecurrenceEnd = "never" | "count" | "until";

export interface RecurrenceForm {
  freq: RecurrenceFrequencyChoice;
  /** Every N days / weeks / months / years. */
  interval: number;
  /** WEEKLY: the days, 0 = Sunday. Never written empty. */
  weekdays: Weekday[];
  /** MONTHLY: which of `monthlyChoices(start)` was picked. */
  monthly: MonthlyMode;
  end: RecurrenceEnd;
  /** `end: "count"`: total occurrences. */
  count: number;
  /** `end: "until"`: the last day it may happen on (its time is ignored). */
  until: Date | null;
}

/** One of the monthly options a start date allows. */
export interface MonthlyChoice {
  mode: MonthlyMode;
  /** "day": the day of the month. */
  day?: number;
  /** "nth": 1–4. */
  nth?: number;
  /** "nth" and "lastWeekday": the start's weekday. */
  weekday?: Weekday;
}

const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
const clampInt = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? Math.round(value) : min));

export const MAX_INTERVAL = 99;
export const MAX_COUNT = 999;

export function defaultRecurrenceForm(start: Date): RecurrenceForm {
  return {
    freq: "none",
    interval: 1,
    weekdays: [start.getDay() as Weekday],
    monthly: "day",
    end: "never",
    count: 10,
    until: null,
  };
}

/**
 * What "monthly" can mean for this start date, in the order to offer them.
 *
 * Only true statements: the 21st of a month that is a third Tuesday offers
 * "day 21" and "the third Tuesday", never "the second Wednesday". A fifth
 * weekday is offered only as "the last", because a fifth Tuesday does not
 * exist in most months and a rule for it would skip them silently. "The last
 * day" is offered only on the last day.
 */
export function monthlyChoices(start: Date): MonthlyChoice[] {
  const day = start.getDate();
  const weekday = start.getDay() as Weekday;
  const nth = Math.ceil(day / 7);
  const out: MonthlyChoice[] = [{ mode: "day", day }];
  if (nth <= 4) out.push({ mode: "nth", nth, weekday });
  if (day + 7 > daysInMonth(start)) out.push({ mode: "lastWeekday", weekday });
  if (day === daysInMonth(start)) out.push({ mode: "lastDay" });
  return out;
}

/** Weekdays in week order (Monday first), as an RRULE lists them. */
const weekOrder = (days: Weekday[]): Weekday[] =>
  [...new Set(days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));

/**
 * The RRULE the form describes, or null for "does not repeat".
 *
 * Defensive by design: an interval or count outside its range is clamped, a
 * weekly rule with no days takes the start's weekday, and a monthly mode the
 * start date cannot have falls back to its day of the month. The form can be
 * in any state mid-edit; the rule it produces is always valid.
 */
export function ruleFromRecurrenceForm(form: RecurrenceForm, start: Date): string | null {
  if (form.freq === "none") return null;
  const rule: RecurrenceRule = { freq: form.freq, interval: clampInt(form.interval, 1, MAX_INTERVAL) };
  if (form.freq === "WEEKLY") {
    const days = form.weekdays.length > 0 ? form.weekdays : [start.getDay() as Weekday];
    rule.byDay = weekOrder(days).map((weekday) => ({ weekday }));
  }
  if (form.freq === "MONTHLY") {
    const choice = monthlyChoices(start).find((c) => c.mode === form.monthly) ?? { mode: "day" };
    if (choice.mode === "nth") rule.byDay = [{ weekday: choice.weekday!, nth: choice.nth! }];
    else if (choice.mode === "lastWeekday") rule.byDay = [{ weekday: choice.weekday!, nth: -1 }];
    else if (choice.mode === "lastDay") rule.byMonthDay = [-1];
  }
  if (form.end === "count") rule.count = clampInt(form.count, 1, MAX_COUNT);
  if (form.end === "until" && form.until) {
    const u = form.until;
    // Written as a DATE: the whole of that day.
    rule.until = new Date(u.getFullYear(), u.getMonth(), u.getDate(), 23, 59, 59, 999);
  }
  return formatRRule(rule);
}

/**
 * The form for a rule, and whether the form can represent it at all.
 *
 * `custom: true` means "show this rule as it is and do not touch it": the
 * returned form is the defaults, for the moment the user chooses to replace it.
 * The test is a round trip, not a list of supported keys: a rule is
 * representable exactly when the form built from it writes the same rule back.
 */
export function recurrenceFormFromRule(
  text: string | null | undefined,
  start: Date,
): { form: RecurrenceForm; custom: boolean } {
  const fallback = defaultRecurrenceForm(start);
  if (!text || !text.trim()) return { form: fallback, custom: false };
  let rule: RecurrenceRule;
  try {
    rule = parseRRule(text);
  } catch {
    return { form: fallback, custom: true };
  }

  const form: RecurrenceForm = {
    ...fallback,
    freq: rule.freq,
    interval: rule.interval ?? 1,
    end: rule.count !== undefined ? "count" : rule.until !== undefined ? "until" : "never",
    count: rule.count ?? fallback.count,
    until: rule.until ? new Date(rule.until.getFullYear(), rule.until.getMonth(), rule.until.getDate()) : null,
  };
  if (rule.freq === "WEEKLY") {
    form.weekdays = rule.byDay?.length ? rule.byDay.map((d) => d.weekday) : [start.getDay() as Weekday];
  }
  if (rule.freq === "MONTHLY") {
    const d = rule.byDay?.[0];
    if (rule.byMonthDay?.length === 1 && rule.byMonthDay[0] === -1) form.monthly = "lastDay";
    else if (d && d.nth === -1) form.monthly = "lastWeekday";
    else if (d && d.nth !== undefined) form.monthly = "nth";
    else form.monthly = "day";
  }

  const written = ruleFromRecurrenceForm(form, start);
  const original = formatRRule(rule);
  // BYMONTHDAY of the start's own day is the same rule as no BY part at all.
  const sameDay = rule.freq === "MONTHLY" && rule.byMonthDay?.length === 1 && rule.byMonthDay[0] === start.getDate() && !rule.byDay;
  const equivalent =
    written === original ||
    (sameDay && written === formatRRule({ ...rule, byMonthDay: undefined })) ||
    (rule.freq === "WEEKLY" && !rule.byDay?.length && written === formatRRule({ ...rule, byDay: [{ weekday: start.getDay() as Weekday }] }));
  return equivalent ? { form, custom: false } : { form: fallback, custom: true };
}

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

const EVERY: Record<Exclude<RecurrenceFrequencyChoice, "none">, MessageKey> = {
  DAILY: "recurrence.everyDays",
  WEEKLY: "recurrence.everyWeeks",
  MONTHLY: "recurrence.everyMonths",
  YEARLY: "recurrence.everyYears",
};
const NTH: Record<number, MessageKey> = {
  1: "recurrence.nth1",
  2: "recurrence.nth2",
  3: "recurrence.nth3",
  4: "recurrence.nth4",
  [-1]: "recurrence.nthLast",
};

/** A known Sunday, so weekday N is this date + N. */
const SUNDAY = new Date(2026, 0, 4);
const weekdayName = (weekday: Weekday, locale?: string) =>
  new Intl.DateTimeFormat(locale, { weekday: "long" }).format(new Date(SUNDAY.getFullYear(), SUNDAY.getMonth(), SUNDAY.getDate() + weekday));

/**
 * "Every 2 weeks on Monday and Wednesday, until 31 Aug 2026", in the caller's
 * words (`t` is a binding's useLocale().t) and the locale's names and lists.
 * A rule the form cannot represent is "Custom rule", never a near miss.
 */
export function describeRecurrence(
  text: string | null | undefined,
  start: Date,
  options: { locale?: string; t: Translate },
): string {
  const { t, locale } = options;
  if (!text || !text.trim()) return t("recurrence.none");
  const { form, custom } = recurrenceFormFromRule(text, start);
  if (custom || form.freq === "none") return t("recurrence.custom");

  const every = t(EVERY[form.freq], { n: form.interval });
  let phrase = every;
  if (form.freq === "WEEKLY") {
    const days = new Intl.ListFormat(locale, { type: "conjunction", style: "long" }).format(
      weekOrder(form.weekdays).map((d) => weekdayName(d, locale)),
    );
    phrase = t("recurrence.on", { every, when: days });
  } else if (form.freq === "MONTHLY") {
    const choice = monthlyChoices(start).find((c) => c.mode === form.monthly) ?? { mode: "day" as const, day: start.getDate() };
    if (choice.mode === "day") phrase = t("recurrence.onDay", { every, day: choice.day ?? start.getDate() });
    else if (choice.mode === "lastDay") phrase = t("recurrence.onLastDay", { every });
    else {
      phrase = t("recurrence.onNth", {
        every,
        nth: t(NTH[choice.mode === "lastWeekday" ? -1 : choice.nth!]),
        weekday: weekdayName(choice.weekday!, locale),
      });
    }
  } else if (form.freq === "YEARLY") {
    phrase = t("recurrence.on", {
      every,
      when: new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(start),
    });
  }

  if (form.end === "count") return t("recurrence.times", { rule: phrase, count: form.count });
  if (form.end === "until" && form.until) {
    return t("recurrence.until", {
      rule: phrase,
      date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(form.until),
    });
  }
  return phrase;
}

/* ------------------------------------------------------------------------ *
 * Reminders: minutes before the start.
 * ------------------------------------------------------------------------ */

export type ReminderUnit = "minutes" | "hours" | "days" | "weeks";

const UNIT_MINUTES: Record<ReminderUnit, number> = { minutes: 1, hours: 60, days: 1440, weeks: 10080 };

/** The reminders offered in the picker's Add list, in minutes. */
export const REMINDER_PRESETS: readonly number[] = [0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080];

/** Sorted, de-duplicated, whole and never negative: the shape every reminder list leaves a picker in. */
export function normalizeReminders(minutes: number[]): number[] {
  return [...new Set(minutes.filter((m) => Number.isFinite(m) && m >= 0 && Number.isInteger(m)))].sort((a, b) => a - b);
}

/** 120 -> 2 hours, 90 -> 90 minutes: the largest unit that divides it exactly. */
export function reminderParts(minutes: number): { amount: number; unit: ReminderUnit } {
  if (minutes <= 0) return { amount: 0, unit: "minutes" };
  for (const unit of ["weeks", "days", "hours"] as const) {
    if (minutes % UNIT_MINUTES[unit] === 0) return { amount: minutes / UNIT_MINUTES[unit], unit };
  }
  return { amount: minutes, unit: "minutes" };
}

export function reminderToMinutes(amount: number, unit: ReminderUnit): number {
  return Math.max(0, Math.round(amount) * UNIT_MINUTES[unit]);
}

const REMINDER_KEY: Record<ReminderUnit, MessageKey> = {
  minutes: "reminder.minutes",
  hours: "reminder.hours",
  days: "reminder.days",
  weeks: "reminder.weeks",
};

/** "10 minutes before", "1 day before", "At the start". */
export function describeReminder(minutes: number, t: Translate): string {
  if (minutes <= 0) return t("reminder.atStart");
  const { amount, unit } = reminderParts(minutes);
  return t(REMINDER_KEY[unit], { n: amount });
}

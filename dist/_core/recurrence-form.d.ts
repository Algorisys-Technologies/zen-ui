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
import { type Weekday } from "./event-calendar";
import type { MessageKey } from "./messages";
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
export declare const MAX_INTERVAL = 99;
export declare const MAX_COUNT = 999;
export declare function defaultRecurrenceForm(start: Date): RecurrenceForm;
/**
 * What "monthly" can mean for this start date, in the order to offer them.
 *
 * Only true statements: the 21st of a month that is a third Tuesday offers
 * "day 21" and "the third Tuesday", never "the second Wednesday". A fifth
 * weekday is offered only as "the last", because a fifth Tuesday does not
 * exist in most months and a rule for it would skip them silently. "The last
 * day" is offered only on the last day.
 */
export declare function monthlyChoices(start: Date): MonthlyChoice[];
/**
 * The RRULE the form describes, or null for "does not repeat".
 *
 * Defensive by design: an interval or count outside its range is clamped, a
 * weekly rule with no days takes the start's weekday, and a monthly mode the
 * start date cannot have falls back to its day of the month. The form can be
 * in any state mid-edit; the rule it produces is always valid.
 */
export declare function ruleFromRecurrenceForm(form: RecurrenceForm, start: Date): string | null;
/**
 * The form for a rule, and whether the form can represent it at all.
 *
 * `custom: true` means "show this rule as it is and do not touch it": the
 * returned form is the defaults, for the moment the user chooses to replace it.
 * The test is a round trip, not a list of supported keys: a rule is
 * representable exactly when the form built from it writes the same rule back.
 */
export declare function recurrenceFormFromRule(text: string | null | undefined, start: Date): {
    form: RecurrenceForm;
    custom: boolean;
};
type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;
/**
 * "Every 2 weeks on Monday and Wednesday, until 31 Aug 2026", in the caller's
 * words (`t` is a binding's useLocale().t) and the locale's names and lists.
 * A rule the form cannot represent is "Custom rule", never a near miss.
 */
export declare function describeRecurrence(text: string | null | undefined, start: Date, options: {
    locale?: string;
    t: Translate;
}): string;
export type ReminderUnit = "minutes" | "hours" | "days" | "weeks";
/** The reminders offered in the picker's Add list, in minutes. */
export declare const REMINDER_PRESETS: readonly number[];
/** Sorted, de-duplicated, whole and never negative: the shape every reminder list leaves a picker in. */
export declare function normalizeReminders(minutes: number[]): number[];
/** 120 -> 2 hours, 90 -> 90 minutes: the largest unit that divides it exactly. */
export declare function reminderParts(minutes: number): {
    amount: number;
    unit: ReminderUnit;
};
export declare function reminderToMinutes(amount: number, unit: ReminderUnit): number;
/** "10 minutes before", "1 day before", "At the start". */
export declare function describeReminder(minutes: number, t: Translate): string;
export {};

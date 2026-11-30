/**
 * Contract for the logic behind RecurrencePicker and ReminderPicker.
 *
 * The pickers are forms over two values that outlive them: an RRULE string and
 * a list of minutes. What can go wrong is silent: a picker that rewrites a rule
 * it does not understand (and loses the caller's BYSETPOS), a "third Tuesday"
 * offered for a date that is not a Tuesday, a weekly rule left with no days,
 * a reminder list with "10 minutes" twice. Run in two time zones.
 *
 * 2026-07-21 is a Tuesday, the third of its month; 2026-07-28 the last Tuesday;
 * 2026-07-31 the last day.
 */
import { formatMessage, type MessageKey } from "../packages/core/src/messages";
import { DEFAULT_MESSAGES } from "../packages/core/src/messages-all";
import {
  defaultRecurrenceForm,
  describeRecurrence,
  describeReminder,
  monthlyChoices,
  normalizeReminders,
  recurrenceFormFromRule,
  reminderParts,
  REMINDER_PRESETS,
  reminderToMinutes,
  ruleFromRecurrenceForm,
  type RecurrenceForm,
} from "../packages/core/src/recurrence-form";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(66)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h, 0);
const tr = (key: MessageKey, values?: Record<string, string | number>) => formatMessage(DEFAULT_MESSAGES[key], values, "en");
const TUE = at(2026, 7, 21);
const LAST_TUE = at(2026, 7, 28);
const LAST_DAY = at(2026, 7, 31);

console.log("\nmonthly choices come from the start date");
t(monthlyChoices(TUE), [{ mode: "day", day: 21 }, { mode: "nth", nth: 3, weekday: 2 }], "the 21st, a third Tuesday: day 21 or the third Tuesday");
t(monthlyChoices(LAST_TUE), [{ mode: "day", day: 28 }, { mode: "nth", nth: 4, weekday: 2 }, { mode: "lastWeekday", weekday: 2 }], "the 28th is the fourth AND the last Tuesday");
t(monthlyChoices(LAST_DAY).map((c) => c.mode), ["day", "lastWeekday", "lastDay"], "the 31st: a fifth weekday is offered only as 'last', plus the last day");
t(monthlyChoices(at(2026, 2, 28)).map((c) => c.mode), ["day", "nth", "lastWeekday", "lastDay"], "28 Feb 2026 is the last day of a 28-day month");

console.log("\nform -> rule");
const base = (o: Partial<RecurrenceForm>, start = TUE): RecurrenceForm => ({ ...defaultRecurrenceForm(start), ...o });
t(ruleFromRecurrenceForm(base({ freq: "none" }), TUE), null, "does not repeat: no rule");
t(ruleFromRecurrenceForm(base({ freq: "DAILY" }), TUE), "FREQ=DAILY", "daily");
t(ruleFromRecurrenceForm(base({ freq: "DAILY", interval: 3 }), TUE), "FREQ=DAILY;INTERVAL=3", "every 3 days");
t(ruleFromRecurrenceForm(base({ freq: "WEEKLY", weekdays: [3, 1] }), TUE), "FREQ=WEEKLY;BYDAY=MO,WE", "weekly: days written in week order");
t(ruleFromRecurrenceForm(base({ freq: "WEEKLY", weekdays: [0, 1] }), TUE), "FREQ=WEEKLY;BYDAY=MO,SU", "Sunday sorts last in a Monday week");
t(ruleFromRecurrenceForm(base({ freq: "WEEKLY", weekdays: [] }), TUE), "FREQ=WEEKLY;BYDAY=TU", "weekly with no days falls back to the start's weekday, never an empty BYDAY");
t(ruleFromRecurrenceForm(base({ freq: "MONTHLY", monthly: "day" }), TUE), "FREQ=MONTHLY", "monthly on the start's day needs no BY part");
t(ruleFromRecurrenceForm(base({ freq: "MONTHLY", monthly: "nth" }), TUE), "FREQ=MONTHLY;BYDAY=3TU", "the third Tuesday");
t(ruleFromRecurrenceForm(base({ freq: "MONTHLY", monthly: "lastWeekday" }, LAST_TUE), LAST_TUE), "FREQ=MONTHLY;BYDAY=-1TU", "the last Tuesday");
t(ruleFromRecurrenceForm(base({ freq: "MONTHLY", monthly: "lastDay" }, LAST_DAY), LAST_DAY), "FREQ=MONTHLY;BYMONTHDAY=-1", "the last day");
t(ruleFromRecurrenceForm(base({ freq: "MONTHLY", monthly: "lastDay" }), TUE), "FREQ=MONTHLY", "a mode the start date cannot have falls back to its day");
t(ruleFromRecurrenceForm(base({ freq: "YEARLY" }), TUE), "FREQ=YEARLY", "yearly");
t(ruleFromRecurrenceForm(base({ freq: "DAILY", end: "count", count: 5 }), TUE), "FREQ=DAILY;COUNT=5", "after 5 times");
t(ruleFromRecurrenceForm(base({ freq: "DAILY", end: "until", until: at(2026, 8, 31, 0) }), TUE), "FREQ=DAILY;UNTIL=20260831", "until a date, written as a DATE");
t(ruleFromRecurrenceForm(base({ freq: "DAILY", end: "until", until: null }), TUE), "FREQ=DAILY", "until with no date chosen yet: no end, not an invalid rule");
t(ruleFromRecurrenceForm(base({ freq: "DAILY", interval: 0, end: "count", count: 0 }), TUE), "FREQ=DAILY;COUNT=1", "nonsense numbers are clamped, not written");

console.log("\nrule -> form, and back unchanged");
for (const rule of [
  "FREQ=DAILY",
  "FREQ=DAILY;INTERVAL=2;COUNT=10",
  "FREQ=WEEKLY;BYDAY=MO,WE,FR",
  "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU",
  "FREQ=MONTHLY",
  "FREQ=MONTHLY;BYDAY=3TU",
  "FREQ=YEARLY;UNTIL=20300101",
]) {
  const { form, custom } = recurrenceFormFromRule(rule, TUE);
  t([custom, ruleFromRecurrenceForm(form, TUE)], [false, rule], `round trip ${rule}`);
}
t(recurrenceFormFromRule("RRULE:FREQ=WEEKLY;BYDAY=MO", TUE).form.weekdays, [1], "the RRULE: prefix is accepted");
t(recurrenceFormFromRule(null, TUE), { form: defaultRecurrenceForm(TUE), custom: false }, "no rule: the defaults");
t(recurrenceFormFromRule("FREQ=WEEKLY", TUE).form.weekdays, [2], "WEEKLY with no BYDAY means the start's weekday");
t(recurrenceFormFromRule("FREQ=MONTHLY;BYDAY=-1TU", LAST_TUE).form.monthly, "lastWeekday", "last weekday read back");
t(recurrenceFormFromRule("FREQ=MONTHLY;BYMONTHDAY=-1", LAST_DAY).form.monthly, "lastDay", "last day read back");
t(recurrenceFormFromRule("FREQ=MONTHLY;BYMONTHDAY=21", TUE).form.monthly, "day", "BYMONTHDAY of the start's own day is 'on day 21'");
// A picker must never rewrite what it cannot show.
for (const rule of [
  "FREQ=MONTHLY;BYDAY=2WE",
  "FREQ=MONTHLY;BYMONTHDAY=1,15",
  "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR",
  "FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "FREQ=WEEKLY;WKST=SU;BYDAY=TU",
  "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU",
  "nonsense",
]) {
  t(recurrenceFormFromRule(rule, TUE).custom, true, `custom: ${rule}`);
}

console.log("\nsummaries");
const say = (rule: string | null, start = TUE) => describeRecurrence(rule, start, { locale: "en-GB", t: tr });
t(say(null), "Does not repeat", "none");
t(say("FREQ=DAILY"), "Every day", "daily");
t(say("FREQ=DAILY;INTERVAL=3"), "Every 3 days", "every 3 days");
t(say("FREQ=WEEKLY;BYDAY=MO,WE"), "Every week on Monday and Wednesday", "weekly, a list in the locale's words");
t(say("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU"), "Every 2 weeks on Tuesday", "fortnightly");
t(say("FREQ=MONTHLY"), "Every month on day 21", "monthly on a day");
t(say("FREQ=MONTHLY;BYDAY=3TU"), "Every month on the third Tuesday", "the third Tuesday");
t(say("FREQ=MONTHLY;BYDAY=-1TU", LAST_TUE), "Every month on the last Tuesday", "the last Tuesday");
t(say("FREQ=MONTHLY;BYMONTHDAY=-1", LAST_DAY), "Every month on the last day", "the last day");
t(say("FREQ=YEARLY"), "Every year on 21 July", "yearly");
t(say("FREQ=DAILY;COUNT=1"), "Every day, once", "once");
t(say("FREQ=DAILY;COUNT=5"), "Every day, 5 times", "a count");
t(say("FREQ=DAILY;UNTIL=20260831"), "Every day, until 31 Aug 2026", "an end date");
t(say("FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO"), "Custom rule", "anything else is named as custom, not misdescribed");

console.log("\nreminders");
t(normalizeReminders([30, 10, 10, -5, 2.5, 60]), [10, 30, 60], "sorted, unique, whole, never negative");
t(reminderParts(0), { amount: 0, unit: "minutes" }, "0 is at the start");
t(reminderParts(90), { amount: 90, unit: "minutes" }, "90 minutes is not a whole hour");
t(reminderParts(120), { amount: 2, unit: "hours" }, "the largest whole unit");
t(reminderParts(2880), { amount: 2, unit: "days" }, "days");
t(reminderParts(10080), { amount: 1, unit: "weeks" }, "weeks");
t(reminderToMinutes(3, "hours"), 180, "amount and unit back to minutes");
t(reminderToMinutes(-1, "days"), 0, "never negative");
t(describeReminder(0, tr), "At the start", "at the start");
t(describeReminder(1, tr), "1 minute before", "singular");
t(describeReminder(10, tr), "10 minutes before", "minutes");
t(describeReminder(60, tr), "1 hour before", "an hour");
t(describeReminder(1440, tr), "1 day before", "a day");
t(describeReminder(20160, tr), "2 weeks before", "weeks");
t(REMINDER_PRESETS.every((m, i, a) => i === 0 || a[i - 1] < m), true, "presets are in order");

console.log(f === 0 ? `\nall ${n} passed\n` : `\n${f} of ${n} FAILED\n`);
process.exit(f === 0 ? 0 : 1);

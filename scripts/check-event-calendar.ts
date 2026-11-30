/**
 * Contract for the maths behind EventCalendar.
 *
 * Every binding renders this from one module, so this is where four renderers
 * are made to agree on where 09:30 is, which day a Sunday belongs to, and
 * whether an all-day event "on the 5th" is on the 5th. Every failure here is
 * silent: a block an hour low, a meeting hidden behind another, a bar that
 * stops a day early. None of it throws.
 *
 * Run twice by `check:event-calendar`: once in the machine's zone and once in
 * Europe/London, so the clock-change cases are real clock changes.
 *
 * Dates use the local-time constructor on purpose: that is what the module
 * reads. 2026-07-21 is a Tuesday. 2026-03-29 is the UK spring-forward day (23
 * hours) and 2026-10-25 the fall-back day (25 hours).
 */
import {
  agendaGroups,
  calendarWeekStart,
  eventCalendarDays,
  eventCalendarRange,
  eventCalendarTitle,
  eventDayRange,
  expandRecurrence,
  formatEventTimeRange,
  formatHourLabel,
  formatRRule,
  isSpanning,
  keyboardEditSpan,
  moveSlotCursor,
  layoutTimedDay,
  minutesToDate,
  monthGrid,
  moveSpan,
  normalizeAllDay,
  parseRRule,
  RecurrenceError,
  resizeSpan,
  segmentSpanning,
  shiftEventCalendarAnchor,
  snapMinutes,
  wallMinutes,
  weekdayLabels,
} from "../packages/core/src/event-calendar";

let f = 0;
let n = 0;
const t = (got: unknown, want: unknown, name: string) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) f++;
  console.log(
    `  ${ok ? "ok  " : "FAIL"} ${name.padEnd(64)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`,
  );
};
const throws = (fn: () => unknown, name: string) => {
  n++;
  let ok = false;
  try {
    fn();
  } catch (error) {
    ok = error instanceof RecurrenceError;
  }
  if (!ok) f++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}`);
};

const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min, 0, 0);
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const day = (d: Date) => iso(d).slice(0, 10);
const span = (r: { start: Date; end: Date }) => [iso(r.start), iso(r.end)];

const TUE = at(2026, 7, 21);
const SUN = at(2026, 7, 26);

console.log("\nthe week starts where you say, from any day inside it");
t(day(calendarWeekStart(TUE, 1)), "2026-07-20", "Monday-first: Tuesday -> Monday");
// The trap: getDay() is 0 for Sunday, so `d - getDay() + 1` sends it FORWARD.
t(day(calendarWeekStart(SUN, 1)), "2026-07-20", "Monday-first: Sunday belongs to the week that just ended");
t(day(calendarWeekStart(SUN, 0)), "2026-07-26", "Sunday-first: Sunday starts its own week");
t(day(calendarWeekStart(TUE, 0)), "2026-07-19", "Sunday-first: Tuesday -> the Sunday before");
t(day(calendarWeekStart(TUE, 6)), "2026-07-18", "Saturday-first (much of the Middle East)");
t(day(calendarWeekStart(at(2026, 7, 24), 5)), "2026-07-24", "a Friday start on a Friday is that Friday");
t(
  [0, 1, 2, 3, 4, 5, 6].every((ws) => {
    const s = calendarWeekStart(TUE, ws as 0);
    return s.getDay() === ws && s <= TUE && TUE.getTime() - s.getTime() < 7 * 86_400_000;
  }),
  true,
  "every weekStartsOn lands on that weekday, at or before the date",
);
t(iso(calendarWeekStart(at(2026, 7, 21, 15, 30), 1)), "2026-07-20 00:00", "the time of day is dropped");

console.log("\nthe range a view covers is half-open");
t(span(eventCalendarRange("day", at(2026, 7, 21, 15))), ["2026-07-21 00:00", "2026-07-22 00:00"], "day");
t(span(eventCalendarRange("week", TUE)), ["2026-07-20 00:00", "2026-07-27 00:00"], "week, Monday-first by default");
t(span(eventCalendarRange("week", TUE, { weekStartsOn: 0 })), ["2026-07-19 00:00", "2026-07-26 00:00"], "week, Sunday-first");
t(span(eventCalendarRange("workWeek", TUE)), ["2026-07-20 00:00", "2026-07-25 00:00"], "work week: Monday to the Saturday that is not shown");
t(
  span(eventCalendarRange("workWeek", TUE, { weekStartsOn: 0, nonWorkingDays: [5, 6] })),
  ["2026-07-19 00:00", "2026-07-24 00:00"],
  "work week, Sunday to Thursday",
);
// A month view shows the page, so the range a caller should fetch is the page.
t(span(eventCalendarRange("month", TUE)), ["2026-06-29 00:00", "2026-08-10 00:00"], "month: the whole 42-day page, not the month");
t(span(eventCalendarRange("month", TUE, { weekStartsOn: 0 })), ["2026-06-28 00:00", "2026-08-09 00:00"], "month page, Sunday-first");
t(span(eventCalendarRange("agenda", at(2026, 7, 21, 9))), ["2026-07-21 00:00", "2026-08-04 00:00"], "agenda: 14 days from the anchor by default");
t(span(eventCalendarRange("agenda", TUE, { agendaDays: 3 })), ["2026-07-21 00:00", "2026-07-24 00:00"], "agenda: agendaDays");
t(
  span(eventCalendarRange("day", at(2026, 3, 29, 12))),
  [iso(at(2026, 3, 29)), iso(at(2026, 3, 30))],
  "a clock-change day still runs from its first instant to the next day's",
);

console.log("\nmoving the anchor by one view");
t(day(shiftEventCalendarAnchor("month", at(2026, 1, 31), 1)), "2026-02-01", "31 January + 1 month is February, not 3 March");
t(day(shiftEventCalendarAnchor("month", at(2026, 12, 15), 1)), "2027-01-01", "December + 1 rolls the year");
t(day(shiftEventCalendarAnchor("month", at(2026, 1, 15), -1)), "2025-12-01", "January - 1 rolls it back");
t(day(shiftEventCalendarAnchor("week", TUE, 1)), "2026-07-27", "week + 1 lands on the next week's first day");
t(day(shiftEventCalendarAnchor("week", SUN, 1, { weekStartsOn: 0 })), "2026-08-02", "…honouring weekStartsOn");
t(day(shiftEventCalendarAnchor("workWeek", TUE, -1)), "2026-07-13", "work week steps a whole week");
t(day(shiftEventCalendarAnchor("day", TUE, -1)), "2026-07-20", "day - 1");
t(day(shiftEventCalendarAnchor("day", at(2026, 3, 28, 12), 1)), "2026-03-29", "day + 1 across spring-forward is still the next date");
t(day(shiftEventCalendarAnchor("agenda", TUE, 1, { agendaDays: 5 })), "2026-07-26", "agenda steps agendaDays");

console.log("\nthe day columns of a time grid");
t(eventCalendarDays("day", at(2026, 7, 21, 18)).map(day), ["2026-07-21"], "day: one column");
t(eventCalendarDays("week", TUE).map((d) => d.getDay()), [1, 2, 3, 4, 5, 6, 0], "week: seven, from weekStartsOn");
t(eventCalendarDays("workWeek", TUE).map((d) => d.getDay()), [1, 2, 3, 4, 5], "work week: the working days");
t(
  eventCalendarDays("workWeek", TUE, { weekStartsOn: 1, nonWorkingDays: [5, 6] }).map((d) => d.getDay()),
  [1, 2, 3, 4, 0],
  "work week need not be contiguous (Fri/Sat weekend, Monday-first)",
);
t(eventCalendarDays("workWeek", TUE, { nonWorkingDays: [0, 1, 2, 3, 4, 5, 6] }).length, 7, "a week with no working days shows all seven, not none");
t(eventCalendarDays("week", at(2026, 3, 25)).map(iso).includes(iso(at(2026, 3, 29))), true, "columns start at local midnight across a clock change");

console.log("\nthe month page");
const grid = monthGrid(TUE, { now: at(2026, 7, 21, 10) });
t(grid.length, 6, "always six weeks, so the page does not jump height month to month");
t(grid.every((w) => w.length === 7), true, "…of seven days");
t(day(grid[0][0].date), "2026-06-29", "starts on the week containing the 1st");
t(grid[0][0].inMonth, false, "a June day is outside July");
t(grid[0][2].inMonth && day(grid[0][2].date) === "2026-07-01", true, "the 1st is in the month");
t(grid.flat().filter((c) => c.today).map((c) => day(c.date)), ["2026-07-21"], "exactly one today");
t(grid[0].map((c) => c.nonWorking), [false, false, false, false, false, true, true], "weekend flagged");
t(day(monthGrid(at(2026, 2, 10), { weekStartsOn: 0 })[0][0].date), "2026-02-01", "February 2026 starts on a Sunday: no leading days Sunday-first");
t(day(monthGrid(at(2026, 2, 10))[5][6].date), "2026-03-08", "…and its sixth week is all March, still drawn");
t(monthGrid(TUE, { nonWorkingDays: [5, 6] })[0].map((c) => c.nonWorking).join(""), "falsefalsefalsefalsetruetruefalse", "nonWorkingDays");

{
  // Santiago moves its clocks AT midnight: 6 Sep 2026 00:00 does not exist
  // there. Meaningful only in that zone (check:event-calendar runs it); in any
  // other zone it is an ordinary month and must pass the same way.
  const sept = monthGrid(at(2026, 9, 15)).flat();
  t(sept.every((c, i) => i === 0 || Math.round((Date.UTC(c.date.getFullYear(), c.date.getMonth(), c.date.getDate()) - Date.UTC(sept[i - 1].date.getFullYear(), sept[i - 1].date.getMonth(), sept[i - 1].date.getDate())) / 86_400_000) === 1), true, "42 consecutive dates even across a midnight clock change");
  t(sept.filter((c) => c.date.getHours() !== 0).length <= 1, true, "…and only a missing midnight is ever not 00:00");
  const after = agendaGroups([{ start: at(2026, 9, 7, 0, 30), end: at(2026, 9, 7, 1) }], { start: at(2026, 9, 1), end: at(2026, 9, 10) });
  t(after.map((g) => day(g.date)), ["2026-09-07"], "an agenda walking past that day still finds 00:30 the next day");
  t(after[0].date.getHours(), 0, "…and its day still starts at 00:00, not a drifted 01:00");
}

console.log("\nweekday and hour labels take a locale");
t(weekdayLabels(1, "en-GB", "short"), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "Monday-first, short");
t(weekdayLabels(0, "en-GB", "short")[0], "Sun", "Sunday-first");
t(weekdayLabels(1, "fr-FR", "long")[0], "lundi", "another language");
t(/^0?9:00$/.test(formatHourLabel(9, "en-GB")), true, "a 24-hour locale (the engine decides on the leading zero)");
t(/^0?9:00\D+10:30$/.test(formatEventTimeRange(at(2026, 7, 21, 9), at(2026, 7, 21, 10, 30), "en-GB")), true, "an event time range");
t(/22/.test(formatEventTimeRange(at(2026, 7, 21, 22), at(2026, 7, 22, 2), "en-GB")), true, "a range across midnight names the dates");
t(/9/.test(formatHourLabel(9, "en-US")) && /AM/i.test(formatHourLabel(9, "en-US")), true, "a 12-hour locale says AM");
t(eventCalendarTitle("month", TUE, { locale: "en-GB" }), "July 2026", "month title");
t(/21/.test(eventCalendarTitle("day", TUE, { locale: "en-GB" })) && /Tuesday/.test(eventCalendarTitle("day", TUE, { locale: "en-GB" })), true, "day title names the weekday and date");
{
  const title = eventCalendarTitle("week", TUE, { locale: "en-GB" });
  t(/20/.test(title) && /26/.test(title) && /Jul/.test(title) && /2026/.test(title), true, "week title is the range: 20 – 26 Jul 2026");
}
{
  const title = eventCalendarTitle("week", at(2026, 12, 30), { locale: "en-GB" });
  t(/2026/.test(title) && /2027/.test(title), true, "a week across New Year names both years");
}

console.log("\nall-day events use DATE semantics");
t(span(normalizeAllDay({ start: at(2026, 7, 21), end: at(2026, 7, 22) })), ["2026-07-21 00:00", "2026-07-22 00:00"], "one day, end exclusive (iCalendar DTEND)");
t(span(normalizeAllDay({ start: at(2026, 7, 21), end: at(2026, 7, 21) })), ["2026-07-21 00:00", "2026-07-22 00:00"], "end == start is still one day, not zero");
t(span(normalizeAllDay({ start: at(2026, 7, 21, 10), end: at(2026, 7, 21, 15) })), ["2026-07-21 00:00", "2026-07-22 00:00"], "times inside an all-day event are ignored");
t(span(normalizeAllDay({ start: at(2026, 7, 21), end: at(2026, 7, 23, 9) })), ["2026-07-21 00:00", "2026-07-24 00:00"], "an end part-way into a day includes that day");
t(span(normalizeAllDay({ start: at(2026, 3, 28), end: at(2026, 3, 30) })), ["2026-03-28 00:00", "2026-03-30 00:00"], "two days across spring-forward are two days");

console.log("\nwhich events go in the all-day strip");
t(isSpanning({ start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10), allDay: true }), true, "allDay, whatever its times");
t(isSpanning({ start: at(2026, 7, 21, 9), end: at(2026, 7, 22, 9) }), true, "24 hours or more");
t(isSpanning({ start: at(2026, 7, 21, 22), end: at(2026, 7, 22, 2) }), false, "a 22:00–02:00 shift is timed, split across midnight");
t(isSpanning({ start: at(2026, 3, 29, 0), end: at(2026, 3, 30, 0) }), true, "midnight to midnight on a 23-hour day is a whole day");
t(isSpanning({ start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 9) }), false, "a zero-length event is timed");

console.log("\nthe days an event covers");
t(span(eventDayRange({ start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10) })), ["2026-07-21 00:00", "2026-07-22 00:00"], "timed: its day");
t(span(eventDayRange({ start: at(2026, 7, 21, 9), end: at(2026, 7, 22, 0) })), ["2026-07-21 00:00", "2026-07-22 00:00"], "ending at midnight does not cover the next day");
t(span(eventDayRange({ start: at(2026, 7, 21, 22), end: at(2026, 7, 22, 2) })), ["2026-07-21 00:00", "2026-07-23 00:00"], "crossing midnight covers both");
t(span(eventDayRange({ start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 9) })), ["2026-07-21 00:00", "2026-07-22 00:00"], "zero-length covers its day");

console.log("\nspanning bars across a row of days");
const week = eventCalendarDays("week", TUE); // Mon 20 .. Sun 26
{
  const { segments, slotCount } = segmentSpanning(
    [
      { start: at(2026, 7, 18), end: at(2026, 7, 22), allDay: true }, // Sat 18 – Tue 21 incl.
      { start: at(2026, 7, 21), end: at(2026, 7, 24), allDay: true }, // Tue – Thu
      { start: at(2026, 7, 25), end: at(2026, 7, 29), allDay: true }, // Sat – Tue next week
    ],
    week,
  );
  const s = (i: number) => segments.filter((x) => x.index === i).map((x) => [x.startCol, x.endCol, x.slot, x.continuesBefore, x.continuesAfter]);
  t(s(0), [[0, 2, 0, true, false]], "starts before the row: clipped, flagged continuesBefore");
  t(s(1), [[1, 4, 1, false, false]], "overlaps the first on Tuesday, so it takes the next slot");
  t(s(2), [[5, 7, 0, false, true]], "runs past the row: continuesAfter, and reuses the free slot 0");
  t(slotCount, 2, "two slots needed");
}
{
  // Mon–Fri shown, weekend hidden: a Fri–Mon event must become two pieces, not one bar over a gap.
  const workDays = eventCalendarDays("workWeek", at(2026, 7, 21));
  const { segments } = segmentSpanning([{ start: at(2026, 7, 17), end: at(2026, 7, 21), allDay: true }], workDays);
  t(segments.map((x) => [x.startCol, x.endCol, x.continuesBefore]), [[0, 1, true]], "a run over hidden days is cut where the days are missing");
  const gap = eventCalendarDays("workWeek", TUE, { weekStartsOn: 1, nonWorkingDays: [5, 6] }); // Mon Tue Wed Thu Sun
  const pieces = segmentSpanning([{ start: at(2026, 7, 23), end: at(2026, 7, 27), allDay: true }], gap).segments; // Thu–Sun
  t(pieces.map((x) => [x.startCol, x.endCol, x.continuesBefore, x.continuesAfter]), [[3, 4, false, true], [4, 5, true, false]], "non-contiguous columns split the bar in two");
}
{
  // Four events on Tuesday and a limit of three rows: two shown, "+2 more".
  const four = [9, 10, 11, 12].map((h) => ({ start: at(2026, 7, 21, h), end: at(2026, 7, 21, h + 1) }));
  const { segments, hidden } = segmentSpanning(four, week, { maxSlots: 3 });
  t(segments.filter((x) => x.visible).length, 2, "overflowing day shows maxSlots - 1, leaving a row for '+N more'");
  t(hidden, [0, 2, 0, 0, 0, 0, 0], "and counts the rest per day");
  const three = segmentSpanning(four.slice(0, 3), week, { maxSlots: 3 });
  t([three.segments.filter((x) => x.visible).length, three.hidden[1]], [3, 0], "exactly maxSlots fits with no '+N more'");
}
{
  // Order inside a day: multi-day first (they must line up across cells), then by time.
  const { segments } = segmentSpanning(
    [
      { start: at(2026, 7, 21, 15), end: at(2026, 7, 21, 16) },
      { start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10) },
      { start: at(2026, 7, 20), end: at(2026, 7, 23), allDay: true },
    ],
    week,
  );
  t(segments.map((x) => [x.index, x.slot]).sort((a, b) => a[0] - b[0]), [[0, 2], [1, 1], [2, 0]], "multi-day on top, then timed by start");
}
t(segmentSpanning([], week).slotCount, 0, "no events, no slots");

console.log("\ntimed events in a day column");
const D = TUE;
const lay = (spans: Array<[number, number, number, number]>, opts?: { minMinutes?: number }) =>
  layoutTimedDay(
    spans.map(([h1, m1, h2, m2]) => ({ start: at(2026, 7, 21, h1, m1), end: at(2026, 7, 21, h2, m2) })),
    D,
    opts,
  );
{
  const one = lay([[9, 30, 11, 0]])[0];
  t([one.top, one.bottom, one.column, one.columns, one.span], [570, 660, 0, 1, 1], "09:30–11:00 sits at minute 570 for 90 minutes");
}
{
  const two = lay([[9, 0, 11, 0], [10, 0, 12, 0]]);
  t(two.map((x) => [x.column, x.columns]), [[0, 2], [1, 2]], "two that overlap sit side by side");
}
t(lay([[9, 0, 10, 0], [10, 0, 11, 0]]).map((x) => [x.column, x.columns]), [[0, 1], [0, 1]], "back-to-back is not an overlap");
{
  // A overlaps B, B overlaps C, A does not overlap C: one cluster, so A and C
  // must share B's column width or C would overlap B.
  const chain = lay([[9, 0, 10, 30], [10, 0, 11, 30], [11, 0, 12, 0]]);
  t(chain.map((x) => [x.column, x.columns]), [[0, 2], [1, 2], [0, 2]], "overlap is transitive: a chain shares one width");
}
{
  // A long event beside two short sequential ones: the short ones take column
  // 1, and the event in column 0 cannot grow.
  const wide = lay([[9, 0, 12, 0], [9, 0, 10, 0], [10, 0, 11, 0], [13, 0, 14, 0]]);
  t(wide.map((x) => [x.column, x.columns, x.span]), [[0, 2, 1], [1, 2, 1], [1, 2, 1], [0, 1, 1]], "a later separate cluster starts again at full width");
}
{
  // Three start together; the middle ends early; a fourth starts after it in
  // column 1. Column 0's event is long. Event at col 2 cannot expand (last col).
  // Event in col 1 (10:00-11:00) could expand into col 2? No: col 2 overlaps it.
  const expand = lay([[9, 0, 12, 0], [9, 0, 9, 30], [9, 0, 10, 0], [11, 0, 12, 0]]);
  // order by top then longer first: A(9-12) c0, C(9-10) c1, B(9-9:30) c2, D(11-12) -> c1
  // D at c1 can expand into c2 (nothing in c2 overlaps 11-12)
  t(expand.map((x) => [x.column, x.span]), [[0, 1], [2, 1], [1, 1], [1, 2]], "an event widens into free columns on its right");
}
{
  const zero = lay([[14, 0, 14, 0], [14, 0, 14, 10]]);
  t(zero.map((x) => [x.top, x.bottom - x.top]), [[840, 20], [840, 20]], "zero-length and short events get the minimum height");
  t(zero.map((x) => x.columns), [2, 2], "…and the minimum counts for collisions, or they would draw on top of each other");
  t(lay([[14, 0, 14, 0]], { minMinutes: 30 })[0].bottom, 870, "minMinutes is configurable");
}
{
  const late = lay([[23, 55, 23, 59]])[0];
  t([late.top, late.bottom], [1420, 1440], "a short event at 23:55 is lifted to stay inside the day");
}
{
  const cross = layoutTimedDay([{ start: at(2026, 7, 20, 22), end: at(2026, 7, 21, 2) }], D)[0];
  t([cross.top, cross.bottom, cross.clippedStart, cross.clippedEnd], [0, 120, true, false], "the tail of last night's shift, clipped at the top");
  const head = layoutTimedDay([{ start: at(2026, 7, 21, 22), end: at(2026, 7, 22, 2) }], D)[0];
  t([head.top, head.bottom, head.clippedEnd], [1320, 1440, true], "the head of tonight's, clipped at the bottom");
}
t(layoutTimedDay([{ start: at(2026, 7, 20, 22), end: at(2026, 7, 21, 0) }], D).length, 0, "ending exactly at midnight is not on the next day");
t(layoutTimedDay([{ start: at(2026, 7, 22, 0), end: at(2026, 7, 22, 1) }], D).length, 0, "starting at the next midnight is not on this day");
t(layoutTimedDay([{ start: at(2026, 7, 21, 0), end: at(2026, 7, 21, 0) }], D).length, 1, "a zero-length event at 00:00 is on its day");
t(layoutTimedDay([{ start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10) }, { start: at(2026, 7, 25, 9), end: at(2026, 7, 25, 10) }], D).map((x) => x.index), [0], "other days' events are not placed, and index is the input index");
{
  // Wall-clock placement: on spring-forward 10:00 is still drawn at minute 600,
  // because the hour gutter beside it says 10:00 there.
  const spring = layoutTimedDay([{ start: at(2026, 3, 29, 10), end: at(2026, 3, 29, 11) }], at(2026, 3, 29))[0];
  t([spring.top, spring.bottom], [600, 660], "on a clock-change day a block sits at its wall-clock time");
  const fall = layoutTimedDay([{ start: at(2026, 10, 25, 10), end: at(2026, 10, 25, 11) }], at(2026, 10, 25))[0];
  t([fall.top, fall.bottom], [600, 660], "…on both clock-change days");
}
t(wallMinutes(at(2026, 7, 21, 13, 45)), 825, "wallMinutes");

console.log("\nsnapping, and turning minutes back into dates");
t(snapMinutes(607, 15), 600, "07 past rounds down to the quarter");
t(snapMinutes(608, 15), 615, "08 past rounds up");
t(snapMinutes(1439, 15), 1440, "can snap to the end of the day");
t(snapMinutes(-5, 15), 0, "never before the day");
t(iso(minutesToDate(D, 570)), "2026-07-21 09:30", "minutes -> date on that day");
t(iso(minutesToDate(D, 1440)), "2026-07-22 00:00", "1440 is the next midnight");
t(iso(minutesToDate(at(2026, 3, 29), 600)), "2026-03-29 10:00", "wall-clock on a clock-change day");

console.log("\nmove and resize proposals");
{
  const ev = { start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10, 30) };
  t(span(moveSpan(ev, at(2026, 7, 23, 14))), ["2026-07-23 14:00", "2026-07-23 15:30"], "a move keeps the duration");
  const allDay = { start: at(2026, 7, 21), end: at(2026, 7, 23), allDay: true };
  t(span(moveSpan(allDay, at(2026, 3, 28))), ["2026-03-28 00:00", "2026-03-30 00:00"], "an all-day move keeps its DAY count across a clock change");
  t(span(resizeSpan(ev, at(2026, 7, 21, 12))), ["2026-07-21 09:00", "2026-07-21 12:00"], "resize moves the end");
  t(span(resizeSpan(ev, at(2026, 7, 21, 8))), ["2026-07-21 09:00", "2026-07-21 09:15"], "resize cannot invert: clamped to the minimum");
  t(span(resizeSpan(ev, at(2026, 7, 21, 9, 5), 30)), ["2026-07-21 09:00", "2026-07-21 09:30"], "minimum is configurable");
}

console.log("\nkeyboard edits propose the same spans a drag would");
{
  const ev = { start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10) };
  const k = (key: string, o: Partial<{ shift: boolean; rtl: boolean; surface: "time" | "day"; weekRows: boolean }> = {}, e: { start: Date; end: Date; allDay?: boolean } = ev) => {
    const r = keyboardEditSpan(e, key, { shift: false, rtl: false, surface: "time", snap: 15, ...o });
    return r ? [iso(r.start), iso(r.end), r.allDay] : null;
  };
  t(k("ArrowDown"), ["2026-07-21 09:15", "2026-07-21 10:15", false], "Down moves later by one snap");
  t(k("ArrowUp"), ["2026-07-21 08:45", "2026-07-21 09:45", false], "Up moves earlier");
  t(k("ArrowDown", { shift: true }), ["2026-07-21 09:00", "2026-07-21 10:15", false], "Shift+Down moves the end");
  t(k("ArrowUp", { shift: true }, { start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 9, 15) }), ["2026-07-21 09:00", "2026-07-21 09:15", false], "…but never below one snap");
  t(k("ArrowRight"), ["2026-07-22 09:00", "2026-07-22 10:00", false], "Right is the next day");
  t(k("ArrowRight", { rtl: true }), ["2026-07-20 09:00", "2026-07-20 10:00", false], "…and under RTL, the previous one");
  t(k("ArrowRight", { shift: true }), null, "Shift+Right on a timed event does nothing rather than guess");
  t(k("Enter"), null, "other keys propose nothing");
  const all = { start: at(2026, 7, 21), end: at(2026, 7, 23), allDay: true };
  t(k("ArrowRight", { surface: "day" }, all), ["2026-07-22 00:00", "2026-07-24 00:00", true], "an all-day event moves by days");
  t(k("ArrowDown", { surface: "day" }, all), null, "Up/Down in the all-day strip is not a move");
  t(k("ArrowDown", { surface: "day", weekRows: true }, all), ["2026-07-28 00:00", "2026-07-30 00:00", true], "…in the month it is a week");
  t(k("ArrowRight", { surface: "day", shift: true }, all), ["2026-07-21 00:00", "2026-07-24 00:00", true], "Shift+Right adds a day to an all-day event");
  t(k("ArrowLeft", { surface: "day", shift: true }, { start: at(2026, 7, 21), end: at(2026, 7, 22), allDay: true }), ["2026-07-21 00:00", "2026-07-22 00:00", true], "…and cannot shrink one below a day");
  t(k("ArrowRight", { surface: "day" }), ["2026-07-22 09:00", "2026-07-22 10:00", false], "a timed event in the month keeps its time when it changes day");
}
{
  const c = { col: 2, from: 540, to: 600 };
  const m = (key: string, o: Partial<{ shift: boolean; rtl: boolean }> = {}, cur = c) => moveSlotCursor(cur, key, { shift: false, rtl: false, snap: 30, columns: 7, ...o });
  t(m("ArrowDown"), { col: 2, from: 570, to: 630 }, "the slot cursor steps down, keeping its length");
  t(m("ArrowDown", { shift: true }), { col: 2, from: 540, to: 630 }, "Shift extends it");
  t(m("ArrowUp", { shift: true }, { col: 2, from: 540, to: 570 }), { col: 2, from: 540, to: 570 }, "…never below one step");
  t(m("ArrowUp", {}, { col: 0, from: 0, to: 30 }), { col: 0, from: 0, to: 30 }, "it stops at midnight instead of wrapping");
  t(m("ArrowDown", {}, { col: 0, from: 1410, to: 1440 }), { col: 0, from: 1410, to: 1440 }, "…and at the end of the day");
  t(m("ArrowRight", {}, { col: 6, from: 0, to: 30 }).col, 6, "and at the last column");
  t(m("ArrowLeft", { rtl: true }).col, 3, "Left is the next column under RTL");
}

console.log("\nthe agenda");
{
  const groups = agendaGroups(
    [
      { start: at(2026, 7, 21, 15), end: at(2026, 7, 21, 16) },
      { start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10) },
      { start: at(2026, 7, 20), end: at(2026, 7, 23), allDay: true },
      { start: at(2026, 8, 30, 9), end: at(2026, 8, 30, 10) },
    ],
    eventCalendarRange("agenda", TUE, { agendaDays: 3 }),
  );
  t(groups.map((g) => day(g.date)), ["2026-07-21", "2026-07-22"], "only days with something on them, inside the range");
  t(groups[0].items.map((i) => i.index), [2, 1, 0], "all-day first, then by start time");
  t(groups[0].items[0].continuesBefore && groups[1].items[0].continuesAfter === false, true, "a multi-day event appears on every day it covers, flagged");
}
t(agendaGroups([], eventCalendarRange("agenda", TUE)).length, 0, "nothing on: no groups");

console.log("\nrecurrence rules: parse and format");
t(parseRRule("RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE"), { freq: "WEEKLY", interval: 2, byDay: [{ weekday: 1 }, { weekday: 3 }] }, "the RRULE: prefix is optional");
t(parseRRule("FREQ=MONTHLY;BYDAY=2TU,-1FR"), { freq: "MONTHLY", byDay: [{ weekday: 2, nth: 2 }, { weekday: 5, nth: -1 }] }, "nth weekday, from either end");
t(parseRRule("FREQ=DAILY;COUNT=5").count, 5, "COUNT");
t(iso(parseRRule("FREQ=DAILY;UNTIL=20260731").until!), "2026-07-31 23:59", "a DATE until includes that whole day");
t(parseRRule("FREQ=DAILY;UNTIL=20260731T120000Z").until!.getTime(), Date.UTC(2026, 6, 31, 12), "a Z until is UTC");
t(formatRRule({ freq: "WEEKLY", interval: 2, byDay: [{ weekday: 1 }, { weekday: 3 }], count: 4 }), "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=MO,WE", "format");
t(formatRRule(parseRRule("FREQ=MONTHLY;BYMONTHDAY=-1")), "FREQ=MONTHLY;BYMONTHDAY=-1", "round trip");
t(formatRRule(parseRRule("FREQ=DAILY;UNTIL=20260731")), "FREQ=DAILY;UNTIL=20260731", "a DATE until is written back as a DATE");
t(formatRRule(parseRRule("FREQ=DAILY;UNTIL=20260731T120000Z")), "FREQ=DAILY;UNTIL=20260731T120000Z", "a UTC until stays a UTC date-time");
throws(() => parseRRule("FREQ=HOURLY"), "an unsupported FREQ is an error, not a guess");
throws(() => parseRRule("FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU"), "an unsupported part is an error, not ignored");
throws(() => parseRRule("FREQ=DAILY;COUNT=2;UNTIL=20260101"), "COUNT with UNTIL is invalid (RFC 5545)");
throws(() => parseRRule("FREQ=YEARLY;BYDAY=1MO"), "YEARLY nth weekday needs BYMONTH");
throws(() => parseRRule("FREQ=WEEKLY;INTERVAL=0"), "INTERVAL must be positive");
throws(() => parseRRule("FREQ=WEEKLY;BYDAY=XX"), "a bad weekday");

console.log("\nrecurrence: expansion");
const master = { start: at(2026, 7, 21, 9), end: at(2026, 7, 21, 10) };
const july = { start: at(2026, 7, 1), end: at(2026, 8, 1) };
const starts = (rule: string, range = july, m = master, opts?: { exdates?: Date[] }) =>
  expandRecurrence(m, rule, range, opts).map((o) => iso(o.start));
t(starts("FREQ=DAILY;COUNT=3"), ["2026-07-21 09:00", "2026-07-22 09:00", "2026-07-23 09:00"], "daily, three times");
t(starts("FREQ=DAILY;INTERVAL=5", july), ["2026-07-21 09:00", "2026-07-26 09:00", "2026-07-31 09:00"], "every five days, inside the range only");
t(starts("FREQ=WEEKLY;BYDAY=TU,TH;COUNT=4"), ["2026-07-21 09:00", "2026-07-23 09:00", "2026-07-28 09:00", "2026-07-30 09:00"], "weekly on two days");
t(starts("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TU", { start: at(2026, 7, 1), end: at(2026, 8, 15) }), ["2026-07-21 09:00", "2026-08-03 09:00", "2026-08-04 09:00"], "fortnightly: the Monday of the FIRST week is before DTSTART, so skipped");
// WKST changes which days fall in the same fortnight.
t(
  starts("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU;WKST=MO", { start: at(2026, 7, 1), end: at(2026, 8, 10) }),
  ["2026-07-21 09:00", "2026-07-26 09:00", "2026-08-04 09:00", "2026-08-09 09:00"],
  "WKST=MO: Sunday 26th is in the same week as Tuesday 21st",
);
t(
  starts("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU;WKST=SU", { start: at(2026, 7, 1), end: at(2026, 8, 10) }),
  ["2026-07-21 09:00", "2026-08-02 09:00", "2026-08-04 09:00"],
  "WKST=SU: Sunday 26th starts the off week",
);
const year = { start: at(2026, 1, 1), end: at(2027, 1, 1) };
t(
  starts("FREQ=MONTHLY;BYMONTHDAY=31", year, { start: at(2026, 1, 31, 9), end: at(2026, 1, 31, 10) }).map((s) => s.slice(5, 10)),
  ["01-31", "03-31", "05-31", "07-31", "08-31", "10-31", "12-31"],
  "the 31st skips months without one (no rolling into the 1st)",
);
t(
  starts("FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=3", year, { start: at(2026, 1, 31, 9), end: at(2026, 1, 31, 10) }).map((s) => s.slice(0, 10)),
  ["2026-01-31", "2026-02-28", "2026-03-31"],
  "BYMONTHDAY=-1 is the last day of every month",
);
t(
  starts("FREQ=MONTHLY;BYDAY=2TU;COUNT=3", year, { start: at(2026, 1, 13, 9), end: at(2026, 1, 13, 10) }).map((s) => s.slice(0, 10)),
  ["2026-01-13", "2026-02-10", "2026-03-10"],
  "the second Tuesday",
);
t(
  starts("FREQ=MONTHLY;BYDAY=-1FR;COUNT=2", year, { start: at(2026, 1, 30, 9), end: at(2026, 1, 30, 10) }).map((s) => s.slice(0, 10)),
  ["2026-01-30", "2026-02-27"],
  "the last Friday",
);
t(
  starts("FREQ=MONTHLY;BYDAY=5MO", year, { start: at(2026, 1, 1, 9), end: at(2026, 1, 1, 10) }).map((s) => s.slice(0, 10)),
  ["2026-03-30", "2026-06-29", "2026-08-31", "2026-11-30"],
  "a fifth Monday exists only in some months",
);
t(
  starts("FREQ=MONTHLY", year, { start: at(2026, 1, 15, 9), end: at(2026, 1, 15, 10) }).length,
  12,
  "MONTHLY with no BY part repeats DTSTART's day",
);
const leap = { start: at(2024, 1, 1), end: at(2033, 1, 1) };
t(
  starts("FREQ=YEARLY", leap, { start: at(2024, 2, 29, 9), end: at(2024, 2, 29, 10) }).map((s) => s.slice(0, 4)),
  ["2024", "2028", "2032"],
  "29 February happens only in leap years",
);
t(
  starts("FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", { start: at(2026, 1, 1), end: at(2028, 1, 1) }, { start: at(2026, 3, 29, 1), end: at(2026, 3, 29, 2) }).map((s) => s.slice(0, 10)),
  ["2026-03-29", "2027-03-28"],
  "YEARLY with BYMONTH: the last Sunday in March",
);
// COUNT counts from DTSTART, not from the start of the range.
t(starts("FREQ=DAILY;COUNT=5", { start: at(2026, 7, 24), end: at(2026, 8, 1) }), ["2026-07-24 09:00", "2026-07-25 09:00"], "COUNT is counted from DTSTART, not from the window");
t(starts("FREQ=DAILY;UNTIL=20260723"), ["2026-07-21 09:00", "2026-07-22 09:00", "2026-07-23 09:00"], "UNTIL is inclusive");
t(starts("FREQ=DAILY;COUNT=4", july, master, { exdates: [at(2026, 7, 22, 9)] }), ["2026-07-21 09:00", "2026-07-23 09:00", "2026-07-24 09:00"], "EXDATE removes one; COUNT still counts it");
t(
  starts("FREQ=DAILY;COUNT=3", july, { start: at(2026, 7, 21), end: at(2026, 7, 22), allDay: true } as never, { exdates: [at(2026, 7, 22, 15)] }),
  ["2026-07-21 00:00", "2026-07-23 00:00"],
  "an all-day EXDATE matches the date, whatever its time",
);
{
  const occ = expandRecurrence({ start: at(2026, 3, 27, 9), end: at(2026, 3, 27, 10) }, "FREQ=DAILY;COUNT=4", { start: at(2026, 3, 1), end: at(2026, 4, 1) });
  t(occ.map((o) => iso(o.start)), ["2026-03-27 09:00", "2026-03-28 09:00", "2026-03-29 09:00", "2026-03-30 09:00"], "a 09:00 meeting stays at 09:00 across a clock change");
  t(occ.every((o) => o.end.getTime() - o.start.getTime() === 3_600_000), true, "…and keeps its one-hour duration");
}
t(
  expandRecurrence({ start: at(2026, 7, 20, 23), end: at(2026, 7, 21, 1) }, "FREQ=DAILY;COUNT=2", { start: at(2026, 7, 21), end: at(2026, 7, 21, 12) }).map((o) => iso(o.start)),
  ["2026-07-20 23:00"],
  "an occurrence that started before the window but runs into it is included",
);
{
  // A daily rule from 1990 queried in 2026 must not walk 13,000 days one by one
  // into the iteration cap.
  const old = expandRecurrence({ start: at(1990, 1, 1, 9), end: at(1990, 1, 1, 10) }, "FREQ=DAILY", { start: at(2026, 7, 21), end: at(2026, 7, 23) });
  t(old.map((o) => iso(o.start)), ["2026-07-21 09:00", "2026-07-22 09:00"], "an old open-ended rule jumps to the window");
  const oldWeekly = expandRecurrence({ start: at(1990, 1, 2, 9), end: at(1990, 1, 2, 10) }, "FREQ=WEEKLY;INTERVAL=3", { start: at(2026, 7, 1), end: at(2026, 8, 1) });
  t(oldWeekly.every((o) => o.start.getDay() === 2) && oldWeekly.length >= 1, true, "…weekly too, staying on the rule's own fortnights");
  const oldMonthly = expandRecurrence({ start: at(1990, 1, 31, 9), end: at(1990, 1, 31, 10) }, "FREQ=MONTHLY", { start: at(2026, 1, 1), end: at(2026, 4, 1) });
  t(oldMonthly.map((o) => day(o.start)), ["2026-01-31", "2026-03-31"], "…and monthly");
}
throws(
  () => expandRecurrence(master, "FREQ=DAILY;COUNT=100000", { start: at(2100, 1, 1), end: at(2100, 1, 2) }, { maxIterations: 1000 }),
  "a rule that cannot reach the window inside the cap throws instead of looping",
);
t(expandRecurrence(master, "FREQ=DAILY", { start: at(2026, 7, 1), end: at(2026, 7, 21) }).length, 0, "a window before DTSTART is empty");
t(
  expandRecurrence({ start: at(2026, 9, 6), end: at(2026, 9, 7), allDay: true }, "FREQ=DAILY;COUNT=3", { start: at(2026, 9, 1), end: at(2026, 9, 30) }).map((o) => o.start.getHours()).slice(1),
  [0, 0],
  "all-day occurrences start at midnight even after a day with no midnight (Santiago)",
);
t(
  starts("FREQ=WEEKLY;BYDAY=MO,WE;COUNT=3"),
  ["2026-07-22 09:00", "2026-07-27 09:00", "2026-07-29 09:00"],
  "a start the rule does not pick is not an occurrence (documented, RFC leaves it undefined)",
);

console.log(f === 0 ? `\nall ${n} passed\n` : `\n${f} of ${n} FAILED\n`);
process.exit(f === 0 ? 0 : 1);

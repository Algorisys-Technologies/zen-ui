import {
  EventCalendar,
  type CalendarEvent,
  type CalendarEventChange,
  type CalendarSlot,
} from "../components/event-calendar/event-calendar";
import { Button } from "../components/button/button";
import { eventCalendarRange, expandRecurrence, type EventCalendarView } from "@algorisys/zen-ui-core/event-calendar";
import { DemoPage } from "./demo-helpers";

/* A fixed "now", so the demo reads the same on any date and the DOM check has
   something to assert against. 2026-07-21 is a Tuesday. */
const NOW = new Date(2026, 6, 21, 10, 30);
const at = (day: number, h = 0, m = 0) => new Date(2026, 6, day, h, m);

const TEAM: CalendarEvent[] = [
  { id: "e1", title: "Stand-up", start: at(21, 9), end: at(21, 9, 15), recurring: true, reminders: [5] },
  { id: "e2", title: "Design review", start: at(21, 10), end: at(21, 11, 30), state: "info", location: "Room 4" },
  { id: "e3", title: "Supplier call", start: at(21, 11), end: at(21, 12), state: "warning" },
  { id: "e4", title: "Lunch with Priya", start: at(21, 12, 30), end: at(21, 13, 30), state: "success" },
  { id: "e5", title: "Release 13.9", start: at(23, 14), end: at(23, 16), state: "error", reminders: [60, 1440] },
  { id: "e6", title: "Offsite", start: at(23), end: at(25), allDay: true, state: "info", location: "Lonavala" },
  { id: "e7", title: "Night deploy", start: at(22, 22), end: at(23, 2), state: "warning" },
  { id: "e8", title: "Send invoices", start: at(24, 17), end: at(24, 17), kind: "task" },
  { id: "e9", title: "Book flights", start: at(20, 9), end: at(20, 9), kind: "task", done: true },
  { id: "e10", title: "Quarter close", start: at(27), end: at(28), allDay: true, state: "error" },
  { id: "e11", title: "1:1 Arun", start: at(24, 15), end: at(24, 15, 30), readOnly: true },
  { id: "e12", title: "Hackathon", start: at(25, 10), end: at(26, 16), state: "success" },
];

const fmt = (d: Date) => d.toLocaleString("en-GB", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

const box = (className: string, ...children: Node[]) => {
  const div = document.createElement("div");
  div.className = className;
  div.append(...children);
  return div;
};

/** Section 1: a calendar wired the way an app wires it. */
function editable(): HTMLElement {
  let events = TEAM;
  let next = 100;
  const log = document.createElement("p");
  log.className = "zen-m-0 zen-text-sm zen-text-zen-muted-fg";
  log.setAttribute("aria-live", "polite");
  log.setAttribute("data-testid", "cal-log");
  log.textContent = "Drag an event, drag across empty time, or tick a task.";

  const cal = EventCalendar({
    events,
    now: NOW,
    defaultDate: NOW,
    onEventClick: (e) => (log.textContent = `Opened ${e.title}`),
    onSlotSelect: (slot: CalendarSlot) => {
      events = [...events, { id: `new-${next++}`, title: "New event", start: slot.start, end: slot.end, allDay: slot.allDay, state: "success" }];
      cal.update({ events });
      log.textContent = `Created an event: ${slot.allDay ? "all day" : `${fmt(slot.start)} – ${fmt(slot.end)}`}`;
    },
    onEventChange: (c: CalendarEventChange) => {
      events = events.map((e) => (e.id === c.event.id ? { ...e, start: c.start, end: c.end, allDay: c.allDay } : e));
      cal.update({ events });
      log.textContent = `${c.kind === "move" ? "Moved" : "Resized"} ${c.event.title}: ${fmt(c.start)} – ${fmt(c.end)} (${c.source})`;
    },
    onTaskToggle: (e, done) => {
      events = events.map((x) => (x.id === e.id ? { ...x, done } : x));
      cal.update({ events });
      log.textContent = `${e.title}: ${done ? "done" : "not done"}`;
    },
  });
  const wrap = box("zen-flex zen-w-full zen-flex-col zen-gap-2", cal.el, log);
  wrap.setAttribute("data-testid", "cal-editable");
  return wrap;
}

/** Section 2: many events in one day, so the month shows "+N more". */
const BUSY: CalendarEvent[] = [
  ...TEAM,
  ...[8, 9, 11, 13, 15, 16].map((h, i) => ({
    id: `b${i}`,
    title: ["Interview", "Vendor demo", "Budget", "Hiring sync", "Board prep", "Retro"][i],
    start: at(16, h),
    end: at(16, h + 1),
    state: (["default", "info", "success", "warning", "error", "default"] as const)[i],
  })),
];

const MASTERS = [
  { id: "r1", title: "Stand-up", start: at(1, 9), end: at(1, 9, 15), rule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" },
  { id: "r2", title: "Sprint review", start: at(3, 15), end: at(3, 16), rule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=FR" },
  { id: "r3", title: "Payroll", start: at(31), end: at(31), allDay: true, rule: "FREQ=MONTHLY;BYMONTHDAY=-1" },
  { id: "r4", title: "Town hall", start: at(14, 16), end: at(14, 17), rule: "FREQ=MONTHLY;BYDAY=2TU" },
];

/** Section 4: recurrence, expanded for the range the calendar is showing. */
function recurring(): HTMLElement {
  const expand = (range: { start: Date; end: Date }): CalendarEvent[] =>
    MASTERS.flatMap((m) =>
      expandRecurrence(m, m.rule, range).map((o, i) => ({
        id: `${m.id}-${i}`,
        title: m.title,
        start: o.start,
        end: o.end,
        allDay: m.allDay,
        recurring: true,
        state: m.allDay ? ("success" as const) : ("default" as const),
      })),
    );
  const cal = EventCalendar({
    events: expand(eventCalendarRange("month", NOW)),
    now: NOW,
    defaultDate: NOW,
    defaultView: "month",
    onDateChange: (d) => cal.update({ events: expand(eventCalendarRange("month", d)) }),
  });
  return cal.el;
}

/** Section 6: the customisation hooks together. */
const CALENDAR_COLOURS: Record<string, string> = { personal: "#7c3aed", work: "#0891b2" };
const HOLIDAYS = new Set(["2026-07-24"]);
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function custom(): HTMLElement {
  const events: (CalendarEvent & { calendar: string })[] = [
    { id: "c1", title: "Gym", start: at(21, 7), end: at(21, 8), calendar: "personal" },
    { id: "c2", title: "Roadmap", start: at(21, 10), end: at(21, 12), calendar: "work" },
    { id: "c3", title: "Dentist", start: at(22, 16), end: at(22, 17), calendar: "personal" },
    { id: "c4", title: "Customer visit", start: at(23, 9), end: at(23, 13), calendar: "work" },
  ];
  const legend = box("zen-flex zen-items-center zen-gap-3 zen-text-xs");
  for (const [name, colour] of Object.entries(CALENDAR_COLOURS)) {
    const swatch = document.createElement("span");
    swatch.className = "zen-h-2.5 zen-w-2.5 zen-rounded-zen-full";
    swatch.style.backgroundColor = colour;
    const item = box("zen-flex zen-items-center zen-gap-1", swatch, document.createTextNode(name));
    legend.append(item);
  }
  return EventCalendar({
    events: events.map((e) => ({ ...e, color: CALENDAR_COLOURS[e.calendar] })),
    now: NOW,
    defaultDate: NOW,
    defaultView: "workWeek",
    views: ["workWeek", "day"],
    dayClassName: (d) => (HOLIDAYS.has(dayKey(d)) ? "zen-bg-zen-warning-soft" : undefined),
    renderEvent: (event, ctx) => {
      const strong = document.createElement("span");
      strong.className = "zen-truncate zen-font-semibold";
      strong.textContent = event.title;
      const time = document.createElement("span");
      time.className = "zen-truncate zen-opacity-80";
      time.textContent = ctx.timeLabel;
      const col = document.createElement("span");
      col.className = "zen-flex zen-min-w-0 zen-flex-col";
      col.append(strong, time);
      return col;
    },
    toolbarActions: legend,
  }).el;
}

/** Section 9: your own toolbar. */
function controlled(): HTMLElement {
  let view: EventCalendarView = "day";
  let date = NOW;
  const label = document.createElement("span");
  label.className = "zen-text-sm zen-text-zen-muted-fg";
  const cal = EventCalendar({
    events: TEAM,
    now: NOW,
    view,
    date,
    hideToolbar: true,
    agendaDays: 3,
    emptyMessage: "Nothing booked for these three days",
  });
  const toggle = Button({ size: "sm", variant: "outline", children: "Show as list" });
  const sync = () => {
    cal.update({ view, date });
    label.textContent = date.toDateString();
    toggle.update({ children: view === "day" ? "Show as list" : "Show as day" });
  };
  const step = (days: number) => {
    date = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
    sync();
  };
  toggle.update({
    onClick: () => {
      view = view === "day" ? "agenda" : "day";
      sync();
    },
  });
  const bar = box(
    "zen-flex zen-flex-wrap zen-items-center zen-gap-2",
    Button({ size: "sm", variant: "outline", children: "Yesterday", onClick: () => step(-1) }).el,
    Button({ size: "sm", variant: "outline", children: "Tomorrow", onClick: () => step(1) }).el,
    toggle.el,
    label,
  );
  sync();
  return box("zen-flex zen-w-full zen-flex-col zen-gap-2", bar, cal.el);
}

export default function EventCalendarDemo(): HTMLElement {
  return DemoPage({
    title: "EventCalendar",
    description:
      "A month page, week and day time grids, and an agenda. It draws and it proposes: dragging, resizing and clicking empty time call you back, and nothing moves until you pass new events in.",
    sections: [
      {
        title: "1. Create, move, resize",
        codeTitle: "Three callbacks make it editable",
        codeDescription:
          "onSlotSelect fires for a click or a drag across empty time, onEventChange for a drag or resize of an event, with where it WOULD go. Apply it (or don't) and call update({ events }): the conflict policy, undo and permissions stay in your app. Keyboard: Tab to an event, Alt+arrows move it, Alt+Shift+Up/Down change its end. In the time grid, Tab to the slot cursor, arrows walk it, Enter creates. The 1:1 with Arun is readOnly, so it does not offer to move.",
        code: `let events = initial;
const cal = EventCalendar({
  events,
  onEventClick: (event) => openEditor(event),
  onSlotSelect: (slot) => openCreateDialog(slot),       // { start, end, allDay }
  onEventChange: (change) => {                           // { event, start, end, allDay, kind, source }
    events = events.map((e) => e.id === change.event.id
      ? { ...e, start: change.start, end: change.end, allDay: change.allDay } : e);
    cal.update({ events });
  },
  onTaskToggle: (event, done) => saveTask(event.id, done),
});
document.body.append(cal.el);`,
        render: () => editable(),
      },
      {
        title: "2. The month page",
        codeTitle: "Six weeks, always",
        codeDescription:
          "Every month is six weeks tall, so the page does not jump as you page through. Multi-day and all-day events are bars that line up across the cells; timed events are a dot, a time and a title. A day with more than maxEventsPerDay shows '+N more', which opens that day's list. The day number opens the day view.",
        code: `EventCalendar({ events, defaultView: "month", maxEventsPerDay: 3 }).el`,
        render: () => EventCalendar({ events: BUSY, now: NOW, defaultDate: NOW, defaultView: "month" }).el,
      },
      {
        title: "3. Read-only",
        codeTitle: "Leave the callbacks out",
        codeDescription:
          "Without onEventChange nothing is draggable; without onSlotSelect empty time is not interactive. No affordance is drawn for what will not work: a grab cursor on an event that cannot move is a dead control. canEditEvent and readOnly gate single events the same way.",
        code: `EventCalendar({ events, onEventClick: open }).el
EventCalendar({ events, onEventChange: save, canEditEvent: (e) => e.owner === me }).el`,
        render: () => EventCalendar({ events: TEAM, now: NOW, defaultDate: NOW, defaultView: "week" }).el,
      },
      {
        title: "4. Recurring events",
        codeTitle: "expandRecurrence, for the range on screen",
        codeDescription:
          "Store the rule, expand it for the range the calendar shows (onDateChange tells you when that moves). The RRULE subset covers DAILY, WEEKLY, MONTHLY and YEARLY with INTERVAL, COUNT, UNTIL, BYDAY (2TU, -1FR), BYMONTHDAY (-1 is the last day) and BYMONTH. Anything else throws a RecurrenceError instead of guessing. A 09:00 stand-up stays at 09:00 across a clock change.",
        code: `import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-vanilla";

const expand = (range) => expandRecurrence(
  { start: new Date(2026, 6, 1, 9), end: new Date(2026, 6, 1, 9, 15) },
  "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  range,
  { exdates: [new Date(2026, 6, 15, 9)] },
);
const cal = EventCalendar({
  events: expand(eventCalendarRange("month", new Date())),
  defaultView: "month",
  onDateChange: (d) => cal.update({ events: expand(eventCalendarRange("month", d)) }),
});`,
        render: () => recurring(),
      },
      {
        title: "5. Tasks, reminders, places",
        codeTitle: "Marks, not machinery",
        codeDescription:
          "kind: 'task' draws a checkbox beside the event (never inside its button) and done strikes it through. reminders and recurring draw a bell and a repeat mark, with words for screen readers; zen-ui does not fire reminders, which needs a server or a service worker. location shows when the block has room.",
        code: `{ id: "t1", title: "Send invoices", start, end: start, kind: "task", done: false }
{ id: "e5", title: "Release", start, end, reminders: [60, 1440], location: "Room 4" }`,
        // No defaultView: week is not offered, so it opens on the first view that is.
        render: () => EventCalendar({ events: TEAM, now: NOW, defaultDate: NOW, views: ["agenda", "day"], agendaDays: 7, onTaskToggle: () => undefined }).el,
      },
      {
        title: "6. Make it yours",
        codeTitle: "color, renderEvent, dayClassName, toolbarActions",
        codeDescription:
          "color takes any CSS colour (a per-calendar colour from your own map) and is mixed against the theme's background, so it holds in dark mode. renderEvent replaces the content but keeps the box, the colour and the controls. dayClassName marks holidays; eventClassName styles single events; toolbarActions puts your controls in the toolbar.",
        code: `EventCalendar({
  events: events.map((e) => ({ ...e, color: colours[e.calendar] })),
  defaultView: "workWeek",
  views: ["workWeek", "day"],
  dayClassName: (d) => (isHoliday(d) ? "zen-bg-zen-warning-soft" : undefined),
  renderEvent: (event, ctx) => titleAndTime(event.title, ctx.timeLabel),
  toolbarActions: legend,
}).el`,
        render: () => custom(),
      },
      {
        title: "7. Weeks that are not Monday to Friday",
        codeTitle: "weekStartsOn, nonWorkingDays, workingHours",
        codeDescription:
          "A Sunday-to-Thursday week with a Friday and Saturday weekend, working from 08:00 to 16:00. The work week leaves out the non-working days; the time grid shades the hours outside workingHours.",
        code: `EventCalendar({ events, defaultView: "workWeek",
  weekStartsOn: 0, nonWorkingDays: [5, 6], workingHours: [8, 16] }).el`,
        render: () =>
          EventCalendar({
            events: TEAM,
            now: NOW,
            defaultDate: NOW,
            defaultView: "workWeek",
            views: ["month", "workWeek"],
            weekStartsOn: 0,
            nonWorkingDays: [5, 6],
            workingHours: [8, 16],
          }).el,
      },
      {
        title: "8. Density",
        codeTitle: 'density: "compact" | "comfortable" | "touch", hourHeight, height',
        codeDescription:
          "compact: 36px hours and 20px rows. touch: 64px hours and 44px rows. hourHeight wins over density; height sets the time grid's scrolling area. Opt-in: it does not follow data-density.",
        code: `EventCalendar({ events, density: "compact", height: 420 }).el
EventCalendar({ events, density: "touch" }).el`,
        render: () =>
          box(
            "zen-flex zen-w-full zen-flex-col zen-gap-4",
            EventCalendar({ events: TEAM, now: NOW, defaultDate: NOW, density: "compact", height: 420, views: ["week", "month"] }).el,
            EventCalendar({ events: TEAM, now: NOW, defaultDate: NOW, density: "touch", defaultView: "day", views: ["day", "month"] }).el,
          ),
      },
      {
        title: "9. Your own toolbar",
        codeTitle: "Controlled view and date, hideToolbar",
        codeDescription:
          "Drive view and date from your own controls and hide the built-in toolbar. The agenda's emptyMessage replaces 'Nothing scheduled'.",
        code: `const cal = EventCalendar({ events, hideToolbar: true, view, date,
  emptyMessage: "Nothing booked for these three days" });
nextButton.onclick = () => cal.update({ date: nextDay(date) });`,
        render: () => controlled(),
      },
      {
        title: "10. Right to left",
        codeTitle: 'dir="rtl"',
        codeDescription:
          "Columns run right to left, Previous and Next point the right way, and Alt+Right moves an event to the day drawn on its right, which under RTL is the day before.",
        code: `const wrap = document.createElement("div");
wrap.dir = "rtl";
wrap.append(EventCalendar({ events, onEventChange: save }).el);`,
        render: () => {
          const wrap = box("zen-w-full", EventCalendar({ events: TEAM, now: NOW, defaultDate: NOW, onEventChange: () => undefined, onSlotSelect: () => undefined }).el);
          wrap.dir = "rtl";
          wrap.setAttribute("data-testid", "cal-rtl");
          return wrap;
        },
      },
      {
        title: "11. Events that are links",
        codeTitle: "href",
        codeDescription:
          "Give an event an href and it renders as a link, so middle-click, Ctrl+click and 'open in new tab' work, which a button with onEventClick and a navigate call cannot do. onEventClick still fires on a plain click. Dragging still moves it, and the release after a drag does not follow the link.",
        code: `const events = meetings.map((m) => ({ id: m.id, title: m.title, start: m.start, end: m.end, href: \`/meetings/\${m.id}\` }));

EventCalendar({ events, defaultView: "month" }).el`,
        render: () => {
          const wrap = box(
            "zen-w-full",
            EventCalendar({
              events: [
                { id: "l1", title: "Design review", start: at(21, 14), end: at(21, 15), href: "#meeting-l1" },
                { id: "l2", title: "Customer call", start: at(23, 11), end: at(23, 11, 30), href: "#meeting-l2", state: "info" },
              ],
              now: NOW,
              defaultDate: NOW,
              defaultView: "month",
              views: ["month", "week"],
            }).el,
          );
          wrap.setAttribute("data-testid", "cal-links");
          return wrap;
        },
      },
    ],
  });
}

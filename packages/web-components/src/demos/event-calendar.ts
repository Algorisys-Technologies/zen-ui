import { Button, eventCalendarRange, expandRecurrence, type CalendarEvent, type CalendarEventChange, type CalendarSlot } from "@algorisys/zen-ui-vanilla";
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

type CalendarEl = HTMLElement & {
  events: CalendarEvent[];
  now: Date;
  defaultDate: Date;
  views?: string[];
  nonWorkingDays?: number[];
  workingHours?: [number, number];
  renderEvent?: (event: CalendarEvent, ctx: { timeLabel: string }) => Node;
  dayClassName?: (d: Date) => string | undefined;
  toolbarActions?: Node;
  date?: Date;
};

/** Build a <zen-event-calendar>. Events go on as a PROPERTY because they carry Dates; the json attribute takes ISO strings. */
function ec(events: CalendarEvent[], attrs: Record<string, string> = {}): CalendarEl {
  const el = document.createElement("zen-event-calendar") as CalendarEl;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.events = events;
  el.now = NOW;
  el.defaultDate = NOW;
  return el;
}

const fmt = (d: Date) => d.toLocaleString("en-GB", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

const box = (className: string, ...children: Node[]) => {
  const div = document.createElement("div");
  div.className = className;
  div.append(...children);
  return div;
};

/** Section 1: a calendar wired the way an app wires it, by listening. */
function editable(): HTMLElement {
  let next = 100;
  const log = document.createElement("p");
  log.className = "zen-m-0 zen-text-sm zen-text-zen-muted-fg";
  log.setAttribute("aria-live", "polite");
  log.setAttribute("data-testid", "cal-log");
  log.textContent = "Drag an event, drag across empty time, or tick a task.";
  const cal = ec(TEAM);
  cal.addEventListener("zen-event-click", (e) => (log.textContent = `Opened ${(e as CustomEvent<CalendarEvent>).detail.title}`));
  cal.addEventListener("zen-slot-select", (e) => {
    const slot = (e as CustomEvent<CalendarSlot>).detail;
    cal.events = [...cal.events, { id: `new-${next++}`, title: "New event", start: slot.start, end: slot.end, allDay: slot.allDay, state: "success" }];
    log.textContent = `Created an event: ${slot.allDay ? "all day" : `${fmt(slot.start)} – ${fmt(slot.end)}`}`;
  });
  cal.addEventListener("zen-event-change", (e) => {
    const c = (e as CustomEvent<CalendarEventChange>).detail;
    cal.events = cal.events.map((x) => (x.id === c.event.id ? { ...x, start: c.start, end: c.end, allDay: c.allDay } : x));
    log.textContent = `${c.kind === "move" ? "Moved" : "Resized"} ${c.event.title}: ${fmt(c.start)} – ${fmt(c.end)} (${c.source})`;
  });
  cal.addEventListener("zen-task-toggle", (e) => {
    const [event, done] = (e as CustomEvent<[CalendarEvent, boolean]>).detail;
    cal.events = cal.events.map((x) => (x.id === event.id ? { ...x, done } : x));
    log.textContent = `${event.title}: ${done ? "done" : "not done"}`;
  });
  const wrap = box("zen-flex zen-w-full zen-flex-col zen-gap-2", cal, log);
  wrap.setAttribute("data-testid", "cal-editable");
  return wrap;
}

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
  const cal = ec(expand(eventCalendarRange("month", NOW)), { "default-view": "month" });
  cal.addEventListener("zen-date-change", (e) => {
    cal.events = expand(eventCalendarRange("month", (e as CustomEvent<Date>).detail));
  });
  return cal;
}

/** Section 6: the customisation hooks, as properties (they are functions and nodes). */
const CALENDAR_COLOURS: Record<string, string> = { personal: "#7c3aed", work: "#0891b2" };
const HOLIDAYS = new Set(["2026-07-24"]);
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function custom(): HTMLElement {
  const events = [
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
    legend.append(box("zen-flex zen-items-center zen-gap-1", swatch, document.createTextNode(name)));
  }
  const cal = ec(
    events.map((e) => ({ ...e, color: CALENDAR_COLOURS[e.calendar] })),
    { "default-view": "workWeek" },
  );
  cal.views = ["workWeek", "day"];
  cal.dayClassName = (d) => (HOLIDAYS.has(dayKey(d)) ? "zen-bg-zen-warning-soft" : undefined);
  cal.renderEvent = (event, ctx) => {
    const strong = document.createElement("span");
    strong.className = "zen-truncate zen-font-semibold";
    strong.textContent = event.title;
    const time = document.createElement("span");
    time.className = "zen-truncate zen-opacity-80";
    time.textContent = ctx.timeLabel;
    return box("zen-flex zen-min-w-0 zen-flex-col", strong, time);
  };
  cal.toolbarActions = legend;
  return cal;
}

/** Section 9: your own toolbar, driving the view and date attributes. */
function controlled(): HTMLElement {
  let view = "day";
  let date = NOW;
  const cal = ec(TEAM, { "hide-toolbar": "", "agenda-days": "3", "empty-message": "Nothing booked for these three days", view });
  cal.date = date;
  const label = document.createElement("span");
  label.className = "zen-text-sm zen-text-zen-muted-fg";
  const toggle = Button({ size: "sm", variant: "outline", children: "Show as list" });
  const sync = () => {
    cal.setAttribute("view", view);
    cal.date = date;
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
  sync();
  return box(
    "zen-flex zen-w-full zen-flex-col zen-gap-2",
    box(
      "zen-flex zen-flex-wrap zen-items-center zen-gap-2",
      Button({ size: "sm", variant: "outline", children: "Yesterday", onClick: () => step(-1) }).el,
      Button({ size: "sm", variant: "outline", children: "Tomorrow", onClick: () => step(1) }).el,
      toggle.el,
      label,
    ),
    cal,
  );
}

export default function EventCalendarDemo(): HTMLElement {
  return DemoPage({
    title: "EventCalendar",
    description:
      "A month page, week and day time grids, and an agenda. It draws and it proposes: dragging, resizing and clicking empty time fire events, and nothing moves until you hand new events back.",
    sections: [
      {
        title: "1. Create, move, resize",
        codeTitle: "Listening is what makes it editable",
        codeDescription:
          "zen-slot-select fires for a click or a drag across empty time, zen-event-change for a drag or resize of an event, with where it WOULD go. Apply it (or don't) and set el.events: the conflict policy, undo and permissions stay in your app. A calendar nobody listens to for zen-event-change is read-only. Keyboard: Tab to an event, Alt+arrows move it, Alt+Shift+Up/Down change its end. In the time grid, Tab to the slot cursor, arrows walk it, Enter creates. The 1:1 with Arun is readOnly, so it does not offer to move.",
        code: `<zen-event-calendar id="cal"></zen-event-calendar>
<script>
  const cal = document.getElementById("cal");
  cal.events = initial;                                   // Dates, as a property
  cal.addEventListener("zen-event-click", (e) => openEditor(e.detail));
  cal.addEventListener("zen-slot-select", (e) => openCreateDialog(e.detail));   // { start, end, allDay }
  cal.addEventListener("zen-event-change", (e) => {       // { event, start, end, allDay, kind, source }
    const c = e.detail;
    cal.events = cal.events.map((x) => x.id === c.event.id
      ? { ...x, start: c.start, end: c.end, allDay: c.allDay } : x);
  });
  cal.addEventListener("zen-task-toggle", (e) => {
    const [event, done] = e.detail;                       // two arguments, so a pair
    saveTask(event.id, done);
  });
</script>`,
        render: () => editable(),
      },
      {
        title: "2. The month page",
        codeTitle: "Six weeks, always",
        codeDescription:
          "Every month is six weeks tall, so the page does not jump as you page through. Multi-day and all-day events are bars that line up across the cells; timed events are a dot, a time and a title. A day with more than max-events-per-day shows '+N more', which opens that day's list. The day number opens the day view.",
        code: `<zen-event-calendar default-view="month" max-events-per-day="3" events='[
  { "id": "e5", "title": "Release", "start": "2026-07-23T14:00", "end": "2026-07-23T16:00", "state": "error" },
  { "id": "e6", "title": "Offsite", "start": "2026-07-23", "end": "2026-07-25", "allDay": true }
]'></zen-event-calendar>

<!-- JSON has no date type, so the element revives ISO strings into Dates. -->`,
        render: () => ec(BUSY, { "default-view": "month" }),
      },
      {
        title: "3. Read-only",
        codeTitle: "Do not listen for the edits",
        codeDescription:
          "With no zen-event-change listener nothing is draggable; with no zen-slot-select listener empty time is not interactive. No affordance is drawn for what will not work. canEditEvent (a property) and readOnly on an event gate single events the same way.",
        code: `<zen-event-calendar default-view="week"></zen-event-calendar>
<script>cal.canEditEvent = (e) => e.owner === me;</script>`,
        render: () => ec(TEAM, { "default-view": "week" }),
      },
      {
        title: "4. Recurring events",
        codeTitle: "expandRecurrence, for the range on screen",
        codeDescription:
          "Store the rule, expand it for the range the calendar shows (zen-date-change tells you when that moves). The RRULE subset covers DAILY, WEEKLY, MONTHLY and YEARLY with INTERVAL, COUNT, UNTIL, BYDAY (2TU, -1FR), BYMONTHDAY (-1 is the last day) and BYMONTH. Anything else throws a RecurrenceError instead of guessing. A 09:00 stand-up stays at 09:00 across a clock change.",
        code: `import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-web-components";

const expand = (range) => expandRecurrence(
  { start: new Date(2026, 6, 1, 9), end: new Date(2026, 6, 1, 9, 15) },
  "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  range,
);
cal.events = expand(eventCalendarRange("month", new Date()));
cal.addEventListener("zen-date-change", (e) => {
  cal.events = expand(eventCalendarRange("month", e.detail));
});`,
        render: () => recurring(),
      },
      {
        title: "5. Tasks, reminders, places",
        codeTitle: "Marks, not machinery",
        codeDescription:
          "kind: 'task' draws a checkbox beside the event (never inside its button) and done strikes it through. reminders and recurring draw a bell and a repeat mark, with words for screen readers; zen-ui does not fire reminders, which needs a server or a service worker. location shows when the block has room.",
        code: `{ "id": "t1", "title": "Send invoices", "start": "2026-07-24T17:00", "end": "2026-07-24T17:00", "kind": "task" }
{ "id": "e5", "title": "Release", "start": "…", "end": "…", "reminders": [60, 1440], "location": "Room 4" }`,
        // No default-view: week is not offered, so it opens on the first view that is.
        render: () => {
          const cal = ec(TEAM, { views: '["agenda", "day"]', "agenda-days": "7" });
          cal.addEventListener("zen-task-toggle", () => undefined);
          return cal;
        },
      },
      {
        title: "6. Make it yours",
        codeTitle: "color, renderEvent, dayClassName, toolbarActions",
        codeDescription:
          "color takes any CSS colour (a per-calendar colour from your own map) and is mixed against the theme's background, so it holds in dark mode. renderEvent replaces the content but keeps the box, the colour and the controls. dayClassName marks holidays; eventClassName styles single events; toolbarActions puts your controls in the toolbar. The functions and the node are properties.",
        code: `cal.events = events.map((e) => ({ ...e, color: colours[e.calendar] }));
cal.views = ["workWeek", "day"];
cal.dayClassName = (d) => (isHoliday(d) ? "zen-bg-zen-warning-soft" : undefined);
cal.renderEvent = (event, ctx) => titleAndTime(event.title, ctx.timeLabel);
cal.toolbarActions = legend;`,
        render: () => custom(),
      },
      {
        title: "7. Weeks that are not Monday to Friday",
        codeTitle: "week-starts-on, non-working-days, working-hours",
        codeDescription:
          "A Sunday-to-Thursday week with a Friday and Saturday weekend, working from 08:00 to 16:00. The work week leaves out the non-working days; the time grid shades the hours outside working-hours.",
        code: `<zen-event-calendar default-view="workWeek" week-starts-on="0"
  non-working-days="[5, 6]" working-hours="[8, 16]"></zen-event-calendar>`,
        render: () =>
          ec(TEAM, {
            "default-view": "workWeek",
            views: '["month", "workWeek"]',
            "week-starts-on": "0",
            "non-working-days": "[5, 6]",
            "working-hours": "[8, 16]",
          }),
      },
      {
        title: "8. Density",
        codeTitle: 'density="compact" | "comfortable" | "touch", hour-height, height',
        codeDescription:
          "compact: 36px hours and 20px rows. touch: 64px hours and 44px rows. hour-height wins over density; height sets the time grid's scrolling area. Opt-in: it does not follow data-density.",
        code: `<zen-event-calendar density="compact" height="420"></zen-event-calendar>
<zen-event-calendar density="touch"></zen-event-calendar>`,
        render: () =>
          box(
            "zen-flex zen-w-full zen-flex-col zen-gap-4",
            ec(TEAM, { density: "compact", height: "420", views: '["week", "month"]' }),
            ec(TEAM, { density: "touch", "default-view": "day", views: '["day", "month"]' }),
          ),
      },
      {
        title: "9. Your own toolbar",
        codeTitle: "view, date, hide-toolbar",
        codeDescription:
          "Drive view and date from your own controls and hide the built-in toolbar. The agenda's empty-message replaces 'Nothing scheduled'.",
        code: `<zen-event-calendar hide-toolbar view="day" agenda-days="3"
  empty-message="Nothing booked for these three days"></zen-event-calendar>
<script>
  next.onclick = () => (cal.date = nextDay(cal.date));
  list.onclick = () => cal.setAttribute("view", "agenda");
</script>`,
        render: () => controlled(),
      },
      {
        title: "10. Right to left",
        codeTitle: 'dir="rtl"',
        codeDescription:
          "Columns run right to left, Previous and Next point the right way, and Alt+Right moves an event to the day drawn on its right, which under RTL is the day before.",
        code: `<div dir="rtl"><zen-event-calendar></zen-event-calendar></div>`,
        render: () => {
          const cal = ec(TEAM);
          cal.addEventListener("zen-event-change", () => undefined);
          cal.addEventListener("zen-slot-select", () => undefined);
          const wrap = box("zen-w-full", cal);
          wrap.dir = "rtl";
          wrap.setAttribute("data-testid", "cal-rtl");
          return wrap;
        },
      },
      {
        title: "11. Events that are links",
        codeTitle: "href",
        codeDescription:
          "Give an event an href and it renders as a link, so middle-click, Ctrl+click and 'open in new tab' work, which a button with a zen-event-click listener and a navigate call cannot do. zen-event-click still fires on a plain click. Dragging still moves it, and the release after a drag does not follow the link.",
        code: `<zen-event-calendar default-view="month" events='[
  { "id": "l1", "title": "Design review", "start": "2026-07-21T14:00", "end": "2026-07-21T15:00",
    "href": "/meetings/l1" }
]'></zen-event-calendar>`,
        render: () => {
          const cal = ec(
            [
              { id: "l1", title: "Design review", start: at(21, 14), end: at(21, 15), href: "#meeting-l1" },
              { id: "l2", title: "Customer call", start: at(23, 11), end: at(23, 11, 30), href: "#meeting-l2", state: "info" },
            ],
            { "default-view": "month", views: '["month", "week"]' },
          );
          const wrap = box("zen-w-full", cal);
          wrap.setAttribute("data-testid", "cal-links");
          return wrap;
        },
      },
    ],
  });
}

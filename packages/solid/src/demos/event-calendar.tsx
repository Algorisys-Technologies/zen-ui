import { createSignal, For } from "solid-js";
import {
  EventCalendar,
  type CalendarEvent,
  type CalendarEventChange,
  type CalendarSlot,
} from "../components/event-calendar/event-calendar";
import { Button } from "../components/button/button";
import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-core/event-calendar";
import type { EventCalendarView } from "@algorisys/zen-ui-core/event-calendar";
import { DemoPage, DemoSection } from "./demo-helpers";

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

/** Section 1: a calendar wired the way an app wires it. */
const Editable = () => {
  const [events, setEvents] = createSignal<CalendarEvent[]>(TEAM);
  const [log, setLog] = createSignal("Drag an event, drag across empty time, or tick a task.");
  let next = 100;
  const fmt = (d: Date) => d.toLocaleString("en-GB", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  const change = (c: CalendarEventChange) => {
    setEvents((list) => list.map((e) => (e.id === c.event.id ? { ...e, start: c.start, end: c.end, allDay: c.allDay } : e)));
    setLog(`${c.kind === "move" ? "Moved" : "Resized"} ${c.event.title}: ${fmt(c.start)} – ${fmt(c.end)} (${c.source})`);
  };
  const create = (slot: CalendarSlot) => {
    const id = `new-${next++}`;
    setEvents((list) => [...list, { id, title: "New event", start: slot.start, end: slot.end, allDay: slot.allDay, state: "success" }]);
    setLog(`Created an event: ${slot.allDay ? "all day" : `${fmt(slot.start)} – ${fmt(slot.end)}`}`);
  };

  return (
    <div class="zen-flex zen-w-full zen-flex-col zen-gap-2" data-testid="cal-editable">
      <EventCalendar
        events={events()}
        now={NOW}
        defaultDate={NOW}
        onEventClick={(e) => setLog(`Opened ${e.title}`)}
        onSlotSelect={create}
        onEventChange={change}
        onTaskToggle={(e, done) => {
          setEvents((list) => list.map((x) => (x.id === e.id ? { ...x, done } : x)));
          setLog(`${e.title}: ${done ? "done" : "not done"}`);
        }}
      />
      <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite" data-testid="cal-log">
        {log()}
      </p>
    </div>
  );
};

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

/** Section 4: recurrence, expanded for the range the calendar is showing. */
const Recurring = () => {
  const masters = [
    { id: "r1", title: "Stand-up", start: at(1, 9), end: at(1, 9, 15), rule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" },
    { id: "r2", title: "Sprint review", start: at(3, 15), end: at(3, 16), rule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=FR" },
    { id: "r3", title: "Payroll", start: at(31), end: at(31), allDay: true, rule: "FREQ=MONTHLY;BYMONTHDAY=-1" },
    { id: "r4", title: "Town hall", start: at(14, 16), end: at(14, 17), rule: "FREQ=MONTHLY;BYDAY=2TU" },
  ];
  const [range, setRange] = createSignal(eventCalendarRange("month", NOW));
  const events = () =>
    masters.flatMap((m) =>
      expandRecurrence(m, m.rule, range()).map((o, i) => ({
        id: `${m.id}-${i}`,
        title: m.title,
        start: o.start,
        end: o.end,
        allDay: m.allDay,
        recurring: true,
        state: m.allDay ? ("success" as const) : ("default" as const),
      })),
    );
  return (
    <EventCalendar
      events={events()}
      now={NOW}
      defaultDate={NOW}
      defaultView="month"
      onDateChange={(d) => setRange(eventCalendarRange("month", d))}
    />
  );
};

/** Section 6: the customisation hooks together. */
const CALENDAR_COLOURS: Record<string, string> = { personal: "#7c3aed", work: "#0891b2" };
const Custom = () => {
  const holidays = new Set(["2026-07-24"]);
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const events: (CalendarEvent & { calendar: string })[] = [
    { id: "c1", title: "Gym", start: at(21, 7), end: at(21, 8), calendar: "personal" },
    { id: "c2", title: "Roadmap", start: at(21, 10), end: at(21, 12), calendar: "work" },
    { id: "c3", title: "Dentist", start: at(22, 16), end: at(22, 17), calendar: "personal" },
    { id: "c4", title: "Customer visit", start: at(23, 9), end: at(23, 13), calendar: "work" },
  ];
  return (
    <EventCalendar
      events={events.map((e) => ({ ...e, color: CALENDAR_COLOURS[e.calendar] }))}
      now={NOW}
      defaultDate={NOW}
      defaultView="workWeek"
      views={["workWeek", "day"]}
      dayClassName={(d) => (holidays.has(key(d)) ? "zen-bg-zen-warning-soft" : undefined)}
      renderEvent={(event, ctx) => (
        <span class="zen-flex zen-min-w-0 zen-flex-col">
          <span class="zen-truncate zen-font-semibold">{event.title}</span>
          <span class="zen-truncate zen-opacity-80">{ctx.timeLabel}</span>
        </span>
      )}
      toolbarActions={
        <div class="zen-flex zen-items-center zen-gap-3 zen-text-xs">
          <For each={Object.entries(CALENDAR_COLOURS)}>
            {([name, colour]) => (
              <span class="zen-flex zen-items-center zen-gap-1">
                <span class="zen-h-2.5 zen-w-2.5 zen-rounded-zen-full" style={{ "background-color": colour }} />
                {name}
              </span>
            )}
          </For>
        </div>
      }
    />
  );
};

/** Section 9: your own toolbar. */
const Controlled = () => {
  const [view, setView] = createSignal<EventCalendarView>("day");
  const [date, setDate] = createSignal(NOW);
  const step = (days: number) => setDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
  return (
    <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
      <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
        <Button size="sm" variant="outline" onClick={() => step(-1)}>Yesterday</Button>
        <Button size="sm" variant="outline" onClick={() => step(1)}>Tomorrow</Button>
        <Button size="sm" variant="outline" onClick={() => setView(view() === "day" ? "agenda" : "day")}>
          {view() === "day" ? "Show as list" : "Show as day"}
        </Button>
        <span class="zen-text-sm zen-text-zen-muted-fg">{date().toDateString()}</span>
      </div>
      <EventCalendar events={TEAM} now={NOW} view={view()} onViewChange={setView} date={date()} onDateChange={setDate} hideToolbar agendaDays={3} emptyMessage="Nothing booked for these three days" />
    </div>
  );
};

const NewEventCalendarDemo = () => (
  <DemoPage
    title="EventCalendar"
    description={
      <>
        A month page, week and day time grids, and an agenda. It draws and it proposes:
        dragging, resizing and clicking empty time call you back, and nothing moves until
        you pass new events in.
      </>
    }
  >
    <DemoSection
      title="1. Create, move, resize"
      codeTitle="Three callbacks make it editable"
      codeDescription="onSlotSelect fires for a click or a drag across empty time, onEventChange for a drag or resize of an event, with where it WOULD go. Apply it (or don't) and pass the new array back: the conflict policy, undo and permissions stay in your app. Keyboard: Tab to an event, Alt+arrows move it, Alt+Shift+Up/Down change its end. In the time grid, Tab to the slot cursor, arrows walk it, Enter creates. The 1:1 with Arun is readOnly, so it does not offer to move."
      code={`const [events, setEvents] = createSignal(initial);

<EventCalendar
  events={events()}
  onEventClick={(event) => openEditor(event)}
  onSlotSelect={(slot) => openCreateDialog(slot)}         // { start, end, allDay }
  onEventChange={(change) =>                               // { event, start, end, allDay, kind, source }
    setEvents((list) => list.map((e) =>
      e.id === change.event.id ? { ...e, start: change.start, end: change.end, allDay: change.allDay } : e))}
  onTaskToggle={(event, done) => saveTask(event.id, done)}
/>`}
    >
      <Editable />
    </DemoSection>

    <DemoSection
      title="2. The month page"
      codeTitle="Six weeks, always"
      codeDescription="Every month is six weeks tall, so the page does not jump as you page through. Multi-day and all-day events are bars that line up across the cells; timed events are a dot, a time and a title. A day with more than maxEventsPerDay shows '+N more', which opens that day's list. The day number opens the day view."
      code={`<EventCalendar events={events} defaultView="month" maxEventsPerDay={3} />`}
    >
      <EventCalendar events={BUSY} now={NOW} defaultDate={NOW} defaultView="month" />
    </DemoSection>

    <DemoSection
      title="3. Read-only"
      codeTitle="Leave the callbacks out"
      codeDescription="Without onEventChange nothing is draggable; without onSlotSelect empty time is not interactive. No affordance is drawn for what will not work: a grab cursor on an event that cannot move is a dead control. canEditEvent and readOnly gate single events the same way."
      code={`<EventCalendar events={events} onEventClick={open} />
<EventCalendar events={events} onEventChange={save} canEditEvent={(e) => e.owner === me} />`}
    >
      <EventCalendar events={TEAM} now={NOW} defaultDate={NOW} defaultView="week" />
    </DemoSection>

    <DemoSection
      title="4. Recurring events"
      codeTitle="expandRecurrence, for the range on screen"
      codeDescription="Store the rule, expand it for the range the calendar shows (onDateChange tells you when that moves). The RRULE subset covers DAILY, WEEKLY, MONTHLY and YEARLY with INTERVAL, COUNT, UNTIL, BYDAY (2TU, -1FR), BYMONTHDAY (-1 is the last day) and BYMONTH. Anything else throws a RecurrenceError instead of guessing. A 09:00 stand-up stays at 09:00 across a clock change."
      code={`import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-solid";

const [range, setRange] = createSignal(eventCalendarRange("month", new Date()));
const occurrences = () => expandRecurrence(
  { start: new Date(2026, 6, 1, 9), end: new Date(2026, 6, 1, 9, 15) },
  "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  range(),
  { exdates: [new Date(2026, 6, 15, 9)] },
);

<EventCalendar events={occurrences()} defaultView="month"
  onDateChange={(d) => setRange(eventCalendarRange("month", d))} />`}
    >
      <Recurring />
    </DemoSection>

    <DemoSection
      title="5. Tasks, reminders, places"
      codeTitle="Marks, not machinery"
      codeDescription="kind: 'task' draws a checkbox beside the event (never inside its button) and done strikes it through. reminders and recurring draw a bell and a repeat mark, with words for screen readers; zen-ui does not fire reminders, which needs a server or a service worker. location shows when the block has room."
      code={`{ id: "t1", title: "Send invoices", start, end: start, kind: "task", done: false }
{ id: "e5", title: "Release", start, end, reminders: [60, 1440], location: "Room 4" }`}
    >
      {/* No defaultView: week is not offered, so it opens on the first view that is. */}
      <EventCalendar events={TEAM} now={NOW} defaultDate={NOW} views={["agenda", "day"]} agendaDays={7} onTaskToggle={() => undefined} />
    </DemoSection>

    <DemoSection
      title="6. Make it yours"
      codeTitle="color, renderEvent, dayClassName, toolbarActions"
      codeDescription="color takes any CSS colour (a per-calendar colour from your own map) and is mixed against the theme's background, so it holds in dark mode. renderEvent replaces the content but keeps the box, the colour and the controls. dayClassName marks holidays; eventClassName styles single events; toolbarActions puts your controls in the toolbar."
      code={`<EventCalendar
  events={events.map((e) => ({ ...e, color: colours[e.calendar] }))}
  defaultView="workWeek"
  views={["workWeek", "day"]}
  dayClassName={(d) => (isHoliday(d) ? "zen-bg-zen-warning-soft" : undefined)}
  renderEvent={(event, ctx) => <><b>{event.title}</b> {ctx.timeLabel}</>}
  toolbarActions={<Legend />}
/>`}
    >
      <Custom />
    </DemoSection>

    <DemoSection
      title="7. Weeks that are not Monday to Friday"
      codeTitle="weekStartsOn, nonWorkingDays, workingHours"
      codeDescription="A Sunday-to-Thursday week with a Friday and Saturday weekend, working from 08:00 to 16:00. The work week leaves out the non-working days; the time grid shades the hours outside workingHours."
      code={`<EventCalendar events={events} defaultView="workWeek"
  weekStartsOn={0} nonWorkingDays={[5, 6]} workingHours={[8, 16]} />`}
    >
      <EventCalendar events={TEAM} now={NOW} defaultDate={NOW} defaultView="workWeek" views={["month", "workWeek"]} weekStartsOn={0} nonWorkingDays={[5, 6]} workingHours={[8, 16]} />
    </DemoSection>

    <DemoSection
      title="8. Density"
      codeTitle='density="compact" | "comfortable" | "touch", hourHeight, height'
      codeDescription="compact: 36px hours and 20px rows. touch: 64px hours and 44px rows. hourHeight wins over density; height sets the time grid's scrolling area. Opt-in: it does not follow data-density."
      code={`<EventCalendar events={events} density="compact" height={420} />
<EventCalendar events={events} density="touch" />`}
    >
      <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
        <EventCalendar events={TEAM} now={NOW} defaultDate={NOW} density="compact" height={420} views={["week", "month"]} />
        <EventCalendar events={TEAM} now={NOW} defaultDate={NOW} density="touch" defaultView="day" views={["day", "month"]} />
      </div>
    </DemoSection>

    <DemoSection
      title="9. Your own toolbar"
      codeTitle="Controlled view and date, hideToolbar"
      codeDescription="Drive view and date from your own controls and hide the built-in toolbar. The agenda's emptyMessage replaces 'Nothing scheduled'."
      code={`<EventCalendar events={events} hideToolbar
  view={view()} onViewChange={setView} date={date()} onDateChange={setDate}
  emptyMessage="Nothing booked for these three days" />`}
    >
      <Controlled />
    </DemoSection>

    <DemoSection
      title="10. Right to left"
      codeTitle='dir="rtl"'
      codeDescription="Columns run right to left, Previous and Next point the right way, and Alt+Right moves an event to the day drawn on its right, which under RTL is the day before."
      code={`<div dir="rtl"><EventCalendar events={events} onEventChange={save} /></div>`}
    >
      <div dir="rtl" class="zen-w-full" data-testid="cal-rtl">
        <EventCalendar events={TEAM} now={NOW} defaultDate={NOW} onEventChange={() => undefined} onSlotSelect={() => undefined} />
      </div>
    </DemoSection>

    <DemoSection
      title="11. Events that are links"
      codeTitle="href"
      codeDescription="Give an event an href and it renders as a link, so middle-click, Ctrl+click and 'open in new tab' work, which a button with onEventClick and navigate() cannot do. onEventClick still fires on a plain click. Dragging still moves it, and the release after a drag does not follow the link."
      code={`const events = meetings.map((m) => ({ id: m.id, title: m.title, start: m.start, end: m.end, href: \`/meetings/\${m.id}\` }));

<EventCalendar events={events} defaultView="month" />`}
    >
      <div class="zen-w-full" data-testid="cal-links">
        <EventCalendar
          events={[
            { id: "l1", title: "Design review", start: at(21, 14), end: at(21, 15), href: "#meeting-l1" },
            { id: "l2", title: "Customer call", start: at(23, 11), end: at(23, 11, 30), href: "#meeting-l2", state: "info" },
          ]}
          now={NOW}
          defaultDate={NOW}
          defaultView="month"
          views={["month", "week"]}
        />
      </div>
    </DemoSection>
  </DemoPage>
);

export default NewEventCalendarDemo;

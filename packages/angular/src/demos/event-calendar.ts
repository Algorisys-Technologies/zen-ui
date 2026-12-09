import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { eventCalendarRange, expandRecurrence, type EventCalendarView } from "@algorisys/zen-ui-core/event-calendar";
import { Button } from "../components/button/button";
import {
  EventCalendar,
  type CalendarEvent,
  type CalendarEventChange,
  type CalendarSlot,
} from "../components/event-calendar/event-calendar";
import { CodeExample } from "./demo-helpers";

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

/** Section 6: the customisation hooks together. */
const CALENDAR_COLOURS: Record<string, string> = { personal: "#7c3aed", work: "#0891b2" };
const HOLIDAYS = new Set(["2026-07-24"]);
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const CUSTOM: (CalendarEvent & { calendar: string })[] = [
  { id: "c1", title: "Gym", start: at(21, 7), end: at(21, 8), calendar: "personal" },
  { id: "c2", title: "Roadmap", start: at(21, 10), end: at(21, 12), calendar: "work" },
  { id: "c3", title: "Dentist", start: at(22, 16), end: at(22, 17), calendar: "personal" },
  { id: "c4", title: "Customer visit", start: at(23, 9), end: at(23, 13), calendar: "work" },
];

const LINKS: CalendarEvent[] = [
  { id: "l1", title: "Design review", start: at(21, 14), end: at(21, 15), href: "#meeting-l1" },
  { id: "l2", title: "Customer call", start: at(23, 11), end: at(23, 11, 30), href: "#meeting-l2", state: "info" },
];

const CODE = {
  editable: `events = signal(initial);

<zen-event-calendar
  [events]="events()"
  (eventClick)="openEditor($event)"
  (slotSelect)="openCreateDialog($event)"      // { start, end, allDay }
  (eventChange)="apply($event)"                 // { event, start, end, allDay, kind, source }
  (taskToggle)="saveTask($event.event.id, $event.done)"
/>

apply(change: CalendarEventChange) {
  this.events.update((list) => list.map((e) =>
    e.id === change.event.id ? { ...e, start: change.start, end: change.end, allDay: change.allDay } : e));
}`,
  month: `<zen-event-calendar [events]="events" defaultView="month" [maxEventsPerDay]="3" />`,
  readOnly: `<zen-event-calendar [events]="events" (eventClick)="open($event)" />
<zen-event-calendar [events]="events" (eventChange)="save($event)" [canEditEvent]="isMine" />`,
  recurring: `import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-angular";

range = signal(eventCalendarRange("month", new Date()));
occurrences = computed(() => expandRecurrence(
  { start: new Date(2026, 6, 1, 9), end: new Date(2026, 6, 1, 9, 15) },
  "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  this.range(),
  { exdates: [new Date(2026, 6, 15, 9)] },
));

<zen-event-calendar [events]="occurrences()" defaultView="month"
  (dateChange)="range.set(eventCalendarRange('month', $event))" />`,
  tasks: `{ id: "t1", title: "Send invoices", start, end: start, kind: "task", done: false }
{ id: "e5", title: "Release", start, end, reminders: [60, 1440], location: "Room 4" }`,
  custom: `<zen-event-calendar
  [events]="coloured"
  defaultView="workWeek"
  [views]="['workWeek', 'day']"
  [dayClass]="holidayClass"
  [renderEvent]="content"
>
  <div toolbarActions><app-legend /></div>
</zen-event-calendar>

<ng-template #content let-event let-time="timeLabel"><b>{{ event.title }}</b> {{ time }}</ng-template>`,
  weeks: `<zen-event-calendar [events]="events" defaultView="workWeek"
  [weekStartsOn]="0" [nonWorkingDays]="[5, 6]" [workingHours]="[8, 16]" />`,
  density: `<zen-event-calendar [events]="events" density="compact" [height]="420" />
<zen-event-calendar [events]="events" density="touch" />`,
  controlled: `<zen-event-calendar [events]="events" hideToolbar
  [(view)]="view" [(date)]="date"
  emptyMessage="Nothing booked for these three days" />`,
  rtl: `<div dir="rtl"><zen-event-calendar [events]="events" (eventChange)="save($event)" /></div>`,
  links: `events = meetings.map((m) => ({ id: m.id, title: m.title, start: m.start, end: m.end, href: \`/meetings/\${m.id}\` }));

<zen-event-calendar [events]="events" defaultView="month" />`,
};

/**
 * EventCalendar demo — the same sections, titles and descriptions as React's
 * demos/event-calendar.tsx, and the same data, so scripts/check-calendar-dom.mjs
 * drives both alike.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, EventCalendar, CodeExample],
  template: `
    <div class="demo-page">
      <h1>EventCalendar</h1>
      <p class="lede">
        A month page, week and day time grids, and an agenda. It draws and it proposes: dragging, resizing and clicking
        empty time call you back, and nothing moves until you pass new events in.
      </p>

      <section class="demo-section">
        <h2>1. Create, move, resize</h2>
        <zen-code-example
          title="Three callbacks make it editable"
          description="(slotSelect) fires for a click or a drag across empty time, (eventChange) for a drag or resize of an event, with where it WOULD go. Apply it (or don't) and pass the new array back: the conflict policy, undo and permissions stay in your app. Keyboard: Tab to an event, Alt+arrows move it, Alt+Shift+Up/Down change its end. In the time grid, Tab to the slot cursor, arrows walk it, Enter creates. The 1:1 with Arun is readOnly, so it does not offer to move."
          [code]="code.editable"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2" data-testid="cal-editable">
            <zen-event-calendar
              [events]="events()"
              [now]="now"
              [defaultDate]="now"
              (eventClick)="log.set('Opened ' + $event.title)"
              (slotSelect)="create($event)"
              (eventChange)="change($event)"
              (taskToggle)="toggle($event.event, $event.done)"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite" data-testid="cal-log">{{ log() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The month page</h2>
        <zen-code-example
          title="Six weeks, always"
          description="Every month is six weeks tall, so the page does not jump as you page through. Multi-day and all-day events are bars that line up across the cells; timed events are a dot, a time and a title. A day with more than maxEventsPerDay shows '+N more', which opens that day's list. The day number opens the day view."
          [code]="code.month"
        >
          <zen-event-calendar [events]="busy" [now]="now" [defaultDate]="now" defaultView="month" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Read-only</h2>
        <zen-code-example
          title="Leave the callbacks out"
          description="Without (eventChange) nothing is draggable; without (slotSelect) empty time is not interactive. No affordance is drawn for what will not work: a grab cursor on an event that cannot move is a dead control. canEditEvent and readOnly gate single events the same way."
          [code]="code.readOnly"
        >
          <zen-event-calendar [events]="team" [now]="now" [defaultDate]="now" defaultView="week" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Recurring events</h2>
        <zen-code-example
          title="expandRecurrence, for the range on screen"
          description="Store the rule, expand it for the range the calendar shows ((dateChange) tells you when that moves). The RRULE subset covers DAILY, WEEKLY, MONTHLY and YEARLY with INTERVAL, COUNT, UNTIL, BYDAY (2TU, -1FR), BYMONTHDAY (-1 is the last day) and BYMONTH. Anything else throws a RecurrenceError instead of guessing. A 09:00 stand-up stays at 09:00 across a clock change."
          [code]="code.recurring"
        >
          <zen-event-calendar
            [events]="recurring()"
            [now]="now"
            [defaultDate]="now"
            defaultView="month"
            (dateChange)="$event && range.set(monthRange($event))"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Tasks, reminders, places</h2>
        <zen-code-example
          title="Marks, not machinery"
          description="kind: 'task' draws a checkbox beside the event (never inside its button) and done strikes it through. reminders and recurring draw a bell and a repeat mark, with words for screen readers; zen-ui does not fire reminders, which needs a server or a service worker. location shows when the block has room."
          [code]="code.tasks"
        >
          <!-- No defaultView: week is not offered, so it opens on the first view that is. -->
          <zen-event-calendar [events]="team" [now]="now" [defaultDate]="now" [views]="['agenda', 'day']" [agendaDays]="7" (taskToggle)="noop()" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Make it yours</h2>
        <zen-code-example
          title="color, renderEvent, dayClass, toolbarActions"
          description="color takes any CSS colour (a per-calendar colour from your own map) and is mixed against the theme's background, so it holds in dark mode. renderEvent replaces the content but keeps the box, the colour and the controls. dayClass marks holidays; eventClass styles single events; toolbarActions puts your controls in the toolbar."
          [code]="code.custom"
        >
          <zen-event-calendar
            [events]="custom"
            [now]="now"
            [defaultDate]="now"
            defaultView="workWeek"
            [views]="['workWeek', 'day']"
            [dayClass]="holidayClass"
            [renderEvent]="customContent"
          >
            <div toolbarActions class="zen-flex zen-items-center zen-gap-3 zen-text-xs">
              @for (c of colours; track c.name) {
                <span class="zen-flex zen-items-center zen-gap-1">
                  <span class="zen-h-2.5 zen-w-2.5 zen-rounded-zen-full" [style.background-color]="c.colour"></span>{{ c.name }}
                </span>
              }
            </div>
          </zen-event-calendar>
          <ng-template #customContent let-event let-time="timeLabel">
            <span class="zen-flex zen-min-w-0 zen-flex-col">
              <span class="zen-truncate zen-font-semibold">{{ event.title }}</span>
              <span class="zen-truncate zen-opacity-80">{{ time }}</span>
            </span>
          </ng-template>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Weeks that are not Monday to Friday</h2>
        <zen-code-example
          title="weekStartsOn, nonWorkingDays, workingHours"
          description="A Sunday-to-Thursday week with a Friday and Saturday weekend, working from 08:00 to 16:00. The work week leaves out the non-working days; the time grid shades the hours outside workingHours."
          [code]="code.weeks"
        >
          <zen-event-calendar
            [events]="team"
            [now]="now"
            [defaultDate]="now"
            defaultView="workWeek"
            [views]="['month', 'workWeek']"
            [weekStartsOn]="0"
            [nonWorkingDays]="[5, 6]"
            [workingHours]="[8, 16]"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Density</h2>
        <zen-code-example
          title='density="compact" | "comfortable" | "touch", hourHeight, height'
          description="compact: 36px hours and 20px rows. touch: 64px hours and 44px rows. hourHeight wins over density; height sets the time grid's scrolling area. Opt-in: it does not follow data-density."
          [code]="code.density"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-event-calendar [events]="team" [now]="now" [defaultDate]="now" density="compact" [height]="420" [views]="['week', 'month']" />
            <zen-event-calendar [events]="team" [now]="now" [defaultDate]="now" density="touch" defaultView="day" [views]="['day', 'month']" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. Your own toolbar</h2>
        <zen-code-example
          title="Controlled view and date, hideToolbar"
          description="Drive view and date from your own controls and hide the built-in toolbar. The agenda's emptyMessage replaces 'Nothing scheduled'."
          [code]="code.controlled"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
              <button zenButton size="sm" variant="outline" (click)="step(-1)">Yesterday</button>
              <button zenButton size="sm" variant="outline" (click)="step(1)">Tomorrow</button>
              <button zenButton size="sm" variant="outline" (click)="view.set(view() === 'day' ? 'agenda' : 'day')">{{
                view() === "day" ? "Show as list" : "Show as day"
              }}</button>
              <span class="zen-text-sm zen-text-zen-muted-fg">{{ date()?.toDateString() }}</span>
            </div>
            <zen-event-calendar
              [events]="team"
              [now]="now"
              [(view)]="view"
              [(date)]="date"
              hideToolbar
              [agendaDays]="3"
              emptyMessage="Nothing booked for these three days"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. Right to left</h2>
        <zen-code-example
          title='dir="rtl"'
          description="Columns run right to left, Previous and Next point the right way, and Alt+Right moves an event to the day drawn on its right, which under RTL is the day before."
          [code]="code.rtl"
        >
          <div dir="rtl" class="zen-w-full" data-testid="cal-rtl">
            <zen-event-calendar [events]="team" [now]="now" [defaultDate]="now" (eventChange)="noop()" (slotSelect)="noop()" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>11. Events that are links</h2>
        <zen-code-example
          title="href"
          description="Give an event an href and it renders as a link, so middle-click, Ctrl+click and 'open in new tab' work, which a button with (eventClick) and navigate() cannot do. (eventClick) still fires on a plain click. Dragging still moves it, and the release after a drag does not follow the link."
          [code]="code.links"
        >
          <div class="zen-w-full" data-testid="cal-links">
            <zen-event-calendar [events]="links" [now]="now" [defaultDate]="now" defaultView="month" [views]="['month', 'week']" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class EventCalendarDemo {
  protected readonly code = CODE;
  protected readonly now = NOW;
  protected readonly team = TEAM;
  protected readonly busy = BUSY;
  protected readonly links = LINKS;
  protected readonly custom = CUSTOM.map((e) => ({ ...e, color: CALENDAR_COLOURS[e.calendar] }));
  protected readonly colours = Object.entries(CALENDAR_COLOURS).map(([name, colour]) => ({ name, colour }));
  protected readonly holidayClass = (d: Date) => (HOLIDAYS.has(dayKey(d)) ? "zen-bg-zen-warning-soft" : undefined);
  protected readonly monthRange = (d: Date) => eventCalendarRange("month", d);
  protected readonly noop = () => undefined;

  /* Section 1: a calendar wired the way an app wires it. */
  protected readonly events = signal<CalendarEvent[]>(TEAM);
  protected readonly log = signal("Drag an event, drag across empty time, or tick a task.");
  private next = 100;

  protected change(c: CalendarEventChange): void {
    this.events.update((list) => list.map((e) => (e.id === c.event.id ? { ...e, start: c.start, end: c.end, allDay: c.allDay } : e)));
    this.log.set(`${c.kind === "move" ? "Moved" : "Resized"} ${c.event.title}: ${fmt(c.start)} – ${fmt(c.end)} (${c.source})`);
  }

  protected create(slot: CalendarSlot): void {
    const id = `new-${this.next++}`;
    this.events.update((list) => [...list, { id, title: "New event", start: slot.start, end: slot.end, allDay: slot.allDay, state: "success" }]);
    this.log.set(`Created an event: ${slot.allDay ? "all day" : `${fmt(slot.start)} – ${fmt(slot.end)}`}`);
  }

  protected toggle(event: CalendarEvent, done: boolean): void {
    this.events.update((list) => list.map((x) => (x.id === event.id ? { ...x, done } : x)));
    this.log.set(`${event.title}: ${done ? "done" : "not done"}`);
  }

  /* Section 4: recurrence, expanded for the range the calendar is showing. */
  protected readonly range = signal(eventCalendarRange("month", NOW));
  protected readonly recurring = computed(() =>
    MASTERS.flatMap((m) =>
      expandRecurrence(m, m.rule, this.range()).map((o, i) => ({
        id: `${m.id}-${i}`,
        title: m.title,
        start: o.start,
        end: o.end,
        allDay: m.allDay,
        recurring: true,
        state: m.allDay ? ("success" as const) : ("default" as const),
      })),
    ),
  );

  /* Section 9: your own toolbar. */
  protected readonly view = signal<EventCalendarView | undefined>("day");
  protected readonly date = signal<Date | undefined>(NOW);
  protected step(days: number): void {
    this.date.update((d) => {
      const from = d ?? NOW;
      return new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
    });
  }
}

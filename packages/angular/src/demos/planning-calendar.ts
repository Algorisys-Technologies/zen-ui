import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Button } from "../components/button/button";
import {
  PlanningCalendar,
  type PlanningAppointment,
  type PlanningAppointmentChange,
  type PlanningRow,
} from "../components/planning-calendar/planning-calendar";
import { CodeExample } from "./demo-helpers";

/* A fixed reference day, so the demo reads the same on any date and the probe
   has something to assert against. 2026-07-21 is a Tuesday. */
const NOW = new Date(2026, 6, 21, 11, 30, 0, 0);
const at = (day: number, h: number, m = 0) => new Date(2026, 6, day, h, m, 0, 0);

const TEAM: PlanningRow[] = [
  {
    id: "r1",
    title: "Rhea Iyer",
    subtitle: "Field engineer",
    appointments: [
      { id: "a1", start: at(20, 9), end: at(20, 12), title: "Site survey", state: "info" },
      { id: "a2", start: at(21, 10), end: at(21, 11, 30), title: "Install", subtitle: "Bay 4", state: "success" },
      { id: "a3", start: at(21, 11), end: at(21, 13), title: "Handover", state: "warning" },
      { id: "a4", start: at(23, 8), end: at(23, 17), title: "Training", state: "default" },
    ],
  },
  {
    id: "r2",
    title: "Arun Fernandes",
    subtitle: "Commissioning",
    appointments: [
      { id: "b1", start: at(20, 14), end: at(22, 11), title: "Rotterdam trip", state: "info" },
      { id: "b2", start: at(24, 9), end: at(24, 10), title: "Standup" },
      { id: "b3", start: at(24, 10), end: at(24, 11), title: "Review" },
      { id: "b4", start: at(24, 11), end: at(24, 12), title: "Retro" },
    ],
  },
  {
    id: "r3",
    title: "Bay 4",
    subtitle: "Workshop",
    appointments: [
      { id: "c1", start: at(21, 10), end: at(21, 11, 30), title: "Install", state: "success" },
      { id: "c2", start: at(25, 9), end: at(26, 18), title: "Maintenance window", state: "error" },
    ],
  },
];

const ONE_DAY: PlanningRow[] = [
  {
    id: "d1",
    title: "Rhea Iyer",
    appointments: [
      { id: "x1", start: at(21, 9), end: at(21, 10, 30), title: "Standup + triage", state: "info" },
      { id: "x2", start: at(21, 10), end: at(21, 12), title: "Install", state: "success" },
      { id: "x3", start: at(21, 10, 30), end: at(21, 11), title: "Call", state: "warning" },
      { id: "x4", start: at(21, 14), end: at(21, 14), title: "Cutover", state: "error" },
    ],
  },
  {
    id: "d2",
    title: "Arun Fernandes",
    appointments: [
      { id: "y1", start: at(20, 22), end: at(21, 6), title: "Night shift", state: "default" },
      { id: "y2", start: at(21, 13), end: at(22, 2), title: "Overnight cutover", state: "error" },
    ],
  },
];

const fmt = (d: Date) => `${d.getDate()} Jul ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const CODE = {
  basic: `rows: PlanningRow[] = [
  {
    id: "r1", title: "Rhea Iyer", subtitle: "Field engineer",
    appointments: [
      { id: "a2", start: new Date(2026, 6, 21, 10), end: new Date(2026, 6, 21, 11, 30),
        title: "Install", subtitle: "Bay 4", state: "success" },
    ],
  },
];

<zen-planning-calendar [rows]="rows" />`,
  views: `<zen-planning-calendar [rows]="rows" defaultView="month" />
<zen-planning-calendar [rows]="rows" [views]="['day', 'week']" />
<zen-planning-calendar [rows]="rows" [(view)]="view" />`,
  overlaps: `{ id: "x2", start: at(21, 10),     end: at(21, 12) }   // overlaps x3
{ id: "x3", start: at(21, 10, 30), end: at(21, 11) }   // -> lane 2
{ id: "y1", start: at(20, 22),     end: at(21, 6)  }   // clipped at the left
{ id: "x4", start: at(21, 14),     end: at(21, 14) }   // a milestone`,
  click: `<zen-planning-calendar
  [rows]="rows"
  (appointmentClick)="openEditor($event.appointment, $event.row)"
/>`,
  empty: `<zen-planning-calendar [rows]="[]" emptyMessage="No one is scheduled this week" />`,
  lanes: `<zen-planning-calendar [rows]="team" [laneHeight]="44" />`,
  density: `<zen-planning-calendar [rows]="team" density="compact" />
<zen-planning-calendar [rows]="team" density="touch" />`,
  reschedule: `<zen-planning-calendar
  [rows]="rows()"
  (appointmentChange)="apply($event)"
  [allowRowChange]="crossRows()"
  [canEditAppointment]="notMaintenance"
  [renderAppointment]="block"
>
  <button zenButton toolbarActions (click)="toggle()">Move between people</button>
</zen-planning-calendar>

<ng-template #block let-a let-compact="compact"><app-dot />@if (!compact) { {{ a.title }} }</ng-template>

apply({ appointment, toRow, start, end }: PlanningAppointmentChange) {
  this.rows.set(moveIn(this.rows(), appointment.id, toRow.id, start, end, { busy: true }));
  save(appointment.id, start, end).then(clearBusy, rollBack);
}`,
  hours: `<zen-planning-calendar [rows]="rows" defaultView="day" [dayStartHour]="8" [dayEndHour]="20" [workingHours]="[9, 17]" />
<zen-planning-calendar [rows]="rows" [weekStartsOn]="0" [nonWorkingDays]="[5, 6]" />`,
  emptyActions: `<zen-planning-calendar [rows]="onlyBusy() ? busyRows() : rows()">
  <button zenButton toolbarActions (click)="onlyBusy.set(!onlyBusy())">Only busy people</button>
</zen-planning-calendar>`,
};

/**
 * PlanningCalendar demo — the same sections, titles, descriptions and data as
 * React's demos/planning-calendar.tsx.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, PlanningCalendar, CodeExample],
  template: `
    <div class="demo-page">
      <h1>PlanningCalendar</h1>
      <p class="lede">
        Who is busy, and when. One row per resource, one axis of time, appointments as blocks on it — the question it
        answers is a comparison <em>across</em> rows.
      </p>

      <section class="demo-section">
        <h2>1. Resources down, time across</h2>
        <zen-code-example
          title="A row is a person, a room or a machine"
          description="Each row carries its own appointments, and every row shares one time axis, so 'who is free on Thursday' is a vertical read. The toolbar moves by one view at a time and Today returns to now. The current column is tinted, the weekend is shaded, and a red line marks the present moment — but only when the present is actually in view, because a line pinned to the left edge of next week reads as 'it is Monday morning'."
          [code]="code.basic"
        >
          <zen-planning-calendar [rows]="team" [now]="now" [defaultDate]="now" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Three views, one axis</h2>
        <zen-code-example
          title="A month is 31 columns, not a 6×7 page"
          description="Day is hours, week is days, month is days. The month is deliberately NOT a page grid: this is a resource-by-time chart, so wrapping it into weeks would give every resource six separate rows and destroy the comparison the component exists for. If you want a month page with one date per cell, that is Calendar. Pass views to offer fewer, or [(view)] to control it from your own toolbar."
          [code]="code.views"
        >
          <zen-planning-calendar [rows]="team" [now]="now" [defaultDate]="now" defaultView="month" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Overlaps stack; edges are cut, not squared off</h2>
        <zen-code-example
          title="The day view, where both actually show"
          description="Appointments that overlap are assigned lanes and stack, using exactly as many lanes as the busiest instant needs — so a double-booking is visible rather than hidden behind whichever block drew last. Back-to-back is not overlap: 10:00–11:00 and 11:00–12:00 share a lane, or a normal day would become a staircase. An appointment that starts before the view or ends after it is clipped, and the cut edge loses its border and corner so it reads as continuing rather than ending there. A zero-length appointment still gets a clickable sliver, because a 0%-wide block is indistinguishable from data that failed to load."
          [code]="code.overlaps"
        >
          <zen-planning-calendar [rows]="oneDay" [now]="now" [defaultDate]="now" defaultView="day" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Clicking an appointment</h2>
        <zen-code-example
          title="Clicking opens your editor"
          description="(appointmentClick) hands you the appointment and its row, and you open your own editor. Without (appointmentChange) nothing can be dragged, so this is the whole interaction; moving appointments is opt-in, in section 8. Every block is a real button whether or not you bind a handler, because they are the only things in the grid worth reaching by keyboard."
          [code]="code.click"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <zen-planning-calendar
              [rows]="team"
              [now]="now"
              [defaultDate]="now"
              (appointmentClick)="picked.set($event.appointment.title + ' — ' + $event.row.title)"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">{{ picked() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Empty</h2>
        <zen-code-example
          title="emptyMessage"
          description="No resources means there is nothing to compare, so the grid is not drawn at all — an empty axis with no rows under it reads as a component that failed to load."
          [code]="code.empty"
        >
          <zen-planning-calendar [rows]="[]" [now]="now" [defaultDate]="now" emptyMessage="No one is scheduled this week" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Lane height</h2>
        <zen-code-example
          title="laneHeight"
          description="Appointments that overlap stack in lanes inside a row; laneHeight sets how tall each lane is (30px by default). Taller lanes suit a touch screen. The small print follows --zen-schedule-label-font-size."
          [code]="code.lanes"
        >
          <div data-testid="lanes-tall" class="zen-w-full">
            <zen-planning-calendar [rows]="team" [now]="now" [defaultDate]="now" [laneHeight]="44" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Density</h2>
        <zen-code-example
          title='density="compact" | "comfortable" | "touch"'
          description="compact: 24px lanes. touch: 48px appointments. laneHeight, when given, wins. Opt-in, per component: it does not follow data-density, so a page that already sets that sees nothing move here. comfortable is the default and is the size it always was."
          [code]="code.density"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <div data-testid="lanes-compact" class="zen-w-full">
              <zen-planning-calendar [rows]="team" [now]="now" [defaultDate]="now" density="compact" />
            </div>
            <div data-testid="lanes-touch" class="zen-w-full">
              <zen-planning-calendar [rows]="team" [now]="now" [defaultDate]="now" density="touch" />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Rescheduling: it proposes, you apply</h2>
        <zen-code-example
          title="(appointmentChange), canEditAppointment, allowRowChange"
          description="With (appointmentChange) bound, a block can be dragged along its row (a long press starts it on touch), or focused and moved with Alt+Left and Alt+Right. A week or month moves whole days and keeps the times; a day view snaps to snapMinutes. Nothing moves until you change rows: confirm, save, roll back or refuse a clash, then pass the new rows back. Set busy on an appointment while its save is in flight; it dims, is announced as busy and cannot be moved again. allowRowChange lets a move land in another row, with Alt+Up and Alt+Down from the keyboard. canEditAppointment blocks some (here, the red maintenance window). renderAppointment replaces the content and toolbarActions adds your own controls. Turn on Refuse moves to see a proposal turned down: nothing moves, and a keyboard move at the edge of the week does not take the view with it — the view follows only a move you apply."
          [code]="code.reschedule"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <zen-planning-calendar
              [rows]="rows()"
              [now]="now"
              [defaultDate]="now"
              (appointmentChange)="onChange($event)"
              [allowRowChange]="crossRows()"
              [canEditAppointment]="notError"
              [renderAppointment]="dotBlock"
            >
              <button zenButton toolbarActions [variant]="crossRows() ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="crossRows()" (click)="crossRows.set(!crossRows())">
                Move between people
              </button>
              <button zenButton toolbarActions [variant]="refuse() ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="refuse()" (click)="refuse.set(!refuse())">
                Refuse moves
              </button>
            </zen-planning-calendar>
            <ng-template #dotBlock let-a let-compact="compact">
              <span aria-hidden="true" class="zen-h-2 zen-w-2 zen-shrink-0 zen-rounded-zen-full zen-bg-current zen-opacity-70"></span>
              @if (!compact) {
                <span class="zen-truncate zen-font-medium">{{ a.title }}</span>
              }
            </ng-template>
            <ul class="zen-m-0 zen-list-none zen-p-0 zen-text-sm zen-text-zen-muted-fg" data-testid="reschedule-log">
              @for (line of log(); track $index) {
                <li>{{ line }}</li>
              } @empty {
                <li>Drag a block, or focus one and press Alt+Right.</li>
              }
            </ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. Working hours and the first day of the week</h2>
        <zen-code-example
          title="dayStartHour, dayEndHour, workingHours, weekStartsOn"
          description="The day view draws 00:00 to 24:00 unless told otherwise; trim it to the hours you plan in, and appointments are placed against the trimmed axis. workingHours shades the rest, nonWorkingDays the weekend, and weekStartsOn (0 = Sunday) moves the first column of a week. The defaults are what the component always did."
          [code]="code.hours"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <div data-testid="hours-trimmed" class="zen-w-full">
              <zen-planning-calendar
                [rows]="oneDay"
                [now]="now"
                [defaultDate]="now"
                defaultView="day"
                [dayStartHour]="8"
                [dayEndHour]="20"
                [workingHours]="[9, 17]"
              />
            </div>
            <div data-testid="week-sunday" class="zen-w-full">
              <zen-planning-calendar [rows]="team" [now]="now" [defaultDate]="now" [weekStartsOn]="0" [nonWorkingDays]="[5, 6]" />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. Empty, with your own controls</h2>
        <zen-code-example
          title="toolbarActions keeps the toolbar when there are no rows"
          description="Without toolbarActions an empty calendar draws no toolbar (section 5): every view of an empty list is the same empty list. With them, the toolbar stays, because your controls usually decide the rows — here, a filter that can empty the calendar has to be able to fill it again. Previous, Today and Next stay too, for data loaded per range."
          [code]="code.emptyActions"
        >
          <div data-testid="empty-with-actions" class="zen-w-full">
            <zen-planning-calendar [rows]="hideAll() ? [] : team" [now]="now" [defaultDate]="now" emptyMessage="Everyone is filtered out">
              <button zenButton toolbarActions variant="outline" size="sm" [attr.aria-pressed]="hideAll()" (click)="hideAll.set(!hideAll())">{{
                hideAll() ? "Show everyone" : "Hide everyone"
              }}</button>
            </zen-planning-calendar>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PlanningCalendarDemo {
  protected readonly code = CODE;
  protected readonly now = NOW;
  protected readonly team = TEAM;
  protected readonly oneDay = ONE_DAY;
  protected readonly picked = signal("Nothing picked yet");
  protected readonly hideAll = signal(true);
  protected readonly notError = (a: PlanningAppointment) => a.state !== "error";

  /* Section 8: moves are proposed; this demo "saves" them after a short delay. */
  protected readonly rows = signal<PlanningRow[]>(structuredClone(TEAM));
  protected readonly crossRows = signal(false);
  protected readonly refuse = signal(false);
  protected readonly log = signal<string[]>([]);

  private apply(change: PlanningAppointmentChange, busy: boolean): void {
    this.rows.update((current) => {
      const moved = { ...change.appointment, start: change.start, end: change.end, busy };
      return current.map((row) => {
        const rest = row.appointments.filter((a) => a.id !== moved.id);
        return row.id === change.toRow.id ? { ...row, appointments: [...rest, moved] } : { ...row, appointments: rest };
      });
    });
  }

  protected onChange(change: PlanningAppointmentChange): void {
    // "Refuse moves": the proposal arrives and is turned down, so nothing moves.
    if (this.refuse()) {
      this.log.update((l) => [`${change.appointment.title}: refused (${change.source})`, ...l].slice(0, 4));
      return;
    }
    // Optimistic: show it moved and busy at once, clear busy when the "server" answers.
    this.apply(change, true);
    this.log.update((l) =>
      [
        `${change.appointment.title}: ${change.toRow.id === change.row.id ? "" : `${change.toRow.title}, `}${fmt(change.start)} → ${fmt(change.end)} (${change.source})`,
        ...l,
      ].slice(0, 4),
    );
    setTimeout(() => this.apply(change, false), 600);
  }
}

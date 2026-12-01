import { createSignal, For } from "solid-js";
import {
  PlanningCalendar,
  type PlanningAppointmentChange,
  type PlanningRow,
} from "../components/planning-calendar/planning-calendar";
import { Button } from "../components/button/button";
import { DemoPage, DemoSection } from "./demo-helpers";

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

/** Section 8: moves are proposed; this demo "saves" them after a short delay. */
const Reschedule = () => {
  const [rows, setRows] = createSignal<PlanningRow[]>(structuredClone(TEAM));
  const [crossRows, setCrossRows] = createSignal(false);
  const [refuse, setRefuse] = createSignal(false);
  const [log, setLog] = createSignal<string[]>([]);
  const fmt = (d: Date) =>
    `${d.getDate()} Jul ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  const apply = (change: PlanningAppointmentChange, busy: boolean) =>
    setRows((current) => {
      const moved = { ...change.appointment, start: change.start, end: change.end, busy };
      return current.map((row) => {
        const rest = row.appointments.filter((a) => a.id !== moved.id);
        return row.id === change.toRow.id ? { ...row, appointments: [...rest, moved] } : { ...row, appointments: rest };
      });
    });

  const onChange = (change: PlanningAppointmentChange) => {
    // "Refuse moves": the proposal arrives and is turned down, so nothing moves.
    if (refuse()) {
      setLog((l) => [`${change.appointment.title}: refused (${change.source})`, ...l].slice(0, 4));
      return;
    }
    // Optimistic: show it moved and busy at once, clear busy when the "server" answers.
    apply(change, true);
    setLog((l) => [
      `${change.appointment.title}: ${change.toRow.id === change.row.id ? "" : `${change.toRow.title}, `}${fmt(change.start)} → ${fmt(change.end)} (${change.source})`,
      ...l,
    ].slice(0, 4));
    setTimeout(() => apply(change, false), 600);
  };

  return (
    <div class="zen-flex zen-flex-col zen-gap-2">
      <PlanningCalendar
        rows={rows()}
        now={NOW}
        defaultDate={NOW}
        onAppointmentChange={onChange}
        allowRowChange={crossRows()}
        canEditAppointment={(a) => a.state !== "error"}
        renderAppointment={(a, ctx) => (
          <>
            <span
              aria-hidden="true"
              class="zen-h-2 zen-w-2 zen-shrink-0 zen-rounded-zen-full zen-bg-current zen-opacity-70"
            />
            {ctx.compact ? null : <span class="zen-truncate zen-font-medium">{a.title}</span>}
          </>
        )}
        toolbarActions={
          <>
            <Button
              variant={crossRows() ? "solid" : "outline"}
              size="sm"
              aria-pressed={crossRows()}
              onClick={() => setCrossRows(!crossRows())}
            >
              Move between people
            </Button>
            <Button
              variant={refuse() ? "solid" : "outline"}
              size="sm"
              aria-pressed={refuse()}
              onClick={() => setRefuse(!refuse())}
            >
              Refuse moves
            </Button>
          </>
        }
      />
      <ul class="zen-m-0 zen-list-none zen-p-0 zen-text-sm zen-text-zen-muted-fg" data-testid="reschedule-log">
        <For each={log()} fallback={<li>Drag a block, or focus one and press Alt+Right.</li>}>
          {(line) => <li>{line}</li>}
        </For>
      </ul>
    </div>
  );
};

/** Section 10: a filter that can empty the calendar keeps its toolbar. */
const EmptyWithActions = () => {
  const [hideAll, setHideAll] = createSignal(true);
  return (
    <div data-testid="empty-with-actions" class="zen-w-full">
      <PlanningCalendar
        rows={hideAll() ? [] : TEAM}
        now={NOW}
        defaultDate={NOW}
        emptyMessage="Everyone is filtered out"
        toolbarActions={
          <Button variant="outline" size="sm" aria-pressed={hideAll()} onClick={() => setHideAll(!hideAll())}>
            {hideAll() ? "Show everyone" : "Hide everyone"}
          </Button>
        }
      />
    </div>
  );
};

/** Section 4: a live click handler, so the section is not a dead control. */
const Clickable = () => {
  const [picked, setPicked] = createSignal<string>("Nothing picked yet");
  return (
    <div class="zen-flex zen-flex-col zen-gap-2">
      <PlanningCalendar
        rows={TEAM}
        now={NOW}
        defaultDate={NOW}
        onAppointmentClick={(appointment, row) =>
          setPicked(`${appointment.title} — ${row.title}`)
        }
      />
      <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
        {picked()}
      </p>
    </div>
  );
};

const NewPlanningCalendarDemo = () => (
  <DemoPage
    title="PlanningCalendar"
    description={
      <>
        Who is busy, and when. One row per resource, one axis of time,
        appointments as blocks on it — the question it answers is a comparison{" "}
        <em>across</em> rows.
      </>
    }
  >
    <DemoSection
      title="1. Resources down, time across"
      codeTitle="A row is a person, a room or a machine"
      codeDescription="Each row carries its own appointments, and every row shares one time axis, so 'who is free on Thursday' is a vertical read. The toolbar moves by one view at a time and Today returns to now. The current column is tinted, the weekend is shaded, and a red line marks the present moment — but only when the present is actually in view, because a line pinned to the left edge of next week reads as 'it is Monday morning'."
      code={`const rows = [
  {
    id: "r1", title: "Rhea Iyer", subtitle: "Field engineer",
    appointments: [
      { id: "a2", start: new Date(2026, 6, 21, 10), end: new Date(2026, 6, 21, 11, 30),
        title: "Install", subtitle: "Bay 4", state: "success" },
    ],
  },
];

<PlanningCalendar rows={rows} />`}
    >
      <PlanningCalendar rows={TEAM} now={NOW} defaultDate={NOW} />
    </DemoSection>

    <DemoSection
      title="2. Three views, one axis"
      codeTitle="A month is 31 columns, not a 6×7 page"
      codeDescription="Day is hours, week is days, month is days. The month is deliberately NOT a page grid: this is a resource-by-time chart, so wrapping it into weeks would give every resource six separate rows and destroy the comparison the component exists for. If you want a month page with one date per cell, that is Calendar. Pass views to offer fewer, or view + onViewChange to control it from your own toolbar."
      code={`<PlanningCalendar rows={rows} defaultView="month" />
<PlanningCalendar rows={rows} views={["day", "week"]} />
<PlanningCalendar rows={rows} view={view()} onViewChange={setView} />`}
    >
      <PlanningCalendar rows={TEAM} now={NOW} defaultDate={NOW} defaultView="month" />
    </DemoSection>

    <DemoSection
      title="3. Overlaps stack; edges are cut, not squared off"
      codeTitle="The day view, where both actually show"
      codeDescription="Appointments that overlap are assigned lanes and stack, using exactly as many lanes as the busiest instant needs — so a double-booking is visible rather than hidden behind whichever block drew last. Back-to-back is not overlap: 10:00–11:00 and 11:00–12:00 share a lane, or a normal day would become a staircase. An appointment that starts before the view or ends after it is clipped, and the cut edge loses its border and corner so it reads as continuing rather than ending there. A zero-length appointment still gets a clickable sliver, because a 0%-wide block is indistinguishable from data that failed to load."
      code={`{ id: "x2", start: at(21, 10),     end: at(21, 12) }   // overlaps x3
{ id: "x3", start: at(21, 10, 30), end: at(21, 11) }   // -> lane 2
{ id: "y1", start: at(20, 22),     end: at(21, 6)  }   // clipped at the left
{ id: "x4", start: at(21, 14),     end: at(21, 14) }   // a milestone`}
    >
      <PlanningCalendar rows={ONE_DAY} now={NOW} defaultDate={NOW} defaultView="day" />
    </DemoSection>

    <DemoSection
      title="4. Clicking an appointment"
      codeTitle="Clicking opens your editor"
      codeDescription="onAppointmentClick hands you the appointment and its row, and you open your own editor. Without onAppointmentChange nothing can be dragged, so this is the whole interaction; moving appointments is opt-in, in section 8. Every block is a real button whether or not you pass a handler, because they are the only things in the grid worth reaching by keyboard."
      code={`<PlanningCalendar
  rows={rows}
  onAppointmentClick={(appointment, row) => openEditor(appointment, row)}
/>`}
    >
      <Clickable />
    </DemoSection>

    <DemoSection
      title="5. Empty"
      codeTitle="emptyMessage"
      codeDescription="No resources means there is nothing to compare, so the grid is not drawn at all — an empty axis with no rows under it reads as a component that failed to load."
      code={`<PlanningCalendar rows={[]} emptyMessage="No one is scheduled this week" />`}
    >
      <PlanningCalendar rows={[]} now={NOW} defaultDate={NOW} emptyMessage="No one is scheduled this week" />
    </DemoSection>

    <DemoSection
      title="6. Lane height"
      codeTitle="laneHeight"
      codeDescription="Appointments that overlap stack in lanes inside a row; laneHeight sets how tall each lane is (30px by default). Taller lanes suit a touch screen. The small print follows --zen-schedule-label-font-size."
      code={`<PlanningCalendar rows={team} laneHeight={44} />`}
    >
      <div data-testid="lanes-tall" class="zen-w-full">
        <PlanningCalendar rows={TEAM} now={NOW} defaultDate={NOW} laneHeight={44} />
      </div>
    </DemoSection>

    <DemoSection
      title="7. Density"
      codeTitle='density="compact" | "comfortable" | "touch"'
      codeDescription="compact: 24px lanes. touch: 48px appointments. laneHeight, when given, wins. Opt-in, per component: it does not follow data-density, so a page that already sets that sees nothing move here. comfortable is the default and is the size it always was."
      code={`<PlanningCalendar rows={team} density="compact" />
<PlanningCalendar rows={team} density="touch" />`}
    >
      <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
        <div data-testid="lanes-compact" class="zen-w-full">
          <PlanningCalendar rows={TEAM} now={NOW} defaultDate={NOW} density="compact" />
        </div>
        <div data-testid="lanes-touch" class="zen-w-full">
          <PlanningCalendar rows={TEAM} now={NOW} defaultDate={NOW} density="touch" />
        </div>
      </div>
    </DemoSection>

    <DemoSection
      title="8. Rescheduling: it proposes, you apply"
      codeTitle="onAppointmentChange, canEditAppointment, allowRowChange"
      codeDescription="With onAppointmentChange, a block can be dragged along its row (a long press starts it on touch), or focused and moved with Alt+Left and Alt+Right. A week or month moves whole days and keeps the times; a day view snaps to snapMinutes. Nothing moves until you change rows: confirm, save, roll back or refuse a clash, then pass the new rows back. Set busy on an appointment while its save is in flight; it dims, is announced as busy and cannot be moved again. allowRowChange lets a move land in another row, with Alt+Up and Alt+Down from the keyboard. canEditAppointment blocks some (here, the red maintenance window). renderAppointment replaces the content and toolbarActions adds your own controls. Turn on Refuse moves to see a proposal turned down: nothing moves, and a keyboard move at the edge of the week does not take the view with it — the view follows only a move you apply."
      code={`<PlanningCalendar
  rows={rows()}
  onAppointmentChange={({ appointment, toRow, start, end }) => {
    setRows(moveIn(rows(), appointment.id, toRow.id, start, end, { busy: true }));
    save(appointment.id, start, end).then(clearBusy, rollBack);
  }}
  allowRowChange={crossRows()}
  canEditAppointment={(a) => a.state !== "error"}
  renderAppointment={(a, { compact }) => <><Dot />{compact ? null : a.title}</>}
  toolbarActions={<Button onClick={toggle}>Move between people</Button>}
/>`}
    >
      <Reschedule />
    </DemoSection>

    <DemoSection
      title="9. Working hours and the first day of the week"
      codeTitle="dayStartHour, dayEndHour, workingHours, weekStartsOn"
      codeDescription="The day view draws 00:00 to 24:00 unless told otherwise; trim it to the hours you plan in, and appointments are placed against the trimmed axis. workingHours shades the rest, nonWorkingDays the weekend, and weekStartsOn (0 = Sunday) moves the first column of a week. The defaults are what the component always did."
      code={`<PlanningCalendar rows={rows} defaultView="day" dayStartHour={8} dayEndHour={20} workingHours={[9, 17]} />
<PlanningCalendar rows={rows} weekStartsOn={0} nonWorkingDays={[5, 6]} />`}
    >
      <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
        <div data-testid="hours-trimmed" class="zen-w-full">
          <PlanningCalendar
            rows={ONE_DAY}
            now={NOW}
            defaultDate={NOW}
            defaultView="day"
            dayStartHour={8}
            dayEndHour={20}
            workingHours={[9, 17]}
          />
        </div>
        <div data-testid="week-sunday" class="zen-w-full">
          <PlanningCalendar rows={TEAM} now={NOW} defaultDate={NOW} weekStartsOn={0} nonWorkingDays={[5, 6]} />
        </div>
      </div>
    </DemoSection>

    <DemoSection
      title="10. Empty, with your own controls"
      codeTitle="toolbarActions keeps the toolbar when there are no rows"
      codeDescription="Without toolbarActions an empty calendar draws no toolbar (section 5): every view of an empty list is the same empty list. With them, the toolbar stays, because your controls usually decide the rows — here, a filter that can empty the calendar has to be able to fill it again. Previous, Today and Next stay too, for data loaded per range."
      code={`<PlanningCalendar
  rows={onlyBusy() ? rows.filter((r) => r.appointments.length > 0) : rows}
  toolbarActions={<Button onClick={() => setOnlyBusy(!onlyBusy())}>Only busy people</Button>}
/>`}
    >
      <EmptyWithActions />
    </DemoSection>
  </DemoPage>
);

export default NewPlanningCalendarDemo;

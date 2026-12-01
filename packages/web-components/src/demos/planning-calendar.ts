import { DemoPage } from "./demo-helpers";

const tagged = (testid: string, child: Node, opts: { maxWidth?: string; dir?: string; vars?: Record<string, string> } = {}): HTMLElement => {
  const box = document.createElement("div");
  box.className = "zen-w-full";
  box.setAttribute("data-testid", testid);
  if (opts.maxWidth) box.style.maxWidth = opts.maxWidth;
  if (opts.dir) box.dir = opts.dir;
  for (const [k, v] of Object.entries(opts.vars ?? {})) box.style.setProperty(k, v);
  box.append(child);
  return box;
};

interface Appointment {
  id: string;
  start: Date;
  end: Date;
  title: string;
  subtitle?: string;
  state?: string;
}

interface Row {
  id: string;
  title: string;
  subtitle?: string;
  appointments: Appointment[];
}

interface Change {
  appointment: Appointment;
  row: Row;
  toRow: Row;
  start: Date;
  end: Date;
  source: "pointer" | "keyboard";
}

type CalendarEl = HTMLElement & {
  rows: Row[];
  now: Date;
  defaultDate: Date;
  canEditAppointment?: (a: Appointment, row: Row) => boolean;
  renderAppointment?: (a: Appointment, ctx: { compact: boolean }) => Node | Node[];
  toolbarActions?: Node;
};

/* A fixed reference day, so the demo reads the same on any date and the probe
   has something to assert against. 2026-07-21 is a Tuesday. */
const NOW = new Date(2026, 6, 21, 11, 30, 0, 0);
const at = (day: number, h: number, m = 0) => new Date(2026, 6, day, h, m, 0, 0);

const TEAM: Row[] = [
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

const ONE_DAY: Row[] = [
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

/**
 * Build a <zen-planning-calendar>. Rows go on as a PROPERTY here because they
 * carry Date objects; the json attribute takes ISO strings, which the element
 * revives — section 1's snippet shows that form.
 */
function pc(rows: Row[], attrs: Record<string, string> = {}): CalendarEl {
  const el = document.createElement("zen-planning-calendar") as CalendarEl;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.rows = rows;
  el.now = NOW;
  el.defaultDate = NOW;
  return el;
}

/** Section 8: moves are proposed; this demo "saves" them after a short delay. */
function reschedule(): HTMLElement {
  let rows: Row[] = structuredClone(TEAM);
  let crossRows = false;
  let refuse = false;
  const lines: string[] = [];
  const wrap = document.createElement("div");
  wrap.className = "zen-flex zen-flex-col zen-gap-2";
  const log = document.createElement("ul");
  log.className = "zen-m-0 zen-list-none zen-p-0 zen-text-sm zen-text-zen-muted-fg";
  log.setAttribute("data-testid", "reschedule-log");
  const paintLog = () => {
    const items = lines.length ? lines : ["Drag a block, or focus one and press Alt+Right."];
    log.replaceChildren(
      ...items.map((t) => {
        const li = document.createElement("li");
        li.textContent = t;
        return li;
      }),
    );
  };
  const fmt = (d: Date) =>
    `${d.getDate()} Jul ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  const toggle = document.createElement("zen-button");
  toggle.setAttribute("variant", "outline");
  toggle.setAttribute("size", "sm");
  toggle.setAttribute("aria-pressed", "false");
  toggle.textContent = "Move between people";
  const refuseToggle = document.createElement("zen-button");
  refuseToggle.setAttribute("variant", "outline");
  refuseToggle.setAttribute("size", "sm");
  refuseToggle.setAttribute("aria-pressed", "false");
  refuseToggle.textContent = "Refuse moves";
  const actions = document.createElement("div");
  actions.className = "zen-flex zen-gap-2";
  actions.append(toggle, refuseToggle);

  const cal = pc(rows);
  cal.canEditAppointment = (a) => a.state !== "error";
  cal.renderAppointment = (a, ctx) => {
    const dot = document.createElement("span");
    dot.setAttribute("aria-hidden", "true");
    dot.className = "zen-h-2 zen-w-2 zen-shrink-0 zen-rounded-zen-full zen-bg-current zen-opacity-70";
    if (ctx.compact) return dot;
    const title = document.createElement("span");
    title.className = "zen-truncate zen-font-medium";
    title.textContent = a.title;
    return [dot, title];
  };
  cal.toolbarActions = actions;

  const apply = (change: Change, busy: boolean) => {
    const moved = { ...change.appointment, start: change.start, end: change.end, busy };
    rows = rows.map((row) => {
      const rest = row.appointments.filter((a) => a.id !== moved.id);
      return row.id === change.toRow.id ? { ...row, appointments: [...rest, moved] } : { ...row, appointments: rest };
    });
    cal.rows = rows;
  };

  // Listening is what switches editing on.
  cal.addEventListener("zen-appointment-change", (e) => {
    const change = (e as CustomEvent<Change>).detail;
    // "Refuse moves": the proposal arrives and is turned down, so nothing moves.
    if (refuse) {
      lines.unshift(`${change.appointment.title}: refused (${change.source})`);
      lines.length = Math.min(lines.length, 4);
      paintLog();
      return;
    }
    // Optimistic: show it moved and busy at once, clear busy when the "server" answers.
    apply(change, true);
    lines.unshift(
      `${change.appointment.title}: ${change.toRow.id === change.row.id ? "" : `${change.toRow.title}, `}${fmt(change.start)} → ${fmt(change.end)} (${change.source})`,
    );
    lines.length = Math.min(lines.length, 4);
    paintLog();
    setTimeout(() => apply(change, false), 600);
  });

  refuseToggle.addEventListener("click", () => {
    refuse = !refuse;
    refuseToggle.setAttribute("variant", refuse ? "solid" : "outline");
    refuseToggle.setAttribute("aria-pressed", String(refuse));
  });
  toggle.addEventListener("click", () => {
    crossRows = !crossRows;
    toggle.setAttribute("variant", crossRows ? "solid" : "outline");
    toggle.setAttribute("aria-pressed", String(crossRows));
    cal.toggleAttribute("allow-row-change", crossRows);
  });

  paintLog();
  wrap.append(cal, log);
  return wrap;
}

/** Section 10: a filter that can empty the calendar keeps its toolbar. */
function emptyWithActions(): HTMLElement {
  let hideAll = true;
  const toggle = document.createElement("zen-button");
  toggle.setAttribute("variant", "outline");
  toggle.setAttribute("size", "sm");
  toggle.setAttribute("aria-pressed", "true");
  toggle.textContent = "Show everyone";
  const cal = pc([], { "empty-message": "Everyone is filtered out" });
  cal.toolbarActions = toggle;
  toggle.addEventListener("click", () => {
    hideAll = !hideAll;
    toggle.setAttribute("aria-pressed", String(hideAll));
    toggle.textContent = hideAll ? "Show everyone" : "Hide everyone";
    cal.rows = hideAll ? [] : TEAM;
  });
  return tagged("empty-with-actions", cal);
}

/** Section 4: a live listener, so the section is not a dead control. */
function clickable(): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "zen-flex zen-flex-col zen-gap-2";
  const out = document.createElement("p");
  out.className = "zen-m-0 zen-text-sm zen-text-zen-muted-fg";
  out.setAttribute("aria-live", "polite");
  out.textContent = "Nothing picked yet";
  const cal = pc(TEAM);
  cal.addEventListener("zen-appointment-click", (e) => {
    // Two arguments, so the detail is the pair.
    const [appointment, row] = (e as CustomEvent<[Appointment, Row]>).detail;
    out.textContent = `${appointment.title} — ${row.title}`;
  });
  wrap.append(cal, out);
  return wrap;
}

export default function PlanningCalendarDemo(): HTMLElement {
  return DemoPage({
    title: "PlanningCalendar",
    description:
      "Who is busy, and when. One row per resource, one axis of time, appointments as blocks on it — the question it answers is a comparison across rows.",
    sections: [
      {
        title: "1. Resources down, time across",
        codeTitle: "A row is a person, a room or a machine",
        codeDescription:
          "Each row carries its own appointments, and every row shares one time axis, so 'who is free on Thursday' is a vertical read. The toolbar moves by one view at a time and Today returns to now. The current column is tinted, the weekend is shaded, and a red line marks the present moment — but only when the present is actually in view, because a line pinned to the left edge of next week reads as 'it is Monday morning'.",
        code: `<zen-planning-calendar rows='[
  { "id": "r1", "title": "Rhea Iyer", "subtitle": "Field engineer",
    "appointments": [
      { "id": "a2", "start": "2026-07-21T10:00", "end": "2026-07-21T11:30",
        "title": "Install", "subtitle": "Bay 4", "state": "success" }
    ] }
]'></zen-planning-calendar>

<!-- JSON has no date type, so the element revives ISO strings into Dates.
     Setting el.rows with real Dates works too and is the usual route. -->`,
        render: () => pc(TEAM),
      },
      {
        title: "2. Three views, one axis",
        codeTitle: "A month is 31 columns, not a 6×7 page",
        codeDescription:
          "Day is hours, week is days, month is days. The month is deliberately NOT a page grid: this is a resource-by-time chart, so wrapping it into weeks would give every resource six separate rows and destroy the comparison the component exists for. If you want a month page with one date per cell, that is Calendar. Pass views to offer fewer, or view + onViewChange to control it from your own toolbar.",
        code: `<zen-planning-calendar default-view="month"></zen-planning-calendar>
<zen-planning-calendar views='["day", "week"]'></zen-planning-calendar>

<script>
  el.setAttribute("view", "day");   // controlled: push the view back in
</script>`,
        render: () => pc(TEAM, { "default-view": "month" }),
      },
      {
        title: "3. Overlaps stack; edges are cut, not squared off",
        codeTitle: "The day view, where both actually show",
        codeDescription:
          "Appointments that overlap are assigned lanes and stack, using exactly as many lanes as the busiest instant needs — so a double-booking is visible rather than hidden behind whichever block drew last. Back-to-back is not overlap: 10:00–11:00 and 11:00–12:00 share a lane, or a normal day would become a staircase. An appointment that starts before the view or ends after it is clipped, and the cut edge loses its border and corner so it reads as continuing rather than ending there. A zero-length appointment still gets a clickable sliver, because a 0%-wide block is indistinguishable from data that failed to load.",
        code: `{ "id": "x2", "start": "2026-07-21T10:00",    "end": "2026-07-21T12:00" }  // overlaps x3
{ "id": "x3", "start": "2026-07-21T10:30",    "end": "2026-07-21T11:00" }  // -> lane 2
{ "id": "y1", "start": "2026-07-20T22:00",    "end": "2026-07-21T06:00" }  // clipped left
{ "id": "x4", "start": "2026-07-21T14:00",    "end": "2026-07-21T14:00" }  // a milestone`,
        render: () => pc(ONE_DAY, { "default-view": "day" }),
      },
      {
        title: "4. Clicking an appointment",
        codeTitle: "Clicking opens your editor",
        codeDescription:
          "zen-appointment-click hands you the appointment and its row, and you open your own editor. With no zen-appointment-change listener nothing can be dragged, so this is the whole interaction; moving appointments is opt-in, in section 8. Every block is a real button whether or not you listen, because they are the only things in the grid worth reaching by keyboard.",
        code: `el.addEventListener("zen-appointment-click", (e) => {
  const [appointment, row] = e.detail;   // one payload, so a pair
  openEditor(appointment, row);
});`,
        render: () => clickable(),
      },
      {
        title: "5. Empty",
        codeTitle: "emptyMessage",
        codeDescription:
          "No resources means there is nothing to compare, so the grid is not drawn at all — an empty axis with no rows under it reads as a component that failed to load.",
        code: `<zen-planning-calendar rows="[]" empty-message="No one is scheduled this week">
</zen-planning-calendar>`,
        render: () => pc([], { "empty-message": "No one is scheduled this week" }),
      },
      {
        title: "6. Lane height",
        codeTitle: "lane-height",
        codeDescription:
          "Appointments that overlap stack in lanes inside a row; lane-height sets how tall each lane is (30px by default). Taller lanes suit a touch screen. The small print follows --zen-schedule-label-font-size.",
        code: `<zen-planning-calendar lane-height="44"></zen-planning-calendar>`,
        render: () => tagged("lanes-tall", pc(TEAM, { "lane-height": "44" })),
      },
      {
        title: "7. Density",
        codeTitle: 'density: "compact" | "comfortable" | "touch"',
        codeDescription:
          "compact: 24px lanes. touch: 48px appointments. laneHeight, when given, wins. Opt-in, per component: it does not follow data-density, so a page that already sets that sees nothing move here. comfortable is the default and is the size it always was.",
        code: `<zen-planning-calendar density="compact"></zen-planning-calendar>
<zen-planning-calendar density="touch"></zen-planning-calendar>`,
        render: () => {
          const box = document.createElement("div");
          box.className = "zen-flex zen-w-full zen-flex-col zen-gap-4";
          box.append(tagged("lanes-compact", pc(TEAM, { density: "compact" })), tagged("lanes-touch", pc(TEAM, { density: "touch" })));
          return box;
        },
      },
      {
        title: "8. Rescheduling: it proposes, you apply",
        codeTitle: "zen-appointment-change, canEditAppointment, allow-row-change",
        codeDescription:
          "Listen for zen-appointment-change and a block can be dragged along its row (a long press starts it on touch), or focused and moved with Alt+Left and Alt+Right. A week or month moves whole days and keeps the times; a day view snaps to snap-minutes. Nothing moves until you set rows again: confirm, save, roll back or refuse a clash, then hand the new rows back. Set busy on an appointment while its save is in flight; it dims, is announced as busy and cannot be moved again. allow-row-change lets a move land in another row, with Alt+Up and Alt+Down from the keyboard. canEditAppointment blocks some (here, the red maintenance window). renderAppointment replaces the content and toolbarActions adds your own controls; both are properties. Turn on Refuse moves to see a proposal turned down: nothing moves, and a keyboard move at the edge of the week does not take the view with it — the view follows only a move you apply.",
        code: `el.canEditAppointment = (a) => a.state !== "error";
el.toolbarActions = toggleButton;
el.addEventListener("zen-appointment-change", (e) => {
  const { appointment, toRow, start, end } = e.detail;
  el.rows = moveIn(el.rows, appointment.id, toRow.id, start, end, { busy: true });
  save(appointment.id, start, end).then(clearBusy, rollBack);
});

<zen-planning-calendar allow-row-change></zen-planning-calendar>`,
        render: () => reschedule(),
      },
      {
        title: "9. Working hours and the first day of the week",
        codeTitle: "day-start-hour, day-end-hour, working-hours, week-starts-on",
        codeDescription:
          "The day view draws 00:00 to 24:00 unless told otherwise; trim it to the hours you plan in, and appointments are placed against the trimmed axis. working-hours shades the rest, non-working-days the weekend, and week-starts-on (0 = Sunday) moves the first column of a week. The defaults are what the component always did.",
        code: `<zen-planning-calendar default-view="day" day-start-hour="8" day-end-hour="20"
  working-hours="[9, 17]"></zen-planning-calendar>
<zen-planning-calendar week-starts-on="0" non-working-days="[5, 6]"></zen-planning-calendar>`,
        render: () => {
          const box = document.createElement("div");
          box.className = "zen-flex zen-w-full zen-flex-col zen-gap-4";
          box.append(
            tagged("hours-trimmed", pc(ONE_DAY, { "default-view": "day", "day-start-hour": "8", "day-end-hour": "20", "working-hours": "[9, 17]" })),
            tagged("week-sunday", pc(TEAM, { "week-starts-on": "0", "non-working-days": "[5, 6]" })),
          );
          return box;
        },
      },
      {
        title: "10. Empty, with your own controls",
        codeTitle: "toolbarActions keeps the toolbar when there are no rows",
        codeDescription:
          "Without toolbarActions an empty calendar draws no toolbar (section 5): every view of an empty list is the same empty list. With them, the toolbar stays, because your controls usually decide the rows — here, a filter that can empty the calendar has to be able to fill it again. Previous, Today and Next stay too, for data loaded per range.",
        code: `el.rows = [];
el.toolbarActions = onlyBusyButton;   // stays visible with no rows
onlyBusyButton.onclick = () => (el.rows = nextRows());`,
        render: () => emptyWithActions(),
      },
    ],
  });
}

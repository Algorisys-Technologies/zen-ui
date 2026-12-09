import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  ProductionSchedule,
  type ProductionOperation,
  type ProductionResource,
} from "../components/production-schedule/production-schedule";
import type { GanttCalendar, GanttDependency, GanttDependencyStyle } from "@algorisys/zen-ui-core/gantt";
import type { ProductionSetupMatrix } from "@algorisys/zen-ui-core/production";
import {
  productionNextFreeStart,
  productionPlaceProposal,
  type ProductionProposal,
} from "@algorisys/zen-ui-core/reschedule";
import { ScheduleBacklog, type BacklogItem } from "../components/schedule-backlog/schedule-backlog";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

/* A fixed reference instant, so the page reads the same on any date and a probe
   has something to assert against. 2026-07-20 is a Monday. */
const NOW = new Date(2026, 6, 21, 10, 30, 0, 0);
const on = (day: number, h: number, m = 0) => new Date(2026, 6, day, h, m, 0, 0);

/* A single-shift plant: 06:00-17:00 Monday to Friday with an hour off at noon,
   shut at weekends, closed on the 22nd for planned maintenance, working a
   Saturday morning on the 25th. */
const SHIFT = [
  { from: 6 * 60, to: 12 * 60 },
  { from: 13 * 60, to: 17 * 60 },
];
const PLANT: GanttCalendar = {
  week: [[], SHIFT, SHIFT, SHIFT, SHIFT, SHIFT, []],
  exceptions: [
    { date: new Date(2026, 6, 22), periods: [] },
    { date: new Date(2026, 6, 25), periods: [{ from: 8 * 60, to: 12 * 60 }] },
  ],
};

/* A furnace runs continuously — it does not stop for lunch or the weekend, and
   giving it its own calendar is the whole reason resources carry one. */
const CONTINUOUS: GanttCalendar = {
  id: "24/7",
  week: Array.from({ length: 7 }, () => [{ from: 0, to: 1440 }]),
};

const CELLS: ProductionResource[] = [
  {
    id: "mach",
    name: "Machining",
    subtitle: "Cell A",
    children: [
      { id: "cnc3", name: "CNC-3", subtitle: "Mazak 450" },
      // Two operators, so two jobs at once is capacity, not an overload.
      { id: "cnc4", name: "CNC-4", subtitle: "Mazak 450", capacity: 2 },
    ],
  },
  { id: "furnace", name: "Furnace 2", subtitle: "continuous", calendar: CONTINUOUS },
  { id: "grind", name: "Grinding", subtitle: "Cell B" },
  { id: "insp", name: "Inspection", subtitle: "CMM" },
];

const JOBS: ProductionOperation[] = [
  { id: "j1", resourceId: "cnc3", name: "Housing · op 10", order: "WO-4471", start: on(20, 6), setupMinutes: 45, runMinutes: 240, percentComplete: 100 },
  { id: "j2", resourceId: "cnc3", name: "Housing · op 20", order: "WO-4471", start: on(20, 13), setupMinutes: 30, runMinutes: 300, percentComplete: 100 },
  // A changeover that starts at 16:30 on a shift ending at 17:00 finishes the
  // next morning — and the run has not begun.
  { id: "j3", resourceId: "cnc3", name: "Bracket · op 10", order: "WO-4482", start: on(21, 16, 30), setupMinutes: 45, runMinutes: 360, percentComplete: 20 },

  { id: "j4", resourceId: "cnc4", name: "Flange · op 10", order: "WO-4490", start: on(20, 6), setupMinutes: 20, runMinutes: 420, percentComplete: 100 },
  { id: "j5", resourceId: "cnc4", name: "Flange · op 20", order: "WO-4490", start: on(20, 9), runMinutes: 300, percentComplete: 80 },
  { id: "j6", resourceId: "cnc4", name: "Cover · op 10", order: "WO-4495", start: on(23, 6), setupMinutes: 60, runMinutes: 300, percentComplete: 0 },

  // 08:00, not 06:00: op 20 on CNC-3 does not finish until 07:30 the next
  // morning, and a routing link the schedule violates belongs in section 4,
  // where it is explained, not in the one about layout.
  { id: "j7", resourceId: "furnace", name: "Heat treat", order: "WO-4471", start: on(21, 8), runMinutes: 900, percentComplete: 45 },
  { id: "j8", resourceId: "grind", name: "Grind + hone", order: "WO-4471", start: on(23, 8), setupMinutes: 30, runMinutes: 240, percentComplete: 0 },
  { id: "j9", resourceId: "insp", name: "CMM report", order: "WO-4471", start: on(24, 8), runMinutes: 120, percentComplete: 0 },
  // Booked onto the Saturday overtime window — a real bar, not a data error.
  { id: "j10", resourceId: "grind", name: "Rework", order: "WO-4460", start: on(25, 8), end: on(25, 12), percentComplete: 0 },
];

/** The routing: op 10 finishes, op 20 starts, across resources. */
const ROUTING: GanttDependency[] = [
  { from: "j1", to: "j2" },
  { from: "j2", to: "j7" },
  { from: "j7", to: "j8" },
  { from: "j8", to: "j9" },
  { from: "j4", to: "j5", type: "start-to-start" },
];

/* The caller's own data: which shift each operation runs on, and the colour
   each shift has. Kept beside the operations, not on them — the component
   never needs to know what a shift is, only what colour to draw. A colour can
   be a token or a raw value straight out of a database row. */
const SHIFT_OF: Record<string, string> = {
  j1: "A", j2: "B", j3: "B", j4: "A", j5: "A", j6: "A", j7: "N", j8: "A", j9: "A", j10: "B",
};
const SHIFT_COLOUR: Record<string, string> = {
  A: "var(--zen-color-accent-orange)",
  B: "var(--zen-color-accent-purple)",
  N: "#0f766e",
};

/* The routing again, now saying what each link IS. "sequence" is the next step
   of the same works order; "dependency" is a wait on a different order (a
   shared fixture, a machine handed over). The words are the caller's. */
const KINDED_ROUTING: GanttDependency[] = [
  ...ROUTING.map((link) => ({ ...link, kind: "sequence" })),
  { from: "j2", to: "j3", kind: "dependency" },
  { from: "j5", to: "j6", kind: "dependency" },
];
const LINK_STYLE: Record<string, GanttDependencyStyle> = {
  sequence: { color: "var(--zen-color-info)" },
  dependency: { color: "var(--zen-color-accent-magenta)", dash: "4 3" },
};

/* The same cell, deliberately over-committed: three jobs on a ONE-operator
   machine at the same moment. */
const SQUEEZED: ProductionResource[] = [{ id: "cnc3", name: "CNC-3", subtitle: "Mazak 450" }];
const SQUEEZED_JOBS: ProductionOperation[] = [
  { id: "s1", resourceId: "cnc3", name: "Housing", order: "WO-4471", start: on(20, 6), runMinutes: 480, percentComplete: 60 },
  { id: "s2", resourceId: "cnc3", name: "Bracket", order: "WO-4482", start: on(20, 8), runMinutes: 300, percentComplete: 10 },
  { id: "s3", resourceId: "cnc3", name: "Cover", order: "WO-4495", start: on(20, 9), runMinutes: 240, percentComplete: 0 },
];

/* A paint line, where the changeover cost depends on the ORDER. Going light to
   dark is a wipe-down; dark to light is an hour of washing out. No
   per-operation duration can say that, which is the whole reason the cost is
   keyed on the pair. */
const PAINT: ProductionResource[] = [{ id: "booth", name: "Paint booth", subtitle: "Line 2" }];

const SETUP_MATRIX: ProductionSetupMatrix = {
  minutes: {
    white: { black: 90, grey: 45, "*": 20 },
    black: { "*": 30 },
    grey: { black: 40, "*": 25 },
    // Nothing ran before: the booth still needs warming.
    "*": { "*": 15 },
  },
};

const PAINT_JOBS: ProductionOperation[] = [
  { id: "p1", resourceId: "booth", name: "Panel A", order: "WO-5001", start: on(20, 6), runMinutes: 180, setupFamily: "white", percentComplete: 100 },
  // white -> black: the expensive one, 90 minutes of washing out.
  { id: "p2", resourceId: "booth", name: "Panel B", order: "WO-5002", start: on(20, 11), runMinutes: 180, setupFamily: "black", percentComplete: 60 },
  // black -> anything: 30.
  { id: "p3", resourceId: "booth", name: "Panel C", order: "WO-5003", start: on(20, 16), runMinutes: 120, setupFamily: "grey", percentComplete: 0 },
];

/* Two hours of cooling between spraying and inspection. The inspection is
   booked before the cooling is done, which is a real thing a planner does by
   accident and which the schedule can only report, never refuse. */
const PAINT_ROUTING: GanttDependency[] = [
  { from: "p1", to: "p2" },
  { from: "p2", to: "p3", lagMinutes: 120 },
];

const LEAVES = [
  { id: "cnc3", name: "CNC-3" },
  { id: "cnc4", name: "CNC-4" },
  { id: "furnace", name: "Furnace 2" },
  { id: "grind", name: "Grinding" },
  { id: "insp", name: "Inspection" },
];
const DUE_JOBS: ProductionOperation[] = JOBS.map((j) =>
  j.id === "j3" ? { ...j, due: on(22, 10) } : j.id === "j6" ? { ...j, due: on(23, 8) } : j.id === "j8" ? { ...j, due: on(24, 17) } : j,
);
const BACKLOG: BacklogItem[] = [
  { id: "b1", name: "Spacer · op 10", order: "WO-4501", runMinutes: 180, due: on(22, 17) },
  { id: "b2", name: "Shaft · op 10", order: "WO-4502", runMinutes: 240, due: on(21, 9) },
  { id: "b3", name: "Plate · op 10", order: "WO-4510", runMinutes: 120 },
];

const DESC = {
  s1: "A row here is a work centre, not a task, and it holds a sequence of operations rather than one bar. That is why this is a separate component from Gantt rather than a mode of it: half the props would be inapplicable in each mode, and no flag describes both. What the two share is everything that does not depend on what a row is — the axis, the frozen pane, row windowing, the routing overlay and the keyboard model all come from one internal renderer, and the working-time arithmetic from one core module. Resources nest, and a collapsed line carries every operation booked anywhere beneath it, so folding a cell up shows the cell's real load instead of an empty strip.",
  s2: "A changeover occupies the machine and produces nothing, so it is drawn as its own hatched block at the head of the booking rather than folded into the run — and it is counted in the load. A plant that measures only run time reports itself less busy than it is by exactly its changeovers, which is the number capacity planning turns on. The hatch rather than a second colour is deliberate: another solid tone reads as a second job. Both setup and run resolve through the calendar, which is the whole argument for the working-time model existing first — a 45-minute changeover starting at 16:30 on a shift that ends at 17:00 does not finish at 17:15, it finishes at 06:15 the next morning, and the run has not started. Wall-clock arithmetic reports that job done before anybody arrives.",
  s3: "Two jobs at once on a two-operator cell is capacity being used, not an overload — conflating overlap with overload is how a correct schedule gets painted red. A resource is overloaded when more of it is claimed at one instant than it has, which is a sweep over the bookings rather than a pairwise test: three jobs that overlap only two-at-a-time never claim more than two. Overlapping work is packed into lanes so a double-booking is two bars side by side rather than one drawn over the other, and every row in a chart is the same height because the row window is arithmetic and the routing arrows place their endpoints from it. The strip underneath is load per column: booked working time over available working time, clipped at 100% with the overflow drawn above the line, so 140% reads as 'more than there is' rather than as a taller bar with nothing to compare it against. A closed day has no utilisation at all — not 0%, which would claim the plant was idle rather than shut.",
  s4: "A changeover is not one number per job. Going from white paint to black is an hour and a half of washing out; going from black to anything is half an hour. The cost belongs to the PAIR, so the matrix is keyed on it and each operation carries a setupFamily — and the cost is resolved from whatever ran before it on that machine, in time order rather than lane order, because which lane a job lands in depends on what else happened to overlap it. A stated setupMinutes still wins: that is a statement, and the matrix is a derivation. Links carry lag too — 'start two hours after the previous operation finishes, for cooling' — measured in WORKING minutes, so two hours of cooling that starts at 16:00 on a single-shift plant is not over at 18:00. Below, the third job is booked before its cooling is done: the link is drawn in the error tone and thickened, and the bars stay exactly where they were put. The component reports the conflict; it does not refuse the booking, because overtime gets authorised and a planner who knows the last pallet is already off the machine is making a decision rather than a mistake.",
  s5: "Drag a bar, or focus one and press Alt with an arrow key — an hour a step, a day with Shift. The component works out what would happen and hands it over; it changes nothing itself. That is what keeps undo yours: the button below is a stack of the arrays this page already owns, and there is no pending state inside the component to fall out of step with your ERP. The cascade includes the operation you dragged, first, and everything the routing forced along with it — persist only the one you dragged and you have written a schedule nobody saw. Conflicts and routing cycles are reported alongside, never enforced: overtime gets authorised, due dates get renegotiated, and a supervisor who knows both jobs can run may double-book on purpose. Permission gates the AFFORDANCE rather than the outcome — the inspection below is fixed by an audit window, so it is not draggable at all, because being told no after doing the work of a drag feels like a fault.",
  s6: "'How much can I move this before it hurts?' is the question a planner asks before every drag, and float is the answer. Two different answers, in fact, and conflating them is the classic error: FREE float is how far a job slips before it disturbs its immediate successor, TOTAL float is how far before it moves the end. Read the total where you meant the free and you move one job into the next, and the cascade pushes six more. The column shows the total and says the free in its tooltip. It is measured against the schedule AS IT STANDS rather than by forward-scheduling from zero — the jobs already have positions somebody chose, and a gap in front of an operation is real slack rather than something to optimise away. Pass a real due date as until and the reading changes: every operation can then have NEGATIVE float, which is the plant being late rather than a fault in the arithmetic. Operations with no room are ringed and named Critical in words, because the bars' own colour already carries status and hue cannot be asked to mean two things at once.",
  s7: "Routing links name operations rather than rows, and they arrive at the LANE the operation landed in — an arrow drawn to the middle of a three-lane row would miss every bar in it. A link whose endpoint has folded into a collapsed parent still draws, against the row it folded into. There is no drag-to-reschedule, and that is a deferred decision rather than a settled one: until the chart can show you the overload, a drag has nothing to aim at. Two consequences of the eventual answer are honoured already because they are cheaper kept than retrofitted — the component is fully controlled, and conflicts are computed and reported rather than enforced. Overtime gets authorised and due dates get renegotiated; a component that refused the booking would be wrong in every plant whose rules differ from the ones we guessed.",
  s8: "The skeleton draws two blocks per row rather than one long bar, because a machine's day is a sequence and a single bar reads as the wrong component for a second. The toolbar is not drawn over either state: Previous, Today and Next cannot change anything the user can see when there is nothing to see.",
  place:
    "Drag a job from the backlog onto a work centre, or press its Place button and choose one — that path puts the job after the centre's last booking, and it is the one that works on a touch screen or from the keyboard. Like a reschedule, a placement is PROPOSED: productionPlaceProposal gives the same cascade and conflicts a drag would, and this page applies it and keeps the undo stack. Operations with a due date that end after it carry a red end cap and say by how much — the Bracket and the Cover here. Overdue backlog work sorts first.",
  styled:
    "rowHeight is the least height of a row — a resource that stacks more lanes still gets the room it needs, and every row shares the result. maxBodyHeight replaces the 32rem the chart scrolls after. rowClass tints a resource's row (the furnace, down for maintenance); barClass colours an operation's bar over its status colours (one work order in teal, so it can be followed across machines). headerClass styles the header row and its frozen pane.",
  density:
    "compact: shorter rows and 12px lane bars. touch: 48px rows at least, and 32px bars a finger can hit. rowHeight, when given, wins. Opt-in, per component: it does not follow data-density, so a page that already sets that sees nothing move here. comfortable is the default and is the size it always was.",
  colours:
    "Two more channels, both driven by data the component never interprets. barAccent returns a CSS colour for a stripe on the bar's leading edge, so the status fill (and the late cap at the other end) keep saying what they said: here, the shift an operation runs on. A dependency can carry a kind of your own naming, and dependencyStyle turns it into a colour and a dash: here, the next step of the same order against a wait on another one. Colours are values rather than classes so they can come straight from your records. Give every kind a dash as well as a colour: red already means late on this chart, and a link the plan breaks is still drawn red. The legend is yours to draw, because only you know what the kinds are called.",
  groups:
    "A second header row says which date or month the columns belong to: the date above hours in a Day view, the month above days in Fit. Each label stays on screen, just past the frozen pane, while its columns scroll sideways. Off by default, so an existing chart's header does not change.",
  continuous:
    "With continuous on, the whole schedule is one timeline you scroll sideways, and the view buttons set the zoom. Here it is the Day zoom: every hour of the week's operations on one axis, so a job that runs overnight is one unbroken bar instead of two halves on two pages. Previous and Next scroll by a day from what is on screen, and the date row above the hours keeps the day in view. Only the columns near the screen are drawn.",
};

const CODE = {
  s1: `cells: ProductionResource[] = [
  { id: "mach", name: "Machining", children: [
    { id: "cnc3", name: "CNC-3" },
    { id: "cnc4", name: "CNC-4", capacity: 2 },   // two operators
  ]},
  { id: "furnace", name: "Furnace 2", calendar: continuous },
];

jobs: ProductionOperation[] = [
  { id: "j1", resourceId: "cnc3", name: "Housing · op 10",
    order: "WO-4471", start: at(20, 6), setupMinutes: 45, runMinutes: 240 },
];

<zen-production-schedule [resources]="cells" [operations]="jobs" [calendar]="plant" />`,
  s2: `// The machine is claimed from 16:30. Setup runs out the shift and resumes
// at 06:15; the run starts there, not at 17:15.
{ id: "j3", resourceId: "cnc3", name: "Bracket · op 10",
  start: at(21, 16, 30), setupMinutes: 45, runMinutes: 360 }`,
  s3: `{ id: "cnc4", name: "CNC-4", capacity: 2 }   // two at once is fine

<zen-production-schedule [resources]="cells" [operations]="jobs"
                         [calendar]="plant" [maxLanes]="3" showLoad />`,
  s4: `setupMatrix: ProductionSetupMatrix = {
  minutes: {
    white: { black: 90, grey: 45, "*": 20 },   // washing out is expensive
    black: { "*": 30 },
    "*":   { "*": 15 },                        // nothing ran before: warm-up
  },
};

{ id: "p2", name: "Panel B", setupFamily: "black", start: at(20, 11), runMinutes: 180 }

routing: GanttDependency[] = [
  { from: "p2", to: "p3", lagMinutes: 120 },   // two WORKING hours of cooling
];

<zen-production-schedule [resources]="booth" [operations]="jobs"
                         [setupMatrix]="setupMatrix" [dependencies]="routing" />`,
  s5: `jobs = signal(operations);
movable = (op: ProductionOperation) => op.resourceId !== "insp";

apply(proposal: ProductionProposal) {
  // EVERY shift, not just the dragged one.
  const moved = new Map(proposal.cascade.map((s) => [s.operationId, s]));
  this.jobs.update((cur) => cur.map((j) =>
    moved.has(j.id) ? { ...j, start: moved.get(j.id)!.to.start } : j));
}

<zen-production-schedule
  [resources]="cells"
  [operations]="jobs()"
  [dependencies]="routing"
  (reschedule)="apply($event)"
  [canReschedule]="movable"
/>`,
  s6: `<zen-production-schedule
  [resources]="cells"
  [operations]="jobs"
  [dependencies]="routing"
  showCriticalPath
  [columns]="['resource', 'capacity', 'float']"
  [until]="dueDate"   <!-- the order's due date -->
/>`,
  s7: `routing: GanttDependency[] = [
  { from: "j1", to: "j2" },                        // op 10 -> op 20
  { from: "j4", to: "j5", type: "start-to-start" },
];

<zen-production-schedule
  [resources]="cells"
  [operations]="jobs"
  [dependencies]="routing"
  (operationClick)="openJobCard($event.operation)"
/>`,
  s8: `<zen-production-schedule [resources]="[]" [operations]="[]" loading />
<zen-production-schedule [resources]="[]" [operations]="[]" />`,
  place: `place({ operationId, resourceId, start }: { operationId: string; resourceId: string; start?: Date }) {
  const begin = start ?? productionNextFreeStart(this.ops, resourceId, new Date(), { calendar });
  this.apply(productionPlaceProposal(this.ops, routing, toOperation(operationId), { resourceId, start: begin }, { calendar, resources }));
}

<zen-schedule-backlog [items]="unscheduled" [resources]="workCentres" (place)="place($event)" />
<zen-production-schedule … (place)="place($event)" />`,
  styled: `<zen-production-schedule
  [resources]="cells" [operations]="jobs"
  [rowHeight]="48"
  [maxBodyHeight]="280"
  [rowClass]="downForMaintenance"
  [barClass]="oneOrder"
  headerClass="zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg"
/>

downForMaintenance = (r: ProductionResource) => (r.id === "furnace" ? "zen-bg-zen-warning-soft" : undefined);
oneOrder = (op: ProductionOperation) =>
  op.order === "WO-4490" && "zen-bg-zen-accent-light-blue zen-border-zen-accent-light-blue";`,
  density: `<zen-production-schedule [resources]="cells" [operations]="jobs" density="compact" />
<zen-production-schedule [resources]="cells" [operations]="jobs" density="touch" />`,
  colours: `shiftColour = { A: "var(--zen-color-accent-orange)", B: "var(--zen-color-accent-purple)", N: "#0f766e" };
linkStyle = {
  sequence: { color: "var(--zen-color-info)" },
  dependency: { color: "var(--zen-color-accent-magenta)", dash: "4 3" },
};
stripe = (op: ProductionOperation) => this.shiftColour[shiftOf[op.id]];
styleOf = (link: GanttDependency) => this.linkStyle[link.kind];

<zen-production-schedule
  [resources]="cells"
  [operations]="jobs"
  [dependencies]="[
    { from: 'j1', to: 'j2', kind: 'sequence' },
    { from: 'j2', to: 'j3', kind: 'dependency' },
  ]"
  [barAccent]="stripe"
  [dependencyStyle]="styleOf"
/>`,
  groups: `<zen-production-schedule [resources]="cells" [operations]="jobs" headerGroups />
<zen-production-schedule [resources]="cells" [operations]="jobs" headerGroups defaultView="day" />`,
  continuous: `<zen-production-schedule [resources]="cells" [operations]="jobs" continuous defaultView="day" />`,
};

/** ProductionSchedule demo — the same sections and examples as React's demos/production-schedule.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductionSchedule, ScheduleBacklog, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ProductionSchedule</h1>
      <p class="lede">
        What each machine is doing, and whether it can. Work centres down, the shop clock across, and a load histogram
        underneath that measures booked time against the hours the plant actually has.
      </p>

      <section class="demo-section">
        <h2>1. Machines down, the shop clock across</h2>
        <zen-code-example title="resources + operations, not tasks" [description]="desc.s1" [code]="code.s1">
          <zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Setup is time the machine is busy making nothing</h2>
        <zen-code-example title="setupMinutes" [description]="desc.s2" [code]="code.s2">
          <zen-production-schedule [resources]="cnc3Only" [operations]="cnc3Jobs" [calendar]="plant" [now]="now" defaultView="day" [defaultDate]="jul21" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Capacity, overload, and the difference between them</h2>
        <zen-code-example title="capacity, lanes and the load histogram" [description]="desc.s3" [code]="code.s3">
          <zen-production-schedule [resources]="squeezed" [operations]="squeezedJobs" [calendar]="plant" [now]="now" defaultView="day" [defaultDate]="jul20" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Changeover that depends on the order, and lag that is not met</h2>
        <zen-code-example title="setupMatrix + lagMinutes" [description]="desc.s4" [code]="code.s4">
          <zen-production-schedule
            [resources]="paint"
            [operations]="paintJobs"
            [dependencies]="paintRouting"
            [setupMatrix]="setupMatrix"
            [calendar]="plant"
            [now]="now"
            defaultView="day"
            [defaultDate]="jul20"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Rescheduling — it proposes, you decide</h2>
        <zen-code-example title="(reschedule) + canReschedule" [description]="desc.s5" [code]="code.s5">
          <div class="zen-flex zen-w-full zen-min-w-0 zen-flex-col zen-gap-2">
            <zen-production-schedule
              [resources]="cells"
              [operations]="moveJobs()"
              [dependencies]="routing"
              [calendar]="plant"
              [now]="now"
              (reschedule)="apply($event)"
              [canReschedule]="movable"
            />
            <div class="zen-flex zen-items-center zen-gap-3">
              <button zenButton size="sm" variant="outline" (click)="undo()" [disabled]="history().length === 0">
                Undo{{ history().length > 0 ? " (" + history().length + ")" : "" }}
              </button>
              <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">{{ note() }}</p>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Float, and the chain that has none</h2>
        <zen-code-example title="showCriticalPath + until" [description]="desc.s6" [code]="code.s6">
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-production-schedule
              [resources]="cells"
              [operations]="jobs"
              [dependencies]="routing"
              [calendar]="plant"
              [now]="now"
              showCriticalPath
              [columns]="['resource', 'jobs', 'float']"
            />
            <!-- The same schedule against a due date it does not make. -->
            <zen-production-schedule
              [resources]="cells"
              [operations]="jobs"
              [dependencies]="routing"
              [calendar]="plant"
              [now]="now"
              showCriticalPath
              [until]="dueDate"
              [columns]="['resource', 'jobs', 'float']"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Routing, and clicking an operation</h2>
        <zen-code-example title="dependencies + (operationClick)" [description]="desc.s7" [code]="code.s7">
          <div class="zen-flex zen-w-full zen-min-w-0 zen-flex-col zen-gap-2">
            <zen-production-schedule
              [resources]="cells"
              [operations]="jobs"
              [dependencies]="routing"
              [calendar]="plant"
              [now]="now"
              (operationClick)="pick($event.operation)"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">{{ picked() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Loading and empty</h2>
        <zen-code-example title="loading / emptyState" [description]="desc.s8" [code]="code.s8">
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-production-schedule [resources]="[]" [operations]="[]" loading [now]="now" />
            <zen-production-schedule [resources]="[]" [operations]="[]" [now]="now" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Placing work from a backlog, and late jobs</h2>
        <zen-code-example title="(place) on the chart, ScheduleBacklog beside it, due on operations" [description]="desc.place" [code]="code.place">
          <div class="zen-flex zen-w-full zen-min-w-0 zen-flex-col zen-gap-4 lg:zen-flex-row">
            <zen-schedule-backlog class="lg:zen-w-72 lg:zen-shrink-0" [items]="backlog()" [resources]="leaves" (place)="place($event)" [now]="now" data-testid="backlog" />
            <div class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col zen-gap-2">
              <zen-production-schedule [resources]="cells" [operations]="placeJobs()" [dependencies]="routing" [calendar]="plant" [now]="now" (place)="place($event)" data-testid="placeable" />
              <div class="zen-flex zen-items-center zen-gap-3">
                <button zenButton size="sm" variant="outline" (click)="undoPlace()" [disabled]="placeHistory().length === 0">
                  Undo placement{{ placeHistory().length > 0 ? " (" + placeHistory().length + ")" : "" }}
                </button>
                <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite" data-testid="place-note">{{ placeNote() }}</p>
              </div>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Row height, chart height and colours</h2>
        <zen-code-example title="rowHeight, maxBodyHeight, rowClass, barClass, headerClass" [description]="desc.styled" [code]="code.styled">
          <div data-testid="production-styled" class="zen-w-full">
            <zen-production-schedule
              [resources]="cells"
              [operations]="jobs"
              [dependencies]="routing"
              [calendar]="plant"
              [now]="now"
              [rowHeight]="48"
              [maxBodyHeight]="280"
              [rowClass]="downForMaintenance"
              [barClass]="oneOrder"
              headerClass="zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Density</h2>
        <zen-code-example title='density="compact" | "comfortable" | "touch"' [description]="desc.density" [code]="code.density">
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <div data-testid="production-compact" class="zen-w-full">
              <zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" density="compact" />
            </div>
            <div data-testid="production-touch" class="zen-w-full">
              <zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" density="touch" />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Colour by your own data: shifts and kinds of link</h2>
        <zen-code-example title="barAccent, dependencyStyle, kind on a dependency" [description]="desc.colours" [code]="code.colours">
          <div data-testid="production-data-colours" class="zen-flex zen-w-full zen-flex-col zen-gap-3">
            <ul class="zen-flex zen-flex-wrap zen-gap-x-4 zen-gap-y-1 zen-text-xs zen-text-zen-muted-fg">
              @for (s of shiftKey; track s.label) {
                <li class="zen-flex zen-items-center zen-gap-1.5">
                  <span aria-hidden="true" class="zen-inline-block zen-h-3 zen-w-1 zen-rounded-zen-sm" [style.background-color]="s.colour"></span>{{ s.label }}
                </li>
              }
              <li class="zen-flex zen-items-center zen-gap-1.5">
                <svg aria-hidden="true" width="24" height="6"><line x1="0" y1="3" x2="24" y2="3" [attr.stroke]="linkStyle['sequence'].color" stroke-width="1.5" /></svg>Next step, same order
              </li>
              <li class="zen-flex zen-items-center zen-gap-1.5">
                <svg aria-hidden="true" width="24" height="6"><line x1="0" y1="3" x2="24" y2="3" [attr.stroke]="linkStyle['dependency'].color" stroke-width="1.5" [attr.stroke-dasharray]="linkStyle['dependency'].dash" /></svg>Waits on another order
              </li>
            </ul>
            <zen-production-schedule
              [resources]="cells"
              [operations]="jobs"
              [dependencies]="kindedRouting"
              [calendar]="plant"
              [now]="now"
              [barAccent]="shiftStripe"
              [dependencyStyle]="styleOf"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Date context above the columns</h2>
        <zen-code-example title="headerGroups" [description]="desc.groups" [code]="code.groups">
          <div data-testid="production-header-groups" class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" headerGroups />
            <zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" headerGroups defaultView="day" [defaultDate]="now" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>One continuous timeline: the view is the zoom</h2>
        <zen-code-example title="continuous" [description]="desc.continuous" [code]="code.continuous">
          <div data-testid="production-continuous" class="zen-w-full">
            <zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" continuous defaultView="day" [defaultDate]="now" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ProductionScheduleDemo {
  protected readonly desc = DESC;
  protected readonly code = CODE;
  protected readonly now = NOW;
  protected readonly jul20 = new Date(2026, 6, 20);
  protected readonly jul21 = new Date(2026, 6, 21);
  protected readonly dueDate = new Date(2026, 6, 24, 12);
  protected readonly cells = CELLS;
  protected readonly jobs = JOBS;
  protected readonly routing = ROUTING;
  protected readonly kindedRouting = KINDED_ROUTING;
  protected readonly plant = PLANT;
  protected readonly cnc3Only = [CELLS[0].children![0]];
  protected readonly cnc3Jobs = JOBS.filter((j) => j.resourceId === "cnc3");
  protected readonly squeezed = SQUEEZED;
  protected readonly squeezedJobs = SQUEEZED_JOBS;
  protected readonly paint = PAINT;
  protected readonly paintJobs = PAINT_JOBS;
  protected readonly paintRouting = PAINT_ROUTING;
  protected readonly setupMatrix = SETUP_MATRIX;
  protected readonly leaves = LEAVES;
  protected readonly linkStyle = LINK_STYLE;
  protected readonly shiftKey = [
    { label: "Shift A", colour: SHIFT_COLOUR["A"] },
    { label: "Shift B", colour: SHIFT_COLOUR["B"] },
    { label: "Night", colour: SHIFT_COLOUR["N"] },
  ];

  protected readonly shiftStripe = (op: ProductionOperation) => SHIFT_COLOUR[SHIFT_OF[op.id]];
  protected readonly styleOf = (link: GanttDependency): GanttDependencyStyle | undefined =>
    link.kind ? LINK_STYLE[link.kind] : undefined;
  protected readonly downForMaintenance = (r: ProductionResource) => (r.id === "furnace" ? "zen-bg-zen-warning-soft" : undefined);
  protected readonly oneOrder = (op: ProductionOperation) =>
    op.order === "WO-4490" && "zen-bg-zen-accent-light-blue zen-border-zen-accent-light-blue";

  /* ---- 5. rescheduling: the page owns the jobs and the undo stack ---- */
  /** The inspection is fixed by the customer's audit window: never offered as draggable. */
  protected readonly movable = (operation: ProductionOperation) => operation.resourceId !== "insp";
  protected readonly moveJobs = signal<ProductionOperation[]>(JOBS);
  protected readonly history = signal<ProductionOperation[][]>([]);
  protected readonly note = signal("Drag a bar, or focus one and press Alt + arrow.");
  protected apply(proposal: ProductionProposal): void {
    if (proposal.cascade.length === 0) return;
    /* Every shift, not just the dragged one. */
    const moved = new Map(proposal.cascade.map((s) => [s.operationId, s]));
    this.history.update((h) => [...h, this.moveJobs()]);
    this.moveJobs.update((current) =>
      current.map((job) => {
        const shift = moved.get(job.id);
        if (!shift) return job;
        return { ...job, start: shift.to.start, end: shift.to.end, runMinutes: undefined, setupMinutes: job.setupMinutes };
      }),
    );
    const pushed = proposal.cascade.filter((s) => s.reason === "pushed").length;
    this.note.set(
      `Moved ${proposal.cascade[0].operationId}` +
        (pushed > 0 ? `, pushing ${pushed} more` : "") +
        (proposal.conflicts.length > 0 ? ` · ${proposal.conflicts.length} conflict(s) reported` : ""),
    );
  }
  protected undo(): void {
    const h = this.history();
    if (h.length === 0) return;
    this.moveJobs.set(h[h.length - 1]);
    this.history.set(h.slice(0, -1));
    this.note.set("Undone");
  }

  /* ---- 7. clicking ---- */
  protected readonly picked = signal("Nothing picked yet");
  protected pick(operation: ProductionOperation): void {
    this.picked.set(`${operation.name}${operation.order ? ` · ${operation.order}` : ""}`);
  }

  /* ---- placing from a backlog ---- */
  protected readonly placeJobs = signal<ProductionOperation[]>(DUE_JOBS);
  protected readonly backlog = signal<BacklogItem[]>(BACKLOG);
  protected readonly placeHistory = signal<{ jobs: ProductionOperation[]; backlog: BacklogItem[] }[]>([]);
  protected readonly placeNote = signal("Drag a job onto a work centre, or use its Place button.");
  protected place(at: { operationId: string; resourceId: string; start?: Date }): void {
    const jobs = this.placeJobs();
    const backlog = this.backlog();
    const item = backlog.find((b) => b.id === at.operationId);
    if (!item) return;
    // "At the end" from the Place button; a drop says where.
    const start = at.start ?? productionNextFreeStart(jobs, at.resourceId, NOW, { calendar: PLANT });
    const op: ProductionOperation = {
      id: item.id,
      name: item.name,
      order: item.order,
      runMinutes: item.runMinutes,
      due: item.due,
      resourceId: at.resourceId,
      start,
    };
    const proposal = productionPlaceProposal(jobs, ROUTING, op, { resourceId: at.resourceId, start }, { calendar: PLANT, resources: CELLS });
    const moved = new Map(proposal.cascade.map((x) => [x.operationId, x]));
    this.placeHistory.set([...this.placeHistory(), { jobs, backlog }]);
    const placed = moved.get(op.id);
    this.placeJobs.set([
      ...jobs.map((job) => {
        const shift = moved.get(job.id);
        return shift ? { ...job, start: shift.to.start, end: shift.to.end, runMinutes: undefined } : job;
      }),
      placed ? { ...op, start: placed.to.start, end: placed.to.end, runMinutes: undefined } : op,
    ]);
    this.backlog.set(backlog.filter((b) => b.id !== item.id));
    this.placeNote.set(
      `Placed ${item.name} on ${LEAVES.find((l) => l.id === at.resourceId)?.name}` +
        (proposal.conflicts.length > 0 ? ` · ${proposal.conflicts.length} conflict(s) reported` : ""),
    );
  }
  protected undoPlace(): void {
    const h = this.placeHistory();
    if (h.length === 0) return;
    this.placeJobs.set(h[h.length - 1].jobs);
    this.backlog.set(h[h.length - 1].backlog);
    this.placeHistory.set(h.slice(0, -1));
    this.placeNote.set("Undone");
  }
}

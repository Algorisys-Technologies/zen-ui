import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { durationMessage, type StateSegment, type StateSegmentInput } from "@algorisys/zen-ui-core/state-timeline";
import { StateTimeline } from "../components/state-timeline/state-timeline";
import { StatePill } from "../components/state-pill/state-pill";
import { injectLocale } from "../components/locale/locale";
import { CodeExample } from "./demo-helpers";

// A fixed clock, so the demo draws the same every time: a 06:00–14:00 shift
// (UTC) seen at 12:30, with the last segment still going.
const H = 3_600_000;
const M = 60_000;
const S = 1_000;
const FROM = Date.UTC(2026, 10, 13, 6, 0);
const TO = FROM + 8 * H;
const NOW = FROM + 6.5 * H;
const at = (h: number, m = 0, s = 0) => FROM + h * H + m * M + s * S;

const PRESS4: StateSegmentInput[] = [
  { id: "p1", state: "setup", start: at(0), end: at(0, 25), label: "Changeover to SKU 4471" },
  { id: "p2", state: "running", start: at(0, 25), end: at(1, 52) },
  { id: "p3", state: "stopped", start: at(1, 52), end: at(1, 52, 40) },
  { id: "p4", state: "running", start: at(1, 52, 40), end: at(2, 40) },
  { id: "p5", state: "fault", start: at(2, 40), end: at(3, 5), label: "Hydraulic pressure low" },
  { id: "p6", state: "running", start: at(3, 5), end: at(4, 10) },
  // 04:10–04:45: the collector dropped out — a hole, drawn as no data.
  { id: "p7", state: "running", start: at(4, 45), end: at(5, 30) },
  { id: "p8", state: "waiting", start: at(5, 30), end: at(5, 48), label: "Starved: no blanks" },
  { id: "p9", state: "running", start: at(5, 48), end: null },
];

const EVENTS = [
  { id: "e1", at: at(0, 25), label: "Batch 1 started" },
  { id: "e2", at: at(3, 30), label: "QC sign-off, batch 1" },
  { id: "e3", at: at(5, 50), label: "Batch 2 started" },
];

const LINE: { name: string; segments: StateSegmentInput[] }[] = [
  { name: "Press 4", segments: PRESS4 },
  {
    name: "Press 5",
    segments: [
      { state: "running", start: at(0), end: at(3, 20) },
      { state: "maintenance", start: at(3, 20), end: at(4, 50), label: "PM: spindle bearings" },
      { state: "running", start: at(4, 50), end: null },
    ],
  },
  {
    name: "Trim 1",
    segments: [
      { state: "idle", start: at(0), end: at(1, 10) },
      { state: "running", start: at(1, 10), end: at(2, 0) },
      { state: "stopped", start: at(2, 0), end: at(2, 1, 30) },
      { state: "running", start: at(2, 1, 30), end: at(2, 50) },
      { state: "stopped", start: at(2, 50), end: at(2, 52) },
      { state: "running", start: at(2, 52), end: at(6, 0) },
      { state: "cleaning", start: at(6, 0), end: null },
    ],
  },
  { name: "Weld 2", segments: [{ state: "running", start: at(0), end: at(1, 30) }] },
];

const ROWS = { display: "grid", "grid-template-columns": "5rem 1fr", gap: "8px 12px", "align-items": "center", width: "100%" };

const CODE = {
  shift: `<zen-state-timeline
  label="Press 4"
  [from]="shiftStart" [to]="shiftEnd" [now]="now"
  [segments]="[
    { state: 'setup', start, end, label: 'Changeover to SKU 4471' },
    { state: 'running', start, end },
    { state: 'stopped', start, end },          // 40 s
    …
    { state: 'running', start, end: null },     // still going
  ]"
  [events]="[{ id: 'e1', at, label: 'Batch 1 started' }, …]"
  timeZone="UTC"
/>`,
  click: `readonly picked = signal<StateSegment | undefined>(undefined);
readonly isDown = (s: StateSegment) => s.tone === "down";

<zen-state-timeline
  label="Press 4" [from]="from" [to]="to" [segments]="record"
  [isSegmentClickable]="isDown"
  [selectedId]="picked()?.id"
  (segmentClick)="picked.set($event)"
/>`,
  line: `@for (m of machines; track m.name; let last = $last) {
  <zen-state-timeline [label]="m.name" size="sm" [hideAxis]="!last"
    [from]="from" [to]="to" [segments]="m.segments" />
}`,
  zones: `<zen-state-timeline timeZone="Asia/Kolkata" … />
<zen-state-timeline timeZone="Europe/Berlin" … />`,
};

/** StateTimeline demo — the same sections and examples as React's demos/state-timeline.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StateTimeline, StatePill, CodeExample],
  template: `
    <div class="demo-page">
      <h1>StateTimeline</h1>
      <p class="lede">
        One machine's states along a window of time. Every stretch is exactly as wide as its duration, so a 40-second stop
        stays visible as the sliver it is. A hole in the record is hatched as no data rather than absorbed by its
        neighbours, and nothing is drawn after now.
      </p>

      <section class="demo-section">
        <h2>1. A shift so far</h2>
        <zen-code-example title="segments, a window, and events" [code]="code.shift">
          <p description>
            Seen at 12:30. The last segment has no <code>end</code>, so it runs to now. Between 10:10 and 10:45 the
            collector sent nothing: that is hatched. The 40-second stop at 07:52 is drawn at its true width, with a 2px
            floor so it cannot vanish. Hover a stretch for its times.
          </p>
          <zen-state-timeline label="Press 4" [from]="from" [to]="to" [now]="now" [segments]="press4" [events]="events" timeZone="UTC" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Saying why a machine stopped</h2>
        <zen-code-example
          title="(segmentClick) turns stretches into buttons; isSegmentClickable picks which"
          description="Only the stops can be clicked here — time that went well has nothing to decide. The strip is one tab stop: arrow keys walk the stops, Home and End jump to the ends, Enter opens one."
          [code]="code.click"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-3">
            <zen-state-timeline
              label="Press 4"
              [from]="from"
              [to]="to"
              [now]="now"
              [segments]="press4"
              timeZone="UTC"
              [isSegmentClickable]="isDown"
              [selectedId]="picked()?.id"
              (segmentClick)="picked.set($event)"
            />
            <p class="zen-m-0 zen-flex zen-min-h-7 zen-items-center zen-gap-2 zen-text-sm" aria-live="polite">
              @if (picked(); as p) {
                <zen-state-pill [state]="p.state">{{ p.label }}</zen-state-pill>
                <span class="zen-tabular-nums">{{ pickedDuration() }}</span>
              } @else {
                <span class="zen-text-zen-muted-fg">Pick a stop to classify it.</span>
              }
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. A line, machine by machine</h2>
        <zen-code-example title="stack them on the same window; size sm, one axis" [code]="code.line">
          <p description>
            The same <code>from</code> and <code>to</code> line every row up, so the eye can run down a moment in time.
            Weld 2's record stops at 07:30: everything after is no data, which is the row to go and look at.
          </p>
          <div [style]="rows">
            @for (m of line; track m.name; let last = $last) {
              <span class="zen-self-start zen-text-sm zen-font-medium">{{ m.name }}</span>
              <zen-state-timeline
                [label]="m.name"
                size="sm"
                [hideAxis]="!last"
                [from]="from"
                [to]="to"
                [now]="now"
                [segments]="m.segments"
                timeZone="UTC"
              />
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. The plant's timezone</h2>
        <zen-code-example
          title="timeZone places the ticks on round times where the machine is"
          description="The same shift read in India (UTC+5:30) and in Berlin. Ticks land on the hour in each zone, so in India they sit at half past UTC. An axis in the browser's zone would label a shift in the wrong hours for the people working it."
          [code]="code.zones"
        >
          <div [style]="rows">
            <span class="zen-self-start zen-text-sm zen-font-medium">Pune</span>
            <zen-state-timeline label="Press 4, Pune time" [from]="from" [to]="to" [now]="now" [segments]="press4" timeZone="Asia/Kolkata" size="sm" />
            <span class="zen-self-start zen-text-sm zen-font-medium">Berlin</span>
            <zen-state-timeline label="Press 4, Berlin time" [from]="from" [to]="to" [now]="now" [segments]="press4" timeZone="Europe/Berlin" size="sm" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StateTimelineDemo {
  protected readonly code = CODE;
  protected readonly rows = ROWS;
  protected readonly from = FROM;
  protected readonly to = TO;
  protected readonly now = NOW;
  protected readonly press4 = PRESS4;
  protected readonly events = EVENTS;
  protected readonly line = LINE;
  protected readonly isDown = (s: StateSegment) => s.tone === "down";
  protected readonly picked = signal<StateSegment | undefined>(undefined);
  private readonly locale = injectLocale();
  protected readonly pickedDuration = computed(() => {
    const p = this.picked();
    if (!p) return "";
    const d = durationMessage(p.durationMs);
    return this.locale.t(d.key, d.values);
  });
}

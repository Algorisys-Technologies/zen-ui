import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Button } from "../components/button/button";
import { TestCountdownBar, TimerBadge } from "../components/countdown/countdown";
import { CodeExample } from "./demo-helpers";

const inSeconds = (n: number) => Date.now() + n * 1000;

const CODE = {
  states: `<zen-timer-badge [deadline]="endsAt" />
<zen-timer-badge [deadline]="endsAt" [thresholds]="[600, 120]" />  <!-- your own marks -->`,
  format: `formatCountdown(59_000)    // "00:59"
formatCountdown(3_599_000) // "59:59"
formatCountdown(3_600_000) // "1:00:00"
formatCountdown(500)       // "00:01"  — not "00:00"`,
  callbacks: `<zen-timer-badge
  [deadline]="endsAt"
  (threshold)="toast($event / 60 + ' minutes remaining')"
  (expire)="submit()"
/>`,
  bar: `<header
  zenTestCountdownBar
  [deadline]="endsAt"
  title="Kata 3 — Binary search"
  (expire)="autoSubmit()"
>
  Question 4 of 10
  <button zenButton size="sm" actions>Submit</button>
</header>`,
  paused: `<zen-timer-badge [deadline]="endsAt" paused />`,
};

/** TimerBadge / TestCountdownBar demo — the same sections and examples as React's demos/countdown.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TimerBadge, TestCountdownBar, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>TimerBadge &amp; TestCountdownBar</h1>
      <p class="lede">
        How long is left in a timed assessment, and what that means. Both take a <strong>deadline</strong>, not a
        duration they count down. A component that decrements a number on an interval runs slow in a throttled
        background tab — the candidate sees more time than they have and the server disagrees at submission.
        <code>deadline - now</code> cannot drift.
      </p>

      <section class="demo-section">
        <h2>1. The four states</h2>
        <zen-code-example
          title="normal → warning → critical → expired"
          description="Thresholds default to 300s and 60s — the two marks the assessment product this was built against already warns at, rather than numbers invented here. The last minute pulses as well as changing colour, because colour alone fails a colour-blind candidate, and this is the one moment the clock must not be missable. It respects prefers-reduced-motion."
          [code]="code.states"
        >
          <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
            <zen-timer-badge [deadline]="deadlines.long" label="Time left" />
            <zen-timer-badge [deadline]="deadlines.warning" label="Time left" />
            <zen-timer-badge [deadline]="deadlines.critical" label="Time left" />
            <zen-timer-badge [deadline]="deadlines.gone" label="Time left" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Formatting</h2>
        <zen-code-example
          title="mm:ss until there is an hour, then h:mm:ss"
          description="59:59 becomes 1:00:00, never 60:00. Part-seconds round up: with truncation, 900ms left reads 00:00 for most of a second while the form still accepts input, and a candidate looking at zero on a live form trusts neither."
          [code]="code.format"
        >
          <div style="display: flex; flex-wrap: wrap; gap: 12px">
            <zen-timer-badge [deadline]="deadlines.s59" variant="bare" />
            <zen-timer-badge [deadline]="deadlines.s3599" variant="bare" />
            <zen-timer-badge [deadline]="deadlines.s3600" variant="bare" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Callbacks</h2>
        <zen-code-example
          title="(expire) fires once; (threshold) fires per mark passed"
          description="Neither owns submission. What to submit, and how, differs per assessment type — a component that guessed would be wrong for every caller but one. (threshold) catches a mark even when a tick jumps over it, which a throttled tab does constantly: comparing two readings rather than testing for an exact second is the difference between the 5-minute warning firing and never firing at all."
          [code]="code.callbacks"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <div style="display: flex; gap: 12px; align-items: center">
              <zen-timer-badge
                [deadline]="live()"
                label="Time left"
                [thresholds]="liveMarks"
                (threshold)="note('crossed ' + $event + 's')"
                (expire)="note('expired — (expire) fired')"
              />
              <button zenButton size="sm" variant="outline" (click)="live.set(inSeconds(70))">Reset to 70s</button>
              <button zenButton size="sm" variant="outline" (click)="live.set(inSeconds(3))">Jump to 3s</button>
            </div>
            <pre style="margin: 0; font-size: 12px; min-height: 60px">{{ log().length ? log().join("\\n") : "watching…" }}</pre>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. The bar</h2>
        <zen-code-example
          title="TestCountdownBar — sticky, with room for your own controls"
          description="A header with the clock, whatever belongs beside it, and its actions. Sticky by default at the same z-layer as Banner, so two sticky bars in one app stack predictably rather than by DOM accident."
          [code]="code.bar"
        >
          <div style="width: 100%; border: 1px solid var(--zen-color-border); border-radius: 8px; overflow: hidden">
            <header zenTestCountdownBar [deadline]="deadlines.warning" title="Kata 3 — Binary search" [sticky]="false">
              <span style="font-size: 12px; color: var(--zen-color-muted-fg)">Question 4 of 10</span>
              <button zenButton size="sm" actions>Submit</button>
            </header>
            <div style="padding: 16px; font-size: 14px">The assessment runs under it.</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Paused</h2>
        <zen-code-example
          title="paused stops the clock without unmounting"
          description="For a test that has already been submitted, or one under review. Unmounting the badge instead would lose the elapsed reading entirely."
          [code]="code.paused"
        >
          <zen-timer-badge [deadline]="deadlines.long" label="Submitted at" paused />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CountdownDemo {
  protected readonly code = CODE;
  protected readonly inSeconds = inSeconds;
  /** Fixed at construction so the demo's deadlines do not move on every render. */
  protected readonly deadlines = {
    long: inSeconds(3600),
    warning: inSeconds(295),
    critical: inSeconds(45),
    gone: inSeconds(-5),
    s59: inSeconds(59),
    s3599: inSeconds(3599),
    s3600: inSeconds(3600),
  };
  protected readonly live = signal(inSeconds(70));
  protected readonly liveMarks = [60, 30];
  protected readonly log = signal<string[]>([]);

  protected note(line: string): void {
    this.log.update((l) => [line, ...l].slice(0, 4));
  }
}

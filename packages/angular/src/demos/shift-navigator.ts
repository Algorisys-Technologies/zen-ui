import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import type { ShiftDef, ShiftRef } from "@algorisys/zen-ui-core/shifts";
import { ShiftNavigator } from "../components/shift-navigator/shift-navigator";
import { CodeExample } from "./demo-helpers";

const THREE: ShiftDef[] = [
  { id: "A", start: "06:00", end: "14:00", label: "Morning" },
  { id: "B", start: "14:00", end: "22:00", label: "Afternoon" },
  { id: "C", start: "22:00", end: "06:00", label: "Night" },
];
// A pinned clock: 13 Nov 2026, 03:00 in Pune — inside the 12th's night shift.
const NOW = Date.UTC(2026, 10, 12, 21, 30);

const CODE = {
  pune: `<zen-shift-navigator
  [shifts]="[
    { id: 'A', start: '06:00', end: '14:00', label: 'Morning' },
    { id: 'B', start: '14:00', end: '22:00', label: 'Afternoon' },
    { id: 'C', start: '22:00', end: '06:00', label: 'Night' },
  ]"
  timeZone="Asia/Kolkata"
  [(value)]="shift"
  (change)="load($event.ref, $event.window)"
/>`,
  future: `<zen-shift-navigator [shifts]="shifts" timeZone="Asia/Kolkata" allowFuture />`,
  berlin: `<zen-shift-navigator [shifts]="shifts" timeZone="Europe/Berlin" [defaultValue]="{ id: 'C', day: '2026-10-24' }" />`,
};

/** ShiftNavigator demo — the same sections and examples as React's demos/shift-navigator.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShiftNavigator, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ShiftNavigator</h1>
      <p class="lede">
        Step through a plant's shifts — previous, next, back to now — in the plant's own timezone. Every shift report,
        board and chart is read one shift at a time, and this is the control that picks it.
      </p>

      <section class="demo-section">
        <h2>1. Three shifts in Pune</h2>
        <zen-code-example
          title="shifts, timeZone, value / (change)"
          description='The clock is pinned at 03:00 on the 13th, which is the 12th&apos;s night shift: a night shift belongs to the day it starts. Next is disabled at the current shift — later shifts have no data yet. Go back and "Current shift" returns.'
          [code]="code.pune"
        >
          <div class="zen-flex zen-flex-col zen-gap-3">
            <zen-shift-navigator
              [shifts]="three"
              timeZone="Asia/Kolkata"
              [now]="now"
              [(value)]="shift"
              (change)="span.set($event.window)"
              data-testid="pune"
            />
            <p class="zen-m-0 zen-text-sm zen-tabular-nums" data-testid="pune-out">change: {{ out() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Planning ahead</h2>
        <zen-code-example title="allowFuture lets next go past now" [code]="code.future">
          <zen-shift-navigator [shifts]="three" timeZone="Asia/Kolkata" [now]="now" allowFuture data-testid="future" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. The clocks going back</h2>
        <zen-code-example
          title="a shift keeps its wall-clock times; its length changes"
          description="Berlin's night shift starting 24 October 2026 runs 22:00 to 06:00 — nine hours, because the clocks go back at 03:00."
          [code]="code.berlin"
        >
          <zen-shift-navigator
            [shifts]="three"
            timeZone="Europe/Berlin"
            [now]="berlinNow"
            [defaultValue]="{ id: 'C', day: '2026-10-24' }"
            data-testid="berlin"
          />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ShiftNavigatorDemo {
  protected readonly code = CODE;
  protected readonly three = THREE;
  protected readonly now = NOW;
  protected readonly berlinNow = Date.UTC(2026, 10, 1);
  protected readonly shift = signal<ShiftRef | null>(null);
  protected readonly span = signal<{ start: number; end: number } | undefined>(undefined);
  protected out(): string {
    const s = this.shift();
    const w = this.span();
    return s ? `${s.id} on ${s.day} · ${new Date(w?.start ?? 0).toISOString()} → ${new Date(w?.end ?? 0).toISOString()}` : "—";
  }
}

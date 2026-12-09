import { ChangeDetectionStrategy, Component, effect, signal } from "@angular/core";
import { LiveIndicator } from "../components/live-indicator/live-indicator";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const ROWS = { display: "grid", gap: "12px" };

const CODE = {
  states: `<zen-live-indicator [lastUpdated]="fetchedAt" />
<zen-live-indicator [lastUpdated]="fetchedAt" [connected]="socketOpen" />`,
  running: `<zen-live-indicator [lastUpdated]="last()" [connected]="connected()" [staleAfterMs]="15000" />`,
};

/** LiveIndicator demo — the same sections and examples as React's demos/live-indicator.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LiveIndicator, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>LiveIndicator</h1>
      <p class="lede">
        Whether what a live screen shows is current. A frozen screen otherwise looks exactly like a calm one — an expired
        session, a restarted server or a dropped socket leaves every number on its last good value.
      </p>

      <section class="demo-section">
        <h2>1. The four states</h2>
        <zen-code-example
          title="live, stale, waiting, offline"
          description="Stale after staleAfterMs (2 minutes by default) since the last successful update; waiting before anything has arrived; offline as soon as the app says the connection is down."
          [code]="code.states"
          [previewStyle]="rows"
        >
          <zen-live-indicator [now]="now" [lastUpdated]="now - 2000" />
          <zen-live-indicator [now]="now" [lastUpdated]="now - 48000" />
          <zen-live-indicator [now]="now" [lastUpdated]="now - 190000" />
          <zen-live-indicator [now]="now" />
          <zen-live-indicator [now]="now" [lastUpdated]="now - 20000" [connected]="false" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Running</h2>
        <zen-code-example
          title="the age ticks every second; a screen reader hears only the changes"
          description="This one updates every 5 seconds. Pause the feed and it turns stale after 15 seconds (staleAfterMs is shortened here); drop the connection and it is offline at once."
          [code]="code.running"
        >
          <div class="zen-flex zen-flex-col zen-gap-3">
            <zen-live-indicator [lastUpdated]="last()" [connected]="connected()" [staleAfterMs]="15000" data-testid="running" />
            <div class="zen-flex zen-flex-wrap zen-gap-2">
              <button zenButton variant="outline" (click)="paused.set(!paused())">
                {{ paused() ? "Resume the feed" : "Pause the feed" }}
              </button>
              <button zenButton variant="outline" (click)="connected.set(!connected())">
                {{ connected() ? "Drop the connection" : "Reconnect" }}
              </button>
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LiveIndicatorDemo {
  protected readonly code = CODE;
  protected readonly rows = ROWS;
  // Pinned once, as React's demo pins it at mount.
  protected readonly now = Date.now();
  // A pretend feed: "updates" every 5 seconds until paused, and a socket that can be dropped.
  protected readonly last = signal<number | undefined>(Date.now());
  protected readonly paused = signal(false);
  protected readonly connected = signal(true);

  constructor() {
    effect((onCleanup) => {
      if (this.paused() || !this.connected()) return;
      const feed = setInterval(() => this.last.set(Date.now()), 5_000);
      onCleanup(() => clearInterval(feed));
    });
  }
}

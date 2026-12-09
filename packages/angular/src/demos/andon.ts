import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { AndonBoard, AndonTile, type AndonItem } from "../components/andon/andon";
import { CodeExample } from "./demo-helpers";

// A pinned clock, so the clocks on the page read the same every time.
const NOW = Date.UTC(2026, 10, 13, 12, 30);
const M = 60_000;

const PLANT: AndonItem[] = [
  { id: "p4", name: "Press 4", line: "Line A", state: "running", since: NOW - 50 * M },
  { id: "p5", name: "Press 5", line: "Line A", state: "fault", cause: "Hydraulic pressure low", since: NOW - 23 * M },
  { id: "t1", name: "Trim 1", line: "Line A", state: "setup", cause: "Changeover to SKU 4471", since: NOW - 11 * M },
  { id: "w2", name: "Weld 2", line: "Line B", state: "unknown", since: NOW - 5 * M - 12_000 },
  { id: "w3", name: "Weld 3", line: "Line B", state: "waiting", cause: "Starved: no blanks", since: NOW - 4 * M - 40_000 },
  { id: "pk1", name: "Pack 1", line: "Line B", state: "maintenance", cause: "PM: belt tension", since: NOW - 38 * M },
  { id: "pk2", name: "Pack 2", line: "Line B", state: "idle", since: NOW - 7 * M },
  { id: "pt1", name: "Paint 1", line: "Line C", state: "running", since: NOW - 29 * 60 * M },
];

const CODE = {
  board: `<zen-andon-board
  [lastUpdated]="fetchedAt"
  [items]="machines"
/>
// machines: { id, name, line, state, cause, since }[]`,
  sort: `<zen-andon-board sort [items]="items" [lastUpdated]="fetchedAt" />`,
  stale: `<zen-andon-board [items]="items" [lastUpdated]="lastGoodFetch" [staleAfterMs]="120000" />`,
  tile: `<button zenAndonTile [item]="item" (click)="open(item.id)"></button>
<!-- on the board: <zen-andon-board [items]="items" (tileClick)="open($event.id)" /> -->`,
};

/** AndonTile / AndonBoard demo — the same sections and examples as React's demos/andon.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AndonBoard, AndonTile, CodeExample],
  template: `
    <div class="demo-page">
      <h1>AndonTile / AndonBoard</h1>
      <p class="lede">
        The plant board, read from across the room. One tile per machine: a colour, the state in words, a cause and a
        clock. The clock measures trouble, not uptime — Paint 1 has run for 29 hours and shows no counter, because that
        would be the biggest number on a healthy tile and read as an alarm.
      </p>

      <section class="demo-section">
        <h2>1. The board</h2>
        <zen-code-example
          title="items, and the time of the last successful refresh"
          description="Tiles keep the order given: on a wall board people find a machine by where it always is. Weld 2 has not been heard from for five minutes, so it shows no data, with a dashed frame and a clock of how long."
          [code]="code.board"
        >
          <zen-andon-board class="zen-w-full" [items]="plant" [now]="now" [lastUpdated]="now - 12000" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Trouble first</h2>
        <zen-code-example
          title="sort: down, no data, setup, planned, idle, running — longest first"
          description='For a "needs attention" view rather than the wall. No data sorts straight after down: a dead collector is trouble nobody notices.'
          [code]="code.sort"
        >
          <zen-andon-board class="zen-w-full" sort [items]="plant" [now]="now" [lastUpdated]="now - 12000" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. A board that stopped updating</h2>
        <zen-code-example title="past staleAfterMs (default 2 min) it says so" [code]="code.stale">
          <p description>
            The last refresh was six minutes ago. The tiles grey out and a banner says how old they are — a frozen board
            otherwise looks exactly like a calm plant. Pass the time of the last <em>successful</em> refresh, not of the
            last attempt.
          </p>
          <zen-andon-board class="zen-w-full" [items]="firstFour" [now]="now" [lastUpdated]="now - 6 * m" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. A tile on its own, and clickable</h2>
        <zen-code-example title="a button host (tileClick on the board) makes a tile a button" [code]="code.tile">
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-3">
            <div class="zen-grid zen-gap-3" style="grid-template-columns: repeat(auto-fill, minmax(min(var(--zen-andon-tile-min-width), 100%), 1fr))">
              <button zenAndonTile [item]="plant[1]" [now]="now" (click)="opened.set(plant[1].name)"></button>
              <button zenAndonTile [item]="plant[0]" [now]="now" (click)="opened.set(plant[0].name)"></button>
            </div>
            <p class="zen-m-0 zen-text-sm" aria-live="polite">Opened: {{ opened() }}</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class AndonDemo {
  protected readonly code = CODE;
  protected readonly plant = PLANT;
  protected readonly firstFour = PLANT.slice(0, 4);
  protected readonly now = NOW;
  protected readonly m = M;
  protected readonly opened = signal("—");
}

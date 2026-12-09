import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import type { CapacityCell } from "@algorisys/zen-ui-core/capacity";
import { CapacityHeatmap } from "../components/capacity-heatmap/capacity-heatmap";
import { CodeExample } from "./demo-helpers";

const rows = [
  { id: "A", label: "Line A" },
  { id: "B", label: "Line B" },
  { id: "C", label: "Line C" },
  { id: "D", label: "Paint shop" },
];
const periods = ["46", "47", "48", "49", "50"].map((w) => ({ id: w, label: `Week ${w}` }));
// [line][week] booked hours; capacity 80 h a week, except Line C shut in week 48.
const booked: Record<string, number[]> = { A: [62, 71, 78, 80, 40], B: [55, 88, 94, 70, 30], C: [40, 52, 12, 60, 64], D: [20, 24, 0, 0, 10] };
const cells = () =>
  rows.flatMap((r) =>
    periods.map((p, i) => ({
      row: r.id,
      period: p.id,
      booked: booked[r.id][i],
      available: r.id === "C" && p.id === "48" ? 0 : r.id === "D" && i >= 2 && i <= 3 ? 0 : 80,
    })),
  );

const CODE = {
  grid: `<zen-capacity-heatmap
  [rows]="lines" [periods]="weeks"
  [cells]="[{ row: 'B', period: '47', booked: 88, available: 80 }, …]"
  (cellClick)="openOrders($event.row, $event.period)"
/>`,
};

/** CapacityHeatmap demo — the same sections and examples as React's demos/capacity-heatmap.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CapacityHeatmap, CodeExample],
  template: `
    <div class="demo-page">
      <h1>CapacityHeatmap</h1>
      <p class="lede">
        Booked hours against available hours, resource by period. Every cell prints its load and hours; the colour repeats
        them. Over capacity, and work booked where there is no capacity at all, are drawn as alarms.
      </p>

      <section class="demo-section">
        <h2>1. Four lines, five weeks</h2>
        <zen-code-example
          title="rows, periods, cells; onCellClick for a drill-down"
          description="Line B is over in weeks 47 and 48. Line C is shut in week 48 but still has 12 hours booked — the worst cell on the board, and the one a naive percentage would divide by zero or call free. The paint shop is closed in weeks 48 and 49 with nothing booked. Totals sum hours, then divide."
          [code]="code.grid"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" (cellClick)="pick($event)" data-testid="grid" />
            <p class="zen-m-0 zen-text-sm" data-testid="picked">Drill-down: {{ picked() }}</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CapacityHeatmapDemo {
  protected readonly code = CODE;
  protected readonly rows = rows;
  protected readonly periods = periods;
  protected readonly cells = cells();
  protected readonly picked = signal("—");
  protected pick(e: { row: string; period: string; cell: CapacityCell }): void {
    this.picked.set(`${e.row}, week ${e.period}: ${e.cell.booked} of ${e.cell.available} h (${e.cell.status})`);
  }
}

import { ChangeDetectionStrategy, Component, OnInit, booleanAttribute, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { capacityGrid, type CapacityCell } from "@algorisys/zen-ui-core/capacity";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

/**
 * CapacityHeatmap — the Angular port of React's booked hours against
 * available hours, resource by period.
 *
 *   <zen-capacity-heatmap
 *     [rows]="lines" [periods]="weeks"
 *     [cells]="[{ row: 'A', period: 'w46', booked: 36, available: 40 }, …]"
 *     (cellClick)="openDrillDown($event.row, $event.period)"
 *   />
 *
 * A real table: every cell prints its load and hours, the colour repeats them.
 * Over capacity, and work booked where there is no capacity at all, are drawn
 * as alarms. The grid itself is core's `capacityGrid()`.
 *
 * React's `onCellClick(row, period, cell)` is `(cellClick)` emitting
 * `{ row, period, cell }`; as in React, listening to it makes each cell a
 * button (`isListened`).
 */

// zen-outline-solid, not zen-outline: cn() (tailwind-merge) drops a bare
// `zen-outline` beside `zen-outline-2`, and the alarm outline then has no
// style and draws nothing.
const cellClass = (c: CapacityCell) =>
  cn(
    "zen-flex zen-h-full zen-min-h-14 zen-w-full zen-flex-col zen-justify-center zen-gap-0.5 zen-px-2 zen-py-1.5 zen-text-end zen-tabular-nums",
    c.status === "over" || c.status === "no-capacity"
      ? "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-outline-solid zen-outline-2 -zen-outline-offset-2 zen-outline-zen-error"
      : c.status === "closed"
        ? "zen-bg-zen-muted zen-text-zen-foreground" // muted-fg on muted is 4.34:1 in the blue theme
        : "zen-text-zen-foreground",
  );

// A wash of the primary colour that deepens with load, capped so dark text
// stays readable on the fullest cell; the alarms use the error tokens.
const wash = (c: CapacityCell): string | null =>
  c.status === "over" || c.status === "no-capacity" || c.status === "closed" || c.load === null
    ? null
    : `color-mix(in srgb, var(--zen-color-primary) ${Math.round(Math.min(1, c.load) * 26)}%, var(--zen-color-background))`;

const BUTTON =
  "zen-m-0 zen-cursor-pointer zen-rounded-zen-sm zen-border-0 hover:zen-brightness-95 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";

interface ViewCell {
  key: string;
  status: CapacityCell["status"];
  headline: string;
  sub: string;
  classes: string;
  buttonClasses: string;
  wash: string | null;
  name: string;
  row: string;
  period: string;
  cell: CapacityCell;
}

@Component({
  selector: "zen-capacity-heatmap",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { "[class]": "classes()", "[attr.label]": "null" },
  template: `
    <ng-template #content let-c>
      <span class="zen-text-sm zen-font-semibold">{{ c.headline }}</span>
      <span class="zen-text-xs">{{ c.sub }}</span>
    </ng-template>
    @if (grid().overCount > 0) {
      <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error" role="status">
        {{ locale.t("capacity.overCount", { count: grid().overCount }) }}
      </p>
    }
    <div class="zen-w-full zen-overflow-x-auto">
      <table class="zen-w-full zen-border-collapse zen-text-sm">
        <caption class="zen-sr-only">{{ label() ?? locale.t("capacity.label") }}</caption>
        <thead>
          <tr>
            <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium zen-text-zen-muted-fg">{{ locale.t("capacity.resource") }}</th>
            @for (p of periods(); track p.id) {
              <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-end zen-font-medium zen-text-zen-muted-fg">{{ p.label ?? p.id }}</th>
            }
            @if (totals()) {
              <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-end zen-font-semibold zen-text-zen-foreground">{{ locale.t("capacity.total") }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (r of body(); track r.id) {
            <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
              <th scope="row" class="zen-whitespace-nowrap zen-px-2 zen-py-1.5 zen-text-start zen-font-medium zen-text-zen-foreground">{{ r.label }}</th>
              @for (c of r.cells; track c.key) {
                <td class="zen-p-0.5" [attr.data-status]="c.status">
                  @if (clickable) {
                    <button
                      type="button"
                      [class]="c.buttonClasses"
                      [style.background-color]="c.wash"
                      [attr.aria-label]="c.name"
                      (click)="cellClick.emit({ row: c.row, period: c.period, cell: c.cell })"
                    >
                      <ng-container *ngTemplateOutlet="content; context: { $implicit: c }" />
                    </button>
                  } @else {
                    <div [class]="c.classes" [style.background-color]="c.wash">
                      <ng-container *ngTemplateOutlet="content; context: { $implicit: c }" />
                    </div>
                  }
                </td>
              }
              @if (r.total; as t) {
                <td class="zen-p-0.5 zen-font-semibold" [attr.data-status]="t.status">
                  <div [class]="t.classes"><ng-container *ngTemplateOutlet="content; context: { $implicit: t }" /></div>
                </td>
              }
            </tr>
          }
        </tbody>
        @if (foot(); as f) {
          <tfoot>
            <tr class="zen-border-0 zen-border-t-2 zen-border-solid zen-border-zen-border">
              <th scope="row" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-semibold zen-text-zen-foreground">{{ locale.t("capacity.total") }}</th>
              @for (c of f; track c.key) {
                <td class="zen-p-0.5" [attr.data-status]="c.status">
                  <div [class]="c.classes"><ng-container *ngTemplateOutlet="content; context: { $implicit: c }" /></div>
                </td>
              }
            </tr>
          </tfoot>
        }
      </table>
    </div>
  `,
})
export class CapacityHeatmap implements OnInit {
  readonly rows = input.required<{ id: string; label?: string }[]>();
  readonly periods = input.required<{ id: string; label?: string }[]>();
  readonly cells = input.required<{ row: string; period: string; booked: number; available: number }[]>();
  /** Where "high" starts. Default 0.85. */
  readonly high = input<number>();
  /** Names the table. Defaults to "Capacity". */
  readonly label = input<string>();
  /** Row and column totals. Default true. */
  readonly showTotals = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  readonly cellClick = output<{ row: string; period: string; cell: CapacityCell }>();

  protected readonly locale = injectLocale();
  protected clickable = false;

  protected readonly grid = computed(() =>
    capacityGrid({ rows: this.rows(), periods: this.periods(), cells: this.cells(), high: this.high() }),
  );
  protected readonly totals = computed(() => this.showTotals() !== false);

  private num(n: number): string {
    return new Intl.NumberFormat(this.locale.locale(), { maximumFractionDigits: 1 }).format(n);
  }
  private pct(n: number): string {
    return new Intl.NumberFormat(this.locale.locale(), { style: "percent", maximumFractionDigits: 0 }).format(n);
  }
  private view(c: CapacityCell, key: string, row = "", period = "", rowLabel = "", periodLabel = ""): ViewCell {
    const headline =
      c.status === "no-capacity" ? this.locale.t("capacity.noCapacity") : c.status === "closed" ? "—" : this.pct(c.load as number);
    const sub =
      c.status === "no-capacity"
        ? this.locale.t("capacity.booked", { booked: this.num(c.booked) })
        : c.status === "closed"
          ? this.locale.t("capacity.closed")
          : this.locale.t("capacity.hours", { booked: this.num(c.booked), available: this.num(c.available) });
    return {
      key,
      status: c.status,
      headline,
      sub,
      classes: cellClass(c),
      buttonClasses: cn(cellClass(c), BUTTON),
      wash: wash(c),
      name: this.locale.t("capacity.cell", { row: rowLabel, period: periodLabel, value: `${headline}, ${sub}` }),
      row,
      period,
      cell: c,
    };
  }

  protected readonly body = computed(() => {
    const g = this.grid();
    const totals = this.totals();
    return this.rows().map((r) => ({
      id: r.id,
      label: r.label ?? r.id,
      cells: this.periods().map((p) => this.view(g.cells[r.id][p.id], p.id, r.id, p.id, r.label ?? r.id, p.label ?? p.id)),
      total: totals ? this.view(g.rowTotals[r.id], "total") : null,
    }));
  });
  protected readonly foot = computed(() => {
    if (!this.totals()) return null;
    const g = this.grid();
    return [...this.periods().map((p) => this.view(g.periodTotals[p.id], p.id)), this.view(g.total, "total")];
  });

  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-2", this.userClass()));

  ngOnInit(): void {
    // A template's (cellClick) has subscribed by now: React's "was onCellClick passed?".
    this.clickable = isListened(this.cellClick);
  }
}

import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { plannedVsActual, planAt, type CountPoint } from "@algorisys/zen-ui-core/planned-vs-actual";
import { timelineTicks } from "@algorisys/zen-ui-core/state-timeline";
import { injectLocale } from "../locale/locale";
import { injectClock } from "../../lib/clock";

/**
 * PlannedVsActual — the Angular port of React's pieces made this shift
 * against the plan.
 *
 *   <zen-planned-vs-actual [start]="shift.start" [end]="shift.end"
 *                          [planTotal]="2000" [actual]="counterReadings"
 *                          unit="pcs" timeZone="Asia/Kolkata" />
 *
 * The headline is the gap in words; under it what was made against the plan
 * so far and, once 15% of the shift has run, where the pace will end up. The
 * chart (plain SVG, hidden from assistive tech: the figures say it) draws the
 * plan dashed, the actual as steps up to now, and the gap at now.
 */

const STATUS_STROKE = {
  behind: "var(--zen-color-error)",
  ahead: "var(--zen-color-success)",
  on: "var(--zen-color-muted-fg)",
} as const;

@Component({
  selector: "zen-planned-vs-actual",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[attr.data-status]": "r().status",
  },
  template: `
    <div class="zen-flex zen-flex-col zen-gap-0.5">
      <span [class]="headlineClasses()">{{ headline() }}</span>
      <span class="zen-text-sm zen-tabular-nums zen-text-zen-foreground">{{ detail() }}</span>
    </div>
    @if (!hideChart()) {
      <div class="zen-flex zen-flex-col zen-gap-1" aria-hidden="true">
        <div class="zen-flex zen-gap-4 zen-text-xs zen-text-zen-muted-fg">
          <span class="zen-inline-flex zen-items-center zen-gap-1.5">
            <svg width="18" height="6" class="zen-overflow-visible">
              <line x1="0" y1="3" x2="18" y2="3" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" />
            </svg>{{ planWord() }}</span>
          <span class="zen-inline-flex zen-items-center zen-gap-1.5">
            <span class="zen-h-0.5 zen-w-4 zen-bg-zen-primary"></span>{{ actualWord() }}</span>
        </div>
        <div class="zen-relative zen-h-40 zen-w-full zen-border-0 zen-border-b zen-border-s zen-border-solid zen-border-zen-border">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            class="zen-absolute zen-inset-0 zen-h-full zen-w-full zen-overflow-visible rtl:-zen-scale-x-100"
          >
            <path
              [attr.d]="chart().plan"
              fill="none"
              stroke="var(--zen-color-muted-fg)"
              stroke-width="2"
              stroke-dasharray="6 4"
              vector-effect="non-scaling-stroke"
            />
            <path
              [attr.d]="chart().actual"
              fill="none"
              stroke="var(--zen-color-primary)"
              stroke-width="2.5"
              vector-effect="non-scaling-stroke"
            />
            @if (chart().gap; as g) {
              <line [attr.x1]="g.x" [attr.x2]="g.x" y1="0" y2="100" stroke="var(--zen-color-border)" stroke-width="1" vector-effect="non-scaling-stroke" />
              <line
                data-part="gap"
                [attr.x1]="g.x"
                [attr.x2]="g.x"
                [attr.y1]="g.y1"
                [attr.y2]="g.y2"
                [attr.stroke]="g.stroke"
                stroke-width="4"
                vector-effect="non-scaling-stroke"
              />
            }
          </svg>
        </div>
        <div class="zen-relative zen-h-4 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">
          @for (tick of ticks(); track tick.at) {
            <span [class]="tick.classes" [style.inset-inline-start.%]="tick.left * 100">{{ tick.text }}</span>
          }
        </div>
      </div>
    }
  `,
})
export class PlannedVsActual {
  readonly start = input.required<Date | number>();
  readonly end = input.required<Date | number>();
  /** Defaults to a clock that advances every 30 s. */
  readonly now = input<Date | number>();
  readonly plan = input<CountPoint[]>();
  readonly planTotal = input<number>();
  readonly actual = input.required<CountPoint[]>();
  /** Appended to counts ("pcs", "kg"). */
  readonly unit = input<string>();
  /** "On plan" within this fraction of the plan total. Default 0.02. */
  readonly tolerance = input<number>();
  /** IANA zone the time axis reads in. */
  readonly timeZone = input<string>();
  /** Hide the chart, keeping the figures (a tile, a table cell). */
  readonly hideChart = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly clock = injectClock(30_000, () => this.now() === undefined);

  private readonly s = computed(() => +this.start());
  private readonly e = computed(() => +this.end());
  protected readonly r = computed(() =>
    plannedVsActual({
      start: this.s(),
      end: this.e(),
      now: +(this.now() ?? this.clock()),
      plan: this.plan(),
      planTotal: this.planTotal(),
      actual: this.actual(),
      tolerance: this.tolerance(),
    }),
  );

  private qty(n: number): string {
    const v = new Intl.NumberFormat(this.locale.locale(), { maximumFractionDigits: 0 }).format(n);
    const unit = this.unit();
    return unit ? `${v} ${unit}` : v;
  }

  protected readonly planWord = computed(() => this.locale.t("plannedVsActual.plan"));
  protected readonly actualWord = computed(() => this.locale.t("plannedVsActual.actual"));
  protected readonly headline = computed(() => {
    const r = this.r();
    if (r.status === "on") return this.locale.t("plannedVsActual.on");
    return this.locale.t(r.status === "behind" ? "plannedVsActual.behind" : "plannedVsActual.ahead", {
      count: this.qty(Math.abs(r.gap)),
    });
  });
  protected readonly detail = computed(() => {
    const r = this.r();
    if (r.final) return this.locale.t("plannedVsActual.final", { actual: this.qty(r.actualNow), total: this.qty(r.planTotal) });
    const made = this.locale.t("plannedVsActual.made", { actual: this.qty(r.actualNow), plan: this.qty(r.planNow) });
    return r.projected === null
      ? made
      : `${made}. ${this.locale.t("plannedVsActual.projection", { projected: this.qty(r.projected), total: this.qty(r.planTotal) })}`;
  });
  protected readonly headlineClasses = computed(() => {
    const status = this.r().status;
    return cn(
      "zen-text-2xl zen-font-bold zen-tabular-nums zen-leading-tight",
      status === "behind" ? "zen-text-zen-error" : status === "ahead" ? "zen-text-zen-success-soft-fg" : "zen-text-zen-foreground",
    );
  });

  // Chart geometry in a 0..100 box; the SVG stretches, strokes do not.
  protected readonly chart = computed(() => {
    const s = this.s();
    const e = this.e();
    const r = this.r();
    const actual = this.actual();
    const planTotal = this.planTotal();
    const X = (t: number) => (e > s ? ((t - s) / (e - s)) * 100 : 0);
    const top = Math.max(r.planTotal, ...actual.map((p) => p.value), r.projected ?? 0, 1) * 1.08;
    const Y = (v: number) => 100 - (v / top) * 100;
    const pts = this.plan() ?? [
      { at: s, value: 0 },
      { at: e, value: planTotal ?? 0 },
    ];
    const times = [s, ...pts.map((p) => +p.at).filter((t) => t > s && t < e), e].sort((a, b) => a - b);
    const plan = times.map((t, i) => `${i ? "L" : "M"}${X(t)} ${Y(planAt(pts, t))}`).join(" ");
    const sorted = actual
      .map((p) => ({ t: +p.at, v: p.value }))
      .filter((p) => p.t >= s && p.t <= r.at)
      .sort((a, b) => a.t - b.t);
    let path = `M${X(s)} ${Y(0)}`;
    for (const p of sorted) path += ` H${X(p.t)} V${Y(p.v)}`;
    path += ` H${X(r.at)}`;
    const gap =
      !r.final && r.at > s ? { x: X(r.at), y1: Y(r.actualNow), y2: Y(r.planNow), stroke: STATUS_STROKE[r.status] } : null;
    return { plan, actual: path, gap };
  });

  protected readonly ticks = computed(() => {
    const zone = this.timeZone();
    const f = new Intl.DateTimeFormat(this.locale.locale(), { hour: "2-digit", minute: "2-digit", timeZone: zone });
    return timelineTicks(this.s(), this.e(), { timeZone: zone, maxTicks: 6 }).ticks.map((tick) => ({
      at: tick.at,
      left: tick.left,
      text: f.format(tick.at),
      classes: cn(
        "zen-absolute zen-top-0 zen-whitespace-nowrap",
        tick.left < 0.04
          ? ""
          : tick.left > 0.96
            ? "-zen-translate-x-full rtl:zen-translate-x-full"
            : "-zen-translate-x-1/2 rtl:zen-translate-x-1/2",
      ),
    }));
  });

  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));
}

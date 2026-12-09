import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { lineEta } from "@algorisys/zen-ui-core/line-eta";
import { plantDayOf } from "@algorisys/zen-ui-core/shifts";
import { machineStateMessageKey, type MachineState } from "@algorisys/zen-ui-core/machine-state";
import { durationMessage } from "@algorisys/zen-ui-core/state-timeline";
import { injectLocale } from "../locale/locale";
import { injectClock } from "../../lib/clock";
import { StatePill } from "../state-pill/state-pill";
import { ProductionProgress } from "../production-progress/production-progress";

/**
 * LineCard — the Angular port of React's one production line at a glance:
 * its state, the order it is running, how far along, and when it will finish —
 * or why it is not moving.
 *
 *   <zen-line-card name="Line A" href="/lines/a" state="running" [since]="stateSince"
 *                  [order]="{ code: 'WO-10042', product: 'Bracket', target: 500, good: 361, scrap: 19 }"
 *                  [perHour]="278" timeZone="Asia/Kolkata" />
 *
 * The last line answers the supervisor's question: "Done by 13:40" while it
 * runs with a rate; what it is doing instead, for how long and why when it is
 * not; never an ETA from a rate it is not producing at.
 *
 * React renders an `<article>`; the host is the custom element with
 * `role="article"`. `href` makes the whole card a link: the name is the link
 * and stretches over the card, so the progress bar inside is not nested in a
 * button.
 */

export interface LineCardOrder {
  code: string;
  product?: string;
  target: number;
  good: number;
  scrap?: number;
}

@Component({
  selector: "zen-line-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatePill, ProductionProgress],
  host: {
    role: "article",
    "[attr.data-state]": "state()",
    "[class]": "classes()",
    // `name` / `href` are inputs; Angular would also write static ones onto the host.
    "[attr.name]": "null",
    "[attr.href]": "null",
  },
  template: `
    <header class="zen-flex zen-items-start zen-justify-between zen-gap-2">
      <h3 class="zen-m-0 zen-text-base zen-font-semibold zen-leading-snug zen-text-zen-foreground">
        @if (href(); as h) {
          <a
            [attr.href]="h"
            class="zen-text-inherit zen-no-underline focus-visible:zen-outline-none after:zen-absolute after:zen-inset-0 after:zen-content-empty"
            >{{ name() }}</a
          >
        } @else {
          {{ name() }}
        }
      </h3>
      <div class="zen-flex zen-shrink-0 zen-items-center zen-gap-2">
        @if (oeeText(); as o) {
          <span class="zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ o }}</span>
        }
        <zen-state-pill [state]="state()" size="sm" />
      </div>
    </header>
    @if (order(); as o) {
      <zen-production-progress
        size="sm"
        [label]="o.product ? o.code + ' · ' + o.product : o.code"
        [target]="o.target"
        [good]="o.good"
        [scrap]="o.scrap"
      />
    }
    <p [class]="footerClasses()">{{ footer() }}</p>
  `,
})
export class LineCard {
  readonly name = input.required<string>();
  readonly state = input.required<MachineState>();
  /** When it entered this state. */
  readonly since = input<Date | number>();
  /** Why ("Jam at infeed"). */
  readonly cause = input<string>();
  readonly order = input<LineCardOrder>();
  /** Current output rate, per hour, for the ETA. */
  readonly perHour = input<number>();
  /** OEE as a fraction, shown small in the corner. */
  readonly oee = input<number | null>();
  /** Makes the card a link to the line. */
  readonly href = input<string>();
  readonly timeZone = input<string>();
  /** Pins the clock, for tests and screenshots. */
  readonly now = input<Date | number>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly clock = injectClock(30_000);
  private readonly nowMs = computed(() => +(this.now() ?? this.clock()));

  private readonly eta = computed(() => {
    const o = this.order();
    return o ? lineEta({ state: this.state(), target: o.target, good: o.good, perHour: this.perHour(), now: this.nowMs() }) : null;
  });

  private doing(): string {
    const stateName = this.locale.t(machineStateMessageKey(this.state()));
    const since = this.since();
    const cause = this.cause();
    if (since === undefined) return cause ? `${stateName}: ${cause}` : stateName;
    const d = durationMessage(Math.max(0, this.nowMs() - +since));
    const duration = this.locale.t(d.key, d.values);
    return cause
      ? this.locale.t("lineCard.sinceWhy", { state: stateName, duration, cause })
      : this.locale.t("lineCard.since", { state: stateName, duration });
  }

  protected readonly footer = computed(() => {
    const e = this.eta();
    const state = this.state();
    // No order: say so only when the line is plainly running or idle. A line
    // that is down or silent gets what it is doing.
    if (!e) return state === "running" || state === "idle" ? this.locale.t("lineCard.noOrder") : this.doing();
    if (e.kind === "done") return this.locale.t("lineCard.done");
    if (e.kind === "eta") {
      // "Same day" in the PLANT's zone — the one the time is shown in.
      const zone = this.timeZone();
      const sameDay = plantDayOf(+e.at, zone) === plantDayOf(this.nowMs(), zone);
      const f = new Intl.DateTimeFormat(this.locale.locale(), {
        ...(sameDay ? {} : { weekday: "short" }),
        hour: "2-digit",
        minute: "2-digit",
        timeZone: zone,
      });
      return this.locale.t("lineCard.eta", { time: f.format(e.at) });
    }
    if (e.kind === "no-rate") return this.locale.t("lineCard.noRate");
    return this.doing();
  });

  protected readonly footerClasses = computed(() => {
    const e = this.eta();
    const state = this.state();
    const loud = e?.kind === "not-running" || e?.kind === "unknown" || (!e && state !== "running" && state !== "idle");
    return cn("zen-m-0 zen-text-sm zen-tabular-nums", loud ? "zen-font-medium zen-text-zen-foreground" : "zen-text-zen-muted-fg");
  });

  protected readonly oeeText = computed(() => {
    const v = this.oee();
    if (v === undefined || v === null) return null;
    const pct = new Intl.NumberFormat(this.locale.locale(), { style: "percent", maximumFractionDigits: 0 }).format(v);
    return this.locale.t("lineCard.oee", { value: pct });
  });

  protected readonly classes = computed(() =>
    cn(
      "zen-relative zen-flex zen-flex-col zen-gap-3 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-p-zen-card",
      this.href() && "hover:zen-bg-zen-muted focus-within:zen-ring-2 focus-within:zen-ring-zen-ring",
      this.userClass(),
    ),
  );
}

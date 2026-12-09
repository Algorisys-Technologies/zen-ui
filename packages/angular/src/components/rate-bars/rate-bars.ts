import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { machineStateMessageKey, machineStateTone, type MachineStateTone } from "@algorisys/zen-ui-core/machine-state";
import { rateBuckets, type RateBucketsInput } from "@algorisys/zen-ui-core/rate-bars";
import type { CountPoint } from "@algorisys/zen-ui-core/planned-vs-actual";
import { injectLocale } from "../locale/locale";
import { injectClock } from "../../lib/clock";

/**
 * RateBars — the Angular port of React's output in equal time buckets, each
 * bar coloured by what the machine was doing.
 *
 *   <zen-rate-bars [readings]="counter" [segments]="stateRecord"
 *                  [from]="hourAgo" [to]="now" [bucketMs]="120000"
 *                  [target]="300" unit="pcs" />
 *
 * Every bar keeps a 3px stub in its state colour. The bucket that contains now
 * is drawn hatched, its rate over the elapsed part only. The figures above the
 * bars (the rate now, the average, the target) are the accessible summary; the
 * bars repeat them and are hidden from assistive tech.
 */

const FILL: Record<MachineStateTone, string> = {
  running: "zen-bg-zen-state-running",
  down: "zen-bg-zen-state-down",
  setup: "zen-bg-zen-state-setup",
  planned: "zen-bg-zen-state-planned",
  idle: "zen-bg-zen-state-idle",
  unknown: "zen-bg-zen-state-unknown",
};

const HATCH = "repeating-linear-gradient(135deg, rgba(255,255,255,0.55) 0 2px, transparent 2px 5px)";

@Component({
  selector: "zen-rate-bars",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `
    <div class="zen-flex zen-flex-wrap zen-items-baseline zen-gap-x-4 zen-gap-y-1">
      <span class="zen-text-xl zen-font-bold zen-tabular-nums zen-text-zen-foreground">{{ currentText() }}</span>
      @if (averageText(); as a) {
        <span class="zen-text-sm zen-tabular-nums zen-text-zen-foreground">{{ a }}</span>
      }
      @if (targetText(); as t) {
        <span class="zen-text-sm zen-tabular-nums zen-text-zen-muted-fg">{{ t }}</span>
      }
    </div>
    <div class="zen-relative zen-h-28 zen-w-full zen-border-0 zen-border-b zen-border-solid zen-border-zen-border" aria-hidden="true">
      <div class="zen-absolute zen-inset-0 zen-grid zen-items-end zen-gap-px" [style.grid-template-columns]="columns()">
        @for (b of bars(); track b.start) {
          <div
            [attr.data-tone]="b.tone"
            [attr.data-partial]="b.partial ? '' : null"
            [attr.title]="b.title"
            [class]="b.classes"
            [style.height.%]="b.height"
            style="min-height: 3px"
            [style.background-image]="b.partial ? hatch : null"
          ></div>
        }
      </div>
      @if (targetBottom() !== null) {
        <span
          class="zen-absolute zen-inset-x-0 zen-border-0 zen-border-t-2 zen-border-dashed zen-border-zen-foreground"
          [style.bottom.%]="targetBottom()"
        ></span>
      }
    </div>
    <div class="zen-flex zen-justify-between zen-text-xs zen-tabular-nums zen-text-zen-muted-fg" aria-hidden="true">
      <span>{{ clockText(fromMs()) }}</span>
      <span>{{ clockText(toMs()) }}</span>
    </div>
  `,
})
export class RateBars {
  readonly readings = input.required<CountPoint[]>();
  readonly segments = input<RateBucketsInput["segments"]>();
  readonly from = input.required<Date | number>();
  readonly to = input.required<Date | number>();
  /** Bucket width. Default 2 minutes. */
  readonly bucketMs = input<number>();
  /** Defaults to a clock that advances every 15 s. */
  readonly now = input<Date | number>();
  /** Per hour, drawn as a line. */
  readonly target = input<number>();
  /** Appended to rates ("pcs"). */
  readonly unit = input<string>();
  readonly timeZone = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly clock = injectClock(15_000, () => this.now() === undefined);
  protected readonly hatch = HATCH;

  protected readonly fromMs = computed(() => +this.from());
  protected readonly toMs = computed(() => +this.to());
  private readonly width = computed(() => this.bucketMs() ?? 120_000);
  private readonly buckets = computed(() =>
    rateBuckets({
      readings: this.readings(),
      segments: this.segments(),
      from: this.fromMs(),
      to: this.toMs(),
      bucketMs: this.width(),
      now: +(this.now() ?? this.clock()),
    }),
  );
  private readonly complete = computed(() => this.buckets().filter((b) => !b.partial));
  private readonly top = computed(
    () => Math.max(1, this.target() ?? 0, ...this.buckets().map((b) => b.perHour)) * 1.1,
  );
  protected readonly columns = computed(() => {
    const slots = Math.max(1, Math.ceil((this.toMs() - this.fromMs()) / this.width()));
    return `repeat(${slots}, minmax(0, 1fr))`;
  });

  private rate(n: number): string {
    const v = new Intl.NumberFormat(this.locale.locale(), { maximumFractionDigits: 0 }).format(n);
    const unit = this.unit();
    return unit ? `${v} ${unit}` : v;
  }
  protected clockText(t: number): string {
    return new Intl.DateTimeFormat(this.locale.locale(), { hour: "2-digit", minute: "2-digit", timeZone: this.timeZone() }).format(t);
  }

  protected readonly currentText = computed(() => {
    const current = this.complete().at(-1)?.perHour ?? null;
    return current === null ? "—" : this.locale.t("rateBars.current", { rate: this.rate(current) });
  });
  protected readonly averageText = computed(() => {
    const complete = this.complete();
    const span = complete.reduce((n, b) => n + (b.end - b.start), 0);
    if (!(span > 0)) return null;
    const average = (complete.reduce((n, b) => n + b.count, 0) / span) * 3_600_000;
    return this.locale.t("rateBars.average", { rate: this.rate(average) });
  });
  protected readonly targetText = computed(() => {
    const t = this.target();
    return t === undefined ? null : this.locale.t("rateBars.target", { rate: this.rate(t) });
  });
  protected readonly targetBottom = computed(() => {
    const t = this.target();
    return t === undefined ? null : (t / this.top()) * 100;
  });
  protected readonly bars = computed(() =>
    this.buckets().map((b) => {
      const tone = machineStateTone(b.state);
      const title = this.locale.t("rateBars.bucket", {
        from: this.clockText(b.start),
        to: this.clockText(b.end),
        count: this.rate(b.count),
        state: this.locale.t(machineStateMessageKey(b.state)),
      });
      return {
        start: b.start,
        tone,
        partial: b.partial,
        title: b.partial ? `${title} ${this.locale.t("rateBars.filling")}` : title,
        classes: cn("zen-rounded-t-zen-sm", FILL[tone], b.partial && "zen-opacity-50"),
        height: (b.perHour / this.top()) * 100,
      };
    }),
  );
  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-2", this.userClass()));
}

import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { arcPath } from "@algorisys/zen-ui-core/chart";
import {
  DEFAULT_OEE_BANDS,
  gaugeAngle,
  oeeBand,
  type OeeBand,
  type OeeBands,
  type OeeFactors,
} from "@algorisys/zen-ui-core/oee";
import { injectLocale } from "../locale/locale";

/**
 * OeeGauge — the Angular port of React's half-circle OEE gauge, with its three
 * factors underneath.
 *
 *   <zen-oee-gauge [value]="0.724" />
 *   <zen-oee-gauge [value]="r.oee" [factors]="r" />      r = oeeFromCounts(...)
 *
 * Values are fractions. The number is always printed and the band named in
 * words; the arc's colour repeats them. Over 100% fills the arc and prints as
 * it is. `null` is "no data": an empty track and a dash, never a 0.
 *
 * The host is React's `<div role="meter">`; the geometry is core's `arcPath`
 * and `gaugeAngle` on the same viewBox, so the two bindings draw the same
 * paths.
 */

export type OeeGaugeSize = "sm" | "md" | "lg";

const BAND_COLOR: Record<OeeBand, string> = {
  poor: "var(--zen-color-error)",
  fair: "var(--zen-color-warning)",
  good: "var(--zen-color-success)",
};

const BAND_KEY = {
  poor: "oee.band.poor",
  fair: "oee.band.fair",
  good: "oee.band.good",
} as const;

const WIDTH: Record<OeeGaugeSize, string> = {
  sm: "zen-w-28",
  md: "zen-w-44",
  lg: "zen-w-60",
};

// Geometry, in viewBox units. The hub sits on the bottom edge; the zone ring
// marks where the bands change, outside the track it describes.
const CX = 60;
const CY = 62;
const TRACK_OUT = 52;
const TRACK_IN = 38;
const ZONE_OUT = 57.5;
const ZONE_IN = 55.5;

const FACTOR_KEYS = ["oee.availability", "oee.performance", "oee.quality"] as const;

@Component({
  selector: "zen-oee-gauge",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "meter",
    "[attr.aria-label]": "resolvedLabel()",
    "aria-valuemin": "0",
    "aria-valuemax": "100",
    "[attr.aria-valuenow]": "valueNow()",
    "[attr.aria-valuetext]": "valueText()",
    "[attr.data-band]": "band() ?? 'none'",
    "[class]": "classes()",
    // `value` / `label` are inputs; Angular would also write static ones onto the host.
    "[attr.value]": "null",
    "[attr.label]": "null",
  },
  template: `
    <span class="zen-text-sm zen-font-medium zen-text-zen-muted-fg">{{ resolvedLabel() }}</span>
    <svg viewBox="0 0 120 66" class="zen-block zen-w-full" aria-hidden="true">
      @for (z of zones(); track z.band) {
        <path [attr.d]="z.d" [style.fill]="z.fill" />
      }
      <path [attr.d]="track" style="fill: var(--zen-color-muted)" />
      @if (fillPath(); as f) {
        <path [attr.d]="f.d" [style.fill]="f.fill" />
      }
      <text
        [attr.x]="cx"
        [attr.y]="cy - 4"
        text-anchor="middle"
        style="fill: var(--zen-color-foreground); font-size: 17px; font-weight: 600"
      >{{ shown() }}</text>
    </svg>
    <span class="zen-text-sm zen-text-zen-foreground">{{ bandText() }}</span>
    @if (factorRows(); as rows) {
      <dl class="zen-mt-2 zen-grid zen-w-full zen-gap-1.5 zen-text-xs">
        @for (row of rows; track row.key) {
          <!-- A <div> in a <dl> may hold only <dt> and <dd>, so the bar lives inside the <dd>. -->
          <div class="zen-relative zen-flex zen-items-center zen-justify-between zen-gap-2 zen-pb-2">
            <dt class="zen-text-zen-muted-fg">{{ row.name }}</dt>
            <dd class="zen-m-0 zen-font-medium zen-tabular-nums">{{ row.text }}<span class="zen-absolute zen-bottom-0 zen-left-0 zen-right-0 zen-h-1 zen-rounded-zen-full zen-bg-zen-muted" aria-hidden="true">
                @if (row.width !== null) {
                  <span class="zen-block zen-h-full zen-rounded-zen-full zen-bg-zen-foreground" [style.width.%]="row.width"></span>
                }
              </span>
            </dd>
          </div>
        }
      </dl>
    }
  `,
})
export class OeeGauge {
  /** OEE as a fraction, or null when there is nothing to show. */
  readonly value = input.required<number | null>();
  /** Availability, Performance and Quality, listed under the gauge when given. */
  readonly factors = input<OeeFactors>();
  /** Where "near" and "on target" start. Defaults to 65% and 85%. */
  readonly bands = input<OeeBands>();
  /** Names the gauge, visibly and for assistive tech. Defaults to "OEE". */
  readonly label = input<string>();
  readonly size = input<OeeGaugeSize>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly cx = CX;
  protected readonly cy = CY;
  protected readonly track = arcPath(CX, CY, TRACK_OUT, TRACK_IN, -90, 90);

  private readonly resolvedBands = computed(() => this.bands() ?? DEFAULT_OEE_BANDS);
  protected readonly band = computed(() => oeeBand(this.value(), this.resolvedBands()));
  protected readonly resolvedLabel = computed(() => this.label() ?? this.locale.t("oee.label"));
  private percent(v: number): string {
    return new Intl.NumberFormat(this.locale.locale(), { style: "percent", maximumFractionDigits: 1 }).format(v);
  }
  protected readonly shown = computed(() => {
    const v = this.value();
    return v === null ? "—" : this.percent(v);
  });
  protected readonly bandText = computed(() => {
    const b = this.band();
    return b ? this.locale.t(BAND_KEY[b]) : this.locale.t("oee.noData");
  });
  // aria-valuenow must stay inside min..max, so an impossible 103% is clamped
  // there; the true figure is in aria-valuetext, which is what is spoken.
  protected readonly valueNow = computed(() => {
    const v = this.value();
    return v === null ? null : Math.min(100, Math.max(0, Math.round(v * 1000) / 10));
  });
  protected readonly valueText = computed(() => {
    const label = this.resolvedLabel();
    return this.value() === null
      ? this.locale.t("oee.valueTextNoData", { label })
      : this.locale.t("oee.valueText", { label, value: this.shown(), band: this.bandText() });
  });
  protected readonly zones = computed(() => {
    const b = this.resolvedBands();
    return [
      { band: "poor" as const, from: 0, to: b.fair },
      { band: "fair" as const, from: b.fair, to: b.good },
      { band: "good" as const, from: b.good, to: 1 },
    ].map((z) => ({
      band: z.band,
      d: arcPath(CX, CY, ZONE_OUT, ZONE_IN, gaugeAngle(z.from), gaugeAngle(z.to)),
      fill: BAND_COLOR[z.band],
    }));
  });
  protected readonly fillPath = computed(() => {
    const v = this.value();
    const b = this.band();
    if (v === null || v <= 0 || !b) return null;
    return { d: arcPath(CX, CY, TRACK_OUT, TRACK_IN, -90, gaugeAngle(v)), fill: BAND_COLOR[b] };
  });
  protected readonly factorRows = computed(() => {
    const f = this.factors();
    if (!f) return null;
    return [f.availability, f.performance, f.quality].map((v, i) => ({
      key: FACTOR_KEYS[i],
      name: this.locale.t(FACTOR_KEYS[i]),
      text: v === null ? "—" : this.percent(v),
      width: v !== null && v > 0 ? Math.min(1, v) * 100 : null,
    }));
  });
  protected readonly classes = computed(() =>
    cn("zen-inline-flex zen-flex-col zen-items-center zen-gap-1", WIDTH[this.size() ?? "md"], this.userClass()),
  );
}

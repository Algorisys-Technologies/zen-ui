import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Micro charts — the Angular port of React's trend marks small enough to live
 * inside something else (a table cell, a card, a list row).
 *
 *   <zen-micro-line-chart [values]="[3, 5, 2, 8, 6]" />
 *   <zen-micro-bullet-chart [value]="72" [target]="80" />
 *
 * Not small versions of a chart: no axis, no legend, no tooltip. Everything is
 * inline SVG sized in px, coloured by `currentColor` (`color` takes the
 * semantic scale), and `role="img"` with a label derived from the data.
 *
 * React renders the `<svg>` itself; here the host is a `display: contents`
 * custom element around it, so the svg sits in text flow exactly as React's
 * does and a caller's `class` lands on the svg (`[attr.class]` on the host
 * replaces the copy Angular would otherwise write there too). React's `null`
 * for an empty series is an empty host.
 *
 * Tracks and ticks use `var(--zen-color-*)` directly: `zen-fill-*` /
 * `zen-stroke-*` do not generate under this preset.
 */

export type MicroChartColor = "primary" | "success" | "warning" | "error" | "info" | "muted";

const COLOR_CLASS: Record<MicroChartColor, string> = {
  primary: "zen-text-zen-primary",
  success: "zen-text-zen-success",
  warning: "zen-text-zen-warning",
  error: "zen-text-zen-error",
  info: "zen-text-zen-info",
  muted: "zen-text-zen-muted-fg",
};

const frameClass = (color: MicroChartColor, userClass: string) =>
  cn("zen-inline-block zen-align-middle", COLOR_CLASS[color], userClass);

/** Map values onto 0..1. A flat series sits in the middle rather than at zero. */
const normalise = (values: number[]) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  return values.map((v) => (span === 0 ? 0.5 : (v - min) / span));
};

const trend = (values: number[]) => {
  if (values.length < 2) return "flat";
  const first = values[0];
  const last = values[values.length - 1];
  return last > first ? "rising" : last < first ? "falling" : "flat";
};

const HOST = { style: "display: contents", "[attr.class]": "null", "[attr.label]": "null" };

/* ------------------------------ line ------------------------------ */

@Component({
  selector: "zen-micro-line-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
  template: `
    @if (geometry(); as g) {
      <svg
        role="img"
        [attr.aria-label]="ariaLabel()"
        [attr.width]="width()"
        [attr.height]="height()"
        [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
        [attr.class]="svgClass()"
      >
        @if (area()) {
          <polygon [attr.points]="g.area" fill="currentColor" opacity="0.15" />
        }
        <polyline
          [attr.points]="g.line"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    }
  `,
})
export class MicroLineChart {
  readonly values = input.required<number[]>();
  /** Fill the area under the line. Off by default — at this size it muddies it. */
  readonly area = input(false, { transform: booleanAttribute });
  /** Pixel width. */
  readonly width = input(80);
  /** Pixel height. */
  readonly height = input(24);
  readonly color = input<MicroChartColor>("primary");
  /** What the chart says, for assistive tech. Derived from the data by default. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly svgClass = computed(() => frameClass(this.color(), this.userClass()));
  protected readonly geometry = computed(() => {
    const vs = this.values() ?? [];
    if (vs.length === 0) return null;
    const width = this.width();
    const height = this.height();
    const pad = 2;
    const n = normalise(vs);
    const w = width - pad * 2;
    const h = height - pad * 2;
    const step = vs.length === 1 ? 0 : w / (vs.length - 1);
    // SVG y grows downward, so 1 (the max) has to become the SMALLEST y.
    const points = n.map((v, i) => [pad + i * step, pad + (1 - v) * h] as const);
    return {
      line: points.map(([x, y]) => `${x},${y}`).join(" "),
      area: [
        `${points[0][0]},${height - pad}`,
        ...points.map(([x, y]) => `${x},${y}`),
        `${points[points.length - 1][0]},${height - pad}`,
      ].join(" "),
    };
  });
  protected readonly ariaLabel = computed(() => {
    const vs = this.values() ?? [];
    return (
      this.label() ?? this.locale.t("microChart.line", { count: vs.length, trend: this.locale.t(`microChart.${trend(vs)}`) })
    );
  });
}

/* ------------------------------- bar ------------------------------ */

@Component({
  selector: "zen-micro-bar-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
  template: `
    @if (bars().length > 0) {
      <svg
        role="img"
        [attr.aria-label]="ariaLabel()"
        [attr.width]="width()"
        [attr.height]="height()"
        [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
        [attr.class]="svgClass()"
      >
        @for (b of bars(); track $index) {
          <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" fill="currentColor" rx="1" />
        }
      </svg>
    }
  `,
})
export class MicroBarChart {
  readonly values = input.required<number[]>();
  /**
   * What a bar's height measures from. `"range"` (the default) stretches the
   * values' own range over the height, as a sparkline does. `"zero"` measures
   * every bar from zero, so two bars compare as their numbers do. Negative
   * values hang below a zero line.
   */
  readonly baseline = input<"range" | "zero">();
  /** Pixel width. */
  readonly width = input(80);
  /** Pixel height. */
  readonly height = input(24);
  readonly color = input<MicroChartColor>("primary");
  /** What the chart says, for assistive tech. Derived from the data by default. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly svgClass = computed(() => frameClass(this.color(), this.userClass()));
  protected readonly bars = computed(() => {
    const vs = this.values() ?? [];
    if (vs.length === 0) return [];
    const width = this.width();
    const height = this.height();
    const gap = 2;
    const barW = Math.max(1, (width - gap * (vs.length - 1)) / vs.length);
    if (this.baseline() === "zero") {
      const top = Math.max(0, ...vs);
      const bottom = Math.min(0, ...vs);
      const span = top - bottom || 1;
      const zeroY = (top / span) * height;
      return vs.map((v, i) => {
        const bh = Math.max(v === 0 ? 0 : 2, (Math.abs(v) / span) * height);
        return { x: i * (barW + gap), y: v >= 0 ? zeroY - bh : zeroY, w: barW, h: bh };
      });
    }
    return normalise(vs).map((v, i) => {
      // A minimum height keeps the smallest value visible as a value.
      const bh = Math.max(2, v * height);
      return { x: i * (barW + gap), y: height - bh, w: barW, h: bh };
    });
  });
  protected readonly ariaLabel = computed(
    () => this.label() ?? this.locale.t("microChart.bar", { count: (this.values() ?? []).length }),
  );
}

/* ----------------------------- bullet ----------------------------- */

@Component({
  selector: "zen-micro-bullet-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
  template: `
    <svg
      role="img"
      [attr.aria-label]="ariaLabel()"
      [attr.width]="width()"
      [attr.height]="height()"
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      [attr.class]="svgClass()"
    >
      <rect x="0" [attr.y]="height() / 2 - 3" [attr.width]="width()" height="6" rx="3" fill="var(--zen-color-muted)" />
      <rect x="0" [attr.y]="height() / 2 - 3" [attr.width]="valueWidth()" height="6" rx="3" fill="currentColor" />
      @if (targetX() !== null) {
        <!-- A tick, not a second bar: the target is a line you crossed or did not. -->
        <rect [attr.x]="targetX()" y="0" width="2" [attr.height]="height()" fill="var(--zen-color-foreground)" />
      }
    </svg>
  `,
})
export class MicroBulletChart {
  readonly value = input.required<number>();
  /** The number you were aiming at; drawn as a tick, not a bar. */
  readonly target = input<number>();
  readonly min = input(0);
  readonly max = input(100);
  /** Pixel width. */
  readonly width = input(80);
  /** Pixel height. */
  readonly height = input(12);
  readonly color = input<MicroChartColor>("primary");
  /** What the chart says, for assistive tech. Derived from the data by default. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly svgClass = computed(() => frameClass(this.color(), this.userClass()));
  private frac(n: number): number {
    const span = this.max() - this.min();
    return span === 0 ? 0 : Math.min(1, Math.max(0, (n - this.min()) / span));
  }
  protected readonly valueWidth = computed(() => this.frac(this.value()) * this.width());
  protected readonly targetX = computed(() => {
    const t = this.target();
    return t === undefined ? null : Math.min(this.width() - 2, this.frac(t) * this.width());
  });
  protected readonly ariaLabel = computed(() => {
    const own = this.label();
    if (own !== undefined) return own;
    const t = this.target();
    return t !== undefined
      ? this.locale.t("microChart.bulletTarget", { value: this.value(), max: this.max(), target: t })
      : this.locale.t("microChart.bullet", { value: this.value(), max: this.max() });
  });
}

/* ------------------------------ delta ----------------------------- */

@Component({
  selector: "zen-micro-delta-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
  template: `
    <svg
      role="img"
      [attr.aria-label]="ariaLabel()"
      [attr.width]="width()"
      [attr.height]="height()"
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      [attr.class]="svgClass()"
    >
      <rect
        x="0"
        [attr.y]="height() - g().fromH"
        [attr.width]="g().w"
        [attr.height]="g().fromH"
        rx="1"
        fill="var(--zen-color-muted-fg)"
        opacity="0.5"
      />
      <rect [attr.x]="g().w + 8" [attr.y]="height() - g().toH" [attr.width]="g().w" [attr.height]="g().toH" rx="1" fill="currentColor" />
    </svg>
  `,
})
export class MicroDeltaChart {
  readonly from = input.required<number>();
  readonly to = input.required<number>();
  /** Pixel width. */
  readonly width = input(80);
  /** Pixel height. */
  readonly height = input(24);
  /**
   * DERIVED by default: a rise is success, a fall error. Pass it only when up
   * is bad — cost, error rate, latency.
   */
  readonly color = input<MicroChartColor>();
  /** What the chart says, for assistive tech. Derived from the data by default. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly delta = computed(() => this.to() - this.from());
  protected readonly svgClass = computed(() => {
    const d = this.delta();
    return frameClass(this.color() ?? (d > 0 ? "success" : d < 0 ? "error" : "muted"), this.userClass());
  });
  protected readonly g = computed(() => {
    const peak = Math.max(Math.abs(this.from()), Math.abs(this.to()), 1);
    const barH = (v: number) => Math.max(2, (Math.abs(v) / peak) * (this.height() - 6));
    return { w: (this.width() - 8) / 2, fromH: barH(this.from()), toH: barH(this.to()) };
  });
  protected readonly ariaLabel = computed(() => {
    const d = this.delta();
    return (
      this.label() ??
      this.locale.t("microChart.delta", {
        from: this.from(),
        to: this.to(),
        direction: this.locale.t(d > 0 ? "microChart.up" : d < 0 ? "microChart.down" : "microChart.unchanged"),
        amount: Math.abs(d),
      })
    );
  });
}

/* ----------------------------- radial ----------------------------- */

@Component({
  selector: "zen-micro-radial-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: HOST,
  template: `
    <svg
      role="img"
      [attr.aria-label]="ariaLabel()"
      [attr.width]="width()"
      [attr.height]="height()"
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      [attr.class]="svgClass()"
    >
      <g [attr.transform]="'rotate(-90 ' + width() / 2 + ' ' + height() / 2 + ')'">
        <circle [attr.cx]="width() / 2" [attr.cy]="height() / 2" [attr.r]="g().r" fill="none" stroke-width="3" stroke="var(--zen-color-muted)" />
        <circle
          [attr.cx]="width() / 2"
          [attr.cy]="height() / 2"
          [attr.r]="g().r"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          [attr.stroke-dasharray]="g().dash"
        />
      </g>
      @if (showValue() && g().size >= 32) {
        <text
          [attr.x]="width() / 2"
          [attr.y]="height() / 2"
          text-anchor="middle"
          dominant-baseline="central"
          [attr.font-size]="g().fontSize"
          fill="currentColor"
        >{{ g().percent }}</text>
      }
    </svg>
  `,
})
export class MicroRadialChart {
  readonly value = input.required<number>();
  readonly max = input(100);
  /** Print the percentage in the middle. Off below ~32px, where it cannot fit. */
  readonly showValue = input(false, { transform: booleanAttribute });
  /** Pixel width. */
  readonly width = input(40);
  /** Pixel height. */
  readonly height = input(40);
  readonly color = input<MicroChartColor>("primary");
  /** What the chart says, for assistive tech. Derived from the data by default. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly svgClass = computed(() => frameClass(this.color(), this.userClass()));
  protected readonly g = computed(() => {
    const max = this.max();
    const pct = max === 0 ? 0 : Math.min(1, Math.max(0, this.value() / max));
    const size = Math.min(this.width(), this.height());
    const r = size / 2 - 3;
    const circ = 2 * Math.PI * r;
    return { pct, size, r, dash: `${circ * pct} ${circ}`, fontSize: Math.round(size / 3.5), percent: Math.round(pct * 100) };
  });
  protected readonly ariaLabel = computed(
    () => this.label() ?? this.locale.t("microChart.percent", { value: Math.round(this.g().pct * 100) }),
  );
}

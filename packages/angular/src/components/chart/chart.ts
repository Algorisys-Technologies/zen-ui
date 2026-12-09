import { ChangeDetectionStrategy, Component, computed, input, numberAttribute } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { CHART_PALETTE, describeSlices, formatPercent, toSlices } from "@algorisys/zen-ui-core/chart";
import { simpleChartScene, simplePieScene, type ChartScene } from "@algorisys/zen-ui-core/chart-scene";
import { injectLocale } from "../locale/locale";
import { ChartSurface, type SurfaceView } from "./chart-surface";

/** One plotted series. */
export interface ChartSeries {
  /** key into each data row */
  key: string;
  /** legend / tooltip label (defaults to `key`) */
  label?: string;
  /** override colour (any CSS colour; defaults to the zen palette) */
  color?: string;
}

/**
 * Chart — the Angular port of React's simple line / area / bar / pie / donut
 * chart, drawn as native SVG: no chart library, optional or otherwise.
 *
 *   <zen-chart type="bar" [data]="months" xKey="month"
 *     [series]="[{ key: 'spend', label: 'Spend' }, { key: 'budget', label: 'Budget' }]" />
 *
 * React draws with recharts; this binding reproduces recharts' layout rather
 * than inventing one (core/chart-scene's `simpleChartScene`): a 60px value
 * axis with five ticks from zero, dashed grid both ways, monotone curves,
 * bars 10% in from their band and 4px apart, the legend underneath. Pie and
 * donut start at 12 o'clock and go clockwise (core/chart's `toSlices`), with
 * React's hand-built legend in slice order and the numbers as a visually
 * hidden table, which is what a screen reader gets.
 *
 * Beyond React: the plot is one tab stop whose arrow keys walk the points
 * (each announced), and right to left mirrors the category axis.
 */
@Component({
  selector: "zen-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChartSurface],
  host: { "[class]": "classes()", "[style.height.px]": "height()" },
  template: `
    @if (pie()) {
      <div role="img" [attr.aria-label]="pieLabel()" class="zen-block" style="height: calc(100% - 28px)">
        <zen-chart-surface [build]="buildPie" />
      </div>
      <div class="zen-flex zen-flex-wrap zen-items-center zen-justify-center zen-gap-3 zen-text-xs">
        @for (s of slices(); track s.label) {
          <span class="zen-inline-flex zen-items-center zen-gap-1.5">
            <span aria-hidden="true" class="zen-inline-block zen-h-2 zen-w-2 zen-rounded-zen-full" [style.background-color]="s.color"></span>
            <span class="zen-text-zen-muted-fg">{{ s.label }}</span>
          </span>
        }
      </div>
      <table class="zen-sr-only">
        <caption>{{ locale.t("chart.data") }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ xKey() }}</th>
            <th scope="col">{{ locale.t("chart.value") }}</th>
            <th scope="col">{{ locale.t("chart.share") }}</th>
          </tr>
        </thead>
        <tbody>
          @for (s of slices(); track s.label) {
            <tr>
              <th scope="row">{{ s.label }}</th>
              <td>{{ s.value }}</td>
              <td>{{ percent(s.percent) }}</td>
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <zen-chart-surface [build]="buildAxes" [label]="axesLabel()" [bottomLegend]="21" />
    }
  `,
})
export class Chart {
  readonly type = input<"line" | "area" | "bar" | "pie" | "donut">("line");
  readonly data = input.required<Array<Record<string, unknown>>>();
  readonly series = input.required<ChartSeries[]>();
  readonly xKey = input.required<string>();
  readonly colors = input<string[]>();
  readonly height = input(300, { transform: numberAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly classes = computed(() => cn("zen-block zen-w-full", this.userClass()));
  protected readonly pie = computed(() => this.type() === "pie" || this.type() === "donut");

  protected readonly slices = computed(() => {
    const first = this.series()[0];
    return this.pie() && first ? toSlices(this.data(), this.xKey(), first.key, this.colors() ?? CHART_PALETTE) : [];
  });

  protected readonly pieLabel = computed(() =>
    describeSlices(this.slices(), this.type() === "donut" ? this.locale.t("chart.donut") : this.locale.t("chart.pie")),
  );
  protected readonly axesLabel = computed(() => this.locale.t("chart.label", { type: this.type() }));

  protected percent(p: number): string {
    return formatPercent(p);
  }

  protected readonly buildPie = (view: SurfaceView): ChartScene =>
    simplePieScene(this.slices(), { width: view.width, height: view.height, donut: this.type() === "donut" });

  protected readonly buildAxes = (view: SurfaceView): ChartScene => {
    const type = this.type();
    return simpleChartScene(
      {
        type: type === "area" || type === "bar" ? type : "line",
        data: this.data(),
        series: this.series().map((s, i) => ({ ...s, color: s.color ?? CHART_PALETTE[i % CHART_PALETTE.length] })),
        xKey: this.xKey(),
      },
      { width: view.width, height: view.height, rtl: view.rtl, legendHeight: 0 },
    );
  };
}

import { ChangeDetectionStrategy, Component, OnInit, booleanAttribute, computed, input, model, output, signal, viewChild } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import {
  makeFormatter,
  tableToCsv,
  type AnalyticChartSpec,
  type AnalyticSeries,
  type ChartContext,
  type ChartSelection,
  type ValueFormat,
} from "@algorisys/zen-ui-core/analytic-chart-model";
import {
  buildScene,
  getSceneKind,
  sceneKinds,
  sceneSelectionAt,
  sceneTable,
  registerSceneKind,
  type ChartScene,
  type ScenePoint,
  type SceneKind,
} from "@algorisys/zen-ui-core/chart-scene";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";
import { seedModel } from "../../lib/seed-model";
import { Button } from "../button/button";
import { SegmentedButton, SegmentedButtonItem } from "../button/button-family";
import { Icon } from "../icon/icon";
import { ChartSurface, type SurfaceView } from "../chart/chart-surface";

/**
 * A chart type AnalyticChart can draw: how a spec becomes a scene of SVG marks,
 * and optionally its table and what a click selects.
 *
 * React's ChartKind has `modules` (the echarts chunks to load) and `build`
 * (an EChartsOption). This binding draws natively, so a kind returns a scene
 * instead: rects, paths, circles, lines and text in px, plus the points a
 * pointer or the keyboard can land on. core/chart-scene's helpers (`niceScale`,
 * `columnLayout`, `polarPoint`, `arcPath`, …) are what the built-ins use.
 */
export type ChartKind = SceneKind;

/** Add a chart type, or replace one. The built-ins come in through here too. */
export function registerChartKind(kind: ChartKind): void {
  registerSceneKind(kind);
}

export function getChartKind(id: string): ChartKind | undefined {
  return getSceneKind(id);
}

/** Every registered type's id. */
export function chartKinds(): string[] {
  return sceneKinds();
}

/** What selecting row `index` (of series `seriesKey`) means for this spec, by its kind's rules. */
export function selectionAt(spec: AnalyticChartSpec, index: number, seriesKey?: string): ChartSelection | undefined {
  return sceneSelectionAt(spec, index, seriesKey);
}

const download = (href: string, name: string) => {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.rel = "noopener";
  a.click();
};
const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, " ").trim() || "chart";

const ROW_BUTTON =
  "zen-cursor-pointer zen-border-0 zen-bg-transparent zen-p-0 zen-text-start zen-font-medium zen-text-zen-primary zen-underline-offset-2 hover:zen-underline focus-visible:zen-rounded-zen-sm focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";

/**
 * AnalyticChart — the Angular port of React's spec-driven chart: thirteen
 * types (bar, line, area, combo, pie, donut, waterfall, funnel, gauge,
 * heatmap, scatter, treemap, Pareto) from one set of inputs, with a Chart /
 * Table switch, PNG and CSV downloads, and a selection output for drilling
 * down.
 *
 *   <zen-analytic-chart type="combo" [data]="months" x="month" format="compact"
 *     [series]="[{ key: 'revenue', label: 'Revenue' }, { key: 'margin', kind: 'line', axis: 'secondary' }]"
 *     title="Revenue and margin" (select)="drill($event)" />
 *
 * React draws with ECharts, an optional peer. This binding has no chart
 * library at all: core/chart-scene lays every type out as ECharts' defaults
 * do (nice ticks, bar gaps, grid margins, funnel and gauge geometry, the
 * squarified treemap), and this component draws the result as SVG. So there
 * is no loading state and no "echarts not installed" fallback, and React's
 * `option` (a raw EChartsOption merged last) and `renderer` ("svg" |
 * "canvas") have no equivalent: there is no ECharts option to merge and the
 * drawing is always SVG.
 *
 * Reading it: the plot is one tab stop; arrow keys walk the points (category
 * by category, then across series), each announced; Enter selects; legend
 * entries are toggle buttons; the zoom slider's handles are sliders. The
 * table view is a real table, and its first cell is a button when `(select)`
 * is listened to. Themes and the reading direction are followed live; no
 * entrance animation, and the tooltip's glide is off under reduced motion.
 */
@Component({
  selector: "zen-analytic-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChartSurface, Button, SegmentedButton, SegmentedButtonItem, Icon],
  host: { "[class]": "classes()" },
  template: `
    @if (toolbar()) {
      <div class="zen-flex zen-flex-wrap zen-items-center zen-justify-end zen-gap-2">
        <zen-segmented-button [attr.aria-label]="loc.t('analyticChart.view')" [value]="shown()" (valueChange)="setView($event)">
          <button zenSegmentedButtonItem value="chart">{{ loc.t("analyticChart.chart") }}</button>
          <button zenSegmentedButtonItem value="table">{{ loc.t("analyticChart.table") }}</button>
        </zen-segmented-button>
        @if (shown() === "chart" && !empty()) {
          <button
            zenButton variant="ghost" size="sm" type="button"
            [attr.aria-label]="loc.t('analyticChart.downloadPng')" [title]="loc.t('analyticChart.downloadPng')"
            (click)="downloadPng()"
          >
            <svg zenIcon name="download"></svg>
            {{ loc.t("analyticChart.png") }}
          </button>
        }
        <button
          zenButton variant="ghost" size="sm" type="button"
          [attr.aria-label]="loc.t('analyticChart.downloadCsv')" [title]="loc.t('analyticChart.downloadCsv')"
          [disabled]="empty()" (click)="downloadCsv()"
        >
          <svg zenIcon name="download"></svg>
          {{ loc.t("analyticChart.csv") }}
        </button>
      </div>
    }

    <!-- Kept mounted in the table view (hidden) so the reader's legend and zoom state survive the switch. -->
    <div class="zen-relative" [style.height]="cssHeight()" [hidden]="shown() !== 'chart'">
      @if (empty()) {
        <div role="img" [attr.aria-label]="name() || null" class="zen-absolute zen-inset-0 zen-flex zen-items-center zen-justify-center zen-text-sm zen-text-zen-muted-fg">
          {{ loc.t("analyticChart.noData") }}
        </div>
      } @else {
        <zen-chart-surface
          [build]="build"
          [label]="name()"
          [selectable]="selectable()"
          [legendLabel]="loc.t('analyticChart.legend')"
          [zoomStartLabel]="loc.t('analyticChart.zoomStart')"
          [zoomEndLabel]="loc.t('analyticChart.zoomEnd')"
          (pick)="onPick($event)"
        />
      }
    </div>

    @if (shown() === "table") {
      <div class="zen-overflow-auto zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border" [style.max-height]="cssHeight()">
        <table class="zen-w-full zen-border-collapse zen-text-sm">
          @if (title()) {
            <caption class="zen-sr-only">{{ title() }}</caption>
          }
          <thead class="zen-sticky zen-top-0 zen-bg-zen-muted">
            <tr>
              @for (c of table().columns; track c.key) {
                <th scope="col" [class]="'zen-px-3 zen-py-2 zen-font-medium zen-text-zen-foreground ' + (c.numeric ? 'zen-text-end' : 'zen-text-start')">
                  {{ c.label }}
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @if (table().rows.length === 0) {
              <tr>
                <td class="zen-px-3 zen-py-6 zen-text-center zen-text-zen-muted-fg" [attr.colspan]="Math.max(1, table().columns.length)">
                  {{ loc.t("analyticChart.noData") }}
                </td>
              </tr>
            }
            @for (r of table().rows; track $index) {
              <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
                @for (v of r.cells; track $index; let i = $index) {
                  <td
                    [class]="
                      'zen-px-3 zen-py-1.5 zen-text-zen-foreground ' +
                      (table().columns[i]?.numeric ? 'zen-text-end zen-tabular-nums' : 'zen-text-start')
                    "
                  >
                    @if (i === 0 && selectable()) {
                      <button type="button" [class]="rowButton" (click)="selectRow(r.index, r.seriesKey)">
                        {{ cellText(v, i) || r.index + 1 }}
                      </button>
                    } @else {
                      {{ cellText(v, i) }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class AnalyticChart implements OnInit {
  // The spec (AnalyticChartSpec, field for field).
  readonly type = input.required<string>();
  readonly data = input.required<AnalyticChartSpec["data"]>();
  readonly x = input<string>();
  readonly y = input<string>();
  readonly series = input<AnalyticSeries[]>();
  readonly stacked = input(undefined, { transform: booleanAttribute });
  readonly horizontal = input(undefined, { transform: booleanAttribute });
  readonly total = input<string>();
  readonly max = input<number>();
  readonly target = input<number>();
  readonly threshold = input<number>();
  readonly zoom = input(undefined, { transform: booleanAttribute });
  readonly legend = input<boolean | undefined>(undefined);
  readonly title = input<string>();
  readonly description = input<string>();

  /** How values print on the primary axis, tooltips and the table. */
  readonly format = input<ValueFormat>();
  /** The secondary axis' format (a combo's margin line). Default: `format`. */
  readonly secondaryFormat = input<ValueFormat>();
  /** ISO 4217 for `format="currency"`. Default: the LocaleProvider's. */
  readonly currency = input<string>();
  /** BCP 47 for formatting. Default: the LocaleProvider's. */
  readonly locale = input<string>();
  /** The Chart / Table switch and the downloads. Default true. */
  readonly toolbar = input(true, { transform: booleanAttribute });
  /** Chart or table; two-way (`[(view)]`), or seed it with `defaultView`. */
  readonly view = model<"chart" | "table" | undefined>(undefined);
  readonly defaultView = input<"chart" | "table">();
  /** The chart area's height: px, or any CSS length. Default 320. */
  readonly height = input<number | string>(320);
  /** The downloads' file name, without extension. Default: the title. */
  readonly fileName = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  /**
   * A mark was clicked or chosen with Enter, or a table row's button pressed.
   * React's `onSelect`. Listening to it is what makes marks clickable.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's onSelect, minus "on"; the host is a custom element, which has no native select event.
  readonly select = output<ChartSelection>();

  protected readonly Math = Math;
  protected readonly rowButton = ROW_BUTTON;
  protected readonly loc = injectLocale();
  private readonly surface = viewChild(ChartSurface);
  protected readonly selectable = signal(false);

  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-2", this.userClass()));
  protected readonly shown = computed(() => this.view() ?? "chart");
  protected readonly cssHeight = computed(() => {
    const h = this.height();
    return typeof h === "number" ? `${h}px` : h;
  });
  protected readonly empty = computed(() => this.data().length === 0);
  protected readonly name = computed(() => [this.title(), this.description()].filter(Boolean).join(". "));

  protected readonly spec = computed<AnalyticChartSpec>(() => ({
    type: this.type(),
    data: this.data(),
    x: this.x(),
    y: this.y(),
    series: this.series(),
    stacked: this.stacked(),
    horizontal: this.horizontal(),
    total: this.total(),
    max: this.max(),
    target: this.target(),
    threshold: this.threshold(),
    zoom: this.zoom(),
    legend: this.legend(),
    title: this.title(),
    description: this.description(),
  }));

  private readonly base = computed<Pick<ChartContext, "format" | "t" | "locale">>(() => {
    const opts = { locale: this.locale() ?? this.loc.locale(), currency: this.currency() ?? this.loc.currency() };
    const primary = makeFormatter(this.format(), opts);
    const fmt2 = this.secondaryFormat();
    const secondary = fmt2 ? makeFormatter(fmt2, opts) : primary;
    return {
      format: (v, axis) => (axis === "secondary" ? secondary(v) : primary(v)),
      t: (key, values) => this.loc.t(key as MessageKey, values),
      locale: opts.locale,
    };
  });

  protected readonly table = computed(() => {
    const base = this.base();
    return sceneTable(this.spec(), {
      ...base,
      rtl: false,
      theme: { palette: [], foreground: "", muted: "", border: "", background: "", surface: "", positive: "", negative: "", fontFamily: "" },
    });
  });

  protected readonly build = (view: SurfaceView): ChartScene | null => {
    const spec = this.spec();
    if (!getSceneKind(spec.type)) {
      console.error(`AnalyticChart: unknown type "${spec.type}"`);
      return null;
    }
    return buildScene(spec, { ...this.base(), ...view });
  };

  ngOnInit(): void {
    this.selectable.set(isListened(this.select));
    if (this.view() === undefined) seedModel(this.view, this.defaultView() ?? "chart");
  }

  protected setView(v: string | undefined): void {
    if (v === "chart" || v === "table") this.view.set(v);
  }

  protected cellText(v: string | number | null, i: number): string {
    return v === null ? "" : typeof v === "number" ? this.base().format(v, this.table().columns[i]?.axis) : v;
  }

  protected onPick(p: ScenePoint): void {
    this.selectRow(p.index, p.seriesKey);
  }

  protected selectRow(index: number, seriesKey?: string): void {
    const s = selectionAt(this.spec(), index, seriesKey);
    if (s) this.select.emit(s);
  }

  private fileBase(): string {
    return safeName(this.fileName() ?? (this.title() || "chart"));
  }

  protected async downloadPng(): Promise<void> {
    const surface = this.surface();
    if (!surface) return;
    download(await surface.toPng(), `${this.fileBase()}.png`);
  }

  protected downloadCsv(): void {
    // A byte-order mark, so Excel reads ₹ and € as UTF-8 rather than mojibake.
    const blob = new Blob(["﻿", tableToCsv(this.table())], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    download(url, `${this.fileBase()}.csv`);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

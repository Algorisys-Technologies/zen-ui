import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type TemplateRef,
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  ganttColumnWidths,
  ganttColumnWindow,
  ganttColumns,
  ganttContinuousRange,
  ganttFitHourStep,
  ganttFitUnit,
  ganttHeaderGroups,
  ganttPaneColumns,
  ganttRange,
  ganttRangeColumns,
  ganttRangeLabel,
  ganttRowWindow,
  ganttSpanLabel,
  ganttViewUnit,
  shiftGanttAnchor,
  type GanttAnchoredView,
  type GanttCalendar,
  type GanttColumnUnit,
  type GanttConnector,
  type GanttDependencyStyle,
  type GanttHeaderGroup,
  type GanttView,
} from "@algorisys/zen-ui-core/gantt";
import { nowPct, type PlanningColumn, type PlanningRange } from "@algorisys/zen-ui-core/planning";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { injectLocale, type MessageKey } from "../locale/locale";

/**
 * ScheduleGrid — the Angular port of React's internal schedule renderer
 * (components/gantt/schedule-grid.tsx): the chrome every schedule chart needs,
 * and none of what any particular one MEANS. Behind `Gantt` and
 * `ProductionSchedule`; not exported from the package index.
 *
 *  - the axis (`resolveScheduleAxis`, React's `useScheduleAxis`) — range,
 *    columns, per-column widths, the now marker, the six views including `fit`;
 *  - the frozen pane — which columns survive the container width;
 *  - row windowing, and the spacers that keep the scrollbar honest;
 *  - the connector overlay, drawn whole rather than windowed;
 *  - the treegrid: one tab stop, arrow-key navigation, expand/collapse, focus
 *    that survives a row unmounting under it;
 *  - the toolbar, and the sideways scrollbar kept to the axis.
 *
 * The caller owns the axis and the scroller's measurements (`ScrollerMetrics`),
 * as React's caller owns `useScrollerMetrics`: it needs `range` and
 * `axisWidth` to place its own bars in the same render. It hands its pane
 * cells (`renderCell`), its track (`renderTrack`) and an optional footer
 * (`renderFooter`) as templates; the legend is projected (`[legend]`).
 *
 * Scroll and resize are read once per animation frame (LOOPS XXXIX): a wheel
 * gesture fires scroll far faster than a render.
 */

/** Default pixel height of a row. Every row in ONE chart is the same height —
 *  the row window is arithmetic and the connectors place endpoints from it. */
export const ROW_PX = 36;
export const HEADER_PX = 44;
/** The optional group row above the column labels (`headerGroups`). */
export const GROUP_PX = 22;
/** Indent per level of hierarchy, applied by the caller inside its first column. */
export const INDENT_PX = 14;

/** NOMINAL column width per anchored view (see React's COLUMN_PX). */
const COLUMN_PX: Record<GanttAnchoredView, number> = { day: 56, week: 128, month: 44, quarter: 72, year: 80 };
/** Fit sizes its columns to the container; these are the floors per unit. */
const FIT_MIN_COLUMN_PX: Record<GanttColumnUnit, number> = { hour: 40, day: 20, week: 26, month: 30 };
/** A week column of a month drawn in weeks: floor, then ceiling. */
const MONTH_WEEK_PX = { min: 64, max: 180 };
/** The narrowest each anchored view survives at. */
const MIN_COLUMN_PX: Record<GanttAnchoredView, number> = { day: 34, week: 44, month: 20, quarter: 38, year: 30 };
/** Nothing narrower than this is a chart. */
const MIN_AXIS_PX = 280;
/** Half-height of the connector arrowhead, in the axis's pixel space. */
const ARROW_PX = 5;
/** Matches `zen-max-h-[32rem]` on the scroller; seeds the window before measurement. */
const SCROLLER_MAX_PX = 512;

/** Grid cells are focus targets, so they need a ring of their own. Inset. */
const CELL_FOCUS_CLASS =
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring";

const VIEW_LABEL: Record<GanttView, MessageKey> = {
  fit: "scheduleGrid.views.fit",
  day: "scheduleGrid.views.day",
  week: "scheduleGrid.views.week",
  month: "scheduleGrid.views.month",
  quarter: "scheduleGrid.views.quarter",
  year: "scheduleGrid.views.year",
};

/* Fit first: it is the default. */
export const ALL_VIEWS: GanttView[] = ["fit", "day", "week", "month", "quarter", "year"];

/** The minimum the chrome needs to know about a row. */
export interface ScheduleRowShape {
  /** Position in the visible list. This is the row's y coordinate. */
  index: number;
  /** 0 for a root. Drives `aria-level`; the visual indent is the caller's. */
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

/** One column of the frozen pane. Its cell is drawn by the grid's `renderCell`. */
export interface ScheduleColumn<R> {
  key: string;
  /** Heading text, and what a screen reader calls the column. */
  label: string;
  /** Fixed, because a sticky pane cannot be sized by its content. */
  width: number;
  /** Its place in the FULL column set, 1-based (`aria-colindex`). */
  colIndex: number;
  /** Overrides the cell's accessible name, where the content cannot carry it. */
  ariaLabel?: (row: R) => string | undefined;
  /** Extra classes on the cell. */
  className?: string;
  /** Per-row inline style (dash-case keys), for an indent that depends on depth. */
  style?: (row: R) => Record<string, string> | undefined;
}

/** What `renderFooter` is given. */
export interface ScheduleFooterContext {
  columns: PlanningColumn[];
  columnWidths: number[];
  axisWidth: number;
  paneWidth: number;
}

/** Everything the axis resolves to, and what the pane could afford after it. */
export interface ScheduleAxis {
  range: PlanningRange;
  columns: PlanningColumn[];
  columnWidths: number[];
  axisWidth: number;
  paneWidth: number;
  isFit: boolean;
  unit: GanttColumnUnit;
  continuous: boolean;
  clamped: boolean;
  minGapMs: number;
  paneKeys: string[];
}

export interface ScheduleAxisOptions {
  view: GanttView;
  anchor: Date;
  fitRange: PlanningRange | null;
  now: Date;
  calendar?: GanttCalendar;
  hourStep?: number;
  columnWidth?: number;
  paneColumns: readonly { key: string; width: number }[];
  /** The scroller's measured `clientWidth`, or 0 before it has been measured. */
  available: number;
  grouped?: boolean;
  continuous?: boolean;
  plan?: PlanningRange | null;
  monthUnit?: "day" | "week";
}

/**
 * React's `useScheduleAxis`, as one pure function — the caller wraps it in a
 * `computed()`, which is the memo. The pane sheds against what the axis WANTS
 * (its floor), and then a fit axis spends whatever the pane left over.
 */
export function resolveScheduleAxis(options: ScheduleAxisOptions): ScheduleAxis {
  const { view, anchor, fitRange, now, calendar, hourStep, columnWidth, paneColumns, available, grouped, plan } = options;
  const continuous = !!options.continuous && view !== "fit";
  const monthWeeks = options.monthUnit === "week" && view === "month" && !continuous;
  const monthUnit = monthWeeks ? ("week" as const) : undefined;
  const isFit = view === "fit";
  const anchoredView: GanttAnchoredView = isFit ? "month" : view;

  const fitUnit = fitRange ? ganttFitUnit(fitRange.end.getTime() - fitRange.start.getTime()) : null;
  const effectiveHourStep =
    fitUnit === "hour" && hourStep === undefined && fitRange
      ? ganttFitHourStep(fitRange.end.getTime() - fitRange.start.getTime())
      : hourStep;

  const continuousRange = continuous ? ganttContinuousRange(anchoredView, plan ?? null, anchor) : null;
  const range = fitRange ?? continuousRange?.range ?? ganttRange(anchoredView, anchor);

  const columns =
    fitRange && fitUnit
      ? ganttRangeColumns(fitRange, fitUnit, { now, calendar, hourStep: effectiveHourStep, grouped })
      : continuousRange
        ? ganttRangeColumns(continuousRange.range, ganttViewUnit(anchoredView), { now, calendar, hourStep, grouped })
        : ganttColumns(anchoredView, anchor, { now, calendar, hourStep, grouped, monthUnit });

  const floorAxis = continuous
    ? MIN_AXIS_PX
    : columnWidth !== undefined
      ? columns.length * columnWidth
      : fitUnit
        ? columns.length * FIT_MIN_COLUMN_PX[fitUnit]
        : monthWeeks
          ? columns.length * MONTH_WEEK_PX.min
          : columns.length * MIN_COLUMN_PX[anchoredView];
  const ceilingAxis =
    columnWidth !== undefined
      ? columns.length * columnWidth
      : fitUnit
        ? Number.POSITIVE_INFINITY
        : monthWeeks
          ? columns.length * MONTH_WEEK_PX.max
          : columns.length * COLUMN_PX[anchoredView];

  const widths: Record<string, number> = {};
  for (const column of paneColumns) widths[column.key] = column.width;
  const paneKeys = ganttPaneColumns(
    paneColumns.map((c) => c.key),
    widths,
    available,
    Math.max(MIN_AXIS_PX, floorAxis),
  );
  const paneWidth = paneKeys.reduce((sum, key) => sum + (widths[key] ?? 0), 0);

  const naturalContinuous = columns.length * (columnWidth ?? COLUMN_PX[anchoredView]);
  const axisWidth = continuous
    ? available > 0
      ? Math.max(naturalContinuous, available - paneWidth)
      : naturalContinuous
    : available > 0
      ? Math.min(ceilingAxis, Math.max(floorAxis, available - paneWidth))
      : Number.isFinite(ceilingAxis)
        ? ceilingAxis
        : floorAxis;

  /* Per column, from its own duration — NOT axisWidth / columns.length. */
  const columnWidths = ganttColumnWidths(columns, range, axisWidth);
  const minGapMs = axisWidth > 0 ? (range.end.getTime() - range.start.getTime()) / axisWidth : 0;
  const unit: GanttColumnUnit = fitUnit ?? (monthWeeks ? "week" : ganttViewUnit(anchoredView));
  const clamped = continuousRange?.clamped ?? false;
  return { range, columns, columnWidths, axisWidth, paneWidth, isFit, unit, continuous, clamped, minGapMs, paneKeys };
}

/**
 * The scroller's measurements — React's `useScrollerMetrics`. Owned by the
 * caller (it resolves the axis from `width`) and attached by the grid to its
 * scroller. One signal per number, so a vertical scroll re-renders the rows
 * and not the axis. `height` is seeded at the scroller's max height (the first
 * paint mounts a screenful, not only the overscan); `width` at 0, UNMEASURED,
 * which the pane reads as "keep every column".
 */
export class ScrollerMetrics {
  readonly top = signal(0);
  readonly height = signal(SCROLLER_MAX_PX);
  readonly width = signal(0);
  /** Horizontal scroll, LOGICAL (Chrome's RTL scrollLeft is negative). */
  readonly left = signal(0);

  measure(el: HTMLElement): void {
    this.top.set(el.scrollTop);
    this.height.set(el.clientHeight);
    this.width.set(el.clientWidth);
    this.left.set(Math.abs(el.scrollLeft));
  }
}

type Row<R> = R;

@Component({
  selector: "zen-schedule-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Button, Icon],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <div [class]="rootClasses()">
      @if (!hideToolbar()) {
        <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
          @if (!axis().isFit) {
            <button zenButton variant="outline" size="sm" [attr.aria-label]="loc.t('scheduleGrid.previous')" (click)="step(-1)">
              <svg zenIcon name="chevron-left" [size]="14" class="rtl:zen-rotate-180"></svg>
            </button>
            <button zenButton variant="outline" size="sm" (click)="dateChange.emit(now())">{{ loc.t("scheduleGrid.today") }}</button>
            <button zenButton variant="outline" size="sm" [attr.aria-label]="loc.t('scheduleGrid.next')" (click)="step(1)">
              <svg zenIcon name="chevron-right" [size]="14" class="rtl:zen-rotate-180"></svg>
            </button>
          }
          <span dir="auto" class="zen-mx-1 zen-text-sm zen-font-medium zen-text-zen-foreground">{{ rangeLabel() }}</span>
          <div class="zen-ms-auto zen-flex zen-gap-1" role="group" [attr.aria-label]="loc.t('scheduleGrid.view')">
            @for (v of viewList(); track v) {
              <button
                zenButton
                [variant]="view() === v ? 'solid' : 'outline'"
                size="sm"
                [attr.aria-pressed]="view() === v"
                (click)="pickView(v)"
              >{{ loc.t(viewLabel[v]) }}</button>
            }
          </div>
        </div>
      }

      <ng-content select="[legend]" />

      <div
        #scroller
        tabindex="-1"
        (focusin)="hadFocus = true"
        (keydown)="onGridKeyDown($event)"
        [class]="scrollerClasses()"
        [style.max-height]="maxHeight()"
        style="overflow-anchor: none"
      >
        <div
          role="treegrid"
          [style.width.px]="axis().paneWidth + axis().axisWidth"
          [attr.aria-rowcount]="rows().length + 1"
          [attr.aria-colcount]="colCount()"
          [attr.aria-label]="ariaLabel()"
        >
          <div role="row" aria-rowindex="1" [class]="headerRowClasses()" [style.height.px]="headerPx()" style="box-sizing: border-box">
            <div [class]="headerPaneClasses()" [style.width.px]="axis().paneWidth" style="inset-inline-start: 0">
              @for (column of visibleColumns(); track column.key) {
                <div role="columnheader" [attr.aria-colindex]="column.colIndex" [class]="headerCellClass(column)" [style.width.px]="column.width">{{ column.label }}</div>
              }
            </div>
            <div
              role="columnheader"
              [attr.aria-colindex]="timelineColIndex()"
              [attr.aria-label]="loc.t('scheduleGrid.timeline')"
              [class]="headerGroups() ? 'zen-flex zen-flex-col' : 'zen-flex'"
              [style.width.px]="axis().axisWidth"
            >
              @if (headerGroups()) {
                <div aria-hidden="true" data-schedule-groups="" class="zen-flex zen-shrink-0 zen-border-b zen-border-zen-border" [style.height.px]="groupPx" style="box-sizing: border-box">
                  @for (g of groups(); track g.start.getTime()) {
                    <div data-schedule-group="" class="zen-shrink-0 zen-border-e zen-border-zen-border last:zen-border-e-0" [style.width.px]="groupWidth(g)">
                      <span
                        class="zen-sticky zen-inline-block zen-max-w-full zen-truncate zen-px-2 zen-align-top zen-text-xs zen-font-semibold zen-text-zen-foreground"
                        [style.inset-inline-start.px]="axis().paneWidth"
                        [style.line-height.px]="groupPx - 1"
                      >{{ groupLabel(g) }}</span>
                    </div>
                  }
                </div>
                <div data-schedule-axis-row="" class="zen-flex zen-min-h-0 zen-flex-1">
                  <ng-container *ngTemplateOutlet="axisCells" />
                </div>
              } @else {
                <ng-container *ngTemplateOutlet="axisCells" />
              }
            </div>
          </div>

          <div class="zen-relative" [style.height.px]="bodyHeight()">
            @if (rowWindow().paddingTop > 0) {
              <div aria-hidden="true" [style.height.px]="rowWindow().paddingTop"></div>
            }
            @for (row of visibleRows(); track key(row)) {
              <div
                role="row"
                [attr.aria-rowindex]="row.index + 2"
                [attr.aria-level]="row.depth + 1"
                [attr.aria-expanded]="row.hasChildren ? row.expanded : null"
                [class]="rowClasses(row)"
                [style.height.px]="rowHeight()"
                style="box-sizing: border-box"
              >
                <div
                  class="zen-sticky zen-z-20 zen-flex zen-shrink-0 zen-items-center zen-border-e zen-border-zen-border zen-bg-zen-background"
                  [style.width.px]="axis().paneWidth"
                  style="inset-inline-start: 0"
                >
                  @for (column of visibleColumns(); track column.key; let col = $index) {
                    <div
                      role="gridcell"
                      [attr.aria-colindex]="column.colIndex"
                      [attr.data-gantt-cell]="row.index + ':' + col"
                      [attr.tabindex]="row.index === tabRow() && activeCol() === col ? 0 : -1"
                      (focus)="focusCell(row.index, col)"
                      [attr.aria-label]="column.ariaLabel ? (column.ariaLabel(row) ?? null) : null"
                      [class]="paneCellClass(column)"
                      [style]="paneCellStyle(column, row)"
                    >
                      <ng-container *ngTemplateOutlet="renderCell(); context: { $implicit: row, column: column.key }" />
                    </div>
                  }
                </div>
                <div
                  role="gridcell"
                  [attr.aria-colindex]="timelineColIndex()"
                  [attr.data-gantt-cell]="row.index + ':' + visibleColumns().length"
                  [attr.tabindex]="row.index === tabRow() && activeCol() === visibleColumns().length ? 0 : -1"
                  (focus)="focusCell(row.index, visibleColumns().length)"
                  [class]="timelineCellClass"
                  [style.width.px]="axis().axisWidth"
                >
                  <div aria-hidden="true" class="zen-absolute zen-inset-0 zen-flex">
                    @for (cell of axisLayer(); track cell.key) {
                      <div [class]="layerCellClass(cell.column, !!rowClass()?.(row), cell.offset !== undefined)" [style.width.px]="cell.width" [style.inset-inline-start.px]="cell.offset ?? null"></div>
                    }
                  </div>
                  <ng-container *ngTemplateOutlet="renderTrack(); context: { $implicit: row, axisWidth: axis().axisWidth }" />
                </div>
              </div>
            }
            @if (rowWindow().paddingBottom > 0) {
              <div aria-hidden="true" [style.height.px]="rowWindow().paddingBottom"></div>
            }

            @if (marker() !== null) {
              <div
                aria-hidden="true"
                class="zen-pointer-events-none zen-absolute zen-top-0 zen-z-10 zen-w-px zen-bg-zen-error"
                [style.height.px]="bodyHeight()"
                [style.inset-inline-start.px]="axis().paneWidth + (marker()! / 100) * axis().axisWidth"
              ></div>
            }

            @if (connectorPaths().length > 0) {
              <svg
                aria-hidden="true"
                class="zen-pointer-events-none zen-absolute zen-top-0 zen-z-10 rtl:-zen-scale-x-100"
                [attr.width]="axis().axisWidth"
                [attr.height]="bodyHeight()"
                [attr.viewBox]="'0 0 ' + axis().axisWidth + ' ' + bodyHeight()"
                [style.inset-inline-start.px]="axis().paneWidth"
              >
                @for (c of connectorPaths(); track c.id) {
                  <g>
                    <path [attr.d]="c.d" fill="none" [attr.stroke]="c.tone" [attr.stroke-dasharray]="c.dash" [attr.stroke-width]="c.width" />
                    <polygon [attr.points]="c.points" [attr.fill]="c.tone" />
                  </g>
                }
              </svg>
            }
          </div>
        </div>

        @if (renderFooter(); as footer) {
          <div
            class="zen-sticky zen-bottom-0 zen-z-30 zen-flex zen-border-t zen-border-zen-border zen-bg-zen-muted"
            [style.width.px]="axis().paneWidth + axis().axisWidth"
          >
            <ng-container *ngTemplateOutlet="footer; context: { $implicit: footerContext() }" />
          </div>
        }
      </div>

      @if (axisBar()) {
        <div
          aria-hidden="true"
          data-schedule-scrollbar=""
          class="zen-absolute zen-z-40 zen-flex zen-bg-zen-background"
          [style.bottom.px]="bars().edge"
          [style.inset-inline-start.px]="bars().edge"
          [style.inset-inline-end.px]="bars().edge + bars().y"
          [style.height.px]="bars().x"
        >
          <div class="zen-shrink-0 zen-border-e zen-border-zen-border" [style.width.px]="axis().paneWidth" style="box-sizing: border-box"></div>
          <div #axisBarTrack tabindex="-1" (scroll)="copyScroll(axisBarTrack, scrollerEl())" class="zen-min-w-0 zen-flex-1 zen-overflow-x-scroll zen-overflow-y-hidden">
            <div [style.width.px]="axis().axisWidth" style="height: 1px"></div>
          </div>
        </div>
      }
    </div>

    <ng-template #axisCells>
      @if (columnWindow()) {
        <div data-schedule-windowed="" class="zen-relative zen-h-full zen-w-full">
          @for (cell of axisLayer(); track cell.key) {
            <ng-container *ngTemplateOutlet="headerCell; context: { $implicit: cell.column, width: cell.width, offset: cell.offset }" />
          }
        </div>
      } @else {
        @for (cell of axisLayer(); track cell.key) {
          <ng-container *ngTemplateOutlet="headerCell; context: { $implicit: cell.column, width: cell.width }" />
        }
      }
    </ng-template>

    <ng-template #headerCell let-column let-width="width" let-offset="offset">
      <div [class]="headerAxisCellClass(column, offset !== undefined)" [style.width.px]="width" [style.inset-inline-start.px]="offset ?? null">
        <span class="zen-text-xs zen-font-medium zen-text-zen-foreground">{{ column.label }}</span>
        @if (column.sublabel) {
          <span class="zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">{{ column.sublabel }}</span>
        }
      </div>
    </ng-template>
  `,
})
export class ScheduleGrid<R extends ScheduleRowShape> {
  readonly rows = input.required<R[]>();
  /** Stable across renders: the row's identity for `@for`. */
  readonly rowId = input.required<(row: R) => string>();
  /** The pane's columns, in PREFERENCE order (the last is shed first). */
  readonly columns = input.required<ScheduleColumn<R>[]>();
  /** How many columns the table has in total, including the timeline. */
  readonly colCount = input.required<number>();
  /** `aria-colindex` for the timeline column. */
  readonly timelineColIndex = input.required<number>();
  /** A pane cell: given the row and the column's key. */
  readonly renderCell = input.required<TemplateRef<{ $implicit: R; column: string }>>();
  /** What goes on the axis for this row — one bar, or a whole sequence. */
  readonly renderTrack = input.required<TemplateRef<{ $implicit: R; axisWidth: number }>>();
  readonly rowHeight = input(ROW_PX);
  /** Classes for one row (the whole strip: pane and timeline). */
  readonly rowClass = input<(row: R) => string | undefined>();
  /** The scroller's maximum height (px, or any CSS length). Default 32rem. */
  readonly maxBodyHeight = input<number | string>();
  /** Classes for the header row and its frozen pane, applied after their own. */
  readonly headerClass = input<string>();
  readonly headerGroups = input(false, { transform: booleanAttribute });
  /** A strip under the rows, aligned to the axis and stuck to the bottom. */
  readonly renderFooter = input<TemplateRef<{ $implicit: ScheduleFooterContext }>>();

  readonly view = input.required<GanttView>();
  readonly anchor = input.required<Date>();
  readonly now = input.required<Date>();
  readonly connectors = input<GanttConnector[]>();
  /** Which connectors are drawn as a problem rather than as a fact. */
  readonly connectorAccent = input<(connector: GanttConnector) => boolean>();
  /** The caller's colour and dash for one arrow. */
  readonly connectorStyle = input<(connector: GanttConnector) => GanttDependencyStyle | undefined>();

  readonly views = input<GanttView[]>();
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  readonly viewChange = output<GanttView>();
  readonly dateChange = output<Date>();
  // React's ScheduleGrid `onToggle`. A native `toggle` event (details/popover)
  // does not bubble and nothing inside the grid fires one.
  // eslint-disable-next-line @angular-eslint/no-output-native
  readonly toggle = output<R>();
  readonly activate = output<R>();

  readonly ariaLabel = input.required<string>();
  readonly userClass = input<string>("", { alias: "class" });

  /** Owned by the caller, which resolves the axis from the scroller's width. */
  readonly axis = input.required<ScheduleAxis>();
  readonly metrics = input.required<ScrollerMetrics>();

  protected readonly loc = injectLocale();
  protected readonly viewLabel = VIEW_LABEL;
  protected readonly groupPx = GROUP_PX;
  protected readonly timelineCellClass = cn("zen-relative zen-shrink-0", CELL_FOCUS_CLASS);

  private readonly scroller = viewChild.required<ElementRef<HTMLDivElement>>("scroller");
  private readonly axisBarTrack = viewChild<ElementRef<HTMLDivElement>>("axisBarTrack");
  protected scrollerEl(): HTMLDivElement {
    return this.scroller().nativeElement;
  }

  protected readonly rootClasses = computed(() => cn("zen-relative zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));
  protected readonly scrollerClasses = computed(() =>
    cn(
      "zen-relative zen-overflow-auto zen-rounded-zen-md zen-border zen-border-zen-border focus-visible:zen-outline-none",
      this.maxBodyHeight() === undefined && "zen-max-h-[32rem]",
    ),
  );
  protected readonly maxHeight = computed(() => {
    const m = this.maxBodyHeight();
    return m === undefined ? null : typeof m === "number" ? `${m}px` : m;
  });
  protected readonly headerRowClasses = computed(() =>
    cn("zen-sticky zen-top-0 zen-z-30 zen-flex zen-border-b zen-border-zen-border zen-bg-zen-muted", this.headerClass()),
  );
  protected readonly headerPaneClasses = computed(() =>
    cn(
      "zen-sticky zen-z-40 zen-flex zen-shrink-0 zen-items-center zen-border-e zen-border-zen-border zen-bg-zen-muted zen-text-xs zen-font-semibold zen-text-zen-muted-fg",
      this.headerClass(),
    ),
  );

  /** The header's height, read by everything that has to clear it. */
  protected readonly headerPx = computed(() => HEADER_PX + (this.headerGroups() ? GROUP_PX : 0));
  protected readonly groups = computed(() => (this.headerGroups() ? ganttHeaderGroups(this.axis().columns, this.axis().unit) : []));
  protected groupWidth(g: GanttHeaderGroup): number {
    return this.axis()
      .columnWidths.slice(g.firstColumn, g.firstColumn + g.columnCount)
      .reduce((a, b) => a + b, 0);
  }
  /** "July 2026" where it fits, "Jul" where it does not (estimated, ~7px a character). */
  protected groupLabel(g: GanttHeaderGroup): string {
    return this.groupWidth(g) >= g.label.length * 7 + 16 ? g.label : g.shortLabel;
  }

  /** The axis viewport, past the frozen pane. */
  private readonly viewportPx = computed(() => Math.max(0, this.metrics().width() - this.axis().paneWidth));
  /** A continuous axis draws only the columns near the viewport. */
  protected readonly columnWindow = computed(() => {
    const axis = this.axis();
    if (!axis.continuous) return null;
    const viewport = this.viewportPx();
    return ganttColumnWindow(axis.columnWidths, this.metrics().left(), viewport, Math.max(viewport, 400));
  });
  /** The column layer behind each row's track: every column, or the window. */
  protected readonly axisLayer = computed(() => {
    const { columns, columnWidths } = this.axis();
    const w = this.columnWindow();
    const out: { key: number; column: PlanningColumn; width: number; offset?: number }[] = [];
    if (w) {
      w.offsets.forEach((offset, k) => {
        const i = w.first + k;
        out.push({ key: columns[i].start.getTime(), column: columns[i], width: columnWidths[i], offset });
      });
    } else {
      columns.forEach((column, i) => out.push({ key: column.start.getTime(), column, width: columnWidths[i] }));
    }
    return out;
  });

  protected headerAxisCellClass(column: PlanningColumn, positioned: boolean): string {
    return cn(
      "zen-flex zen-shrink-0 zen-flex-col zen-items-center zen-justify-center zen-overflow-hidden zen-border-e zen-border-zen-border last:zen-border-e-0",
      positioned && "zen-absolute zen-inset-y-0",
      column.nonWorking && "zen-bg-zen-muted",
      column.today && "zen-bg-zen-primary-soft",
    );
  }
  /** Shading turns translucent on a row the caller tinted, so the band shows through. */
  protected layerCellClass(column: PlanningColumn, tinted: boolean, positioned: boolean): string {
    return cn(
      "zen-shrink-0 zen-border-e zen-border-zen-border last:zen-border-e-0",
      positioned && "zen-absolute zen-inset-y-0",
      column.nonWorking &&
        (tinted ? "zen-bg-[color-mix(in_srgb,var(--zen-color-muted)_40%,transparent)]" : "zen-bg-zen-muted"),
      column.today &&
        (tinted ? "zen-bg-[color-mix(in_srgb,var(--zen-color-primary-soft)_40%,transparent)]" : "zen-bg-zen-primary-soft"),
    );
  }

  private readonly anchoredView = computed<GanttAnchoredView>(() => {
    const v = this.view();
    return v === "fit" ? "month" : v;
  });
  /** The instant under the middle of the visible axis. What the title names. */
  private readonly centreTime = computed(() => {
    const axis = this.axis();
    return new Date(axis.range.start.getTime() + (this.metrics().left() + this.viewportPx() / 2) * axis.minGapMs);
  });
  protected readonly rangeLabel = computed(() => {
    const axis = this.axis();
    if (axis.isFit) return ganttSpanLabel(axis.range);
    return ganttRangeLabel(this.anchoredView(), axis.continuous ? this.centreTime() : this.anchor());
  });
  protected readonly viewList = computed(() => this.views() ?? ALL_VIEWS);

  protected step(delta: number): void {
    /* Continuous: a period back from what is ON SCREEN, not from the anchor. */
    const from = this.axis().continuous ? this.centreTime() : this.anchor();
    this.dateChange.emit(shiftGanttAnchor(this.anchoredView(), from, delta));
  }
  protected pickView(v: GanttView): void {
    /* A continuous zoom change re-anchors to the middle of the screen first. */
    if (this.axis().continuous && v !== "fit") this.dateChange.emit(this.centreTime());
    this.viewChange.emit(v);
  }

  protected readonly marker = computed(() => nowPct(this.axis().range, this.now()));
  protected readonly bodyHeight = computed(() => this.rows().length * this.rowHeight());

  protected readonly visibleColumns = computed(() => {
    const columns = this.columns();
    return this.axis()
      .paneKeys.map((key) => columns.find((c) => c.key === key))
      .filter((c): c is ScheduleColumn<R> => !!c);
  });
  private readonly cellCount = computed(() => this.visibleColumns().length + 1);

  /** Which rows actually go in the DOM. Always on: no threshold. */
  protected readonly rowWindow = computed(() =>
    ganttRowWindow(this.rows().length, this.rowHeight(), this.metrics().top(), this.metrics().height()),
  );
  protected readonly visibleRows = computed(() => {
    const w = this.rowWindow();
    return this.rows().slice(w.startIndex, w.endIndex);
  });
  protected key(row: R): string {
    return this.rowId()(row);
  }

  protected rowClasses(row: Row<R>): string {
    return cn(
      "zen-flex zen-border-b zen-border-zen-border last:zen-border-b-0",
      /* The pane redraws the row's bottom rule one pixel below its own box, at
         its own stacking level, so nothing drawn over the axis at that height
         shows through as it scrolls under the pane. */
      "[&:not(:last-child)>div:first-child]:zen-shadow-[0_1px_0_0_var(--zen-color-border)]",
      this.rowClass()?.(row),
    );
  }
  protected headerCellClass(column: ScheduleColumn<R>): string {
    return cn("zen-truncate", column.className ?? "zen-px-2");
  }
  protected paneCellClass(column: ScheduleColumn<R>): string {
    return cn("zen-flex zen-items-center", column.className ?? "zen-px-2", CELL_FOCUS_CLASS);
  }
  protected paneCellStyle(column: ScheduleColumn<R>, row: R): Record<string, string> {
    return { width: `${column.width}px`, ...column.style?.(row) };
  }

  /** The connector routes, styled; drawn whole rather than windowed. */
  protected readonly connectorPaths = computed(() => {
    const connectors = this.connectors() ?? [];
    const accent = this.connectorAccent();
    const style = this.connectorStyle();
    return connectors.map((connector) => {
      const accented = accent?.(connector) ?? false;
      const styled = style?.(connector);
      /* A broken link stays red whatever its kind; its dash survives. */
      const tone = accented ? "var(--zen-color-error)" : (styled?.color ?? "var(--zen-color-muted-fg)");
      const { x, y, dir } = connector.arrow;
      return {
        id: connector.id,
        d: connector.d,
        tone,
        dash: styled?.dash ?? null,
        width: accented ? 2.25 : 1.5,
        points: [`${x},${y}`, `${x - dir * ARROW_PX * 1.6},${y - ARROW_PX}`, `${x - dir * ARROW_PX * 1.6},${y + ARROW_PX}`].join(" "),
      };
    });
  });

  protected readonly footerContext = computed<ScheduleFooterContext>(() => {
    const { columns, columnWidths, axisWidth, paneWidth } = this.axis();
    return { columns, columnWidths, axisWidth, paneWidth };
  });

  /* ---- the sideways scrollbar, kept to the axis ----
     A second scrollbar laid exactly over the native one: blank under the pane,
     a real scrollbar under the axis whose content is the axis' width. */
  protected readonly bars = signal({ x: 0, y: 0, edge: 0 }, { equal: (a, b) => a.x === b.x && a.y === b.y && a.edge === b.edge });
  protected readonly axisBar = computed(() => this.bars().x > 0 && this.axis().paneWidth > 0 && this.viewportPx() > 0);
  /** Compared before it is written: an equal write fires no scroll event. */
  protected copyScroll(from: HTMLElement | null | undefined, to: HTMLElement | null | undefined): void {
    if (from && to && Math.abs(to.scrollLeft - from.scrollLeft) >= 1) to.scrollLeft = from.scrollLeft;
  }

  /* ------------------------------------------------------------------ *
   * Keyboard: one tab stop, APG grid navigation inside.
   * ------------------------------------------------------------------ */
  private readonly active = signal({ row: 0, col: 0 }, { equal: (a, b) => a.row === b.row && a.col === b.col });
  private readonly activeRow = computed(() =>
    Math.min(Math.max(this.active().row, 0), Math.max(this.rows().length - 1, 0)),
  );
  protected readonly activeCol = computed(() => Math.min(Math.max(this.active().col, 0), this.cellCount() - 1));
  /** The tab stop follows the VIEWPORT when the active row has scrolled out of the window. */
  protected readonly tabRow = computed(() => {
    const w = this.rowWindow();
    return Math.min(Math.max(this.activeRow(), w.startIndex), Math.max(w.endIndex - 1, 0));
  });
  /** Set when WE move focus, so the render hook knows a mount from a scroll-away. */
  private pendingFocus: { row: number; col: number } | null = null;
  /** Whether focus has ever been inside the chart — recorded from the event. */
  protected hadFocus = false;
  private lastWindow = "";
  private scrolledFor = "";

  protected focusCell(row: number, col: number): void {
    this.active.set({ row, col });
  }

  /* The scroller opts out of scroll anchoring (`overflow-anchor: none`): React
     re-renders the row window in the same task as the scrollTop write, but a
     zoneless render lands a frame later, after a layout in which Chrome picks
     an anchor among the OLD rows — and when the spacers change it "corrects"
     scrollTop back toward that anchor, undoing a Ctrl+End by ~650px. */
  private scrollRowIntoView(rowIndex: number): void {
    const el = this.scrollerEl();
    const headerPx = this.headerPx();
    const rowHeight = this.rowHeight();
    /* The header is sticky and covers the top headerPx of the viewport. */
    const rowTop = headerPx + rowIndex * rowHeight;
    const upper = rowTop - headerPx;
    const lower = rowTop + rowHeight - el.clientHeight;
    const next = Math.max(0, Math.min(Math.max(el.scrollTop, lower), upper));
    if (next === el.scrollTop) return;
    el.scrollTop = next;
    /* Pushed in this tick rather than waiting for the scroll event's frame: the
       row has to be in the window on THIS render, or the hook that focuses it
       finds nothing. */
    this.metrics().top.set(next);
  }

  private moveTo(row: number, col: number): void {
    this.active.set({ row, col });
    this.pendingFocus = { row, col };
    this.scrollRowIntoView(row);
    /* React flushes a keydown's render synchronously and its layout effect
       focuses the cell before the next key arrives; a zoneless render lands a
       frame later. So a cell that is ALREADY mounted is focused now, and only a
       row that has to be windowed in waits for the render. */
    this.flushPendingFocus(this.scrollerEl());
  }

  protected onGridKeyDown(event: KeyboardEvent): void {
    if (event.altKey || event.metaKey) return;
    const el = this.scrollerEl();
    /* Arrow keys follow the VISUAL direction. */
    const rtl = getComputedStyle(el).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    const page = Math.max(1, Math.floor((this.metrics().height() - this.headerPx()) / this.rowHeight()));
    const rows = this.rows();
    const last = rows.length - 1;
    const activeRow = this.activeRow();
    const activeCol = this.activeCol();
    const cellCount = this.cellCount();
    const row = rows[activeRow];

    let nextRow = activeRow;
    let nextCol = activeCol;
    switch (event.key) {
      case "ArrowDown":
        nextRow = Math.min(last, activeRow + 1);
        break;
      case "ArrowUp":
        nextRow = Math.max(0, activeRow - 1);
        break;
      case forward:
        /* On the first column, forward EXPANDS a closed parent. */
        if (activeCol === 0 && row?.hasChildren && !row.expanded) {
          event.preventDefault();
          this.toggle.emit(row);
          return;
        }
        nextCol = Math.min(cellCount - 1, activeCol + 1);
        break;
      case backward:
        if (activeCol === 0 && row?.hasChildren && row.expanded) {
          event.preventDefault();
          this.toggle.emit(row);
          return;
        }
        nextCol = Math.max(0, activeCol - 1);
        break;
      case "Home":
        nextCol = 0;
        if (event.ctrlKey) nextRow = 0;
        break;
      case "End":
        nextCol = cellCount - 1;
        if (event.ctrlKey) nextRow = last;
        break;
      case "PageDown":
        nextRow = Math.min(last, activeRow + page);
        break;
      case "PageUp":
        nextRow = Math.max(0, activeRow - page);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (row) this.activate.emit(row);
        return;
      default:
        return;
    }
    /* Swallowed even at an edge, or ArrowDown on the last row scrolls the PAGE. */
    event.preventDefault();
    if (nextRow === activeRow && nextCol === activeCol) return;
    this.moveTo(nextRow, nextCol);
  }

  constructor() {
    const destroyRef = inject(DestroyRef);

    /* Scroll and resize: read once per frame. The axis scrollbar follows the
       scroller at once — a copy, not a render. */
    afterNextRender(() => {
      const el = this.scrollerEl();
      let frame = 0;
      const read = () => {
        frame = 0;
        this.metrics().measure(el);
      };
      const onScroll = () => {
        if (this.axisBar()) this.copyScroll(el, this.axisBarTrack()?.nativeElement);
        if (frame === 0) frame = requestAnimationFrame(read);
      };
      const onResize = () => {
        if (frame === 0) frame = requestAnimationFrame(read);
      };
      el.addEventListener("scroll", onScroll, { passive: true });
      const observer = new ResizeObserver(onResize);
      observer.observe(el);
      destroyRef.onDestroy(() => {
        if (frame !== 0) cancelAnimationFrame(frame);
        el.removeEventListener("scroll", onScroll);
        observer.disconnect();
      });
    });

    /* After every render, as React's layout effects after every commit:
       - re-measure (a vertical scrollbar appearing drops clientWidth, and the
         fit axis is sized from clientWidth; signals bail when nothing changed);
       - measure the native scrollbar's thickness;
       - land a pending keyboard move on its cell once the row is mounted;
       - rescue focus that fell to <body> because its row unmounted. */
    afterEveryRender(() => {
      const el = this.scroller()?.nativeElement;
      if (!el) return;
      this.metrics().measure(el);
      const edge = el.clientTop;
      this.bars.set({
        x: Math.max(0, el.offsetHeight - el.clientHeight - edge * 2),
        y: Math.max(0, el.offsetWidth - el.clientWidth - edge * 2),
        edge,
      });
      if (this.axisBar()) this.copyScroll(el, this.axisBarTrack()?.nativeElement);
      this.flushPendingFocus(el);
      this.rescueFocus(el);
    });

    /* A continuous axis brings the anchor's period to the inline start whenever
       the anchor, the view or the range changes — keyed, so the user's own
       scrolling is never fought. Waits for the first measurement. */
    const measured = computed(() => this.metrics().width() > 0);
    const scrollKey = computed(() => {
      const range = this.axis().range;
      return `${this.view()}|${this.anchor().getTime()}|${range.start.getTime()}|${range.end.getTime()}`;
    });
    effect((onCleanup) => {
      const key = scrollKey();
      if (!measured()) return;
      untracked(() => {
        const axis = this.axis();
        if (!axis.continuous || this.scrolledFor === key) return;
        this.scrolledFor = key;
        const start = ganttRange(this.anchoredView(), this.anchor()).start;
        const target = axis.minGapMs > 0 ? (start.getTime() - axis.range.start.getTime()) / axis.minGapMs : 0;
        const frame = requestAnimationFrame(() => {
          const el = this.scrollerEl();
          const x = Math.max(0, target);
          el.scrollLeft = getComputedStyle(el).direction === "rtl" ? -x : x;
        });
        onCleanup(() => cancelAnimationFrame(frame));
      });
    });
  }

  private flushPendingFocus(el: HTMLElement): void {
    const pending = this.pendingFocus;
    if (!pending) return;
    const cell = el.querySelector<HTMLElement>(`[data-gantt-cell="${pending.row}:${pending.col}"]`);
    // Not mounted yet — stay pending; the next render will find it.
    if (!cell) return;
    this.pendingFocus = null;
    this.hadFocus = true;
    /* preventScroll, then adjusted by hand: the browser would drag the whole
       axis-wide timeline cell into view. */
    cell.focus({ preventScroll: true });
    /* Sideways, from rects, so RTL needs no special case. The bar, not the cell. */
    const bar = cell.querySelector<HTMLElement>("[data-gantt-bar]");
    if (!bar) return;
    const paneWidth = this.axis().paneWidth;
    const box = bar.getBoundingClientRect();
    const viewport = el.getBoundingClientRect();
    const rtl = getComputedStyle(el).direction === "rtl";
    const minX = rtl ? viewport.left : viewport.left + paneWidth;
    const maxX = rtl ? viewport.right - paneWidth : viewport.right;
    if (box.left < minX) el.scrollLeft -= minX - box.left;
    else if (box.right > maxX) el.scrollLeft += Math.min(box.right - maxX, box.left - minX);
  }

  /** Focus rescue: a focused cell scrolled out of the window unmounts, and the
   *  browser drops focus to <body>. Put it on the scroller instead — still in
   *  the chart, and Tab continues into the cell the tab stop moved to. */
  private rescueFocus(el: HTMLElement): void {
    const w = this.rowWindow();
    const windowKey = `${w.startIndex}:${w.endIndex}`;
    if (windowKey === this.lastWindow) return;
    this.lastWindow = windowKey;
    if (this.pendingFocus) return;
    if (el.contains(document.activeElement)) return;
    if (this.hadFocus && document.activeElement === document.body) {
      el.focus({ preventScroll: true });
      return;
    }
    this.hadFocus = false;
  }
}

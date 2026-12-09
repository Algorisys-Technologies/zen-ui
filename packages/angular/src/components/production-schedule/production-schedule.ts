import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  ganttConnectors,
  ganttFitRange,
  type GanttBarAnchor,
  type GanttCalendar,
  type GanttConnector,
  type GanttDependency,
  type GanttDependencyStyle,
  type GanttTaskStatus,
  type GanttView,
} from "@algorisys/zen-ui-core/gantt";
import { placeAppointment, type PlanningColumn } from "@algorisys/zen-ui-core/planning";
import {
  flattenProductionResources,
  productionLateMs,
  productionLoad,
  productionSequenceConflicts,
  type ProductionLoadBucket,
  type ProductionOperationNode,
  type ProductionPlacement,
  type ProductionResourceNode,
  type ProductionRow,
  type ProductionSetupMatrix,
} from "@algorisys/zen-ui-core/production";
import {
  PRODUCTION_DRAG_TYPE,
  productionReschedule,
  snapToMinutes,
  type ProductionMove,
  type ProductionProposal,
} from "@algorisys/zen-ui-core/reschedule";
import { productionCriticalPath, type ProductionFloat } from "@algorisys/zen-ui-core/critical-path";
import { laneBarPx, scheduleRowPx, type Density } from "@algorisys/zen-ui-core/density";
import { durationMessage } from "@algorisys/zen-ui-core/state-timeline";
import { Badge } from "../badge/badge";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "../empty-state/empty-state";
import { Icon } from "../icon/icon";
import { Skeleton } from "../skeleton/skeleton";
import { TooltipProvider } from "../tooltip/tooltip";
import { injectLocale, type MessageKey } from "../locale/locale";
import { isListened } from "../../lib/listened";
import {
  INDENT_PX,
  ScheduleGrid,
  ScrollerMetrics,
  resolveScheduleAxis,
  type ScheduleColumn,
  type ScheduleFooterContext,
} from "../gantt/schedule-grid";

/**
 * ProductionSchedule — the Angular port of React's shop-floor schedule: which
 * machine runs which operation, when, and whether the plan fits.
 *
 *   <zen-production-schedule [resources]="cells" [operations]="jobs" />
 *
 * Rows are RESOURCES (lines, work centres, machines) and each row's bars are
 * the operations booked on it, packed into lanes where they overlap. The axis,
 * the frozen pane, windowing, connectors and the treegrid keyboard model are
 * ScheduleGrid (../gantt/schedule-grid), shared with Gantt; what is here is the
 * production meaning — lanes, capacity, changeover hatches, the load strip,
 * lateness, critical path, and the opt-in reschedule gesture. Every date is
 * derived in core (/production, /reschedule, /critical-path).
 *
 * It does NOT mutate: `(reschedule)` hands you a `ProductionProposal` from a
 * drag or Alt+Arrow; you accept it by passing new `operations` back. Bars are
 * movable only while `(reschedule)` is bound, and drop targets for a backlog
 * exist only while `(place)` is bound.
 *
 * Angular shape (PORTING.md): `[(view)]`, `[(date)]`, `[(expanded)]`;
 * `(operationClick)` emits `{ operation, row }`; React's `rowClassName` /
 * `barClassName` / `headerClassName` are `rowClass` / `barClass` /
 * `headerClass`; `emptyState` is projected (`<div emptyState>…</div>`).
 */

export interface ProductionResource extends ProductionResourceNode {
  name: string;
  /** Second line under the name — a cost centre, a line, a shift pattern. */
  subtitle?: string;
  children?: ProductionResource[];
}

export interface ProductionOperation extends ProductionOperationNode {
  name: string;
  /** The order it belongs to, shown in the bar's tooltip. */
  order?: string;
  statusLabel?: string;
}

export type ProductionPaneColumn = "resource" | "jobs" | "capacity" | "load" | "float";

type Row = ProductionRow<ProductionResource, ProductionOperation>;
type Placement = ProductionPlacement<ProductionOperation>;
type Maybe<T> = T | undefined | false | null;
type Style = Record<string, string>;

const PANE_PX: Record<ProductionPaneColumn, number> = { resource: 180, jobs: 60, capacity: 72, load: 84, float: 84 };
const PANE_LABEL: Record<ProductionPaneColumn, MessageKey> = {
  resource: "productionSchedule.column.resource",
  jobs: "productionSchedule.column.jobs",
  capacity: "productionSchedule.column.capacity",
  load: "productionSchedule.load",
  float: "productionSchedule.column.float",
};
const COL_INDEX: Record<ProductionPaneColumn | "timeline", number> = {
  resource: 1,
  jobs: 2,
  capacity: 3,
  load: 4,
  float: 5,
  timeline: 6,
};
const DEFAULT_PANE: ProductionPaneColumn[] = ["resource", "jobs", "capacity", "load"];
const LANE_GAP_PX = 4;
const LANE_PAD_PX = 14;
const FOOTER_PX = 40;
/** Below this, a pointer gesture is a click; above, a drag. */
const DRAG_THRESHOLD_PX = 3;

const BAR_CLASS: Record<GanttTaskStatus, string> = {
  "not-started": "zen-bg-zen-muted zen-border-zen-border",
  "on-track": "zen-bg-zen-info-soft zen-border-zen-info",
  delayed: "zen-bg-zen-error-soft zen-border-zen-error",
  complete: "zen-bg-zen-success-soft zen-border-zen-success",
};
const FILL_CLASS: Record<GanttTaskStatus, string> = {
  "not-started": "zen-bg-zen-neutral",
  "on-track": "zen-bg-zen-info",
  delayed: "zen-bg-zen-error",
  complete: "zen-bg-zen-success",
};
const HATCH = "repeating-linear-gradient(45deg, var(--zen-color-muted-fg) 0 2px, transparent 2px 5px)";

const parentIds = (resources: ProductionResource[]): string[] => {
  const out: string[] = [];
  const walk = (list: ProductionResource[]) => {
    for (const resource of list) {
      if (resource.children && resource.children.length > 0) {
        out.push(resource.id);
        walk(resource.children);
      }
    }
  };
  walk(resources);
  return out;
};

const formatTime = (d: Date): string =>
  `${d.getDate()} ${d.toLocaleString(undefined, { month: "short" })} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const formatFloat = (minutes: number): string => {
  const sign = minutes < 0 ? "-" : "";
  const total = Math.abs(minutes);
  if (total === 0) return "0";
  if (total < 60) return `${sign}${total}m`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest === 0 ? `${sign}${hours}h` : `${sign}${hours}h ${rest}m`;
};

@Component({
  selector: "zen-production-schedule",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ScheduleGrid,
    TooltipProvider,
    Badge,
    Icon,
    Skeleton,
    EmptyState,
    EmptyStateIcon,
    EmptyStateTitle,
    EmptyStateDescription,
    forwardRef(() => ProductionTrack),
  ],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @if (loading()) {
      <div [class]="loadingClasses()" role="status" [attr.aria-label]="loc.t('productionSchedule.loadingProductionSchedule')">
        @for (i of loadingIndices(); track i) {
          <div class="zen-flex zen-items-center zen-gap-3">
            <zen-skeleton class="zen-h-4" [style.width.px]="nameSkeleton - (i % 3) * indent" />
            <zen-skeleton class="zen-h-4 zen-w-12" />
            <zen-skeleton class="zen-h-4" [style.margin-inline-start.%]="(i * 29) % 40" [style.width.%]="12 + ((i * 7) % 18)" />
            <zen-skeleton class="zen-h-4" [style.width.%]="10 + ((i * 11) % 20)" />
          </div>
        }
      </div>
    } @else if (rows().length === 0) {
      <div [class]="emptyClasses()">
        <ng-content select="[emptyState]">
          <zen-empty-state bordered>
            <zen-empty-state-icon><svg zenIcon name="cog" [size]="22"></svg></zen-empty-state-icon>
            <h3 zenEmptyStateTitle>{{ loc.t("productionSchedule.noResources") }}</h3>
            <p zenEmptyStateDescription>{{ loc.t("productionSchedule.addAWorkCentreAnd") }}</p>
          </zen-empty-state>
        </ng-content>
      </div>
    } @else {
      <zen-tooltip-provider [delayDuration]="200">
        <zen-schedule-grid
          [rows]="rows()"
          [rowId]="rowId"
          [columns]="paneColumns()"
          [colCount]="6"
          [timelineColIndex]="timelineCol"
          [renderCell]="cell"
          [renderTrack]="track"
          [rowHeight]="effectiveRowHeight()"
          [rowClass]="gridRowClass()"
          [maxBodyHeight]="maxBodyHeight()"
          [headerClass]="headerClass()"
          [headerGroups]="effectiveHeaderGroups()"
          [renderFooter]="totalLoad() ? footer : undefined"
          [view]="currentView()"
          [anchor]="anchor()"
          [now]="nowDate()"
          [connectors]="connectors()"
          [connectorAccent]="connectorAccent()"
          [connectorStyle]="connectorStyle()"
          [views]="views()"
          [hideToolbar]="hideToolbar()"
          [ariaLabel]="loc.t('productionSchedule.productionSchedule')"
          [class]="userClass()"
          [axis]="axis()"
          [metrics]="metrics"
          (viewChange)="setView($event)"
          (dateChange)="setDate($event)"
          (toggle)="toggleRow($event.resource.id)"
          (activate)="activateRow($event)"
        />
      </zen-tooltip-provider>
    }

    <ng-template #cell let-row let-column="column">
      @switch (column) {
        @case ("resource") {
          @if (row.hasChildren) {
            <button
              type="button"
              tabindex="-1"
              (click)="toggleRow(row.resource.id)"
              [attr.aria-label]="loc.t(row.expanded ? 'productionSchedule.collapseResource' : 'productionSchedule.expandResource', { name: row.resource.name })"
              class="zen-flex zen-h-5 zen-w-5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-text-zen-muted-fg hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
            >
              <svg zenIcon [name]="row.expanded ? 'chevron-down' : 'chevron-right'" [size]="14" [class]="row.expanded ? '' : 'rtl:zen-rotate-180'"></svg>
            </button>
          } @else {
            <span aria-hidden="true" class="zen-h-5 zen-w-5 zen-shrink-0"></span>
          }
          <span class="zen-min-w-0">
            <span [class]="nameClass(row)" [attr.title]="row.resource.name">{{ row.resource.name }}</span>
            @if (row.resource.subtitle) {
              <span class="zen-block zen-truncate zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">{{ row.resource.subtitle }}</span>
            }
          </span>
          @if (row.overloaded) {
            <svg zenIcon name="warn" [size]="13" class="zen-ms-auto zen-shrink-0 zen-text-zen-error" [title]="loc.t('productionSchedule.overCapacity')"></svg>
          }
        }
        @case ("jobs") {
          <span class="zen-text-sm zen-text-zen-muted-fg">{{ row.subtree.length === 0 ? "—" : row.subtree.length }}@if (row.overflow > 0) {<span class="zen-ms-1 zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-error">+{{ row.overflow }}</span>}</span>
        }
        @case ("capacity") {
          <span class="zen-flex zen-items-center zen-gap-1 zen-text-sm zen-text-zen-muted-fg"><span dir="ltr">×{{ row.capacity }}</span></span>
        }
        @case ("float") {
          @if (floatOf(row); as f) {
            <span zenBadge dir="ltr" variant="soft" [color]="f.color" [attr.title]="f.title">{{ f.text }}</span>
          } @else {
            <span class="zen-text-sm zen-text-zen-muted-fg">—</span>
          }
        }
        @default {
          @if (loadOf(row); as l) {
            <span zenBadge dir="ltr" variant="soft" [color]="l.color">{{ l.text }}</span>
          } @else {
            <span class="zen-text-sm zen-text-zen-muted-fg">—</span>
          }
        }
      }
    </ng-template>

    <ng-template #track let-row>
      <zen-production-track [row]="row" />
    </ng-template>

    <ng-template #footer let-ctx>
      <div
        class="zen-sticky zen-z-40 zen-flex zen-shrink-0 zen-items-center zen-border-e zen-border-zen-border zen-bg-zen-muted zen-px-3 zen-text-xs zen-font-semibold zen-text-zen-muted-fg"
        [style.width.px]="ctx.paneWidth"
        [style.height.px]="footerPx"
        style="inset-inline-start: 0"
      >{{ loc.t("productionSchedule.load") }}</div>
      <div class="zen-flex" [style.width.px]="ctx.axisWidth" [style.height.px]="footerPx">
        @for (b of loadStrip(ctx); track b.key) {
          <div [class]="b.class" [style.width.px]="b.width" [attr.title]="b.title">
            <span aria-hidden="true" [class]="b.barClass" [style.height.%]="b.height"></span>
            @if (b.over > 0) {
              <span aria-hidden="true" class="zen-absolute zen-start-0 zen-end-0 zen-top-0 zen-bg-zen-error" [style.height.%]="b.over"></span>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class ProductionSchedule implements OnInit {
  readonly resources = input.required<ProductionResource[]>();
  readonly operations = input.required<ProductionOperation[]>();
  /** Links between operations — usually the steps of one routing. */
  readonly dependencies = input<GanttDependency[]>();
  readonly showDependencies = input(true, { transform: booleanAttribute });
  readonly dependencyStyle = input<(dependency: GanttDependency) => GanttDependencyStyle | undefined>();

  /** The plant's working time. A resource's own `calendar` overrides it. */
  readonly calendar = input<GanttCalendar>();
  readonly hourStep = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Sequence-dependent changeover minutes, by product family. */
  readonly setupMatrix = input<ProductionSetupMatrix>();

  readonly defaultView = input<GanttView>();
  /** Two-way: `[(view)]`. */
  readonly view = model<GanttView | undefined>(undefined);
  readonly views = input<GanttView[]>();

  readonly defaultDate = input<Date>();
  /** Two-way: `[(date)]`. */
  readonly date = model<Date | undefined>(undefined);

  /** Ids of the open resources. Two-way: `[(expanded)]`. */
  readonly expanded = model<string[] | undefined>(undefined);
  readonly defaultExpanded = input<string[]>();

  /** React's `onOperationClick(operation, row)`, as one object. */
  readonly operationClick = output<{ operation: ProductionOperation; row: ProductionRow<ProductionResource, ProductionOperation> }>();
  /** A drag or an Alt+Arrow proposes a move. Bound = bars are movable. */
  readonly reschedule = output<ProductionProposal>();
  /** Which operations may move. Default: every one, while `(reschedule)` is bound. */
  readonly canReschedule = input<(operation: ProductionOperation) => boolean>();
  /** A backlog item dropped on a row. Bound = leaf rows accept drops. */
  readonly place = output<{ operationId: string; resourceId: string; start: Date }>();

  /** Lanes per row before the rest go to "+N". Default 3. */
  readonly maxLanes = input(3, { transform: numberAttribute });
  /** The load strip under the rows. Default true. */
  readonly showLoad = input(true, { transform: booleanAttribute });
  /** Ring the critical operations and offer the Float column. */
  readonly showCriticalPath = input(false, { transform: booleanAttribute });
  /** The deadline the critical path is measured against. */
  readonly until = input<Date>();

  readonly now = input<Date>();
  readonly columnWidth = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  readonly columns = input<ProductionPaneColumn[]>();

  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingRows = input(6, { transform: numberAttribute });

  readonly rowHeight = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly maxBodyHeight = input<number | string>();
  /** Classes for a resource's row (React's `rowClassName`). */
  readonly rowClass = input<(resource: ProductionResource, row: ProductionRow<ProductionResource, ProductionOperation>) => string | undefined>();
  /** Classes for an operation's bar (React's `barClassName`). */
  readonly barClass = input<(operation: ProductionOperation) => Maybe<string>>();
  /** A CSS colour for a stripe on the bar's leading edge. */
  readonly barAccent = input<(operation: ProductionOperation) => Maybe<string>>();
  /** Classes for the header row (React's `headerClassName`). */
  readonly headerClass = input<string>();
  readonly headerGroups = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly continuous = input(false, { transform: booleanAttribute });
  readonly density = input<Density>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  protected readonly metrics = new ScrollerMetrics();
  protected readonly timelineCol = COL_INDEX.timeline;
  protected readonly nameSkeleton = PANE_PX.resource - 24;
  protected readonly indent = INDENT_PX;
  protected readonly footerPx = FOOTER_PX;
  private readonly mountNow = new Date();

  /** Whether `(operationClick)`, `(reschedule)` and `(place)` are bound. */
  clickable = false;
  editable = false;
  accepts = false;

  ngOnInit(): void {
    this.clickable = isListened(this.operationClick);
    this.editable = isListened(this.reschedule);
    this.accepts = isListened(this.place);
  }

  protected readonly currentView = linkedSignal<GanttView>(() => this.view() ?? this.defaultView() ?? "fit");
  private readonly innerDate = linkedSignal<Date>(() => this.defaultDate() ?? new Date());
  protected readonly anchor = computed(() => this.date() ?? this.innerDate(), { equal: sameTime });
  protected readonly nowDate = computed(() => this.now() ?? this.mountNow, { equal: sameTime });
  private readonly innerExpanded = linkedSignal<string[] | null>(() => this.defaultExpanded() ?? null);
  private readonly expandedIds = computed(() => this.expanded() ?? this.innerExpanded());
  private readonly expandedSet = computed(() => {
    const ids = this.expandedIds();
    return ids === null ? null : new Set(ids);
  });

  protected setDate(next: Date): void {
    this.innerDate.set(next);
    this.date.set(next);
  }
  protected toggleRow(id: string): void {
    const base = this.expandedIds() ?? parentIds(this.resources());
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    this.innerExpanded.set(next);
    this.expanded.set(next);
  }

  /** A resource has no dates of its own: the plan's span is the work booked on it. */
  private readonly planSpan = computed(() => {
    if (this.currentView() !== "fit" && !this.continuous()) return null;
    return ganttFitRange(
      this.operations().map((operation) => ({
        id: operation.id,
        start: operation.start,
        end: operation.end,
        workingMinutes: operation.end === undefined ? (operation.setupMinutes ?? 0) + (operation.runMinutes ?? 0) : undefined,
      })),
      { calendar: this.calendar() },
    );
  });
  private readonly fitRange = computed(() => (this.currentView() === "fit" ? this.planSpan() : null));
  protected readonly effectiveHeaderGroups = computed(() => this.headerGroups() ?? this.continuous());
  private readonly requestedPane = computed(() => this.columns() ?? DEFAULT_PANE);

  protected readonly paneColumns = computed<ScheduleColumn<Row>[]>(() =>
    this.requestedPane().map((key) => ({
      key,
      label: this.loc.t(PANE_LABEL[key]),
      width: PANE_PX[key],
      colIndex: COL_INDEX[key],
      className: key === "resource" ? "zen-min-w-0 zen-gap-1 zen-pe-2" : "zen-px-2",
      style: key === "resource" ? (row: Row) => ({ "padding-inline-start": `${8 + row.depth * INDENT_PX}px` }) : undefined,
    })),
  );

  protected readonly axis = computed(() =>
    resolveScheduleAxis({
      view: this.currentView(),
      anchor: this.anchor(),
      fitRange: this.fitRange(),
      now: this.nowDate(),
      calendar: this.calendar(),
      hourStep: this.hourStep(),
      columnWidth: this.columnWidth(),
      paneColumns: this.paneColumns(),
      available: this.metrics.width(),
      grouped: this.effectiveHeaderGroups(),
      continuous: this.continuous(),
      plan: this.planSpan(),
    }),
  );
  readonly range = computed(() => this.axis().range);
  private readonly minGapMs = computed(() => this.axis().minGapMs);

  private readonly flat = computed(() => {
    const set = this.expandedSet();
    return flattenProductionResources<ProductionResource, ProductionOperation>(
      this.resources() ?? [],
      this.operations() ?? [],
      (resource) => (set === null ? true : set.has(resource.id)),
      { calendar: this.calendar(), maxLanes: this.maxLanes(), minGapMs: this.minGapMs(), setupMatrix: this.setupMatrix() },
    );
  });
  protected readonly rows = computed(() => this.flat().rows);
  protected readonly rowId = (row: Row) => row.resource.id;

  /** Every row the same height, from the busiest row's lane count. */
  private readonly laneCount = computed(() => Math.max(1, ...this.rows().map((row) => row.lanes.length)));
  readonly laneBar = computed(() => laneBarPx(this.density()));
  readonly effectiveRowHeight = computed(() => {
    const n = this.laneCount();
    return Math.max(scheduleRowPx(this.density(), this.rowHeight()), n * this.laneBar() + (n - 1) * LANE_GAP_PX + LANE_PAD_PX);
  });
  laneTop(lane: number): number {
    const n = this.laneCount();
    const stackTop = (this.effectiveRowHeight() - (n * this.laneBar() + (n - 1) * LANE_GAP_PX)) / 2;
    return stackTop + lane * (this.laneBar() + LANE_GAP_PX);
  }

  private readonly placements = computed(() => {
    const map = new Map<string, { placement: Placement; row: Row }>();
    for (const row of this.rows()) {
      for (const lane of row.lanes) for (const placement of lane) map.set(placement.operation.id, { placement, row });
    }
    return map;
  });

  protected readonly connectors = computed(() => {
    const dependencies = this.dependencies();
    if (!this.showDependencies() || !dependencies || dependencies.length === 0) return [];
    const { rows, rowIndexById, operationIndex } = this.flat();
    const range = this.range();
    const laneBar = this.laneBar();
    const anchors = new Map<string, GanttBarAnchor>();
    for (const [id, entry] of this.placements()) {
      const placed = placeAppointment(entry.placement.span, range);
      if (!placed) continue;
      const lane = operationIndex.get(id)?.lane ?? 0;
      anchors.set(id, {
        rowIndex: entry.row.index,
        startPct: placed.startPct,
        widthPct: placed.widthPct,
        yOffset: this.laneTop(lane) + laneBar / 2,
      });
    }
    /* A resource id resolves to its first booked operation. */
    for (const [id, index] of rowIndexById) {
      if (anchors.has(id)) continue;
      const first = rows[index]?.lanes[0]?.[0];
      if (!first) continue;
      const placed = placeAppointment(first.span, range);
      if (placed) {
        anchors.set(id, { rowIndex: index, startPct: placed.startPct, widthPct: placed.widthPct, yOffset: this.laneTop(0) + laneBar / 2 });
      }
    }
    return ganttConnectors(anchors, dependencies, { axisWidth: this.axis().axisWidth, rowHeight: this.effectiveRowHeight() });
  });

  /** The load strip's buckets: the whole plant, from the roots' subtrees. */
  protected readonly totalLoad = computed(() => {
    if (!this.showLoad()) return null;
    const roots = this.rows().filter((row) => row.parentId === null);
    const all = roots.flatMap((row) => row.subtree);
    const capacity = roots.reduce((sum, row) => sum + row.capacity, 0);
    return productionLoad(all, this.axis().columns, { calendar: this.calendar(), capacity: Math.max(1, capacity) });
  });

  private readonly rowLoad = computed(() => {
    const range = this.range();
    const map = new Map<number, ProductionLoadBucket>();
    const whole: PlanningColumn[] = [{ start: range.start, end: range.end, label: "", sublabel: "", nonWorking: false, today: false }];
    for (const row of this.rows()) {
      map.set(row.index, productionLoad(row.subtree, whole, { calendar: row.resource.calendar ?? this.calendar(), capacity: row.capacity })[0]);
    }
    return map;
  });

  private readonly cpa = computed(() => {
    if (!this.showCriticalPath()) return null;
    return productionCriticalPath(this.operations() ?? [], this.dependencies() ?? [], {
      calendar: this.calendar(),
      setupMatrix: this.setupMatrix(),
      until: this.until(),
    });
  });
  private readonly rowFloat = computed(() => {
    const map = new Map<number, ProductionFloat>();
    const cpa = this.cpa();
    if (!cpa) return map;
    for (const row of this.rows()) {
      let worst: ProductionFloat | undefined;
      for (const placement of row.subtree) {
        const value = cpa.byOperation.get(placement.operation.id);
        if (!value) continue;
        if (!worst || value.totalFloatMinutes < worst.totalFloatMinutes) worst = value;
      }
      if (worst) map.set(row.index, worst);
    }
    return map;
  });
  isCritical(id: string): boolean {
    return this.cpa()?.byOperation.get(id)?.critical ?? false;
  }

  /** Links whose order the plan breaks: drawn red. */
  private readonly violated = computed(() => {
    const dependencies = this.dependencies();
    if (!this.showDependencies() || !dependencies || dependencies.length === 0) return null;
    const byId = new Map<string, ProductionPlacement>();
    for (const [id, entry] of this.placements()) byId.set(id, entry.placement);
    const found = productionSequenceConflicts(dependencies, byId, { calendar: this.calendar() });
    return new Set(found.map((c) => `${c.operationIds[0]}->${c.operationIds[1]}`));
  });
  protected readonly connectorAccent = computed(() => {
    const violated = this.violated();
    return (connector: GanttConnector) => violated?.has(`${connector.from}->${connector.to}`) ?? false;
  });
  protected readonly connectorStyle = computed(() => {
    const style = this.dependencyStyle();
    return style ? (c: GanttConnector) => style(c.dependency) : undefined;
  });
  protected readonly gridRowClass = computed(() => {
    const rowClass = this.rowClass();
    return rowClass ? (row: Row) => rowClass(row.resource, row) : undefined;
  });

  mayMove(operation: ProductionOperation): boolean {
    return this.editable && (this.canReschedule()?.(operation) ?? true);
  }
  readonly msPerPx = computed(() => {
    const { range, axisWidth } = this.axis();
    return axisWidth > 0 ? (range.end.getTime() - range.start.getTime()) / axisWidth : 0;
  });

  private calendarFor = (resourceId: string): GanttCalendar | undefined => {
    const find = (list: ProductionResource[]): GanttCalendar | undefined => {
      for (const resource of list) {
        if (resource.id === resourceId) return resource.calendar ?? this.calendar();
        const inner = resource.children ? find(resource.children) : undefined;
        if (inner) return inner;
      }
      return undefined;
    };
    return find(this.resources() ?? []) ?? this.calendar();
  };

  /** A move becomes a proposal; the caller decides whether anything happens. */
  propose(move: ProductionMove): void {
    if (!this.editable) return;
    this.reschedule.emit(
      productionReschedule(this.operations(), this.dependencies() ?? [], move, {
        calendar: this.calendar(),
        calendarFor: this.calendarFor,
        resources: this.resources(),
        setupMatrix: this.setupMatrix(),
      }),
    );
  }
  click(operation: ProductionOperation, row: Row): void {
    this.operationClick.emit({ operation, row });
  }
  dropAt(at: { operationId: string; resourceId: string; start: Date }): void {
    this.place.emit(at);
  }

  protected setView(next: GanttView): void {
    const fitRange = this.fitRange();
    if (this.currentView() === "fit" && next !== "fit" && fitRange) {
      const from = fitRange.start.getTime();
      const to = fitRange.end.getTime();
      const anchor = this.anchor().getTime();
      const now = this.nowDate();
      if (anchor < from || anchor >= to) this.setDate(now.getTime() >= from && now.getTime() < to ? now : fitRange.start);
    }
    this.currentView.set(next);
    this.view.set(next);
  }
  protected activateRow(row: Row): void {
    const first = row.lanes[0]?.[0];
    if (first) this.operationClick.emit({ operation: first.operation, row });
  }

  protected readonly loadingIndices = computed(() => Array.from({ length: this.loadingRows() }, (_, i) => i));
  protected readonly loadingClasses = computed(() =>
    cn("zen-flex zen-w-full zen-flex-col zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-p-3", this.userClass()),
  );
  protected readonly emptyClasses = computed(() => cn("zen-w-full", this.userClass()));

  /* ---- pane cells ---- */
  protected nameClass(row: Row): string {
    return cn("zen-block zen-truncate zen-text-sm zen-text-zen-foreground", row.hasChildren && "zen-font-semibold");
  }
  protected loadOf(row: Row): { color: "error" | "warning" | "success"; text: string } | null {
    const load = this.rowLoad().get(row.index);
    /* A closed range shows a dash: an empty bar would claim the machine idle. */
    if (!load || load.utilisation === null) return null;
    return {
      color: load.overloaded ? "error" : load.utilisation >= 0.85 ? "warning" : "success",
      text: pct(load.utilisation),
    };
  }
  protected floatOf(row: Row): { color: "error" | "warning" | "neutral"; title: string; text: string } | null {
    const float = this.rowFloat().get(row.index);
    if (!float) return null;
    const t = this.loc.t;
    return {
      color: float.totalFloatMinutes < 0 ? "error" : float.critical ? "warning" : "neutral",
      title:
        float.totalFloatMinutes < 0
          ? t("productionSchedule.floatLate", { time: formatFloat(-float.totalFloatMinutes) })
          : float.freeFloatMinutes < 0
            ? t("productionSchedule.floatOverlaps", { time: formatFloat(-float.freeFloatMinutes) })
            : float.critical
              ? t("productionSchedule.floatCritical")
              : t("productionSchedule.floatFree", { time: formatFloat(float.freeFloatMinutes) }),
      text: float.critical && float.totalFloatMinutes === 0 ? t("productionSchedule.critical") : formatFloat(float.totalFloatMinutes),
    };
  }

  /** The load strip, one bucket per axis column. */
  protected loadStrip(ctx: ScheduleFooterContext) {
    const buckets = this.totalLoad() ?? [];
    return ctx.columns.map((column, i) => {
      const bucket = buckets[i];
      const utilisation = bucket?.utilisation ?? null;
      const height = utilisation === null ? 0 : Math.min(1, utilisation);
      const over = utilisation === null ? 0 : Math.max(0, Math.min(1, utilisation - 1));
      return {
        key: column.start.getTime(),
        width: ctx.columnWidths[i],
        class: cn(
          "zen-relative zen-shrink-0 zen-border-e zen-border-zen-border last:zen-border-e-0",
          utilisation === null && "zen-bg-zen-muted",
        ),
        title:
          utilisation === null
            ? this.loc.t("productionSchedule.closed")
            : this.loc.t(bucket.overloaded ? "productionSchedule.ofCapacityOver" : "productionSchedule.ofCapacity", { percent: pct(utilisation) }),
        barClass: cn("zen-absolute zen-bottom-0 zen-start-0 zen-end-0", bucket?.overloaded ? "zen-bg-zen-error" : "zen-bg-zen-info"),
        height: height * 100,
        over: over > 0 ? Math.max(3, over * 100) : 0,
      };
    });
  }
}

/**
 * The axis half of one resource row — React's ProductionTrack and every
 * ProductionBar on it. A `display: contents` host, so the bars are positioned
 * against the timeline cell. Drag state is the track's: which bar, and how far
 * it has travelled, written at most once per animation frame (LOOPS XXXIX).
 */
@Component({
  selector: "zen-production-track",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { style: "display: contents" },
  template: `
    @if (acceptsDrop()) {
      <div
        data-drop-target=""
        [class]="hover() !== null ? 'zen-absolute zen-inset-0 zen-bg-zen-primary-soft' : 'zen-absolute zen-inset-0'"
        (dragover)="onDragOver($event)"
        (dragleave)="hover.set(null)"
        (drop)="onDrop($event)"
      >
        <ng-container *ngTemplateOutlet="content" />
        @if (hover() !== null && hover() !== 0) {
          <span aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-inset-y-0 zen-w-0.5 zen-bg-zen-primary" [style.inset-inline-start.%]="hover()! * 100"></span>
        }
      </div>
    } @else {
      <ng-container *ngTemplateOutlet="content" />
    }

    <ng-template #content>
      @if (row().lanes.length === 0) {
        <span class="zen-sr-only">{{ emptyText() }}</span>
      }
      @for (bar of bars(); track bar.id) {
        <button
          type="button"
          tabindex="-1"
          data-gantt-bar=""
          [attr.data-gantt-movable]="bar.movable ? '' : null"
          [class]="barClasses(bar)"
          [style]="bar.style"
          [style.translate]="drag()?.id === bar.id ? drag()!.px + 'px' : null"
          [attr.title]="bar.title"
          (click)="onClick(bar)"
          (pointerdown)="onPointerDown($event, bar)"
          (keydown)="onBarKeyDown($event, bar)"
        >
          <span class="zen-sr-only">{{ bar.sr }}</span>
          @for (piece of bar.pieces; track piece.key) {
            <span aria-hidden="true" [class]="bar.pieceClass" [style.inset-inline-start.%]="piece.startPct" [style.width.%]="piece.widthPct">
              @if (piece.setupPct > 0) {
                <span class="zen-absolute zen-inset-y-0 zen-start-0 zen-opacity-70" [style.width.%]="piece.setupPct" [style.background-image]="hatch"></span>
              }
              @if (bar.progress !== null && piece.setupPct < 100) {
                <span [class]="bar.fillClass" [style.inset-inline-start.%]="piece.setupPct" [style.width.%]="((100 - piece.setupPct) * bar.progress) / 100"></span>
              }
            </span>
          }
          @if (bar.accent) {
            <span aria-hidden="true" data-production-accent="" class="zen-absolute zen-inset-y-0 zen-start-0 zen-w-1 zen-rounded-s-zen-sm" [style.background-color]="bar.accent"></span>
          }
          @if (bar.late) {
            <span aria-hidden="true" data-late="" class="zen-absolute zen-inset-y-0 zen-end-0 zen-w-1.5 zen-rounded-e-zen-sm zen-bg-zen-error"></span>
          }
        </button>
      }
    </ng-template>
  `,
})
class ProductionTrack {
  readonly row = input.required<Row>();

  private readonly p = inject(ProductionSchedule);
  private readonly loc = injectLocale();
  protected readonly hatch = HATCH;

  /** The bar being dragged, and its PHYSICAL offset — fed to `translate`. */
  protected readonly drag = signal<{ id: string; px: number } | null>(null);
  /** The drop line's position as a fraction of the axis, logical. */
  protected readonly hover = signal<number | null>(null);

  private cleanupDrag: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cleanupDrag?.());
  }

  protected readonly acceptsDrop = computed(() => this.p.accepts && !this.row().hasChildren);
  protected readonly emptyText = computed(() =>
    this.loc.t(this.row().hasChildren && this.row().expanded ? "productionSchedule.workBelow" : "productionSchedule.nothingBooked"),
  );

  protected readonly bars = computed(() => {
    const row = this.row();
    const range = this.p.range();
    const barPx = this.p.laneBar();
    const barClass = this.p.barClass();
    const barAccent = this.p.barAccent();
    const loc = this.loc;
    const out = [];
    for (let laneIndex = 0; laneIndex < row.lanes.length; laneIndex++) {
      const top = this.p.laneTop(laneIndex);
      for (const placement of row.lanes[laneIndex]) {
        const placed = placeAppointment(placement.span, range);
        if (!placed) continue;
        const { operation } = placement;
        const status = operation.status ?? "on-track";
        const progress = operation.percentComplete ?? null;
        const lateMs = productionLateMs(placement.span.end, operation.due) ?? 0;
        let lateText: string | null = null;
        if (lateMs > 0) {
          const d = durationMessage(lateMs);
          lateText = loc.t("productionSchedule.late", { duration: loc.t(d.key, d.values) });
        }
        const critical = this.p.isCritical(operation.id);
        const title = [
          operation.name,
          operation.order ? loc.t("productionSchedule.order", { order: operation.order }) : null,
          `${formatTime(placement.span.start)} – ${formatTime(placement.span.end)}`,
          placement.setup ? loc.t("productionSchedule.inclChangeover") : null,
          critical ? loc.t("productionSchedule.onCriticalPath") : null,
          lateText,
          progress === null ? null : `${Math.round(progress)}%`,
        ]
          .filter(Boolean)
          .join(" · ");
        const sr =
          loc.t("productionSchedule.barSpan", {
            name: operation.name,
            start: formatTime(placement.span.start),
            end: formatTime(placement.span.end),
            changeover: placement.setup ? loc.t("productionSchedule.barChangeover") : "",
            progress: progress === null ? "" : loc.t("productionSchedule.barProgress", { percent: Math.round(progress) }),
          }) + (lateText ? `. ${lateText}` : "");
        out.push({
          id: operation.id,
          operation,
          placement,
          movable: this.p.mayMove(operation),
          critical,
          title,
          sr,
          progress,
          late: lateMs > 0,
          accent: barAccent?.(operation) || null,
          style: {
            "inset-inline-start": `${placed.startPct}%`,
            width: `${placed.widthPct}%`,
            top: `${top}px`,
            height: `${barPx}px`,
          } as Style,
          pieceClass: cn(
            "zen-absolute zen-inset-y-0 zen-overflow-hidden zen-rounded-zen-sm zen-border",
            BAR_CLASS[status],
            barClass?.(operation) || undefined,
          ),
          fillClass: cn("zen-absolute zen-inset-y-0", FILL_CLASS[status]),
          pieces: this.pieces(placement, range),
        });
      }
    }
    return out;
  });
  private pieces(placement: Placement, range: { start: Date; end: Date }) {
    const from = Math.max(placement.span.start.getTime(), range.start.getTime());
    const to = Math.min(placement.span.end.getTime(), range.end.getTime());
    const total = to - from;
    if (total <= 0) return [];
    const setupEnd = placement.setup ? placement.setup.end.getTime() : from;
    const parts = placement.segments ?? [placement.span];
    const out: Array<{ key: number; startPct: number; widthPct: number; setupPct: number }> = [];
    for (const part of parts) {
      const start = Math.max(part.start.getTime(), from);
      const end = Math.min(part.end.getTime(), to);
      if (end <= start) continue;
      const width = end - start;
      const setupWithin = Math.max(0, Math.min(setupEnd, end) - start);
      out.push({ key: start, startPct: ((start - from) / total) * 100, widthPct: (width / total) * 100, setupPct: (setupWithin / width) * 100 });
    }
    return out;
  }

  protected barClasses(bar: { id: string; movable: boolean; critical: boolean }): string {
    const dragging = this.drag()?.id === bar.id;
    return cn(
      "zen-absolute zen-rounded-zen-sm",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.p.clickable && "hover:zen-brightness-95",
      bar.movable && "zen-cursor-grab active:zen-cursor-grabbing",
      bar.critical && "zen-ring-2 zen-ring-zen-warning zen-ring-offset-1",
      dragging && "zen-z-20 zen-opacity-80 zen-shadow-zen-md",
    );
  }

  /** A movable bar's click is the pointer gesture's to decide (a short one is a click). */
  protected onClick(bar: { movable: boolean; operation: ProductionOperation }): void {
    if (!bar.movable) this.p.click(bar.operation, this.row());
  }

  protected onPointerDown(event: PointerEvent, bar: { id: string; movable: boolean; operation: ProductionOperation; placement: Placement }): void {
    if (!bar.movable || event.button !== 0) return;
    const target = event.currentTarget as HTMLElement;
    const originX = event.clientX;
    const pointerId = event.pointerId;
    /* Capture so the gesture survives the pointer leaving the bar. Throws
       NotFoundError for a pointer the browser no longer tracks (released
       already, or synthetic); the drag still works without it. */
    try {
      target.setPointerCapture?.(pointerId);
    } catch {
      /* not capturable: carry on uncaptured */
    }
    const rtl = getComputedStyle(target).direction === "rtl";
    const msPerPx = this.p.msPerPx();
    let moved = 0;
    let frame = 0;

    const onMove = (e: PointerEvent) => {
      moved = e.clientX - originX;
      if (frame === 0) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          this.drag.set({ id: bar.id, px: moved });
        });
      }
    };
    const finish = (commit: boolean) => {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
      if (target.hasPointerCapture?.(pointerId)) target.releasePointerCapture(pointerId);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
      this.cleanupDrag = null;
      this.drag.set(null);
      if (commit && Math.abs(moved) > DRAG_THRESHOLD_PX) {
        const px = moved * (rtl ? -1 : 1);
        this.p.propose({ operationId: bar.operation.id, start: new Date(bar.placement.span.start.getTime() + px * msPerPx) });
      } else if (commit) {
        this.p.click(bar.operation, this.row());
      }
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish(false);
    };
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    this.cleanupDrag = () => finish(false);
  }

  protected onBarKeyDown(event: KeyboardEvent, bar: { movable: boolean; operation: ProductionOperation; placement: Placement }): void {
    if (!bar.movable || !event.altKey) return;
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key !== forward && event.key !== backward) return;
    event.preventDefault();
    event.stopPropagation();
    const stepMs = (event.shiftKey ? 24 : 1) * 60 * 60_000 * (event.key === forward ? 1 : -1);
    this.p.propose({ operationId: bar.operation.id, start: new Date(bar.placement.span.start.getTime() + stepMs) });
  }

  /* ---- drop target for a backlog ---- */
  private fractionAt(el: HTMLElement, clientX: number): number {
    const r = el.getBoundingClientRect();
    const f = getComputedStyle(el).direction === "rtl" ? (r.right - clientX) / r.width : (clientX - r.left) / r.width;
    return Math.min(1, Math.max(0, f));
  }
  private carries(e: DragEvent): boolean {
    return [...(e.dataTransfer?.types ?? [])].includes(PRODUCTION_DRAG_TYPE);
  }
  protected onDragOver(e: DragEvent): void {
    if (!this.carries(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    this.hover.set(this.fractionAt(e.currentTarget as HTMLElement, e.clientX));
  }
  protected onDrop(e: DragEvent): void {
    this.hover.set(null);
    if (!this.carries(e)) return;
    e.preventDefault();
    const id = e.dataTransfer?.getData(PRODUCTION_DRAG_TYPE);
    if (!id) return;
    const range = this.p.range();
    const from = range.start.getTime();
    const span = range.end.getTime() - from;
    const start = new Date(snapToMinutes(from + this.fractionAt(e.currentTarget as HTMLElement, e.clientX) * span, 15));
    this.p.dropAt({ operationId: id, resourceId: this.row().resource.id, start });
  }
}

function sameTime(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime();
}
function optionalNumber(v: unknown): number | undefined {
  return v === undefined || v === null || v === "" ? undefined : numberAttribute(v);
}
function optionalBoolean(v: unknown): boolean | undefined {
  return v === undefined || v === null ? undefined : booleanAttribute(v);
}

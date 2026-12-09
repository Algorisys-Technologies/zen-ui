import {
  ChangeDetectionStrategy,
  Component,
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
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  GANTT_STATUS_COLOR,
  flattenGanttTasks,
  formatGanttVariance,
  ganttActualLayout,
  ganttConnectors,
  ganttFitRange,
  ganttLabelFits,
  ganttLabelPx,
  ganttLegendItems,
  ganttMilestoneLayout,
  type GanttActualLayout,
  type GanttBarAnchor,
  type GanttCalendar,
  type GanttConnector,
  type GanttDependency,
  type GanttDependencyStyle,
  type GanttLegendItem,
  type GanttPaneColumn,
  type GanttRow,
  type GanttTaskNode,
  type GanttTaskStatus,
  type GanttView,
} from "@algorisys/zen-ui-core/gantt";
import { nowPct, placeAppointment, type PlanningPlacement } from "@algorisys/zen-ui-core/planning";
import { ganttBarPx, scheduleRowPx, type Density } from "@algorisys/zen-ui-core/density";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "../avatar/avatar";
import { Badge } from "../badge/badge";
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "../empty-state/empty-state";
import { Icon } from "../icon/icon";
import { Skeleton } from "../skeleton/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip/tooltip";
import { injectLocale, type MessageKey } from "../locale/locale";
import { isListened } from "../../lib/listened";
import {
  INDENT_PX,
  ScheduleGrid,
  ScrollerMetrics,
  resolveScheduleAxis,
  type ScheduleColumn,
} from "./schedule-grid";

/**
 * Gantt — the Angular port of React's project schedule: what the project is
 * doing, and what is waiting on what.
 *
 *   <zen-gantt [tasks]="plan" [dependencies]="links" (taskClick)="open($event.task)" />
 *
 * A task tree that collapses beside the same rows as bars on a shared clock,
 * with dependency arrows between them. The chrome — the scroller, the axis and
 * its six views, the frozen pane that sheds columns, row windowing, the
 * connector overlay and the treegrid keyboard model — is ScheduleGrid
 * (./schedule-grid), which knows nothing about tasks. What is here is what a
 * project schedule MEANS: the task shape, the four pane columns, the bar with
 * its progress fill and slip chip. Every date is derived in core
 * (@algorisys/zen-ui-core/gantt and /planning).
 *
 * It does NOT edit: `(taskClick)` hands you `{ task, row }`; you open your own
 * editor and pass back new `tasks`.
 *
 * Angular shape (PORTING.md): `[(view)]`, `[(date)]`, `[(expanded)]` with
 * `defaultView` / `defaultDate` / `defaultExpanded`; React's `xClassName`
 * functions are `rowClass` / `barClass` / `actualBarClass` and `headerClass`
 * is a string; `emptyState` is projected (`<div emptyState>…</div>`).
 *
 * ONE LAYOUT TRAP: the fit axis sizes itself from the scroller's measured
 * width, so the chart needs a container with a width of its OWN (the root
 * carries `w-full`; a content-sized flex parent defeats it).
 */

/** Someone the work is assigned to. */
export interface GanttAssignee {
  id: string;
  name: string;
  /** Avatar image. Falls back to initials when absent or broken. */
  src?: string;
  /** Overrides the initials derived from `name`. */
  initials?: string;
}

export interface GanttTask extends GanttTaskNode {
  name: string;
  /** Second line under the name; a list gives one line each. */
  subtitle?: string | string[];
  assignees?: GanttAssignee[];
  /** Overrides the status chip's words. The colour still follows `status`. */
  statusLabel?: string;
  children?: GanttTask[];
}

type Row = GanttRow<GanttTask>;
type Maybe<T> = T | undefined | false | null;

/** The frozen pane's columns. Fixed widths: a sticky pane cannot size by content. */
const PANE_PX: Record<GanttPaneColumn, number> = { name: 180, assignees: 96, status: 88, variance: 72 };
const PANE_LABEL: Record<GanttPaneColumn, MessageKey> = {
  name: "gantt.column.name",
  assignees: "gantt.column.assignees",
  status: "gantt.column.status",
  variance: "gantt.column.variance",
};
/** Each pane column's place in the FULL set — not renumbered when one is dropped. */
const COL_INDEX: Record<GanttPaneColumn | "timeline", number> = { name: 1, assignees: 2, status: 3, variance: 4, timeline: 5 };
const DEFAULT_PANE: GanttPaneColumn[] = ["name", "assignees", "status", "variance"];
/** How many avatars before the group collapses to "+N". */
const AVATAR_MAX = 3;

const LABEL_MIN_PX = 44;
const LABEL_MAX_PCT = 85;
/** Room an outside label needs after the bar before it goes in front instead. */
const LABEL_OUTSIDE_PX = 30;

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
/** Readable ON the fill, for the label that sits over it past LABEL_MAX_PCT. */
const FILL_TEXT_CLASS: Record<GanttTaskStatus, string> = {
  "not-started": "zen-text-zen-foreground",
  "on-track": "zen-text-zen-info-fg",
  delayed: "zen-text-zen-error-fg",
  complete: "zen-text-zen-success-fg",
};
const STATUS_COLOR: Record<GanttTaskStatus, "neutral" | "info" | "error" | "success"> = {
  "not-started": "neutral",
  "on-track": "info",
  delayed: "error",
  complete: "success",
};
const STATUS_LABEL: Record<GanttTaskStatus, MessageKey> = {
  "not-started": "gantt.status.notStarted",
  "on-track": "gantt.status.onTrack",
  delayed: "gantt.status.delayed",
  complete: "gantt.status.complete",
};

const LABEL_TEXT = "zen-absolute zen-flex zen-items-center zen-whitespace-nowrap zen-[font-size:var(--zen-schedule-label-font-size)] zen-font-medium";
/* A caller's label on a bar sits on a pill of the page background. */
const LABEL_PILL_CLASS = "zen-inset-y-0.5 zen-start-1 zen-rounded-zen-sm zen-px-1 zen-text-zen-foreground";
const LABEL_PILL_BG = "color-mix(in srgb, var(--zen-color-background) 80%, transparent)";
const BAR_FOCUS = "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";

/** A caller's colour mixed into the background — the soft version of it. */
const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, var(--zen-color-background))`;
/** The planned bar's look in a caller's colour: soft fill, the colour as its border. */
const softSkin = (color: string): Record<string, string> => ({ "background-color": tint(color, 18), "border-color": color });

const initialsOf = (assignee: GanttAssignee): string =>
  assignee.initials ??
  assignee.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

/** Every parent's id, for the "everything is open" default. */
const parentIds = (tasks: GanttTask[]): string[] => {
  const out: string[] = [];
  const walk = (list: GanttTask[]) => {
    for (const task of list) {
      if (task.children && task.children.length > 0) {
        out.push(task.id);
        walk(task.children);
      }
    }
  };
  walk(tasks);
  return out;
};

const formatDay = (d: Date): string => `${d.getDate()} ${d.toLocaleString(undefined, { month: "short" })} ${d.getFullYear()}`;
const pctStyle = (startPct: number, widthPct: number): Record<string, string> => ({
  "inset-inline-start": `${startPct}%`,
  width: `${widthPct}%`,
});
const px = (n: number) => `${n}px`;

@Component({
  selector: "zen-gantt",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ScheduleGrid,
    TooltipProvider,
    Tooltip,
    TooltipTrigger,
    TooltipContent,
    Avatar,
    AvatarGroup,
    AvatarImage,
    AvatarFallback,
    Badge,
    Icon,
    Skeleton,
    EmptyState,
    EmptyStateIcon,
    EmptyStateTitle,
    EmptyStateDescription,
    forwardRef(() => GanttTrack),
  ],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @if (loading()) {
      <div [class]="loadingClasses()" role="status" [attr.aria-label]="loc.t('gantt.loadingSchedule')">
        @for (i of loadingIndices(); track i) {
          <div class="zen-flex zen-items-center zen-gap-3">
            <zen-skeleton class="zen-h-4" [style.width.px]="nameSkeleton - (i % 3) * indent" />
            <zen-skeleton class="zen-h-4 zen-w-16" />
            <zen-skeleton class="zen-h-4" [style.margin-inline-start.%]="(i * 37) % 45" [style.width.%]="20 + ((i * 13) % 30)" />
          </div>
        }
      </div>
    } @else if (rows().length === 0) {
      <div [class]="emptyClasses()">
        <ng-content select="[emptyState]">
          <zen-empty-state bordered>
            <zen-empty-state-icon><svg zenIcon name="calendar" [size]="22"></svg></zen-empty-state-icon>
            <h3 zenEmptyStateTitle>{{ loc.t("gantt.nothingScheduled") }}</h3>
            <p zenEmptyStateDescription>{{ loc.t("gantt.addATaskWithA") }}</p>
          </zen-empty-state>
        </ng-content>
      </div>
    } @else {
      <zen-tooltip-provider [delayDuration]="200">
        <zen-schedule-grid
          [rows]="rows()"
          [rowId]="rowId"
          [columns]="paneColumns()"
          [colCount]="5"
          [timelineColIndex]="timelineCol"
          [renderCell]="cell"
          [renderTrack]="track"
          [rowHeight]="effectiveRowHeight()"
          [rowClass]="gridRowClass()"
          [maxBodyHeight]="maxBodyHeight()"
          [headerClass]="headerClass()"
          [headerGroups]="effectiveHeaderGroups()"
          [view]="currentView()"
          [anchor]="anchor()"
          [now]="nowDate()"
          [connectors]="connectors()"
          [connectorStyle]="connectorStyle()"
          [views]="views()"
          [hideToolbar]="hideToolbar()"
          [ariaLabel]="loc.t('gantt.projectSchedule')"
          [class]="userClass()"
          [axis]="axis()"
          [metrics]="metrics"
          (viewChange)="setView($event)"
          (dateChange)="setDate($event)"
          (toggle)="toggleRow($event.task.id)"
          (activate)="taskClick.emit({ task: $event.task, row: $event })"
        >
          @if (legendItems().length > 0) {
            <ul legend [attr.aria-label]="loc.t('gantt.legend')" class="zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-items-center zen-gap-x-3 zen-gap-y-1 zen-p-0">
              @for (item of legendItems(); track item.label + item.color) {
                <li class="zen-flex zen-items-center zen-gap-1.5 zen-text-xs zen-text-zen-muted-fg">
                  <span aria-hidden="true" class="zen-inline-block zen-h-2.5 zen-w-2.5 zen-shrink-0 zen-rounded-full zen-border zen-border-zen-border" [style.background-color]="item.color"></span>{{ item.label }}
                </li>
              }
            </ul>
          }
        </zen-schedule-grid>
      </zen-tooltip-provider>
    }

    <ng-template #cell let-row let-column="column">
      @switch (column) {
        @case ("name") {
          @if (row.hasChildren) {
            <button
              type="button"
              tabindex="-1"
              (click)="toggleRow(row.task.id)"
              [attr.aria-label]="loc.t(row.expanded ? 'gantt.collapseTask' : 'gantt.expandTask', { name: row.task.name })"
              class="zen-flex zen-h-5 zen-w-5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-text-zen-muted-fg hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
            >
              <svg zenIcon [name]="row.expanded ? 'chevron-down' : 'chevron-right'" [size]="14" [class]="row.expanded ? '' : 'rtl:zen-rotate-180'"></svg>
            </button>
          } @else {
            <span aria-hidden="true" class="zen-h-5 zen-w-5 zen-shrink-0"></span>
          }
          <span class="zen-min-w-0">
            <span [class]="nameClass(row)" [attr.title]="row.task.name">{{ row.task.name }}</span>
            @for (line of subtitleLines(row.task); track $index) {
              <span class="zen-block zen-truncate zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">{{ line }}</span>
            }
          </span>
        }
        @case ("assignees") {
          @if (row.task.assignees?.length) {
            <zen-tooltip>
              <span zenTooltipTrigger aria-hidden="true" class="zen-rounded-zen-full">
                <zen-avatar-group [max]="avatarMax" size="xs" spacing="loose">
                  @for (assignee of row.task.assignees; track assignee.id) {
                    <zen-avatar size="xs">
                      @if (assignee.src) {
                        <img zenAvatarImage [src]="assignee.src" [alt]="assignee.name" />
                      }
                      <zen-avatar-fallback>{{ initials(assignee) }}</zen-avatar-fallback>
                    </zen-avatar>
                  }
                </zen-avatar-group>
              </span>
              <ng-template zenTooltipContent>{{ assigneeNames(row) }}</ng-template>
            </zen-tooltip>
          }
        }
        @case ("status") {
          <span
            zenBadge
            variant="soft"
            [color]="statusBadgeColor(row)"
            class="zen-truncate"
            [style]="statusChipStyle(row)"
          >{{ statusText(row) }}</span>
        }
        @default {
          @if (varianceText(row); as text) {
            <span zenBadge dir="ltr" variant="soft" [color]="varianceColor(row)">{{ text }}</span>
          }
        }
      }
    </ng-template>

    <ng-template #track let-row let-axisWidth="axisWidth">
      <zen-gantt-track [row]="row" [axisWidth]="axisWidth" />
    </ng-template>
  `,
})
export class Gantt implements OnInit {
  readonly tasks = input.required<GanttTask[]>();
  /** Links between tasks. Finish-to-start unless the link says otherwise. */
  readonly dependencies = input<GanttDependency[]>();
  /** Draw the connector layer. Default true. */
  readonly showDependencies = input(true, { transform: booleanAttribute });
  /** The colour and dash of one dependency's arrow, from the caller's data. */
  readonly dependencyStyle = input<(dependency: GanttDependency) => GanttDependencyStyle | undefined>();

  /** Uncontrolled starting view. Default "fit". */
  readonly defaultView = input<GanttView>();
  /** Two-way: `[(view)]`. */
  readonly view = model<GanttView | undefined>(undefined);
  /** Which views the switcher offers. Default all six. */
  readonly views = input<GanttView[]>();

  /** Any date inside the range to open on. Default today. */
  readonly defaultDate = input<Date>();
  /** Two-way: `[(date)]`. */
  readonly date = model<Date | undefined>(undefined);

  /** Ids of the open parents. Two-way: `[(expanded)]`. */
  readonly expanded = model<string[] | undefined>(undefined);
  /** Uncontrolled starting set. Omit it and everything opens. */
  readonly defaultExpanded = input<string[]>();

  /** React's `onTaskClick(task, row)`, as one object. */
  readonly taskClick = output<{ task: GanttTask; row: GanttRow<GanttTask> }>();

  /** When work can happen; durations become WORKING durations. */
  readonly calendar = input<GanttCalendar>();
  /** Hours per column in the DAY view. Default 1. */
  readonly hourStep = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Reference "now" for the marker, the today column and the derived status. */
  readonly now = input<Date>();
  /** Nominal pixel width of one column (opts Fit out of sizing to the container). */
  readonly columnWidth = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  /** Which pane columns, in PREFERENCE order (the last is shed first). */
  readonly columns = input<GanttPaneColumn[]>();

  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingRows = input(6, { transform: numberAttribute });

  /** Every row's height in px. Default 36 (or the density's). */
  readonly rowHeight = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** The chart's maximum height before it scrolls (px, or any CSS length). */
  readonly maxBodyHeight = input<number | string>();
  /** Classes for a task's row (React's `rowClassName`). */
  readonly rowClass = input<(task: GanttTask, row: GanttRow<GanttTask>) => string | undefined>();
  /** Classes for a task's bar, after its status colours (React's `barClassName`). */
  readonly barClass = input<(task: GanttTask) => Maybe<string>>();
  /** A CSS colour for a stripe on the bar's leading edge. */
  readonly barAccent = input<(task: GanttTask) => Maybe<string>>();
  /** Planned vs actual: "strip" (default), "split" or "primary". */
  readonly actualLayout = input<GanttActualLayout>("strip");
  /** Let the actual dates drive status and slip. Default true. */
  readonly deriveFromActuals = input<boolean | undefined>(undefined);
  /** Classes for a task's actual bar (React's `actualBarClassName`). */
  readonly actualBarClass = input<(task: GanttTask) => Maybe<string>>();
  /** A CSS colour for a task's actual bar. */
  readonly actualBarColor = input<(task: GanttTask) => Maybe<string>>();
  /** Text ON the planned bar, replacing its "60%". */
  readonly barLabel = input<(task: GanttTask, row: GanttRow<GanttTask>) => Maybe<string>>();
  /** Text on the actual bar. */
  readonly actualBarLabel = input<(task: GanttTask, row: GanttRow<GanttTask>) => Maybe<string>>();
  /** Which bar carries the % fill. */
  readonly progressOn = input<"planned" | "actual">("planned");
  /** A CSS colour for a row's status, replacing the four-colour palette. */
  readonly statusColor = input<(task: GanttTask, row: GanttRow<GanttTask>) => Maybe<string>>();
  /** A key in the toolbar: `true` builds it from the chart; an array draws exactly those. */
  readonly legend = input<boolean | GanttLegendItem[]>();
  /** What one column of the Month view is: "day" (default) or "week". */
  readonly monthColumns = input<"day" | "week">();
  /** Classes for the header row and its frozen pane (React's `headerClassName`). */
  readonly headerClass = input<string>();
  /** A second header row giving the columns their date context. */
  readonly headerGroups = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** One continuous timeline over the whole plan; the view sets the zoom. */
  readonly continuous = input(false, { transform: booleanAttribute });
  /** "compact", "comfortable" (default) or "touch". */
  readonly density = input<Density>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  protected readonly metrics = new ScrollerMetrics();
  protected readonly timelineCol = COL_INDEX.timeline;
  protected readonly avatarMax = AVATAR_MAX;
  protected readonly nameSkeleton = PANE_PX.name - 24;
  protected readonly indent = INDENT_PX;
  /** Read once per mount, not per render (see React). */
  private readonly mountNow = new Date();
  /** Whether `(taskClick)` is bound — React's "was `onTaskClick` passed?". */
  clickable = false;

  ngOnInit(): void {
    this.clickable = isListened(this.taskClick);
  }

  readonly barPx = computed(() => ganttBarPx(this.density()));
  /** Never shorter than a bar plus a few px; an explicit rowHeight wins over density. */
  readonly effectiveRowHeight = computed(() =>
    Math.max(this.barPx() + 4, scheduleRowPx(this.density(), this.rowHeight())),
  );
  protected readonly currentView = linkedSignal<GanttView>(() => this.view() ?? this.defaultView() ?? "fit");
  private readonly innerDate = linkedSignal<Date>(() => this.defaultDate() ?? new Date());
  readonly anchor = computed(() => this.date() ?? this.innerDate(), { equal: sameTime });
  readonly nowDate = computed(() => this.now() ?? this.mountNow, { equal: sameTime });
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
    const base = this.expandedIds() ?? parentIds(this.tasks());
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    this.innerExpanded.set(next);
    this.expanded.set(next);
  }

  /** The plan's padded span: what Fit shows, and what a continuous axis spans. */
  private readonly planSpan = computed(() =>
    this.currentView() === "fit" || this.continuous()
      ? ganttFitRange(this.tasks() ?? [], { calendar: this.calendar(), now: this.nowDate() })
      : null,
  );
  private readonly fitRange = computed(() => (this.currentView() === "fit" ? this.planSpan() : null));
  protected readonly effectiveHeaderGroups = computed(() => this.headerGroups() ?? this.continuous());

  private readonly requestedPane = computed(() => this.columns() ?? DEFAULT_PANE);
  protected readonly paneColumns = computed<ScheduleColumn<Row>[]>(() =>
    this.requestedPane().map((key) => ({
      key,
      label: this.loc.t(PANE_LABEL[key]),
      width: PANE_PX[key],
      colIndex: COL_INDEX[key],
      className: key === "name" ? "zen-min-w-0 zen-gap-1 zen-pe-2" : "zen-px-2",
      style: key === "name" ? (row: Row) => ({ "padding-inline-start": px(8 + row.depth * INDENT_PX) }) : undefined,
      /* The avatars are decorative and "+N" hides names: the cell says who. */
      ariaLabel: key === "assignees" ? (row: Row) => (row.task.assignees?.length ? this.assigneeNames(row) : undefined) : undefined,
    })),
  );

  readonly axis = computed(() =>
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
      monthUnit: this.monthColumns(),
    }),
  );
  private readonly minGapMs = computed(() => this.axis().minGapMs);
  readonly range = computed(() => this.axis().range);

  private readonly flat = computed(() => {
    const set = this.expandedSet();
    return flattenGanttTasks<GanttTask>(this.tasks() ?? [], (task) => (set === null ? true : set.has(task.id)), this.nowDate(), {
      calendar: this.calendar(),
      minGapMs: this.minGapMs(),
      deriveFromActuals: this.deriveFromActuals(),
    });
  });
  protected readonly rows = computed(() => this.flat().rows);
  protected readonly rowId = (row: Row) => row.task.id;

  /** The key: built from the rows when asked for with `true`. */
  protected readonly legendItems = computed((): GanttLegendItem[] => {
    const legend = this.legend();
    if (!legend) return [];
    if (Array.isArray(legend)) return legend;
    const color = this.statusColor();
    return ganttLegendItems(this.rows(), (row) => ({
      label: row.task.statusLabel ?? this.loc.t(STATUS_LABEL[row.status]),
      color: color?.(row.task, row) || GANTT_STATUS_COLOR[row.status],
    }));
  });

  /** One placement per row; a milestone is a POINT. */
  readonly placements = computed(() => {
    const range = this.range();
    const map = new Map<number, PlanningPlacement>();
    for (const row of this.rows()) {
      if (!row.span) continue;
      if (row.task.milestone) {
        const at = nowPct(range, row.span.start);
        if (at !== null) map.set(row.index, { startPct: at, widthPct: 0, clippedStart: false, clippedEnd: false });
        continue;
      }
      const placement = placeAppointment(row.span, range);
      if (placement) map.set(row.index, placement);
    }
    return map;
  });

  /** In "primary", where a row with actual dates is drawn. */
  private primaryAnchor(row: Row): PlanningPlacement | null {
    if (!row.actual) return null;
    const range = this.range();
    if (!row.task.milestone) return placeAppointment(row.actual, range);
    const at = nowPct(range, row.actual.start);
    return at === null ? null : { startPct: at, widthPct: 0, clippedStart: false, clippedEnd: false };
  }

  protected readonly connectors = computed(() => {
    const dependencies = this.dependencies();
    if (!this.showDependencies() || !dependencies || dependencies.length === 0) return [];
    const { rows, rowIndexById } = this.flat();
    const axisWidth = this.axis().axisWidth;
    const placements = this.placements();
    const layout = this.actualLayout();
    const anchors = new Map<string, GanttBarAnchor>();
    /* A milestone's anchor spans the diamond, so an arrow meets its tip. */
    const halfPct = axisWidth > 0 ? (this.barPx() / 2 / axisWidth) * 100 : 0;
    for (const [id, index] of rowIndexById) {
      const row = rows[index];
      const placement = (layout === "primary" && row?.actual ? this.primaryAnchor(row) : null) ?? placements.get(index);
      if (!placement) continue;
      if (row?.task.milestone) {
        anchors.set(id, { rowIndex: index, startPct: placement.startPct - halfPct, widthPct: 2 * halfPct });
      } else {
        anchors.set(id, { rowIndex: index, startPct: placement.startPct, widthPct: placement.widthPct });
      }
    }
    return ganttConnectors(anchors, dependencies, { axisWidth, rowHeight: this.effectiveRowHeight() });
  });
  protected readonly connectorStyle = computed(() => {
    const style = this.dependencyStyle();
    return style ? (c: GanttConnector) => style(c.dependency) : undefined;
  });
  protected readonly gridRowClass = computed(() => {
    const rowClass = this.rowClass();
    return rowClass ? (row: Row) => rowClass(row.task, row) : undefined;
  });

  protected setView(next: GanttView): void {
    /* Leaving fit re-anchors, when the anchor is nowhere near the plan. */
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

  /** Called by a bar or a diamond. */
  click(row: Row): void {
    this.taskClick.emit({ task: row.task, row });
  }

  protected readonly loadingIndices = computed(() => Array.from({ length: this.loadingRows() }, (_, i) => i));
  protected readonly loadingClasses = computed(() =>
    cn("zen-flex zen-w-full zen-flex-col zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-p-3", this.userClass()),
  );
  protected readonly emptyClasses = computed(() => cn("zen-w-full", this.userClass()));

  /* ---- pane cells ---- */
  protected statusBadgeColor(row: Row): "neutral" | "info" | "error" | "success" {
    return this.tone(row) ? "neutral" : STATUS_COLOR[row.status];
  }
  protected nameClass(row: Row): string {
    return cn("zen-block zen-truncate zen-text-sm zen-text-zen-foreground", row.hasChildren && "zen-font-semibold");
  }
  protected subtitleLines(task: GanttTask): string[] {
    return task.subtitle === undefined ? [] : ([] as string[]).concat(task.subtitle);
  }
  protected initials(assignee: GanttAssignee): string {
    return initialsOf(assignee);
  }
  protected assigneeNames(row: Row): string {
    return (row.task.assignees ?? []).map((a) => a.name).join(", ");
  }
  tone(row: Row): string | undefined {
    return this.statusColor()?.(row.task, row) || undefined;
  }
  protected statusChipStyle(row: Row): Record<string, string> | null {
    const tone = this.tone(row);
    /* A tint of the caller's colour behind the foreground keeps the text's contrast. */
    return tone ? { "background-color": tint(tone, 22), color: "var(--zen-color-foreground)" } : null;
  }
  protected statusText(row: Row): string {
    return row.task.statusLabel ?? this.loc.t(STATUS_LABEL[row.status]);
  }
  protected varianceText(row: Row): string | null {
    return formatGanttVariance(row.variance);
  }
  protected varianceColor(row: Row): "neutral" | "error" | "success" {
    return row.variance === null || row.variance === 0 ? "neutral" : row.variance > 0 ? "error" : "success";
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

type Style = Record<string, string>;

/**
 * The axis half of one row — React's GanttTrack and PrimaryTrack: the planned
 * bar broken into its working pieces with its % fill and label, the actual bar
 * under it, a milestone's diamonds, or (in "primary") the actual bar as the
 * main one with the plan a dashed outline beneath. A `display: contents` host,
 * so every piece is positioned against the timeline cell exactly as React's
 * fragment is. Reads the chart's settings from the Gantt it is rendered in.
 */
@Component({
  selector: "zen-gantt-track",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (primary(); as p) {
      @if (p.plan; as plan) {
        <span aria-hidden="true" data-gantt-plan="" [class]="plan.class" [style]="plan.style"></span>
        @if (plan.label; as label) {
          <span aria-hidden="true" [class]="besideClass" [style]="label.style">{{ label.text }}</span>
        }
      }
      @if (p.main; as m) {
        <button
          type="button"
          tabindex="-1"
          data-gantt-bar=""
          data-gantt-actual=""
          [attr.data-gantt-actual-open]="m.open ? '' : null"
          [class]="m.class"
          [style]="m.style"
          [attr.title]="m.title"
          (click)="g.click(row())"
        >
          <span class="zen-sr-only">{{ m.sr }}</span>
          @if (m.fill; as fill) {
            <span aria-hidden="true" [class]="fill.class" [style]="fill.style"></span>
          }
          @if (m.inside) {
            <span aria-hidden="true" [class]="pillClass" [style.background-color]="pillBg">{{ m.inside }}</span>
          }
          @if (m.accent) {
            <span aria-hidden="true" data-gantt-accent="" class="zen-absolute zen-inset-y-0 zen-start-0 zen-w-1 zen-rounded-s-zen-sm" [style.background-color]="m.accent"></span>
          }
        </button>
        @if (m.outside; as label) {
          <span aria-hidden="true" [class]="besideClass" [style]="label.style">{{ label.text }}</span>
        }
      } @else {
        <span class="zen-sr-only">{{ p.missing }}</span>
      }
    } @else if (milestone(); as ms) {
      @if (ms.main; as m) {
        <button
          type="button"
          tabindex="-1"
          data-gantt-bar=""
          data-gantt-milestone=""
          [attr.data-gantt-actual]="m.primary ? '' : null"
          [class]="milestoneClass"
          [style]="m.style"
          [attr.title]="m.title"
          (click)="g.click(row())"
        >
          <span class="zen-sr-only">{{ m.sr }}</span>
          <span aria-hidden="true" [attr.data-gantt-accent]="m.accent ? '' : null" [class]="m.diamondClass" [style]="m.diamondStyle"></span>
        </button>
      } @else {
        <span class="zen-sr-only">{{ ms.missing }}</span>
      }
      @if (ms.mark; as mark) {
        <span
          aria-hidden="true"
          [attr.data-gantt-actual]="mark.plan ? null : ''"
          [attr.data-gantt-plan]="mark.plan ? '' : null"
          class="zen-pointer-events-none zen-absolute zen-flex zen-items-center zen-justify-center"
          [style]="mark.style"
        >
          <span [class]="mark.innerClass" [style]="mark.innerStyle"></span>
        </span>
      }
    } @else if (bar(); as b) {
      @if (b.placed; as bp) {
        <button
          type="button"
          tabindex="-1"
          data-gantt-bar=""
          [class]="bp.class"
          [style]="bp.style"
          [attr.title]="bp.title"
          (click)="g.click(row())"
        >
          <span class="zen-sr-only">{{ bp.sr }}</span>
          @for (piece of bp.pieces; track piece.key) {
            <span aria-hidden="true" [class]="piece.class" [style]="piece.style">
              @if (piece.fill; as fill) {
                <span [class]="fill.class" [style]="fill.style"></span>
              }
            </span>
          }
          @if (bp.fill; as fill) {
            <span aria-hidden="true" [class]="fill.class" [style]="fill.style"></span>
          }
          @if (bp.inside; as label) {
            <span aria-hidden="true" [class]="label.class" [style.background-color]="label.pill ? pillBg : null">{{ label.text }}</span>
          }
          @if (bp.accent) {
            <span aria-hidden="true" data-gantt-accent="" class="zen-absolute zen-inset-y-0 zen-start-0 zen-w-1 zen-rounded-s-zen-sm" [style.background-color]="bp.accent"></span>
          }
        </button>
        @if (bp.outside; as label) {
          <span aria-hidden="true" [class]="outsideClass" [style]="label.style">{{ label.text }}</span>
        }
      } @else {
        <span class="zen-sr-only">{{ b.missing }}</span>
      }
      @if (b.actual; as a) {
        <span aria-hidden="true" data-gantt-actual="" [attr.data-gantt-actual-open]="a.open ? '' : null" [class]="a.class" [style]="a.style">
          @if (a.fill; as fill) {
            <span [class]="fill.class" [style]="fill.style"></span>
          }
          @if (a.inside) {
            <span [class]="pillClass" [style.background-color]="pillBg">{{ a.inside }}</span>
          }
        </span>
        @if (a.outside; as label) {
          <span aria-hidden="true" [class]="besideClass" [style]="label.style">{{ label.text }}</span>
        }
      }
    }
  `,
})
class GanttTrack {
  readonly row = input.required<Row>();
  readonly axisWidth = input.required<number>();

  protected readonly g = inject(Gantt);
  private readonly loc = injectLocale();

  protected readonly pillClass = cn(LABEL_TEXT, LABEL_PILL_CLASS);
  protected readonly pillBg = LABEL_PILL_BG;
  protected readonly besideClass = cn("zen-pointer-events-none", LABEL_TEXT, "zen-text-zen-muted-fg");
  protected readonly outsideClass = cn(LABEL_TEXT, "zen-text-zen-muted-fg");
  protected readonly milestoneClass = cn("zen-absolute zen-flex zen-items-center zen-justify-center zen-rounded-zen-sm", BAR_FOCUS);

  /** Everything the three shapes read, resolved once per change. */
  private readonly ctx = computed(() => {
    const g = this.g;
    const row = this.row();
    const task = row.task;
    return {
      row,
      task,
      range: g.range(),
      axisWidth: this.axisWidth(),
      rowHeight: g.effectiveRowHeight(),
      barPx: g.barPx(),
      layout: g.actualLayout(),
      progressOn: g.progressOn(),
      placement: g.placements().get(row.index) ?? null,
      barClass: g.barClass()?.(task) || undefined,
      accent: g.barAccent()?.(task) || undefined,
      tone: g.statusColor()?.(task, row) || undefined,
      plannedLabel: g.barLabel()?.(task, row) || undefined,
      actualLabel: g.actualBarLabel()?.(task, row) || undefined,
      actualClass: g.actualBarClass()?.(task) || undefined,
      actualColor: g.actualBarColor()?.(task) || undefined,
      clickable: g.clickable,
    };
  });

  private status(status: GanttTaskStatus): string {
    return this.loc.t(STATUS_LABEL[status]);
  }
  private actualSentence(row: Row): string {
    const a = row.actual!;
    return a.open
      ? this.loc.t("gantt.actualRunning", { start: formatDay(a.start) })
      : this.loc.t("gantt.actualSpan", { start: formatDay(a.start), end: formatDay(a.end) });
  }
  private missing(row: Row, extra: string | null): string {
    return `${row.span ? this.loc.t("gantt.notInRange") : this.loc.t("gantt.noDates")}${extra ? `, ${extra}` : ""}`;
  }

  /** "primary": the ACTUAL bar is the bar; the plan a dashed outline beneath. */
  protected readonly primary = computed(() => {
    const c = this.ctx();
    const { row, task, range, axisWidth } = c;
    if (c.layout !== "primary" || !row.actual || task.milestone) return null;
    const actual = row.actual;
    const geo = ganttActualLayout(c.rowHeight, c.barPx, "primary");
    const main = placeAppointment(actual, range);
    const actualText = this.actualSentence(row);
    const progress = row.progress ?? 0;
    const pct = `${Math.round(progress)}%`;
    const color = c.actualColor ?? c.tone;
    const mainLabel = c.actualLabel ?? (row.progress !== null ? pct : null);
    const mainWidthPx = main ? (main.widthPct / 100) * axisWidth : 0;
    const labelInside = !!mainLabel && (c.actualLabel ? ganttLabelFits(mainLabel, mainWidthPx) : mainWidthPx >= LABEL_MIN_PX);
    const beside = (startPct: number, widthPct: number, text: string): Style =>
      ((100 - startPct - widthPct) / 100) * axisWidth < ganttLabelPx(text)
        ? { "inset-inline-end": `calc(${100 - startPct}% + 4px)` }
        : { "inset-inline-start": `calc(${startPct + widthPct}% + 4px)` };
    const title = [
      task.name,
      actualText,
      row.span
        ? this.loc.t("gantt.barSpan", { start: formatDay(row.span.start), end: formatDay(row.span.end), status: this.status(row.status) })
        : null,
    ]
      .filter(Boolean)
      .join(" · ");
    const placement = c.placement;
    return {
      plan: placement
        ? {
            class: cn(
              "zen-pointer-events-none zen-absolute zen-rounded-zen-sm zen-border zen-border-dashed zen-border-zen-muted-fg",
              placement.clippedStart && "zen-rounded-s-none",
              placement.clippedEnd && "zen-rounded-e-none",
              c.barClass,
            ),
            style: { ...pctStyle(placement.startPct, placement.widthPct), top: px(geo.actualTop), height: px(geo.actualHeight) },
            label: c.plannedLabel
              ? {
                  text: c.plannedLabel,
                  style: { ...beside(placement.startPct, placement.widthPct, c.plannedLabel), top: px(geo.actualTop), height: px(geo.actualHeight) },
                }
              : null,
          }
        : null,
      main: main
        ? {
            open: actual.open,
            class: cn(
              "zen-absolute zen-overflow-hidden zen-rounded-zen-sm zen-border",
              BAR_FOCUS,
              !color && BAR_CLASS[row.status],
              main.clippedStart && "zen-rounded-s-none zen-border-s-0",
              (main.clippedEnd || actual.open) && "zen-rounded-e-none",
              c.clickable && "hover:zen-brightness-95",
              c.actualClass,
            ),
            style: {
              ...pctStyle(main.startPct, main.widthPct),
              top: px(geo.barTop),
              height: px(geo.barHeight),
              ...(color ? softSkin(color) : {}),
            } as Style,
            title,
            sr: `${
              row.span
                ? this.loc.t(row.progress === null ? "gantt.barSpan" : "gantt.barSpanProgress", {
                    start: formatDay(row.span.start),
                    end: formatDay(row.span.end),
                    status: this.status(row.status),
                    percent: Math.round(progress),
                  })
                : this.loc.t("gantt.noDates")
            }, ${actualText}`,
            fill:
              row.progress !== null
                ? {
                    class: cn("zen-absolute zen-inset-y-0 zen-start-0", !color && FILL_CLASS[row.status]),
                    style: { width: `${progress}%`, ...(color ? { "background-color": color } : {}) } as Style,
                  }
                : null,
            inside: labelInside ? mainLabel : null,
            accent: c.accent ?? null,
            outside:
              mainLabel && !labelInside
                ? {
                    text: mainLabel,
                    style: { ...beside(main.startPct, main.widthPct, mainLabel), top: px(geo.barTop), height: px(geo.barHeight) },
                  }
                : null,
          }
        : null,
      missing: `${row.span ? this.loc.t("gantt.notInRange") : this.loc.t("gantt.noDates")}, ${actualText}`,
    };
  });

  /** A milestone: one date, a diamond centred on it; a second, smaller one beneath. */
  protected readonly milestone = computed(() => {
    const c = this.ctx();
    const { row, task, range } = c;
    if (!task.milestone) return null;
    const mgeo = ganttMilestoneLayout(c.rowHeight, c.barPx, c.layout);
    const primaryMilestone = c.layout === "primary" && !!row.actual;
    const actualPct = row.actual ? nowPct(range, row.actual.start) : null;
    const plannedPct = c.placement?.startPct ?? null;
    const mainPct = primaryMilestone ? actualPct : plannedPct;
    const markPct = primaryMilestone ? plannedPct : actualPct;
    const actualOn = row.actual ? this.loc.t("gantt.actualOn", { date: formatDay(row.actual.start) }) : null;
    const markColor = c.actualColor ?? c.tone;
    const fillClass = c.tone ? "" : FILL_CLASS[row.status];
    const side = mgeo.mainSize / Math.SQRT2;
    const markSide = mgeo.markSize / Math.SQRT2;
    return {
      main:
        row.span && mainPct !== null
          ? {
              primary: primaryMilestone,
              style: {
                "inset-inline-start": `calc(${mainPct}% - ${mgeo.mainSize / 2}px)`,
                top: px(mgeo.mainTop),
                width: px(mgeo.mainSize),
                height: px(mgeo.mainSize),
              },
              title: [task.name, formatDay(row.span.start), actualOn].filter(Boolean).join(" · "),
              sr: [this.loc.t("gantt.milestone", { date: formatDay(row.span.start), status: this.status(row.status) }), actualOn]
                .filter(Boolean)
                .join(", "),
              accent: !!c.accent,
              diamondClass: cn("zen-block zen-shrink-0 zen-rotate-45 zen-rounded-[2px]", fillClass, c.barClass),
              diamondStyle: {
                width: px(side),
                height: px(side),
                ...(c.tone ? { "background-color": c.tone } : {}),
                ...(primaryMilestone && c.actualColor ? { "background-color": c.actualColor } : {}),
                /* An accent is a border INSIDE the diamond, so the arrows still meet its tips. */
                ...(c.accent ? { "box-sizing": "border-box", "border-width": "2px", "border-style": "solid", "border-color": c.accent } : {}),
              } as Style,
            }
          : null,
      missing: this.missing(row, actualOn),
      mark:
        markPct !== null && (primaryMilestone || !!row.actual)
          ? {
              plan: primaryMilestone,
              style: {
                "inset-inline-start": `calc(${markPct}% - ${mgeo.markSize / 2}px)`,
                top: px(mgeo.markTop),
                width: px(mgeo.markSize),
                height: px(mgeo.markSize),
              },
              innerClass: cn(
                "zen-block zen-shrink-0 zen-rotate-45 zen-rounded-[1px]",
                primaryMilestone ? "zen-border zen-border-zen-muted-fg" : cn(!markColor && FILL_CLASS[row.status], c.actualClass),
              ),
              innerStyle: {
                width: px(markSide),
                height: px(markSide),
                ...(!primaryMilestone && markColor ? { "background-color": markColor } : {}),
              } as Style,
            }
          : null,
    };
  });

  /** The bar: broken into pieces where work stops, its actual bar beneath. */
  protected readonly bar = computed(() => {
    const c = this.ctx();
    const { row, task, range, axisWidth, placement, tone } = c;
    if (task.milestone || (c.layout === "primary" && row.actual)) return null;
    const geo = ganttActualLayout(c.rowHeight, c.barPx, c.layout);
    const actualPlacement = row.actual ? placeAppointment(row.actual, range) : null;
    const actualText = row.actual ? this.actualSentence(row) : "";
    const progress = row.progress ?? 0;
    const pct = `${Math.round(progress)}%`;

    /* Which bar carries the progress — and with it the status colour. */
    const progressOnActual = c.progressOn === "actual" && !!row.actual;
    const plannedFill = row.progress !== null && !progressOnActual;
    const plannedSkinClass = progressOnActual ? BAR_CLASS["not-started"] : tone ? "" : BAR_CLASS[row.status];
    const plannedSkinStyle: Style = !progressOnActual && tone ? softSkin(tone) : {};
    const fillClass = tone ? "" : FILL_CLASS[row.status];
    const fillStyle: Style = tone ? { "background-color": tone } : {};

    /* The actual bar: SOLID by default; the planned bar's soft look when it carries the progress. */
    const actualTone = c.actualColor ?? tone;
    const actualWidthPx = actualPlacement ? (actualPlacement.widthPct / 100) * axisWidth : 0;
    const actualFill = progressOnActual && row.progress !== null;
    const actualLabelText = c.actualLabel ?? (actualFill ? pct : null);
    /* Inside only when it fits AND the bar is tall enough for a line of text. */
    const actualLabelInside = !!actualLabelText && geo.actualHeight >= 12 && ganttLabelFits(actualLabelText, actualWidthPx);
    const actualEndPct = actualPlacement ? actualPlacement.startPct + actualPlacement.widthPct : 0;
    const actualLabelBefore = ((100 - actualEndPct) / 100) * axisWidth < ganttLabelPx(actualLabelText ?? "");
    const actual = actualPlacement
      ? {
          open: !!row.actual?.open,
          class: cn(
            "zen-pointer-events-none zen-absolute zen-overflow-hidden zen-rounded-zen-sm",
            progressOnActual ? cn("zen-border", !actualTone && BAR_CLASS[row.status]) : !actualTone && FILL_CLASS[row.status],
            actualPlacement.clippedStart && "zen-rounded-s-none",
            (actualPlacement.clippedEnd || row.actual?.open) && "zen-rounded-e-none",
            c.actualClass,
          ),
          style: {
            ...pctStyle(actualPlacement.startPct, actualPlacement.widthPct),
            top: px(geo.actualTop),
            height: px(geo.actualHeight),
            ...(actualTone ? (progressOnActual ? softSkin(actualTone) : { "background-color": actualTone }) : {}),
          } as Style,
          fill: actualFill
            ? {
                class: cn("zen-absolute zen-inset-y-0 zen-start-0", !actualTone && FILL_CLASS[row.status]),
                style: { width: `${progress}%`, ...(actualTone ? { "background-color": actualTone } : {}) } as Style,
              }
            : null,
          inside: actualLabelInside ? actualLabelText : null,
          outside:
            actualLabelText && !actualLabelInside
              ? {
                  text: actualLabelText,
                  style: {
                    ...(actualLabelBefore
                      ? { "inset-inline-end": `calc(${100 - actualPlacement.startPct}% + 4px)` }
                      : { "inset-inline-start": `calc(${actualEndPct}% + 4px)` }),
                    top: px(geo.actualTop),
                    height: px(geo.actualHeight),
                  } as Style,
                }
              : null,
        }
      : null;

    if (!placement || !row.span) return { placed: null, missing: this.missing(row, actualText || null), actual };

    /* The planned bar's label: the caller's text, else the "60%" it always had. */
    const plannedText = c.plannedLabel ?? (plannedFill ? pct : null);
    const widthPx = (placement.widthPct / 100) * axisWidth;
    const labelOutside = c.plannedLabel ? !ganttLabelFits(c.plannedLabel, widthPx) : widthPx < LABEL_MIN_PX;
    const labelOnFill = plannedFill && !labelOutside && progress >= LABEL_MAX_PCT;
    const endPct = placement.startPct + placement.widthPct;
    const labelBefore = ((100 - endPct) / 100) * axisWidth < (c.plannedLabel ? ganttLabelPx(c.plannedLabel) : LABEL_OUTSIDE_PX);
    const pieces = this.pieces(row, progress);
    const span = row.span;

    return {
      missing: "",
      actual,
      placed: {
        class: cn(
          "zen-absolute zen-rounded-zen-sm",
          BAR_FOCUS,
          /* Drawn as pieces, the button is only the hit area and the focus ring. */
          pieces === null && cn("zen-overflow-hidden zen-border", plannedSkinClass, c.barClass),
          /* Square off a cut edge so a bar continuing past the view does not look like it ends. */
          pieces === null && placement.clippedStart && "zen-rounded-s-none zen-border-s-0",
          pieces === null && placement.clippedEnd && "zen-rounded-e-none zen-border-e-0",
          c.clickable && "hover:zen-brightness-95",
        ),
        style: {
          ...pctStyle(placement.startPct, placement.widthPct),
          top: px(geo.barTop),
          height: px(geo.barHeight),
          ...(pieces === null ? plannedSkinStyle : {}),
        } as Style,
        title: `${task.name} · ${formatDay(span.start)} – ${formatDay(span.end)}${row.progress === null ? "" : ` · ${pct}`}${
          actualText ? ` · ${actualText}` : ""
        }`,
        sr: `${this.loc.t(row.progress === null ? "gantt.barSpan" : "gantt.barSpanProgress", {
          start: formatDay(span.start),
          end: formatDay(span.end),
          status: this.status(row.status),
          percent: Math.round(progress),
        })}${actualText ? `, ${actualText}` : ""}`,
        /* The gaps are left transparent so the shaded non-working column shows through. */
        pieces: (pieces ?? []).map((piece) => ({
          key: piece.key,
          class: cn("zen-absolute zen-inset-y-0 zen-overflow-hidden", plannedSkinClass, "zen-rounded-zen-sm zen-border", c.barClass),
          style: { ...pctStyle(piece.startPct, piece.widthPct), ...plannedSkinStyle } as Style,
          fill:
            plannedFill && piece.fillPct > 0
              ? { class: cn("zen-absolute zen-inset-y-0 zen-start-0", fillClass), style: { width: `${piece.fillPct}%`, ...fillStyle } as Style }
              : null,
        })),
        fill:
          pieces === null && plannedFill
            ? { class: cn("zen-absolute zen-inset-y-0 zen-start-0", fillClass), style: { width: `${progress}%`, ...fillStyle } as Style }
            : null,
        inside:
          plannedText && !labelOutside
            ? {
                text: plannedText,
                pill: !!c.plannedLabel,
                class: cn(
                  LABEL_TEXT,
                  c.plannedLabel
                    ? LABEL_PILL_CLASS
                    : labelOnFill
                      ? cn("zen-inset-y-0 zen-start-1", tone ? "zen-text-zen-foreground" : FILL_TEXT_CLASS[row.status])
                      : "zen-inset-y-0 zen-end-1 zen-text-zen-foreground",
                ),
              }
            : null,
        /* Last, so it sits over the fill: the stripe is the row's identity. */
        accent: c.accent ?? null,
        outside:
          plannedText && labelOutside
            ? {
                text: plannedText,
                style: {
                  ...(labelBefore
                    ? { "inset-inline-end": `calc(${100 - placement.startPct}% + 4px)` }
                    : { "inset-inline-start": `calc(${endPct}% + 4px)` }),
                  top: px(geo.barTop),
                  height: px(geo.barHeight),
                } as Style,
              }
            : null,
      },
    };
  });

  /**
   * The bar's working stretches, as percentages OF THE VISIBLE BAR, with the
   * progress fill handed out along them by working duration.
   */
  private pieces(row: Row, progress: number): Array<{ key: number; startPct: number; widthPct: number; fillPct: number }> | null {
    if (!row.segments || !row.span) return null;
    const range = this.ctx().range;
    const from = Math.max(row.span.start.getTime(), range.start.getTime());
    const to = Math.min(row.span.end.getTime(), range.end.getTime());
    const total = to - from;
    if (total <= 0) return null;
    const allDurations = row.segments.map((seg) => seg.end.getTime() - seg.start.getTime());
    const workingTotal = allDurations.reduce((a, b) => a + b, 0);
    let remaining = (workingTotal * progress) / 100;
    const out: Array<{ key: number; startPct: number; widthPct: number; fillPct: number }> = [];
    row.segments.forEach((seg, i) => {
      const done = Math.max(0, Math.min(remaining, allDurations[i]));
      remaining -= done;
      const segStart = Math.max(seg.start.getTime(), from);
      const segEnd = Math.min(seg.end.getTime(), to);
      if (segEnd <= segStart) return;
      const visible = segEnd - segStart;
      const fillVisible = Math.max(0, Math.min(done - (segStart - seg.start.getTime()), visible));
      out.push({
        key: segStart,
        startPct: ((segStart - from) / total) * 100,
        widthPct: (visible / total) * 100,
        fillPct: visible > 0 ? (fillVisible / visible) * 100 : 0,
      });
    });
    return out.length > 0 ? out : null;
  }
}

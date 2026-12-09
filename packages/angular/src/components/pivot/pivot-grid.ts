import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { PivotLayout } from "@algorisys/zen-ui-core/pivot";
import { injectLocale } from "../locale/locale";

export type PivotTotalCell = { value: unknown; isLoading?: boolean } | null;

export interface PivotTotals {
  /** How many totals columns — usually one per value field. Default 1. */
  columns?: number;
  /** Totals column i's header. Default "Total". */
  columnHeader?: (i: number) => string;
  /** Row `row`'s total in totals column i. */
  row?: (row: number, i: number) => PivotTotalCell;
  /** Column `col`'s total, in the totals row. */
  column?: (col: number) => PivotTotalCell;
  /** Where the totals row meets totals column i. */
  grand?: (i: number) => PivotTotalCell;
  /** The totals row's label. Default "Total". */
  label?: string;
}

export interface PivotVisibleRange {
  rowStart: number;
  rowEnd: number;
  colStart: number;
  colEnd: number;
}

type CellAccessor = (row: number, col: number) => { value: unknown; isLoading?: boolean } | null;
type RowHeaderAccessor = (
  row: number,
  depth: number,
) => { value: string; rowSpan?: number; isVisible?: boolean; isLoading?: boolean } | null;
type ColHeaderAccessor = (
  depth: number,
  col: number,
) => { value: string; colSpan?: number; isVisible?: boolean; isLoading?: boolean } | null;

const SKELETON_BAR = "zen-rounded-zen-sm zen-bg-zen-muted-fg motion-safe:zen-animate-pulse";
const STICKY_CORNER =
  "zen-sticky zen-z-30 zen-box-border zen-border-e zen-border-zen-border zen-bg-zen-muted zen-shadow-[1px_0_0_0_var(--zen-border)]";
const STICKY_ROW_LABEL =
  "zen-sticky zen-z-20 zen-border-e zen-border-zen-border zen-shadow-[1px_0_0_0_var(--zen-border)]";
/** TanStack Virtual's default in React's grid. */
const OVERSCAN = 6;

/** What a value cell / totals cell shows: a skeleton while loading, "-" for nothing. */
interface Shown {
  loading: boolean;
  text: string;
}
const shown = (cell: PivotTotalCell): Shown =>
  cell?.isLoading ? { loading: true, text: "" } : { loading: false, text: String((cell?.value as string) ?? "-") };

/**
 * PivotGrid — the Angular port of React's `<PivotGrid>`: a table windowed in
 * BOTH directions.
 *
 *   <zen-pivot-grid [layout]="layout" [totalRows]="rows" [totalCols]="cols"
 *     [rowHeaderDepth]="2" [colHeaderDepth]="3"
 *     [getCell]="getCell" [getRowHeader]="getRowHeader" [getColHeader]="getColHeader" />
 *
 * It never sees your data: it works out which coordinates are visible and asks
 * for those. Rows are windowed as React's TanStack virtualizer does (the rows
 * under the viewport plus 6 either side, spacer rows above and below), columns
 * by hand from the scroll offset (4 either side), as in React. A getter that
 * reads a signal re-renders the cells when the signal changes.
 *
 * Not role="grid": a native <table> already means table semantics, and
 * role="grid" is a contract (arrow-key navigation) it does not keep.
 *
 * React's `headerClassName` / `rowHeaderClassName` are `headerClass` /
 * `rowHeaderClass` (Angular's names for a class string); `onVisibleRangeChange`
 * is `(visibleRangeChange)`, emitted when the window changes.
 */
@Component({
  selector: "zen-pivot-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[style.height]": "heightCss()",
    "[attr.label]": "null",
    "[attr.height]": "null",
  },
  template: `
    <div
      #scroller
      class="zen-min-h-0 zen-w-full zen-min-w-0 zen-flex-1 zen-overflow-auto zen-overscroll-contain zen-border-l zen-border-t zen-border-zen-border zen-bg-zen-background"
      role="region"
      [attr.aria-label]="label() ?? locale.t('pivot.grid')"
      tabindex="0"
      (scroll)="onScroll()"
    >
      <table
        class="zen-w-max zen-min-w-full zen-shrink-0 zen-border-separate zen-border-spacing-0 zen-text-zen-foreground"
        style="border-collapse: separate"
        [style.width.px]="tableWidth()"
      >
        <thead class="zen-bg-zen-muted">
          @for (h of headerRows(); track h) {
            <tr>
              @for (depth of rowDepths(); track depth) {
                <th
                  scope="col"
                  [class]="cornerClass()"
                  [style.inset-inline-start]="stickyStart(depth)"
                  [style.position]="stickyHeader() ? 'sticky' : null"
                  [style.top]="stickyHeader() ? h * rowHeight() + 'px' : null"
                  [style.height.px]="rowHeight()"
                  [style.min-height.px]="rowHeight()"
                  [style.max-height.px]="rowHeight()"
                  [style.width.px]="rowHeaderWidth()"
                  [style.min-width.px]="rowHeaderWidth()"
                  [style.max-width.px]="rowHeaderWidth()"
                >
                  @if (h === headerRows().length - 1) {
                    <span class="zen-mt-auto zen-block" [attr.title]="rowFieldName(depth)">{{ rowFieldName(depth) }}</span>
                  }
                </th>
              }
              @if (cols().padLeft > 0) {
                <th
                  aria-hidden="true"
                  [class]="padHeadClass()"
                  [style.position]="stickyHeader() ? 'sticky' : null"
                  [style.top]="stickyHeader() ? h * rowHeight() + 'px' : null"
                  [style.height.px]="rowHeight()"
                  [style.min-height.px]="rowHeight()"
                  [style.max-height.px]="rowHeight()"
                  [style.width.px]="cols().padLeft"
                  [style.min-width.px]="cols().padLeft"
                ></th>
              }
              @for (head of colHeaders()[h]; track head.col) {
                <th
                  scope="col"
                  [attr.colspan]="head.span"
                  [class]="colHeadClass()"
                  [style.width.px]="colWidth() * head.span"
                  [style.min-width.px]="colWidth() * head.span"
                  [style.max-width.px]="colWidth() * head.span"
                  [style.height.px]="rowHeight()"
                  [style.min-height.px]="rowHeight()"
                  [style.max-height.px]="rowHeight()"
                  [style.position]="stickyHeader() ? 'sticky' : null"
                  [style.top]="stickyHeader() ? h * rowHeight() + 'px' : null"
                >@if (head.loading) {<div [class]="skeletonWide"></div>} @else {<ng-container>{{ head.text }}</ng-container>}</th>
              }
              @if (cols().padRight > 0) {
                <th
                  aria-hidden="true"
                  [class]="padRightHeadClass()"
                  [style.width.px]="cols().padRight"
                  [style.min-width.px]="cols().padRight"
                ></th>
              }
              @if (h === 0) {
                @for (i of totalsIdx(); track i) {
                  <th
                    scope="col"
                    data-pivot-total="column"
                    [attr.rowspan]="headerRows().length"
                    [class]="totalsHeadClass()"
                    [style.inset-inline-end.px]="totalsEnd(i)"
                    [style.width.px]="colWidth()"
                    [style.min-width.px]="colWidth()"
                    [style.max-width.px]="colWidth()"
                  >{{ totals()?.columnHeader?.(i) ?? locale.t("pivot.total") }}</th>
                }
              }
            </tr>
          }
        </thead>

        <tbody>
          @if (window().padTop > 0) {
            <tr aria-hidden="true">
              <td class="zen-border-0 zen-p-0" [style.height.px]="window().padTop"></td>
            </tr>
          }
          @for (row of bodyRows(); track row.index) {
            <tr class="zen-border-b zen-border-zen-border">
              @for (label of row.labels; track label.depth) {
                <th
                  scope="row"
                  [attr.rowspan]="label.span"
                  [class]="label.classes"
                  [style.inset-inline-start]="stickyStart(label.depth)"
                  [style.width.px]="rowHeaderWidth()"
                  [style.min-width.px]="rowHeaderWidth()"
                  [style.max-width.px]="rowHeaderWidth()"
                >
                  @if (label.loading) {
                    <div [class]="skeletonHalf"></div>
                  } @else {
                    <span class="zen-block" [attr.title]="label.title">{{ label.text }}</span>
                  }
                </th>
              }
              @if (cols().padLeft > 0) {
                <td aria-hidden="true" [class]="'zen-border-0 zen-p-0 ' + row.stripe" [style.width.px]="cols().padLeft"></td>
              }
              @for (c of row.cells; track c.col) {
                <td
                  [class]="row.cellClass"
                  [style.width.px]="colWidth()"
                  [style.min-width.px]="colWidth()"
                  [style.max-width.px]="colWidth()"
                >@if (c.loading) {<div [class]="skeletonEnd"></div>} @else {<ng-container>{{ c.text }}</ng-container>}</td>
              }
              @if (cols().padRight > 0) {
                <td aria-hidden="true" [class]="'zen-border-0 zen-p-0 ' + row.stripe" [style.width.px]="cols().padRight"></td>
              }
              @for (t of row.totals; track t.i) {
                <td
                  data-pivot-total="row"
                  [class]="row.totalClass"
                  [style.inset-inline-end.px]="totalsEnd(t.i)"
                  [style.width.px]="colWidth()"
                  [style.min-width.px]="colWidth()"
                  [style.max-width.px]="colWidth()"
                >@if (t.loading) {<div [class]="skeletonEnd"></div>} @else {<ng-container>{{ t.text }}</ng-container>}</td>
              }
            </tr>
          }
          @if (window().padBottom > 0) {
            <tr aria-hidden="true">
              <td class="zen-border-0 zen-p-0" [style.height.px]="window().padBottom"></td>
            </tr>
          }
        </tbody>

        @if (totals()?.column) {
          <tfoot>
            <tr data-pivot-total="totals-row">
              @if (rowHeaderDepth() > 0) {
                <th
                  scope="row"
                  [attr.colspan]="rowHeaderDepth()"
                  class="zen-sticky zen-bottom-0 zen-z-30 zen-border-t zen-border-e zen-border-zen-border zen-bg-zen-muted zen-px-2 zen-py-1 zen-text-start zen-text-xs zen-font-semibold zen-text-zen-foreground"
                  style="inset-inline-start: 0px"
                  [style.height.px]="rowHeight()"
                  [style.min-height.px]="rowHeight()"
                  [style.max-height.px]="rowHeight()"
                >{{ totals()?.label ?? locale.t("pivot.total") }}</th>
              }
              @if (cols().padLeft > 0) {
                <td
                  aria-hidden="true"
                  class="zen-sticky zen-bottom-0 zen-z-10 zen-border-0 zen-bg-zen-muted zen-p-0"
                  [style.width.px]="cols().padLeft"
                ></td>
              }
              @for (c of footCells(); track c.col) {
                <td
                  class="zen-sticky zen-bottom-0 zen-z-10 zen-truncate zen-border-t zen-border-e zen-border-zen-border zen-bg-zen-muted zen-px-2 zen-py-1 zen-text-end zen-text-sm zen-font-semibold zen-tabular-nums"
                  [style.width.px]="colWidth()"
                  [style.min-width.px]="colWidth()"
                  [style.max-width.px]="colWidth()"
                  [style.height.px]="rowHeight()"
                  [style.min-height.px]="rowHeight()"
                  [style.max-height.px]="rowHeight()"
                >@if (c.loading) {<div [class]="skeletonEnd"></div>} @else {<ng-container>{{ c.text }}</ng-container>}</td>
              }
              @if (cols().padRight > 0) {
                <td
                  aria-hidden="true"
                  class="zen-sticky zen-bottom-0 zen-z-10 zen-border-0 zen-bg-zen-muted zen-p-0"
                  [style.width.px]="cols().padRight"
                ></td>
              }
              @for (g of grandCells(); track g.i) {
                <td
                  data-pivot-total="grand"
                  class="zen-sticky zen-bottom-0 zen-z-30 zen-truncate zen-border-t zen-border-s zen-border-zen-border zen-bg-zen-muted zen-px-2 zen-py-1 zen-text-end zen-text-sm zen-font-semibold zen-tabular-nums"
                  [style.inset-inline-end.px]="totalsEnd(g.i)"
                  [style.width.px]="colWidth()"
                  [style.min-width.px]="colWidth()"
                  [style.max-width.px]="colWidth()"
                  [style.height.px]="rowHeight()"
                  [style.min-height.px]="rowHeight()"
                  [style.max-height.px]="rowHeight()"
                >@if (g.loading) {<div [class]="skeletonEnd"></div>} @else {<ng-container>{{ g.text }}</ng-container>}</td>
              }
            </tr>
          </tfoot>
        }
      </table>
    </div>
  `,
})
export class PivotGrid {
  readonly layout = input.required<PivotLayout>();
  readonly totalRows = input.required({ transform: numberAttribute });
  readonly totalCols = input.required({ transform: numberAttribute });
  readonly rowHeaderDepth = input.required({ transform: numberAttribute });
  readonly colHeaderDepth = input.required({ transform: numberAttribute });
  readonly getCell = input.required<CellAccessor>();
  readonly getRowHeader = input.required<RowHeaderAccessor>();
  readonly getColHeader = input.required<ColHeaderAccessor>();
  readonly rowHeight = input(25, { transform: numberAttribute });
  readonly colWidth = input(200, { transform: numberAttribute });
  readonly rowHeaderWidth = input(160, { transform: numberAttribute });
  /** Names the grid for a screen reader. */
  readonly label = input<string>();
  /**
   * Grand totals, asked for like the cells: `row` draws the totals columns
   * (pinned to the end edge), `column` the totals row (pinned to the bottom),
   * `grand` where they meet. The grid sums nothing itself.
   */
  readonly totals = input<PivotTotals>();
  /** The grid's height (px, or any CSS length). Default: fills its parent. */
  readonly height = input<number | string>();
  /** Classes for every column-header cell (the corner and the totals header too), after their own. */
  readonly headerClass = input<string>("");
  /** Classes for every row-label cell, after their own. */
  readonly rowHeaderClass = input<string>("");
  /** Keep the column headers at the top while the grid scrolls down. Default true. */
  readonly stickyHeader = input(true, { transform: booleanAttribute });
  /** Keep the row labels at the start edge while the grid scrolls sideways. Default true. */
  readonly stickyRowHeaders = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** The rows and columns on screen (overscan included) changed: fetch them here. */
  readonly visibleRangeChange = output<PivotVisibleRange>();

  protected readonly locale = injectLocale();
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>("scroller");
  private readonly scrollLeft = signal(0);
  private readonly scrollTop = signal(0);
  private readonly viewportWidth = signal(0);
  private readonly viewportHeight = signal(0);

  protected readonly classes = computed(() =>
    cn("zen-flex zen-h-full zen-w-full zen-min-h-0 zen-min-w-0 zen-flex-col zen-gap-2", this.userClass()),
  );
  protected readonly heightCss = computed(() => {
    const h = this.height();
    return h === undefined ? null : typeof h === "number" ? `${h}px` : h;
  });

  protected readonly skeletonWide = cn("zen-h-3 zen-w-full", SKELETON_BAR);
  protected readonly skeletonHalf = cn("zen-h-3 zen-w-1/2", SKELETON_BAR);
  protected readonly skeletonEnd = cn("zen-ml-auto zen-h-3 zen-w-10", SKELETON_BAR);
  protected readonly cornerClass = computed(() =>
    cn(
      STICKY_CORNER,
      "zen-px-2 zen-py-1 zen-text-start zen-align-bottom zen-text-sm zen-font-medium zen-capitalize zen-text-zen-muted-fg",
      this.headerClass(),
    ),
  );
  protected readonly padHeadClass = computed(() => cn("zen-sticky zen-z-10 zen-border-0 zen-bg-zen-muted zen-p-0", this.headerClass()));
  protected readonly padRightHeadClass = computed(() => cn("zen-border-0 zen-bg-zen-muted zen-p-0", this.headerClass()));
  protected readonly colHeadClass = computed(() =>
    cn(
      "zen-sticky zen-z-10 zen-truncate zen-border-b zen-border-r zen-border-zen-border zen-bg-zen-background zen-px-2 zen-py-1 zen-text-start zen-text-xs zen-font-medium zen-text-zen-foreground",
      this.headerClass(),
    ),
  );
  protected readonly totalsHeadClass = computed(() =>
    cn(
      "zen-sticky zen-top-0 zen-z-30 zen-truncate zen-border-b zen-border-s zen-border-zen-border zen-bg-zen-muted zen-px-2 zen-py-1 zen-text-end zen-align-bottom zen-text-xs zen-font-semibold zen-text-zen-foreground",
      this.headerClass(),
    ),
  );

  private readonly frozenWidth = computed(() => this.rowHeaderDepth() * this.rowHeaderWidth());
  protected readonly rowDepths = computed(() => Array.from({ length: Math.max(0, this.rowHeaderDepth()) }, (_, d) => d));
  protected readonly headerRows = computed(() => Array.from({ length: Math.max(this.colHeaderDepth(), 1) }, (_, i) => i));
  protected readonly totalsCount = computed(() => (this.totals()?.row ? Math.max(1, this.totals()?.columns ?? 1) : 0));
  protected readonly totalsIdx = computed(() => Array.from({ length: this.totalsCount() }, (_, i) => i));
  protected readonly tableWidth = computed(
    () => this.frozenWidth() + (this.totalCols() + this.totalsCount()) * this.colWidth(),
  );

  /** The column window: React's arithmetic, from the (absolute) scroll offset. */
  protected readonly cols = computed(
    () => {
      const totalCols = this.totalCols();
      const colWidth = this.colWidth();
      if (totalCols <= 0) return { minIndex: 0, maxIndex: -1, items: [] as number[], padLeft: 0, padRight: 0 };
      // abs: a right-to-left scroller's scrollLeft runs from 0 down to negative.
      const left = Math.abs(this.scrollLeft());
      const frozen = this.frozenWidth();
      const minIndex = Math.max(0, Math.floor((left - frozen) / colWidth) - 4);
      const maxIndex = Math.min(totalCols - 1, Math.ceil((left + this.viewportWidth() - frozen) / colWidth) + 4);
      const safeMax = Math.max(minIndex, maxIndex);
      const items: number[] = [];
      for (let i = minIndex; i <= safeMax; i++) items.push(i);
      return {
        minIndex,
        maxIndex: safeMax,
        items,
        padLeft: minIndex * colWidth,
        padRight: Math.max(0, (totalCols - safeMax - 1) * colWidth),
      };
    },
    {
      equal: (a, b) =>
        a.minIndex === b.minIndex && a.maxIndex === b.maxIndex && a.padLeft === b.padLeft && a.padRight === b.padRight,
    },
  );

  /** The row window: TanStack Virtual's range (scroll offset from the scroller's top, fixed row size). */
  protected readonly window = computed(
    () => {
      const count = this.totalRows();
      const size = this.rowHeight();
      if (count <= 0 || size <= 0) return { start: 0, end: -1, padTop: 0, padBottom: 0 };
      const top = this.scrollTop();
      const height = this.viewportHeight();
      const first = Math.min(count - 1, Math.max(0, Math.floor(top / size)));
      let last = first;
      while (last < count - 1 && (last + 1) * size < top + height) last++;
      const start = Math.max(0, first - OVERSCAN);
      const end = Math.min(count - 1, last + OVERSCAN);
      return { start, end, padTop: start * size, padBottom: Math.max(0, count * size - (end + 1) * size) };
    },
    { equal: (a, b) => a.start === b.start && a.end === b.end && a.padTop === b.padTop && a.padBottom === b.padBottom },
  );

  protected readonly colHeaders = computed(() => {
    const get = this.getColHeader();
    const items = this.cols().items;
    return this.headerRows().map((h) => {
      const out: { col: number; span: number; loading: boolean; text: string }[] = [];
      for (const col of items) {
        const header = get(h, col);
        if (header?.isVisible === false) continue;
        out.push({ col, span: header?.colSpan || 1, loading: !!header?.isLoading, text: header?.value || "" });
      }
      return out;
    });
  });

  protected readonly bodyRows = computed(() => {
    const { start, end } = this.window();
    const getCell = this.getCell();
    const getRowHeader = this.getRowHeader();
    const items = this.cols().items;
    const depths = this.rowDepths();
    const totals = this.totals();
    const totalsIdx = this.totalsIdx();
    const rowHeaderClass = this.rowHeaderClass();
    const rows = [];
    for (let index = start; index <= end; index++) {
      const stripe = index % 2 === 1 ? "zen-bg-zen-muted" : "zen-bg-zen-background";
      const labels = [];
      for (const depth of depths) {
        const header = getRowHeader(index, depth);
        if (header?.isVisible === false) continue;
        labels.push({
          depth,
          span: header?.rowSpan || 1,
          loading: !!header?.isLoading,
          text: header?.value || "",
          title: header?.value ?? null,
          classes: cn(
            STICKY_ROW_LABEL,
            "zen-break-words zen-bg-zen-background zen-px-2 zen-py-1 zen-text-start zen-align-top zen-text-xs zen-font-medium zen-leading-tight zen-text-zen-foreground",
            index > 0 ? "zen-border-t zen-border-zen-border" : "zen-border-t-0",
            rowHeaderClass,
          ),
        });
      }
      rows.push({
        index,
        stripe,
        labels,
        cellClass: cn(
          "zen-truncate zen-border-b zen-border-r zen-border-zen-border zen-px-2 zen-py-1 zen-text-end zen-text-sm zen-tabular-nums",
          stripe,
        ),
        totalClass: cn(
          "zen-sticky zen-z-20 zen-truncate zen-border-b zen-border-s zen-border-zen-border zen-px-2 zen-py-1 zen-text-end zen-text-sm zen-font-semibold zen-tabular-nums",
          stripe,
        ),
        cells: items.map((col) => ({ col, ...shown(getCell(index, col)) })),
        totals: totalsIdx.map((i) => ({ i, ...shown(totals?.row?.(index, i) ?? null) })),
      });
    }
    return rows;
  });

  protected readonly footCells = computed(() => {
    const column = this.totals()?.column;
    return this.cols().items.map((col) => ({ col, ...shown(column?.(col) ?? null) }));
  });
  protected readonly grandCells = computed(() => {
    const grand = this.totals()?.grand;
    return this.totalsIdx().map((i) => ({ i, ...shown(grand?.(i) ?? null) }));
  });

  constructor() {
    // Reported when the WINDOW changes, never per scroll frame. untracked: the
    // handler is where consumers write state, and the window must not depend on it.
    effect(() => {
      const { start, end } = this.window();
      const { minIndex, maxIndex } = this.cols();
      if (end < start) return;
      untracked(() => this.visibleRangeChange.emit({ rowStart: start, rowEnd: end, colStart: minIndex, colEnd: maxIndex }));
    });

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Measured, not declared.
      const el = this.scroller().nativeElement;
      const measure = () => {
        this.viewportWidth.set(el.clientWidth);
        this.viewportHeight.set(el.clientHeight);
      };
      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  protected onScroll(): void {
    const el = this.scroller().nativeElement;
    this.scrollLeft.set(el.scrollLeft);
    this.scrollTop.set(el.scrollTop);
  }

  /** Logical, so the row labels freeze at the START edge (the right, in RTL). Unset = they scroll. */
  protected stickyStart(depth: number): string | null {
    return this.stickyRowHeaders() ? `${depth * this.rowHeaderWidth()}px` : null;
  }

  /** Totals column i, pinned to the end edge; the last one sits at the edge. */
  protected totalsEnd(i: number): number {
    return (this.totalsCount() - 1 - i) * this.colWidth();
  }

  protected rowFieldName(depth: number): string {
    return this.layout().rows[depth]?.replace(/_/g, " ") || "";
  }
}

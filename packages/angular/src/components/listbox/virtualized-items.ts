import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";

/** A mounted row: where it sits and what it shows. */
interface WindowRow<T> {
  index: number;
  key: string | number;
  start: number;
  size: number;
  item: T | undefined;
}

/**
 * VirtualizedItems — a scrolling viewport that mounts only the visible window
 * of a long list: ~15 rows on screen instead of 10,000 in the DOM.
 *
 *   <zen-virtualized-items [items]="options" [estimateSize]="36" [maxHeight]="300">
 *     <ng-template let-item let-index="index">
 *       <div class="…">{{ item.label }}</div>
 *     </ng-template>
 *   </zen-virtualized-items>
 *
 * React's `children` render-prop is the projected `<ng-template>`, given the
 * row's item as `$implicit` (also `item`) and its `index`. Two modes, as React's:
 *
 *   [items]="…"                               everything is in memory
 *   [totalCount]="n" [getItem]="fn"           a server-paged list; getItem returns
 *                                              undefined for rows not loaded yet
 *     (visibleRange)="fetch($event)"          …and says which rows are on screen
 *
 * In sparse mode a `getItem` that reads a signal re-renders the rows when that
 * signal changes — load a page, set the signal, the skeletons fill in. React's
 * caller bumps a version counter for the same reason.
 *
 * The windowing is TanStack Virtual's, which React wraps (measured on React's
 * demo: 15 rows mounted at the top of a 300px viewport of 36px rows, 21 once
 * scrolled — the visible rows plus `overscan` either side): rows are
 * absolutely placed in a spacer as tall as the whole list, so the native
 * scrollbar is honest, and they are rebuilt only when the visible WINDOW
 * changes. Row heights are the estimate (React's binding does not measure).
 * The host IS the scroll container, and the caller's `class` lands on it.
 */
@Component({
  selector: "zen-virtualized-items",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    "[class]": "classes()",
    "[style.max-height.px]": "maxHeight()",
    "(scroll)": "onScroll()",
  },
  template: `
    <div style="position: relative; width: 100%" [style.height.px]="totalSize()">
      @for (row of rows(); track row.key) {
        <div
          style="position: absolute; top: 0px; left: 0px; width: 100%"
          [style.transform]="'translateY(' + row.start + 'px)'"
          [style.height.px]="row.size"
        >
          @if (template(); as tpl) {
            <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: row.item, item: row.item, index: row.index }" />
          }
        </div>
      }
    </div>
  `,
})
export class VirtualizedItems<T = unknown> {
  /** Every item, in memory (dense mode). */
  readonly items = input<T[]>();
  /** How many rows exist (sparse mode, with `getItem`). */
  readonly totalCount = input<number>();
  /** Sparse mode: the item at an index, or undefined where its page has not loaded. */
  readonly getItem = input<(index: number) => T | undefined>();
  /** Dense mode: a key per row; defaults to the index. */
  readonly getKey = input<(item: T, index: number) => string | number>();
  /** Height of a row in px, or a function of its index. Defaults to 36. */
  readonly estimateSize = input<number | ((index: number) => number)>(36);
  /** Max height of the scrolling viewport in px. Defaults to 280. */
  readonly maxHeight = input(280, { transform: numberAttribute });
  /** Rows to render above / below the viewport for smoother scroll. Defaults to 6. */
  readonly overscan = input(6, { transform: numberAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** Sparse mode: the rows mounted (visible plus overscan) changed. Fetch here. */
  readonly visibleRange = output<{ minIndex: number; maxIndex: number }>();

  /** React's `children`: the row template. */
  protected readonly template = contentChild(TemplateRef<unknown>);

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly scrollTop = signal(0);
  /** The viewport's height: the max height until it has been measured. */
  private readonly viewport = signal<number | null>(null);

  protected readonly classes = computed(() => cn("zen-block zen-overflow-y-auto", this.userClass()));

  private readonly sparse = computed(() => this.totalCount() !== undefined);
  private readonly count = computed(() => (this.sparse() ? (this.totalCount() ?? 0) : (this.items()?.length ?? 0)));

  /** Row starts: a fixed size is multiplication, a variable one a prefix-sum table. */
  private readonly layout = computed(() => {
    const size = this.estimateSize();
    const count = this.count();
    if (typeof size === "number") {
      return { size: () => size, start: (i: number) => i * size, total: count * size, fixed: size, offsets: null };
    }
    const offsets = new Array<number>(count + 1);
    offsets[0] = 0;
    for (let i = 0; i < count; i++) offsets[i + 1] = offsets[i] + size(i);
    return { size, start: (i: number) => offsets[i], total: offsets[count], fixed: 0, offsets };
  });

  protected readonly totalSize = computed(() => this.layout().total);

  /** First and last mounted index, overscan included; null for an empty list. */
  private readonly range = computed(
    () => {
      const count = this.count();
      if (count === 0) return null;
      const { start, size, fixed, offsets } = this.layout();
      const top = this.scrollTop();
      const height = this.viewport() ?? Math.min(this.maxHeight(), this.layout().total);
      // The row containing the top edge…
      let first: number;
      if (fixed > 0) first = Math.min(count - 1, Math.floor(top / fixed));
      else {
        let lo = 0;
        let hi = count - 1;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (offsets![mid] <= top) lo = mid;
          else hi = mid - 1;
        }
        first = lo;
      }
      // …then every row that starts above the bottom edge.
      let last = first;
      while (last < count - 1 && start(last) + size(last) < top + height) last++;
      const overscan = Math.max(0, this.overscan());
      return { min: Math.max(0, first - overscan), max: Math.min(count - 1, last + overscan) };
    },
    { equal: (a, b) => a?.min === b?.min && a?.max === b?.max },
  );

  protected readonly rows = computed((): WindowRow<T>[] => {
    const range = this.range();
    if (!range) return [];
    const { start, size } = this.layout();
    const sparse = this.sparse();
    const items = this.items() ?? [];
    const getItem = this.getItem();
    const getKey = this.getKey();
    const out: WindowRow<T>[] = [];
    for (let i = range.min; i <= range.max; i++) {
      const item = sparse ? getItem?.(i) : items[i];
      const key = !sparse && getKey && item !== undefined ? getKey(item, i) : i;
      out.push({ index: i, key, start: start(i), size: size(i), item });
    }
    return out;
  });

  constructor() {
    // Reported only when it CHANGES: scrolling fires per frame.
    effect(() => {
      const range = this.range();
      if (!range || !this.sparse()) return;
      untracked(() => this.visibleRange.emit({ minIndex: range.min, maxIndex: range.max }));
    });

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const measure = () => this.viewport.set(this.host.getBoundingClientRect().height);
      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(this.host);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  protected onScroll(): void {
    this.scrollTop.set(this.host.scrollTop);
  }
}

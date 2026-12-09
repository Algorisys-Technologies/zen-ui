import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { requiredWindowStarts } from "@algorisys/zen-ui-core/virtual-window";
import { Input } from "../components/input/input";
import { VirtualizedItems } from "../components/listbox/virtualized-items";
import { CodeExample } from "./demo-helpers";

type Option = { value: string; label: string };

const makeOptions = (n: number): Option[] => Array.from({ length: n }, (_, i) => ({ value: `opt-${i}`, label: `Option ${i + 1}` }));

/* A listbox-shaped surface — the same border/shadow the Select popover uses, so
 * a windowed list reads as the option panel it stands in for. */
const SURFACE =
  "zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-1 zen-text-zen-foreground zen-shadow-zen-md zen-w-72";

/* One option row, styled like a Select item. */
const OPTION_ROW =
  "zen-relative zen-flex zen-w-full zen-cursor-default zen-select-none zen-items-center zen-rounded-zen-sm zen-px-3 zen-py-1.5 zen-text-sm zen-outline-none hover:zen-bg-zen-muted";

const TOTAL = 40000;
const PAGE = 50;

const CODE = {
  listbox: `selected = signal("opt-42");

<zen-virtualized-items
  [items]="options"          // 5,000 { value, label }
  [estimateSize]="36"
  [maxHeight]="300"
>
  <ng-template let-item>
    <div
      [class]="optionRowClass"
      [class.zen-bg-zen-muted]="item.value === selected()"
      (click)="selected.set(item.value)"
    >
      {{ item.label }}
    </div>
  </ng-template>
</zen-virtualized-items>`,
  menu: `<zen-virtualized-items [items]="records" [estimateSize]="32" [maxHeight]="300">
  <ng-template let-item>
    <div [class]="menuItemClass" (click)="goTo(item)">{{ item.label }}</div>
  </ng-template>
</zen-virtualized-items>`,
  filter: `filter = signal("");
filtered = computed(() => {
  const f = this.filter();
  return f ? all.filter((o) => o.label.toLowerCase().includes(f)) : all;
});

<input zenInput placeholder="Type to filter…" [value]="filter()"
       (input)="filter.set($any($event.target).value.toLowerCase())" />
<zen-virtualized-items [items]="filtered()" [estimateSize]="36" [maxHeight]="300">
  <ng-template let-item><div [class]="optionRowClass">{{ item.label }}</div></ng-template>
</zen-virtualized-items>`,
  sparse: `loaded = signal(new Map<number, Option>());
getItem = (i: number) => this.loaded().get(i);   // reads a signal: rows refill when it changes

<zen-virtualized-items
  [totalCount]="40000"
  [estimateSize]="36"
  [maxHeight]="300"
  [getItem]="getItem"
  (visibleRange)="fetchPage($event.minIndex, $event.maxIndex)"  // then loaded.set(…)
>
  <ng-template let-item>
    @if (item) { <Row>{{ item.label }}</Row> } @else { <SkeletonRow /> }   <!-- undefined = not yet loaded -->
  </ng-template>
</zen-virtualized-items>`,
  why: `Without windowing, a surface mounts every row upfront:

  100  rows   ≈ 1.5 ms  mount, fine
  1,000 rows  ≈ 50 ms   noticeable jank on open
  10,000 rows ≈ 500 ms+ unusable on lower-end devices

VirtualizedItems mounts ~12–20 rows regardless of dataset size, and
rebuilds them only when the visible WINDOW changes — scrolling inside
the current window touches nothing.

Trade-off: a caller's own keyboard typeahead can only see mounted rows.
For truly large sets with free-text search, filter first (section 3) or
reach for Combobox, which filters before it renders.`,
};

/** VirtualizedItems demo — the same sections and examples as React's demos/virtualized-items.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VirtualizedItems, Input, CodeExample],
  template: `
    <div class="demo-page">
      <h1>VirtualizedItems</h1>
      <p class="lede">
        A drop-in scrolling viewport that mounts only the visible window of a long list — ~15 rows on screen instead of
        10,000 in the DOM. The Angular binding does TanStack Virtual's windowing itself, and nests inside a Popover or
        a DropdownMenu's content; on its own, as here, it owns its own scroll container. Same prop names as every
        binding, same two modes.
      </p>

      <section class="demo-section">
        <h2>1. A 5,000-option listbox</h2>
        <zen-code-example
          title="VirtualizedItems as an option panel"
          description="Renders only the visible window. The row template produces one row per index; click sets the value in state and the tick follows the selection on the next render."
          [code]="code.listbox"
        >
          <div style="display: flex; align-items: flex-start">
            <zen-virtualized-items [items]="fiveK" [estimateSize]="36" [maxHeight]="300" [class]="surface">
              <ng-template let-item>
                <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- React's demo rows are pointer-only too: this section shows windowing, not a listbox's keyboard (Combobox is that) -->
                <div [class]="optionRow" [class.zen-bg-zen-muted]="item.value === selected()" [class.zen-font-medium]="item.value === selected()" (click)="selected.set(item.value)">{{ item.label }}</div>
              </ng-template>
            </zen-virtualized-items>
            <span class="zen-ml-3 zen-text-xs zen-text-zen-muted-fg">value: {{ selected() }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. A 5,000-action menu</h2>
        <zen-code-example
          title="Each row is its own action"
          description="The same viewport, denser rows (estimateSize 32). Useful for jump-to-record menus where every row triggers an onSelect."
          [code]="code.menu"
        >
          <div style="display: flex; align-items: flex-start">
            <zen-virtualized-items [items]="fiveK" [estimateSize]="32" [maxHeight]="300" [class]="surface">
              <ng-template let-item>
                <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- as above: pointer-only rows, like React's demo -->
                <div [class]="optionRow + ' zen-cursor-pointer'" (click)="pickedAction.set(item.label)">{{ item.label }}</div>
              </ng-template>
            </zen-virtualized-items>
            <span class="zen-ml-3 zen-text-xs zen-text-zen-muted-fg">picked: {{ pickedAction() ?? "(none)" }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Filter before virtualize — 10,000 options</h2>
        <zen-code-example
          title="Filter the source list outside; feed the slice in as items"
          description="VirtualizedItems does not filter — that is by design. Filtering the source keeps the window small AND keeps a caller's own typeahead useful. For richer ranking + async sources, use Combobox."
          [code]="code.filter"
        >
          <div>
            <div style="display: flex; align-items: center; margin-bottom: 8px">
              <input zenInput placeholder="Type to filter…" class="zen-w-56" [value]="filter()" (input)="onFilter($event)" />
              <span class="zen-ml-3 zen-text-xs zen-text-zen-muted-fg">{{ filtered().length.toLocaleString() }} options</span>
            </div>
            <zen-virtualized-items [items]="filtered()" [estimateSize]="36" [maxHeight]="300" [class]="surface" [getKey]="byValue">
              <ng-template let-item><div [class]="optionRow">{{ item.label }}</div></ng-template>
            </zen-virtualized-items>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Sparse mode — a server-paged list</h2>
        <zen-code-example
          title="totalCount + getItem + onVisibleRange"
          description="When the whole list is not in memory: totalCount rows exist, getItem answers for the ones that have arrived and undefined for the rest, and onVisibleRange — (visibleRange) here — says which page to fetch. Scroll fast — rows render a skeleton, then fill once their page 'loads' (simulated here with a timer)."
          [code]="code.sparse"
        >
          <zen-virtualized-items
            [totalCount]="total"
            [estimateSize]="36"
            [maxHeight]="300"
            [class]="surface"
            [getItem]="getItem"
            (visibleRange)="fetchPages($event.minIndex, $event.maxIndex)"
          >
            <ng-template let-item>
              <div [class]="optionRow">@if (item) {<ng-container>{{ item.label }}</ng-container>} @else {<div class="zen-h-3 zen-w-32 zen-rounded-zen-sm zen-bg-zen-muted zen-animate-pulse"></div>}</div>
            </ng-template>
          </zen-virtualized-items>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Why not just render all rows?</h2>
        <zen-code-example title="The trade-off at scale" [code]="code.why">
          <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">See the code block for the rundown.</p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class VirtualizedItemsDemo {
  protected readonly code = CODE;
  protected readonly surface = SURFACE;
  protected readonly optionRow = OPTION_ROW;
  protected readonly fiveK = makeOptions(5000);
  private readonly tenK = makeOptions(10000);
  protected readonly total = TOTAL;

  protected readonly selected = signal("opt-42");
  protected readonly pickedAction = signal<string | null>(null);

  protected readonly filter = signal("");
  protected readonly filtered = computed(() => {
    const f = this.filter().toLowerCase();
    return f ? this.tenK.filter((o) => o.label.toLowerCase().includes(f)) : this.tenK;
  });
  protected readonly byValue = (o: Option) => o.value;
  protected onFilter(e: Event): void {
    this.filter.set((e.target as HTMLInputElement).value);
  }

  // The loaded rows live in a signal (the cache): getItem reads it, so the
  // rows refill when a page lands — React bumps a version counter instead.
  private readonly loaded = signal(new Map<number, Option>());
  private readonly pending = new Set<number>();
  protected readonly getItem = (i: number) => this.loaded().get(i);

  protected fetchPages(min: number, max: number): void {
    // The pages the window touches (core's page maths, shared with the pivot),
    // "fetched" unless already loaded or in flight.
    for (const start of requiredWindowStarts(min, max, PAGE)) {
      if (this.pending.has(start) || this.loaded().has(start)) continue;
      this.pending.add(start);
      setTimeout(() => {
        const next = new Map(this.loaded());
        for (let i = start; i < Math.min(start + PAGE, TOTAL); i++) next.set(i, { value: `row-${i}`, label: `Record #${i + 1}` });
        this.pending.delete(start);
        this.loaded.set(next);
      }, 250);
    }
  }
}

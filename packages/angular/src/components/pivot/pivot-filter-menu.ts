import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  isFilterActive,
  isValueSelected,
  type PivotFilterOptionsBody,
  type PivotFilterSelection,
  type SortDirection,
} from "@algorisys/zen-ui-core/pivot";
import { VIRTUAL_SCROLL_WINDOW_PAGE_SIZE, pivotFilterWindowValueAt } from "@algorisys/zen-ui-core/virtual-window";
import { Icon } from "../icon/icon";
import { Input } from "../input/input";
import { Loading } from "../loading/loading";
import { VirtualizedItems } from "../listbox/virtualized-items";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";
import { WindowedOptionPages } from "./internal/windowed-option-pages";

type LoadOptions = (
  columnKey: string,
  optionSearch: string,
  pagination?: { offset: number; limit: number },
) => Promise<PivotFilterOptionsBody>;

const SORT_ITEM =
  "zen-flex zen-w-full zen-cursor-pointer zen-items-center zen-gap-2 zen-rounded-md zen-border-0 zen-bg-transparent zen-px-2 zen-py-1.5 zen-text-start zen-text-sm zen-text-zen-foreground zen-transition-colors hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-primary";
const OPTION =
  "zen-flex zen-h-full zen-w-full zen-cursor-pointer zen-items-center zen-gap-2 zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-px-2 zen-text-start zen-text-sm zen-text-zen-foreground zen-transition-colors hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-primary";

/** Stops a pointer/mouse press reaching a draggable chip: the trigger is not a drag surface. */
const stopPress = (e: Event) => e.stopPropagation();

/**
 * PivotFilterMenu — the Angular port of React's `<PivotFilterMenu>`: pick
 * values for one field, paged in from the server.
 *
 *   <zen-pivot-filter-menu columnKey="department" label="Department"
 *     [selection]="sel()" (change)="sel.set($event ?? undefined)"
 *     [loadOptions]="loadOptions" />
 *
 * On this binding's Popover (placement, flipping, Escape, outside click, focus
 * return), with the options in VirtualizedItems' sparse mode and pages fetched
 * as the list scrolls (core's virtual-window maths). Bind `(sort)` and the
 * panel gains "Sort ascending" / "Sort descending"; picking the direction in
 * `sortDirection` again emits `null`. The menu orders nothing itself.
 *
 * React's `triggerClassName` is `triggerClass`; `triggerChildren` is the
 * `[triggerChildren]` content slot (the chevron is its fallback).
 */
@Component({
  selector: "zen-pivot-filter-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Icon, Input, Loading, VirtualizedItems],
  host: { style: "display: contents", "[attr.label]": "null" },
  template: `
    <zen-popover [open]="open()" (openChange)="onOpenChange($event)">
      <button
        type="button"
        zenPopoverTrigger
        [attr.aria-label]="locale.t(sortable ? 'pivot.sortOrFilter' : 'pivot.filterLabel', { label: label() })"
        [class]="triggerClasses()"
        (pointerdown)="stop($event)"
        (mousedown)="stop($event)"
        (touchstart)="stop($event)"
      >
        <ng-content select="[triggerChildren]"
          ><svg zenIcon name="chevron-down" class="zen-h-3.5 zen-w-3.5"></svg
          >@if (sortDirection() === "asc") {<svg zenIcon name="arrow-up" class="zen-h-3 zen-w-3"></svg>}@if (sortDirection() === "desc") {<svg zenIcon name="arrow-down" class="zen-h-3 zen-w-3"></svg>}</ng-content
        >
      </button>
      <ng-template zenPopoverContent align="start" panelClass="zen-w-72 zen-p-2" (openAutoFocus)="focusSearch($event)">
        <div class="zen-flex zen-flex-col zen-gap-2">
          @if (sortable) {
            <div class="zen-flex zen-flex-col zen-border-b zen-border-zen-border zen-pb-1">
              @for (direction of directions; track direction) {
                <button type="button" [class]="sortItemClass(direction)" (click)="applySort(direction)">
                  <svg zenIcon [name]="direction === 'asc' ? 'arrow-up' : 'arrow-down'" class="zen-h-3.5 zen-w-3.5"></svg>
                  <span>{{ locale.t(direction === "asc" ? "pivot.sortAscending" : "pivot.sortDescending") }}</span>
                  @if (sortDirection() === direction) {
                    <svg zenIcon name="check" class="zen-ms-auto zen-h-3.5 zen-w-3.5"></svg>
                  }
                </button>
              }
            </div>
          }
          <input
            zenInput
            data-pivot-filter-search
            class="zen-h-8"
            [value]="search()"
            [placeholder]="locale.t('pivot.searchLabel', { label: label() })"
            [attr.aria-label]="locale.t('pivot.searchValues', { label: label() })"
            (input)="onSearch($event)"
            (change)="$event.stopPropagation()"
          />

          @if (pages.loading()) {
            <div class="zen-flex zen-items-center zen-justify-center zen-py-6" aria-busy="true">
              <zen-loading size="sm" [label]="locale.t('pivot.loadingValues')" />
            </div>
          } @else if (pages.loadError()) {
            <!-- A failed fetch is NOT an empty result. -->
            <div class="zen-flex zen-flex-col zen-items-start zen-gap-1 zen-px-2 zen-py-3" role="alert">
              <p class="zen-m-0 zen-text-sm zen-text-zen-error">{{ locale.t("pivot.loadFailed") }}</p>
              <button
                type="button"
                class="zen-cursor-pointer zen-border-0 zen-bg-transparent zen-p-0 zen-text-xs zen-text-zen-primary hover:zen-underline"
                (click)="pages.openPanelFetch(search())"
              >{{ locale.t("pivot.tryAgain") }}</button>
            </div>
          } @else if (pages.totalCount() === 0) {
            <p class="zen-m-0 zen-px-2 zen-py-1.5 zen-text-sm zen-text-zen-muted-fg">{{ locale.t("pivot.noMatchingValues") }}</p>
          } @else {
            <ul role="listbox" [attr.aria-label]="locale.t('pivot.values', { label: label() })" class="zen-m-0 zen-list-none zen-p-0">
              <zen-virtualized-items
                [totalCount]="pages.totalCount()"
                [getItem]="getItem"
                [estimateSize]="36"
                [maxHeight]="256"
                [overscan]="4"
                class="zen-p-1"
                (visibleRange)="pages.handleVisibleRange($event.minIndex, $event.maxIndex)"
              >
                <ng-template let-item>
                  @if (item === undefined) {
                    <!-- A skeleton, not a blank: an empty row reads as "no value" rather than "not yet". -->
                    <div class="zen-flex zen-h-full zen-w-full zen-items-center zen-gap-2 zen-px-2" aria-hidden="true">
                      <div class="zen-size-4 zen-shrink-0 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-muted motion-safe:zen-animate-pulse"></div>
                      <div class="zen-h-3 zen-w-3/4 zen-rounded-zen-sm zen-bg-zen-muted motion-safe:zen-animate-pulse"></div>
                    </div>
                  } @else {
                    <button type="button" role="option" [attr.aria-selected]="isSelected(item)" [class]="optionClass" (click)="toggle(item)">
                      <span aria-hidden="true" [class]="indicatorClass(item)">{{ isSelected(item) ? "✓" : "" }}</span>
                      <span class="zen-truncate">{{ formatValue() ? formatValue()!(item) : item }}</span>
                    </button>
                  }
                </ng-template>
              </zen-virtualized-items>
            </ul>
          }

          @if (active()) {
            <button
              type="button"
              class="zen-cursor-pointer zen-self-start zen-border-0 zen-bg-transparent zen-p-0 zen-text-xs zen-text-zen-primary hover:zen-underline"
              (click)="change.emit(null)"
            >{{ locale.t("pivot.clearFilter") }}</button>
          }
        </div>
      </ng-template>
    </zen-popover>
  `,
})
export class PivotFilterMenu implements OnInit {
  readonly columnKey = input.required<string>();
  readonly label = input.required<string>();
  readonly selection = input<PivotFilterSelection>();
  /** The current sort on this field: a check on the matching item, an arrow on the trigger. */
  readonly sortDirection = input<SortDirection>();
  readonly formatValue = input<(value: string) => string>();
  readonly loadOptions = input<LoadOptions>();
  readonly triggerClass = input<string>("");
  /** Draw the indicators as radios: the menu takes ONE value. */
  readonly singleSelect = input(false, { transform: booleanAttribute });
  /** React's `onChange`: the new selection, or null for "no filter". */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name for it is onChange; the panel's own native change events are stopped at source.
  readonly change = output<PivotFilterSelection | null>();
  /** React's `onSort`: bound, it adds the sort items. The direction picked, or null when it was the current one. */
  readonly sort = output<SortDirection | null>();

  protected readonly locale = injectLocale();
  protected readonly open = signal(false);
  protected readonly search = signal("");
  protected readonly directions = ["asc", "desc"] as const;
  protected readonly optionClass = OPTION;
  /** Whether `(sort)` is bound — read in ngOnInit, once a template's listener exists. */
  protected sortable = false;
  protected readonly active = computed(() => isFilterActive(this.selection()));

  protected readonly pages = new WindowedOptionPages(VIRTUAL_SCROLL_WINDOW_PAGE_SIZE, () => (offset, limit, optionSearch) => {
    const load = this.loadOptions();
    if (!load) return Promise.resolve({ values: [], hasMore: false, total: 0 });
    return load(this.columnKey(), optionSearch, { offset, limit }).then((res) => ({
      values: res.values,
      hasMore: res.hasMore,
      total: res.total ?? res.values.length,
    }));
  });
  /** Sparse by global index: value 120 lives at offset 20 of the page starting at 100. */
  protected readonly getItem = (index: number) => pivotFilterWindowValueAt(this.pages.optionsWindows(), index);

  protected readonly triggerClasses = computed(() =>
    cn(
      "zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-justify-center zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-p-1 zen-transition-colors",
      this.active() || this.sortDirection()
        ? "zen-text-zen-primary hover:zen-bg-zen-muted"
        : "zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground",
      this.triggerClass(),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.pages.destroy());
  }

  ngOnInit(): void {
    this.sortable = isListened(this.sort);
  }

  protected stop(e: Event): void {
    stopPress(e);
  }

  protected onOpenChange(next: boolean | undefined): void {
    this.open.set(!!next);
    if (next) {
      this.search.set("");
      this.pages.openPanelFetch("");
    } else this.pages.close();
  }

  /** React's `autoFocus` on the search: the field, not the first sort item. */
  protected focusSearch(e: Event): void {
    const field = (e.target as HTMLElement).querySelector<HTMLInputElement>("[data-pivot-filter-search]");
    if (!field) return;
    e.preventDefault();
    field.focus();
  }

  protected onSearch(e: Event): void {
    const value = (e.target as HTMLInputElement).value;
    this.search.set(value);
    this.pages.setSearch(value);
  }

  protected sortItemClass(direction: SortDirection): string {
    return cn(SORT_ITEM, this.sortDirection() === direction && "zen-font-medium zen-text-zen-primary");
  }

  protected applySort(direction: SortDirection): void {
    this.sort.emit(this.sortDirection() === direction ? null : direction);
    this.open.set(false);
    this.pages.close();
  }

  protected isSelected(value: string): boolean {
    return isValueSelected(this.selection(), value);
  }

  protected indicatorClass(value: string): string {
    return cn(
      "zen-flex zen-size-4 zen-shrink-0 zen-items-center zen-justify-center zen-border zen-border-zen-border",
      this.singleSelect() ? "zen-rounded-full" : "zen-rounded-zen-sm",
      this.isSelected(value) && "zen-bg-zen-primary zen-text-zen-primary-fg",
    );
  }

  protected toggle(value: string): void {
    if (this.singleSelect()) {
      this.change.emit({ kind: "include", values: [value] });
      return;
    }
    const sel = this.selection();
    if (!sel || sel.kind === "all") {
      // No filter means everything is selected, so the first click DESELECTS.
      const exclude = sel?.kind === "all" ? sel.exclude : [];
      const next = exclude.includes(value) ? exclude.filter((v) => v !== value) : [...exclude, value];
      if (next.length === 0) this.change.emit(null);
      else
        this.change.emit({
          kind: "all",
          exclude: next,
          ...(sel?.kind === "all" && sel.optionSearch ? { optionSearch: sel.optionSearch } : {}),
        });
      return;
    }
    const values = sel.values.includes(value) ? sel.values.filter((v) => v !== value) : [...sel.values, value];
    this.change.emit(values.length === 0 ? null : { kind: "include", values });
  }
}

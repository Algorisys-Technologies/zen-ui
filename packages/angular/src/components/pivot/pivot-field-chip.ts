import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  output,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  PIVOT_AGGREGATIONS,
  PIVOT_ZONES,
  defaultAggregationForField,
  describeFilterSelection,
  fieldLabel,
  isFilterActive,
  type PivotAggregation,
  type PivotField,
  type PivotFilterOptionsBody,
  type PivotFilterSelection,
  type PivotFilters,
  type PivotMembersRequest,
  type PivotMembersResult,
  type PivotZone,
} from "@algorisys/zen-ui-core/pivot";
import { Badge } from "../badge/badge";
import { Icon } from "../icon/icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu/dropdown-menu";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";
import { PivotFilterMenu } from "./pivot-filter-menu";

/**
 * PivotFieldChip — the Angular port of React's `<PivotFieldChip>`: one field,
 * in one zone.
 *
 *   <zen-pivot-field-chip fieldKey="country" [fields]="fields" zone="rows"
 *     (moveToZone)="move('country', $event)" (remove)="…" />
 *
 * As in React, each control is drawn only when its callback is bound
 * (`isListened`): the ⋮ handle is a menu of zones with `(moveToZone)` — THE
 * KEYBOARD PATH, an alternative to dragging rather than a keyboard mime of it —
 * and a plain icon otherwise; the aggregation select needs
 * `(aggregationChange)` on a measure in Values; the filter menu needs
 * `[loadMembers]` and `(selectionChange)`; the remove button `(remove)`.
 *
 * The chip knows nothing about dragging. Its buttons stop the press from
 * reaching a draggable wrapper, so clicking them never starts a drag.
 * React's `dragHandleProps` (dnd-kit's listeners to spread) has no Angular
 * counterpart: CDK's drag is a directive on the wrapper.
 */
@Component({
  selector: "zen-pivot-field-chip",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Badge,
    Icon,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    PivotFilterMenu,
  ],
  host: { class: "zen-group zen-relative zen-flex zen-max-w-full zen-items-center zen-gap-1" },
  template: `
    <span zenBadge variant="outline" [class]="badgeClass()">
      @if (movable) {
        <!-- The press guard is on this wrapper, never on the trigger (that would replace the trigger's own handler). -->
        <span class="zen-flex zen-shrink-0" (pointerdown)="stop($event)" (mousedown)="stop($event)" (touchstart)="stop($event)">
          <zen-dropdown-menu>
            <button
              type="button"
              zenDropdownMenuTrigger
              [attr.aria-label]="locale.t('pivot.move', { label: label() })"
              [disabled]="disabled()"
              class="zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-p-0 zen-text-zen-muted-fg hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
            >
              <svg zenIcon name="more-vertical" class="zen-h-3 zen-w-3"></svg>
            </button>
            <ng-template zenDropdownMenuContent align="start">
              <zen-dropdown-menu-label>{{ locale.t("pivot.moveTo", { label: label() }) }}</zen-dropdown-menu-label>
              @for (z of targets(); track z) {
                <zen-dropdown-menu-item (select)="moveToZone.emit(z)">{{ zoneName(z) }}</zen-dropdown-menu-item>
              }
              @if (zone() !== "available") {
                <zen-dropdown-menu-separator />
                <zen-dropdown-menu-item (select)="moveToZone.emit('available')">{{ locale.t("pivot.removeFromLayout") }}</zen-dropdown-menu-item>
              }
            </ng-template>
          </zen-dropdown-menu>
        </span>
      } @else {
        <svg zenIcon name="more-vertical" class="zen-h-3 zen-w-3 zen-shrink-0 zen-text-zen-muted-fg"></svg>
      }

      <svg zenIcon [name]="zone() === 'values' ? 'plus' : 'file'" class="zen-h-3 zen-w-3 zen-shrink-0 zen-text-zen-muted-fg"></svg>

      <span [class]="labelClass()"
        ><span class="zen-font-medium">{{ label() }}</span
        >@if (summary()) {<span class="zen-font-normal">: {{ summary() }}</span>}</span
      >

      @if (zone() === "values" && isMeasure() && aggregatable && field()) {
        <span class="zen-inline-block zen-shrink-0 zen-text-xs" (pointerdown)="stop($event)" (mousedown)="stop($event)" (touchstart)="stop($event)">
          <label class="zen-sr-only" [attr.for]="'agg-' + fieldKey()">{{ locale.t("pivot.aggregationFor", { label: label() }) }}</label>
          <select
            [id]="'agg-' + fieldKey()"
            class="zen-h-6 zen-min-w-14 zen-cursor-pointer zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-1.5 zen-text-xs zen-text-zen-foreground"
            (change)="onAggregation($event)"
          >
            @for (a of aggregations; track a) {
              <option [value]="a" [selected]="a === currentAggregation()">{{ a }}</option>
            }
          </select>
        </span>
      }

      @if (zone() !== "values" && loadMembers() && filterable) {
        <zen-pivot-filter-menu
          [columnKey]="fieldKey()"
          [label]="label()"
          [selection]="selection()"
          [loadOptions]="loadOptions"
          [formatValue]="formatValue"
          [singleSelect]="singleSelect()"
          (change)="selectionChange.emit($event)"
        />
      }

      @if (zone() !== "available" && removable) {
        <button
          type="button"
          class="zen-ml-1 zen-cursor-pointer zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-p-1 zen-text-zen-muted-fg hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
          [attr.aria-label]="removeLabel()"
          (pointerdown)="stop($event)"
          (mousedown)="stop($event)"
          (touchstart)="stop($event)"
          (click)="onRemove($event)"
        >
          <svg zenIcon name="x" class="zen-h-3.5 zen-w-3.5"></svg>
        </button>
      }
    </span>
  `,
})
export class PivotFieldChip implements OnInit {
  readonly fieldKey = input.required<string>();
  readonly fields = input.required<PivotField[]>();
  readonly hasActiveFilter = input<boolean | undefined>(undefined);
  readonly selection = input<PivotFilterSelection>();
  readonly filters = input<PivotFilters>();
  readonly loadMembers = input<(request: PivotMembersRequest) => Promise<PivotMembersResult>>();
  readonly zone = input<PivotZone>();
  readonly aggregation = input<PivotAggregation>();
  /** Available's preview filter picks ONE member. */
  readonly singleSelect = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** React's `onSelectionChange`: the new filter, or null to clear it. */
  readonly selectionChange = output<PivotFilterSelection | null>();
  /** React's `onRemove`. Bound, the chip draws its remove button (not in Available). */
  readonly remove = output<void>();
  /** React's `onAggregationChange`. Bound, a measure in Values draws its aggregation select. */
  readonly aggregationChange = output<PivotAggregation>();
  /** React's `onMoveToZone`: bound, the ⋮ handle is a menu of zones — the keyboard path. */
  readonly moveToZone = output<PivotZone>();

  protected readonly locale = injectLocale();
  protected readonly aggregations = PIVOT_AGGREGATIONS;
  protected movable = false;
  protected aggregatable = false;
  protected filterable = false;
  protected removable = false;

  protected readonly label = computed(() => fieldLabel(this.fields(), this.fieldKey()));
  protected readonly field = computed(() => this.fields().find((f) => f.key === this.fieldKey()));
  protected readonly isMeasure = computed(() => this.field()?.type === "measure");
  private readonly filtered = computed(() => this.hasActiveFilter() ?? isFilterActive(this.selection()));
  protected readonly summary = computed(() => describeFilterSelection(this.selection()));
  protected readonly targets = computed(() => PIVOT_ZONES.filter((z) => z !== "available" && z !== this.zone()));
  protected readonly currentAggregation = computed(() => {
    const field = this.field();
    return this.aggregation() ?? (field ? defaultAggregationForField(field) : "sum");
  });

  protected readonly badgeClass = computed(() => {
    const zone = this.zone();
    return cn(
      "zen-h-7 zen-max-w-full zen-cursor-grab zen-select-none zen-bg-zen-background zen-shadow-sm active:zen-cursor-grabbing",
      (zone === "rows" || zone === "values") && "zen-w-full",
      this.filtered() ? "zen-border-zen-primary zen-text-zen-primary" : "zen-text-zen-foreground",
      this.disabled() && "zen-cursor-not-allowed zen-opacity-50",
    );
  });
  protected readonly labelClass = computed(() => cn("zen-min-w-0 zen-flex-1 zen-truncate", this.filtered() && "zen-italic"));

  /** Every filter EXCEPT this field's own: a column's options are narrowed by the others, never by itself. */
  protected readonly loadOptions = (
    columnKey: string,
    optionSearch: string,
    pagination?: { offset: number; limit: number },
  ): Promise<PivotFilterOptionsBody> => {
    const load = this.loadMembers();
    if (!load) return Promise.resolve({ values: [], hasMore: false, total: 0 });
    const otherFilters: PivotFilters = {};
    for (const [key, sel] of Object.entries(this.filters() ?? {})) {
      if (key !== this.fieldKey()) otherFilters[key] = sel;
    }
    return load({
      fieldKey: columnKey,
      search: optionSearch.trim() ? optionSearch.trim() : undefined,
      offset: pagination?.offset,
      limit: pagination?.limit,
      filters: otherFilters,
    }).then((res) => ({ values: res.values, hasMore: res.hasMore, total: res.total ?? res.values.length }));
  };

  protected readonly formatValue = (v: string): string =>
    this.isMeasure() ? Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 }) : v;

  ngOnInit(): void {
    this.movable = isListened(this.moveToZone);
    this.aggregatable = isListened(this.aggregationChange);
    this.filterable = isListened(this.selectionChange);
    this.removable = isListened(this.remove);
  }

  /** The zones' names from the catalogue (core's zoneLabel is English). */
  protected zoneName(z: PivotZone): string {
    return this.locale.t(
      z === "available" ? "pivot.zoneAvailable" : z === "rows" ? "pivot.zoneRows" : z === "columns" ? "pivot.zoneColumns" : "pivot.zoneValues",
    );
  }

  protected removeLabel(): string {
    return this.locale.t("pivot.removeFrom", { label: this.label(), zone: this.zoneName(this.zone() ?? "available") });
  }

  protected stop(e: Event): void {
    e.stopPropagation();
  }

  protected onAggregation(e: Event): void {
    e.stopPropagation();
    this.aggregationChange.emit((e.target as HTMLSelectElement).value as PivotAggregation);
  }

  protected onRemove(e: Event): void {
    e.stopPropagation();
    this.remove.emit();
  }
}

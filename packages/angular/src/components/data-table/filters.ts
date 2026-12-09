import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { columnLabel } from "@algorisys/zen-ui-core/columns";
import {
  NUMBER_FILTER_OPS,
  TEXT_FILTER_OPS,
  columnFilterMatches,
  type FilterVariant,
  type NumberFilterValue,
  type NumberRangeFilterValue,
  type TextFilterValue,
  type TextOp,
} from "@algorisys/zen-ui-core/column-filter";
import type { FilterFn, ModelColumn } from "@algorisys/zen-ui-core/table-model";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { injectLocale } from "../locale/locale";
import { Input } from "../input/input";
import { NumberField } from "../number-field/number-field";
import { Select } from "../select/select";
import type { Column, ColumnMeta } from "./types";

/**
 * The filter a column with a `meta.filterVariant` uses (React's
 * `filterFnByVariant`): the variant's own comparison from core, so the four
 * bindings agree on what "≥ 60000" keeps.
 */
export function variantFilterFn(variant: FilterVariant): FilterFn<unknown> {
  return (row, columnId, value) => columnFilterMatches(variant, row.getValue(columnId), value);
}

const isOp = (v: unknown): v is { op: string; value: unknown } => !!v && typeof v === "object" && "op" in v;

/**
 * A column with no filterFn and no variant (React's `operatorAwareAuto`): an
 * operator object from the text filter's operator select goes to the text
 * comparison; anything else to the auto filter for the column's values.
 */
export function operatorAwareFilterFn(auto: () => FilterFn<unknown>): FilterFn<unknown> {
  const fn: FilterFn<unknown> = (row, columnId, value) =>
    isOp(value) ? columnFilterMatches("text", row.getValue(columnId), value) : auto()(row, columnId, value);
  fn.autoRemove = (value) => (isOp(value) ? String(value.value ?? "").trim() === "" : (auto().autoRemove?.(value) ?? false));
  return fn;
}

/** The filter function DataTable gives a column: its own, its variant's, or the operator-aware auto filter. */
export function dataTableFilterFn(column: ModelColumn<unknown>, auto: () => FilterFn<unknown>): FilterFn<unknown> | undefined {
  if (column.def.filterFn) return undefined;
  const variant = (column.def.meta as ColumnMeta | undefined)?.filterVariant;
  return variant ? variantFilterFn(variant) : operatorAwareFilterFn(auto);
}

const opSelectClass = cn(
  "zen-h-7 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background",
  "zen-px-1 zen-text-xs zen-cursor-pointer",
  "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
);
const boolSelectClass = cn(
  "zen-h-7 zen-w-full zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background",
  "zen-px-2 zen-text-xs zen-cursor-pointer",
  "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
);
const fieldClass = "zen-h-7 zen-text-xs zen-flex-1 zen-min-w-0";

/**
 * One column's filter input in the per-column filter row (React's
 * `FilterCell`), chosen by `meta.filterVariant`: text (with an operator),
 * number (with an operator), a min–max range, a select of options, yes / no.
 * @internal
 */
@Component({
  selector: "zen-data-table-filter",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Input, NumberField, Select],
  host: { style: "display: contents" },
  template: `
    @switch (variant()) {
      @case ("number") {
        <div class="zen-flex zen-items-center zen-gap-1">
          <select [class]="opSelectClass" style="min-width: 36px" [value]="numberOp()" [attr.aria-label]="loc.t('dataTable.filterOperator', { column: label() })"
            [attr.title]="opTitle(numberOps, numberOp())" (change)="setNumber($any($event.target).value, numberValue())">
            @for (o of numberOps; track o.value) { <option [value]="o.value">{{ o.symbol }}</option> }
          </select>
          <zen-number-field [value]="numberValue()" (valueChange)="setNumber(numberOp(), $event)" placeholder="…"
            [aria-label]="loc.t('dataTable.filterColumn', { column: label() })" [class]="fieldClass" />
        </div>
      }
      @case ("numberRange") {
        <div class="zen-flex zen-items-center zen-gap-1">
          <zen-number-field [value]="range()[0]" (valueChange)="setRange($event, range()[1])" [placeholder]="loc.t('dataTable.min')"
            [aria-label]="loc.t('dataTable.columnMinimum', { column: label() })" [class]="fieldClass" />
          <span class="zen-text-zen-muted-fg zen-text-xs" aria-hidden="true">–</span>
          <zen-number-field [value]="range()[1]" (valueChange)="setRange(range()[0], $event)" [placeholder]="loc.t('dataTable.max')"
            [aria-label]="loc.t('dataTable.columnMaximum', { column: label() })" [class]="fieldClass" />
        </div>
      }
      @case ("select") {
        <zen-select [options]="selectOptions()" [value]="selectValue()" (change)="column().setFilterValue($event === '__all__' ? undefined : $event)"
          [aria-label]="loc.t('dataTable.filterColumn', { column: label() })" class="zen-h-7 zen-text-xs" />
      }
      @case ("boolean") {
        <select [class]="boolSelectClass" [value]="boolValue()" [attr.aria-label]="loc.t('dataTable.filterColumn', { column: label() })"
          (change)="setBool($any($event.target).value)">
          <option value="any">{{ loc.t("dataTable.any") }}</option>
          <option value="true">{{ loc.t("dataTable.yes") }}</option>
          <option value="false">{{ loc.t("dataTable.no") }}</option>
        </select>
      }
      @default {
        <div class="zen-flex zen-items-center zen-gap-1">
          @if (operators()) {
            <select [class]="opSelectClass" style="min-width: 36px" [value]="textOp()" [attr.aria-label]="loc.t('dataTable.filterOperator', { column: label() })"
              [attr.title]="opTitle(textOps, textOp())" (change)="setText({ op: $any($event.target).value })">
              @for (o of textOps; track o.value) { <option [value]="o.value">{{ o.symbol }}</option> }
            </select>
          }
          <input zenInput [value]="textValue()" (input)="setText({ value: $any($event.target).value })" [placeholder]="loc.t('dataTable.filterPlaceholder')"
            [attr.aria-label]="loc.t('dataTable.filterColumn', { column: label() })" [class]="fieldClass" />
        </div>
      }
    }
  `,
})
export class DataTableFilter {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any row type: a filter reads the column only
  readonly column = input.required<Column<any>>();
  readonly operators = input(true, { transform: booleanAttribute });

  protected readonly loc = injectLocale();
  protected readonly opSelectClass = opSelectClass;
  protected readonly boolSelectClass = boolSelectClass;
  protected readonly fieldClass = fieldClass;
  protected readonly textOps = TEXT_FILTER_OPS;
  protected readonly numberOps = NUMBER_FILTER_OPS;

  private readonly meta = computed(() => this.column().columnDef.meta as ColumnMeta | undefined);
  protected readonly variant = computed(() => this.meta()?.filterVariant ?? "text");
  protected readonly label = computed(() => columnLabel(this.column()));
  private readonly raw = computed(() => this.column().getFilterValue());

  protected readonly textOp = computed<TextOp>(() => (isOp(this.raw()) ? ((this.raw() as TextFilterValue).op ?? "contains") : "contains"));
  protected readonly textValue = computed(() => {
    const raw = this.raw();
    return isOp(raw) ? String((raw as TextFilterValue).value ?? "") : String(raw ?? "");
  });
  protected readonly numberOp = computed(() => (this.raw() as NumberFilterValue | undefined)?.op ?? "eq");
  protected readonly numberValue = computed(() => (this.raw() as NumberFilterValue | undefined)?.value ?? null);
  protected readonly range = computed<NumberRangeFilterValue>(() => (this.raw() as NumberRangeFilterValue | undefined) ?? [null, null]);
  protected readonly selectValue = computed(() => (this.raw() as string | undefined) || "__all__");
  protected readonly selectOptions = computed(() => [
    { value: "__all__", label: this.loc.t("dataTable.all") },
    ...(this.meta()?.filterOptions ?? []),
  ]);
  protected readonly boolValue = computed(() => {
    const v = this.raw();
    return v === true || v === "true" ? "true" : v === false || v === "false" ? "false" : "any";
  });

  protected opTitle(ops: readonly { value: string; label: string }[], value: string): string {
    const o = ops.find((x) => x.value === value) ?? ops[0]!;
    return this.loc.t(o.label as MessageKey);
  }
  protected setText(next: Partial<TextFilterValue>): void {
    const value = next.value ?? this.textValue();
    if (this.operators()) this.column().setFilterValue({ op: next.op ?? this.textOp(), value });
    else this.column().setFilterValue(value);
  }
  protected setNumber(op: string, value: number | null): void {
    this.column().setFilterValue({ op, value: value ?? null });
  }
  protected setRange(min: number | null, max: number | null): void {
    this.column().setFilterValue([min ?? null, max ?? null]);
  }
  protected setBool(v: string): void {
    this.column().setFilterValue(v === "any" ? undefined : v === "true");
  }
}

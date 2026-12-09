import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  type OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  booleanAttribute,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  addNode,
  changeField,
  changeOperator,
  describeFilter,
  newCondition,
  newGroup,
  operatorArity,
  operatorLabel,
  operatorsFor,
  removeNode,
  updateNode,
  type FilterCondition,
  type FilterField,
  type FilterGroup,
  type FilterNode,
  type FilterOperator,
  type FilterValue,
} from "@algorisys/zen-ui-core/filter";
import { Button } from "../button/button";
import { Input } from "../input/input";
import { NumberField } from "../number-field/number-field";
import { Select, type SelectOption } from "../select/select";
import { DateInput } from "../date-input/date-input";
import { MultiCombobox } from "../combobox/multi-combobox";
import { Icon } from "../icon/icon";
import { injectLocale, type MessageKey } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type { FilterField, FilterGroup, FilterNode, FilterCondition, FilterOperator } from "@algorisys/zen-ui-core/filter";

type MatchMode = "all" | "any" | "none" | "notAll";
const modeOf = (g: FilterGroup): MatchMode =>
  g.join === "and" ? (g.not ? "notAll" : "all") : g.not ? "none" : "any";
const groupOf = (m: MatchMode): Pick<FilterGroup, "join" | "not"> => ({
  join: m === "all" || m === "notAll" ? "and" : "or",
  not: m === "none" || m === "notAll",
});

/** "2026-03-15" <-> a local Date, for DateInput. */
const toDate = (v: FilterValue | undefined): Date | null => {
  if (typeof v !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const toIso = (d: Date | null | undefined): string | null => {
  if (!d) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const findGroup = (node: FilterNode, id: string): FilterGroup | undefined => {
  if (node.kind !== "group") return undefined;
  if (node.id === id) return node;
  for (const c of node.children) {
    const hit = findGroup(c, id);
    if (hit) return hit;
  }
  return undefined;
};

/** One condition row: field, operator, value editor(s), remove. */
@Component({
  selector: "div[zenFilterCondition]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Select, MultiCombobox, NumberField, DateInput, Input, Button, Icon],
  host: {
    class: "zen-flex zen-flex-wrap zen-items-center zen-gap-2",
    "[attr.data-filter-condition]": "condition().id",
  },
  template: `
    <zen-select
      class="zen-w-40"
      [id]="b.controlId(c().id, 'field')"
      [aria-label]="b.locale.t('filterBuilder.field', { n: n() })"
      [options]="b.fieldOptions()"
      [value]="c().field"
      (change)="onField($event)"
    />
    <zen-select
      class="zen-w-44"
      [id]="b.controlId(c().id, 'op')"
      [aria-label]="b.locale.t('filterBuilder.operator', { n: n() })"
      [options]="b.operatorOptions(fieldType())"
      [value]="c().op"
      (change)="onOperator($event)"
    />
    @if (arity() === "list") {
      <div class="zen-min-w-48 zen-flex-1">
        <zen-multi-combobox
          [aria-label]="b.locale.t('filterBuilder.values', { n: n() })"
          [options]="choices()"
          [value]="listValue()"
          [placeholder]="b.locale.t('filterBuilder.choose')"
          (valueChange)="setValue('value', $event)"
        />
      </div>
    }
    @if (arity() === 1 || arity() === 2) {
      <label [attr.for]="b.controlId(c().id, 'value')" class="zen-sr-only">{{ b.locale.t(arity() === 2 ? "filterBuilder.from" : "filterBuilder.value", { n: n() }) }}</label>
      <ng-container *ngTemplateOutlet="editor; context: { $implicit: 'value' }" />
    }
    @if (arity() === 2) {
      <span class="zen-text-sm zen-text-zen-muted-fg" aria-hidden="true">{{ b.locale.t("filterBuilder.and") }}</span>
      <label [attr.for]="b.controlId(c().id, 'valueTo')" class="zen-sr-only">{{ b.locale.t("filterBuilder.to", { n: n() }) }}</label>
      <ng-container *ngTemplateOutlet="editor; context: { $implicit: 'valueTo' }" />
    }
    <button
      zenButton
      variant="ghost"
      color="neutral"
      shape="square"
      size="sm"
      class="zen-ms-auto zen-shrink-0"
      [attr.aria-label]="b.locale.t('filterBuilder.removeConditionN', { n: n() })"
      [attr.title]="b.locale.t('filterBuilder.removeCondition')"
      (click)="b.remove(c().id, parent())"
    >
      <svg zenIcon name="x" [size]="16"></svg>
    </button>

    <!-- Switched on the field's type: a new type swaps the editor, an edit keeps it. -->
    <ng-template #editor let-which>
      @switch (fieldType()) {
        @case ("number") {
          <zen-number-field
            class="zen-w-44"
            [id]="b.controlId(c().id, which)"
            [value]="numberOf(which)"
            (valueChange)="setValue(which, $event)"
          />
        }
        @case ("date") {
          <zen-date-input [id]="b.controlId(c().id, which)" [value]="dateOf(which)" (valueChange)="setDate(which, $event)" />
        }
        @case ("text") {
          <input
            zenInput
            class="zen-w-48"
            [id]="b.controlId(c().id, which)"
            [value]="textOf(which)"
            (input)="setValue(which, $any($event.target).value)"
          />
        }
      }
    </ng-template>
  `,
})
class FilterConditionRow {
  readonly condition = input.required<FilterCondition>();
  readonly parent = input.required<FilterGroup>();

  protected readonly b = inject(FilterBuilder);
  protected readonly c = this.condition;
  protected readonly n = computed(() => this.b.numbers().get(this.condition().id) ?? 0);
  protected readonly fieldType = computed(() => this.b.fieldOf(this.condition().field)?.type);
  protected readonly arity = computed(() => operatorArity(this.condition().op));
  protected readonly choices = computed(() => this.b.fieldOf(this.condition().field)?.options ?? []);
  protected readonly listValue = computed(() => {
    const v = this.condition().value;
    return Array.isArray(v) ? v : [];
  });

  protected numberOf(which: "value" | "valueTo"): number | null {
    const v = this.condition()[which];
    return typeof v === "number" ? v : null;
  }
  protected dateOf(which: "value" | "valueTo"): Date | null {
    return toDate(this.condition()[which]);
  }
  protected textOf(which: "value" | "valueTo"): string {
    const v = this.condition()[which];
    return typeof v === "string" ? v : "";
  }

  protected onField(id: string | null): void {
    const f = id ? this.b.fieldOf(id) : undefined;
    if (f && id !== this.condition().field) this.b.edit((root) => changeField(root, this.condition().id, f, this.b.fields()));
  }
  protected onOperator(op: string | null): void {
    if (op && op !== this.condition().op) this.b.edit((root) => changeOperator(root, this.condition().id, op as FilterOperator));
  }
  protected setDate(which: "value" | "valueTo", d: Date | null): void {
    this.setValue(which, toIso(d));
  }
  /** Only a real change reaches the tree (a control may report the value it already has). */
  protected setValue(which: "value" | "valueTo", v: FilterValue): void {
    if (JSON.stringify(this.condition()[which]) === JSON.stringify(v)) return;
    this.b.edit((root) => updateNode(root, this.condition().id, { [which]: v }));
  }
}

/** A group: Match, its rows (recursively), and the add buttons. */
@Component({
  selector: "div[zenFilterGroup]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Select, Button, Icon, FilterConditionRow],
  host: {
    role: "group",
    "[attr.aria-label]": "label()",
    "[attr.data-filter-group]": "group().id",
    "[class]": "classes()",
  },
  template: `
    <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
      <label [attr.for]="b.controlId(group().id, 'match')" class="zen-text-sm zen-text-zen-muted-fg">{{ b.locale.t("filterBuilder.match") }}</label>
      <zen-select
        class="zen-w-36"
        [id]="b.controlId(group().id, 'match')"
        [options]="b.matchOptions()"
        [value]="mode()"
        (change)="onMatch($event)"
      />
      <span class="zen-text-sm zen-text-zen-muted-fg">{{ b.locale.t("filterBuilder.theseConditions") }}</span>
      @if (nested() && parent(); as p) {
        <button zenButton variant="ghost" color="neutral" size="sm" class="zen-ms-auto" (click)="b.remove(group().id, p)">
          {{ b.locale.t("filterBuilder.removeGroup") }}
        </button>
      }
    </div>
    <div [class]="nested() ? 'zen-flex zen-flex-col zen-gap-2' : 'zen-flex zen-flex-col zen-gap-2 zen-ps-0'">
      @for (child of group().children; track child.id) {
        @if (child.kind === "group") {
          <div zenFilterGroup [group]="child" [depth]="depth() + 1" [parent]="group()"></div>
        } @else {
          <div zenFilterCondition [condition]="child" [parent]="group()"></div>
        }
      }
      @if (group().children.length === 0) {
        <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
          {{ b.locale.t(nested() ? "filterBuilder.emptyGroup" : "filterBuilder.emptyRoot") }}
        </p>
      }
    </div>
    <div class="zen-flex zen-flex-wrap zen-gap-2">
      <button zenButton [id]="b.controlId(group().id, 'add')" variant="outline" color="neutral" size="sm" (click)="b.addCondition(group().id)">
        <svg zenIcon iconLeft name="plus" [size]="14"></svg>
        {{ b.locale.t("filterBuilder.addCondition") }}
      </button>
      @if (depth() + 1 < b.maxDepth()) {
        <button zenButton variant="ghost" color="neutral" size="sm" (click)="b.addGroup(group().id)">
          <svg zenIcon iconLeft name="plus" [size]="14"></svg>
          {{ b.locale.t("filterBuilder.addGroup") }}
        </button>
      }
    </div>
  `,
})
class FilterGroupView {
  readonly group = input.required<FilterGroup>();
  readonly depth = input(0);
  readonly parent = input<FilterGroup>();

  protected readonly b = inject(FilterBuilder);
  protected readonly nested = computed(() => this.depth() > 0);
  protected readonly mode = computed(() => modeOf(this.group()));
  protected readonly label = computed(() =>
    this.nested()
      ? this.b.locale.t("filterBuilder.groupLabel", { match: this.b.locale.t(`filterBuilder.${this.mode()}`).toLowerCase() })
      : (this.b.ariaLabel() ?? this.b.locale.t("filterBuilder.label")),
  );
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-flex-col zen-gap-2",
      this.nested() && "zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-muted zen-p-3",
    ),
  );

  protected onMatch(m: string | null): void {
    if (m && m !== this.mode()) this.b.edit((root) => updateNode(root, this.group().id, groupOf(m as MatchMode)));
  }
}

/**
 * FilterBuilder — the Angular port of React's `<FilterBuilder>`: nested
 * AND/OR conditions on any field, edited as a tree.
 *
 *   <zen-filter-builder [fields]="fields" [(value)]="filter" />
 *
 * The value is one plain object (a FilterGroup): save it, send it to the
 * server as report criteria, put it in a saved view, or filter rows here with
 * `filterPredicate` from @algorisys/zen-ui-core/filter. Each field's type
 * decides its operators and its value editor (text, number, a typed date with a
 * calendar, a list of choices, yes/no). A condition still missing its value
 * filters nothing, and the summary under the builder says in words what the
 * filter does now. All of the tree logic is core's; this file is the editor.
 *
 * Forms: ControlValueAccessor and signal forms (`value = model()`), so
 * `[formControl]` / `[formField]` can hold the filter like any other value.
 *
 * Groups and rows are `div[zenFilterGroup]` / `div[zenFilterCondition]`, so the
 * DOM is React's `<div role="group">` / `<div data-filter-condition>`, tracked by
 * node id: an edit builds a new tree, and a row keyed by anything else would be
 * re-created and lose focus.
 */
@Component({
  selector: "zen-filter-builder",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(FilterBuilder)],
  imports: [FilterGroupView],
  host: { "[class]": "classes()", "[attr.aria-label]": "null" },
  template: `
    <div zenFilterGroup [group]="value()" [depth]="0"></div>
    @if (showSummary()) {
      <p class="zen-m-0 zen-text-sm" aria-live="polite" data-filter-summary=""><span class="zen-text-zen-muted-fg">{{ locale.t("filterBuilder.shows") }}</span>{{ summary() || locale.t("filterBuilder.showsEverything") }}</p>
    }
  `,
})
export class FilterBuilder implements OnInit, ControlValueAccessor, FormValueControl<FilterGroup> {
  readonly fields = input<FilterField[]>([]);
  /** Two-way: `[(value)]`. Uncontrolled, it starts as an empty "All of" group. */
  readonly value = model<FilterGroup>(newGroup());
  /** Seeds an uncontrolled builder once; does not emit (React). */
  readonly defaultValue = input<FilterGroup>();
  /** How deep groups may nest. Default 3 (the top group and two levels inside it). */
  readonly maxDepth = input(3, { transform: numberAttribute });
  /** The summary in words under the builder. Default true. */
  readonly showSummary = input(true, { transform: booleanAttribute });
  /** Spell a value in the summary (a currency, a local date). Default: as stored. */
  readonly formatValue = input<(value: string | number, field: FilterField) => string>();
  /** Names the whole builder for assistive tech. Default "Filter". */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly locale = injectLocale();
  private readonly uid = uniqueId("zen-filter");
  private readonly injector = inject(Injector);
  private onChangeFn: (v: FilterGroup) => void = () => {};
  private onTouchedFn: () => void = () => {};

  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-3", this.userClass()));

  /** Core builds the words by catalogue key through `say`, so a translation reaches the summary and the operator menu. */
  private readonly say = (key: string, values?: Record<string, string | number>): string =>
    this.locale.t(key as MessageKey, values);

  protected readonly summary = computed(() => describeFilter(this.value(), this.fields(), this.formatValue(), this.say));

  /** @internal Conditions numbered in reading order, for labels: "Condition 3, field". */
  readonly numbers = computed(() => {
    const map = new Map<string, number>();
    let n = 0;
    const walk = (node: FilterNode) => {
      if (node.kind === "condition") map.set(node.id, ++n);
      else node.children.forEach(walk);
    };
    walk(this.value());
    return map;
  });

  /** @internal Option lists are built once per input, not per render (a select re-reading new options would re-report). */
  readonly matchOptions = computed<SelectOption[]>(() =>
    (["all", "any", "none", "notAll"] as const).map((m) => ({ value: m, label: this.locale.t(`filterBuilder.${m}`) })),
  );
  /** @internal */
  readonly fieldOptions = computed<SelectOption[]>(() => this.fields().map((f) => ({ value: f.id, label: f.label })));
  private readonly opLists = computed(() => {
    const lists = new Map<FilterField["type"], SelectOption[]>();
    for (const type of ["text", "number", "date", "enum", "boolean"] as const) {
      lists.set(
        type,
        operatorsFor(type).map((op) => ({ value: op, label: operatorLabel(op, type, this.say) })),
      );
    }
    return lists;
  });

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined) seedModel(this.value, d);
  }

  /** @internal */
  operatorOptions(type: FilterField["type"] | undefined): SelectOption[] {
    return (type && this.opLists().get(type)) || [];
  }
  /** @internal */
  fieldOf(id: string): FilterField | undefined {
    return this.fields().find((f) => f.id === id);
  }
  /** @internal */
  controlId(nodeId: string, part: string): string {
    return `${this.uid}-${nodeId}-${part}`;
  }

  /** @internal Every change goes through here: one new tree, reported once. */
  edit(fn: (root: FilterGroup) => FilterGroup): void {
    const next = fn(this.value());
    this.value.set(next);
    this.onChangeFn(next);
    this.onTouchedFn();
  }

  /** Focus a control once the edit that creates it has rendered. */
  private focusLater(id: string): void {
    afterNextRender(() => document.getElementById(id)?.focus(), { injector: this.injector });
  }

  /** @internal */
  addCondition(groupId: string): void {
    const first = this.fields()[0];
    if (!first) return;
    const c = newCondition(first);
    this.edit((r) => addNode(r, groupId, c));
    this.focusLater(this.controlId(c.id, "field"));
  }

  /** @internal */
  addGroup(groupId: string): void {
    const first = this.fields()[0];
    if (!first) return;
    const c = newCondition(first);
    this.edit((r) => addNode(r, groupId, newGroup("and", [c])));
    this.focusLater(this.controlId(c.id, "field"));
  }

  /** @internal Remove a node; focus goes to the next row's first control, else the previous one's, else the group's "Condition" button. */
  remove(id: string, parent: FilterGroup): void {
    const live = findGroup(this.value(), parent.id) ?? parent;
    const siblings = live.children;
    const at = siblings.findIndex((s) => s.id === id);
    const neighbour = siblings[at + 1] ?? siblings[at - 1];
    this.edit((r) => removeNode(r, id));
    this.focusLater(
      !neighbour
        ? this.controlId(live.id, "add")
        : this.controlId(neighbour.id, neighbour.kind === "condition" ? "field" : "match"),
    );
  }

  // ---- ControlValueAccessor --------------------------------------------------

  writeValue(v: unknown): void {
    this.value.set(v && typeof v === "object" && (v as FilterGroup).kind === "group" ? (v as FilterGroup) : newGroup());
  }
  registerOnChange(fn: (v: FilterGroup) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }
}

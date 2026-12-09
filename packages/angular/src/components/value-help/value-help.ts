import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../dialog/dialog";
import { Button } from "../button/button";
import { Input } from "../input/input";
import { Checkbox } from "../checkbox/checkbox";
import { Select, type SelectOption } from "../select/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs/tabs";
import { SelectListBody, SelectSearchField, filterItems, type SelectListItem } from "../select-list/select-list";
import { inListOrder } from "../select-dialog/select-dialog";
import { injectLocale } from "../locale/locale";

export type ValueHelpOperator = "EQ" | "Contains" | "StartsWith" | "EndsWith" | "BT" | "LT" | "LE" | "GT" | "GE";

export interface ValueHelpCondition {
  /** Stable row identity. Generated when a row is added. */
  id: string;
  /** The exclude flag: the rule subtracts instead of adds. */
  exclude: boolean;
  operator: ValueHelpOperator;
  value: string;
  /** Upper bound. Only meaningful for `BT`. */
  valueTo?: string;
}

export interface ValueHelpResult {
  ids: string[];
  conditions: ValueHelpCondition[];
}

/** A rule with no value filters nothing; committing it would be a silent no-op. */
const isComplete = (c: ValueHelpCondition) => c.value.trim() !== "" && (c.operator !== "BT" || (c.valueTo ?? "").trim() !== "");

const BADGE = "zen-ml-2 zen-rounded-zen-full zen-bg-zen-primary-soft zen-px-1.5 zen-text-xs zen-text-zen-primary-soft-fg";

/**
 * ValueHelp — the Angular port of React's `<ValueHelp>`: the F4 lookup dialog.
 * SelectDialog answers "which of these?"; ValueHelp also answers "everything
 * matching these rules":
 *
 *  - **Select** tab — the same searchable list SelectDialog uses.
 *  - **Conditions** tab — include/exclude, an operator, one or two values.
 *
 *   <zen-value-help [(open)]="helping" title="Items" [items]="items" multiple
 *     [selectedIds]="ids" [conditions]="rules" (confirm)="apply($event)" />
 *
 * Picking a row never commits on its own: OK is the only way out, and both
 * halves come back together from `(confirm)`; blank-valued rules are dropped.
 * Cancel restores what was there on open. Built on Dialog, Tabs, Checkbox,
 * Select and Input.
 */
@Component({
  selector: "zen-value-help",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    Button,
    Input,
    Checkbox,
    Select,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
    SelectSearchField,
    SelectListBody,
  ],
  host: { style: "display: contents", "[attr.title]": "null", "[attr.class]": "null" },
  template: `
    <zen-dialog [(open)]="open">
      <ng-template zenDialogContent [panelClass]="panelClasses()">
        <div class="zen-flex zen-flex-col zen-gap-2 zen-border-b zen-border-zen-border zen-px-6 zen-py-4">
          <h2 zenDialogTitle class="zen-pr-8">{{ title() }}</h2>
          @if (description()) {
            <p zenDialogDescription>{{ description() }}</p>
          }
        </div>

        <zen-tabs defaultValue="select" class="zen-flex zen-min-h-0 zen-flex-1 zen-flex-col">
          <zen-tabs-list class="zen-mx-6 zen-mt-3">
            <button zenTabsTrigger value="select">{{ selectTabLabel() ?? locale.t("valueHelp.selectTab") }}</button>
            <button zenTabsTrigger value="conditions">
              {{ conditionsTabLabel() ?? locale.t("valueHelp.conditionsTab") }}
              @if (rules().length > 0) {
                <span [class]="badge">{{ rules().length }}</span>
              }
            </button>
          </zen-tabs-list>

          <zen-tabs-content value="select" class="zen-flex zen-min-h-0 zen-flex-1 zen-flex-col zen-gap-2 zen-overflow-hidden">
            @if (searchable()) {
              <zen-select-search-field class="zen-mx-6 zen-mt-1" [value]="query()" [placeholder]="searchText()" (valueChange)="onSearchInput($event)" />
            }
            <div class="zen-min-h-0 zen-flex-1 zen-overflow-y-auto zen-px-2 zen-pb-2">
              <zen-select-list-body
                [items]="visible()"
                [multiple]="multiple()"
                [selected]="draft()"
                [emptyText]="emptyText()"
                (toggleItem)="toggle($event)"
                (pick)="draft.set([$event])"
              />
            </div>
          </zen-tabs-content>

          <zen-tabs-content value="conditions" class="zen-min-h-0 zen-flex-1 zen-overflow-y-auto zen-px-6 zen-pb-2 zen-pt-1">
            @if (rules().length === 0) {
              <p class="zen-m-0 zen-py-8 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{ locale.t("valueHelp.noConditions") }}</p>
            } @else {
              <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-2 zen-p-0">
                @for (c of rules(); track c.id) {
                  <li class="zen-flex zen-items-center zen-gap-2">
                    <label class="zen-flex zen-shrink-0 zen-items-center zen-gap-1.5 zen-text-xs zen-text-zen-muted-fg">
                      <button
                        zenCheckbox
                        [checked]="c.exclude"
                        (checkedChange)="patch(c.id, { exclude: $event })"
                        [attr.aria-label]="locale.t('valueHelp.exclude', { id: c.id })"
                      ></button>
                      {{ locale.t("valueHelp.excludeLabel") }}
                    </label>
                    <zen-select
                      class="zen-w-40 zen-shrink-0"
                      [options]="operators()"
                      [value]="c.operator"
                      (valueChange)="patch(c.id, { operator: $any($event) })"
                      [aria-label]="locale.t('valueHelp.operator')"
                    />
                    <input
                      zenInput
                      [value]="c.value"
                      (input)="patch(c.id, { value: $any($event.target).value })"
                      [attr.placeholder]="locale.t('valueHelp.value')"
                      [attr.aria-label]="locale.t('valueHelp.value')"
                    />
                    @if (c.operator === "BT") {
                      <input
                        zenInput
                        [value]="c.valueTo ?? ''"
                        (input)="patch(c.id, { valueTo: $any($event.target).value })"
                        [attr.placeholder]="locale.t('valueHelp.to')"
                        [attr.aria-label]="locale.t('valueHelp.toValue')"
                      />
                    }
                    <button
                      zenButton
                      type="button"
                      variant="ghost"
                      color="neutral"
                      size="sm"
                      [attr.aria-label]="locale.t('valueHelp.removeCondition')"
                      (click)="remove(c.id)"
                    >
                      ✕
                    </button>
                  </li>
                }
              </ul>
            }
            <button zenButton type="button" variant="outline" color="neutral" size="sm" class="zen-mt-3" (click)="add()">
              {{ addConditionLabel() ?? locale.t("valueHelp.addCondition") }}
            </button>
          </zen-tabs-content>
        </zen-tabs>

        <div class="zen-flex zen-items-center zen-justify-end zen-gap-2 zen-border-t zen-border-zen-border zen-px-6 zen-py-3">
          <button zenButton type="button" variant="outline" color="neutral" size="sm" (click)="open.set(false)">
            {{ cancelLabel() ?? locale.t("common.cancel") }}
          </button>
          <button zenButton type="button" size="sm" (click)="commit()">{{ confirmLabel() ?? locale.t("common.ok") }}</button>
        </div>
      </ng-template>
    </zen-dialog>
  `,
})
export class ValueHelp {
  /** Two-way `[(open)]`. */
  readonly open = model(false);
  readonly title = input.required<string>();
  /** Optional subtitle. Also the dialog's accessible description. */
  readonly description = input<string>();
  readonly items = input<SelectListItem[]>([]);
  /** Checkbox rows instead of single-pick rows. Default: single. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The selection the dialog opens with. Read when `open` becomes true. */
  readonly selectedIds = input<string[]>();
  /** The conditions the dialog opens with. Read when `open` becomes true. */
  readonly conditions = input<ValueHelpCondition[]>();
  readonly searchable = input(true, { transform: booleanAttribute });
  readonly searchPlaceholder = input<string>();
  /** Take over filtering. When set, `items` is rendered as given. */
  readonly onSearch = input<(query: string) => void>();
  readonly emptyText = input<string>();
  readonly confirmLabel = input<string>();
  readonly cancelLabel = input<string>();
  readonly selectTabLabel = input<string>();
  readonly conditionsTabLabel = input<string>();
  readonly addConditionLabel = input<string>();
  /** Classes for the dialog panel — React's `className` on ValueHelp. */
  readonly userClass = input<string>("", { alias: "class" });
  /** The only way anything escapes. Blank-valued rules are dropped first. */
  readonly confirm = output<ValueHelpResult>();

  protected readonly locale = injectLocale();
  protected readonly badge = BADGE;
  protected readonly query = signal("");
  protected readonly draft = signal<string[]>([]);
  protected readonly rules = signal<ValueHelpCondition[]>([]);
  // Row ids come from a counter, not the array length: deleting a middle row
  // would otherwise hand the next added row an id a live row already owns.
  private nextRowId = 0;

  protected readonly searchText = computed(() => this.searchPlaceholder() ?? this.locale.t("common.search"));
  protected readonly visible = computed(() => filterItems(this.items(), this.query(), !!this.onSearch()));
  // The words are the catalogue's (valueHelp.op.<operator>); this fixes the order.
  protected readonly operators = computed<SelectOption[]>(() =>
    (["EQ", "Contains", "StartsWith", "EndsWith", "BT", "LT", "LE", "GT", "GE"] as const).map((op) => ({
      value: op,
      label: this.locale.t(`valueHelp.op.${op}` as MessageKey),
    })),
  );
  protected readonly panelClasses = computed(() =>
    cn("zen-flex zen-max-h-[85vh] zen-w-full zen-max-w-2xl zen-flex-col zen-overflow-hidden zen-p-0", this.userClass()),
  );

  constructor() {
    // A picker is a fresh question each time it opens.
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.draft.set([...(this.selectedIds() ?? [])]);
        this.rules.set((this.conditions() ?? []).map((c) => ({ ...c })));
        this.query.set("");
      });
    });
  }

  protected onSearchInput(value: string): void {
    this.query.set(value);
    this.onSearch()?.(value);
  }

  protected toggle(id: string): void {
    this.draft.update((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  protected patch(id: string, next: Partial<ValueHelpCondition>): void {
    this.rules.update((prev) => prev.map((c) => (c.id === id ? { ...c, ...next } : c)));
  }

  protected add(): void {
    this.rules.update((prev) => [...prev, { id: `vh-${this.nextRowId++}`, exclude: false, operator: "EQ", value: "" }]);
  }

  protected remove(id: string): void {
    this.rules.update((prev) => prev.filter((r) => r.id !== id));
  }

  protected commit(): void {
    this.confirm.emit({ ids: inListOrder(this.items(), this.draft()), conditions: this.rules().filter(isComplete) });
    this.open.set(false);
  }
}

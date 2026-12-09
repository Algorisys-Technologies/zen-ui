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
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../dialog/dialog";
import { Button } from "../button/button";
import { SelectListBody, SelectSearchField, filterItems, type SelectListItem } from "../select-list/select-list";
import { injectLocale } from "../locale/locale";

/** The item shape. Shared with ValueHelp's Select tab. */
export type SelectDialogItem = SelectListItem;

/** Ids in list order, not tick order; ids `items` no longer holds keep their draft order on the end. */
export function inListOrder(items: SelectListItem[], ids: string[]): string[] {
  const picked = new Set(ids);
  const known = items.filter((i) => picked.has(i.id)).map((i) => i.id);
  const seen = new Set(known);
  return [...known, ...ids.filter((id) => !seen.has(id))];
}

/**
 * SelectDialog — the Angular port of React's `<SelectDialog>`: the list
 * picker, a modal with a search field, a scrollable list and a footer.
 *
 *   <zen-select-dialog [(open)]="picking" title="Select supplier" [items]="suppliers"
 *     [selectedIds]="supplier ? [supplier] : []" (confirm)="supplier = $event[0]" />
 *
 * Single: picking a row IS the confirmation (no OK). Multiple: checkbox rows,
 * nothing committed until OK; Cancel restores what was selected on open.
 * Selection is drafted inside and only escapes through `(confirm)`;
 * `selectedIds` is read when the dialog opens. Filtering is client-side over
 * label + description, unless `onSearch` takes it over (then `items` render as
 * given). Built on Dialog.
 */
@Component({
  selector: "zen-select-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, DialogContent, DialogTitle, DialogDescription, Button, SelectSearchField, SelectListBody],
  host: { style: "display: contents", "[attr.title]": "null", "[attr.class]": "null" },
  template: `
    <zen-dialog [(open)]="open">
      <ng-template zenDialogContent [panelClass]="panelClasses()">
        <div class="zen-flex zen-flex-col zen-gap-2 zen-border-b zen-border-zen-border zen-px-6 zen-py-4">
          <h2 zenDialogTitle class="zen-pr-8">{{ title() }}</h2>
          @if (description()) {
            <p zenDialogDescription>{{ description() }}</p>
          }
          @if (searchable()) {
            <zen-select-search-field class="zen-mt-1" [value]="query()" [placeholder]="searchText()" (valueChange)="onSearchInput($event)" />
          }
        </div>
        <div class="zen-min-h-0 zen-flex-1 zen-overflow-y-auto zen-px-2 zen-py-2">
          <zen-select-list-body
            [items]="visible()"
            [multiple]="multiple()"
            [selected]="draft()"
            [emptyText]="emptyText()"
            (toggleItem)="toggle($event)"
            (pick)="commit([$event])"
          />
        </div>
        <div class="zen-flex zen-items-center zen-justify-end zen-gap-2 zen-border-t zen-border-zen-border zen-px-6 zen-py-3">
          @if (multiple() && showClearAll()) {
            <button zenButton type="button" variant="ghost" color="neutral" size="sm" class="zen-mr-auto" [disabled]="draft().length === 0" (click)="draft.set([])">
              {{ clearLabel() ?? locale.t("common.clear") }}
            </button>
          }
          <button zenButton type="button" variant="outline" color="neutral" size="sm" (click)="open.set(false)">
            {{ cancelLabel() ?? locale.t("common.cancel") }}
          </button>
          @if (multiple()) {
            <button zenButton type="button" size="sm" (click)="commit(ordered(draft()))">{{ confirmLabel() ?? locale.t("common.ok") }}</button>
          }
        </div>
      </ng-template>
    </zen-dialog>
  `,
})
export class SelectDialog {
  /** Two-way `[(open)]`. */
  readonly open = model(false);
  readonly title = input.required<string>();
  /** Optional subtitle. Also the dialog's accessible description. */
  readonly description = input<string>();
  readonly items = input<SelectDialogItem[]>([]);
  /** Checkbox rows + an OK/Cancel commit step. Default: single-select. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The selection the dialog opens with. Read when `open` becomes true. */
  readonly selectedIds = input<string[]>();
  readonly searchable = input(true, { transform: booleanAttribute });
  readonly searchPlaceholder = input<string>();
  /** Take over filtering. When set, `items` is rendered as given. */
  readonly onSearch = input<(query: string) => void>();
  readonly emptyText = input<string>();
  readonly confirmLabel = input<string>();
  readonly cancelLabel = input<string>();
  readonly clearLabel = input<string>();
  /** Multi-select only: a "Clear" action in the footer. Default: true. */
  readonly showClearAll = input(true, { transform: booleanAttribute });
  /** Classes for the dialog panel — React's `className` on SelectDialog. */
  readonly userClass = input<string>("", { alias: "class" });
  /** The only way selection escapes. Single mode passes exactly one id. */
  readonly confirm = output<string[]>();

  protected readonly locale = injectLocale();
  protected readonly query = signal("");
  protected readonly draft = signal<string[]>([]);
  protected readonly searchText = computed(() => this.searchPlaceholder() ?? this.locale.t("common.search"));
  protected readonly visible = computed(() => filterItems(this.items(), this.query(), !!this.onSearch()));
  // The list is full-bleed and scrolls on its own, so the dialog's own padding
  // and scroller would double up.
  protected readonly panelClasses = computed(() =>
    cn("zen-flex zen-max-h-[85vh] zen-flex-col zen-overflow-hidden zen-p-0", this.userClass()),
  );

  constructor() {
    // A picker is a fresh question each time it opens: re-seed the draft, drop the search.
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.draft.set([...(this.selectedIds() ?? [])]);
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

  protected ordered(ids: string[]): string[] {
    return inListOrder(this.items(), ids);
  }

  protected commit(ids: string[]): void {
    this.confirm.emit(ids);
    this.open.set(false);
  }
}

import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { IconName } from "@algorisys/zen-ui-core/icons";
import { Icon } from "../icon/icon";
import { Input } from "../input/input";
import { Checkbox } from "../checkbox/checkbox";
import { injectLocale } from "../locale/locale";

/**
 * The searchable item list shared by the pickers — SelectDialog's body,
 * ValueHelp's "Select" tab and ViewSettingsDialog's panes. Internal, as in
 * React (react/src/components/select-list): not exported from the package.
 *
 * A search field and a list body rather than one component, because the
 * dialogs put them in different containers (the field in the bordered header,
 * the body in the scroller). Query state stays with the caller.
 */
export interface SelectListItem {
  id: string;
  label: string;
  /** Secondary line under the label. */
  description?: string;
  /** Right-aligned trailing text — the "info", e.g. a status or amount. */
  info?: string;
  icon?: IconName;
  disabled?: boolean;
}

/** Client-side filter over label + description. `external` hands it to the caller. */
export function filterItems(items: SelectListItem[], query: string, external?: boolean): SelectListItem[] {
  const q = query.trim().toLowerCase();
  if (external || !q) return items;
  return items.filter((i) => i.label.toLowerCase().includes(q) || (i.description?.toLowerCase().includes(q) ?? false));
}

/** @internal The search field: a magnifier over an Input. */
@Component({
  selector: "zen-select-search-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Input],
  host: { "[class]": "classes()" },
  template: `
    <svg
      zenIcon
      name="search"
      [size]="14"
      class="zen-pointer-events-none zen-absolute zen-start-3 zen-top-1/2 -zen-translate-y-1/2 zen-text-zen-muted-fg"
    ></svg>
    <input
      zenInput
      class="zen-ps-9"
      [value]="value()"
      [attr.placeholder]="text()"
      [attr.aria-label]="text()"
      (input)="valueChange.emit($any($event.target).value)"
    />
  `,
})
export class SelectSearchField {
  readonly value = input("");
  readonly placeholder = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  readonly valueChange = output<string>();
  private readonly locale = injectLocale();
  protected readonly text = computed(() => this.placeholder() ?? this.locale.t("selectList.placeholder"));
  protected readonly classes = computed(() => cn("zen-relative zen-block", this.userClass()));
}

const ROW_CLASS = "zen-flex zen-w-full zen-items-center zen-gap-3 zen-rounded-zen-sm zen-px-4 zen-py-2.5 zen-text-start";
const SINGLE = [
  ROW_CLASS,
  "zen-border-0 zen-bg-transparent zen-cursor-pointer",
  "hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
];

/**
 * @internal The list body. Single rows are real `<button>`s (picking is an
 * action; `aria-current` marks the incoming selection); multi rows are
 * `<label>`s around a Checkbox, so the whole row is its hit target.
 */
@Component({
  selector: "zen-select-list-body",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Checkbox, NgTemplateOutlet],
  host: { style: "display: block" },
  template: `
    @if (items().length === 0) {
      <p class="zen-m-0 zen-px-4 zen-py-8 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{ emptyText() ?? locale.t("selectList.empty") }}</p>
    } @else {
      <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-p-0">
        @for (item of items(); track item.id) {
          <li>
            @if (multiple()) {
              <label [class]="multiClasses(item)">
                <button zenCheckbox [checked]="isSelected(item.id)" [disabled]="!!item.disabled" (checkedChange)="toggleItem.emit(item.id)"></button>
                <ng-container *ngTemplateOutlet="body; context: { $implicit: item }" />
              </label>
            } @else {
              <button
                type="button"
                [disabled]="!!item.disabled"
                [attr.aria-current]="isSelected(item.id) || null"
                [class]="singleClasses(item)"
                (click)="pick.emit(item.id)"
              >
                <ng-container *ngTemplateOutlet="body; context: { $implicit: item }" />
                @if (isSelected(item.id)) {
                  <svg zenIcon name="check" [size]="16" class="zen-shrink-0 zen-text-zen-primary"></svg>
                }
              </button>
            }
          </li>
        }
      </ul>
    }
    <ng-template #body let-item>
      @if (item.icon) {
        <svg zenIcon [name]="item.icon" [size]="16" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
      }
      <span class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col">
        <span class="zen-truncate zen-text-sm">{{ item.label }}</span>
        @if (item.description) {
          <span class="zen-truncate zen-text-xs zen-text-zen-muted-fg">{{ item.description }}</span>
        }
      </span>
      @if (item.info) {
        <span class="zen-shrink-0 zen-text-xs zen-text-zen-muted-fg">{{ item.info }}</span>
      }
    </ng-template>
  `,
})
export class SelectListBody {
  readonly items = input<SelectListItem[]>([]);
  readonly multiple = input(false);
  /** Ids that are ticked (multi) or current (single). */
  readonly selected = input<string[]>([]);
  readonly emptyText = input<string>();
  /** A multi row ticked or unticked. (`toggle` is a native DOM event name.) */
  readonly toggleItem = output<string>();
  readonly pick = output<string>();
  protected readonly locale = injectLocale();
  private readonly selectedSet = computed(() => new Set(this.selected()));

  protected isSelected(id: string): boolean {
    return this.selectedSet().has(id);
  }
  protected singleClasses(item: SelectListItem): string {
    return cn(SINGLE, this.isSelected(item.id) && "zen-bg-zen-muted");
  }
  protected multiClasses(item: SelectListItem): string {
    return cn(ROW_CLASS, "zen-cursor-pointer hover:zen-bg-zen-muted", item.disabled && "zen-cursor-not-allowed zen-opacity-50");
  }
}

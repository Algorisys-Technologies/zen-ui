import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../dialog/dialog";
import { Button } from "../button/button";
import { Switch } from "../switch/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs/tabs";
import { SelectListBody } from "../select-list/select-list";
import { injectLocale } from "../locale/locale";

export interface ViewSettingsItem {
  id: string;
  label: string;
  /** Secondary line under the label. */
  description?: string;
}

export interface ViewSettingsFilterGroup {
  id: string;
  label: string;
  /** Checkbox rows. Default: true — filters are usually "any of these". */
  multiple?: boolean;
  items: ViewSettingsItem[];
}

export interface ViewSettingsValue {
  sortBy?: string | null;
  sortDescending?: boolean;
  groupBy?: string | null;
  groupDescending?: boolean;
  /** Filter group id → selected item ids. */
  filters?: Record<string, string[]>;
}

type Section = "sort" | "group" | "filter";

const EMPTY: ViewSettingsValue = { sortBy: null, sortDescending: false, groupBy: null, groupDescending: false, filters: {} };
const BADGE = "zen-ml-2 zen-rounded-zen-full zen-bg-zen-primary-soft zen-px-1.5 zen-text-xs zen-text-zen-primary-soft-fg";
const PANE = "zen-min-h-0 zen-flex-1 zen-overflow-y-auto zen-px-2 zen-py-2";
const DIRECTION =
  "zen-mt-2 zen-flex zen-items-center zen-gap-2 zen-border-0 zen-border-t zen-border-solid zen-border-zen-border zen-px-4 zen-pt-3 zen-text-sm";

/**
 * ViewSettingsDialog — the Angular port of React's `<ViewSettingsDialog>`:
 * sort / group / filter settings for a list or table. The caller owns the
 * data; this collects intent and hands it back on OK.
 *
 *   <zen-view-settings-dialog [(open)]="settingsOpen" [sortItems]="sorts" [filterGroups]="filters"
 *     [value]="settings" (confirm)="settings = $event" />
 *
 * Only the sections you pass get a tab, and the strip disappears when there is
 * one. Nothing commits until OK; Cancel restores `value` as it was on open;
 * Reset clears the draft and still needs OK. Picking the selected sort field
 * again clears it. Built on Dialog, Tabs and Switch, with the pickers' list.
 */
@Component({
  selector: "zen-view-settings-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, DialogContent, DialogTitle, DialogDescription, Button, Switch, Tabs, TabsList, TabsTrigger, TabsContent, SelectListBody, NgTemplateOutlet],
  host: { style: "display: contents", "[attr.title]": "null", "[attr.class]": "null" },
  template: `
    <zen-dialog [(open)]="open">
      <ng-template zenDialogContent [panelClass]="panelClasses()">
        <div class="zen-flex zen-flex-col zen-gap-2 zen-border-b zen-border-zen-border zen-px-6 zen-py-4">
          <h2 zenDialogTitle class="zen-pr-8">{{ title() ?? locale.t("viewSettings.title") }}</h2>
          @if (description()) {
            <p zenDialogDescription>{{ description() }}</p>
          }
        </div>

        @if (sections().length > 1) {
          <zen-tabs [defaultValue]="sections()[0]" class="zen-flex zen-min-h-0 zen-flex-1 zen-flex-col">
            <zen-tabs-list class="zen-mx-6 zen-mt-3">
              @for (key of sections(); track key) {
                <button zenTabsTrigger [value]="key">
                  {{ labelFor(key) }}
                  @if (key === "filter" && activeFilters() > 0) {
                    <span [class]="badge">{{ activeFilters() }}</span>
                  }
                </button>
              }
            </zen-tabs-list>
            @for (key of sections(); track key) {
              <zen-tabs-content [value]="key" [class]="pane">
                <ng-container *ngTemplateOutlet="paneTpl; context: { $implicit: key }" />
              </zen-tabs-content>
            }
          </zen-tabs>
        } @else {
          <div [class]="pane">
            @if (sections().length) {
              <ng-container *ngTemplateOutlet="paneTpl; context: { $implicit: sections()[0] }" />
            }
          </div>
        }

        <div class="zen-flex zen-items-center zen-justify-end zen-gap-2 zen-border-t zen-border-zen-border zen-px-6 zen-py-3">
          <button zenButton type="button" variant="ghost" color="neutral" size="sm" class="zen-mr-auto" (click)="reset()">
            {{ resetLabel() ?? locale.t("viewSettings.reset") }}
          </button>
          <button zenButton type="button" variant="outline" color="neutral" size="sm" (click)="open.set(false)">
            {{ cancelLabel() ?? locale.t("common.cancel") }}
          </button>
          <button zenButton type="button" size="sm" (click)="commit()">{{ confirmLabel() ?? locale.t("common.ok") }}</button>
        </div>
      </ng-template>
    </zen-dialog>

    <ng-template #paneTpl let-key>
      @switch (key) {
        @case ("sort") {
          <zen-select-list-body
            [items]="sortItems() ?? []"
            [selected]="draft().sortBy ? [draft().sortBy!] : []"
            [emptyText]="locale.t('viewSettings.noSortFields')"
            (toggleItem)="pickSort($event)"
            (pick)="pickSort($event)"
          />
          <!-- Disabled until a field is chosen: a direction with nothing to order is noise. -->
          <label [class]="directionClasses(!draft().sortBy)">
            <button zenSwitch [checked]="!!draft().sortDescending" [disabled]="!draft().sortBy" (checkedChange)="patch({ sortDescending: $event })"></button>
            {{ locale.t("viewSettings.descending") }}
          </label>
        }
        @case ("group") {
          <zen-select-list-body
            [items]="groupItems() ?? []"
            [selected]="draft().groupBy ? [draft().groupBy!] : []"
            [emptyText]="locale.t('viewSettings.noGroupFields')"
            (toggleItem)="pickGroup($event)"
            (pick)="pickGroup($event)"
          />
          <label [class]="directionClasses(!draft().groupBy)">
            <button zenSwitch [checked]="!!draft().groupDescending" [disabled]="!draft().groupBy" (checkedChange)="patch({ groupDescending: $event })"></button>
            {{ locale.t("viewSettings.descending") }}
          </label>
        }
        @default {
          <div class="zen-flex zen-flex-col zen-gap-3">
            @for (g of filterGroups() ?? []; track g.id) {
              <div>
                <div class="zen-px-4 zen-pb-1 zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ g.label }}</div>
                <zen-select-list-body
                  [items]="g.items"
                  [multiple]="g.multiple ?? true"
                  [selected]="draft().filters?.[g.id] ?? []"
                  [emptyText]="locale.t('viewSettings.noValues')"
                  (toggleItem)="toggleFilter(g.id, $event, g.multiple ?? true)"
                  (pick)="toggleFilter(g.id, $event, g.multiple ?? true)"
                />
              </div>
            }
          </div>
        }
      }
    </ng-template>
  `,
})
export class ViewSettingsDialog {
  /** Two-way `[(open)]`. */
  readonly open = model(false);
  readonly title = input<string>();
  /** Optional subtitle. Also the dialog's accessible description. */
  readonly description = input<string>();
  readonly sortItems = input<ViewSettingsItem[]>();
  readonly groupItems = input<ViewSettingsItem[]>();
  readonly filterGroups = input<ViewSettingsFilterGroup[]>();
  /** The settings the dialog opens with. Read when `open` becomes true. */
  readonly value = input<ViewSettingsValue>();
  readonly confirmLabel = input<string>();
  readonly cancelLabel = input<string>();
  readonly resetLabel = input<string>();
  readonly sortTabLabel = input<string>();
  readonly groupTabLabel = input<string>();
  readonly filterTabLabel = input<string>();
  /** Classes for the dialog panel — React's `className` on ViewSettingsDialog. */
  readonly userClass = input<string>("", { alias: "class" });
  /** The only way settings escape. */
  readonly confirm = output<ViewSettingsValue>();

  protected readonly locale = injectLocale();
  protected readonly badge = BADGE;
  protected readonly pane = PANE;
  protected readonly draft = signal<ViewSettingsValue>(EMPTY);

  protected readonly sections = computed<Section[]>(() => {
    const out: Section[] = [];
    if (this.sortItems()?.length) out.push("sort");
    if (this.groupItems()?.length) out.push("group");
    if (this.filterGroups()?.length) out.push("filter");
    return out;
  });
  protected readonly activeFilters = computed(() => Object.values(this.draft().filters ?? {}).reduce((n, ids) => n + ids.length, 0));
  protected readonly panelClasses = computed(() => cn("zen-flex zen-max-h-[85vh] zen-flex-col zen-overflow-hidden zen-p-0", this.userClass()));

  constructor() {
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        const seed = this.value();
        this.draft.set({ ...EMPTY, ...seed, filters: { ...(seed?.filters ?? {}) } });
      });
    });
  }

  protected labelFor(key: Section): string {
    if (key === "sort") return this.sortTabLabel() ?? this.locale.t("viewSettings.sort");
    if (key === "group") return this.groupTabLabel() ?? this.locale.t("viewSettings.group");
    return this.filterTabLabel() ?? this.locale.t("viewSettings.filter");
  }

  protected directionClasses(disabled: boolean): string {
    return cn(DIRECTION, disabled && "zen-opacity-50");
  }

  protected patch(next: Partial<ViewSettingsValue>): void {
    this.draft.update((prev) => ({ ...prev, ...next }));
  }

  // Picking the selected field again clears it: a sort you cannot turn off is a trap.
  protected pickSort(id: string): void {
    this.patch({ sortBy: this.draft().sortBy === id ? null : id });
  }
  protected pickGroup(id: string): void {
    this.patch({ groupBy: this.draft().groupBy === id ? null : id });
  }

  protected toggleFilter(groupId: string, itemId: string, multiple: boolean): void {
    this.draft.update((prev) => {
      const current = prev.filters?.[groupId] ?? [];
      const next = multiple
        ? current.includes(itemId)
          ? current.filter((x) => x !== itemId)
          : [...current, itemId]
        : current.includes(itemId)
          ? []
          : [itemId];
      return { ...prev, filters: { ...prev.filters, [groupId]: next } };
    });
  }

  protected reset(): void {
    this.draft.set({ ...EMPTY, filters: {} });
  }

  protected commit(): void {
    this.confirm.emit(this.draft());
    this.open.set(false);
  }
}

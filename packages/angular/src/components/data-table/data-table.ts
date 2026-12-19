import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnInit,
  type TemplateRef,
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  clampColumnSize,
  columnCellClass,
  columnHeaderClass,
  columnLabel,
  columnMinWidth,
  columnResizeDelta,
  moveColumn,
  respectsColumnSizes,
  withUtilityPins,
  withoutUtilityPins,
} from "@algorisys/zen-ui-core/columns";
import { describeColumnFilter } from "@algorisys/zen-ui-core/column-filter";
import { aggregate as aggregateValues, totalPrecision } from "@algorisys/zen-ui-core/aggregate";
import { formatNumber, validLocale } from "@algorisys/zen-ui-core/number-format";
import { buildExportRequest, EXPORT_FILE, type ExportColumn, type ExportFormat, type ExportRequest } from "@algorisys/zen-ui-core/export-request";
import { cellKeyTarget, ownsArrowKeys, rowKeyTarget, type GridCell } from "@algorisys/zen-ui-core/row-keys";
import { clampRange, inRect, parseTsv, pastePlan, rangeRect, toTsv, type CellRange, type CellRect } from "@algorisys/zen-ui-core/grid-range";
import { moveItem } from "@algorisys/zen-ui-core/sortable";
import { rowWindow } from "@algorisys/zen-ui-core/virtual-window";
import {
  createTable,
  resolveFilterFn,
  type ColumnFiltersState,
  type ColumnOrderState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ExpandedState,
  type FilterFn,
  type GroupingState,
  type ModelColumn,
  type PaginationState,
  type RowPinningState,
  type RowSelectionState,
  type SortingState,
  type TableState,
  type VisibilityState,
} from "@algorisys/zen-ui-core/table-model";
import { injectLocale } from "../locale/locale";
import { Button } from "../button/button";
import { Checkbox } from "../checkbox/checkbox";
import { Input } from "../input/input";
import { Select } from "../select/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../dropdown-menu/dropdown-menu";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "../context-menu/context-menu";
import { MENU_LAYER_HOST } from "../menu/menu";
import { isListened } from "../../lib/listened";
import { seedModel } from "../../lib/seed-model";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "./table";
import { DataTableFilter, dataTableFilterFn } from "./filters";
import { DataTableEditor } from "./edit-cell";
import type {
  CellContext,
  CellEditPayload,
  Column,
  ColumnDef,
  ColumnMeta,
  DataTableApi,
  DataTableBulkContext,
  DataTableCell,
  DataTableManualPagination,
  DataTableMenuTarget,
  HeaderContext,
  Renderable,
  Row,
} from "./types";

export type * from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- columns of any value type
type AnyColumnDef<T> = ColumnDef<T, any>;
type EditingState = { rowId: string; columnId: string; seed?: string };
type BodyItem<T> = { kind: "row" | "sub"; row: Row<T>; key: string };
type Rendered<T> = { kind: "spacer"; key: string; height: number } | { kind: "item"; key: string; item: BodyItem<T>; index: number };
type ServerExport = (format: ExportFormat, request: ExportRequest) => unknown;

const EMPTY_GROUPING: GroupingState = [];
const EMPTY_PINNING: ColumnPinningState = { left: [], right: [] };
const EMPTY_ROW_PINNING: RowPinningState = { top: [], bottom: [] };
const EMPTY_VISIBILITY: VisibilityState = {};
const ORIGIN: GridCell = { row: 0, col: 0 };
const PERSIST_PREFIX = "zen-dt:";
const px = (n: number) => `${Math.round(n * 100) / 100}px`;

interface PersistedState {
  v: 1;
  columnOrder?: ColumnOrderState;
  columnSizing?: ColumnSizingState;
  columnVisibility?: VisibilityState;
  columnPinning?: ColumnPinningState;
}
function loadPersisted(key: string | undefined): PersistedState | null {
  if (!key || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PERSIST_PREFIX + key);
    const parsed = raw ? (JSON.parse(raw) as PersistedState) : null;
    return parsed?.v === 1 ? parsed : null;
  } catch {
    return null;
  }
}
const csvEscape = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * The component's class strings, built when a DataTable is created rather than at
 * import: an object literal of cn() calls at module scope is a side effect the
 * build cannot mark pure, and it rode into every app (3.3 kB in a Button-only one).
 */
function tableClasses() {
  const iconButton = cn(
    "zen-inline-flex zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer",
    "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  );
  const expandClass = cn(iconButton, "zen-h-6 zen-w-6 zen-transition-transform");
  const groupClass = cn(iconButton, "zen-h-5 zen-w-5 zen-transition-transform");
  const dragClass = cn(iconButton, "zen-cursor-grab active:zen-cursor-grabbing zen-h-6 zen-w-6 zen-touch-none");
  const sortClass = cn(
      "zen-w-full zen-h-full zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2",
      "zen-inline-flex zen-items-center zen-gap-1 zen-text-start zen-font-inherit zen-text-inherit zen-[text-transform:inherit] zen-[letter-spacing:inherit]",
      "zen-bg-transparent zen-border-0 zen-cursor-pointer",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
    );
  const headLabelClass = "zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2 zen-inline-flex zen-items-center zen-gap-1";
  const resizeClass = cn(
      "zen-absolute zen-right-0 zen-top-0 zen-h-full zen-w-1.5 zen-cursor-col-resize zen-select-none zen-touch-none",
      "zen-bg-transparent zen-border-0 zen-p-0",
      "hover:zen-bg-zen-primary focus-visible:zen-bg-zen-primary focus-visible:zen-outline-none",
    );
  const bulkClass = cn(
      "zen-flex zen-items-center zen-gap-3 zen-px-3 zen-py-2",
      "zen-rounded-zen-md zen-bg-zen-primary-soft zen-border zen-border-zen-primary-soft",
      "zen-text-zen-primary-soft-fg",
    );
  const linkClass = cn(
      "zen-text-xs zen-underline zen-underline-offset-2",
      "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-inherit",
      "hover:zen-opacity-80",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
    );
  const clearSelectionClass = cn(
      "zen-inline-flex zen-items-center zen-justify-center zen-h-6 zen-w-6",
      "zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer",
      "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
      "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
    );
  const chipClass = cn(
      "zen-inline-flex zen-items-center zen-gap-1 zen-px-2 zen-py-0.5",
      "zen-text-xs zen-font-medium",
      "zen-rounded-zen-full zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
      "zen-border zen-border-zen-primary-soft",
    );
  const chipRemoveClass = cn(
      "zen-inline-flex zen-items-center zen-justify-center",
      "zen-h-4 zen-w-4 zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer",
      "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
      "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
    );
  const clearAllClass = cn(
      "zen-ml-1 zen-inline-flex zen-items-center zen-text-xs zen-px-2 zen-py-0.5 zen-rounded-zen-sm",
      "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
      "zen-bg-transparent zen-border-0 zen-cursor-pointer",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
    );
  const editableClass = cn(
      "zen-w-full zen-h-full zen-inline-flex zen-items-center zen-cursor-text",
      "zen-rounded-zen-sm",
      "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
    );
  const navEditableClass = "zen-w-full zen-h-full zen-inline-flex zen-items-center zen-cursor-text";
  const statusClass = "zen-text-center zen-text-zen-muted-fg zen-py-6";
  return {
    expand: expandClass,
    group: groupClass,
    drag: dragClass,
    sort: sortClass,
    headLabel: headLabelClass,
    resize: resizeClass,
    bulk: bulkClass,
    link: linkClass,
    clearSelection: clearSelectionClass,
    chip: chipClass,
    chipRemove: chipRemoveClass,
    clearAll: clearAllClass,
    editable: editableClass,
    navEditable: navEditableClass,
    status: statusClass,
  };
}

/**
 * DataTable — the Angular port of React's DataTable, on core's own table
 * engine (`@algorisys/zen-ui-core/table-model`) instead of TanStack, so the
 * package has no third-party runtime dependency.
 *
 *   <zen-data-table [data]="orders" [columns]="columns" enableSorting enablePagination />
 *
 * A column's `header`, `cell`, `footer` and `aggregatedCell` are a string, a
 * function of the context, or an `<ng-template let-c>`. React's ReactNode
 * render props (`renderSubRow`, `renderBulkActions`, `contextMenu`) are
 * templates here, each given its argument as `$implicit`. Every controlled
 * pair (`sorting` / `onSortingChange`, …) is a `model()`: `[(sorting)]`.
 */
@Component({
  selector: "zen-data-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    Table,
    TableHeader,
    TableBody,
    TableFooter,
    TableRow,
    TableHead,
    TableCell,
    Button,
    Checkbox,
    Input,
    Select,
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuCheckboxItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    ContextMenu,
    ContextMenuTrigger,
    ContextMenuContent,
    DataTableFilter,
    DataTableEditor,
  ],
  host: { "[class]": "hostClasses()" },
  template: `
    <!-- toolbar -->
    @if (enableColumnFilters() || menusOnTop()) {
      <div class="zen-flex zen-items-center zen-gap-2">
        @if (enableColumnFilters()) {
          <input zenInput class="zen-max-w-xs" [value]="globalFilterValue()" [placeholder]="globalFilterPlaceholder() ?? loc.t('dataTable.search')"
            (input)="setGlobalFilter($any($event.target).value)" />
        }
        @if (menusOnTop()) {
          <div class="zen-ml-auto zen-flex zen-items-center zen-gap-2"><ng-container [ngTemplateOutlet]="menus" /></div>
        }
      </div>
    }

    <!-- bulk actions -->
    @if (renderBulkActions() && selectedCount() > 0) {
      <div [class]="C.bulk" role="toolbar" [attr.aria-label]="loc.t('dataTable.bulkActions')">
        <span class="zen-text-sm zen-font-medium" aria-live="polite" aria-atomic="true">{{ loc.t("dataTable.nSelected", { count: selectedCount() }) }}</span>
        @if (showCrossPage()) {
          <button type="button" [class]="C.link" (click)="selectAllMatching()">{{ loc.t("dataTable.selectAllMatching", { count: filteredCount() }) }}</button>
        }
        <div class="zen-ml-auto zen-flex zen-items-center zen-gap-2">
          <ng-container [ngTemplateOutlet]="renderBulkActions()!" [ngTemplateOutletContext]="bulkContext()" />
          <button type="button" [class]="C.clearSelection" [attr.aria-label]="loc.t('dataTable.clearSelection')" (click)="api.resetRowSelection()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>
      </div>
    }

    <!-- active filter chips -->
    @if (chips().length) {
      <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2" role="group" [attr.aria-label]="loc.t('dataTable.activeFilters')">
        <span class="zen-text-xs zen-text-zen-muted-fg">{{ loc.t("dataTable.filtersLabel") }}</span>
        @for (chip of chips(); track chip.id) {
          <span [class]="C.chip">
            <span>{{ chip.label }}</span>
            <button type="button" [class]="C.chipRemove" [attr.aria-label]="loc.t('dataTable.removeChip', { label: chip.label })" (click)="removeChip(chip.id)">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </span>
        }
        <button type="button" [class]="C.clearAll" (click)="clearFilters()">{{ loc.t("dataTable.clearAll") }}</button>
      </div>
    }

    <!-- the table -->
    <div #frame [class]="frameClasses()" [attr.aria-busy]="loading() || null">
      @if (contextMenu()) {
        <zen-context-menu>
          <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- Shift+F10 / the menu key bubbling from the focused row or cell inside; the wrapper is not a control -->
          <div zenContextMenuTrigger class="zen-contents" (keydown)="onMenuKey($event)">
            <ng-container [ngTemplateOutlet]="tableArea" />
          </div>
          <ng-template zenContextMenuContent panelClass="zen-min-w-48">
            @if (menuTarget(); as target) {
              <ng-container [ngTemplateOutlet]="contextMenu()!" [ngTemplateOutletContext]="menuContext()" [ngTemplateOutletInjector]="menuInjector" />
            }
          </ng-template>
        </zen-context-menu>
      } @else {
        <ng-container [ngTemplateOutlet]="tableArea" />
      }
    </div>

    <!-- pager -->
    @if (paged()) {
      <div class="zen-flex zen-items-center zen-justify-between zen-gap-3 zen-text-sm">
        <div class="zen-text-zen-muted-fg">
          @if (enableRowSelection()) {
            {{ loc.t("dataTable.selectedOf", { selected: selectedCount(), total: filteredCount() }) }}
          } @else {
            {{ loc.t("dataTable.pageOf", { page: pagination().pageIndex + 1, pages: pageCountShown() }) }}
          }
        </div>
        <div class="zen-flex zen-items-center zen-gap-3">
          @if (menusInPager()) {
            <div class="zen-flex zen-items-center zen-gap-2"><ng-container [ngTemplateOutlet]="menus" /></div>
          }
          @if (!manualPagination()) {
            <div class="zen-flex zen-items-center zen-gap-2">
              <span class="zen-text-zen-muted-fg" aria-hidden="true">{{ loc.t("dataTable.rowsPerPage") }}</span>
              <div style="width: 88px">
                <zen-select [options]="pageSizeChoices()" [value]="'' + pagination().pageSize" [aria-label]="loc.t('dataTable.rowsPerPage')"
                  (change)="api.setPageSize(+($event ?? pagination().pageSize))" />
              </div>
            </div>
          }
          <div class="zen-flex zen-items-center zen-gap-1">
            <button zenButton variant="outline" color="neutral" size="sm" [disabled]="!api.getCanPreviousPage()" [attr.aria-label]="loc.t('dataTable.firstPage')" (click)="api.setPageIndex(0)">«</button>
            <button zenButton variant="outline" color="neutral" size="sm" [disabled]="!api.getCanPreviousPage()" [attr.aria-label]="loc.t('dataTable.previousPage')" (click)="api.previousPage()">‹</button>
            <button zenButton variant="outline" color="neutral" size="sm" [disabled]="!api.getCanNextPage()" [attr.aria-label]="loc.t('dataTable.nextPage')" (click)="api.nextPage()">›</button>
            <button zenButton variant="outline" color="neutral" size="sm" [disabled]="!api.getCanNextPage()" [attr.aria-label]="loc.t('dataTable.lastPage')" (click)="api.setPageIndex(api.getPageCount() - 1)">»</button>
          </div>
        </div>
      </div>
    }

    <!-- ===== templates ===== -->

    <ng-template #menus>
      @if (exportOn()) {
        @if (onExport()) {
          <div class="zen-flex zen-items-center zen-gap-2">
            @if (exportError()) {
              <span role="alert" class="zen-text-sm zen-text-zen-error" data-export-error="">{{ exportError() }}</span>
            }
            <span class="zen-sr-only" role="status">{{ exportStatus() }}</span>
            <zen-dropdown-menu>
              <button zenButton variant="outline" color="neutral" size="sm" zenDropdownMenuTrigger [disabled]="!!exportBusy()" [loading]="!!exportBusy()">
                {{ exportBusy() ? loc.t("dataTable.exportPreparing") : loc.t("dataTable.export") }}
              </button>
              <ng-template zenDropdownMenuContent align="end" panelClass="zen-min-w-52">
                <zen-dropdown-menu-label>{{ loc.t("dataTable.exportTo") }}</zen-dropdown-menu-label>
                @for (f of exportFormatList(); track f) {
                  <zen-dropdown-menu-item (select)="runServerExport(f)">{{ exportLabel(f) }}</zen-dropdown-menu-item>
                }
                @if (selectedIds().length) {
                  <zen-dropdown-menu-separator />
                  <zen-dropdown-menu-checkbox-item [checked]="exportSelectedOnly()" (checkedChange)="exportSelectedOnly.set($event === true)" (select)="$event.preventDefault()">
                    {{ loc.t("dataTable.exportOnlySelected", { count: selectedIds().length }) }}
                  </zen-dropdown-menu-checkbox-item>
                }
              </ng-template>
            </zen-dropdown-menu>
          </div>
        } @else {
          <zen-dropdown-menu>
            <button zenButton variant="outline" color="neutral" size="sm" zenDropdownMenuTrigger>{{ loc.t("dataTable.export") }}</button>
            <ng-template zenDropdownMenuContent align="end" panelClass="zen-min-w-44">
              <zen-dropdown-menu-label>{{ exportOnlySelected() ? loc.t("dataTable.exportSelectedRows") : loc.t("dataTable.exportVisibleRows") }}</zen-dropdown-menu-label>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-item (select)="exportCsv()">{{ loc.t("dataTable.exportCsv") }}</zen-dropdown-menu-item>
              <zen-dropdown-menu-item (select)="exportJson()">{{ loc.t("dataTable.exportJson") }}</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        }
      }
      @if (groupingActive() && groupableColumns().length) {
        <zen-dropdown-menu>
          <button zenButton variant="outline" color="neutral" size="sm" zenDropdownMenuTrigger>
            {{ groupingState().length ? loc.t("dataTable.groupByCount", { count: groupingState().length }) : loc.t("dataTable.groupBy") }}
          </button>
          <ng-template zenDropdownMenuContent align="end" panelClass="zen-min-w-44">
            <zen-dropdown-menu-label>{{ loc.t("dataTable.groupRowsBy") }}</zen-dropdown-menu-label>
            <zen-dropdown-menu-separator />
            @for (column of groupableColumns(); track column.id) {
              <zen-dropdown-menu-checkbox-item [checked]="column.getIsGrouped()" (checkedChange)="column.toggleGrouping()">{{ groupLabel(column) }}</zen-dropdown-menu-checkbox-item>
            }
          </ng-template>
        </zen-dropdown-menu>
      }
      @if (enableColumnVisibility() && hideableColumns().length) {
        <zen-dropdown-menu>
          <button zenButton variant="outline" color="neutral" size="sm" zenDropdownMenuTrigger>{{ loc.t("dataTable.columns") }}</button>
          <ng-template zenDropdownMenuContent align="end" panelClass="zen-min-w-56">
            <zen-dropdown-menu-label>{{ enableColumnPinning() ? loc.t("dataTable.manageColumns") : loc.t("dataTable.toggleColumns") }}</zen-dropdown-menu-label>
            <zen-dropdown-menu-separator />
            @for (column of hideableColumns(); track column.id) {
              @if (!enableColumnPinning()) {
                <zen-dropdown-menu-checkbox-item [attr.data-column-id]="column.id" [attr.aria-keyshortcuts]="enableColumnOrdering() ? 'Alt+ArrowUp Alt+ArrowDown' : null"
                  [checked]="column.getIsVisible()" (checkedChange)="column.toggleVisibility($event === true)" (select)="$event.preventDefault()"
                  (keydown)="onColumnItemKey($event, column.id)">{{ label(column) }}</zen-dropdown-menu-checkbox-item>
              } @else {
                <zen-dropdown-menu-sub>
                  <zen-dropdown-menu-sub-trigger [attr.data-column-id]="column.id"><span class="zen-flex-1 zen-truncate">{{ label(column) }}</span></zen-dropdown-menu-sub-trigger>
                  <ng-template zenDropdownMenuSubContent>
                    <zen-dropdown-menu-checkbox-item [checked]="column.getIsVisible()" (checkedChange)="column.toggleVisibility($event === true)" (select)="$event.preventDefault()">
                      {{ loc.t("dataTable.showColumn") }}
                    </zen-dropdown-menu-checkbox-item>
                    <zen-dropdown-menu-separator />
                    <zen-dropdown-menu-radio-group [value]="column.getIsPinned() || 'none'" (valueChange)="pinColumn(column, $event)">
                      <zen-dropdown-menu-radio-item value="none" [closeOnSelect]="false">{{ loc.t("dataTable.pinNone") }}</zen-dropdown-menu-radio-item>
                      <zen-dropdown-menu-radio-item value="left" [closeOnSelect]="false">{{ loc.t("dataTable.pinTo", { side: loc.t("dataTable.sideLeft") }) }}</zen-dropdown-menu-radio-item>
                      <zen-dropdown-menu-radio-item value="right" [closeOnSelect]="false">{{ loc.t("dataTable.pinTo", { side: loc.t("dataTable.sideRight") }) }}</zen-dropdown-menu-radio-item>
                    </zen-dropdown-menu-radio-group>
                  </ng-template>
                </zen-dropdown-menu-sub>
              }
            }
            <zen-dropdown-menu-separator />
            <zen-dropdown-menu-item (select)="resetColumns()">{{ loc.t("dataTable.resetColumns") }}</zen-dropdown-menu-item>
            @if (enableColumnOrdering() && !enableColumnPinning()) {
              <p class="zen-m-0 zen-px-2 zen-pb-1 zen-pt-1.5 zen-text-xs zen-text-zen-muted-fg" aria-hidden="true">{{ loc.t("dataTable.moveColumnHint") }}</p>
            }
          </ng-template>
        </zen-dropdown-menu>
      }
    </ng-template>

    <ng-template #tableArea>
      <zen-table [containerClass]="fillHeight() ? 'zen-min-h-0 zen-flex-1' : ''" [containerStyle]="containerStyle()" [class]="virtualize() ? 'zen-table-fixed' : ''">
        <thead zenTableHeader [class]="headerVariant() === 'underline' ? '[&_tr:last-child]:zen-border-b-2 [&_tr:last-child]:zen-border-zen-primary' : ''">
          <tr zenTableRow [class]="headRowClass()">
            @for (column of visibleColumns(); track column.id) {
              <th zenTableHead [class]="headClass(column)" [style]="headStyle(column)" [attr.aria-sort]="ariaSort(column)"
                [attr.data-active]="column.getIsSorted() ? 'true' : null" [attr.data-column-head]="column.id"
                [attr.tabindex]="enableColumnOrdering() ? 0 : null"
                [attr.aria-pressed]="enableColumnOrdering() ? (pickedColumn() === column.id) : null"
                (pointerdown)="enableColumnOrdering() ? onHeadPointerDown($event, column) : null"
                (keydown)="enableColumnOrdering() ? onHeadKey($event, column) : null">
                @switch (column.id) {
                  @case ("__select__") {
                    <span [class]="C.headLabel">
                      <button zenCheckbox [checked]="api.getIsAllRowsSelected()" [indeterminate]="!api.getIsAllRowsSelected() && api.getIsSomeRowsSelected()"
                        (checkedChange)="api.toggleAllRowsSelected($event === true)" [attr.aria-label]="loc.t('dataTable.selectAll')"></button>
                    </span>
                  }
                  @case ("__expand__") { <span [class]="C.headLabel"><span class="zen-sr-only">{{ loc.t("dataTable.expand") }}</span></span> }
                  @case ("__drag__") { <span [class]="C.headLabel"><span class="zen-sr-only">{{ loc.t("dataTable.reorder") }}</span></span> }
                  @default {
                    @if (column.getCanSort()) {
                      <button type="button" [class]="C.sort" [attr.aria-label]="sortLabel(column)" (click)="onSortClick($event, column)">
                        <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.header ?? defaultHeader(column), ctx: headerCtx(column) }" />
                        @switch (column.getIsSorted()) {
                          @case ("asc") { <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15" /></svg> }
                          @case ("desc") { <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg> }
                          @default { <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-opacity-60" aria-hidden="true"><polyline points="8 9 12 5 16 9" /><polyline points="16 15 12 19 8 15" /></svg> }
                        }
                        @if (sortPriority(column); as n) {
                          <span aria-hidden="true" class="zen-font-semibold zen-text-zen-muted-fg zen-ml-0.5" [attr.title]="loc.t('dataTable.sortPriority', { n })">{{ n }}</span>
                        }
                      </button>
                    } @else {
                      <span [class]="C.headLabel">
                        <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.header ?? defaultHeader(column), ctx: headerCtx(column) }" />
                      </span>
                    }
                  }
                }
                @if (enableColumnResizing() && column.getCanResize()) {
                  <div role="separator" tabindex="0" aria-orientation="vertical" [class]="resizeClass(column)"
                    [attr.aria-label]="loc.t('dataTable.resize', { column: label(column) })" [attr.aria-valuenow]="round(column.getSize())"
                    [attr.aria-valuemin]="column.columnDef.minSize ?? 20" [attr.aria-valuemax]="maxSizeOf(column)"
                    (pointerdown)="onResizeStart($event, column)" (click)="$event.stopPropagation()" (keydown)="onResizeKey($event, column)"></div>
                }
              </th>
            }
          </tr>
          @if (enablePerColumnFilters()) {
            <tr zenTableRow [class]="headRowClass()" [style]="stickyHeaderActive() ? 'top: var(--zen-dt-header-h, 40px)' : ''">
              @for (column of visibleColumns(); track column.id) {
                <th zenTableHead class="zen-px-2 zen-py-1" [style]="filterHeadStyle(column)">
                  @if (column.getCanFilter() && !column.id.startsWith("__")) {
                    <zen-data-table-filter [column]="column" [operators]="enableFilterOperators()" />
                  }
                </th>
              }
            </tr>
          }
        </thead>
        <tbody zenTableBody>
          @if (loading()) {
            <tr zenTableRow><td zenTableCell [attr.colspan]="visibleColumns().length" [class]="C.status">{{ loc.t("dataTable.loading") }}</td></tr>
          } @else if (bodyRows().length === 0) {
            <tr zenTableRow><td zenTableCell [attr.colspan]="visibleColumns().length" [class]="C.status">{{ emptyMessage() ?? loc.t("dataTable.noResults") }}</td></tr>
          } @else if (virtualize()) {
            @for (r of rendered(); track r.key) {
              @if (r.kind === "spacer") {
                <tr aria-hidden="true" data-virtual-spacer=""><td [attr.colspan]="visibleColumns().length" [style]="'height: ' + r.height + 'px; padding: 0; border: 0'"></td></tr>
              } @else if (r.item.kind === "row") {
                <ng-container [ngTemplateOutlet]="dataRow" [ngTemplateOutletContext]="{ $implicit: r.item.row, index: rowIndexOf(r.item.row.id), virt: r.index }" />
              } @else {
                <ng-container [ngTemplateOutlet]="subPanel" [ngTemplateOutletContext]="{ $implicit: r.item.row, virt: r.index }" />
              }
            }
          } @else {
            @for (row of bodyRows(); track row.id; let index = $index) {
              <ng-container [ngTemplateOutlet]="dataRow" [ngTemplateOutletContext]="{ $implicit: row, index }" />
              @if (expansionActive() && renderSubRow() && row.getIsExpanded() && !row.getIsGrouped()) {
                <ng-container [ngTemplateOutlet]="subPanel" [ngTemplateOutletContext]="{ $implicit: row }" />
              }
            }
          }
        </tbody>
        @if (hasFooter()) {
          <tfoot zenTableFooter [attr.data-totals]="hasTotals() ? '' : null">
            <tr zenTableRow>
              @for (column of visibleColumns(); track column.id) {
                <td zenTableCell [class]="footClass(column)" [style]="footStyle(column)">
                  @if (column.columnDef.footer !== undefined) {
                    <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.footer, ctx: headerCtx(column) }" />
                  }
                </td>
              }
            </tr>
          </tfoot>
        }
      </zen-table>
    </ng-template>

    <ng-template #dataRow let-row let-index="index" let-virt="virt">
      <tr zenTableRow [class]="rowClasses(row)" [style]="rowStyle(row, index)"
        [attr.data-zen-row]="row.id" [attr.data-index]="virt ?? null" [attr.aria-rowindex]="virt !== undefined ? headerRowCount() + virt + 1 : null"
        [attr.data-pinned-row]="rowPinningActive() && row.getIsPinned() ? row.id : null"
        [attr.data-dragging]="rowDragging() === row.id ? 'true' : null"
        [attr.data-row-id]="contextMenu() ? row.id : null"
        [attr.data-drop]="dropEdge(index) ?? null"
        [attr.tabindex]="keyboard() ? (index === tabStop() ? 0 : -1) : null"
        [attr.aria-label]="keyboard() && rowLabel() ? rowLabel()!(row) : null"
        [attr.aria-selected]="keyboard() && enableRowSelection() ? (row.getIsSelected() ? 'true' : 'false') : null"
        [attr.data-state]="row.getIsSelected() ? 'selected' : null"
        [attr.data-grouped]="row.getIsGrouped() ? 'true' : null"
        (keydown)="keyboard() ? onRowKey($event, row, index) : null" (focus)="keyboard() ? tabStop.set(index) : null">
        @for (column of visibleColumns(); track column.id; let ci = $index) {
          @let navCol = navColIndex().get(column.id);
          @let isActive = navCol !== undefined && index === activeCell().row && navCol === activeCell().col;
          @let isSel = navCol !== undefined && cellSelected(index, navCol);
          <td zenTableCell [class]="cellClass(row, column, isSel)" [style]="cellStyle(column, index, isSel)"
            [attr.role]="enableCellNavigation() ? 'gridcell' : null"
            [attr.tabindex]="navCol === undefined ? null : isActive ? 0 : -1"
            [attr.aria-selected]="navCol !== undefined ? (isSel || isActive ? 'true' : 'false') : null"
            [attr.data-row]="navCol !== undefined ? row.id : null" [attr.data-col]="navCol !== undefined ? column.id : null"
            [attr.data-column]="contextMenu() ? column.id : null">
            @switch (column.id) {
              @case ("__select__") {
                <button zenCheckbox [checked]="row.getIsSelected()" (checkedChange)="row.toggleSelected($event === true)" [attr.aria-label]="loc.t('dataTable.selectRow', { n: row.index + 1 })"></button>
              }
              @case ("__expand__") {
                <button type="button" [class]="expandClass(row)" [attr.aria-expanded]="row.getIsExpanded()" (click)="row.toggleExpanded()"
                  [attr.aria-label]="loc.t(row.getIsExpanded() ? 'dataTable.collapseRow' : 'dataTable.expandRow')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg>
                </button>
              }
              @case ("__drag__") {
                <button type="button" data-drag-handle="" [class]="C.drag" [attr.aria-label]="loc.t('dataTable.dragRow')"
                  [attr.aria-pressed]="pickedRow()?.id === row.id ? 'true' : 'false'"
                  (pointerdown)="onRowDragStart($event, row.id)" (keydown)="onHandleKey($event, row.id)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>
                </button>
              }
              @default {
                @if (column.getIsGrouped() && column.id === row.groupingColumnId) {
                  <div class="zen-inline-flex zen-items-center zen-gap-1.5">
                    <button type="button" [class]="groupToggleClass(row)" [attr.aria-expanded]="row.getIsExpanded()" (click)="row.getToggleExpandedHandler()()"
                      [attr.aria-label]="loc.t(row.getIsExpanded() ? 'dataTable.collapseGroup' : 'dataTable.expandGroup')">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg>
                    </button>
                    <span class="zen-font-medium"><ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.cell, ctx: cellCtx(row, column) }" /></span>
                    <span class="zen-text-xs zen-text-zen-muted-fg">({{ row.subRows.length }})</span>
                  </div>
                } @else if (column.getIsGrouped()) {
                  <!-- placeholder: the grouped value is on the group row -->
                } @else if (row.subRows.length) {
                  <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.aggregatedCell, ctx: cellCtx(row, column) }" />
                } @else if (editingAt(row.id, column.id)) {
                  <zen-data-table-editor [variant]="metaOf(column)?.editVariant ?? 'text'" [initialValue]="editorInitial(row, column)"
                    [seeded]="editorSeeded(column)" [options]="metaOf(column)?.editOptions ?? []"
                    (committed)="commitEdit(row.id, column.id, $event)" (cancelled)="cancelEdit()" />
                } @else if (isEditable(row, column)) {
                  @if (navCol !== undefined) {
                    <div [class]="C.navEditable"><ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.cell, ctx: cellCtx(row, column) }" /></div>
                  } @else {
                    <div role="button" tabindex="0" [class]="C.editable" [attr.aria-label]="loc.t('dataTable.editCell', { column: editName(column) })"
                      (dblclick)="startEdit(row.id, column.id)" (keydown)="onEditableKey($event, row.id, column.id)">
                      <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.cell, ctx: cellCtx(row, column) }" />
                    </div>
                  }
                } @else {
                  <ng-container [ngTemplateOutlet]="out" [ngTemplateOutletContext]="{ $implicit: column.columnDef.cell, ctx: cellCtx(row, column) }" />
                }
              }
            }
          </td>
        }
      </tr>
    </ng-template>

    <ng-template #subPanel let-row let-virt="virt">
      <tr zenTableRow [attr.data-expanded-of]="row.id" [attr.data-index]="virt ?? null" [attr.aria-rowindex]="virt !== undefined ? headerRowCount() + virt + 1 : null">
        <td zenTableCell [attr.colspan]="visibleColumns().length" class="zen-p-0 zen-bg-zen-muted">
          <ng-container [ngTemplateOutlet]="renderSubRow()!" [ngTemplateOutletContext]="subRowCtx(row)" />
        </td>
      </tr>
    </ng-template>

    <!-- A header / cell / footer renderer: a template, a function, or text. -->
    <ng-template #out let-content let-ctx="ctx">
      @if (isTemplate(content)) {
        <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="wrapped(ctx)" />
      } @else {<ng-container>{{ textOf(content, ctx) }}</ng-container>}
    </ng-template>
  `,
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows of any shape unless typed by [data]
export class DataTable<TData = any> implements OnInit {
  readonly data = input<readonly TData[]>([]);
  readonly columns = input<AnyColumnDef<TData>[]>([]);

  /* feature toggles */
  readonly enableSorting = input(false, { transform: booleanAttribute });
  readonly enableMultiSort = input(false, { transform: booleanAttribute });
  readonly enablePagination = input(false, { transform: booleanAttribute });
  readonly enableColumnFilters = input(false, { transform: booleanAttribute });
  readonly enableRowSelection = input(false, { transform: booleanAttribute });
  readonly enableColumnVisibility = input(false, { transform: booleanAttribute });
  /** Where the Export / Group by / Columns menus sit: the toolbar, or the pager row. */
  readonly toolbarPlacement = input<"top" | "pagination">("top");
  /** The older whole-table virtualization; here it renders through the row window as enableRowVirtualization does, without ordering, sub-rows or grouping. */
  readonly enableVirtualization = input(false, { transform: booleanAttribute });
  /** Render only the rows in view (thousands of rows), keeping every other feature. */
  readonly enableRowVirtualization = input(false, { transform: booleanAttribute });
  readonly enableColumnOrdering = input(false, { transform: booleanAttribute });
  readonly enableColumnResizing = input(false, { transform: booleanAttribute });
  readonly enablePerColumnFilters = input(false, { transform: booleanAttribute });
  readonly enableFilterOperators = input(true, { transform: booleanAttribute });
  readonly enableExport = input(false, { transform: booleanAttribute });
  readonly exportFilename = input("data-table");
  readonly exportOnlySelected = input(false, { transform: booleanAttribute });
  /** Server export: the format and the request (view, filters, columns); may return a Blob or a URL to download. A callback, as React's, because its result matters. */
  readonly onExport = input<ServerExport>();
  readonly exportFormats = input<ExportFormat[]>();
  readonly exportContext = input<Record<string, unknown>>();
  readonly exportTitle = input<string>();
  readonly enableColumnSeparators = input(false, { transform: booleanAttribute });
  readonly enableRowOrdering = input(false, { transform: booleanAttribute });
  /** A detail panel under an expanded row: `<ng-template let-row>`. */
  readonly renderSubRow = input<TemplateRef<{ $implicit: Row<TData> }>>();
  readonly expanded = model<ExpandedState>({});
  readonly enableGrouping = input(false, { transform: booleanAttribute });
  readonly grouping = model<GroupingState>(EMPTY_GROUPING);
  readonly initialGrouping = input<GroupingState>();
  /** Classes for a body row — React's `rowClassName`. */
  readonly rowClass = input<(row: Row<TData>) => string | undefined>();
  /** Save the column layout (order, sizes, visibility, pins) in localStorage under `zen-dt:<key>`. */
  readonly persistKey = input<string>();
  readonly getRowId = input<(row: TData, index: number, parent?: Row<TData>) => string>();
  /** Actions for the selected rows, in the bar that appears above the table: `<ng-template let-b>` gets `{ table, rows, clear }`. */
  readonly renderBulkActions = input<TemplateRef<{ $implicit: DataTableBulkContext<TData> }>>();
  readonly enableCellNavigation = input(false, { transform: booleanAttribute });
  /** A row's context menu: `<ng-template let-t>` of ContextMenu items, given `{ row, column, selection }`. */
  readonly contextMenu = input<TemplateRef<{ $implicit: DataTableMenuTarget<TData> }>>();
  readonly enableKeyboardNavigation = input(false, { transform: booleanAttribute });
  readonly rowLabel = input<(row: Row<TData>) => string>();
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  readonly stickyFooter = input(false, { transform: booleanAttribute });
  readonly fillHeight = input(false, { transform: booleanAttribute });
  readonly totalsOver = input<"filtered" | "page">();
  readonly enableColumnPinning = input(false, { transform: booleanAttribute });
  readonly columnPinning = model<ColumnPinningState>(EMPTY_PINNING);
  readonly initialColumnPinning = input<ColumnPinningState>();
  readonly enableRowPinning = input(false, { transform: booleanAttribute });
  readonly rowPinning = model<RowPinningState>(EMPTY_ROW_PINNING);
  readonly initialRowPinning = input<RowPinningState>();
  readonly respectColumnSizes = input<boolean | undefined>(undefined);
  readonly headerVariant = input<"plain" | "underline" | "branded">("plain");

  /* layout / messages */
  readonly pageSize = input(10, { transform: numberAttribute });
  readonly pageSizeOptions = input<number[]>([10, 20, 50, 100]);
  readonly maxBodyHeight = input(480, { transform: numberAttribute });
  readonly rowEstimatedHeight = input<number>();
  readonly globalFilterPlaceholder = input<string>();
  readonly emptyMessage = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /* server-driven */
  readonly manualPagination = input<DataTableManualPagination>();
  readonly manualSorting = input(false, { transform: booleanAttribute });
  readonly manualFiltering = input(false, { transform: booleanAttribute });

  /* controlled state — each a model: [(sorting)] */
  readonly sorting = model<SortingState>([]);
  readonly columnFilters = model<ColumnFiltersState>([]);
  readonly rowSelection = model<RowSelectionState>({});
  readonly columnVisibility = model<VisibilityState>(EMPTY_VISIBILITY);
  readonly globalFilter = model<string>("");

  readonly columnOrderChange = output<string[]>();
  readonly rowOrderChange = output<string[]>();
  readonly cellEdit = output<CellEditPayload>();
  /** A paste or a Delete over several cells: every edit at once. Without a listener each goes to (cellEdit). */
  readonly cellsEdit = output<CellEditPayload[]>();
  readonly rowActivate = output<{ row: Row<TData>; event: KeyboardEvent }>();

  protected readonly loc = injectLocale();
  protected readonly C = tableClasses();
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly frame = viewChild<ElementRef<HTMLElement>>("frame");
  private readonly ctxMenu = viewChild(ContextMenu);
  private readonly cdr = inject(ChangeDetectorRef);
  /** The open cell editor, if any (one at a time). */
  private readonly editor = viewChild(DataTableEditor);
  /** Context-menu rows find their menu here (the template is declared outside it). */
  protected readonly menuInjector = Injector.create({
    providers: [{ provide: MENU_LAYER_HOST, useFactory: () => this.ctxMenu() }],
    parent: inject(Injector),
  });

  /* internal state */
  private readonly columnOrder = signal<ColumnOrderState>([]);
  private readonly columnSizing = signal<ColumnSizingState>({});
  private readonly innerPagination = signal<PaginationState>({ pageIndex: 0, pageSize: 10 });
  private readonly resizingId = signal<string | null>(null);
  protected readonly editing = signal<EditingState | null>(null);

  /* derived switches, as React's */
  private readonly legacyVirtual = computed(() => this.enableVirtualization() && !this.enableRowVirtualization());
  protected readonly virtualize = computed(() => this.enableRowVirtualization() || this.legacyVirtual());
  private readonly rowOrderingActive = computed(() => this.enableRowOrdering() && !this.legacyVirtual());
  protected readonly groupingActive = computed(() => this.enableGrouping() && !this.legacyVirtual());
  private readonly subRowActive = computed(() => !!this.renderSubRow() && !this.legacyVirtual());
  protected readonly expansionActive = computed(() => (this.subRowActive() || this.groupingActive()) && !this.rowOrderingActive());
  protected readonly keyboard = computed(() => this.enableKeyboardNavigation() && !this.enableCellNavigation());
  protected readonly stickyHeaderActive = computed(() => this.stickyHeader() || this.fillHeight() || this.virtualize());
  private readonly respectSizes = computed(() =>
    respectsColumnSizes({ respectColumnSizes: this.respectColumnSizes(), enableColumnPinning: this.enableColumnPinning(), enableColumnResizing: this.enableColumnResizing() }),
  );
  protected readonly rowPinningActive = computed(() => this.enableRowPinning() && !this.virtualize() && !this.rowOrderingActive());
  protected readonly paged = computed(() => this.enablePagination() || !!this.manualPagination());
  protected readonly exportOn = computed(() => this.enableExport() || !!this.onExport());
  protected readonly menusInPager = computed(() => this.toolbarPlacement() === "pagination" && this.paged());
  protected readonly menusOnTop = computed(() => !this.menusInPager() && (this.enableColumnVisibility() || this.groupingActive() || this.exportOn()));

  /** Columns as the engine sees them: DataTable's own columns first, totals wired in. */
  private readonly augmentedColumns = computed<AnyColumnDef<TData>[]>(() => {
    const leading: AnyColumnDef<TData>[] = [];
    const util = { enableSorting: false, enableHiding: false };
    if (this.rowOrderingActive()) leading.push({ id: "__drag__", ...util, size: 32 });
    if (this.subRowActive() || this.groupingActive()) leading.push({ id: "__expand__", ...util, size: 32 });
    if (this.enableRowSelection()) leading.push({ id: "__select__", ...util, size: 36 });
    return [...leading, ...this.withTotals(this.columns())];
  });

  private readonly store = {
    getState: (): TableState => this.state(),
    setState: <K extends keyof TableState>(key: K, value: TableState[K]) => this.setState(key, value),
    resizing: () => this.resizingId(),
  };
  private readonly state = computed<TableState>(() => {
    const mp = this.manualPagination();
    const pinning = this.columnPinning();
    return {
      sorting: this.sorting(),
      columnFilters: this.columnFilters(),
      globalFilter: this.globalFilter() ?? "",
      rowSelection: this.rowSelection(),
      expanded: this.expanded(),
      grouping: this.grouping(),
      columnVisibility: this.columnVisibility(),
      columnOrder: this.columnOrder(),
      columnPinning: this.enableColumnPinning() ? withUtilityPins(pinning, this.augmentedColumns().map((c) => c.id ?? "")) : pinning,
      rowPinning: this.rowPinning(),
      columnSizing: this.columnSizing(),
      pagination: mp ? { pageIndex: mp.pageIndex, pageSize: mp.pageSize ?? this.pageSize() } : this.innerPagination(),
    };
  });

  /** The engine. Public as React's `table` is reachable through its render props. */
  readonly api: DataTableApi<TData> = createTable<TData, AnyColumnDef<TData>>(
    () => {
      const filtersOn = this.enableColumnFilters() || this.enablePerColumnFilters();
      const mp = this.manualPagination();
      return {
        data: this.data(),
        columns: this.augmentedColumns(),
        getRowId: this.getRowId(),
        enableRowSelection: this.enableRowSelection(),
        enableSorting: this.enableSorting(),
        enableMultiSort: this.enableMultiSort(),
        manualSorting: this.manualSorting(),
        manualFiltering: this.manualFiltering() || !filtersOn,
        enableColumnFilters: true,
        enableGlobalFilter: true,
        enableColumnPinning: this.enableColumnPinning(),
        enableColumnResizing: this.enableColumnResizing(),
        enableGrouping: this.groupingActive(),
        enablePagination: this.enablePagination() && !mp,
        manualPagination: !!mp,
        pageCount: mp?.pageCount,
        filterFnFor: this.filterFnFor,
      };
    },
    this.store,
  );
  private readonly filterFnFor = (column: ModelColumn<TData>): FilterFn<TData> | undefined =>
    dataTableFilterFn(column as ModelColumn<unknown>, () =>
      resolveFilterFn({ ...column, def: { ...column.def, filterFn: undefined } } as ModelColumn<unknown>, this.api.getCoreRowModel().flatRows[0] as Row<unknown> | undefined),
    ) as FilterFn<TData> | undefined;

  protected readonly visibleColumns = computed(() => this.api.getVisibleLeafColumns());
  protected readonly pagination = computed(() => this.state().pagination);
  protected readonly groupingState = computed(() => this.state().grouping);
  protected readonly globalFilterValue = computed(() => this.globalFilter() ?? "");
  protected readonly pageCountShown = computed(() => Math.max(this.api.getPageCount(), 1));
  protected readonly pageSizeChoices = computed(() => this.pageSizeOptions().map((n) => ({ value: String(n), label: String(n) })));
  protected readonly selectedCount = computed(() => this.api.getSelectedRowModel().rows.length);
  protected readonly filteredCount = computed(() => this.api.getFilteredRowModel().rows.length);
  protected readonly selectedIds = computed(() => Object.keys(this.rowSelection()).filter((id) => this.rowSelection()[id]));
  protected readonly showCrossPage = computed(() => {
    const selected = this.selectedCount();
    const total = this.filteredCount();
    return this.api.getIsAllPageRowsSelected() && selected !== total && total > selected;
  });
  protected readonly bulkContext = computed(() => ({
    $implicit: { table: this.api, rows: this.api.getSelectedRowModel().rows, clear: () => this.api.resetRowSelection() } as DataTableBulkContext<TData>,
  }));
  protected readonly groupableColumns = computed(() => this.api.getAllColumns().filter((c) => c.getCanGroup()));
  protected readonly hideableColumns = computed(() => this.api.getAllLeafColumns().filter((c) => c.getCanHide()));
  protected readonly hasFooter = computed(() => this.augmentedColumns().some((c) => c.footer !== undefined));
  protected readonly hasTotals = computed(() => this.api.getAllLeafColumns().some((c) => !!c.columnDef.meta?.aggregate));
  private readonly footerSticky = computed(() => this.stickyHeaderActive() && (this.hasTotals() || this.stickyFooter()));
  protected readonly headerRowCount = computed(() => (this.enablePerColumnFilters() ? 2 : 1));

  protected readonly chips = computed(() => {
    const out: { id: string; label: string }[] = [];
    const search = this.globalFilter();
    if (search) out.push({ id: "\u0000search", label: this.loc.t("dataTable.searchChip", { value: search }) });
    const words = { yes: this.loc.t("dataTable.yes"), no: this.loc.t("dataTable.no") };
    for (const f of this.columnFilters()) {
      const formatted = describeColumnFilter(f.value, words);
      if (!formatted) continue;
      const def = this.api.getColumn(f.id)?.columnDef.header;
      out.push({ id: f.id, label: this.loc.t("dataTable.filterChip", { column: typeof def === "string" ? def : f.id, value: formatted }) });
    }
    return out;
  });

  protected readonly hostClasses = computed(() =>
    cn(
      "zen-block zen-space-y-3",
      this.respectSizes() && "zen-min-w-0",
      this.fillHeight() && "zen-flex zen-h-full zen-min-h-0 zen-flex-col [&>*]:zen-shrink-0",
      this.enableColumnPinning() && "rtl:zen-[--zen-pin-dir:-1]",
      this.userClass(),
    ),
  );
  protected readonly frameClasses = computed(() =>
    cn("zen-block zen-rounded-zen-md zen-border zen-border-zen-border", this.fillHeight() && "!zen-shrink zen-flex zen-min-h-0 zen-flex-1 zen-flex-col"),
  );
  protected readonly containerStyle = computed(() => {
    const parts: string[] = [];
    if (this.stickyHeaderActive() && !this.fillHeight()) parts.push(`max-height: ${this.maxBodyHeight()}px`);
    if (this.virtualize()) parts.push("overflow-anchor: none");
    return parts.join("; ");
  });
  private readonly headerStickyBg = computed(() => (this.headerVariant() === "branded" ? "var(--zen-color-primary-soft)" : "var(--zen-color-background)"));
  protected readonly headRowClass = computed(() =>
    cn(
      this.enableColumnSeparators() && "[&>th]:zen-border-r [&>th]:zen-border-zen-border [&>th:last-child]:zen-border-r-0",
      this.stickyHeaderActive() && (this.headerVariant() === "branded" ? "zen-sticky zen-top-0 zen-z-10" : "zen-sticky zen-top-0 zen-z-10 zen-bg-zen-background"),
      this.headerVariant() === "branded" && "zen-bg-zen-primary-soft [&>th]:zen-text-zen-primary-soft-fg [&>th]:zen-font-semibold",
    ),
  );

  /* ------------------------------------------------------------ body rows */

  protected readonly bodyRows = computed<Row<TData>[]>(() =>
    this.rowPinningActive()
      ? [...this.api.getTopRows(), ...this.api.getCenterRows(), ...this.api.getBottomRows()]
      : this.api.getRowModel().rows,
  );
  private readonly rowIndexMap = computed(() => new Map(this.bodyRows().map((r, i) => [r.id, i] as const)));
  protected rowIndexOf(id: string): number {
    return this.rowIndexMap().get(id) ?? 0;
  }

  /* ---------------------------------------------------------- persistence */

  ngOnInit(): void {
    const persisted = loadPersisted(this.persistKey());
    if (persisted?.columnOrder) this.columnOrder.set(persisted.columnOrder);
    if (persisted?.columnSizing) this.columnSizing.set(persisted.columnSizing);
    if (persisted?.columnVisibility && this.columnVisibility() === EMPTY_VISIBILITY) seedModel(this.columnVisibility, persisted.columnVisibility);
    if (this.columnPinning() === EMPTY_PINNING) {
      const seed = persisted?.columnPinning ?? this.initialColumnPinning();
      if (seed) seedModel(this.columnPinning, seed);
    }
    if (this.rowPinning() === EMPTY_ROW_PINNING && this.initialRowPinning()) seedModel(this.rowPinning, this.initialRowPinning()!);
    if (this.grouping() === EMPTY_GROUPING && this.initialGrouping()) seedModel(this.grouping, this.initialGrouping()!);
    this.innerPagination.set({ pageIndex: 0, pageSize: this.pageSize() });
    this.cellsEditListened = isListened(this.cellsEdit);
  }
  private cellsEditListened = false;

  constructor() {
    /* A new sort, filter or grouping starts at page 1, as in React and Solid.
       Without it a sort kept the user on page 3 of a different order, and
       Group by from page 2 showed "Page 2 of 1" over an empty table. An edit
       (a new `data`) is NOT one: it keeps the page the user is on. Compared
       by value: a bound `[grouping]="[]"` that is a new array each time is
       not a new grouping. */
    let was: string | null = null;
    effect(() => {
      const now = JSON.stringify([this.sorting(), this.columnFilters(), this.globalFilter(), this.grouping()]);
      const changed = was !== null && now !== was;
      was = now;
      if (changed) untracked(() => this.innerPagination.update((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 })));
    });
    // A page that no longer exists (rows were deleted from the last one)
    // falls back to the last page that does, instead of an empty page.
    effect(() => {
      if (this.manualPagination() || !this.enablePagination()) return;
      const last = Math.max(0, this.api.getPageCount() - 1);
      if (this.innerPagination().pageIndex > last) untracked(() => this.innerPagination.update((p) => ({ ...p, pageIndex: last })));
    });
    effect(() => {
      const key = this.persistKey();
      const snapshot: PersistedState = {
        v: 1,
        columnOrder: this.columnOrder(),
        columnSizing: this.columnSizing(),
        columnVisibility: this.columnVisibility(),
        columnPinning: withoutUtilityPins(this.columnPinning()),
      };
      if (!key) return;
      try {
        window.localStorage.setItem(PERSIST_PREFIX + key, JSON.stringify(snapshot));
      } catch {
        // Private mode / quota: the layout simply is not remembered.
      }
    });
    // Context menu: which row (and column) the menu is for, before the trigger opens it.
    afterNextRender(() => {
      const frame = this.frame()?.nativeElement;
      if (!frame) return;
      const onContext = (e: MouseEvent) => this.onContextMenuCapture(e);
      frame.addEventListener("contextmenu", onContext, true);
      const onKeyCapture = (e: KeyboardEvent) => this.onGridKeyCapture(e);
      frame.addEventListener("keydown", onKeyCapture, true);
      const onDbl = (e: MouseEvent) => this.onGridDblClick(e);
      const onDown = (e: PointerEvent) => this.onGridPointerDown(e);
      const onCopy = (e: ClipboardEvent) => this.onGridCopy(e);
      const onPaste = (e: ClipboardEvent) => this.onGridPaste(e);
      const onIn = () => (this.tableHasFocus = true);
      const onOut = (e: FocusEvent) => this.onFocusOut(e, frame);
      frame.addEventListener("dblclick", onDbl);
      frame.addEventListener("pointerdown", onDown);
      frame.addEventListener("copy", onCopy);
      frame.addEventListener("paste", onPaste);
      frame.addEventListener("focusin", onIn);
      frame.addEventListener("focusout", onOut);
      this.destroyRef.onDestroy(() => {
        frame.removeEventListener("contextmenu", onContext, true);
        frame.removeEventListener("keydown", onKeyCapture, true);
        frame.removeEventListener("dblclick", onDbl);
        frame.removeEventListener("pointerdown", onDown);
        frame.removeEventListener("copy", onCopy);
        frame.removeEventListener("paste", onPaste);
        frame.removeEventListener("focusin", onIn);
        frame.removeEventListener("focusout", onOut);
        this.stopDrag?.();
        this.stopSelectDrag?.();
      });
    });
    // Table-element attributes the Table part does not take as inputs.
    afterEveryRender(() => {
      const table = this.tableEl();
      if (!table) return;
      setAttr(table, "role", this.enableCellNavigation() ? "grid" : null);
      setAttr(table, "aria-multiselectable", this.enableCellNavigation() ? "true" : null);
      setAttr(table, "aria-rowcount", this.virtualize() ? String(this.headerRowCount() + this.items().length) : null);
      if (this.virtualize()) this.measureVirtual(table);
      if (this.rowPinningActive()) this.measurePinned(table);
    });
    // Rows changed under a focused table (a sort, a page): keep focus in it.
    effect(() => {
      this.bodyRows();
      untracked(() => {
        if (!this.tableHasFocus) return;
        setTimeout(() => {
          const now = document.activeElement;
          if (!this.tableHasFocus || (now && now !== document.body)) return;
          if (this.enableCellNavigation()) this.focusCell(this.activeCell());
          else if (this.keyboard()) this.focusRow(this.tabStop());
        });
      });
    });
    this.destroyRef.onDestroy(() => this.scrollCleanup?.());
  }

  private tableEl(): HTMLTableElement | null {
    return this.host.querySelector("table");
  }

  /* ---------------------------------------------------------------- state */

  private setState<K extends keyof TableState>(key: K, value: TableState[K]): void {
    switch (key) {
      case "sorting":
        this.sorting.set(value as SortingState);
        break;
      case "columnFilters":
        this.columnFilters.set(value as ColumnFiltersState);
        break;
      case "globalFilter":
        this.globalFilter.set(value as string);
        break;
      case "rowSelection":
        this.rowSelection.set(value as RowSelectionState);
        break;
      case "expanded":
        this.expanded.set(value as ExpandedState);
        break;
      case "grouping":
        this.grouping.set(value as GroupingState);
        break;
      case "columnVisibility":
        this.columnVisibility.set(value as VisibilityState);
        break;
      case "columnOrder":
        this.columnOrder.set(value as ColumnOrderState);
        this.columnOrderChange.emit(value as ColumnOrderState);
        break;
      case "columnPinning":
        this.columnPinning.set(withoutUtilityPins(value as ColumnPinningState));
        break;
      case "rowPinning":
        this.rowPinning.set(value as RowPinningState);
        break;
      case "columnSizing":
        this.columnSizing.set(value as ColumnSizingState);
        break;
      case "pagination": {
        const mp = this.manualPagination();
        if (mp) mp.onPageChange((value as PaginationState).pageIndex);
        else this.innerPagination.set(value as PaginationState);
        break;
      }
    }
  }

  protected setGlobalFilter(value: string): void {
    this.api.setGlobalFilter(value);
  }

  /* --------------------------------------------------------------- totals */

  /** React's withTotals: footers that total `meta.aggregate` columns, "Total" in the first label column. */
  private withTotals(cols: AnyColumnDef<TData>[]): AnyColumnDef<TData>[] {
    const metaOf = (c: AnyColumnDef<TData>) => c.meta;
    if (!cols.some((c) => metaOf(c)?.aggregate)) return cols;
    const idOf = (c: AnyColumnDef<TData>) => c.id ?? c.accessorKey ?? "";
    const compute = (meta: ColumnMeta<TData>, values: unknown[], rows: unknown[]) =>
      typeof meta.aggregate === "function" ? meta.aggregate(values, rows) : aggregateValues(values, meta.aggregate!);
    const show = (meta: ColumnMeta<TData>, value: unknown, values: unknown[]): string => {
      if (meta.formatTotal) return meta.formatTotal(value);
      if (value === null || value === undefined) return "";
      const kind = typeof meta.aggregate === "string" ? meta.aggregate : "sum";
      if (typeof value === "number") return formatNumber(value, { locale: this.loc.locale(), precision: totalPrecision(values, kind) });
      if (value instanceof Date) return value.toLocaleDateString(validLocale(this.loc.locale()));
      return String(value);
    };
    const labelIds = new Set(cols.filter((c) => !metaOf(c)?.aggregate && c.footer === undefined).map(idOf));
    return cols.map((col) => {
      const meta = metaOf(col);
      if (!meta?.aggregate) {
        if (!labelIds.has(idOf(col))) return col;
        return {
          ...col,
          footer: (ctx: HeaderContext<TData>) =>
            ctx.table.getVisibleLeafColumns().find((c) => labelIds.has(c.id))?.id === ctx.column.id ? this.loc.t("dataTable.total") : "",
        };
      }
      const id = idOf(col);
      const next: AnyColumnDef<TData> = { ...col };
      if (col.footer === undefined) {
        next.footer = (ctx: HeaderContext<TData>) => {
          const rows =
            this.totalsOver() === "page" ? ctx.table.getRowModel().rows.filter((r) => !r.getIsGrouped()) : ctx.table.getFilteredRowModel().rows;
          const values = rows.map((r) => r.getValue(id));
          return show(meta, compute(meta, values, rows), values);
        };
      }
      if (!col.aggregationFn) next.aggregationFn = (columnId, leafRows) => compute(meta, leafRows.map((r) => r.getValue(columnId)), leafRows);
      if (!col.aggregatedCell) {
        next.aggregatedCell = (info: CellContext<TData, unknown>) => show(meta, info.getValue(), info.row.getLeafRows().map((r) => r.getValue(info.column.id)));
      }
      return next;
    });
  }

  /* ------------------------------------------------------------ rendering */

  protected isTemplate(content: unknown): content is TemplateRef<unknown> {
    return !!content && typeof content === "object" && "createEmbeddedView" in content;
  }
  private readonly wrappedCache = new WeakMap<object, { $implicit: unknown }>();
  protected wrapped(ctx: object): { $implicit: unknown } {
    let w = this.wrappedCache.get(ctx);
    if (!w) this.wrappedCache.set(ctx, (w = { $implicit: ctx }));
    return w;
  }
  protected textOf(content: Renderable<unknown> | undefined, ctx: CellContext<TData> | HeaderContext<TData>): string {
    if (typeof content === "string") return content;
    if (typeof content === "function") {
      const v = content(ctx);
      return v === null || v === undefined ? "" : String(v);
    }
    // No renderer: a cell shows its value; an aggregated cell its aggregate.
    if ("getValue" in ctx) {
      const v = ctx.getValue();
      return v === null || v === undefined ? "" : String(v);
    }
    return "";
  }
  protected defaultHeader(column: Column<TData>): string {
    return column.columnDef.accessorKey ?? (column.columnDef.accessorFn ? column.id : "");
  }
  private readonly headerCtxCache = new WeakMap<object, HeaderContext<TData>>();
  protected headerCtx(column: Column<TData>): HeaderContext<TData> {
    let ctx = this.headerCtxCache.get(column);
    if (!ctx) {
      ctx = { table: this.api, column, header: { id: column.id, column, isPlaceholder: false, colSpan: 1 } };
      this.headerCtxCache.set(column, ctx);
    }
    return ctx;
  }
  private readonly cellCtxCache = new WeakMap<object, Map<string, CellContext<TData>>>();
  protected cellCtx(row: Row<TData>, column: Column<TData>): CellContext<TData> {
    let byColumn = this.cellCtxCache.get(row);
    if (!byColumn) this.cellCtxCache.set(row, (byColumn = new Map()));
    let ctx = byColumn.get(column.id);
    if (!ctx || ctx.column !== column) {
      const cell: DataTableCell = {
        id: `${row.id}_${column.id}`,
        getIsGrouped: () => column.getIsGrouped() && column.id === row.groupingColumnId,
        getIsPlaceholder: () => !cell.getIsGrouped() && column.getIsGrouped(),
        getIsAggregated: () => !cell.getIsGrouped() && !cell.getIsPlaceholder() && row.subRows.length > 0,
      };
      ctx = { table: this.api, row, column, cell, getValue: () => row.getValue(column.id), renderValue: () => row.getValue(column.id) };
      byColumn.set(column.id, ctx);
    }
    return ctx;
  }
  private readonly subRowCtxCache = new WeakMap<object, { $implicit: Row<TData> }>();
  protected subRowCtx(row: Row<TData>): { $implicit: Row<TData> } {
    let c = this.subRowCtxCache.get(row);
    if (!c) this.subRowCtxCache.set(row, (c = { $implicit: row }));
    return c;
  }

  protected label(column: Column<TData>): string {
    return columnLabel(column);
  }
  protected groupLabel(column: Column<TData>): string {
    return (typeof column.columnDef.header === "string" && column.columnDef.header) || column.id;
  }
  protected metaOf(column: Column<TData>): ColumnMeta<TData> | undefined {
    return column.columnDef.meta;
  }
  protected round(n: number): number {
    return Math.round(n);
  }
  protected maxSizeOf(column: Column<TData>): number | null {
    const max = column.columnDef.maxSize;
    return max !== undefined && max < Number.MAX_SAFE_INTEGER ? max : null;
  }
  protected ariaSort(column: Column<TData>): string | null {
    const s = column.getIsSorted();
    return s === "asc" ? "ascending" : s === "desc" ? "descending" : null;
  }
  protected sortLabel(column: Column<TData>): string {
    const s = column.getIsSorted();
    const state = this.loc.t(s === "asc" ? "dataTable.sortAscending" : s === "desc" ? "dataTable.sortDescending" : "dataTable.sortNone");
    return this.loc.t("dataTable.sortBy", { column: columnLabel(column), state });
  }
  protected sortPriority(column: Column<TData>): number | null {
    return this.sorting().length > 1 && column.getSortIndex() >= 0 ? column.getSortIndex() + 1 : null;
  }
  protected onSortClick(e: MouseEvent, column: Column<TData>): void {
    if (this.suppressClick) return;
    column.getToggleSortingHandler()(e);
  }

  /* pin styles: sticky offsets and the inner-edge shadow */
  private pinStyle(column: Column<TData>, background: string, z: number): string {
    if (!this.enableColumnPinning()) return "";
    const pin = column.getIsPinned();
    if (!pin) return "";
    const parts = ["position: sticky"];
    if (pin === "left") parts.push(`inset-inline-start: ${px(column.getStart("left"))}`);
    else parts.push(`inset-inline-end: ${px(column.getAfter("right"))}`);
    parts.push(`background: ${background}`, `z-index: ${z}`);
    if (pin === "left" && column.getIsLastColumn("left")) {
      parts.push("box-shadow: inset calc(-1px * var(--zen-pin-dir, 1)) 0 0 var(--zen-color-border), calc(4px * var(--zen-pin-dir, 1)) 0 6px -4px rgba(0,0,0,0.12)");
    } else if (pin === "right" && column.getIsFirstColumn("right")) {
      parts.push("box-shadow: inset calc(1px * var(--zen-pin-dir, 1)) 0 0 var(--zen-color-border), calc(-4px * var(--zen-pin-dir, 1)) 0 6px -4px rgba(0,0,0,0.12)");
    }
    return parts.join("; ");
  }
  protected headClass(column: Column<TData>): string {
    return cn(
      "zen-p-0 zen-transition-colors zen-relative",
      column.getCanSort() && "hover:zen-bg-zen-muted",
      "data-[active=true]:zen-bg-zen-primary-soft data-[active=true]:zen-text-zen-primary-soft-fg",
      this.enableColumnOrdering() && "zen-cursor-grab",
      columnHeaderClass(column.columnDef.meta),
    );
  }
  protected headStyle(column: Column<TData>): string {
    const parts = [`width: ${px(column.getSize())}`];
    const min = columnMinWidth(this.respectSizes() && !this.legacyVirtual(), {
      size: column.getSize(),
      explicitSize: column.columnDef.size,
      resized: this.columnSizing()[column.id] !== undefined,
      pinned: this.enableColumnPinning() && !!column.getIsPinned(),
    });
    if (min !== undefined) parts.push(`min-width: ${min}px`);
    const pin = this.pinStyle(column, this.headerStickyBg(), this.stickyHeaderActive() ? 11 : 1);
    if (pin) parts.push(pin);
    else if (this.stickyHeaderActive()) parts.push(`background: ${this.headerStickyBg()}`);
    if (this.enableColumnOrdering()) {
      if (!pin) parts.push("position: relative");
      if (this.colDrag()?.id === column.id) parts.push("opacity: 0.6");
      const edge = this.columnDropEdge(column.id);
      if (edge) parts.push(`box-shadow: inset ${edge === "before" ? "calc(2px * var(--zen-pin-dir, 1))" : "calc(-2px * var(--zen-pin-dir, 1))"} 0 0 0 var(--zen-color-primary)`);
    }
    return parts.join("; ");
  }
  protected filterHeadStyle(column: Column<TData>): string {
    const pin = this.pinStyle(column, this.headerStickyBg(), this.stickyHeaderActive() ? 11 : 1);
    if (pin) return pin;
    return this.stickyHeaderActive() ? `background: ${this.headerStickyBg()}` : "";
  }
  protected resizeClass(column: Column<TData>): string {
    return cn(this.C.resize, column.getIsResizing() && "zen-bg-zen-primary");
  }
  protected footClass(column: Column<TData>): string {
    return cn(
      this.hasTotals() && column.columnDef.meta?.aggregate && "zen-text-end zen-tabular-nums",
      this.footerSticky() && "zen-sticky zen-bottom-0 zen-z-[1] zen-bg-zen-muted",
      columnCellClass(column.columnDef.meta),
    );
  }
  protected footStyle(column: Column<TData>): string {
    const sticky = this.footerSticky();
    return this.pinStyle(
      column,
      sticky ? "var(--zen-color-muted)" : "color-mix(in srgb, var(--zen-color-muted) 50%, var(--zen-color-background))",
      sticky ? 2 : 1,
    );
  }
  protected rowClasses(row: Row<TData>): string {
    return cn(
      row.getIsGrouped() && "zen-bg-zen-muted zen-font-medium",
      this.rowDragging() === row.id && "zen-opacity-50",
      this.keyboard() && "focus-visible:zen-outline focus-visible:zen-outline-2 focus-visible:-zen-outline-offset-2 focus-visible:zen-outline-zen-ring",
      this.rowClass()?.(row),
    );
  }
  protected rowStyle(row: Row<TData>, index: number): string {
    const parts: string[] = [];
    if (this.rowPinningActive() && this.stickyHeaderActive()) {
      const side = row.getIsPinned();
      if (side) {
        const list = side === "top" ? this.api.getTopRows() : this.api.getBottomRows();
        const at = list.findIndex((r) => r.id === row.id);
        const before = side === "top" ? list.slice(0, at) : list.slice(at + 1);
        const dims = this.stickDims();
        let offset = 0;
        for (const r of before) offset += dims.rows[r.id] ?? 0;
        const edge = offset + (side === "top" ? dims.head : this.footerSticky() ? dims.foot : 0);
        parts.push("position: sticky", `${side === "top" ? "top" : "bottom"}: ${px(edge)}`, "z-index: 5", "background: var(--zen-color-background)");
      }
    }
    const edge = this.dropEdge(index);
    if (edge) parts.push(`box-shadow: inset 0 ${edge === "before" ? 2 : -2}px 0 0 var(--zen-color-primary)`);
    return parts.join("; ");
  }
  protected cellClass(row: Row<TData>, column: Column<TData>, selected: boolean): string {
    const nav = this.enableCellNavigation() && this.navColIndex().has(column.id);
    return cn(
      this.enableColumnSeparators() && "zen-border-r zen-border-zen-border last:zen-border-r-0",
      columnCellClass(column.columnDef.meta, row),
      nav && "focus:zen-outline focus:zen-outline-2 focus:-zen-outline-offset-2 focus:zen-outline-zen-ring",
      nav && selected && "zen-bg-zen-primary-soft",
    );
  }
  protected cellStyle(column: Column<TData>, _index: number, selected: boolean): string {
    const pin = this.pinStyle(column, "var(--zen-color-background)", 1);
    if (pin && selected) return `${pin}; background: var(--zen-color-primary-soft)`;
    return pin;
  }
  protected expandClass(row: Row<TData>): string {
    return cn(this.C.expand, row.getIsExpanded() && "zen-rotate-90");
  }
  protected groupToggleClass(row: Row<TData>): string {
    return cn(this.C.group, row.getIsExpanded() && "zen-rotate-90");
  }

  /* ------------------------------------------------------------- toolbar */

  protected pinColumn(column: Column<TData>, value: string | undefined): void {
    column.pin(value === "left" || value === "right" ? value : false);
  }
  protected resetColumns(): void {
    this.api.setColumnOrder([]);
    this.api.setColumnSizing({});
    this.api.setColumnVisibility({});
    this.api.setColumnPinning(this.initialColumnPinning() ?? { left: [], right: [] });
  }
  protected onColumnItemKey(e: KeyboardEvent, id: string): void {
    if (!this.enableColumnOrdering() || !e.altKey || e.ctrlKey || e.metaKey) return;
    const direction = e.key === "ArrowUp" ? "earlier" : e.key === "ArrowDown" ? "later" : null;
    if (!direction) return;
    e.preventDefault();
    e.stopPropagation();
    const next = moveColumn(
      this.api.getAllLeafColumns().map((c) => c.id),
      id,
      direction,
      this.hideableColumns().map((c) => c.id),
    );
    if (!next) return;
    this.api.setColumnOrder(next);
    const menu = (e.currentTarget as HTMLElement).closest("[role=menu]");
    requestAnimationFrame(() => menu?.querySelector<HTMLElement>(`[data-column-id="${CSS.escape(id)}"]`)?.focus());
  }
  protected removeChip(id: string): void {
    if (id === "\u0000search") this.api.setGlobalFilter("");
    else this.api.getColumn(id)?.setFilterValue(undefined);
  }
  protected clearFilters(): void {
    this.api.resetColumnFilters();
    this.api.setGlobalFilter("");
  }
  protected selectAllMatching(): void {
    const next: RowSelectionState = {};
    for (const r of this.api.getFilteredRowModel().rows) next[r.id] = true;
    this.api.setRowSelection(next);
  }

  /* -------------------------------------------------------------- export */

  private exportColumns(): Column<TData>[] {
    return this.api.getVisibleLeafColumns().filter((c) => !c.id.startsWith("__"));
  }
  private exportRows(): Row<TData>[] {
    const rows = this.exportOnlySelected() ? this.api.getSelectedRowModel().rows : this.api.getFilteredRowModel().rows;
    return this.exportOnlySelected() && rows.length === 0 ? this.api.getFilteredRowModel().rows : rows;
  }
  protected exportCsv(): void {
    const cols = this.exportColumns();
    const header = cols.map((c) => csvEscape(columnLabel(c))).join(",");
    const body = this.exportRows()
      .map((row) => cols.map((c) => csvEscape(row.getValue(c.id))).join(","))
      .join("\n");
    downloadBlob(new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" }), `${this.exportFilename()}.csv`);
  }
  protected exportJson(): void {
    const cols = this.exportColumns();
    const payload = this.exportRows().map((row) => Object.fromEntries(cols.map((c) => [c.id, row.getValue(c.id)])));
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), `${this.exportFilename()}.json`);
  }
  protected readonly exportBusy = signal<ExportFormat | null>(null);
  protected readonly exportError = signal("");
  protected readonly exportStatus = signal("");
  protected readonly exportSelectedOnly = signal(false);
  protected readonly exportFormatList = computed(() => this.exportFormats() ?? (["xlsx", "pdf", "csv"] as ExportFormat[]));
  protected exportLabel(f: ExportFormat): string {
    return this.loc.t(f === "xlsx" ? "dataTable.exportExcel" : f === "pdf" ? "dataTable.exportPdf" : "dataTable.exportCsv");
  }
  protected async runServerExport(format: ExportFormat): Promise<void> {
    const onExport = this.onExport();
    if (!onExport || this.exportBusy()) return;
    this.exportError.set("");
    this.exportStatus.set(this.loc.t("dataTable.exportPreparing"));
    this.exportBusy.set(format);
    const columns: ExportColumn[] = this.exportColumns().map((c) => {
      const meta = c.columnDef.meta ?? {};
      const fmt: ExportColumn["format"] =
        meta.exportFormat ?? (meta.aggregate || meta.filterVariant === "number" || meta.filterVariant === "numberRange" ? { kind: "number" } : { kind: "text" });
      const numeric = fmt.kind !== "text" && fmt.kind !== "date" && fmt.kind !== "datetime" && fmt.kind !== "boolean";
      return {
        id: c.id,
        header: columnLabel(c),
        width: Math.round(c.getSize()),
        align: numeric ? "end" : "start",
        format: fmt,
        ...(meta.aggregate ? { total: typeof meta.aggregate === "string" ? (meta.aggregate as ExportColumn["total"]) : "custom" } : {}),
      } as ExportColumn;
    });
    const state = this.state();
    const request = buildExportRequest({
      format,
      filename: this.exportFilename(),
      title: this.exportTitle(),
      locale: this.loc.locale() ?? navigator.language,
      selectedIds: this.exportSelectedOnly() ? this.selectedIds() : null,
      columns,
      sort: state.sorting,
      search: state.globalFilter,
      columnFilters: state.columnFilters,
      grouping: state.grouping,
      context: this.exportContext(),
    });
    try {
      const result = (await onExport(format, request)) as void | Blob | { url: string; filename?: string };
      const name = `${this.exportFilename()}.${EXPORT_FILE[format].extension}`;
      if (result instanceof Blob) downloadBlob(result, name);
      else if (result && typeof result === "object" && "url" in result) {
        const a = document.createElement("a");
        a.href = result.url;
        a.download = result.filename ?? name;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      this.exportStatus.set(this.loc.t("dataTable.exportReady"));
    } catch (e) {
      this.exportError.set(this.loc.t("dataTable.exportFailed", { error: String((e as Error)?.message ?? e) }));
      this.exportStatus.set("");
    } finally {
      this.exportBusy.set(null);
    }
  }

  /* ---------------------------------------------------------- resizing */

  protected onResizeStart(e: PointerEvent, column: Column<TData>): void {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startSize = column.getSize();
    const rtl = getComputedStyle(e.currentTarget as Element).direction === "rtl";
    this.resizingId.set(column.id);
    const move = (ev: PointerEvent) => {
      const delta = (ev.clientX - startX) * (rtl ? -1 : 1);
      const size = clampColumnSize(startSize, delta, column.columnDef.minSize, column.columnDef.maxSize);
      this.api.setColumnSizing((prev) => ({ ...prev, [column.id]: size }));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      this.resizingId.set(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }
  protected onResizeKey(e: KeyboardEvent, column: Column<TData>): void {
    const rtl = getComputedStyle(e.currentTarget as Element).direction === "rtl";
    const delta = columnResizeDelta(e.key, { shift: e.shiftKey, rtl });
    if (delta === null) return;
    e.preventDefault();
    e.stopPropagation();
    const size = clampColumnSize(column.getSize(), delta, column.columnDef.minSize, column.columnDef.maxSize);
    this.api.setColumnSizing((prev) => ({ ...prev, [column.id]: size }));
  }

  /* ---------------------------------------------------- column ordering */

  protected readonly colDrag = signal<{ id: string; drop: number | null } | null>(null);
  protected readonly pickedColumn = signal<string | null>(null);
  private suppressClick = false;
  private visibleIds(): string[] {
    return this.visibleColumns().map((c) => c.id);
  }
  protected columnDropEdge(id: string): "before" | "after" | null {
    const drag = this.colDrag();
    if (!drag || drag.drop === null) return null;
    const ids = this.visibleIds();
    if (ids[drag.drop] === id) return "before";
    return drag.drop === ids.length && ids[ids.length - 1] === id ? "after" : null;
  }
  private commitColumnMove(id: string, drop: number): void {
    const ids = this.visibleIds();
    const from = ids.indexOf(id);
    const to = drop > from ? drop - 1 : drop;
    if (from < 0 || to === from) return;
    this.api.setColumnOrder(moveItem(ids, from, to));
  }
  protected onHeadPointerDown(e: PointerEvent, column: Column<TData>): void {
    if (e.button !== 0 || (e.target as Element).closest("[role=separator]")) return;
    const th = e.currentTarget as HTMLElement;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;
    const heads = () => [...(th.parentElement?.children ?? [])] as HTMLElement[];
    const move = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return;
      active = true;
      const rtl = getComputedStyle(th).direction === "rtl";
      const cells = heads();
      let drop = cells.length;
      for (let i = 0; i < cells.length; i++) {
        const r = cells[i]!.getBoundingClientRect();
        const mid = r.left + r.width / 2;
        if (rtl ? ev.clientX > mid : ev.clientX < mid) {
          drop = i;
          break;
        }
      }
      this.colDrag.set({ id: column.id, drop });
    };
    const up = () => {
      stop();
      const drag = this.colDrag();
      this.colDrag.set(null);
      if (!active || !drag || drag.drop === null) return;
      this.commitColumnMove(column.id, drag.drop);
      // The pointerup's click lands on the sort button: it was a drag, not a sort.
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false));
    };
    const cancel = () => {
      stop();
      this.colDrag.set(null);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  }
  protected onHeadKey(e: KeyboardEvent, column: Column<TData>): void {
    if (e.target !== e.currentTarget) return;
    const ids = this.visibleIds();
    const picked = this.pickedColumn() === column.id;
    const rtl = getComputedStyle(e.currentTarget as Element).direction === "rtl";
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!picked) {
        this.pickedColumn.set(column.id);
        this.colDrag.set({ id: column.id, drop: null });
      } else {
        const drag = this.colDrag();
        this.pickedColumn.set(null);
        this.colDrag.set(null);
        if (drag?.drop !== null && drag?.drop !== undefined) this.commitColumnMove(column.id, drag.drop);
        requestAnimationFrame(() => this.host.querySelector<HTMLElement>(`th[data-column-head="${CSS.escape(column.id)}"]`)?.focus());
      }
      return;
    }
    if (!picked) return;
    if (e.key === "Escape") {
      e.preventDefault();
      this.pickedColumn.set(null);
      this.colDrag.set(null);
      return;
    }
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key !== forward && e.key !== back) return;
    e.preventDefault();
    const from = ids.indexOf(column.id);
    const cur = this.colDrag()?.drop ?? (from + (e.key === forward ? 1 : 0));
    // Drop slots are gaps: slot i is before column i, slot n after the last.
    let next = cur + (e.key === forward ? 1 : -1);
    if (next === from || next === from + 1) next = e.key === forward ? from + 2 : from - 1;
    this.colDrag.set({ id: column.id, drop: Math.max(0, Math.min(ids.length, next)) });
  }

  /* --------------------------------------------------------- row ordering */

  protected readonly rowDragging = signal<string | null>(null);
  private readonly rowDrop = signal<number | null>(null);
  protected readonly pickedRow = signal<{ id: string; origin: number; index: number } | null>(null);
  private stopDrag?: () => void;
  protected dropEdge(index: number): "before" | "after" | undefined {
    const picked = this.pickedRow();
    if (picked) {
      if (picked.index === picked.origin || index !== picked.index) return undefined;
      return picked.index > picked.origin ? "after" : "before";
    }
    const drop = this.rowDrop();
    if (drop === null) return undefined;
    if (drop === index) return "before";
    return drop === this.bodyRows().length && index === this.bodyRows().length - 1 ? "after" : undefined;
  }
  private emitRowOrder(from: number, to: number): void {
    const ids = this.bodyRows().map((r) => r.id);
    if (from === to || from < 0) return;
    this.rowOrderChange.emit(moveItem(ids, from, to));
  }
  protected onRowDragStart(e: PointerEvent, rowId: string): void {
    const table = this.tableEl();
    const scroller = table?.parentElement;
    if (e.button !== 0 || !table || !scroller) return;
    e.preventDefault();
    this.stopDrag?.();
    let pointerY = e.clientY;
    let frame = 0;
    const band = () => {
      const rect = scroller.getBoundingClientRect();
      const top = table.tHead?.getBoundingClientRect().bottom ?? rect.top;
      return { top, bottom: rect.top + scroller.clientHeight };
    };
    const locate = () => {
      const rows = [...table.querySelectorAll<HTMLElement>("tbody tr[data-zen-row]")];
      let drop: number | null = null;
      for (const tr of rows) {
        const r = tr.getBoundingClientRect();
        if (pointerY < r.top + r.height / 2) {
          drop = this.rowIndexOf(tr.dataset["zenRow"] ?? "");
          break;
        }
      }
      if (drop === null) {
        const last = rows[rows.length - 1];
        drop = last ? this.rowIndexOf(last.dataset["zenRow"] ?? "") + 1 : 0;
      }
      this.rowDrop.set(drop);
    };
    const EDGE = 40;
    const tick = () => {
      const { top, bottom } = band();
      const over = pointerY < top + EDGE ? pointerY - (top + EDGE) : pointerY > bottom - EDGE ? pointerY - (bottom - EDGE) : 0;
      if (over && scroller.scrollHeight > scroller.clientHeight) {
        scroller.scrollTop += Math.max(-200, Math.min(200, Math.round(over / 3) || Math.sign(over)));
        locate();
      }
      frame = requestAnimationFrame(tick);
    };
    const finish = (commit: boolean) => {
      const from = this.rowIndexOf(rowId);
      const to = this.rowDrop();
      stop();
      if (!commit || to === null) return;
      this.emitRowOrder(from, to > from ? to - 1 : to);
    };
    const onMove = (ev: PointerEvent) => {
      pointerY = ev.clientY;
      locate();
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      finish(false);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      this.rowDragging.set(null);
      this.rowDrop.set(null);
      this.stopDrag = undefined;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
    this.stopDrag = stop;
    this.rowDragging.set(rowId);
    locate();
    frame = requestAnimationFrame(tick);
  }
  /** Keyboard reorder on a drag handle: Space / Enter picks the row up and drops it, arrows move it, Escape puts it back. */
  protected onHandleKey(e: KeyboardEvent, rowId: string): void {
    const picked = this.pickedRow();
    const n = this.bodyRows().length;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (!picked) {
        const index = this.rowIndexOf(rowId);
        this.pickedRow.set({ id: rowId, origin: index, index });
      } else {
        this.pickedRow.set(null);
        this.emitRowOrder(picked.origin, picked.index);
        requestAnimationFrame(() => this.handleOf(rowId)?.focus());
      }
      return;
    }
    if (!picked) return;
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.pickedRow.set(null);
    } else if (step || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      e.stopPropagation();
      const index = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : Math.max(0, Math.min(n - 1, picked.index + step));
      this.pickedRow.set({ ...picked, index });
    }
  }
  private handleOf(rowId: string): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`tr[data-zen-row="${CSS.escape(rowId)}"] [data-drag-handle]`);
  }

  /* ---------------------------------------------------- keyboard rows */

  protected readonly tabStop = signal(0);
  private tableHasFocus = false;
  private onFocusOut(e: FocusEvent, frame: HTMLElement): void {
    const to = e.relatedTarget as Node | null;
    if (to) {
      if (!frame.contains(to)) this.tableHasFocus = false;
      return;
    }
    const from = e.target as Element;
    setTimeout(() => {
      const now = document.activeElement;
      if (from.isConnected && (!now || now === document.body)) this.tableHasFocus = false;
    });
  }
  private rowEl(id: string): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`tbody tr[data-zen-row="${CSS.escape(id)}"]`);
  }
  private focusRow(index: number): void {
    const row = this.bodyRows()[Math.min(index, this.bodyRows().length - 1)];
    if (!row) return;
    if (this.virtualize()) this.scrollToItem(this.itemIndexOf(row.id));
    const el = this.rowEl(row.id);
    if (el) el.focus({ preventScroll: this.virtualize() });
    else requestAnimationFrame(() => this.rowEl(row.id)?.focus({ preventScroll: true }));
  }
  protected onRowKey(e: KeyboardEvent, row: Row<TData>, index: number): void {
    if (e.altKey || ownsArrowKeys(e.target)) return;
    if ((e.target as Element).closest?.('[data-drag-handle][aria-pressed="true"]')) return;
    const onRow = e.target === e.currentTarget;
    const to = rowKeyTarget(e.key, index, this.bodyRows().length);
    if (to !== null) {
      e.preventDefault();
      this.tabStop.set(to);
      this.focusRow(to);
      return;
    }
    if (!onRow) return;
    if (e.key === "Enter") {
      e.preventDefault();
      this.rowActivate.emit({ row, event: e });
    } else if (e.key === " " && this.enableRowSelection() && row.getCanSelect()) {
      e.preventDefault();
      row.toggleSelected();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && this.enableRowSelection()) {
      e.preventDefault();
      this.api.toggleAllPageRowsSelected(!this.api.getIsAllPageRowsSelected());
    }
  }

  /* -------------------------------------------------- cell navigation */

  protected readonly navColIndex = computed(() =>
    this.enableCellNavigation() ? new Map(this.visibleColumns().filter((c) => !c.id.startsWith("__")).map((c, i) => [c.id, i] as const)) : new Map<string, number>(),
  );
  private readonly navCols = computed(() => (this.enableCellNavigation() ? this.visibleColumns().filter((c) => !c.id.startsWith("__")) : []));
  private readonly activeRaw = signal<GridCell>(ORIGIN);
  private readonly selectionRaw = signal<CellRange>({ anchor: ORIGIN, focus: ORIGIN });
  protected readonly activeCell = computed(
    () => clampRange({ anchor: this.activeRaw(), focus: this.activeRaw() }, this.bodyRows().length, this.navCols().length)?.anchor ?? ORIGIN,
  );
  private readonly selRect = computed<CellRect | null>(() => {
    const c = clampRange(this.selectionRaw(), this.bodyRows().length, this.navCols().length);
    return c ? rangeRect(c) : null;
  });
  private readonly multiSelected = computed(() => {
    const r = this.selRect();
    return !!r && (r.top !== r.bottom || r.left !== r.right);
  });
  protected cellSelected(row: number, col: number): boolean {
    const r = this.selRect();
    return this.multiSelected() && !!r && inRect(r, row, col);
  }
  private stopSelectDrag?: () => void;
  private cellAt(target: EventTarget | null): { td: HTMLTableCellElement; at: GridCell } | null {
    const td = (target as Element | null)?.closest?.("td[data-col]") as HTMLTableCellElement | null;
    if (!td || !this.host.contains(td)) return null;
    const row = this.rowIndexMap().get(td.dataset["row"] ?? "") ?? -1;
    const col = this.navColIndex().get(td.dataset["col"] ?? "");
    return row < 0 || col === undefined ? null : { td, at: { row, col } };
  }
  private focusCell(at: GridCell): void {
    const row = this.bodyRows()[at.row];
    const col = this.navCols()[at.col];
    if (!row || !col) return;
    if (this.virtualize()) this.scrollToItem(this.itemIndexOf(row.id));
    const find = () => this.host.querySelector<HTMLElement>(`td[data-row="${CSS.escape(row.id)}"][data-col="${CSS.escape(col.id)}"]`);
    const el = find();
    if (el) {
      el.focus({ preventScroll: true });
      this.keepCellInView(el);
    } else {
      requestAnimationFrame(() => {
        const later = find();
        later?.focus({ preventScroll: true });
        if (later) this.keepCellInView(later);
      });
    }
  }
  private keepCellInView(el: HTMLElement): void {
    const table = this.tableEl();
    const scroller = table?.parentElement;
    if (!scroller) return;
    const box = scroller.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (scroller.scrollHeight > scroller.clientHeight) {
      const top = table?.tHead?.getBoundingClientRect().bottom ?? box.top;
      const bottom = box.top + scroller.clientHeight;
      if (r.top < top) scroller.scrollTop -= top - r.top;
      else if (r.bottom > bottom) scroller.scrollTop += r.bottom - bottom;
    } else if (r.top < 0 || r.bottom > window.innerHeight) {
      el.scrollIntoView({ block: "nearest" });
    }
    if (scroller.scrollWidth > scroller.clientWidth && getComputedStyle(el).position !== "sticky") {
      let left = box.left;
      let right = box.left + scroller.clientWidth;
      for (const c of Array.from(el.parentElement?.children ?? [])) {
        if (c === el || getComputedStyle(c).position !== "sticky") continue;
        const cr = c.getBoundingClientRect();
        if (cr.right <= r.left + 1) left = Math.max(left, cr.right);
        else if (cr.left >= r.right - 1) right = Math.min(right, cr.left);
      }
      if (r.left < left) scroller.scrollLeft -= left - r.left;
      else if (r.right > right) scroller.scrollLeft += r.right - right;
    }
  }
  private moveTo(at: GridCell): void {
    this.activeRaw.set(at);
    this.selectionRaw.set({ anchor: at, focus: at });
    this.focusCell(at);
  }
  private extendTo(to: GridCell): void {
    this.selectionRaw.set({ anchor: this.activeCell(), focus: to });
    const row = this.bodyRows()[to.row];
    if (this.virtualize() && row) this.scrollToItem(this.itemIndexOf(row.id));
  }
  protected isEditable(row: Row<TData>, column: Column<TData>): boolean {
    if (row.getIsGrouped()) return false;
    const m = column.columnDef.meta;
    return typeof m?.editable === "function" ? m.editable(row.original) : !!m?.editable;
  }
  private valueFor(row: Row<TData>, col: Column<TData>, text: string): { value: unknown } | null {
    if (!this.isEditable(row, col)) return null;
    const m = col.columnDef.meta;
    if (m?.editVariant === "number") {
      const t = text.trim();
      if (t === "") return { value: null };
      const n = Number(t.replace(/[,\s]/g, ""));
      return Number.isFinite(n) ? { value: n } : null;
    }
    if (m?.editVariant === "select") {
      const options = m.editOptions ?? [];
      const hit = options.find((o) => o.value === text) ?? options.find((o) => o.label.toLowerCase() === text.trim().toLowerCase());
      return hit ? { value: hit.value } : null;
    }
    return { value: text };
  }
  private editRect(rect: CellRect, textAt: (row: number, col: number) => string): CellEditPayload[] {
    const edits: CellEditPayload[] = [];
    for (let r = rect.top; r <= rect.bottom; r++) {
      const row = this.bodyRows()[r];
      if (!row) continue;
      for (let c = rect.left; c <= rect.right; c++) {
        const col = this.navCols()[c];
        if (!col) continue;
        const v = this.valueFor(row, col, textAt(r, c));
        if (v) edits.push({ rowId: row.id, columnId: col.id, value: v.value });
      }
    }
    return edits;
  }
  private editCells(edits: CellEditPayload[]): void {
    if (edits.length === 0) return;
    if (this.cellsEditListened) this.cellsEdit.emit(edits);
    else for (const edit of edits) this.cellEdit.emit(edit);
  }
  private cellText(row: Row<TData>, col: Column<TData>): string {
    const v = row.getValue(col.id);
    if (v === null || v === undefined) return "";
    if (v instanceof Date) return v.toISOString();
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  }
  private onGridKeyCapture(e: KeyboardEvent): void {
    if (!this.enableCellNavigation()) return;
    const hit = this.cellAt(e.target);
    if (!hit) return;
    const { td, at } = hit;
    const nRows = this.bodyRows().length;
    const nCols = this.navCols().length;
    const after = (to: GridCell) => setTimeout(() => this.moveTo(to));
    if (e.target !== td) {
      if (!this.editing()) return;
      if (e.key === "Escape") after(at);
      else if (e.key === "Enter" && !e.shiftKey) after({ row: Math.min(at.row + 1, nRows - 1), col: at.col });
      else if (e.key === "Tab") {
        e.preventDefault();
        this.moveTo({ row: at.row, col: Math.min(Math.max(at.col + (e.shiftKey ? -1 : 1), 0), nCols - 1) });
      }
      return;
    }
    if (e.altKey) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const rtl = getComputedStyle(td).direction === "rtl";
    const key = rtl && e.key === "ArrowLeft" ? "ArrowRight" : rtl && e.key === "ArrowRight" ? "ArrowLeft" : e.key;
    const to = cellKeyTarget(key, e.shiftKey ? this.selectionRaw().focus : at, nRows, nCols, ctrl);
    if (to) {
      e.preventDefault();
      if (e.shiftKey) this.extendTo(to);
      else this.moveTo(to);
      return;
    }
    const row = this.bodyRows()[at.row];
    const col = this.navCols()[at.col];
    if (!row || !col) return;
    const rect = this.selRect();
    if (ctrl && key.toLowerCase() === "a") {
      e.preventDefault();
      this.selectionRaw.set({ anchor: ORIGIN, focus: { row: nRows - 1, col: nCols - 1 } });
    } else if (key === "Escape" && this.multiSelected()) {
      e.preventDefault();
      this.selectionRaw.set({ anchor: at, focus: at });
    } else if ((key === "Enter" || key === "F2") && this.isEditable(row, col)) {
      e.preventDefault();
      this.startEdit(row.id, col.id);
    } else if ((key === "Delete" || key === "Backspace") && rect) {
      e.preventDefault();
      this.editCells(this.editRect(rect, () => ""));
    } else if (key.length === 1 && !ctrl && this.isEditable(row, col)) {
      e.preventDefault();
      this.startEdit(row.id, col.id, key);
    }
  }
  private onGridDblClick(e: MouseEvent): void {
    if (!this.enableCellNavigation() || this.editing()) return;
    const hit = this.cellAt(e.target);
    if (!hit) return;
    const row = this.bodyRows()[hit.at.row];
    const col = this.navCols()[hit.at.col];
    if (row && col && this.isEditable(row, col)) this.startEdit(row.id, col.id);
  }
  private onGridPointerDown(e: PointerEvent): void {
    if (!this.enableCellNavigation() || e.button !== 0) return;
    const hit = this.cellAt(e.target);
    if (!hit) return;
    if (this.editing() && hit.td.contains(document.activeElement) && document.activeElement !== hit.td) return;
    if (e.shiftKey) {
      e.preventDefault();
      this.extendTo(hit.at);
      return;
    }
    this.activeRaw.set(hit.at);
    this.selectionRaw.set({ anchor: hit.at, focus: hit.at });
    this.stopSelectDrag?.();
    const table = this.tableEl();
    if (!table) return;
    const userSelect = table.style.userSelect;
    const onOver = (ev: PointerEvent) => {
      const over = this.cellAt(ev.target);
      if (!over) return;
      table.style.userSelect = "none";
      this.selectionRaw.set({ anchor: this.activeCell(), focus: over.at });
    };
    const stop = () => {
      table.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      table.style.userSelect = userSelect;
      this.stopSelectDrag = undefined;
    };
    table.addEventListener("pointerover", onOver);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    this.stopSelectDrag = stop;
  }
  private onGridCopy(e: ClipboardEvent): void {
    if (!this.enableCellNavigation() || this.editing() || !this.cellAt(document.activeElement)) return;
    const rect = this.selRect();
    if (!rect || !e.clipboardData) return;
    const lines: string[][] = [];
    for (let r = rect.top; r <= rect.bottom; r++) {
      const row = this.bodyRows()[r];
      if (!row) continue;
      const line: string[] = [];
      for (let c = rect.left; c <= rect.right; c++) {
        const col = this.navCols()[c];
        line.push(col ? this.cellText(row, col) : "");
      }
      lines.push(line);
    }
    e.clipboardData.setData("text/plain", toTsv(lines));
    e.preventDefault();
  }
  private onGridPaste(e: ClipboardEvent): void {
    if (!this.enableCellNavigation() || this.editing() || !this.cellAt(document.activeElement)) return;
    const text = e.clipboardData?.getData("text/plain");
    const rect = this.selRect();
    if (!text || !rect) return;
    e.preventDefault();
    const plan = pastePlan(parseTsv(text), rect, this.bodyRows().length, this.navCols().length);
    if (plan.length === 0) return;
    const byCell = new Map(plan.map((t) => [`${t.row}:${t.col}`, t.value]));
    const bottom = Math.max(...plan.map((t) => t.row));
    const right = Math.max(...plan.map((t) => t.col));
    this.editCells(this.editRect({ top: rect.top, left: rect.left, bottom, right }, (r, c) => byCell.get(`${r}:${c}`) ?? ""));
    this.selectionRaw.set({ anchor: { row: rect.top, col: rect.left }, focus: { row: bottom, col: right } });
  }

  /* -------------------------------------------------------------- editing */

  protected editingAt(rowId: string, columnId: string): boolean {
    const at = this.editing();
    return !!at && at.rowId === rowId && at.columnId === columnId;
  }
  protected startEdit(rowId: string, columnId: string, seed?: string): void {
    this.editing.set(seed === undefined ? { rowId, columnId } : { rowId, columnId, seed });
    // Render the editor and focus it before this handler returns. Chrome runs
    // queued input ahead of the task that would render it, so keys typed fast
    // went to the cell instead: Enter re-opened the edit unseeded and nothing
    // committed (check:table-dom "keys typed faster than a render").
    this.cdr.detectChanges();
    this.editor()?.focusField();
  }
  protected commitEdit(rowId: string, columnId: string, value: unknown): void {
    this.editing.set(null);
    this.cellEdit.emit({ rowId, columnId, value });
  }
  protected cancelEdit(): void {
    this.editing.set(null);
  }
  protected editorInitial(row: Row<TData>, column: Column<TData>): unknown {
    const seed = this.editing()?.seed;
    const variant = column.columnDef.meta?.editVariant ?? "text";
    const value = row.getValue(column.id);
    if (seed === undefined || variant === "select") return value;
    if (variant === "number") return /^[0-9]$/.test(seed) ? Number(seed) : null;
    return seed;
  }
  protected editorSeeded(column: Column<TData>): boolean {
    return this.editing()?.seed !== undefined && column.columnDef.meta?.editVariant !== "select";
  }
  protected editName(column: Column<TData>): string {
    const h = column.columnDef.header;
    return typeof h === "string" ? h : column.id;
  }
  protected onEditableKey(e: KeyboardEvent, rowId: string, columnId: string): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.startEdit(rowId, columnId);
    }
  }

  /* ---------------------------------------------------------- context menu */

  protected readonly menuTarget = signal<DataTableMenuTarget<TData> | null>(null);
  protected readonly menuContext = computed(() => ({ $implicit: this.menuTarget()! }));
  private menuTargetFrom(el: EventTarget | null): DataTableMenuTarget<TData> | null {
    const node = el as Element | null;
    const tr = node?.closest?.("tr[data-row-id], tr[data-expanded-of]") as HTMLElement | null;
    const id = tr?.dataset["rowId"] ?? tr?.dataset["expandedOf"];
    if (!id) return null;
    let row: Row<TData>;
    try {
      row = this.api.getRow(id);
    } catch {
      return null;
    }
    const colId = (node?.closest?.("td[data-column]") as HTMLElement | null)?.dataset["column"];
    const column = colId ? this.api.getColumn(colId) : undefined;
    const selection = row.getIsSelected() ? this.api.getSelectedRowModel().rows : [row];
    return { row, column, selection };
  }
  private onContextMenuCapture(e: MouseEvent): void {
    if (!this.contextMenu()) return;
    const target = this.menuTargetFrom(e.target);
    this.menuTarget.set(target);
    if (!target) {
      // Not a row: the browser's own menu, as React's disabled trigger leaves it.
      e.stopPropagation();
      return;
    }
    const id = target.row.id;
    const index = this.rowIndexMap().get(id) ?? -1;
    if (index < 0) return;
    if (this.enableCellNavigation()) {
      const hit = this.cellAt(e.target);
      const rect = this.selRect();
      if (hit && !(rect && inRect(rect, hit.at.row, hit.at.col))) this.moveTo(hit.at);
    } else if (this.keyboard()) {
      this.tabStop.set(index);
      this.focusRow(index);
    }
  }
  protected onMenuKey(_e: KeyboardEvent): void {
    // The trigger turns the menu key into a contextmenu on the focused element;
    // the capture listener above reads its row from there.
  }

  /* -------------------------------------------------------- virtualization */

  protected readonly items = computed<BodyItem<TData>[]>(() => {
    if (!this.virtualize()) return [];
    const out: BodyItem<TData>[] = [];
    const panels = this.expansionActive() && !!this.renderSubRow();
    for (const row of this.bodyRows()) {
      out.push({ kind: "row", row, key: `row:${row.id}` });
      if (panels && row.getIsExpanded() && !row.getIsGrouped()) out.push({ kind: "sub", row, key: `sub:${row.id}` });
    }
    return out;
  });
  private readonly itemIndex = computed(() => new Map(this.items().map((it, i) => [it.key, i] as const)));
  private itemIndexOf(rowId: string): number {
    return this.itemIndex().get(`row:${rowId}`) ?? -1;
  }
  private readonly sizes = signal<ReadonlyMap<string, number>>(new Map());
  private readonly learnedEstimate = signal<number | null>(null);
  private readonly estimate = computed(() => this.rowEstimatedHeight() ?? this.learnedEstimate() ?? 40);
  private readonly scrollTop = signal(0);
  private readonly viewport = signal(0);
  private readonly window = computed(() => {
    const items = this.items();
    const sizes = this.sizes();
    const est = this.estimate();
    return rowWindow(items.length, (i) => sizes.get(items[i]!.key) ?? est, this.scrollTop(), this.viewport(), 8);
  });
  protected readonly rendered = computed<Rendered<TData>[]>(() => {
    const items = this.items();
    const w = this.window();
    if (w.end < w.start) return [];
    const keep = new Set<number>();
    for (let i = w.start; i <= w.end; i++) keep.add(i);
    // Rows that must stay mounted out of view: the tab stop, the editor, the dragged row.
    const stop = this.bodyRows()[this.enableCellNavigation() ? this.activeCell().row : this.tabStop()];
    if ((this.keyboard() || this.enableCellNavigation()) && stop) keep.add(this.itemIndexOf(stop.id));
    const ed = this.editing();
    if (ed) keep.add(this.itemIndexOf(ed.rowId));
    const drag = this.rowDragging();
    if (drag) keep.add(this.itemIndexOf(drag));
    const order = [...keep].filter((i) => i >= 0 && i < items.length).sort((a, b) => a - b);
    const sizes = this.sizes();
    const est = this.estimate();
    const out: Rendered<TData>[] = [];
    let at = 0;
    for (const i of order) {
      const start = w.starts[i]!;
      if (start > at) out.push({ kind: "spacer", key: `gap:${i}`, height: start - at });
      out.push({ kind: "item", key: items[i]!.key, item: items[i]!, index: i });
      at = start + (sizes.get(items[i]!.key) ?? est);
    }
    if (w.total > at) out.push({ kind: "spacer", key: "gap:end", height: w.total - at });
    return out;
  });
  private scrollCleanup?: () => void;
  private scrollerBound: HTMLElement | null = null;
  private measureVirtual(table: HTMLTableElement): void {
    const scroller = table.parentElement;
    if (scroller && scroller !== this.scrollerBound) {
      this.scrollCleanup?.();
      this.scrollerBound = scroller;
      const onScroll = () => {
        this.scrollTop.set(scroller.scrollTop);
        this.viewport.set(scroller.clientHeight);
      };
      scroller.addEventListener("scroll", onScroll, { passive: true });
      const ro = new ResizeObserver(onScroll);
      ro.observe(scroller);
      this.scrollCleanup = () => {
        scroller.removeEventListener("scroll", onScroll);
        ro.disconnect();
      };
      onScroll();
    }
    const prev = this.sizes();
    let next: Map<string, number> | null = null;
    for (const tr of table.querySelectorAll<HTMLElement>("tbody tr[data-index]")) {
      const index = Number(tr.dataset["index"]);
      const key = this.items()[index]?.key;
      const h = tr.getBoundingClientRect().height;
      if (!key || h <= 0) continue;
      if (this.rowEstimatedHeight() === undefined && this.learnedEstimate() === null) this.learnedEstimate.set(h);
      if (Math.abs((prev.get(key) ?? -1) - h) > 0.5) (next ??= new Map(prev)).set(key, h);
    }
    if (next) this.sizes.set(next);
  }
  private scrollToItem(index: number): void {
    const scroller = this.tableEl()?.parentElement;
    if (!scroller || index < 0) return;
    const w = this.window();
    const start = w.starts[index];
    if (start === undefined) return;
    const size = this.sizes().get(this.items()[index]!.key) ?? this.estimate();
    const head = this.tableEl()?.tHead?.offsetHeight ?? 0;
    const top = scroller.scrollTop;
    const visible = scroller.clientHeight - head;
    if (start < top) scroller.scrollTop = start;
    else if (start + size > top + visible) scroller.scrollTop = start + size - visible;
    this.scrollTop.set(scroller.scrollTop);
  }

  /* ---------------------------------------------------------- row pinning */

  protected readonly stickDims = signal<{ head: number; foot: number; rows: Record<string, number> }>({ head: 0, foot: 0, rows: {} });
  private measurePinned(table: HTMLTableElement): void {
    const head = table.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const foot = table.querySelector("tfoot")?.getBoundingClientRect().height ?? 0;
    const rows: Record<string, number> = {};
    table.querySelectorAll<HTMLElement>("tr[data-pinned-row]").forEach((tr) => (rows[tr.dataset["pinnedRow"]!] = tr.getBoundingClientRect().height));
    const prev = this.stickDims();
    if (prev.head !== head || prev.foot !== foot || JSON.stringify(prev.rows) !== JSON.stringify(rows)) this.stickDims.set({ head, foot, rows });
  }
}

function setAttr(el: Element, name: string, value: string | null): void {
  if (value === null) el.removeAttribute(name);
  else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

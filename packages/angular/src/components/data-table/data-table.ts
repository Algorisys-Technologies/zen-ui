import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, linkedSignal, output } from "@angular/core";
import {
  FlexRenderDirective,
  createAngularTable,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type Header,
  type SortingState,
  type Table as TanstackTable,
  type Updater,
} from "@tanstack/angular-table";
import { columnLabel } from "@algorisys/zen-ui-core/columns";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

/**
 * DataTable — the Angular port of React's TanStack-backed DataTable.
 *
 *   <zen-data-table [data]="orders" [columns]="columns" />
 *
 * PHASE 0 SPIKE: data, columns, sorting (controlled or not, manual or not),
 * getRowId, emptyMessage, loading. The rest of React's ~70 props land in
 * Phase 5 (docs/angular-binding.md). Same table-core major as React and Solid
 * (v8), so a React `ColumnDef[]` is an Angular `ColumnDef[]`; a cell renderer
 * may be a string, a function, a TemplateRef or a component
 * (`flexRenderComponent`).
 */
@Component({
  selector: "zen-data-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FlexRenderDirective, Table, TableHeader, TableBody, TableRow, TableHead, TableCell],
  // aria-busy on a real box that contains the table, as React puts it on its
  // bordered wrapper — <zen-table> is display: contents.
  host: { "[class]": "hostClasses()", "[attr.aria-busy]": "loading() || null" },
  template: `
    <zen-table>
      <thead zenTableHeader>
        @for (group of table.getHeaderGroups(); track group.id) {
          <tr zenTableRow>
            @for (header of group.headers; track header.id) {
              <th
                zenTableHead
                [attr.colspan]="header.colSpan > 1 ? header.colSpan : null"
                [attr.aria-sort]="ariaSort(header)"
                [attr.data-active]="header.column.getIsSorted() ? 'true' : null"
                [class]="headClasses(header)"
              >
                @if (!header.isPlaceholder) {
                  @if (header.column.getCanSort()) {
                    <button type="button" [class]="sortButtonClasses" [attr.aria-label]="sortLabel(header)" (click)="header.column.getToggleSortingHandler()?.($event)">
                      <ng-container *flexRender="header.column.columnDef.header; props: header.getContext(); let v">{{ v }}</ng-container>
                      @switch (header.column.getIsSorted()) {
                        @case ("asc") {
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15" /></svg>
                        }
                        @case ("desc") {
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
                        }
                        @default {
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-opacity-60" aria-hidden="true"><polyline points="8 9 12 5 16 9" /><polyline points="16 15 12 19 8 15" /></svg>
                        }
                      }
                    </button>
                  } @else {
                    <span class="zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2 zen-inline-flex zen-items-center zen-gap-1">
                      <ng-container *flexRender="header.column.columnDef.header; props: header.getContext(); let v">{{ v }}</ng-container>
                    </span>
                  }
                }
              </th>
            }
          </tr>
        }
      </thead>
      <tbody zenTableBody>
        @for (row of table.getRowModel().rows; track row.id) {
          <tr zenTableRow [attr.data-state]="row.getIsSelected() ? 'selected' : null">
            @for (cell of row.getVisibleCells(); track cell.id) {
              <td zenTableCell>
                <ng-container *flexRender="cell.column.columnDef.cell; props: cell.getContext(); let v">{{ v }}</ng-container>
              </td>
            }
          </tr>
        } @empty {
          <tr zenTableRow>
            <td zenTableCell [attr.colspan]="table.getVisibleLeafColumns().length" class="zen-h-24 zen-text-center zen-text-zen-muted-fg">
              {{ emptyText() }}
            </td>
          </tr>
        }
      </tbody>
    </zen-table>
  `,
})
export class DataTable<TData, TValue = unknown> {
  // Not input.required: TanStack's adapter reads the options once while the
  // component is constructed, before Angular has set any input, and a required
  // input throws NG0950 when read that early. Empty until bound.
  readonly data = input<TData[]>([]);
  readonly columns = input<ColumnDef<TData, TValue>[]>([]);
  readonly enableSorting = input(true, { transform: booleanAttribute });
  /** Shift-click chains sort columns. */
  readonly enableMultiSort = input(false, { transform: booleanAttribute });
  /** The data is already sorted by the caller; header clicks only emit. */
  readonly manualSorting = input(false, { transform: booleanAttribute });
  /** Controlled sort state. Leave unset for internal state. */
  readonly sorting = input<SortingState>();
  readonly sortingChange = output<SortingState>();
  readonly getRowId = input<(row: TData, index: number) => string>();
  readonly emptyMessage = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly sortState = linkedSignal<SortingState>(() => this.sorting() ?? []);

  // Annotated: the inferred type carries Angular's internal signal brand,
  // which a declaration file cannot name (TS4029 in build:lib).
  protected readonly table: TanstackTable<TData> = createAngularTable<TData>(() => ({
    data: this.data(),
    columns: this.columns(),
    getRowId: this.getRowId(),
    state: { sorting: this.sortState() },
    enableSorting: this.enableSorting(),
    enableMultiSort: this.enableMultiSort(),
    manualSorting: this.manualSorting(),
    onSortingChange: (updater: Updater<SortingState>) => {
      const next = typeof updater === "function" ? updater(this.sortState()) : updater;
      this.sortState.set(next);
      this.sortingChange.emit(next);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  }));

  protected readonly hostClasses = computed(() => cn("zen-block", this.userClass()));
  protected readonly emptyText = computed(() => this.emptyMessage() ?? this.locale.t("dataTable.noResults"));

  protected readonly sortButtonClasses = cn(
    "zen-w-full zen-h-full zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2",
    // A <button> resets text-transform and letter-spacing in the UA
    // stylesheet; without these the head tokens stop at the label.
    "zen-inline-flex zen-items-center zen-gap-1 zen-text-start zen-font-inherit zen-text-inherit zen-[text-transform:inherit] zen-[letter-spacing:inherit]",
    "zen-bg-transparent zen-border-0 zen-cursor-pointer",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
  );

  protected headClasses(header: Header<TData, unknown>): string {
    return cn(
      "zen-p-0 zen-transition-colors zen-relative",
      header.column.getCanSort() && "hover:zen-bg-zen-muted",
      "data-[active=true]:zen-bg-zen-primary-soft data-[active=true]:zen-text-zen-primary-soft-fg",
    );
  }

  protected ariaSort(header: Header<TData, unknown>): string | null {
    const s = header.column.getIsSorted();
    return s === "asc" ? "ascending" : s === "desc" ? "descending" : null;
  }

  protected sortLabel(header: Header<TData, unknown>): string {
    const s = header.column.getIsSorted();
    const state = this.locale.t(s === "asc" ? "dataTable.sortAscending" : s === "desc" ? "dataTable.sortDescending" : "dataTable.sortNone");
    return this.locale.t("dataTable.sortBy", { column: columnLabel(header.column), state });
  }
}

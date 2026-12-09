import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  linkedSignal,
  model,
  numberAttribute,
  booleanAttribute,
  viewChild,
  type TemplateRef,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { Badge } from "../badge/badge";
import { DataTable } from "../data-table/data-table";
import { Search } from "../search/search";
import type {
  CellContext,
  ColumnDef,
  ColumnFiltersState,
  DataTableManualPagination,
  HeaderContext,
  SortingState,
} from "../data-table/types";

/**
 * UrlDataTable — a DataTable whose entire state lives in the URL.
 *
 *   <zen-url-data-table
 *     [columns]="[{ key: 'email', label: 'Email', sort: true, search: true }]"
 *     [rows]="rows" [(params)]="params" [pageCount]="pages" [page]="page" />
 *
 * React's API, ported: `params` in, `paramsChange` out (React's
 * `onParamsChange`), nothing imported from a router — the caller wires
 * whatever it has (`ActivatedRoute.queryParamMap` + `router.navigate`, or
 * `history.pushState`). It owns no state of its own beyond the text drafts.
 *
 * The wire format is React's, so a URL pasted from one binding reads the same
 * in another:
 *
 *   ?sort=name:asc,createdAt:desc&filters=status:active&search=acme&page=2
 *
 * A column's `render` and the `actions` column are a function of the row or an
 * `<ng-template let-row>` (React's ReactNode render props).
 */

export interface UrlDataTableColumn<TRow> {
  /** Key into each row, and the id used in the URL. */
  key: string;
  label: string;
  /** Show a sort control on this header. Tri-state: asc, desc, off. */
  sort?: boolean;
  /** Allow filtering this column. Renders an input in the header filter row. */
  search?: boolean;
  /** Render the value with `toDateString()`. Ignored when `render` is given. */
  isDate?: boolean;
  /** Render the value as a Badge. Ignored when `render` is given. */
  highlight?: boolean;
  /** Full control over the cell: text from a function, or a template. Wins over isDate / highlight. */
  render?: ((row: TRow) => unknown) | TemplateRef<{ $implicit: TRow }>;
  /** Column width hint, passed through to the underlying column def. */
  width?: number;
}

export interface UrlDataTableFilterOption {
  label: string;
  value: string;
}

export interface UrlDataTableFilter {
  label: string;
  key: string;
  values: UrlDataTableFilterOption[];
}

export interface UrlDataTableParamNames {
  sort?: string;
  filters?: string;
  search?: string;
  page?: string;
}

/** Long enough to swallow a word, short enough to feel immediate. */
const DEBOUNCE_MS = 350;

/* ── wire format ──────────────────────────────────────────────────────────
 * `a:asc,b:desc` <-> SortingState. Pairs missing either half are dropped
 * rather than guessed: a half-written URL should lose one column, not sort by
 * "undefined". */

export function parseSortParam(raw: string | null): SortingState {
  if (!raw) return [];
  const out: SortingState = [];
  for (const part of raw.split(",")) {
    const [id, dir] = part.split(":");
    if (id && (dir === "asc" || dir === "desc")) out.push({ id, desc: dir === "desc" });
  }
  return out;
}

export function serializeSortParam(sorting: SortingState): string {
  return sorting.map((s) => `${s.id}:${s.desc ? "desc" : "asc"}`).join(",");
}

/**
 * Per-column filters are `{ op, value }`, so the operator rides in the URL too
 * (`filters=question:contains:how,status:active`). A value is read as an
 * operator only when it is one DataTable defines; only the first colon (and an
 * operator immediately after it) is structural.
 */
function isKnownOp(op: string): boolean {
  switch (op) {
    case "contains":
    case "equals":
    case "starts":
    case "ends":
    case "eq":
    case "ne":
    case "gt":
    case "lt":
    case "gte":
    case "lte":
      return true;
    default:
      return false;
  }
}

export function parseFilterParam(raw: string | null): ColumnFiltersState {
  if (!raw) return [];
  const out: ColumnFiltersState = [];
  for (const part of raw.split(",")) {
    const i = part.indexOf(":");
    if (i <= 0) continue;
    const id = part.slice(0, i);
    const rest = part.slice(i + 1);
    if (!id || !rest) continue;
    const j = rest.indexOf(":");
    if (j > 0 && isKnownOp(rest.slice(0, j))) {
      out.push({ id, value: { op: rest.slice(0, j), value: rest.slice(j + 1) } });
      continue;
    }
    out.push({ id, value: rest });
  }
  return out;
}

export function serializeFilterParam(filters: ColumnFiltersState): string {
  const parts: string[] = [];
  for (const f of filters) {
    const v = f.value as unknown;
    if (v == null) continue;
    if (typeof v === "object") {
      const { op, value } = v as { op?: string; value?: unknown };
      // An operator with no operand filters nothing; keeping it in the URL just
      // makes the loader re-fetch for a predicate that cannot match.
      if (value == null || String(value).trim() === "") continue;
      parts.push(op ? `${f.id}:${op}:${String(value)}` : `${f.id}:${String(value)}`);
      continue;
    }
    if (String(v).trim() === "") continue;
    parts.push(`${f.id}:${String(v)}`);
  }
  return parts.join(",");
}

function setOrDelete(params: URLSearchParams, key: string, value: string): void {
  if (value) params.set(key, value);
  else params.delete(key);
}

type CellKind = "template" | "text" | "bool" | "empty" | "badge";

@Component({
  selector: "zen-url-data-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Badge, DataTable, Search],
  host: { "[class]": "hostClasses()" },
  template: `
    @if (search() || filters().length > 0) {
      <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2 zen-p-px">
        @for (filter of filters(); track filter.key) {
          <label class="zen-flex zen-items-center zen-gap-1.5">
            <span class="zen-sr-only">{{ filter.label }}</span>
            <select
              [class]="selectClass"
              [value]="dropdownValue(filter.key)"
              (change)="onDropdown(filter.key, $event)"
            >
              <option value="">{{ filter.label }}</option>
              @for (opt of filter.values; track opt.value) {
                <option [value]="opt.value" [selected]="dropdownValue(filter.key) === opt.value">{{ opt.label }}</option>
              }
            </select>
          </label>
        }
        @if (search()) {
          <zen-search
            [(value)]="searchDraft"
            (clear)="searchDraft.set('')"
            [placeholder]="placeholderText()"
            [aria-label]="placeholderText()"
            class="zen-w-64"
          />
        }
      </div>
    }

    <zen-data-table
      [data]="rows()"
      [columns]="tableColumns()"
      manualSorting
      manualFiltering
      [manualPagination]="manualPagination()"
      [enableSorting]="hasSortableColumn()"
      [enableMultiSort]="false"
      enablePagination
      [enableColumnFilters]="false"
      [enablePerColumnFilters]="hasPerColumnFilters()"
      [enableFilterOperators]="false"
      [sorting]="sorting()"
      (sortingChange)="onSorting($event)"
      [columnFilters]="filtersDraft()"
      (columnFiltersChange)="filtersDraft.set($event)"
      [emptyMessage]="emptyMessage()"
      [loading]="loading()"
    />

    @if (totalCount() !== undefined) {
      <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
        {{ loc.t("urlDataTable.showing", { shown: rows().length, total: totalCount()! }) }}
      </p>
    }

    <ng-template #cellTpl let-c>
      @switch (kindOf(c)) {
        @case ("template") {
          <ng-container [ngTemplateOutlet]="$any(columnOf(c).render)" [ngTemplateOutletContext]="{ $implicit: c.row.original }" />
        }
        @case ("bool") {
          @if (c.getValue()) {
            <span class="zen-font-medium zen-text-zen-success">{{ loc.t("dataTable.yes") }}</span>
          } @else {
            <span class="zen-text-zen-muted-fg">{{ loc.t("dataTable.no") }}</span>
          }
        }
        @case ("empty") {
          <span class="zen-text-zen-muted-fg">—</span>
        }
        @case ("badge") {
          <span zenBadge variant="soft">{{ textOf(c) }}</span>
        }
        @default {
          <ng-container>{{ textOf(c) }}</ng-container>
        }
      }
    </ng-template>

    <ng-template #actionsHeadTpl>
      <div class="zen-text-center">{{ actionsText() }}</div>
    </ng-template>

    <ng-template #actionsTpl let-c>
      <div class="zen-whitespace-nowrap zen-text-center">
        <ng-container [ngTemplateOutlet]="actions()!" [ngTemplateOutletContext]="{ $implicit: c.row.original }" />
      </div>
    </ng-template>
  `,
})
export class UrlDataTable<TRow extends Record<string, unknown> = Record<string, unknown>> {
  readonly columns = input<UrlDataTableColumn<TRow>[]>([]);
  /** The current page of rows, already sorted and filtered by the server. */
  readonly rows = input<TRow[]>([]);
  /** Current querystring; `paramsChange` (React's `onParamsChange`) gets the next one. */
  readonly params = model<URLSearchParams>(new URLSearchParams());

  /** Show the global search box. */
  readonly search = input(false, { transform: booleanAttribute });
  readonly searchPlaceholder = input<string>();
  /** Dropdown filters rendered in the toolbar. */
  readonly filters = input<UrlDataTableFilter[]>([]);

  /** Trailing actions column: a template given the row as `$implicit`. */
  readonly actions = input<TemplateRef<{ $implicit: TRow }>>();
  readonly actionsLabel = input<string>();

  /** 1-based, to match the way page numbers appear in a URL. */
  readonly page = input(1, { transform: numberAttribute });
  readonly pageCount = input(1, { transform: numberAttribute });
  readonly pageSize = input<number>();
  readonly totalCount = input<number>();

  readonly emptyMessage = input<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  /** Override the querystring keys if they collide with something else. */
  readonly paramNames = input<UrlDataTableParamNames>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  protected readonly selectClass = cn(
    "zen-h-9 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background",
    "zen-px-2 zen-text-sm zen-text-zen-foreground",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  );
  protected readonly hostClasses = computed(() => cn("zen-flex zen-flex-col zen-gap-3", this.userClass()));
  protected readonly placeholderText = computed(() => this.searchPlaceholder() ?? this.loc.t("dataTable.search"));
  protected readonly actionsText = computed(() => this.actionsLabel() ?? this.loc.t("dataTable.actions"));

  private readonly names = computed(() => ({ sort: "sort", filters: "filters", search: "search", page: "page", ...this.paramNames() }));
  protected readonly sorting = computed(() => parseSortParam(this.params().get(this.names().sort)));
  private readonly urlFilters = computed(() => this.params().get(this.names().filters) ?? "");
  private readonly urlSearch = computed(() => this.params().get(this.names().search) ?? "");

  /**
   * Text inputs are drafted locally and pushed to the URL on a timer, so typing
   * is not a navigation per keystroke. The URL stays the source of truth: when
   * it changes underneath (back button, a link) the draft resyncs to it.
   */
  protected readonly searchDraft = linkedSignal(() => this.urlSearch());
  protected readonly filtersDraft = linkedSignal<ColumnFiltersState>(() => parseFilterParam(this.urlFilters()));

  protected readonly hasPerColumnFilters = computed(() => this.columns().some((c) => c.search));
  protected readonly hasSortableColumn = computed(() => this.columns().some((c) => c.sort));

  private readonly cellTpl = viewChild<TemplateRef<{ $implicit: CellContext<TRow> }>>("cellTpl");
  private readonly actionsHeadTpl = viewChild<TemplateRef<{ $implicit: HeaderContext<TRow> }>>("actionsHeadTpl");
  private readonly actionsTpl = viewChild<TemplateRef<{ $implicit: CellContext<TRow> }>>("actionsTpl");

  protected readonly manualPagination = computed<DataTableManualPagination>(() => ({
    pageIndex: Math.max(0, this.page() - 1),
    pageCount: Math.max(1, this.pageCount()),
    pageSize: this.pageSize(),
    onPageChange: (pageIndex: number) =>
      this.commit((next) => setOrDelete(next, this.names().page, String(pageIndex + 1)), true),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- columns of any value type
  protected readonly tableColumns = computed<ColumnDef<TRow, any>[]>(() => {
    const cell = this.cellTpl();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- columns of any value type
    const defs: ColumnDef<TRow, any>[] = this.columns().map((col) => ({
      id: col.key,
      accessorKey: col.key,
      header: col.label,
      size: col.width,
      enableSorting: !!col.sort,
      enableColumnFilter: !!col.search,
      meta: { urlColumn: col },
      cell: cell ?? ((c: CellContext<TRow>) => this.textOf(c)),
    }));
    const actions = this.actions();
    const head = this.actionsHeadTpl();
    const body = this.actionsTpl();
    if (actions && head && body) {
      defs.push({
        id: "__actions",
        header: head,
        enableSorting: false,
        enableColumnFilter: false,
        cell: body,
      });
    }
    return defs;
  });

  constructor() {
    // Push the search draft to the URL once typing pauses.
    effect((onCleanup) => {
      const draft = this.searchDraft().trim();
      if (draft === this.urlSearch()) return;
      const t = setTimeout(() => this.commit((next) => setOrDelete(next, this.names().search, draft)), DEBOUNCE_MS);
      onCleanup(() => clearTimeout(t));
    });
    effect((onCleanup) => {
      const serialized = serializeFilterParam(this.filtersDraft());
      if (serialized === this.urlFilters()) return;
      const t = setTimeout(() => this.commit((next) => setOrDelete(next, this.names().filters, serialized)), DEBOUNCE_MS);
      onCleanup(() => clearTimeout(t));
    });
  }

  /**
   * Every mutation resets to page 1 unless it IS a page change: filtering on
   * page 7 of a result that now has two pages would otherwise ask for an empty
   * page.
   */
  private commit(mutate: (next: URLSearchParams) => void, keepPage = false): void {
    const next = new URLSearchParams(this.params());
    mutate(next);
    if (!keepPage) next.delete(this.names().page);
    this.params.set(next);
  }

  protected onSorting(state: SortingState): void {
    this.commit((next) => setOrDelete(next, this.names().sort, serializeSortParam(state)));
  }

  protected dropdownValue(key: string): string {
    const v = this.filtersDraft().find((f) => f.id === key)?.value;
    return v == null ? "" : String(v);
  }

  protected onDropdown(key: string, event: Event): void {
    this.setDropdown(key, (event.target as HTMLSelectElement).value);
  }

  protected setDropdown(key: string, value: string): void {
    this.filtersDraft.update((prev) => {
      const rest = prev.filter((f) => f.id !== key);
      return value ? [...rest, { id: key, value }] : rest;
    });
  }

  protected columnOf(c: CellContext<TRow>): UrlDataTableColumn<TRow> {
    return (c.column.columnDef.meta as { urlColumn: UrlDataTableColumn<TRow> }).urlColumn;
  }

  protected kindOf(c: CellContext<TRow>): CellKind {
    const col = this.columnOf(c);
    if (col.render) return typeof col.render === "function" ? "text" : "template";
    const value = c.row.original[col.key];
    // A boolean column is a state, not a value: `false` as empty would make
    // "no" indistinguishable from "not answered".
    if (typeof value === "boolean") return "bool";
    if (value == null || value === "") return "empty";
    if (col.highlight && !col.isDate) return "badge";
    return "text";
  }

  protected textOf(c: CellContext<TRow>): string {
    const col = this.columnOf(c);
    const row = c.row.original;
    if (typeof col.render === "function") {
      const out = col.render(row);
      return out == null ? "" : String(out);
    }
    const value = row[col.key];
    if (value == null) return "";
    if (col.isDate) {
      const d = new Date(value as string | number | Date);
      return Number.isNaN(d.getTime()) ? String(value) : d.toDateString();
    }
    return String(value);
  }
}

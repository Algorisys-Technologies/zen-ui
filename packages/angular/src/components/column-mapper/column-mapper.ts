import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import {
  autoMap,
  columnKeys,
  isNewFieldTarget,
  newFieldTarget,
  validateMapping,
  type CellErrorKind,
  type ColumnMapping,
  type MapperField,
  type MappingValidation,
} from "@algorisys/zen-ui-core/column-mapper";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { NativeSelect } from "../native-select/native-select";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";

const CELL_KEY: Record<CellErrorKind, MessageKey> = {
  required: "columnMapper.cell.required",
  number: "columnMapper.cell.number",
  date: "columnMapper.cell.date",
};

/**
 * ColumnMapper — the Angular port of React's `<ColumnMapper>`: map a
 * spreadsheet's columns onto your fields, and see what will import before it
 * does.
 *
 *   rows = parseDelimited(await file.text());
 *   <zen-column-mapper [rows]="rows" [fields]="workOrderFields"
 *     (change)="ready.set($event.validation.ok)" />
 *   <zen-column-mapper … [formControl]="mapping" />   ·   [(mapping)]   ·   [formField]
 *
 * Columns are matched by name on arrival (core's `autoMap`: id, label or
 * aliases, ignoring case, accents and punctuation) and never guessed beyond
 * that. Each column shows sample values and a "Maps to" select; above, a
 * summary and every problem in words; below, a preview of the first rows with
 * each bad cell marked with its reason (core's `validateMapping`, in the
 * provider's locale).
 *
 * `mapping` is a model and the form value (a ControlValueAccessor; signal
 * forms bind it through that). `null` — the default — means "uncontrolled":
 * the component keeps its own, seeded from `defaultMapping` or the automatic
 * match. React's `onChange(mapping, validation)` is `(change)` emitting
 * `{ mapping, validation }`; the selects' native change events are stopped at
 * source so they never reach that binding.
 *
 * The mapping is keyed by column: a column's header, or for a header the file
 * repeats, `columnKeys()` gives the second `Qty` the key `Qty#2`, so each one
 * maps on its own. With `allowNewFields`, every column can also become a new
 * field: its target is `newFieldTarget(key)`, `isNewFieldTarget()` tells it
 * from one of yours, and the column's header is the new field's name.
 */
@Component({
  selector: "zen-column-mapper",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NativeSelect],
  providers: [provideValueAccessor(ColumnMapper)],
  host: { "[class]": "hostClasses()" },
  template: `
    @let check = validation();
    @let current = effective();
    <div class="zen-flex zen-flex-col zen-gap-1" role="status">
      <p class="zen-m-0 zen-flex zen-items-center zen-gap-2 zen-text-sm zen-font-medium zen-tabular-nums zen-text-zen-foreground">
        @if (check.ok) {
          <svg zenIcon name="check-circle" [size]="16" class="zen-text-zen-success-soft-fg"></svg>
        }{{ summary() }}@if (check.ok) {<span class="zen-text-zen-success-soft-fg">·&ngsp;{{ locale.t("columnMapper.ready") }}</span>}</p>
      @for (fid of check.missing; track fid) {
        <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error">{{ locale.t("columnMapper.missing", { label: labelOf(fid) }) }}</p>
      }
      @for (fid of check.duplicates; track fid) {
        <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error">{{ locale.t("columnMapper.duplicate", { label: labelOf(fid) }) }}</p>
      }
    </div>

    <div class="zen-w-full zen-overflow-x-auto">
      <table class="zen-w-full zen-border-collapse zen-text-sm">
        <caption class="zen-sr-only">{{ locale.t("columnMapper.label") }}</caption>
        <thead>
          <tr class="zen-text-start zen-text-zen-muted-fg">
            <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{{ locale.t("columnMapper.column") }}</th>
            <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{{ locale.t("columnMapper.sample") }}</th>
            <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{{ locale.t("columnMapper.mapsTo") }}</th>
            <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{{ locale.t("columnMapper.status") }}</th>
          </tr>
        </thead>
        <tbody>
          <!-- Tracked by the index: a new file can reorder the columns. -->
          @for (h of headers(); track $index; let c = $index) {
            @let key = keys()[c];
            @let target = current[key] ?? "";
            @let selectId = id + "-" + c;
            @let duplicated = !!target && check.duplicates.includes(target);
            @let problems = errorsIn(key);
            <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border" [attr.data-mapped]="target ? '' : null">
              <th scope="row" class="zen-px-2 zen-py-2 zen-text-start zen-font-medium zen-text-zen-foreground">
                <label [for]="selectId">{{ h }}</label>
              </th>
              <td class="zen-max-w-xs zen-truncate zen-px-2 zen-py-2 zen-font-mono zen-text-xs zen-text-zen-foreground">{{ sampleOf(c) }}</td>
              <td class="zen-px-2 zen-py-2">
                <select
                  zenNativeSelect
                  [id]="selectId"
                  [attr.aria-invalid]="duplicated ? 'true' : null"
                  [class]="duplicated ? 'zen-w-full zen-min-w-40 zen-border-zen-error' : 'zen-w-full zen-min-w-40'"
                  (change)="$event.stopPropagation(); set(key, $any($event.target).value)"
                >
                  <option value="" [selected]="!target">{{ locale.t("columnMapper.ignore") }}</option>
                  @if (allowNewFields()) {
                    @let fresh = newFieldTargetOf(key);
                    <option [value]="fresh" [selected]="fresh === target">{{ locale.t("columnMapper.newField", { label: nameOf(c) }) }}</option>
                  }
                  @for (f of fields(); track f.id) {
                    <option [value]="f.id" [selected]="f.id === target">{{ f.required ? locale.t("columnMapper.required", { label: f.label }) : f.label }}</option>
                  }
                </select>
              </td>
              <td class="zen-whitespace-nowrap zen-px-2 zen-py-2">
                @if (!target) {
                  <span class="zen-text-zen-muted-fg">{{ locale.t("columnMapper.ignored") }}</span>
                } @else if (problems !== 0) {
                  <span class="zen-font-medium zen-text-zen-error">{{ locale.t("columnMapper.problems", { count: problems }) }}</span>
                } @else {
                  <span class="zen-text-zen-success-soft-fg">{{
                    isNew(target) ? locale.t("columnMapper.new") : auto[key] === target ? locale.t("columnMapper.auto") : locale.t("columnMapper.manual")
                  }}</span>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (mappedColumns().length > 0) {
      <div class="zen-flex zen-flex-col zen-gap-1.5">
        <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-foreground">
          {{ locale.t("columnMapper.preview") }}&ngsp;<span class="zen-font-normal zen-text-zen-muted-fg">{{ previewOf() }}</span>
        </p>
        <div class="zen-w-full zen-overflow-x-auto">
          <table class="zen-w-full zen-border-collapse zen-text-sm">
            <thead>
              <tr>
                @for (c of mappedColumns(); track c) {
                  <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium zen-text-zen-muted-fg">{{ targetLabel(current[keys()[c]]!, c) }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of shown(); track $index; let r = $index) {
                <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
                  <!-- By position: indexOf(header) found the FIRST of two same-named columns. -->
                  @for (c of mappedColumns(); track c) {
                    @let err = errorAt(r + 1, keys()[c]);
                    <td
                      [attr.data-error]="err?.kind ?? null"
                      [attr.title]="err ? locale.t(cellKey[err.kind]) : null"
                      [class]="err ? 'zen-px-2 zen-py-1.5 zen-tabular-nums zen-bg-zen-error-soft zen-text-zen-error-soft-fg' : 'zen-px-2 zen-py-1.5 zen-tabular-nums zen-text-zen-foreground'"
                    >{{ row[c] || "—" }}@if (err) {<span class="zen-sr-only">, {{ locale.t(cellKey[err.kind]) }}</span>}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
})
export class ColumnMapper implements OnInit, ControlValueAccessor {
  /** The file's rows, header first. */
  readonly rows = input.required<string[][]>();
  readonly fields = input.required<MapperField[]>();
  /** Column key (see `columnKeys`) → field id. `null` (the default): uncontrolled. Two-way: `[(mapping)]`. */
  readonly mapping = model<ColumnMapping | null>(null);
  /** Defaults to the automatic match. */
  readonly defaultMapping = input<ColumnMapping>();
  /** Rows shown in the preview. Default 5. */
  readonly previewRows = input(5, { transform: numberAttribute });
  /**
   * Offer "New field: <header>" for every column, mapping it to
   * `newFieldTarget(key)`. A new field takes any text. Default false.
   */
  readonly allowNewFields = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** Every mapping the user picks, with its validation. React's `onChange(mapping, validation)`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the selects' own change events are stopped at source.
  readonly change = output<{ mapping: ColumnMapping; validation: MappingValidation }>();

  protected readonly locale = injectLocale();
  protected readonly id = uniqueId("zen-column-mapper");
  protected readonly cellKey = CELL_KEY;
  /** The first automatic match, remembered so the status can say "matched by name". */
  protected auto: ColumnMapping = {};
  private readonly own = signal<ColumnMapping>({});

  protected readonly headers = computed(() => this.rows()[0] ?? []);
  /** Each column's key in the mapping: its header, or `Qty#2` for a repeat. */
  protected readonly keys = computed(() => columnKeys(this.headers()));
  protected readonly effective = computed(() => this.mapping() ?? this.own());
  protected readonly validation = computed(() =>
    validateMapping(this.effective(), this.fields(), this.rows(), { locale: this.locale.locale() }),
  );
  protected readonly shown = computed(() => this.rows().slice(1, 1 + this.previewRows()));
  /** The mapped columns, by position. */
  protected readonly mappedColumns = computed(() => this.keys().flatMap((k, c) => (this.effective()[k] ? [c] : [])));
  private num(n: number): string {
    return new Intl.NumberFormat(this.locale.locale()).format(n);
  }
  protected readonly summary = computed(() => {
    const check = this.validation();
    return this.locale.t("columnMapper.summary", {
      mapped: this.num(this.mappedColumns().length),
      columns: this.num(this.headers().length),
      valid: this.num(check.validRows),
      rows: this.num(check.totalRows),
    });
  });
  protected readonly previewOf = computed(() =>
    this.locale.t("columnMapper.previewOf", { shown: this.num(this.shown().length), rows: this.num(this.validation().totalRows) }),
  );
  protected readonly hostClasses = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-4", this.userClass()));

  private onChange: (v: ColumnMapping) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    this.auto = autoMap(this.rows()[0] ?? [], this.fields());
    this.own.set(this.defaultMapping() ?? this.auto);
  }

  protected labelOf(fid: string): string {
    return this.fields().find((f) => f.id === fid)?.label ?? fid;
  }
  protected errorsIn(key: string): number {
    return this.validation().cellErrors.filter((e) => e.column === key).length;
  }
  protected errorAt(row: number, key: string) {
    return this.validation().cellErrors.find((e) => e.row === row && e.column === key);
  }
  protected nameOf(c: number): string {
    return this.headers()[c]?.trim() || this.locale.t("columnMapper.unnamed", { n: c + 1 });
  }
  protected newFieldTargetOf(key: string): string {
    return newFieldTarget(key);
  }
  protected isNew(target: string): boolean {
    return isNewFieldTarget(target);
  }
  protected targetLabel(target: string, c: number): string {
    return isNewFieldTarget(target) ? this.nameOf(c) : this.labelOf(target);
  }
  protected sampleOf(c: number): string {
    return this.rows()
      .slice(1, 3)
      .map((r) => r[c] ?? "")
      .filter(Boolean)
      .join(" · ");
  }

  protected set(key: string, fid: string): void {
    const next = { ...this.effective() };
    if (fid) next[key] = fid;
    else delete next[key];
    this.own.set(next);
    this.mapping.set(next);
    this.onChange(next);
    this.onTouched();
    this.change.emit({ mapping: next, validation: validateMapping(next, this.fields(), this.rows(), { locale: this.locale.locale() }) });
  }

  writeValue(v: unknown): void {
    this.mapping.set(v && typeof v === "object" ? (v as ColumnMapping) : null);
  }
  registerOnChange(fn: (v: ColumnMapping) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
}

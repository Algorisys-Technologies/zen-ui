import { type JSX, For, Show, createMemo, createSignal, createUniqueId, splitProps, untrack } from "solid-js";
import {
  autoMap,
  columnKeys,
  isNewFieldTarget,
  newFieldTarget,
  validateMapping,
  type ColumnMapping,
  type MapperField,
  type MappingValidation,
} from "@algorisys/zen-ui-core/column-mapper";
import { cn } from "../../lib/cn";
import { useLocale } from "../locale/locale";
import { NativeSelect } from "../form/native-select/native-select";
import { Icon } from "../icon/icon";

/**
 * ColumnMapper — map a spreadsheet's columns onto your fields, and see what
 * will import before it does.
 *
 *   const rows = parseDelimited(await file.text());   // or rows from an .xlsx reader
 *   <ColumnMapper rows={rows} fields={workOrderFields}
 *     onChange={(mapping, check) => setReady(check.ok)} />
 *
 * Columns are matched by name on arrival — the field's id, label or aliases,
 * ignoring case, accents and punctuation — and never guessed beyond that: a
 * wrong guess imports bad data silently, an unmapped column is merely visible.
 * Each column shows sample values and a "Maps to" select. Above, a summary and
 * every problem in words: a required field nobody mapped, two columns onto one
 * field. Below, a preview of the first rows as they will import, every bad
 * cell marked with its reason (an empty required value, a number or date that
 * does not read in the user's locale).
 *
 * The mapping is keyed by column: a column's header, or for a header the file
 * repeats, `columnKeys()` gives the second `Qty` the key `Qty#2`, so each one
 * maps on its own. With `allowNewFields`, every column can also become a new
 * field: its target is `newFieldTarget(key)`, `isNewFieldTarget()` tells it
 * from one of yours, and the column's header is the new field's name.
 */

export type ColumnMapperProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & {
  /** The file's rows, header first. */
  rows: string[][];
  fields: MapperField[];
  mapping?: ColumnMapping;
  /** Defaults to the automatic match. */
  defaultMapping?: ColumnMapping;
  onChange?: (mapping: ColumnMapping, validation: MappingValidation) => void;
  /** Rows shown in the preview. Default 5. */
  previewRows?: number;
  /**
   * Offer "New field: <header>" for every column, mapping it to
   * `newFieldTarget(key)`. A new field takes any text. Default false.
   */
  allowNewFields?: boolean;
};

const CELL_KEY = {
  required: "columnMapper.cell.required",
  number: "columnMapper.cell.number",
  date: "columnMapper.cell.date",
} as const;

export const ColumnMapper = (props: ColumnMapperProps) => {
  const [local, rest] = splitProps(props, ["rows", "fields", "mapping", "defaultMapping", "onChange", "previewRows", "allowNewFields", "class"]);
  const loc = useLocale();
  const id = createUniqueId();
  const headers = () => local.rows[0] ?? [];
  // Each column's key in the mapping: its header, or `Qty#2` for a repeat.
  const keys = createMemo(() => columnKeys(headers()));
  // The first automatic match, remembered so the status can say "matched by name".
  const auto = untrack(() => autoMap(local.rows[0] ?? [], local.fields));
  const [own, setOwn] = createSignal<ColumnMapping>(untrack(() => local.defaultMapping ?? auto));
  const mapping = () => local.mapping ?? own();
  const check = createMemo(() => validateMapping(mapping(), local.fields, local.rows, { locale: loc.locale() }));
  const fieldOf = (fid: string) => local.fields.find((f) => f.id === fid);
  const errorsIn = (key: string) => check().cellErrors.filter((e) => e.column === key).length;
  const nameOf = (c: number) => headers()[c]?.trim() || loc.t("columnMapper.unnamed", { n: c + 1 });
  const targetLabel = (target: string, c: number) =>
    isNewFieldTarget(target) ? nameOf(c) : (fieldOf(target)?.label ?? target);

  const set = (key: string, fid: string) => {
    const next = { ...mapping() };
    if (fid) next[key] = fid;
    else delete next[key];
    setOwn(next);
    local.onChange?.(next, validateMapping(next, local.fields, local.rows, { locale: loc.locale() }));
  };

  const shown = () => local.rows.slice(1, 1 + (local.previewRows ?? 5));
  // The mapped columns, by position.
  const mappedColumns = createMemo(() => keys().flatMap((k, c) => (mapping()[k] ? [c] : [])));
  const errorAt = (row: number, key: string) => check().cellErrors.find((e) => e.row === row && e.column === key);
  const num = (n: number) => new Intl.NumberFormat(loc.locale()).format(n);

  return (
    <div class={cn("zen-flex zen-w-full zen-flex-col zen-gap-4", local.class)} {...rest}>
      <div class="zen-flex zen-flex-col zen-gap-1" role="status">
        <p class="zen-m-0 zen-flex zen-items-center zen-gap-2 zen-text-sm zen-font-medium zen-tabular-nums zen-text-zen-foreground">
          <Show when={check().ok}>
            <Icon name="check-circle" size={16} class="zen-text-zen-success-soft-fg" />
          </Show>
          {loc.t("columnMapper.summary", {
            mapped: num(mappedColumns().length),
            columns: num(headers().length),
            valid: num(check().validRows),
            rows: num(check().totalRows),
          })}
          <Show when={check().ok}>
            <span class="zen-text-zen-success-soft-fg">{"\u00b7"} {loc.t("columnMapper.ready")}</span>
          </Show>
        </p>
        <For each={check().missing}>
          {(fid) => (
            <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error">{loc.t("columnMapper.missing", { label: fieldOf(fid)?.label ?? fid })}</p>
          )}
        </For>
        <For each={check().duplicates}>
          {(fid) => (
            <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error">{loc.t("columnMapper.duplicate", { label: fieldOf(fid)?.label ?? fid })}</p>
          )}
        </For>
      </div>

      <div class="zen-w-full zen-overflow-x-auto">
        <table class="zen-w-full zen-border-collapse zen-text-sm">
          <caption class="zen-sr-only">{loc.t("columnMapper.label")}</caption>
          <thead>
            <tr class="zen-text-start zen-text-zen-muted-fg">
              <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{loc.t("columnMapper.column")}</th>
              <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{loc.t("columnMapper.sample")}</th>
              <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{loc.t("columnMapper.mapsTo")}</th>
              <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">{loc.t("columnMapper.status")}</th>
            </tr>
          </thead>
          <tbody>
            <For each={headers()}>
              {(h, c) => {
                const key = () => keys()[c()];
                const target = () => mapping()[key()] ?? "";
                // Tracks the index: a new file can reorder the columns.
                const selectId = () => [id, c()].join("-");
                const duplicated = () => !!target() && check().duplicates.includes(target());
                const problems = () => errorsIn(key());
                return (
                  <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border" data-mapped={target() ? "" : undefined}>
                    <th scope="row" class="zen-px-2 zen-py-2 zen-text-start zen-font-medium zen-text-zen-foreground">
                      <label for={selectId()}>{h}</label>
                    </th>
                    <td class="zen-max-w-xs zen-truncate zen-px-2 zen-py-2 zen-font-mono zen-text-xs zen-text-zen-foreground">
                      {local.rows.slice(1, 3).map((r) => r[c()] ?? "").filter(Boolean).join(" · ")}
                    </td>
                    <td class="zen-px-2 zen-py-2">
                      <NativeSelect
                        id={selectId()}
                        value={target()}
                        aria-invalid={duplicated() ? true : undefined}
                        class={cn("zen-w-full zen-min-w-40", duplicated() && "zen-border-zen-error")}
                        onChange={(e) => set(key(), e.currentTarget.value)}
                      >
                        <option value="">{loc.t("columnMapper.ignore")}</option>
                        <Show when={local.allowNewFields}>
                          <option value={newFieldTarget(key())}>{loc.t("columnMapper.newField", { label: nameOf(c()) })}</option>
                        </Show>
                        <For each={local.fields}>
                          {(f) => (
                            <option value={f.id}>
                              {f.required ? loc.t("columnMapper.required", { label: f.label }) : f.label}
                            </option>
                          )}
                        </For>
                      </NativeSelect>
                    </td>
                    <td class="zen-whitespace-nowrap zen-px-2 zen-py-2">
                      <Show
                        when={target()}
                        fallback={<span class="zen-text-zen-muted-fg">{loc.t("columnMapper.ignored")}</span>}
                      >
                        <Show
                          when={problems() === 0}
                          fallback={<span class="zen-font-medium zen-text-zen-error">{loc.t("columnMapper.problems", { count: problems() })}</span>}
                        >
                          <span class="zen-text-zen-success-soft-fg">
                            {isNewFieldTarget(target())
                              ? loc.t("columnMapper.new")
                              : auto[key()] === target()
                                ? loc.t("columnMapper.auto")
                                : loc.t("columnMapper.manual")}
                          </span>
                        </Show>
                      </Show>
                    </td>
                  </tr>
                );
              }}
            </For>
          </tbody>
        </table>
      </div>

      <Show when={mappedColumns().length > 0}>
        <div class="zen-flex zen-flex-col zen-gap-1.5">
          <p class="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-foreground">
            {loc.t("columnMapper.preview")}{" "}
            <span class="zen-font-normal zen-text-zen-muted-fg">
              {loc.t("columnMapper.previewOf", { shown: num(shown().length), rows: num(check().totalRows) })}
            </span>
          </p>
          <div class="zen-w-full zen-overflow-x-auto">
            <table class="zen-w-full zen-border-collapse zen-text-sm">
              <thead>
                <tr>
                  <For each={mappedColumns()}>
                    {(c) => (
                      <th scope="col" class="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium zen-text-zen-muted-fg">
                        {targetLabel(mapping()[keys()[c]], c)}
                      </th>
                    )}
                  </For>
                </tr>
              </thead>
              <tbody>
                <For each={shown()}>
                  {(row, r) => (
                    <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
                      <For each={mappedColumns()}>
                        {(c) => {
                          const err = () => errorAt(r() + 1, keys()[c]);
                          // By position: `indexOf(header)` found the FIRST of two same-named columns.
                          const value = () => row[c] ?? "";
                          return (
                            <td
                              data-error={err()?.kind}
                              title={err() ? loc.t(CELL_KEY[err()!.kind]) : undefined}
                              class={cn(
                                "zen-px-2 zen-py-1.5 zen-tabular-nums",
                                err() ? "zen-bg-zen-error-soft zen-text-zen-error-soft-fg" : "zen-text-zen-foreground",
                              )}
                            >
                              {value() || "—"}
                              <Show when={err()}>
                                {(e) => <span class="zen-sr-only">, {loc.t(CELL_KEY[e().kind])}</span>}
                              </Show>
                            </td>
                          );
                        }}
                      </For>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>
      </Show>
    </div>
  );
};

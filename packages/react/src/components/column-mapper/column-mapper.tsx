import * as React from "react";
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

export type ColumnMapperProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & {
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

export const ColumnMapper = React.forwardRef<HTMLDivElement, ColumnMapperProps>(
  ({ rows, fields, mapping: mappingProp, defaultMapping, onChange, previewRows, allowNewFields, className, ...rest }, ref) => {
    const loc = useLocale();
    const id = React.useId();
    const headers = React.useMemo(() => rows[0] ?? [], [rows]);
    // Each column's key in the mapping: its header, or `Qty#2` for a repeat.
    const keys = React.useMemo(() => columnKeys(headers), [headers]);
    // The first automatic match, remembered so the status can say "matched by name".
    const [auto] = React.useState(() => autoMap(rows[0] ?? [], fields));
    const [own, setOwn] = React.useState<ColumnMapping>(() => defaultMapping ?? auto);
    const mapping = mappingProp ?? own;
    const check = React.useMemo(
      () => validateMapping(mapping, fields, rows, { locale: loc.locale }),
      [mapping, fields, rows, loc.locale],
    );
    const fieldOf = (fid: string) => fields.find((f) => f.id === fid);
    const errorsIn = (key: string) => check.cellErrors.filter((e) => e.column === key).length;
    const nameOf = (c: number) => headers[c]?.trim() || loc.t("columnMapper.unnamed", { n: c + 1 });
    const targetLabel = (target: string, c: number) =>
      isNewFieldTarget(target) ? nameOf(c) : (fieldOf(target)?.label ?? target);

    const set = (key: string, fid: string) => {
      const next = { ...mapping };
      if (fid) next[key] = fid;
      else delete next[key];
      setOwn(next);
      onChange?.(next, validateMapping(next, fields, rows, { locale: loc.locale }));
    };

    const shown = rows.slice(1, 1 + (previewRows ?? 5));
    // The mapped columns, by position.
    const mappedColumns = keys.flatMap((k, c) => (mapping[k] ? [c] : []));
    const errorAt = (row: number, key: string) => check.cellErrors.find((e) => e.row === row && e.column === key);
    const num = (n: number) => new Intl.NumberFormat(loc.locale).format(n);

    return (
      <div ref={ref} className={cn("zen-flex zen-w-full zen-flex-col zen-gap-4", className)} {...rest}>
        <div className="zen-flex zen-flex-col zen-gap-1" role="status">
          <p className="zen-m-0 zen-flex zen-items-center zen-gap-2 zen-text-sm zen-font-medium zen-tabular-nums zen-text-zen-foreground">
            {check.ok && <Icon name="check-circle" size={16} className="zen-text-zen-success-soft-fg" />}
            {loc.t("columnMapper.summary", {
              mapped: num(mappedColumns.length),
              columns: num(headers.length),
              valid: num(check.validRows),
              rows: num(check.totalRows),
            })}
            {check.ok && (
              <span className="zen-text-zen-success-soft-fg">
                {"·"} {loc.t("columnMapper.ready")}
              </span>
            )}
          </p>
          {check.missing.map((fid) => (
            <p key={fid} className="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error">
              {loc.t("columnMapper.missing", { label: fieldOf(fid)?.label ?? fid })}
            </p>
          ))}
          {check.duplicates.map((fid) => (
            <p key={fid} className="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-error">
              {loc.t("columnMapper.duplicate", { label: fieldOf(fid)?.label ?? fid })}
            </p>
          ))}
        </div>

        <div className="zen-w-full zen-overflow-x-auto">
          <table className="zen-w-full zen-border-collapse zen-text-sm">
            <caption className="zen-sr-only">{loc.t("columnMapper.label")}</caption>
            <thead>
              <tr className="zen-text-start zen-text-zen-muted-fg">
                <th scope="col" className="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">
                  {loc.t("columnMapper.column")}
                </th>
                <th scope="col" className="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">
                  {loc.t("columnMapper.sample")}
                </th>
                <th scope="col" className="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">
                  {loc.t("columnMapper.mapsTo")}
                </th>
                <th scope="col" className="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium">
                  {loc.t("columnMapper.status")}
                </th>
              </tr>
            </thead>
            <tbody>
              {headers.map((h, c) => {
                const key = keys[c];
                const target = mapping[key] ?? "";
                // Keyed by the index: a new file can reorder the columns.
                const selectId = [id, c].join("-");
                const duplicated = !!target && check.duplicates.includes(target);
                const problems = errorsIn(key);
                return (
                  <tr
                    key={selectId}
                    className="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border"
                    data-mapped={target ? "" : undefined}
                  >
                    <th scope="row" className="zen-px-2 zen-py-2 zen-text-start zen-font-medium zen-text-zen-foreground">
                      <label htmlFor={selectId}>{h}</label>
                    </th>
                    <td className="zen-max-w-xs zen-truncate zen-px-2 zen-py-2 zen-font-mono zen-text-xs zen-text-zen-foreground">
                      {rows
                        .slice(1, 3)
                        .map((r) => r[c] ?? "")
                        .filter(Boolean)
                        .join(" · ")}
                    </td>
                    <td className="zen-px-2 zen-py-2">
                      <NativeSelect
                        id={selectId}
                        value={target}
                        aria-invalid={duplicated ? true : undefined}
                        className={cn("zen-w-full zen-min-w-40", duplicated && "zen-border-zen-error")}
                        onChange={(e) => set(key, e.currentTarget.value)}
                      >
                        <option value="">{loc.t("columnMapper.ignore")}</option>
                        {allowNewFields && (
                          <option value={newFieldTarget(key)}>{loc.t("columnMapper.newField", { label: nameOf(c) })}</option>
                        )}
                        {fields.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.required ? loc.t("columnMapper.required", { label: f.label }) : f.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                    <td className="zen-whitespace-nowrap zen-px-2 zen-py-2">
                      {!target ? (
                        <span className="zen-text-zen-muted-fg">{loc.t("columnMapper.ignored")}</span>
                      ) : problems !== 0 ? (
                        <span className="zen-font-medium zen-text-zen-error">
                          {loc.t("columnMapper.problems", { count: problems })}
                        </span>
                      ) : (
                        <span className="zen-text-zen-success-soft-fg">
                          {isNewFieldTarget(target)
                            ? loc.t("columnMapper.new")
                            : auto[key] === target
                              ? loc.t("columnMapper.auto")
                              : loc.t("columnMapper.manual")}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {mappedColumns.length > 0 && (
          <div className="zen-flex zen-flex-col zen-gap-1.5">
            <p className="zen-m-0 zen-text-sm zen-font-medium zen-text-zen-foreground">
              {loc.t("columnMapper.preview")}{" "}
              <span className="zen-font-normal zen-text-zen-muted-fg">
                {loc.t("columnMapper.previewOf", { shown: num(shown.length), rows: num(check.totalRows) })}
              </span>
            </p>
            <div className="zen-w-full zen-overflow-x-auto">
              <table className="zen-w-full zen-border-collapse zen-text-sm">
                <thead>
                  <tr>
                    {mappedColumns.map((c) => (
                      <th key={keys[c]} scope="col" className="zen-px-2 zen-py-1.5 zen-text-start zen-font-medium zen-text-zen-muted-fg">
                        {targetLabel(mapping[keys[c]], c)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row, r) => (
                    <tr key={r} className="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
                      {mappedColumns.map((c) => {
                        const err = errorAt(r + 1, keys[c]);
                        // By position: `indexOf(header)` found the FIRST of two same-named columns.
                        const value = row[c] ?? "";
                        return (
                          <td
                            key={keys[c]}
                            data-error={err?.kind}
                            title={err ? loc.t(CELL_KEY[err.kind]) : undefined}
                            className={cn(
                              "zen-px-2 zen-py-1.5 zen-tabular-nums",
                              err ? "zen-bg-zen-error-soft zen-text-zen-error-soft-fg" : "zen-text-zen-foreground",
                            )}
                          >
                            {value || "—"}
                            {err && <span className="zen-sr-only">, {loc.t(CELL_KEY[err.kind])}</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  },
);
ColumnMapper.displayName = "ColumnMapper";

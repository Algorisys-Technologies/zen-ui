import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import {
  columnKeys,
  isNewFieldTarget,
  parseDelimited,
  type ColumnMapping,
  type MapperField,
  type MappingValidation,
} from "@algorisys/zen-ui-core/column-mapper";
import { ColumnMapper } from "../components/column-mapper/column-mapper";
import { LocaleProvider } from "../components/locale/locale";
import { CodeExample } from "./demo-helpers";

const fields: MapperField[] = [
  { id: "order", label: "Work order", required: true, aliases: ["auftrag", "wo"] },
  { id: "sku", label: "SKU", required: true, aliases: ["item code", "material", "artikel"] },
  { id: "qty", label: "Quantity", type: "number", required: true, aliases: ["menge"] },
  { id: "due", label: "Due date", type: "date", aliases: ["termin"] },
  { id: "line", label: "Line" },
];

// A German ERP export: ';' between columns, ',' as the decimal mark,
// dd.mm.yyyy dates — and two bad cells.
const export1 = `Auftrag;Material;Menge;Termin;Bemerkung
WO-10042;BR-4471;500;20.11.2026;
WO-10043;HP-2210;1.200,5;21.11.2026;Eilt
WO-10044;;300;22.11.2026;
WO-10045;CV-0090;viel;23.11.2026;
WO-10046;BR-4471;250;31.11.2026;`;

// A stock count with two "Qty" columns, and columns the app has no field for.
const stockFields: MapperField[] = [
  { id: "sku", label: "SKU", required: true },
  { id: "qty", label: "Quantity", type: "number", aliases: ["qty"] },
];
const export2 = parseDelimited(`SKU,Qty,Bin,Qty,Counted by
BR-4471,500,A-01,498,Asha
HP-2210,120,B-07,120,Ravi`);
const export2Keys = columnKeys(export2[0]);

const CODE = {
  newFields: `<zen-column-mapper [rows]="rows" [fields]="fields" allowNewFields
  (change)="mapping.set($event.mapping)" />

// On import, walk the columns by position:
const keys = columnKeys(rows[0]);
rows[0].forEach((header, c) => {
  const to = mapping()[keys[c]];
  if (!to) return;                                   // ignored
  if (isNewFieldTarget(to)) createField(header, c);  // a new field
  else importInto(to, c);                            // one of yours
});`,
  german: `rows = parseDelimited(await file.text());

<zen-locale-provider locale="de-DE">
  <zen-column-mapper [rows]="rows" [fields]="fields"
    (change)="canImport.set($event.validation.ok)" />
</zen-locale-provider>`,
};

/** ColumnMapper demo — the same sections and examples as React's demos/column-mapper.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ColumnMapper, LocaleProvider, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ColumnMapper</h1>
      <p class="lede">
        Map a spreadsheet's columns onto your fields, and see what will import before it does. Columns are matched by name —
        the field's id, label or aliases — and never guessed beyond that: a wrong guess imports bad data silently, an
        unmapped column is merely visible.
      </p>

      <section class="demo-section">
        <h2>1. A German ERP export</h2>
        <zen-code-example
          title="parseDelimited, then fields with aliases"
          description='The delimiter is detected (";"), the headers match through aliases (Auftrag, Material, Menge, Termin), and the remarks column is left unmapped. The locale is German, so "1.200,5" is a number and "20.11.2026" a date. Three cells will not import: an empty SKU, "viel" as a quantity, and 31 November. Edit the text to see it re-check.'
          [code]="code.german"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <textarea
              aria-label="File contents"
              class="zen-h-36 zen-w-full zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-p-2 zen-font-mono zen-text-xs zen-text-zen-foreground"
              [value]="text()"
              (input)="text.set($any($event.target).value)"
            ></textarea>
            <zen-locale-provider locale="de-DE">
              <zen-column-mapper [rows]="rows()" [fields]="fields" (change)="check.set($event.validation)" data-testid="mapper" />
            </zen-locale-provider>
            <p class="zen-m-0 zen-text-sm" data-testid="onchange">onChange: {{ checkText() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Repeated headers, and new fields</h2>
        <zen-code-example
          title="allowNewFields, columnKeys, isNewFieldTarget"
          description='The file has two "Qty" columns. Each maps on its own: the second is keyed "Qty#2" (columnKeys() gives every column its key), and only the first is matched by name, so one field never gets two columns by accident. With allowNewFields, any column can become a new field named after its header: its target is newFieldTarget(key), which isNewFieldTarget() tells apart from your own fields.'
          [code]="code.newFields"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-column-mapper [rows]="export2" [fields]="stockFields" allowNewFields (change)="stockMapping.set($event.mapping)" data-testid="mapper-new" />
            <p class="zen-m-0 zen-text-sm" data-testid="plan">Import plan: {{ plan() }}</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ColumnMapperDemo {
  protected readonly code = CODE;
  protected readonly fields = fields;
  protected readonly text = signal(export1);
  protected readonly rows = computed(() => parseDelimited(this.text()));
  protected readonly check = signal<MappingValidation | undefined>(undefined);
  protected readonly export2 = export2;
  protected readonly stockFields = stockFields;
  protected readonly stockMapping = signal<ColumnMapping>({});
  /** What an import would do with each column, by position. */
  protected readonly plan = computed(() => {
    const m = this.stockMapping();
    if (!Object.keys(m).length) return "— (change a mapping)";
    return export2[0]
      .map((h, c) => {
        const to = m[export2Keys[c]];
        return !to ? `${h}: ignored` : isNewFieldTarget(to) ? `${h}: new field` : `${h}: ${to}`;
      })
      .join(" · ");
  });
  protected readonly checkText = computed(() => {
    const c = this.check();
    return c ? `ok=${c.ok}, ${c.cellErrors.length} cell errors, missing [${c.missing.join(", ")}]` : "— (change a mapping)";
  });
}

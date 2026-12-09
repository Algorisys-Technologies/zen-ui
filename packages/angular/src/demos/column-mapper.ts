import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { parseDelimited, type MapperField, type MappingValidation } from "@algorisys/zen-ui-core/column-mapper";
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

const CODE = {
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
    </div>
  `,
})
export default class ColumnMapperDemo {
  protected readonly code = CODE;
  protected readonly fields = fields;
  protected readonly text = signal(export1);
  protected readonly rows = computed(() => parseDelimited(this.text()));
  protected readonly check = signal<MappingValidation | undefined>(undefined);
  protected readonly checkText = computed(() => {
    const c = this.check();
    return c ? `ok=${c.ok}, ${c.cellErrors.length} cell errors, missing [${c.missing.join(", ")}]` : "— (change a mapping)";
  });
}

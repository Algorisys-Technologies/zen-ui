import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { CellMap, CellValue } from "@algorisys/zen-ui-core/spreadsheet";
import {
  SheetCalculator,
  SpreadsheetGrid,
  type SpreadsheetCellCommit,
} from "../components/spreadsheet-grid/spreadsheet-grid";
import { CodeExample } from "./demo-helpers";

const BUDGET: CellMap = {
  A1: "Item",
  B1: "Qty",
  C1: "Unit",
  D1: "Total",
  A2: "Freight",
  B2: 3,
  C2: 420,
  D2: "=B2*C2",
  A3: "Handling",
  B3: 2,
  C3: 180,
  D3: "=B3*C3",
  A4: "Storage",
  B4: 5,
  C4: 95,
  D4: "=B4*C4",
  A6: "Subtotal",
  D6: "=SUM(D2:D4)",
  A7: "VAT",
  D7: "=D6*0.21",
  A8: "Due",
  D8: "=D6+D7",
};

const ERRORS: CellMap = {
  A1: "Circular",
  B1: "=B2",
  B2: "=B1",
  A2: "Div by zero",
  B3: "=1/0",
  A3: "Unknown fn",
  B4: "=NOPE(1)",
  A4: "Text in maths",
  B5: "label",
  B6: "=B5+1",
};

const CODE = {
  formula: `cells = signal<CellMap>({
  B2: 3, C2: 420,
  D2: "=B2*C2",
  D6: "=SUM(D2:D4)",
});

<zen-spreadsheet-grid [rows]="8" [cols]="4" [(cells)]="cells" />`,
  evaluate: `=B2*C2          references and arithmetic
=SUM(D2:D4)     a range
=SUM(A1:A3,B1)  ranges and arguments mixed
=ROUND(D6*0.21, 2)
=AVERAGE(B2:B4) skips any text in the range`,
  errors: `B1: "=B2", B2: "=B1"  →  #CIRCULAR!
"=1/0"                →  #DIV/0!
"=NOPE(1)"            →  #NAME?
"=label+1"            →  #VALUE!   (never NaN)
"=1+"                 →  #ERROR!`,
  formats: `<zen-spreadsheet-grid
  [formats]="{
    C: { type: 'currency', currency: 'EUR' },
    D2: { type: 'percent', decimals: 1 },
  }"
/>`,
  calculator: `<zen-sheet-calculator [(cells)]="cells">
  <span summary>8 rows</span>
</zen-sheet-calculator>`,
  styling: `cellClass = (ref: string, v: CellValue) => cn(
  typeof v === "number" && v < 0 && "zen-text-zen-error zen-font-semibold",
  ref.startsWith("B") && "zen-bg-zen-primary-soft",
);

<zen-spreadsheet-grid [cells]="cells" [cellClass]="cellClass" />`,
  density: `<zen-spreadsheet-grid [cells]="cells" density="compact" />
<zen-spreadsheet-grid [cells]="cells" density="touch" />`,
};

/** SpreadsheetGrid demo — the same sections and examples as React's demos/spreadsheet-grid.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpreadsheetGrid, SheetCalculator, CodeExample],
  template: `
    <div class="demo-page">
      <h1>SpreadsheetGrid &amp; SheetCalculator</h1>
      <p class="lede">
        An editable grid with formulas, for a financial or data-analytics assessment. The evaluator is a
        recursive-descent parser in&ngsp;<code>&#64;algorisys/zen-ui-core</code> — <strong>not</strong>&ngsp;<code>eval</code>,
        because a formula is text a candidate types and running it as JavaScript hands them the page.
      </p>

      <section class="demo-section">
        <h2>1. Type a formula</h2>
        <zen-code-example
          title="Cells are a flat {A1: value} map"
          description="Not a 2-D array: a sparse sheet is the normal case, the keys are the addresses users actually type, and it serialises to JSON with no shape conversion at either end. Click a cell and type; Enter commits and moves down, Tab commits and moves right, Escape abandons the edit. Editing shows the formula, the cell shows the result — a grid that shows the result while you are editing is one you cannot correct a formula in."
          [code]="code.formula"
        >
          <zen-spreadsheet-grid
            [rows]="8"
            [cols]="4"
            [(cells)]="cells"
            [formats]="budgetFormats"
            (cellCommit)="onCommit($event)"
          />
          <p style="margin-top: 8px; font-size: 12px; color: var(--zen-color-muted-fg)">last commit: <code>{{ last() }}</code></p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. What it can evaluate</h2>
        <zen-code-example
          title="Arithmetic, references, ranges, eight functions"
          description="SUM, AVERAGE, MIN, MAX, COUNT, ROUND, ABS, SQRT — with + - * / ^, parentheses, and A1 references including ranges. It is deliberately small and it is not Excel. Aggregates skip text: a column label sitting inside a range is not an error, it is simply not a number, and erroring on it would make every SUM over a headed column fail."
          [code]="code.evaluate"
        >
          <zen-spreadsheet-grid [rows]="4" [cols]="4" [cells]="evaluateCells" readOnly />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Errors are visible, not plausible</h2>
        <zen-code-example
          title="The point of the whole component"
          description="Anything the evaluator cannot work out renders as an error value, never as a number that looks right. In an assessment that is the difference between a candidate failing and a candidate being failed incorrectly. A circular reference in particular is not a wrong answer — left unguarded it is a stack overflow that takes the page down, so it is detected and reported as #CIRCULAR!."
          [code]="code.errors"
        >
          <zen-spreadsheet-grid [rows]="6" [cols]="2" [cells]="errors" readOnly />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Formats</h2>
        <zen-code-example
          title="Per column or per cell"
          description="Currency, percent, or fixed decimals, keyed by address or by column letter. An empty cell formats as empty rather than 0 — a grid of zeros where data has not arrived is indistinguishable from a grid of real zeros. Numbers align right and text left, because in a sheet the alignment IS the type signal."
          [code]="code.formats"
        >
          <zen-spreadsheet-grid [rows]="3" [cols]="3" [cells]="formatCells" [formats]="formatFormats" readOnly />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. SheetCalculator</h2>
        <zen-code-example
          title="The grid with a formula bar"
          description="The bar shows the RAW contents of the selected cell, which is the only place a formula is visible without entering edit mode."
          [code]="code.calculator"
        >
          <zen-sheet-calculator [rows]="6" [cols]="4" [(cells)]="cells">
            <span summary>Q3 freight</span>
          </zen-sheet-calculator>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Styling cells</h2>
        <zen-code-example
          title="cellClass"
          description="Classes for one cell, from its address and its evaluated value: here a negative result in red and bold, and the input column shaded so it reads as the place to type."
          [code]="code.styling"
        >
          <div data-testid="sheet-styled">
            <zen-spreadsheet-grid [rows]="4" [cols]="3" [cells]="styledCells" readOnly [cellClass]="cellClass" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Density</h2>
        <zen-code-example
          title='density="compact" | "comfortable" | "touch"'
          description="compact: 20px cells, more of the sheet on screen. touch: 48px cells to tap into. Opt-in, per component: it does not follow data-density, so a page that already sets that sees nothing move here. comfortable is the default and is the size it always was."
          [code]="code.density"
        >
          <div class="zen-flex zen-flex-wrap zen-gap-6">
            <div data-testid="sheet-compact">
              <zen-spreadsheet-grid [rows]="3" [cols]="3" [cells]="densityCells" readOnly density="compact" />
            </div>
            <div data-testid="sheet-touch">
              <zen-spreadsheet-grid [rows]="3" [cols]="3" [cells]="densityCells" readOnly density="touch" />
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SpreadsheetGridDemo {
  protected readonly code = CODE;
  protected readonly cells = signal<CellMap>(BUDGET);
  protected readonly last = signal("—");
  protected readonly errors = ERRORS;
  protected readonly budgetFormats = { C: { type: "currency", currency: "EUR" }, D: { type: "currency", currency: "EUR" } } as const;
  protected readonly evaluateCells: CellMap = { A1: 10, A2: 20, A3: "label", B1: "=SUM(A1:A3)", B2: "=AVERAGE(A1:A3)", B3: "=COUNT(A1:A3)" };
  protected readonly formatCells: CellMap = { A1: 1234.5, B1: 0.256, C1: 1234.5, A2: "text", B2: 0.5 };
  protected readonly formatFormats = {
    A: { type: "number", decimals: 2 },
    B: { type: "percent", decimals: 1 },
    C: { type: "currency", currency: "EUR", locale: "en-IE" },
  } as const;
  protected readonly styledCells: CellMap = { A1: "Opening", B1: 120, A2: "Spent", B2: 180, A3: "Balance", B3: "=B1-B2", C3: "=B3*2" };
  protected readonly densityCells: CellMap = { A1: "Qty", B1: 4, A2: "Rate", B2: 12.5, A3: "Total", B3: "=B1*B2" };
  protected readonly cellClass = (ref: string, v: CellValue) =>
    cn(typeof v === "number" && v < 0 && "zen-text-zen-error zen-font-semibold", ref.startsWith("B") && "zen-bg-zen-primary-soft");

  protected onCommit(e: SpreadsheetCellCommit): void {
    this.last.set(`${e.ref} = ${String(e.raw)} → ${String(e.evaluated)}`);
  }
}

import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { Density } from "@algorisys/zen-ui-core/density";
import { sheetCellDensityClass } from "@algorisys/zen-ui-core/variants";
import {
  evaluateFormula,
  formatCellValue,
  formatRef,
  isCellError,
  parseRef,
  type CellFormat,
  type CellMap,
  type CellValue,
} from "@algorisys/zen-ui-core/spreadsheet";
import { injectLocale } from "../locale/locale";

export type { CellMap, CellValue, CellFormat };

/** React's `onCellCommit(ref, raw, evaluated)`, as one object (PORTING: multi-argument callbacks). */
export interface SpreadsheetCellCommit {
  ref: string;
  raw: CellValue;
  evaluated: CellValue;
}

/** One drawn cell: everything the template reads, worked out once per change. */
interface SheetCell {
  ref: string;
  display: string;
  classes: string;
  title: string | null;
}

const NAV: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const HEADER_CELL = "zen-bg-zen-muted zen-text-zen-muted-fg zen-text-xs zen-font-medium zen-text-center zen-sticky";

/**
 * SpreadsheetGrid — the Angular port of React's `<SpreadsheetGrid>`: an
 * editable grid of cells with formulas.
 *
 *   <zen-spreadsheet-grid [rows]="20" [cols]="8" [(cells)]="cells" />
 *
 * The evaluator is core's (`@algorisys/zen-ui-core/spreadsheet`), a
 * recursive-descent parser — never `eval`: a formula is text a candidate types.
 * Anything it cannot work out renders as `#NAME?`, `#ERROR!`, … in the error
 * colour, never as a plausible number.
 *
 * Cells are a flat `{ A1: value }` map. `cells` is a `model()`, so `[(cells)]`
 * is React's `cells` + `onCellsChange`. Editing shows the FORMULA; the cell
 * shows the RESULT. Keys are React's: arrows / Tab move, Enter or F2 edits,
 * typing replaces, Enter commits and moves down, Tab commits and moves right,
 * Escape abandons, Delete / Backspace clears.
 *
 * Two differences from React, both measured on React's demo:
 *  - FOCUS FOLLOWS THE SELECTION (as the vanilla binding does). React moves only
 *    the outline: focus stays on the cell the key was pressed in, so a second
 *    ArrowRight re-selects the same neighbour and after Enter commits focus
 *    falls to <body>.
 *  - A commit is applied to the model even when nobody binds `(cellsChange)`
 *    (a `model()` does that, as a native input keeps what was typed); React's
 *    grid without `onCellsChange` discards the edit.
 */
@Component({
  selector: "zen-spreadsheet-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[attr.readOnly]": "null",
    "[attr.density]": "null",
  },
  template: `
    <!--
      table-fixed with an explicit colgroup: a column's width comes from the
      layout, never from its contents (an <input> would otherwise widen the
      cell on every edit).
    -->
    <table class="zen-table-fixed zen-border-collapse zen-text-sm">
      <colgroup>
        <col class="zen-w-10" />
        @for (c of colIndexes(); track c) {
          <col [style.width]="colWidth()" />
        }
      </colgroup>
      <thead>
        <tr>
          <th scope="col" [class]="cornerClass">
            <span class="zen-sr-only">{{ locale.t("spreadsheet.row") }}</span>
          </th>
          @for (c of colIndexes(); track c) {
            <th scope="col" [class]="colHeaderClass">{{ letters(c) }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (row of grid(); track $index; let r = $index) {
          <tr>
            <th scope="row" [class]="rowHeaderClass">{{ r + 1 }}</th>
            @for (cell of row; track cell.ref) {
              <td
                class="zen-border zen-border-zen-border zen-p-0"
                [class.zen-outline]="selected() === cell.ref"
                [class.zen-outline-2]="selected() === cell.ref"
                [class.-zen-outline-offset-2]="selected() === cell.ref"
                [class.zen-outline-zen-primary]="selected() === cell.ref"
              >
                @if (editing() === cell.ref) {
                  <input
                    #editor
                    [value]="draft()"
                    [attr.aria-label]="cell.ref"
                    size="1"
                    class="zen-block zen-w-full zen-min-w-0 zen-border-0 zen-bg-zen-background zen-px-1 zen-py-0.5 zen-font-mono zen-text-sm focus:zen-outline-none"
                    (input)="draft.set(editor.value)"
                    (blur)="onEditorBlur(cell.ref)"
                    (keydown)="onKeydown($event, cell.ref)"
                  />
                } @else {
                  <div
                    role="gridcell"
                    [attr.tabindex]="selected() === cell.ref ? 0 : -1"
                    [attr.aria-label]="cell.ref"
                    [attr.aria-readonly]="readOnly() || null"
                    [attr.title]="cell.title"
                    [class]="cell.classes"
                    (focus)="selected.set(cell.ref)"
                    (click)="selected.set(cell.ref)"
                    (dblclick)="onDoubleClick(cell.ref)"
                    (keydown)="onKeydown($event, cell.ref)"
                  >{{ cell.display }}</div>
                }
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class SpreadsheetGrid {
  readonly rows = input(12, { transform: numberAttribute });
  readonly cols = input(6, { transform: numberAttribute });
  /** `{ A1: 10, B1: "=A1*2" }`. Two-way: `[(cells)]` (React's `cells` + `onCellsChange`). */
  readonly cells = model<CellMap>({});
  /** Per-cell or per-column display format, keyed by address or column letter. */
  readonly formats = input<Record<string, CellFormat>>({});
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Column width. Default `"6rem"`. */
  readonly colWidth = input("6rem");
  /**
   * Classes for one cell, from its address and evaluated value — a negative
   * figure in red, an input cell shaded.
   */
  readonly cellClass = input<(ref: string, value: CellValue) => string | undefined | false | null>();
  /** "compact", "comfortable" (the default) or "touch" (48px targets). Opt-in; does not follow data-density. */
  readonly density = input<Density>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Fires with the evaluated value whenever a cell is committed (React's `onCellCommit(ref, raw, evaluated)`). */
  readonly cellCommit = output<SpreadsheetCellCommit>();

  protected readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /** @internal The cell being edited, or null. */
  readonly editing = signal<string | null>(null);
  protected readonly draft = signal("");
  /** @internal The selected cell (the roving tab stop). */
  readonly selected = signal("A1");
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly classes = computed(() =>
    cn("zen-block zen-w-full zen-overflow-auto zen-rounded-zen-md zen-border zen-border-zen-border", this.userClass()),
  );
  protected readonly cornerClass = cn(HEADER_CELL, "zen-start-0 zen-top-0 zen-z-20 zen-w-10");
  protected readonly colHeaderClass = cn(HEADER_CELL, "zen-top-0 zen-z-10 zen-border zen-border-zen-border zen-px-1 zen-py-1");
  protected readonly rowHeaderClass = cn(HEADER_CELL, "zen-start-0 zen-z-10 zen-border zen-border-zen-border zen-px-1");

  protected readonly colIndexes = computed(() => Array.from({ length: Math.max(0, this.cols()) }, (_, c) => c));

  /* Every cell evaluated once per change rather than per render — a 500-cell
     sheet re-parsing every formula on each keystroke is the difference between
     typing and waiting. */
  private readonly evaluated = computed(() => {
    const cells = this.cells() ?? {};
    const out: CellMap = {};
    for (const key of Object.keys(cells)) out[key] = evaluateFormula(cells[key], cells);
    return out;
  });

  protected readonly grid = computed((): SheetCell[][] => {
    const cells = this.cells() ?? {};
    const evaluated = this.evaluated();
    const formats = this.formats() ?? {};
    const density = sheetCellDensityClass[this.density() ?? "comfortable"];
    const custom = this.cellClass();
    const out: SheetCell[][] = [];
    for (let r = 0; r < Math.max(0, this.rows()); r++) {
      const row: SheetCell[] = [];
      for (let c = 0; c < Math.max(0, this.cols()); c++) {
        const ref = formatRef(c, r);
        const value = evaluated[ref];
        const raw = cells[ref];
        const format = formats[ref] ?? formats[ref.replace(/[0-9]/g, "")] ?? {};
        row.push({
          ref,
          display: formatCellValue(value, format),
          classes: cn(
            "zen-min-h-6 zen-cursor-cell zen-truncate zen-px-1 zen-py-0.5 focus:zen-outline-none",
            // Numbers right, text left: in a sheet the alignment IS the type signal.
            typeof value === "number" ? "zen-text-end zen-tabular-nums" : "zen-text-start",
            isCellError(value) && "zen-text-zen-error",
            density,
            custom?.(ref, value),
          ),
          title: typeof raw === "string" && raw.startsWith("=") ? raw : null,
        });
      }
      out.push(row);
    }
    return out;
  });

  /**
   * Render NOW and put focus where the state says. React re-renders inside the
   * keydown, so the editor (autoFocus) exists before the next key; a zoneless
   * render lands a frame later, and a fast typist's second key would hit the
   * cell being replaced. Rendering synchronously keeps every key in the editor.
   */
  private renderAndFocus(): void {
    this.cdr.detectChanges();
    const editing = this.editing();
    const target = editing
      ? this.host.querySelector<HTMLInputElement>("input")
      : this.host.querySelector<HTMLElement>(`[role="gridcell"][aria-label="${this.selected()}"]`);
    if (target && document.activeElement !== target) target.focus();
  }

  protected letters(col: number): string {
    return formatRef(col, 0).replace(/[0-9]/g, "");
  }

  private commit(ref: string, raw: string): void {
    const next = { ...(this.cells() ?? {}) };
    /* An emptied cell is DELETED, not stored as "" — otherwise a sheet slowly
       fills with empty strings that COUNT and AVERAGE then reason about. */
    if (raw === "") delete next[ref];
    else next[ref] = /^-?[0-9]*\.?[0-9]+$/.test(raw.trim()) ? Number(raw) : raw;
    this.editing.set(null);
    this.cells.set(next);
    this.cellCommit.emit({ ref, raw: next[ref], evaluated: evaluateFormula(next[ref], next) });
  }

  private move(ref: string, dCol: number, dRow: number): void {
    const at = parseRef(ref);
    if (!at) return;
    const col = Math.min(this.cols() - 1, Math.max(0, at.col + dCol));
    const row = Math.min(this.rows() - 1, Math.max(0, at.row + dRow));
    this.selected.set(formatRef(col, row));
    this.renderAndFocus();
  }

  private startEdit(ref: string, seed: string): void {
    this.draft.set(seed);
    this.editing.set(ref);
    this.renderAndFocus();
  }

  protected onDoubleClick(ref: string): void {
    if (this.readOnly()) return;
    this.startEdit(ref, String(this.cells()?.[ref] ?? ""));
  }

  /** Removing the focused editor blurs it in Chrome: only a blur while still editing commits. */
  protected onEditorBlur(ref: string): void {
    if (this.editing() === ref) this.commit(ref, this.draft());
  }

  protected onKeydown(e: KeyboardEvent, ref: string): void {
    const readOnly = this.readOnly();
    if (this.editing() === ref) {
      if (e.key === "Enter") {
        e.preventDefault();
        this.commit(ref, this.draft());
        this.move(ref, 0, 1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        /* Escape abandons the edit and restores what was there — a grid that
           commits on Escape is one you cannot back out of a mistake in. */
        this.editing.set(null);
        this.renderAndFocus();
      } else if (e.key === "Tab") {
        e.preventDefault();
        this.commit(ref, this.draft());
        this.move(ref, e.shiftKey ? -1 : 1, 0);
      }
      return;
    }

    const step = NAV[e.key];
    if (step) {
      e.preventDefault();
      this.move(ref, step[0], step[1]);
    } else if (e.key === "Tab") {
      e.preventDefault();
      this.move(ref, e.shiftKey ? -1 : 1, 0);
    } else if (!readOnly && (e.key === "Enter" || e.key === "F2")) {
      e.preventDefault();
      this.startEdit(ref, String(this.cells()?.[ref] ?? ""));
    } else if (!readOnly && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault();
      this.commit(ref, "");
    } else if (!readOnly && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      /* Typing over a selected cell replaces it. preventDefault matters: the
         character is seeded into the draft here, and would otherwise be typed
         again into the editor that takes focus next — "=" becomes "==". */
      e.preventDefault();
      this.startEdit(ref, e.key);
    }
  }
}

/**
 * SheetCalculator — SpreadsheetGrid with a formula bar.
 *
 *   <zen-sheet-calculator [rows]="6" [cols]="4" [(cells)]="cells">
 *     <span summary>Q3 freight</span>
 *   </zen-sheet-calculator>
 *
 * The bar shows the RAW contents of the cell last committed (as React's does),
 * the only place a formula is visible without entering edit mode. React's
 * `summary` ReactNode is the `[summary]` content slot.
 */
@Component({
  selector: "zen-sheet-calculator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SpreadsheetGrid],
  host: {
    "[class]": "classes()",
    "[attr.readOnly]": "null",
    "[attr.density]": "null",
  },
  template: `
    <div class="zen-flex zen-items-center zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-px-2 zen-py-1">
      <span class="zen-w-12 zen-shrink-0 zen-text-xs zen-font-medium zen-text-zen-muted-fg">{{ selected() }}</span>
      <span class="zen-min-w-0 zen-flex-1 zen-truncate zen-font-mono zen-text-xs zen-text-zen-foreground">{{ raw() }}</span>
      <span class="zen-shrink-0 zen-text-xs empty:zen-hidden"><ng-content select="[summary]" /></span>
    </div>
    <zen-spreadsheet-grid
      [rows]="rows()"
      [cols]="cols()"
      [cells]="cells()"
      (cellsChange)="cells.set($event)"
      [formats]="formats()"
      [readOnly]="readOnly()"
      [colWidth]="colWidth()"
      [cellClass]="cellClass()"
      [density]="density()"
      (cellCommit)="onCommit($event)"
    />
  `,
})
export class SheetCalculator {
  readonly rows = input(12, { transform: numberAttribute });
  readonly cols = input(6, { transform: numberAttribute });
  readonly cells = model<CellMap>({});
  readonly formats = input<Record<string, CellFormat>>({});
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly colWidth = input("6rem");
  readonly cellClass = input<(ref: string, value: CellValue) => string | undefined | false | null>();
  readonly density = input<Density>();
  readonly userClass = input<string>("", { alias: "class" });
  readonly cellCommit = output<SpreadsheetCellCommit>();

  protected readonly selected = signal("A1");
  protected readonly raw = computed(() => {
    const raw = this.cells()?.[this.selected()];
    return raw === undefined || raw === null ? "" : String(raw);
  });
  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-2", this.userClass()));

  protected onCommit(e: SpreadsheetCellCommit): void {
    this.selected.set(e.ref);
    this.cellCommit.emit(e);
  }
}

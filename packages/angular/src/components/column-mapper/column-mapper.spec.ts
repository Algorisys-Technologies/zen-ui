import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { newFieldTarget, parseDelimited, type ColumnMapping, type MapperField } from "@algorisys/zen-ui-core/column-mapper";
import { LocaleProvider } from "../locale/locale";
import { ColumnMapper } from "./column-mapper";

const fields: MapperField[] = [
  { id: "order", label: "Work order", required: true, aliases: ["auftrag", "wo"] },
  { id: "sku", label: "SKU", required: true, aliases: ["item code", "material", "artikel"] },
  { id: "qty", label: "Quantity", type: "number", required: true, aliases: ["menge"] },
  { id: "due", label: "Due date", type: "date", aliases: ["termin"] },
  { id: "line", label: "Line" },
];
const rows = parseDelimited(`Auftrag;Material;Menge;Termin;Bemerkung
WO-10042;BR-4471;500;20.11.2026;
WO-10043;HP-2210;1.200,5;21.11.2026;Eilt
WO-10044;;300;22.11.2026;
WO-10045;CV-0090;viel;23.11.2026;
WO-10046;BR-4471;250;31.11.2026;`);
const clean = [
  ["WO", "Item code", "Qty"],
  ["1", "A", "5"],
];

const de = (extra = "") =>
  `<zen-locale-provider locale="de-DE"><zen-column-mapper [rows]="rows" [fields]="fields" ${extra} /></zen-locale-provider>`;
const summary = () => screen.getAllByRole("status")[0];
const mapsTo = (header: string) => screen.getByLabelText(header) as HTMLSelectElement;

describe("ColumnMapper", () => {
  it("matches headers by alias, ignores the rest, and says what will import", async () => {
    await render(de(), { imports: [ColumnMapper, LocaleProvider], componentProperties: { rows, fields } });
    expect(summary()).toHaveTextContent("4 of 5 columns mapped · 2 of 5 rows ready");
    expect(mapsTo("Auftrag").value).toBe("order");
    expect(mapsTo("Material").value).toBe("sku");
    expect(mapsTo("Menge").value).toBe("qty");
    expect(mapsTo("Termin").value).toBe("due");
    expect(mapsTo("Bemerkung").value).toBe("");
    const table = screen.getAllByRole("table")[0];
    expect(within(table).getByText("Map columns")).toHaveClass("zen-sr-only");
    const rowOf = (h: string) => screen.getByLabelText(h).closest("tr")!;
    expect(rowOf("Auftrag")).toHaveTextContent("Matched by name");
    expect(rowOf("Auftrag")).toHaveAttribute("data-mapped", "");
    expect(rowOf("Bemerkung")).toHaveTextContent("Ignored");
    expect(rowOf("Bemerkung")).not.toHaveAttribute("data-mapped");
    expect(rowOf("Material")).toHaveTextContent("1 problem");
    expect(rowOf("Menge")).toHaveTextContent("1 problem");
    expect(rowOf("Termin")).toHaveTextContent("1 problem");
    expect(rowOf("Auftrag")).toHaveTextContent("WO-10042 · WO-10043");
    // Required fields say so in the option text.
    expect(within(mapsTo("Auftrag")).getByRole("option", { name: "Work order (required)" })).toBeInTheDocument();
  });

  it("the preview marks every cell that will not import, with its reason", async () => {
    const { container } = await render(de(), { imports: [ColumnMapper, LocaleProvider], componentProperties: { rows, fields } });
    expect(screen.getByText("First 5 of 5 rows")).toBeInTheDocument();
    const bad = [...container.querySelectorAll<HTMLElement>("td[data-error]")];
    expect(bad.map((td) => [td.dataset["error"], td.textContent])).toEqual([
      ["required", "—, Required, but empty"],
      ["number", "viel, Not a number"],
      ["date", "31.11.2026, Not a date"],
    ]);
    expect(bad[1]).toHaveAttribute("title", "Not a number");
    expect(bad[1]).toHaveClass("zen-bg-zen-error-soft");
    const preview = screen.getAllByRole("table")[1];
    expect(within(preview).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Work order", "SKU", "Quantity", "Due date"]);
  });

  it("choosing a mapping re-checks and emits { mapping, validation }; a duplicate and a missing field are named", async () => {
    const change = vi.fn();
    await render(de(`(change)="change($event)"`), {
      imports: [ColumnMapper, LocaleProvider],
      componentProperties: { rows, fields, change },
    });
    await realUser.selectOptions(mapsTo("Bemerkung"), "sku");
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0][0].mapping).toEqual({ Auftrag: "order", Material: "sku", Menge: "qty", Termin: "due", Bemerkung: "sku" });
    expect(change.mock.calls[0][0].validation.duplicates).toEqual(["sku"]);
    expect(screen.getByText("SKU has more than one column mapped to it.")).toHaveClass("zen-text-zen-error");
    expect(mapsTo("Bemerkung")).toHaveAttribute("aria-invalid", "true");
    expect(mapsTo("Bemerkung")).toHaveClass("zen-border-zen-error");

    await realUser.selectOptions(mapsTo("Auftrag"), "");
    expect(screen.getByText("Work order is required — map a column to it.")).toBeInTheDocument();
    expect(change.mock.lastCall![0].validation.missing).toEqual(["order"]);
    expect(change.mock.lastCall![0].mapping).not.toHaveProperty("Auftrag");
    // A native change event never reaches (change) as an Event.
    expect(change.mock.calls.every((c) => !(c[0] instanceof Event))).toBe(true);
  });

  it("a manual mapping says 'Mapped'; a clean file is 'Ready to import'", async () => {
    await render(`<zen-column-mapper [rows]="rows" [fields]="fields" />`, {
      imports: [ColumnMapper],
      componentProperties: { rows: clean, fields },
    });
    expect(summary()).toHaveTextContent("3 of 3 columns mapped · 1 of 1 rows ready· Ready to import" /* React's textContent too: flex gap-2 spaces them */);
    await realUser.selectOptions(mapsTo("Qty"), "line");
    expect(screen.getByLabelText("Qty").closest("tr")).toHaveTextContent("Mapped");
    expect(summary()).toHaveTextContent("Quantity is required — map a column to it.");
    expect(summary()).not.toHaveTextContent("Ready to import");
  });

  it("defaultMapping replaces the automatic match; previewRows caps the preview; nothing mapped, no preview", async () => {
    const { rerender } = await render(`<zen-column-mapper [rows]="rows" [fields]="fields" [defaultMapping]="dm" [previewRows]="2" />`, {
      imports: [ColumnMapper],
      componentProperties: { rows, fields, dm: { Bemerkung: "line" } as ColumnMapping },
    });
    expect(mapsTo("Auftrag").value).toBe("");
    expect(mapsTo("Bemerkung").value).toBe("line");
    expect(screen.getByText("First 2 of 5 rows")).toBeInTheDocument();
    await rerender({ componentProperties: { rows, fields, dm: {} } });
    await realUser.selectOptions(mapsTo("Bemerkung"), "");
    expect(screen.queryByText(/First \d+ of/)).toBeNull();
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("[(mapping)] is controlled: a mapping from outside is shown", async () => {
    @Component({
      imports: [ColumnMapper],
      template: `<zen-column-mapper [rows]="rows" [fields]="fields" [(mapping)]="m" />`,
    })
    class Host {
      rows = clean;
      fields = fields;
      m = signal<ColumnMapping | null>({ WO: "order" });
    }
    const { fixture } = await render(Host);
    expect(mapsTo("Item code").value).toBe("");
    await realUser.selectOptions(mapsTo("Item code"), "sku");
    expect(fixture.componentInstance.m()).toEqual({ WO: "order", "Item code": "sku" });
    fixture.componentInstance.m.set({ Qty: "qty" });
    await vi.waitFor(() => expect(mapsTo("WO").value).toBe(""));
    expect(mapsTo("Qty").value).toBe("qty");
  });

  it("reactive forms and signal forms carry the mapping", async () => {
    const control = new FormControl<ColumnMapping | null>(null);
    await render(`<zen-column-mapper [rows]="rows" [fields]="fields" [formControl]="control" />`, {
      imports: [ColumnMapper, ReactiveFormsModule],
      componentProperties: { rows: clean, fields, control },
    });
    // null: the automatic match.
    expect(mapsTo("WO").value).toBe("order");
    await realUser.selectOptions(mapsTo("WO"), "");
    expect(control.value).toEqual({ "Item code": "sku", Qty: "qty" });
    expect(control.touched).toBe(true);
    control.setValue({ WO: "line" });
    await vi.waitFor(() => expect(mapsTo("WO").value).toBe("line"));
  });

  it("signal forms: [formField] binds the mapping through the value accessor", async () => {
    @Component({
      imports: [ColumnMapper, FormField],
      template: `<zen-column-mapper [rows]="rows" [fields]="fields" [formField]="f.m" /><output>{{ json() }}</output>`,
    })
    class Host {
      rows = clean;
      fields = fields;
      model = signal<{ m: ColumnMapping }>({ m: { WO: "order" } });
      f = form(this.model);
      json = () => JSON.stringify(this.model().m);
    }
    const { fixture } = await render(Host);
    expect(mapsTo("WO").value).toBe("order");
    expect(mapsTo("Qty").value).toBe("");
    await realUser.selectOptions(mapsTo("Qty"), "qty");
    expect(screen.getAllByRole("status").at(-1)!.textContent).toBe('{"WO":"order","Qty":"qty"}');
    fixture.componentInstance.model.set({ m: { Qty: "line" } });
    await vi.waitFor(() => expect(mapsTo("Qty").value).toBe("line"));
  });

  describe("repeated headers and new fields", () => {
    const stockFields: MapperField[] = [
      { id: "sku", label: "SKU", required: true },
      { id: "qty", label: "Quantity", type: "number", aliases: ["qty"] },
    ];
    const stock = parseDelimited(`SKU,Qty,Bin,Qty
BR-4471,500,A-01,498
HP-2210,120,B-07,x`);
    // Two selects are labelled "Qty": the nth by position.
    const qty = (n: number) => screen.getAllByLabelText("Qty")[n] as HTMLSelectElement;

    it("each same-named column maps on its own, keyed Qty#2", async () => {
      const onChange = vi.fn();
      await render(`<zen-column-mapper [rows]="rows" [fields]="fields" (change)="onChange($event)" />`, {
        imports: [ColumnMapper],
        componentProperties: { rows: stock, fields: stockFields, onChange },
      });
      // Only the first is matched by name: one field never gets two columns by accident.
      expect(qty(0).value).toBe("qty");
      expect(qty(1).value).toBe("");
      await realUser.selectOptions(qty(1), "qty");
      expect(qty(0).value).toBe("qty");
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ mapping: { SKU: "sku", Qty: "qty", "Qty#2": "qty" } }),
      );
      // Both onto Quantity is a duplicate, and the bad "x" is the SECOND column's.
      expect(summary()).toHaveTextContent("Quantity has more than one column mapped to it.");
      expect(qty(1).closest("tr")).toHaveTextContent("1 problem");
      expect(qty(0).closest("tr")).not.toHaveTextContent("problem");
    });

    it("the preview reads each column by position, not by its header", async () => {
      const { container } = await render(`<zen-column-mapper [rows]="rows" [fields]="fields" [defaultMapping]="m" />`, {
        imports: [ColumnMapper],
        componentProperties: { rows: stock, fields: stockFields, m: { Qty: "qty", "Qty#2": "sku" } },
      });
      const preview = container.querySelectorAll("table")[1];
      expect([...preview.querySelectorAll("tbody tr:first-child td")].map((td) => td.textContent)).toEqual(["500", "498"]);
    });

    it("allowNewFields: every column can become a new field named after its header", async () => {
      const onChange = vi.fn();
      const { container } = await render(
        `<zen-column-mapper [rows]="rows" [fields]="fields" allowNewFields (change)="onChange($event)" />`,
        { imports: [ColumnMapper], componentProperties: { rows: stock, fields: stockFields, onChange } },
      );
      expect(within(screen.getByLabelText("Bin")).getAllByRole("option").map((o) => o.textContent)).toEqual([
        "Ignore this column",
        "New field: Bin",
        "SKU (required)",
        "Quantity",
      ]);
      await realUser.selectOptions(screen.getByLabelText("Bin"), newFieldTarget("Bin"));
      await realUser.selectOptions(qty(1), newFieldTarget("Qty#2"));
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ mapping: { SKU: "sku", Qty: "qty", Bin: "new:Bin", "Qty#2": "new:Qty#2" } }),
      );
      expect(screen.getByLabelText("Bin").closest("tr")).toHaveTextContent("New field");
      // A new field takes any text: the "x" is no problem there.
      expect(qty(1).closest("tr")).toHaveTextContent("New field");
      const preview = container.querySelectorAll("table")[1];
      expect([...preview.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["SKU", "Quantity", "Bin", "Qty"]);
    });

    it("without allowNewFields there is no new-field option", async () => {
      await render(`<zen-column-mapper [rows]="rows" [fields]="fields" />`, {
        imports: [ColumnMapper],
        componentProperties: { rows: stock, fields: stockFields },
      });
      expect(within(screen.getByLabelText("Bin")).queryByRole("option", { name: /New field/ })).toBeNull();
    });
  });
});

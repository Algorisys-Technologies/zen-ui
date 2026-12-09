import { Component, signal } from "@angular/core";
import { render } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { CellMap, CellValue } from "@algorisys/zen-ui-core/spreadsheet";
import { SheetCalculator, SpreadsheetGrid, type SpreadsheetCellCommit } from "./spreadsheet-grid";

@Component({
  imports: [SpreadsheetGrid],
  template: `
    <div [attr.dir]="dir()">
      <zen-spreadsheet-grid
        [rows]="4"
        [cols]="3"
        [(cells)]="cells"
        [readOnly]="readOnly()"
        [formats]="formats"
        [cellClass]="cellClass"
        [density]="density()"
        class="zen-max-w-md"
        (cellCommit)="commits.push($event)"
      />
    </div>
  `,
})
class Host {
  cells = signal<CellMap>({ A1: 2, B1: 3, C1: "=A1*B1", A2: "label", B2: "=A2+1", C2: "=1/0", A3: "=SUM(A1:B1)", B3: "=NOPE(1)", C3: "=C4", C4: "=C3" });
  readOnly = signal(false);
  dir = signal<"ltr" | "rtl">("ltr");
  density = signal<"compact" | "comfortable" | "touch" | undefined>(undefined);
  formats = { B: { type: "currency" as const, currency: "EUR" } };
  commits: SpreadsheetCellCommit[] = [];
  cellClass = (ref: string, v: CellValue) => (typeof v === "number" && v > 5 ? "zen-font-semibold" : ref === "A1" ? "zen-italic" : undefined);
}

const cell = (ref: string) => document.querySelector<HTMLElement>(`[role="gridcell"][aria-label="${ref}"]`)!;
const editor = () => document.querySelector<HTMLInputElement>("zen-spreadsheet-grid input");
const active = () => document.activeElement?.getAttribute("aria-label");

describe("SpreadsheetGrid", () => {
  it("renders React's table: corner, column letters, row numbers, the caller's class", async () => {
    await render(Host);
    const host = document.querySelector("zen-spreadsheet-grid")!;
    expect(host).toHaveClass("zen-overflow-auto", "zen-rounded-zen-md", "zen-max-w-md");
    expect(host).not.toHaveAttribute("readonly");
    const heads = [...host.querySelectorAll("thead th")].map((th) => th.textContent!.trim());
    expect(heads).toEqual(["Row", "A", "B", "C"]);
    expect([...host.querySelectorAll("tbody th[scope=row]")].map((th) => th.textContent!.trim())).toEqual(["1", "2", "3", "4"]);
    expect(host.querySelectorAll('[role="gridcell"]')).toHaveLength(12);
    expect(host.querySelectorAll("col")).toHaveLength(4);
    expect(host.querySelector("table")).toHaveClass("zen-table-fixed");
  });

  it("evaluates formulas, formats per column, aligns numbers end and text start, titles a formula", async () => {
    await render(Host);
    expect(cell("C1")).toHaveTextContent("6");
    expect(cell("C1")).toHaveClass("zen-text-end", "zen-tabular-nums", "zen-font-semibold");
    expect(cell("C1")).toHaveAttribute("title", "=A1*B1");
    expect(cell("A1")).not.toHaveAttribute("title");
    expect(cell("A1")).toHaveClass("zen-italic");
    expect(cell("A2")).toHaveClass("zen-text-start");
    expect(cell("B1").textContent).toBe("€3.00");
    expect(cell("A3")).toHaveTextContent("5");
  });

  it("error values render AS errors, in the error colour", async () => {
    await render(Host);
    const expected: Record<string, string> = { B2: "#VALUE!", C2: "#DIV/0!", B3: "#NAME?", C3: "#CIRCULAR!" };
    for (const [ref, text] of Object.entries(expected)) {
      expect(cell(ref)).toHaveTextContent(text);
      expect(cell(ref)).toHaveClass("zen-text-zen-error");
    }
    expect(cell("C1")).not.toHaveClass("zen-text-zen-error");
  });

  it("click selects (one tab stop, the outline); arrows move the selection AND focus, clamped at the edges", async () => {
    await render(Host);
    expect(cell("A1")).toHaveAttribute("tabindex", "0");
    expect(cell("B1")).toHaveAttribute("tabindex", "-1");
    await realUser.click(cell("B2"));
    expect(cell("B2")).toHaveAttribute("tabindex", "0");
    expect(cell("B2").parentElement).toHaveClass("zen-outline", "zen-outline-zen-primary");
    expect(cell("A1").parentElement).not.toHaveClass("zen-outline");
    await realUser.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(active()).toBe("C2"));
    await realUser.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(active()).toBe("C2"));
    await realUser.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    await vi.waitFor(() => expect(active()).toBe("C4"));
    await realUser.keyboard("{ArrowLeft}{ArrowUp}");
    await vi.waitFor(() => expect(active()).toBe("B3"));
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1);
    await realUser.keyboard("{Tab}");
    await vi.waitFor(() => expect(active()).toBe("C3"));
    await realUser.keyboard("{Shift>}{Tab}{/Shift}");
    await vi.waitFor(() => expect(active()).toBe("B3"));
  });

  it("typing replaces the cell; the first key lands once; Enter commits, recalculates and moves down", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await realUser.click(cell("A1"));
    await realUser.keyboard("=10");
    expect(editor()!.value).toBe("=10");
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(active()).toBe("A2"));
    expect(host.cells()["A1"]).toBe("=10");
    // Every formula that reads A1 recalculated.
    expect(cell("C1")).toHaveTextContent("30");
    expect(cell("A3")).toHaveTextContent("13");
    expect(host.commits).toEqual([{ ref: "A1", raw: "=10", evaluated: 10 }]);
  });

  it("a number typed is stored as a number; Tab commits and moves right", async () => {
    const { fixture } = await render(Host);
    await realUser.click(cell("A4"));
    await realUser.keyboard("42{Tab}");
    await vi.waitFor(() => expect(active()).toBe("B4"));
    expect(fixture.componentInstance.cells()["A4"]).toBe(42);
  });

  it("Enter and F2 edit the RAW formula (caret at the end); Escape abandons and keeps focus", async () => {
    const { fixture } = await render(Host);
    await realUser.click(cell("C1"));
    await realUser.keyboard("{F2}");
    expect(editor()!.value).toBe("=A1*B1");
    expect(editor()).toHaveFocus();
    expect(editor()!.selectionStart).toBe(6);
    await realUser.keyboard("+1{Escape}");
    await vi.waitFor(() => expect(active()).toBe("C1"));
    expect(cell("C1")).toHaveTextContent("6");
    expect(fixture.componentInstance.commits).toEqual([]);
    await realUser.keyboard("{Enter}");
    expect(editor()!.value).toBe("=A1*B1");
    await realUser.keyboard("{Escape}");
    expect(fixture.componentInstance.cells()["C1"]).toBe("=A1*B1");
  });

  it("double-click edits; a click elsewhere commits once (blur)", async () => {
    const { fixture } = await render(Host);
    await realUser.dblClick(cell("B1"));
    expect(editor()!.value).toBe("3");
    await realUser.keyboard("{Backspace}7");
    await realUser.click(cell("A4"));
    await vi.waitFor(() => expect(cell("B1")).toHaveTextContent("€7.00"));
    expect(fixture.componentInstance.commits).toEqual([{ ref: "B1", raw: 7, evaluated: 7 }]);
    expect(cell("C1")).toHaveTextContent("14");
  });

  it("Delete clears a cell by DELETING the key, and dependents go to their empty result", async () => {
    const { fixture } = await render(Host);
    await realUser.click(cell("B1"));
    await realUser.keyboard("{Delete}");
    expect("B1" in fixture.componentInstance.cells()).toBe(false);
    expect(cell("B1").textContent).toBe("");
    expect(cell("C1")).toHaveTextContent("0");
  });

  it("copy and paste work in the editor (native), and the pasted formula is evaluated on commit", async () => {
    const { fixture } = await render(Host);
    await realUser.click(cell("A4"));
    await realUser.keyboard("{F2}");
    const input = editor()!;
    const data = new DataTransfer();
    data.setData("text/plain", "=SUM(A1:B1)*2");
    // A paste is the browser's: the input takes the text, the grid reads it on commit.
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    input.value = "=SUM(A1:B1)*2";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(cell("A4")).toHaveTextContent("10"));
    expect(fixture.componentInstance.cells()["A4"]).toBe("=SUM(A1:B1)*2");
  });

  it("readOnly: no editing by key, typing or double-click; aria-readonly; still navigable", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.readOnly.set(true);
    fixture.detectChanges();
    expect(cell("A1")).toHaveAttribute("aria-readonly", "true");
    await realUser.click(cell("A1"));
    await realUser.keyboard("{Enter}x{F2}{Delete}");
    await realUser.dblClick(cell("A1"));
    expect(editor()).toBeNull();
    expect(fixture.componentInstance.cells()["A1"]).toBe(2);
    await realUser.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(active()).toBe("B1"));
  });

  it("density: touch cells are at least 48px, compact under 24", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.density.set("touch");
    fixture.detectChanges();
    expect(cell("A1").getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
    fixture.componentInstance.density.set("compact");
    fixture.detectChanges();
    expect(cell("A1").getBoundingClientRect().height).toBeLessThan(24);
  });

  it("RTL: column A sits at the right, the row-number column freezes at the right edge", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.dir.set("rtl");
    fixture.detectChanges();
    const a = cell("A1").getBoundingClientRect();
    const b = cell("B1").getBoundingClientRect();
    expect(a.left).toBeGreaterThan(b.left);
    const corner = document.querySelector("zen-spreadsheet-grid thead th")!.getBoundingClientRect();
    expect(corner.left).toBeGreaterThan(a.left);
    // ArrowRight moves toward B (React's arrows are logical-by-letter, not physical).
    await realUser.click(cell("A1"));
    await realUser.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(active()).toBe("B1"));
  });
});

@Component({
  imports: [SheetCalculator],
  template: `
    <zen-sheet-calculator [rows]="3" [cols]="3" [(cells)]="cells" (cellCommit)="commits.push($event)">
      <span summary>Q3 freight</span>
    </zen-sheet-calculator>
    <zen-sheet-calculator id="bare" [rows]="2" [cols]="2" />
  `,
})
class CalcHost {
  cells = signal<CellMap>({ A1: "Item", B1: 4, B2: "=B1*2" });
  commits: SpreadsheetCellCommit[] = [];
}

describe("SheetCalculator", () => {
  it("shows A1's raw value, then the raw value of the cell last committed; the summary slot", async () => {
    const { fixture } = await render(CalcHost);
    const bar = document.querySelector("zen-sheet-calculator > div")!;
    expect(bar.children[0]).toHaveTextContent("A1");
    expect(bar.children[1]).toHaveTextContent("Item");
    expect(bar.children[2]).toHaveTextContent("Q3 freight");
    // An unused summary slot takes no room.
    const bare = document.querySelector("#bare > div")!;
    expect(getComputedStyle(bare.children[2]).display).toBe("none");
    await realUser.click(cell("B2"));
    await realUser.keyboard("{F2}");
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(bar.children[0]).toHaveTextContent("B2"));
    expect(bar.children[1]).toHaveTextContent("=B1*2");
    expect(fixture.componentInstance.commits).toEqual([{ ref: "B2", raw: "=B1*2", evaluated: 8 }]);
    expect(document.querySelector("zen-sheet-calculator")).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-2");
  });
});

import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { CapacityHeatmap } from "./capacity-heatmap";

const imports = [CapacityHeatmap];
const rows = [
  { id: "A", label: "Line A" },
  { id: "C", label: "Line C" },
];
const periods = [
  { id: "47", label: "Week 47" },
  { id: "48", label: "Week 48" },
];
const cells = [
  { row: "A", period: "47", booked: 40, available: 80 },
  { row: "A", period: "48", booked: 88, available: 80 },
  { row: "C", period: "47", booked: 70, available: 80 },
  { row: "C", period: "48", booked: 12, available: 0 },
];
const props = { rows, periods, cells };

const td = (row: number, col: number) =>
  document.querySelectorAll("tbody tr")[row].querySelectorAll<HTMLElement>("td")[col];

describe("CapacityHeatmap", () => {
  it("a real table: caption, column and row headers, one cell per period plus totals", async () => {
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" />`, { imports, componentProperties: props });
    const table = screen.getByRole("table", { name: "Capacity" });
    expect(table.querySelector("caption")).toHaveClass("zen-sr-only");
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent?.trim())).toEqual(["Resource", "Week 47", "Week 48", "Total"]);
    expect(screen.getAllByRole("rowheader").map((h) => h.textContent?.trim())).toEqual(["Line A", "Line C", "Total"]);
    expect(document.querySelectorAll("tbody td")).toHaveLength(6);
    expect(document.querySelectorAll("tfoot td")).toHaveLength(3);
  });

  it("each cell prints load and hours; status drives the alarms and the wash", async () => {
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" />`, { imports, componentProperties: props });
    const ok = td(0, 0);
    expect(ok).toHaveAttribute("data-status", "ok");
    expect(ok.textContent).toContain("50%");
    expect(ok.textContent).toContain("40 / 80 h");
    // 50% load -> 13% of primary in the mix.
    expect((ok.firstElementChild as HTMLElement).style.backgroundColor).toContain("13%");

    const over = td(0, 1);
    expect(over).toHaveAttribute("data-status", "over");
    expect(over.firstElementChild).toHaveClass("zen-bg-zen-error-soft", "zen-outline-solid", "zen-outline-zen-error");
    expect((over.firstElementChild as HTMLElement).style.backgroundColor).toBe("");

    const high = td(1, 0);
    expect(high).toHaveAttribute("data-status", "high");

    const none = td(1, 1);
    expect(none).toHaveAttribute("data-status", "no-capacity");
    expect(none.textContent).toContain("No capacity");
    expect(none.textContent).toContain("12 h booked");
  });

  it("over-count is announced; totals sum hours, then divide", async () => {
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" />`, { imports, componentProperties: props });
    expect(screen.getByRole("status")).toHaveTextContent("2 cells over capacity");
    // Row A: 128 of 160 = 80%.
    expect(td(0, 2).textContent).toContain("80%");
    expect(td(0, 2).textContent).toContain("128 / 160 h");
    const foot = [...document.querySelectorAll<HTMLElement>("tfoot td")];
    // Week 48: 100 of 80.
    expect(foot[1]).toHaveAttribute("data-status", "over");
  });

  it("closed cells say so with a dash", async () => {
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" />`, {
      imports,
      componentProperties: { ...props, cells: [{ row: "A", period: "47", booked: 0, available: 0 }] },
    });
    expect(td(0, 0)).toHaveAttribute("data-status", "closed");
    expect(td(0, 0).textContent).toContain("—");
    expect(td(0, 0).textContent).toContain("Closed");
    expect(td(0, 0).firstElementChild).toHaveClass("zen-bg-zen-muted");
  });

  it("showTotals=false drops the totals column and footer", async () => {
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" [showTotals]="false" label="Plant" />`, {
      imports,
      componentProperties: props,
    });
    expect(screen.getByRole("table", { name: "Plant" })).toBeInTheDocument();
    expect(document.querySelector("tfoot")).toBeNull();
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
  });

  it("no listener: cells are not buttons", async () => {
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" />`, { imports, componentProperties: props });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("(cellClick) makes each cell a named button that reports row, period and cell", async () => {
    const got: unknown[] = [];
    await render(`<zen-capacity-heatmap [rows]="rows" [periods]="periods" [cells]="cells" (cellClick)="got.push($event)" />`, {
      imports,
      componentProperties: { ...props, got },
    });
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);
    const b = screen.getByRole("button", { name: "Line A, Week 48: 110%, 88 / 80 h" });
    await realUser.click(b);
    expect(got).toEqual([{ row: "A", period: "48", cell: { booked: 88, available: 80, load: 1.1, status: "over" } }]);
    // Totals stay plain.
    expect(document.querySelector("tfoot button")).toBeNull();
  });
});

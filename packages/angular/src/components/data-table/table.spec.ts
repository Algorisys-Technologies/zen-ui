import { render } from "@testing-library/angular";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

const imports = [Table, TableHeader, TableBody, TableRow, TableHead, TableCell];

describe("Table", () => {
  it("renders a real <table> inside a scroll container", async () => {
    const { container } = await render(
      `<zen-table><thead zenTableHeader><tr zenTableRow><th zenTableHead>Qty</th></tr></thead>
       <tbody zenTableBody><tr zenTableRow><td zenTableCell>5</td></tr></tbody></zen-table>`,
      { imports },
    );
    const host = container.querySelector("zen-table") as HTMLElement;
    const scroller = host.querySelector(":scope > div") as HTMLElement;
    const table = scroller.querySelector(":scope > table")!;
    expect(table.querySelector("th")!.textContent).toBe("Qty");
    expect(scroller.className).toContain("zen-overflow-auto");
  });

  // React: `className` styles the <table>, `containerClassName` the scroll
  // container. Angular mirrors it as `class` and `containerClass`.
  it("routes class to the <table> and containerClass to the container, as React does", async () => {
    const { container } = await render(
      `<zen-table class="t-cls" containerClass="c-cls" [containerStyle]="{ 'max-height': '120px' }"></zen-table>`,
      { imports },
    );
    const host = container.querySelector("zen-table") as HTMLElement;
    const scroller = host.querySelector(":scope > div") as HTMLElement;
    const table = scroller.querySelector("table")!;
    expect(table.classList).toContain("t-cls");
    expect(scroller.classList).toContain("c-cls");
    expect(scroller.classList).not.toContain("t-cls");
    expect(table.classList).not.toContain("c-cls");
    expect(scroller.style.maxHeight).toBe("120px");
    // Angular leaves the static class on the host too; it must have no box to style.
    expect(getComputedStyle(host).display).toBe("contents");
  });
});

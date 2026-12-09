import { Component, signal } from "@angular/core";
import { render } from "@testing-library/angular";
import type { PivotLayout } from "@algorisys/zen-ui-core/pivot";
import { PivotGrid, type PivotTotals, type PivotVisibleRange } from "./pivot-grid";

const LAYOUT: PivotLayout = { rows: ["department", "first_name"], columns: ["country"], values: [{ id: "salary", aggregation: "sum" }], filters: {} };

@Component({
  imports: [PivotGrid],
  template: `
    <div [attr.dir]="dir()" style="width: 400px">
      <zen-pivot-grid
        [layout]="layout"
        [height]="200"
        [totalRows]="rows()"
        [totalCols]="cols"
        [rowHeaderDepth]="2"
        [colHeaderDepth]="2"
        [colWidth]="100"
        [rowHeaderWidth]="80"
        [getCell]="getCell"
        [getRowHeader]="getRowHeader"
        [getColHeader]="getColHeader"
        [totals]="totals()"
        [headerClass]="headerClass()"
        [rowHeaderClass]="rowHeaderClass()"
        [stickyHeader]="sticky()"
        [stickyRowHeaders]="sticky()"
        [label]="label()"
        class="zen-max-w-md"
        (visibleRangeChange)="ranges.push($event)"
      />
    </div>
  `,
})
class Host {
  layout = LAYOUT;
  rows = signal(1000);
  cols = 50;
  dir = signal<"ltr" | "rtl">("ltr");
  sticky = signal(true);
  label = signal<string | undefined>(undefined);
  headerClass = signal("");
  rowHeaderClass = signal("");
  totals = signal<PivotTotals | undefined>(undefined);
  loading = signal(false);
  ranges: PivotVisibleRange[] = [];
  getCell = (r: number, c: number) => (this.loading() ? { value: null, isLoading: true } : { value: `${r}:${c}` });
  spans = signal(false);
  getRowHeader = (r: number, d: number) =>
    d > 0
      ? { value: `Name ${r}` }
      : !this.spans()
        ? { value: `Dept ${r}` }
        : r % 2 === 0
          ? { value: `Dept ${r}`, rowSpan: 2 }
          : { value: "", isVisible: false };
  getColHeader = (d: number, c: number) => (d === 0 ? { value: `Country ${c}` } : { value: "Salary" });
}

const scroller = () => document.querySelector<HTMLElement>('zen-pivot-grid [role="region"]')!;
const bodyRows = () => document.querySelectorAll("zen-pivot-grid tbody tr:not([aria-hidden])");
const cellTexts = () => [...document.querySelectorAll("zen-pivot-grid tbody td:not([aria-hidden])")].map((td) => td.textContent);
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

describe("PivotGrid", () => {
  it("renders React's structure: a named, focusable region; a table, not role=grid; scoped headers; the caller's class and height", async () => {
    await render(Host);
    const host = document.querySelector("zen-pivot-grid") as HTMLElement;
    expect(host).toHaveClass("zen-flex", "zen-flex-col", "zen-max-w-md");
    expect(host.style.height).toBe("200px");
    expect(host).not.toHaveAttribute("height");
    expect(scroller()).toHaveAttribute("aria-label", "Pivot grid");
    expect(scroller()).toHaveAttribute("tabindex", "0");
    expect(host.querySelector("table")).not.toHaveAttribute("role");
    const ths = [...host.querySelectorAll("th")];
    expect(ths.length).toBeGreaterThan(0);
    expect(ths.filter((th) => !th.hasAttribute("scope") && th.getAttribute("aria-hidden") !== "true")).toHaveLength(0);
    // The corner names the row fields, underscores as spaces, on the last header row.
    const corner = [...host.querySelectorAll("thead tr:last-child th[scope=col]")].slice(0, 2).map((th) => th.textContent!.trim());
    expect(corner).toEqual(["department", "first name"]);
  });

  it("a label names the region", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.label.set("Salaries by department");
    fixture.detectChanges();
    expect(scroller()).toHaveAttribute("aria-label", "Salaries by department");
  });

  it("windows rows (viewport + 6 overscan, spacers for the rest) and columns (viewport + 4)", async () => {
    await render(Host);
    await frame();
    const n = bodyRows().length;
    // 200px grid, 25px rows: ~8 on screen, + 6 below.
    expect(n).toBeGreaterThanOrEqual(8);
    expect(n).toBeLessThan(20);
    const spacer = document.querySelector<HTMLElement>("zen-pivot-grid tbody tr[aria-hidden] td")!;
    expect(parseFloat(spacer.style.height)).toBe((1000 - n) * 25);
    const firstRow = bodyRows()[0];
    const cols = firstRow.querySelectorAll("td:not([aria-hidden])").length;
    expect(cols).toBeLessThan(15);
    expect(cols).toBeGreaterThanOrEqual(4);
    expect(document.querySelector("zen-pivot-grid table")!.getBoundingClientRect().width).toBe(160 + 50 * 100);
  });

  it("scrolling moves the window and reports the new range once per change", async () => {
    const { fixture } = await render(Host);
    await frame();
    const host = fixture.componentInstance;
    const before = host.ranges.length;
    expect(host.ranges.at(-1)).toMatchObject({ rowStart: 0, colStart: 0 });
    // Rows render taller than the 25px estimate (as React's do — measured 29px on
    // both demos), so Chrome's scroll anchoring would nudge the offset after each
    // window change; off here, to pin the arithmetic.
    scroller().style.overflowAnchor = "none";
    scroller().scrollTop = 2500;
    scroller().scrollLeft = 2000;
    scroller().dispatchEvent(new Event("scroll"));
    await vi.waitFor(() => expect(host.ranges.length).toBeGreaterThan(before));
    await frame();
    const last = host.ranges.at(-1)!;
    expect(last.rowStart).toBe(100 - 6);
    expect(last.colStart).toBe(Math.floor((2000 - 160) / 100) - 4);
    await frame();
    expect(cellTexts()).toContain(`100:${last.colStart + 4}`);
    // A one-pixel scroll inside the same window reports nothing new.
    const count = host.ranges.length;
    scroller().scrollTop = 2501;
    scroller().dispatchEvent(new Event("scroll"));
    await frame();
    expect(host.ranges.length).toBe(count);
  });

  it("a hidden row header is skipped (rowSpan's other half); loading cells show skeletons", async () => {
    const { fixture } = await render(Host);
    await frame();
    // The getters read signals: the grid re-asks when they change.
    fixture.componentInstance.spans.set(true);
    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    const rows = bodyRows();
    expect(rows[0].querySelectorAll("th[scope=row]")).toHaveLength(2);
    expect(rows[0].querySelector("th")).toHaveAttribute("rowspan", "2");
    expect(rows[1].querySelectorAll("th[scope=row]")).toHaveLength(1);
    expect(rows[0].querySelector("td .motion-safe\\:zen-animate-pulse")).not.toBeNull();
  });

  it("stripes odd rows; frozen labels and corner carry the sticky start offsets", async () => {
    await render(Host);
    const rows = bodyRows();
    expect(rows[0].querySelector("td")).toHaveClass("zen-bg-zen-background");
    expect(rows[1].querySelector("td")).toHaveClass("zen-bg-zen-muted");
    const labels = rows[0].querySelectorAll<HTMLElement>("th[scope=row]");
    expect(labels[0].style.insetInlineStart).toBe("0px");
    expect(labels[1].style.insetInlineStart).toBe("80px");
    expect(getComputedStyle(labels[1]).position).toBe("sticky");
    const head = document.querySelector<HTMLElement>("zen-pivot-grid thead tr:last-child th[scope=col]:not(:first-child):not(:nth-child(2))")!;
    expect(head.style.position).toBe("sticky");
    expect(head.style.top).toBe("25px");
  });

  it("totals: a column pinned to the end edge, a row pinned to the bottom, the grand total where they meet", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.totals.set({
      row: (r) => ({ value: `R${r}` }),
      column: (c) => ({ value: `C${c}` }),
      grand: () => ({ value: "G" }),
    });
    fixture.detectChanges();
    await frame();
    const head = document.querySelector<HTMLElement>('th[data-pivot-total="column"]')!;
    expect(head).toHaveTextContent("Total");
    expect(head).toHaveAttribute("rowspan", "2");
    expect(document.querySelector('td[data-pivot-total="row"]')).toHaveTextContent("R0");
    expect(document.querySelector('tr[data-pivot-total="totals-row"] th')).toHaveTextContent("Total");
    expect(document.querySelector('tr[data-pivot-total="totals-row"] td:not([aria-hidden])')).toHaveTextContent("C0");
    expect(document.querySelector('td[data-pivot-total="grand"]')).toHaveTextContent("G");
    // Geometry: the totals header's right edge on the scroller's, the grand total's bottom on its bottom.
    const sc = scroller().getBoundingClientRect();
    const grand = document.querySelector('td[data-pivot-total="grand"]')!.getBoundingClientRect();
    expect(Math.abs(head.getBoundingClientRect().right - (sc.right - (scroller().offsetWidth - scroller().clientWidth)))).toBeLessThan(2);
    expect(Math.abs(grand.bottom - (sc.bottom - (scroller().offsetHeight - scroller().clientHeight)))).toBeLessThan(2);
    // The table is one totals column wider.
    expect(document.querySelector("zen-pivot-grid table")!.getBoundingClientRect().width).toBe(160 + 51 * 100);
  });

  it("RTL: the labels freeze on the right and the window follows a negative scrollLeft", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.dir.set("rtl");
    fixture.detectChanges();
    await frame();
    const sc = scroller();
    const label = document.querySelector("zen-pivot-grid tbody th[scope=row]")!;
    expect(Math.abs(label.getBoundingClientRect().right - sc.getBoundingClientRect().right)).toBeLessThan(2);
    sc.scrollLeft = -2000;
    sc.dispatchEvent(new Event("scroll"));
    await frame();
    await frame();
    expect(Math.abs(label.getBoundingClientRect().right - sc.getBoundingClientRect().right)).toBeLessThan(2);
    const b = sc.getBoundingClientRect();
    const el = document.elementFromPoint(b.left + b.width * 0.3, b.top + b.height * 0.6);
    expect(el?.textContent).toMatch(/^\d+:\d+$/);
  });

  it("headerClass / rowHeaderClass land after the cells' own; sticky off leaves no offsets", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.headerClass.set("zen-bg-zen-primary-soft");
    host.rowHeaderClass.set("zen-font-semibold");
    host.sticky.set(false);
    fixture.detectChanges();
    const colHead = document.querySelector<HTMLElement>("zen-pivot-grid thead tr:last-child th:nth-child(3)")!;
    expect(colHead).toHaveClass("zen-bg-zen-primary-soft");
    expect(colHead).not.toHaveClass("zen-bg-zen-background");
    expect(colHead.style.top).toBe("");
    expect(document.querySelector("zen-pivot-grid thead th")).toHaveClass("zen-bg-zen-primary-soft");
    const label = document.querySelector<HTMLElement>("zen-pivot-grid tbody th[scope=row]")!;
    expect(label).toHaveClass("zen-font-semibold");
    expect(label.style.insetInlineStart).toBe("");
    // Scrolled, the label moves with the cells.
    const left = label.getBoundingClientRect().left;
    scroller().scrollLeft = 300;
    await frame();
    expect(label.getBoundingClientRect().left).toBeLessThan(left - 100);
  });
});

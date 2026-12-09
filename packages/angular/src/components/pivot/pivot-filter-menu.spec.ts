import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { PivotFilterOptionsBody, PivotFilterSelection, SortDirection } from "@algorisys/zen-ui-core/pivot";
import { PivotFilterMenu } from "./pivot-filter-menu";

const ALL = Array.from({ length: 120 }, (_, i) => `Value ${String(i).padStart(3, "0")}`);

@Component({
  imports: [PivotFilterMenu],
  template: `
    <zen-pivot-filter-menu
      columnKey="city"
      label="City"
      [selection]="selection()"
      (change)="selection.set($event ?? undefined); changes.push($event)"
      [loadOptions]="loadOptions"
      [singleSelect]="single()"
      [formatValue]="format"
      triggerClass="zen-ml-2"
    />
    <zen-pivot-filter-menu
      columnKey="dept"
      label="Dept"
      [sortDirection]="sort()"
      (sort)="sort.set($event ?? undefined); sorts.push($event)"
      (change)="changes.push($event)"
      [loadOptions]="loadOptions"
    />
  `,
})
class Host {
  selection = signal<PivotFilterSelection | undefined>(undefined);
  single = signal(false);
  sort = signal<SortDirection | undefined>(undefined);
  changes: (PivotFilterSelection | null)[] = [];
  sorts: (SortDirection | null)[] = [];
  calls: { column: string; search: string; offset?: number; limit?: number }[] = [];
  fail = false;
  format = (v: string) => v.toUpperCase();
  loadOptions = async (column: string, search: string, page?: { offset: number; limit: number }): Promise<PivotFilterOptionsBody> => {
    this.calls.push({ column, search, offset: page?.offset, limit: page?.limit });
    await new Promise((r) => setTimeout(r, 20));
    if (this.fail) throw new Error("down");
    const hits = ALL.filter((v) => v.toLowerCase().includes(search.toLowerCase()));
    const offset = page?.offset ?? 0;
    const values = hits.slice(offset, offset + (page?.limit ?? 50));
    return { values, hasMore: offset + values.length < hits.length, total: hits.length };
  };
}

const trigger = (name: string) => screen.getByRole("button", { name });
const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];
const open = async (name = "Filter City") => {
  await realUser.click(trigger(name));
  await vi.waitFor(() => expect(options().length).toBeGreaterThan(0));
};

describe("PivotFilterMenu", () => {
  it("the trigger: React's label, class, chevron; opening loads page 0 and focuses the search", async () => {
    const { fixture } = await render(Host);
    const t = trigger("Filter City");
    expect(t).toHaveClass("zen-ml-2", "zen-text-zen-muted-fg");
    expect(t.querySelectorAll("svg")).toHaveLength(1);
    expect(trigger("Sort or filter Dept")).toBeInTheDocument();
    await open();
    expect(fixture.componentInstance.calls[0]).toEqual({ column: "city", search: "", offset: 0, limit: 50 });
    expect(document.activeElement).toHaveAttribute("aria-label", "Search City values");
    expect(document.activeElement).toHaveAttribute("placeholder", "Search City");
    const list = document.querySelector('[role="listbox"]')!;
    expect(list).toHaveAttribute("aria-label", "City values");
    // Windowed: a 256px list of 36px rows mounts the visible rows plus overscan, not 120.
    expect(options().length).toBeLessThan(20);
    expect(options()[0]).toHaveTextContent("VALUE 000");
    // Unfiltered means everything is selected.
    expect(options().every((o) => o.getAttribute("aria-selected") === "true")).toBe(true);
    const panel = document.querySelector('[role="dialog"]')!;
    expect(panel).toHaveClass("zen-w-72", "zen-p-2");
    expect(panel).toHaveAttribute("data-align", "start");
  });

  it("multi-select: the first click EXCLUDES (all + exclude); clicking again re-includes; Clear filter emits null", async () => {
    const { fixture } = await render(Host);
    await open();
    await realUser.click(options()[1]);
    expect(fixture.componentInstance.changes.at(-1)).toEqual({ kind: "all", exclude: ["Value 001"] });
    await vi.waitFor(() => expect(options()[1]).toHaveAttribute("aria-selected", "false"));
    expect(trigger("Filter City")).toHaveClass("zen-text-zen-primary");
    await realUser.click(options()[1]);
    expect(fixture.componentInstance.changes.at(-1)).toBeNull();
    fixture.componentInstance.selection.set({ kind: "include", values: ["Value 002"] });
    fixture.detectChanges();
    await vi.waitFor(() => expect(options()[2]).toHaveAttribute("aria-selected", "true"));
    expect(options()[0]).toHaveAttribute("aria-selected", "false");
    await realUser.click(options()[3]);
    expect(fixture.componentInstance.changes.at(-1)).toEqual({ kind: "include", values: ["Value 002", "Value 003"] });
    await realUser.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(fixture.componentInstance.changes.at(-1)).toBeNull();
  });

  it("singleSelect: a click includes exactly that value; the indicators are round", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.single.set(true);
    fixture.detectChanges();
    await open();
    expect(options()[0].querySelector("span")).toHaveClass("zen-rounded-full");
    await realUser.click(options()[4]);
    expect(fixture.componentInstance.changes.at(-1)).toEqual({ kind: "include", values: ["Value 004"] });
  });

  it("search re-asks from page 0, debounced; scrolling fetches the next page", async () => {
    const { fixture } = await render(Host);
    await open();
    await realUser.keyboard("01");
    await vi.waitFor(() => expect(fixture.componentInstance.calls.at(-1)).toMatchObject({ search: "01", offset: 0 }));
    await vi.waitFor(() => expect(options().map((o) => o.textContent!.trim().replace("✓", ""))).toEqual(["VALUE 001", "VALUE 010", "VALUE 011", "VALUE 012", "VALUE 013", "VALUE 014", "VALUE 015", "VALUE 016", "VALUE 017", "VALUE 018", "VALUE 019", "VALUE 101"]));
    await realUser.keyboard("{Backspace}{Backspace}");
    // "0" (one Backspace in) also starts with VALUE 000: wait for the "" reload itself.
    await vi.waitFor(() => expect(fixture.componentInstance.calls.at(-1)).toMatchObject({ search: "", offset: 0 }));
    await vi.waitFor(() => expect(options()[0]).toHaveTextContent("VALUE 000"));
    await vi.waitFor(() => {
      // Asked afresh each try: a search resets the count to 0, which remounts the list.
      const scroller = document.querySelector('[role="dialog"] [role="listbox"]')!.firstElementChild as HTMLElement;
      scroller.scrollTop = 36 * 60;
      scroller.dispatchEvent(new Event("scroll"));
      expect(fixture.componentInstance.calls.some((c) => c.offset === 50)).toBe(true);
    });
    await vi.waitFor(() => expect(options().some((o) => o.textContent!.includes("VALUE 06"))).toBe(true));
  });

  it("a failed load is an error with Try again, not 'No matching values'", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.fail = true;
    await realUser.click(trigger("Filter City"));
    await vi.waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not load values."));
    expect(screen.queryByText("No matching values")).toBeNull();
    fixture.componentInstance.fail = false;
    await realUser.click(screen.getByRole("button", { name: "Try again" }));
    await vi.waitFor(() => expect(options().length).toBeGreaterThan(0));
  });

  it("no hits says so", async () => {
    await render(Host);
    await open();
    await realUser.keyboard("zzz");
    await vi.waitFor(() => expect(screen.getByText("No matching values")).toBeInTheDocument());
  });

  it("(sort) bound: the sort items, a check and trigger arrow for the current direction, the same pick clears", async () => {
    const { fixture } = await render(Host);
    await open("Sort or filter Dept");
    expect(document.activeElement).toHaveAttribute("aria-label", "Search Dept values");
    await realUser.click(screen.getByRole("button", { name: "Sort descending" }));
    expect(fixture.componentInstance.sorts).toEqual(["desc"]);
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    await vi.waitFor(() => expect(trigger("Sort or filter Dept").querySelectorAll("svg")).toHaveLength(2));
    expect(trigger("Sort or filter Dept")).toHaveClass("zen-text-zen-primary");
    await open("Sort or filter Dept");
    const desc = screen.getByRole("button", { name: "Sort descending" });
    expect(desc).toHaveClass("zen-text-zen-primary");
    expect(desc.querySelectorAll("svg")).toHaveLength(2);
    await realUser.click(desc);
    expect(fixture.componentInstance.sorts).toEqual(["desc", null]);
    // Without (sort) there are no sort items.
    await open();
    expect(screen.queryByRole("button", { name: "Sort ascending" })).toBeNull();
  });

  it("Escape closes and returns focus to the trigger; a press on the trigger does not reach a draggable parent", async () => {
    await render(Host);
    let reached = 0;
    document.querySelector("zen-pivot-filter-menu")!.parentElement!.addEventListener("mousedown", () => reached++);
    await open();
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(trigger("Filter City")).toHaveFocus());
    expect(reached).toBe(0);
  });
});

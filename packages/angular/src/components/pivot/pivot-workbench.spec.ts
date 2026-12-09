import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { PivotField, PivotLayout } from "@algorisys/zen-ui-core/pivot";
import { PivotWorkbench } from "./pivot-workbench";

const FIELDS: PivotField[] = [
  { key: "country", label: "Country", type: "dimension" },
  { key: "city", label: "City", type: "dimension" },
  { key: "dept", label: "Department", type: "dimension" },
  { key: "salary", label: "Salary", type: "measure" },
];

@Component({
  imports: [PivotWorkbench],
  template: `
    <div style="width: 900px; height: 700px">
      <zen-pivot-workbench
        [fields]="fields"
        [initialLayout]="initial"
        [totalRows]="1234"
        [totalCols]="5"
        [loadMembers]="loadMembers"
        (layoutApply)="applied.push($event)"
        class="zen-shadow-sm"
      >
        <p id="the-grid">grid</p>
      </zen-pivot-workbench>
    </div>
  `,
})
class Host {
  fields = FIELDS;
  initial: PivotLayout | undefined = undefined;
  applied: PivotLayout[] = [];
  loadMembers = async () => ({ values: ["France", "Germany"], hasMore: false, total: 2 });
}

@Component({
  imports: [PivotWorkbench],
  template: `<zen-pivot-workbench [fields]="fields" [initialLayout]="initial" (clearFilters)="cleared.set(cleared() + 1)" />`,
})
class ClearHost {
  fields = FIELDS;
  cleared = signal(0);
  initial: PivotLayout = { rows: ["country"], columns: [], values: [{ id: "salary", aggregation: "sum" }], filters: { city: { kind: "include", values: ["Paris"] } } };
}

/** Each zone's chips, by the chips' accessible names (check-pivot-ui reads them the same way). */
const zones = () => {
  const out: Record<string, string[]> = {};
  for (const zone of document.querySelectorAll("zen-pivot-drop-zone")) {
    const title = zone.querySelector(".zen-font-semibold")!.textContent!.trim();
    out[title] = [...zone.querySelectorAll('[aria-label^="Move "]')].map((b) => b.getAttribute("aria-label")!.replace("Move ", ""));
  }
  return out;
};
const live = () => document.querySelector('[aria-live="polite"]')!;
const move = async (field: string, to: string) => {
  await realUser.click(screen.getByRole("button", { name: `Move ${field}` }));
  await vi.waitFor(() => expect(screen.getByRole("menuitem", { name: to })).toBeInTheDocument());
  await realUser.click(screen.getByRole("menuitem", { name: to }));
  await vi.waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
};

/** A pointer drag (detail: 1, or CDK takes the press for a screen reader's): press on the chip, move in steps (past CDK's 5px threshold), release over the target. */
const drag = async (field: string, target: Element, opts: { escape?: boolean } = {}) => {
  const src = document.querySelector(`[data-pivot-chip="${field}"]`)!.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const from = { x: src.left + src.width / 2 + 20, y: src.top + src.height / 2 };
  const end = { x: to.left + 70, y: to.top + 34 };
  const fire = (type: string, x: number, y: number, el: Element | Document = document) =>
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1, detail: 1 }));
  const label = document.querySelector(`[data-pivot-chip="${field}"] .zen-truncate`)!;
  fire("mousedown", from.x, from.y, label);
  for (let i = 1; i <= 12; i++) {
    fire("mousemove", from.x + ((end.x - from.x) * i) / 12, from.y + ((end.y - from.y) * i) / 12);
    await new Promise((r) => requestAnimationFrame(r));
  }
  if (opts.escape) {
    await realUser.keyboard("{Escape}");
  }
  // Entering a zone moves the placeholder, which reflows the zones (they stack
  // in this narrow frame): a hand follows the target; so does the release.
  const now = target.getBoundingClientRect();
  const last = { x: now.left + 70, y: now.top + now.height / 2 };
  fire("mousemove", last.x, last.y);
  await new Promise((r) => requestAnimationFrame(r));
  fire("mouseup", last.x, last.y);
  await new Promise((r) => setTimeout(r, 50));
};
const zone = (title: string) =>
  [...document.querySelectorAll("zen-pivot-drop-zone")].find((z) => z.querySelector(".zen-font-semibold")!.textContent!.trim() === title)!;

describe("PivotWorkbench", () => {
  it("renders the four zones with every field Available; counts; both alerts until a layout is applied", async () => {
    await render(Host);
    const host = document.querySelector("zen-pivot-workbench")!;
    expect(host).toHaveClass("zen-flex", "zen-flex-col", "zen-rounded-zen-md", "zen-shadow-sm");
    expect(zones()).toEqual({ "Available Fields": ["Country", "City", "Department", "Salary"], Values: [], Rows: [], Columns: [] });
    expect(host).toHaveTextContent("1,234 rows · 5 cols");
    expect(screen.getByText("Value field required")).toBeInTheDocument();
    expect(screen.getByText("Dimension required")).toBeInTheDocument();
    expect(document.getElementById("the-grid")).toBeNull();
    expect(live()).toHaveClass("zen-sr-only");
    expect(live()).toHaveAttribute("aria-atomic", "true");
    // Every chip is a CDK drag item labelled for the check scripts.
    expect(document.querySelectorAll("[data-pivot-chip]")).toHaveLength(4);
  });

  it("the keyboard path: the ⋮ menu moves fields (a second into a populated zone too), announced; a field is in one zone", async () => {
    await render(Host);
    await move("Country", "Rows");
    expect(live()).toHaveTextContent("Country moved to Rows.");
    await move("City", "Rows");
    await move("Salary", "Values");
    expect(zones()).toEqual({ "Available Fields": ["Department"], Values: ["Salary"], Rows: ["Country", "City"], Columns: [] });
    await move("Country", "Columns");
    expect(zones()["Rows"]).toEqual(["City"]);
    expect(zones()["Columns"]).toEqual(["Country"]);
    await move("Country", "Remove from layout");
    expect(live()).toHaveTextContent("Country removed from the layout.");
    expect(zones()["Available Fields"]).toEqual(["Country", "Department"]);
    // Ten real clicks: on a loaded machine single clicks took 3-4 s each and
    // the default 15 s budget ran out mid-test. Nothing here asserts a duration.
  }, 30_000);

  it("the remove button returns a field to Available; the aggregation select edits the draft", async () => {
    const { fixture } = await render(Host);
    await move("Salary", "Values");
    await move("Country", "Rows");
    await realUser.selectOptions(document.querySelector<HTMLSelectElement>("#agg-salary")!, "max");
    await realUser.click(screen.getByRole("button", { name: "View Data" }));
    expect(fixture.componentInstance.applied.at(-1)!.values).toEqual([{ id: "salary", aggregation: "max" }]);
    await realUser.click(screen.getByRole("button", { name: "Remove Country from Rows" }));
    expect(zones()["Rows"]).toEqual([]);
    expect(live()).toHaveTextContent("Country removed from the layout.");
  });

  it("View Data applies the DRAFT: alerts give way to the projected grid; later drags do not touch the applied layout", async () => {
    const { fixture } = await render(Host);
    await move("Country", "Rows");
    await move("Salary", "Values");
    expect(fixture.componentInstance.applied).toEqual([]);
    await realUser.click(screen.getByRole("button", { name: "View Data" }));
    expect(fixture.componentInstance.applied).toEqual([{ rows: ["country"], columns: [], values: [{ id: "salary", aggregation: "sum" }], filters: {} }]);
    await vi.waitFor(() => expect(document.getElementById("the-grid")).not.toBeNull());
    expect(screen.queryByText("Value field required")).toBeNull();
    await move("Country", "Remove from layout");
    expect(fixture.componentInstance.applied).toHaveLength(1);
    expect(document.getElementById("the-grid")).not.toBeNull();
  });

  it("a filter on a chip edits the draft; Clear filters clears them (or calls (clearFilters) when bound)", async () => {
    const { fixture } = await render(Host);
    await move("Country", "Rows");
    await realUser.click(screen.getByRole("button", { name: "Filter Country" }));
    await vi.waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(2));
    await realUser.click(document.querySelectorAll<HTMLElement>('[role="option"]')[1]);
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument());
    expect(document.querySelector('[data-pivot-chip="Country"]')).toHaveTextContent("Country: All except 1");
    await realUser.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "View Data" }));
    expect(fixture.componentInstance.applied.at(-1)!.filters).toEqual({});
  });

  it("(clearFilters) bound replaces the built-in clear; initialLayout seeds draft and applied", async () => {
    const { fixture } = await render(ClearHost);
    expect(zones()["Rows"]).toEqual(["Country"]);
    expect(screen.queryByText("Value field required")).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(fixture.componentInstance.cleared()).toBe(1);
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument();
  });

  it("the pointer path: dragging a chip into an empty zone, then a second into the populated one", async () => {
    await render(Host);
    await drag("Department", zone("Columns"));
    await vi.waitFor(() => expect(zones()["Columns"]).toEqual(["Department"]));
    expect(live()).toHaveTextContent("Department moved to Columns.");
    await drag("Country", zone("Columns"));
    await vi.waitFor(() => expect(zones()["Columns"]).toHaveLength(2));
    expect(zones()["Columns"]).toContain("Country");
    expect(zones()["Available Fields"]).toEqual(["City", "Salary"]);
  });

  it("Escape mid-drag cancels: nothing moves, and it says so", async () => {
    await render(Host);
    const before = zones();
    await drag("City", zone("Rows"), { escape: true });
    await vi.waitFor(() => expect(live()).toHaveTextContent("Move cancelled."));
    expect(zones()).toEqual(before);
  });

  it("a release outside every zone moves nothing", async () => {
    await render(Host);
    const before = zones();
    await drag("City", document.querySelector("#the-grid")?.parentElement ?? document.querySelector("zen-pivot-workbench > div:last-child")!);
    expect(zones()).toEqual(before);
    expect(live().textContent!.trim()).toBe("");
  });
});

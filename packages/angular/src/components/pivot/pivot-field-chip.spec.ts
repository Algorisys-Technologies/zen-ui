import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type {
  PivotAggregation,
  PivotField,
  PivotFilterSelection,
  PivotMembersRequest,
  PivotZone,
} from "@algorisys/zen-ui-core/pivot";
import { PivotFieldChip } from "./pivot-field-chip";
import { PivotDropZone } from "./pivot-drop-zone";

const FIELDS: PivotField[] = [
  { key: "country", label: "Country", type: "dimension" },
  { key: "salary", label: "Salary", type: "measure" },
];

@Component({
  imports: [PivotFieldChip],
  template: `
    <zen-pivot-field-chip
      id="wired"
      fieldKey="country"
      [fields]="fields"
      [zone]="zone()"
      [selection]="selection()"
      [filters]="filters"
      [loadMembers]="loadMembers"
      (moveToZone)="moves.push($event)"
      (remove)="removed = removed + 1"
      (selectionChange)="selections.push($event)"
    />
    <zen-pivot-field-chip
      id="measure"
      fieldKey="salary"
      [fields]="fields"
      zone="values"
      [aggregation]="aggregation()"
      [loadMembers]="loadMembers"
      (aggregationChange)="aggregation.set($event)"
      (selectionChange)="selections.push($event)"
    />
    <zen-pivot-field-chip id="bare" fieldKey="salary" [fields]="fields" zone="rows" />
  `,
})
class Host {
  fields = FIELDS;
  zone = signal<PivotZone>("rows");
  selection = signal<PivotFilterSelection | undefined>(undefined);
  aggregation = signal<PivotAggregation | undefined>(undefined);
  filters = { country: { kind: "include", values: ["X"] }, city: { kind: "include", values: ["Paris"] } } as Record<string, PivotFilterSelection>;
  moves: PivotZone[] = [];
  removed = 0;
  selections: (PivotFilterSelection | null)[] = [];
  requests: PivotMembersRequest[] = [];
  loadMembers = async (req: PivotMembersRequest) => {
    this.requests.push(req);
    return { values: ["France", "Germany"], hasMore: false, total: 2 };
  };
}

const chip = (id: string) => document.getElementById(id)!;

describe("PivotFieldChip", () => {
  it("draws each control only when its output is bound, as React does for its callbacks", async () => {
    await render(Host);
    const wired = chip("wired");
    expect(wired.querySelector('button[aria-label="Move Country"]')).not.toBeNull();
    expect(wired.querySelector('button[aria-label="Filter Country"]')).not.toBeNull();
    expect(wired.querySelector('button[aria-label="Remove Country from Rows"]')).not.toBeNull();
    expect(wired.querySelector("select")).toBeNull();
    const bare = chip("bare");
    expect(bare.querySelectorAll("button")).toHaveLength(0);
    expect(bare.querySelectorAll("svg")).toHaveLength(2);
    // A measure in Values: an aggregation select (labelled), no filter (values are not filtered).
    const measure = chip("measure");
    const select = measure.querySelector("select")!;
    expect(select).toHaveAttribute("id", "agg-salary");
    expect(measure.querySelector('label[for="agg-salary"]')).toHaveTextContent("Aggregation for Salary");
    expect(select.value).toBe("sum");
    expect([...select.options].map((o) => o.value)).toEqual(["sum", "count", "avg", "min", "max"]);
    expect(measure.querySelector('button[aria-label^="Filter"]')).toBeNull();
    // Badge: rows/values stretch, the icon says the zone.
    expect(wired.querySelector("[zenBadge]")).toHaveClass("zen-w-full", "zen-h-7", "zen-cursor-grab");
  });

  it("the ⋮ menu offers every zone but its own, then Remove from layout; picking one emits moveToZone", async () => {
    const { fixture } = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Move Country" }));
    await vi.waitFor(() => expect(screen.getAllByRole("menuitem").map((i) => i.textContent!.trim())).toEqual(["Columns", "Values", "Remove from layout"]));
    expect(screen.getByRole("menu")).toHaveTextContent("Move Country to");
    await realUser.click(screen.getByRole("menuitem", { name: "Values" }));
    expect(fixture.componentInstance.moves).toEqual(["values"]);
    fixture.componentInstance.zone.set("available");
    fixture.detectChanges();
    await realUser.click(screen.getByRole("button", { name: "Move Country" }));
    await vi.waitFor(() => expect(screen.getAllByRole("menuitem").map((i) => i.textContent!.trim())).toEqual(["Rows", "Columns", "Values"]));
    await realUser.keyboard("{Escape}");
    // In Available there is no remove button.
    expect(chip("wired").querySelector('button[aria-label^="Remove"]')).toBeNull();
  });

  it("remove emits once and does not start a drag on the wrapper", async () => {
    const { fixture } = await render(Host);
    let pressed = 0;
    chip("wired").parentElement!.addEventListener("mousedown", () => pressed++);
    await realUser.click(screen.getByRole("button", { name: "Remove Country from Rows" }));
    expect(fixture.componentInstance.removed).toBe(1);
    expect(pressed).toBe(0);
  });

  it("aggregation change emits the new aggregation", async () => {
    const { fixture } = await render(Host);
    await realUser.selectOptions(chip("measure").querySelector("select")!, "avg");
    expect(fixture.componentInstance.aggregation()).toBe("avg");
  });

  it("the filter asks loadMembers with every OTHER field's filter; an active filter is summarised, italic, primary", async () => {
    const { fixture } = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Filter Country" }));
    await vi.waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(2));
    expect(fixture.componentInstance.requests[0]).toEqual({
      fieldKey: "country",
      search: undefined,
      offset: 0,
      limit: 50,
      filters: { city: { kind: "include", values: ["Paris"] } },
    });
    await realUser.click(document.querySelectorAll<HTMLElement>('[role="option"]')[0]);
    expect(fixture.componentInstance.selections.at(-1)).toEqual({ kind: "all", exclude: ["France"] });
    fixture.componentInstance.selection.set({ kind: "include", values: ["France"] });
    fixture.detectChanges();
    const label = chip("wired").querySelector(".zen-truncate")!;
    expect(label.textContent).toBe("Country: France");
    expect(label).toHaveClass("zen-italic");
    expect(chip("wired").querySelector("[zenBadge]")).toHaveClass("zen-border-zen-primary");
  });
});

@Component({
  imports: [PivotDropZone],
  template: `
    <zen-pivot-drop-zone id="rows" title="Rows" icon="file" [isEmpty]="empty()" class="zen-w-40">
      <span>chip</span>
    </zen-pivot-drop-zone>
    <zen-pivot-drop-zone id="available" title="Available" horizontal hideTitle />
  `,
})
class ZoneHost {
  empty = signal(true);
}

describe("PivotDropZone", () => {
  it("a titled bin; Drop fields here while empty; id and title are not HTML attributes", async () => {
    const { fixture } = await render(ZoneHost);
    const [rows, available] = [...document.querySelectorAll("zen-pivot-drop-zone")];
    expect(rows).not.toHaveAttribute("id");
    expect(rows).not.toHaveAttribute("title");
    expect(rows).toHaveClass("zen-border", "zen-bg-zen-muted", "zen-w-40");
    expect(rows.querySelector(".zen-font-semibold")).toHaveTextContent("Rows");
    expect(rows.querySelector(".zen-font-semibold svg")).not.toBeNull();
    expect(rows.querySelector("[data-pivot-zone-items]")).toHaveClass("zen-flex-col");
    expect(rows).toHaveTextContent("Drop fields here");
    fixture.componentInstance.empty.set(false);
    fixture.detectChanges();
    expect(rows).not.toHaveTextContent("Drop fields here");
    expect(available.querySelector(".zen-font-semibold")).toBeNull();
    expect(available.querySelector("[data-pivot-zone-items]")).toHaveClass("zen-flex-row", "zen-flex-wrap");
  });
});

import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ViewSettingsDialog, type ViewSettingsFilterGroup, type ViewSettingsItem, type ViewSettingsValue } from "./view-settings-dialog";

const SORT: ViewSettingsItem[] = [
  { id: "name", label: "Name" },
  { id: "amount", label: "Amount", description: "Net value in EUR" },
];
const GROUP: ViewSettingsItem[] = [{ id: "status", label: "Status" }];
const FILTERS: ViewSettingsFilterGroup[] = [
  { id: "status", label: "Status", items: [{ id: "active", label: "Active" }, { id: "hold", label: "On hold" }] },
  { id: "country", label: "Country", multiple: false, items: [{ id: "de", label: "Germany" }, { id: "no", label: "Norway" }] },
];

@Component({
  imports: [ViewSettingsDialog],
  template: `
    <button (click)="open.set(true)">open</button>
    <zen-view-settings-dialog
      [(open)]="open"
      [title]="title"
      [sortItems]="sort"
      [groupItems]="group"
      [filterGroups]="filters"
      [value]="value()"
      (confirm)="value.set($event); results.push($event)"
    />
  `,
})
class Host {
  open = signal(false);
  title: string | undefined = undefined;
  sort: ViewSettingsItem[] | undefined = SORT;
  group: ViewSettingsItem[] | undefined = GROUP;
  filters: ViewSettingsFilterGroup[] | undefined = FILTERS;
  value = signal<ViewSettingsValue>({});
  results: ViewSettingsValue[] = [];
}

const dialog = () => screen.getByRole("dialog");
const openIt = () => realUser.click(screen.getByRole("button", { name: "open" }));

describe("ViewSettingsDialog", () => {
  it("one tab per section passed, the localised title; sort picks, re-picking clears; Descending waits for a field", async () => {
    const { fixture } = await render(Host);
    await openIt();
    expect(screen.getByRole("dialog", { name: "View settings" })).toBeInTheDocument();
    expect(within(dialog()).getAllByRole("tab").map((t) => t.textContent!.trim())).toEqual(["Sort", "Group", "Filter"]);
    const desc = within(dialog()).getByRole("switch");
    expect(desc).toBeDisabled();
    expect(desc.closest("label")).toHaveClass("zen-opacity-50");
    await realUser.click(within(dialog()).getByRole("button", { name: /Amount/ }));
    expect(within(dialog()).getByRole("button", { name: /Amount/ })).toHaveAttribute("aria-current", "true");
    await realUser.click(within(dialog()).getByRole("button", { name: /Name/ }));
    await realUser.click(within(dialog()).getByRole("button", { name: /Name/ }));
    expect(within(dialog()).getByRole("button", { name: /Name/ })).not.toHaveAttribute("aria-current");
    await realUser.click(within(dialog()).getByRole("button", { name: /Amount/ }));
    expect(desc).toBeEnabled();
    await realUser.click(desc);
    await realUser.click(within(dialog()).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.results).toEqual([
      { sortBy: "amount", sortDescending: true, groupBy: null, groupDescending: false, filters: {} },
    ]);
  });

  it("filters: multi groups tick, single groups replace; the Filter tab counts them; Reset needs OK; Cancel restores", async () => {
    const { fixture } = await render(Host);
    await openIt();
    await realUser.click(within(dialog()).getByRole("tab", { name: "Filter" }));
    await realUser.click(within(dialog()).getByRole("checkbox", { name: /Active/ }));
    await realUser.click(within(dialog()).getByRole("checkbox", { name: /On hold/ }));
    // A single-select group draws picker rows, not checkboxes.
    await realUser.click(within(dialog()).getByRole("button", { name: /Germany/ }));
    await realUser.click(within(dialog()).getByRole("button", { name: /Norway/ }));
    expect(within(dialog()).getByRole("button", { name: /Germany/ })).not.toHaveAttribute("aria-current");
    expect(within(dialog()).getByRole("tab", { name: /Filter/ })).toHaveTextContent("3");
    await realUser.click(within(dialog()).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.results[0].filters).toEqual({ status: ["active", "hold"], country: ["no"] });
    await openIt();
    await realUser.click(within(dialog()).getByRole("button", { name: "Reset" }));
    expect(within(dialog()).queryByRole("tab", { name: /Filter/ })).not.toHaveTextContent("3");
    await realUser.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.results).toHaveLength(1);
    await openIt();
    expect(within(dialog()).getByRole("tab", { name: /Filter/ })).toHaveTextContent("3");
    // Twelve real clicks: on a loaded machine single clicks took 2-5 s each and
    // the default 15 s budget ran out mid-test. Nothing here asserts a duration.
  }, 30_000);

  it("one section: no tab strip, the pane fills the dialog", async () => {
    await render(Host, { componentProperties: { title: "Sort", group: undefined, filters: undefined } });
    await openIt();
    expect(screen.getByRole("dialog", { name: "Sort" })).toBeInTheDocument();
    expect(within(dialog()).queryByRole("tablist")).toBeNull();
    expect(within(dialog()).getByRole("button", { name: /Amount/ })).toBeInTheDocument();
  });
});

import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ValueHelp, type ValueHelpCondition, type ValueHelpResult } from "./value-help";
import type { SelectDialogItem } from "../select-dialog/select-dialog";

const SUPPLIERS: SelectDialogItem[] = [
  { id: "s1", label: "Nordwind Logistik", description: "Oslo, Norway" },
  { id: "s2", label: "Alpine Components", description: "Innsbruck, Austria" },
  { id: "s3", label: "Baltic Steel", description: "Gdansk, Poland" },
];

@Component({
  imports: [ValueHelp],
  template: `
    <button (click)="open.set(true)">open</button>
    <zen-value-help
      [(open)]="open"
      title="Supplier value help"
      description="Pick suppliers, or describe them with rules."
      [items]="items"
      [multiple]="multiple"
      [selectedIds]="ids()"
      [conditions]="conditions()"
      (confirm)="results.push($event); ids.set($event.ids); conditions.set($event.conditions)"
    />
  `,
})
class Host {
  open = signal(false);
  items = SUPPLIERS;
  multiple = false;
  ids = signal<string[]>([]);
  conditions = signal<ValueHelpCondition[]>([]);
  results: ValueHelpResult[] = [];
}

const dialog = () => screen.getByRole("dialog");
const tab = (name: RegExp) => within(dialog()).getByRole("tab", { name });
const openIt = () => realUser.click(screen.getByRole("button", { name: "open" }));

describe("ValueHelp", () => {
  it("a dialog with Select and Conditions tabs; picking a row does not commit, OK does", async () => {
    const { fixture } = await render(Host);
    await openIt();
    expect(screen.getByRole("dialog", { name: "Supplier value help" })).toHaveAccessibleDescription(
      "Pick suppliers, or describe them with rules.",
    );
    expect(tab(/Select from list/)).toHaveAttribute("aria-selected", "true");
    expect(tab(/Define conditions/)).toBeInTheDocument();
    expect(dialog()).toHaveClass("zen-max-w-2xl", "zen-p-0");
    await realUser.click(within(dialog()).getByRole("button", { name: /Baltic Steel/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(within(dialog()).getByRole("button", { name: /Baltic Steel/ })).toHaveAttribute("aria-current", "true");
    await realUser.click(within(dialog()).getByRole("button", { name: /Alpine/ }));
    await realUser.click(within(dialog()).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.results).toEqual([{ ids: ["s2"], conditions: [] }]);
  });

  it("conditions: add, exclude, operator, BT's second value, remove; blank rules dropped; the tab counts them", async () => {
    const { fixture } = await render(Host);
    await openIt();
    await realUser.click(tab(/Define conditions/));
    expect(within(dialog()).getByText("No conditions yet.")).toBeInTheDocument();
    const add = within(dialog()).getByRole("button", { name: "Add condition" });
    await realUser.click(add);
    await realUser.click(add);
    await realUser.click(add);
    expect(tab(/Define conditions/)).toHaveTextContent("3");
    const values = () => within(dialog()).getAllByRole("textbox", { name: "Value" });
    await realUser.type(values()[0], "Nord");
    await realUser.click(within(dialog()).getByRole("checkbox", { name: "Exclude condition vh-0" }));
    // Second rule: between 10 and 20.
    const ops = within(dialog()).getAllByRole("combobox", { name: "Operator" });
    expect(ops[1]).toHaveTextContent("equals");
    await realUser.click(ops[1]);
    await realUser.click(await screen.findByRole("option", { name: "between" }));
    await realUser.type(values()[1], "10");
    expect(within(dialog()).getByRole("textbox", { name: "To value" })).toBeInTheDocument();
    await realUser.type(within(dialog()).getByRole("textbox", { name: "To value" }), "20");
    // Third rule stays blank; remove nothing yet, then remove it and add a fresh one (new id).
    await realUser.click(within(dialog()).getAllByRole("button", { name: "Remove condition" })[2]);
    await realUser.click(add);
    expect(within(dialog()).getByRole("checkbox", { name: "Exclude condition vh-3" })).toBeInTheDocument();
    await realUser.click(within(dialog()).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.results[0].conditions).toEqual([
      { id: "vh-0", exclude: true, operator: "EQ", value: "Nord" },
      { id: "vh-1", exclude: false, operator: "BT", value: "10", valueTo: "20" },
    ]);
    // Thirteen real clicks and keystrokes: on a loaded machine single clicks
    // took up to 3 s and the default 15 s budget ran out mid-test. Nothing
    // here asserts a duration.
  }, 30_000);

  it("seeds on open; Cancel throws the draft away; multiple returns ids in list order", async () => {
    const { fixture } = await render(Host, { componentProperties: { multiple: true } });
    fixture.componentInstance.ids.set(["s3"]);
    fixture.componentInstance.conditions.set([{ id: "seed-1", exclude: false, operator: "StartsWith", value: "Nord" }]);
    await openIt();
    expect(within(dialog()).getByRole("checkbox", { name: /Baltic/ })).toBeChecked();
    expect(tab(/Define conditions/)).toHaveTextContent("1");
    await realUser.click(within(dialog()).getByRole("checkbox", { name: /Nordwind/ }));
    await realUser.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await openIt();
    expect(within(dialog()).getByRole("checkbox", { name: /Nordwind/ })).not.toBeChecked();
    await realUser.click(within(dialog()).getByRole("checkbox", { name: /Nordwind/ }));
    await realUser.click(within(dialog()).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.results).toEqual([
      { ids: ["s1", "s3"], conditions: [{ id: "seed-1", exclude: false, operator: "StartsWith", value: "Nord" }] },
    ]);
  });

  it("search filters the Select tab", async () => {
    await render(Host);
    await openIt();
    await realUser.type(within(dialog()).getByRole("textbox", { name: "Search" }), "gdansk");
    expect(within(dialog()).getAllByRole("listitem")).toHaveLength(1);
  });
});

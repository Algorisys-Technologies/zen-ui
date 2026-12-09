import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { FilterBuilder, type FilterField, type FilterGroup } from "./filter-builder";

const FIELDS: FilterField[] = [
  { id: "no", label: "Invoice", type: "text" },
  {
    id: "status",
    label: "Status",
    type: "enum",
    options: [
      { value: "draft", label: "Draft" },
      { value: "overdue", label: "Overdue" },
      { value: "paid", label: "Paid" },
    ],
  },
  { id: "amount", label: "Amount", type: "number" },
  { id: "due", label: "Due", type: "date" },
  { id: "gst", label: "GST invoice", type: "boolean" },
];

const REVIEW: FilterGroup = {
  kind: "group",
  id: "root",
  join: "and",
  children: [
    { kind: "condition", id: "c1", field: "status", op: "in", value: ["overdue"] },
    {
      kind: "group",
      id: "g1",
      join: "or",
      children: [{ kind: "condition", id: "c3", field: "amount", op: "gt", value: 100000 }],
    },
  ],
};

@Component({
  imports: [FilterBuilder],
  template: `<zen-filter-builder [fields]="fields" [(value)]="filter" (valueChange)="changes.push($event)" [maxDepth]="maxDepth" aria-label="Invoice filter" />`,
})
class Controlled {
  fields = FIELDS;
  filter = signal<FilterGroup>(REVIEW);
  maxDepth = 3;
  changes: FilterGroup[] = [];
}

@Component({
  imports: [FilterBuilder],
  template: `<zen-filter-builder [fields]="fields" [defaultValue]="seed" (valueChange)="changes.push($event)" />`,
})
class Uncontrolled {
  fields = FIELDS;
  seed: FilterGroup = {
    kind: "group",
    id: "r",
    join: "and",
    children: [{ kind: "condition", id: "t1", field: "no", op: "contains", value: "SI" }],
  };
  changes: FilterGroup[] = [];
}

@Component({
  imports: [FilterBuilder, ReactiveFormsModule],
  template: `<zen-filter-builder [fields]="fields" [formControl]="ctrl" />`,
})
class Reactive {
  fields = FIELDS;
  ctrl = new FormControl<FilterGroup>(REVIEW, { nonNullable: true });
}

const summary = () => document.querySelector("[data-filter-summary]")!;
const root = () => screen.getByRole("group", { name: "Invoice filter" });

let ng0: string[] = [];
const origError = console.error;
beforeEach(() => {
  ng0 = [];
  console.error = (...args: unknown[]) => {
    const text = args.map(String).join(" ");
    if (text.includes("NG0")) ng0.push(text);
    origError(...args);
  };
});
afterEach(() => {
  console.error = origError;
  expect(ng0).toEqual([]);
});

describe("FilterBuilder", () => {
  it("renders the tree as React does: named groups, numbered rows, Match, and the summary in words", async () => {
    await render(Controlled);
    expect(root()).toHaveAttribute("data-filter-group", "root");
    const nested = screen.getByRole("group", { name: "Group: any of these" });
    expect(nested).toHaveAttribute("data-filter-group", "g1");
    expect(nested).toHaveClass("zen-rounded-zen-md", "zen-border", "zen-bg-zen-muted", "zen-p-3");
    expect(root()).not.toHaveClass("zen-border");
    // The label names the Match select; the conditions are numbered in reading order.
    expect(screen.getAllByRole("combobox", { name: "Match" })).toHaveLength(2);
    expect(screen.getAllByRole("combobox", { name: "Match" })[0]).toHaveTextContent("All of");
    expect(screen.getByRole("combobox", { name: "Condition 1, field" })).toHaveTextContent("Status");
    expect(screen.getByRole("combobox", { name: "Condition 1, operator" })).toHaveTextContent("is one of");
    expect(screen.getByRole("combobox", { name: "Condition 2, field" })).toHaveTextContent("Amount");
    expect(screen.getByRole("combobox", { name: "Condition 2, operator" })).toHaveTextContent(">");
    expect(screen.getByRole("spinbutton", { name: "Condition 2, value" })).toHaveValue(100000);
    expect(screen.getByRole("button", { name: "Remove condition 2" })).toHaveAttribute("title", "Remove condition");
    expect(screen.getByRole("button", { name: "Remove group" })).toBeInTheDocument();
    expect(summary()).toHaveTextContent("Shows: Status is Overdue and Amount > 100000");
    expect(summary()).toHaveAttribute("aria-live", "polite");
  });

  it("Condition adds a row with the first field and focuses its field select; one emit per edit", async () => {
    const { fixture } = await render(Controlled);
    const host = fixture.componentInstance;
    await realUser.click(within(root()).getAllByRole("button", { name: "Condition" }).at(-1)!);
    await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Condition 3, field" })).toHaveFocus());
    expect(screen.getByRole("combobox", { name: "Condition 3, field" })).toHaveTextContent("Invoice");
    expect(screen.getByRole("combobox", { name: "Condition 3, operator" })).toHaveTextContent("contains");
    expect(host.changes).toHaveLength(1);
    expect(host.filter().children).toHaveLength(3);
    // The new row sits after the nested group, in the root.
    expect(host.filter().children[2]).toMatchObject({ kind: "condition", field: "no", op: "contains", value: null });
  });

  it("changing the field changes its operators and its editor; typing a value reaches the summary", async () => {
    const { fixture } = await render(Controlled);
    const host = fixture.componentInstance;
    const field = screen.getByRole("combobox", { name: "Condition 1, field" });
    await realUser.click(field);
    await realUser.click(screen.getByRole("option", { name: "Invoice" }));
    await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Condition 1, operator" })).toHaveTextContent("contains"));
    const text = screen.getByRole("textbox", { name: "Condition 1, value" });
    await realUser.type(text, "0105");
    await vi.waitFor(() => expect(summary()).toHaveTextContent("Shows: Invoice contains “0105” and Amount > 100000"));
    expect(text).toHaveFocus();
    // The row was not re-created by the edits (focus kept, same node).
    expect(screen.getByRole("textbox", { name: "Condition 1, value" })).toBe(text);
    expect(host.changes.at(-1)!.children[0]).toMatchObject({ field: "no", op: "contains", value: "0105" });

    // The operator menu offers the field type's operators, date words for dates.
    await realUser.click(screen.getByRole("combobox", { name: "Condition 1, field" }));
    await realUser.click(screen.getByRole("option", { name: "Due" }));
    await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Condition 1, operator" })).toHaveTextContent("is on"));
    await realUser.click(screen.getByRole("combobox", { name: "Condition 1, operator" }));
    expect(screen.getAllByRole("option").map((o) => o.textContent!.trim())).toEqual([
      "is on",
      "is not on",
      "is after",
      "is on or after",
      "is before",
      "is on or before",
      "is between",
      "is empty",
      "is not empty",
    ]);
    await realUser.click(screen.getByRole("option", { name: "is between" }));
    // Between: two editors, each labelled for assistive tech, "and" between them hidden.
    await vi.waitFor(() => expect(screen.getByRole("textbox", { name: "Condition 1, from" })).toBeInTheDocument());
    expect(screen.getByRole("textbox", { name: "Condition 1, to" })).toBeInTheDocument();
  });

  it("an operator with no value draws no editor; a yes/no field offers only is yes / is no", async () => {
    const { fixture } = await render(Controlled);
    await realUser.click(screen.getByRole("combobox", { name: "Condition 2, field" }));
    await realUser.click(screen.getByRole("option", { name: "GST invoice" }));
    await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Condition 2, operator" })).toHaveTextContent("is yes"));
    const row = document.querySelector('[data-filter-condition="c3"]')!;
    expect(within(row as HTMLElement).queryByRole("spinbutton")).toBeNull();
    expect(within(row as HTMLElement).queryByRole("textbox")).toBeNull();
    expect(summary()).toHaveTextContent("Shows: Status is Overdue and GST invoice is yes");
    expect(fixture.componentInstance.changes).toHaveLength(1);
  });

  it("Match covers all four meanings, and the nested group's name follows it", async () => {
    const { fixture } = await render(Controlled);
    const host = fixture.componentInstance;
    await realUser.click(screen.getAllByRole("combobox", { name: "Match" })[1]);
    expect(screen.getAllByRole("option").map((o) => o.textContent!.trim())).toEqual(["All of", "Any of", "None of", "Not all of"]);
    await realUser.click(screen.getByRole("option", { name: "None of" }));
    await vi.waitFor(() => expect(screen.getByRole("group", { name: "Group: none of these" })).toBeInTheDocument());
    expect(host.filter().children[1]).toMatchObject({ join: "or", not: true });
    expect(summary()).toHaveTextContent("Status is Overdue and not (Amount > 100000)");
  });

  it("removing a row focuses the next row, else the previous, else the group's Condition button", async () => {
    await render(Controlled);
    await realUser.click(screen.getByRole("button", { name: "Remove condition 1" }));
    // The next sibling is the nested group: its Match select.
    await vi.waitFor(() => expect(screen.getAllByRole("combobox", { name: "Match" })[1]).toHaveFocus());
    await realUser.click(screen.getByRole("button", { name: "Remove condition 1" }));
    // The group's last row: its own Condition button.
    const group = screen.getByRole("group", { name: "Group: any of these" });
    await vi.waitFor(() => expect(within(group).getByRole("button", { name: "Condition" })).toHaveFocus());
    expect(within(group).getByText("An empty group filters nothing.")).toBeInTheDocument();
    await realUser.click(screen.getByRole("button", { name: "Remove group" }));
    await vi.waitFor(() => expect(within(root()).getByRole("button", { name: "Condition" })).toHaveFocus());
    expect(screen.getByText("No conditions: every row matches.")).toBeInTheDocument();
    expect(summary()).toHaveTextContent("Shows: every row (no condition is finished yet)");
  });

  it("removing a middle row focuses the row after it, not the one before", async () => {
    const three: FilterGroup = {
      kind: "group",
      id: "r3",
      join: "and",
      children: ["a", "b", "c"].map((id) => ({ kind: "condition" as const, id, field: "no", op: "contains" as const, value: id })),
    };
    await render(Controlled, { componentProperties: { filter: signal(three) } });
    await realUser.click(screen.getByRole("button", { name: "Remove condition 2" }));
    const second = screen.getByRole("combobox", { name: "Condition 2, field" });
    await vi.waitFor(() => expect(second).toHaveFocus());
    expect(second.closest("[data-filter-condition]")).toHaveAttribute("data-filter-condition", "c");
  });

  it("the keyboard alone builds a group: Tab to Group, Enter, then the new row's field has focus", async () => {
    const { fixture } = await render(Controlled);
    const addGroup = within(root()).getAllByRole("button", { name: "Group" }).at(-1)!;
    addGroup.focus();
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Condition 3, field" })).toHaveFocus());
    expect(screen.getAllByRole("group", { name: "Group: all of these" })).toHaveLength(1);
    expect(fixture.componentInstance.filter().children[2]).toMatchObject({ kind: "group", join: "and" });
    // Arrow keys open the field select from the keyboard.
    await realUser.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(screen.getByRole("listbox")).toBeInTheDocument());
    await realUser.keyboard("{Escape}");
  });

  it("maxDepth: no Group button where another level would exceed it", async () => {
    await render(Controlled, { componentProperties: { maxDepth: 2 } });
    expect(within(root()).getAllByRole("button", { name: "Group" })).toHaveLength(1);
    const nested = screen.getByRole("group", { name: "Group: any of these" });
    expect(within(nested).queryByRole("button", { name: "Group" })).toBeNull();
  });

  it("defaultValue seeds without emitting; clearing the seeded value emits once", async () => {
    const { fixture } = await render(Uncontrolled);
    const host = fixture.componentInstance;
    expect(host.changes).toEqual([]);
    expect(summary()).toHaveTextContent("Shows: Invoice contains “SI”");
    expect(screen.getByRole("group", { name: "Filter" })).toBeInTheDocument();
    await realUser.click(screen.getByRole("button", { name: "Remove condition 1" }));
    await vi.waitFor(() => expect(host.changes).toHaveLength(1));
    expect(host.changes[0].children).toEqual([]);
  });

  it("is a form control: a FormControl holds the filter and sees each edit", async () => {
    const { fixture } = await render(Reactive);
    const ctrl = fixture.componentInstance.ctrl;
    expect(summary()).toHaveTextContent("Status is Overdue");
    await realUser.click(screen.getByRole("button", { name: "Remove condition 1" }));
    await vi.waitFor(() => expect(ctrl.value.children).toHaveLength(1));
    expect(ctrl.touched).toBe(true);
    ctrl.setValue({ kind: "group", id: "x", join: "or", children: [] });
    fixture.detectChanges();
    await vi.waitFor(() => expect(screen.getByRole("combobox", { name: "Match" })).toHaveTextContent("Any of"));
  });
});

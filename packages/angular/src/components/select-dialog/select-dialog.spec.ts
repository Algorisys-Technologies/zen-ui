import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { SelectDialog, type SelectDialogItem } from "./select-dialog";

const SUPPLIERS: SelectDialogItem[] = [
  { id: "s1", label: "Nordwind Logistik", description: "Oslo, Norway", info: "Preferred", icon: "users" },
  { id: "s2", label: "Alpine Components", description: "Innsbruck, Austria", info: "Active" },
  { id: "s3", label: "Baltic Steel", description: "Gdansk, Poland" },
  { id: "s4", label: "Iberia Plastics", description: "Valencia, Spain", disabled: true },
  { id: "s5", label: "Rhein Fittings", description: "Duisburg, Germany" },
];

@Component({
  imports: [SelectDialog],
  template: `
    <button (click)="open.set(true)">open</button>
    <zen-select-dialog
      [(open)]="open"
      title="Select supplier"
      [description]="description"
      [items]="items"
      [multiple]="multiple"
      [searchable]="searchable"
      [selectedIds]="picked()"
      (confirm)="picked.set($event); confirms.push($event)"
    />
  `,
})
class Host {
  open = signal(false);
  items = SUPPLIERS;
  multiple = false;
  searchable = true;
  description: string | undefined = "Pick the supplier.";
  picked = signal<string[]>([]);
  confirms: string[][] = [];
}

const dialog = () => screen.getByRole("dialog");
const rows = () => within(dialog()).getAllByRole("listitem");

describe("SelectDialog", () => {
  it("opens a dialog named by its title and described by its description; search field in the header", async () => {
    await render(Host);
    expect(screen.queryByRole("dialog")).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "open" }));
    expect(screen.getByRole("dialog", { name: "Select supplier" })).toHaveAccessibleDescription("Pick the supplier.");
    expect(dialog()).toHaveClass("zen-flex", "zen-p-0", "zen-overflow-hidden");
    expect(dialog()).not.toHaveClass("zen-p-6");
    expect(within(dialog()).getByRole("textbox", { name: "Search" })).toBeInTheDocument();
    expect(rows()).toHaveLength(5);
    expect(rows()[0]).toHaveTextContent("Nordwind LogistikOslo, NorwayPreferred");
    expect(within(rows()[3]).getByRole("button")).toBeDisabled();
    // Single mode: Cancel only, no OK.
    expect(within(dialog()).queryByRole("button", { name: "OK" })).toBeNull();
    expect(within(dialog()).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("single: the click is the answer — it confirms one id and closes; reopening marks it current", async () => {
    const { fixture } = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "open" }));
    await realUser.click(within(dialog()).getByRole("button", { name: /Baltic Steel/ }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.confirms).toEqual([["s3"]]);
    await realUser.click(screen.getByRole("button", { name: "open" }));
    expect(within(dialog()).getByRole("button", { name: /Baltic Steel/ })).toHaveAttribute("aria-current", "true");
  });

  it("search filters over label and description, and resets on reopen; empty state", async () => {
    await render(Host);
    await realUser.click(screen.getByRole("button", { name: "open" }));
    await realUser.type(within(dialog()).getByRole("textbox"), "poland");
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Baltic Steel");
    await realUser.type(within(dialog()).getByRole("textbox"), "zzz");
    expect(within(dialog()).getByText("No matching items")).toBeInTheDocument();
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await realUser.click(screen.getByRole("button", { name: "open" }));
    expect(within(dialog()).getByRole("textbox")).toHaveValue("");
    expect(rows()).toHaveLength(5);
  });

  it("multiple: ticks are a draft; Cancel throws them away; OK confirms in LIST order; Clear empties", async () => {
    const { fixture } = await render(Host, { componentProperties: { multiple: true } });
    fixture.componentInstance.picked.set(["s2"]);
    await realUser.click(screen.getByRole("button", { name: "open" }));
    const box = (name: string) => within(dialog()).getByRole("checkbox", { name: new RegExp(name) });
    expect(box("Alpine")).toBeChecked();
    await realUser.click(box("Rhein"));
    await realUser.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.confirms).toEqual([]);
    await realUser.click(screen.getByRole("button", { name: "open" }));
    expect(box("Rhein")).not.toBeChecked();
    // Tick s5 then s1 (by the row's label text): OK reports s1, s2, s5.
    await realUser.click(within(dialog()).getByText("Rhein Fittings"));
    await realUser.click(within(dialog()).getByText("Nordwind Logistik"));
    await realUser.click(within(dialog()).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fixture.componentInstance.confirms).toEqual([["s1", "s2", "s5"]]);
    await realUser.click(screen.getByRole("button", { name: "open" }));
    const clear = within(dialog()).getByRole("button", { name: "Clear" });
    expect(clear).toBeEnabled();
    await realUser.click(clear);
    expect(clear).toBeDisabled();
    expect(within(dialog()).getAllByRole("checkbox").filter((c) => c.getAttribute("aria-checked") === "true")).toHaveLength(0);
  });

  it("searchable=false drops the field", async () => {
    await render(Host, { componentProperties: { searchable: false, description: undefined } });
    await realUser.click(screen.getByRole("button", { name: "open" }));
    expect(within(dialog()).queryByRole("textbox")).toBeNull();
    expect(dialog()).not.toHaveAttribute("aria-describedby");
  });
});

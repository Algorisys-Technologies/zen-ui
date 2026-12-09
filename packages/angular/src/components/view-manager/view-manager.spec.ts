import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { decodeView } from "@algorisys/zen-ui-core/views";
import { ViewManager, type SavedView } from "./view-manager";

type S = { sort: string };
const STANDARD: S = { sort: "due" };
const STARTER: SavedView<S>[] = [
  { id: "overdue", name: "My overdue", state: { sort: "amount" } },
  { id: "team", name: "Team: large unpaid", shared: true, readOnly: true, state: { sort: "no" } },
];

@Component({
  imports: [ViewManager],
  template: `
    <zen-view-manager
      [views]="views()"
      [activeId]="activeId()"
      [state]="state()"
      [standardState]="standard"
      standardName="All invoices"
      aria-label="Invoices view"
      [onSave]="onSave"
      [onCreate]="onCreate"
      [onRename]="onRename"
      [onDelete]="onDelete"
      [onDefaultChange]="onDefaultChange"
      (select)="apply($event)"
      (share)="shares.push($event)"
    />
  `,
})
class Host {
  standard = STANDARD;
  views = signal<SavedView<S>[]>(STARTER);
  activeId = signal<string | null>(null);
  state = signal<S>({ ...STANDARD });
  selected: (SavedView<S> | null)[] = [];
  shares: { view: SavedView<S>; token: string }[] = [];
  saved: SavedView<S>[] = [];
  failSave = false;
  failCreate = false;
  apply = (v: SavedView<S> | null) => {
    this.selected.push(v);
    this.activeId.set(v?.id ?? null);
    this.state.set({ ...(v?.state ?? STANDARD) });
  };
  onSave = async (v: SavedView<S>) => {
    if (this.failSave) throw new Error("disk full");
    this.saved.push(v);
    this.views.update((vs) => vs.map((x) => (x.id === v.id ? v : x)));
  };
  onCreate = async (v: SavedView<S>) => {
    if (this.failCreate) throw new Error("offline");
    this.views.update((vs) => [...vs, v]);
    this.activeId.set(v.id);
  };
  onRename = (id: string, name: string) => this.views.update((vs) => vs.map((x) => (x.id === id ? { ...x, name } : x)));
  onDelete = (id: string) => {
    this.views.update((vs) => vs.filter((x) => x.id !== id));
    if (this.activeId() === id) this.activeId.set(null);
  };
  onDefaultChange = (id: string | null) => this.views.update((vs) => vs.map((x) => ({ ...x, isDefault: x.id === id })));
}

@Component({
  imports: [ViewManager],
  template: `<zen-view-manager [views]="views" [activeId]="null" [state]="{ sort: 'due' }" (select)="0" />`,
})
class Minimal {
  views = STARTER;
}

const trigger = () => screen.getByRole("button", { name: /^Invoices view:/ });
const openMenu = async () => {
  await realUser.click(trigger());
  return screen.findByRole("menu");
};
const item = (name: string | RegExp) => screen.getByRole("menuitem", { name });

describe("ViewManager", () => {
  it("the trigger is the page title: view name, Modified only once the screen drifts, named for assistive tech", async () => {
    const { fixture } = await render(Host);
    expect(trigger()).toHaveAccessibleName("Invoices view: All invoices");
    expect(trigger().querySelector("[data-view-name]")).toHaveTextContent("All invoices");
    expect(trigger().querySelector("[data-view-name]")).toHaveClass("zen-text-lg", "zen-font-semibold");
    expect(trigger().querySelector("[data-view-modified]")).toBeNull();
    fixture.componentInstance.state.set({ sort: "amount" });
    await vi.waitFor(() => expect(trigger()).toHaveAccessibleName("Invoices view: All invoices, modified"));
    expect(trigger().querySelector("[data-view-modified]")).toHaveTextContent("Modified");
  });

  it("the menu lists Standard and the views as radios, marks Shared / Default, and picking one selects it", async () => {
    const { fixture } = await render(Host);
    const menu = await openMenu();
    expect(within(menu).getByText("Views")).toBeInTheDocument();
    const radios = within(menu).getAllByRole("menuitemradio");
    // No space between the name and its tag, exactly as React's spans render.
    expect(radios.map((r) => r.textContent!.trim())).toEqual(["All invoicesDefault", "My overdue", "Team: large unpaidShared"]);
    expect(radios[0]).toHaveAttribute("aria-checked", "true");
    // Entries: Save (disabled: Standard is active), Save as, Open with…, Manage. No Copy link without (share)? It is bound here.
    expect(within(menu).getAllByRole("menuitem").map((m) => m.textContent!.trim())).toEqual([
      "Save",
      "Save as…",
      "Open with All invoices",
      "Copy link",
      "Manage views…",
    ]);
    expect(item("Save")).toHaveAttribute("aria-disabled", "true");
    expect(item("Open with All invoices")).toHaveAttribute("aria-disabled", "true");
    await realUser.click(radios[1]);
    await vi.waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(fixture.componentInstance.selected.map((v) => v?.id ?? null)).toEqual(["overdue"]);
    expect(trigger()).toHaveAccessibleName("Invoices view: My overdue");
    // Picking the view already active does nothing.
    await openMenu();
    await realUser.click(screen.getAllByRole("menuitemradio")[1]);
    expect(fixture.componentInstance.selected).toHaveLength(1);
  });

  it("Save writes the active view with the screen's state and announces it; a failed save says why", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.apply(STARTER[0]);
    host.state.set({ sort: "due" });
    await vi.waitFor(() => expect(trigger()).toHaveAccessibleName("Invoices view: My overdue, modified"));
    await openMenu();
    await realUser.click(item("Save"));
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Saved “My overdue”."));
    expect(host.saved).toEqual([{ id: "overdue", name: "My overdue", state: { sort: "due" } }]);
    expect(trigger()).toHaveAccessibleName("Invoices view: My overdue");
    host.failSave = true;
    host.state.set({ sort: "no" });
    await vi.waitFor(() => expect(trigger()).toHaveAccessibleName(/modified/));
    await openMenu();
    await realUser.click(item("Save"));
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Could not save “My overdue”: disk full"));
  });

  it("a read-only view cannot be saved over", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.apply(STARTER[1]);
    fixture.componentInstance.state.set({ sort: "due" });
    await vi.waitFor(() => expect(trigger()).toHaveAccessibleName(/Team: large unpaid, modified/));
    await openMenu();
    expect(item("Save")).toHaveAttribute("aria-disabled", "true");
    await realUser.keyboard("{Escape}");
  });

  it("Save as: a free name is offered, a taken one refused, Open by default chains; focus returns to the trigger", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await openMenu();
    await realUser.click(item("Save as…"));
    const dialog = await screen.findByRole("dialog", { name: "Save view as" });
    expect(dialog).toHaveClass("zen-max-w-md");
    const name = within(dialog).getByRole("textbox", { name: "Name" });
    expect(name).toHaveValue("New view");
    await realUser.clear(name);
    await realUser.type(name, "my overdue");
    await realUser.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(/already/i);
    await realUser.clear(name);
    await realUser.type(name, "Big ones");
    await realUser.click(within(dialog).getByRole("checkbox", { name: "Open the screen with this view" }));
    // Enter in the name field submits the form (a checkbox swallows Enter, as Radix's does).
    await realUser.click(name);
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const made = host.views().at(-1)!;
    expect(made).toMatchObject({ name: "Big ones", state: { sort: "due" }, isDefault: true });
    expect(host.activeId()).toBe(made.id);
    expect(screen.getByRole("status")).toHaveTextContent("Saved “Big ones”.");
    await vi.waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("Save as keeps the dialog open and shows the error when the app's save fails", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.failCreate = true;
    await openMenu();
    await realUser.click(item("Save as…"));
    const dialog = await screen.findByRole("dialog");
    await realUser.click(within(dialog).getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(within(dialog).getByText("Not saved: offline")).toBeInTheDocument());
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(within(dialog).getByRole("button", { name: "Save" })).not.toHaveAttribute("aria-busy");
  });

  it("Manage: rename on Enter, default by radio, delete in two presses, Esc backs out of a delete only", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await openMenu();
    await realUser.click(item("Manage views…"));
    const dialog = await screen.findByRole("dialog", { name: "Manage views" });
    expect(dialog).toHaveClass("zen-max-w-lg");
    // The read-only view is listed, not editable.
    expect(within(dialog).getByText("· shared with you")).toBeInTheDocument();
    expect(within(dialog).queryByRole("textbox", { name: "Name of “Team: large unpaid”" })).toBeNull();
    const field = within(dialog).getByRole("textbox", { name: "Name of “My overdue”" });
    await realUser.clear(field);
    await realUser.type(field, "Overdue now{Enter}");
    await vi.waitFor(() => expect(host.views()[0].name).toBe("Overdue now"));
    // Default by radio.
    await realUser.click(within(dialog).getByRole("radio", { name: "Open with “Overdue now”" }));
    expect(host.views()[0].isDefault).toBe(true);
    expect(within(dialog).getByRole("radio", { name: "Open with All invoices" })).not.toBeChecked();
    // Delete: the first press asks, Esc backs out (dialog stays), the second press deletes.
    const del = within(dialog).getByRole("button", { name: "Delete “Overdue now”" });
    await realUser.click(del);
    expect(del).toHaveAccessibleName("Confirm: delete “Overdue now”");
    expect(del).toHaveTextContent("Delete");
    await realUser.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBe(dialog);
    expect(del).toHaveAccessibleName("Delete “Overdue now”");
    await realUser.click(del);
    await realUser.click(del);
    await vi.waitFor(() => expect(host.views().map((v) => v.id)).toEqual(["team"]));
    expect(within(dialog).getByRole("button", { name: "Done" })).toHaveFocus();
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await vi.waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("Manage refuses a duplicate name and keeps the field", async () => {
    await render(Host);
    await openMenu();
    await realUser.click(item("Manage views…"));
    const dialog = await screen.findByRole("dialog");
    const field = within(dialog).getByRole("textbox", { name: "Name of “My overdue”" });
    await realUser.clear(field);
    await realUser.type(field, "team: large unpaid");
    await realUser.tab();
    await vi.waitFor(() => expect(within(dialog).getByRole("alert")).toBeInTheDocument());
    expect(field).toHaveAttribute("aria-invalid", "true");
  });

  it("Copy link emits the view with the screen's state as a token core can read back", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.state.set({ sort: "amount" });
    await openMenu();
    await realUser.click(item("Copy link"));
    const [shared] = fixture.componentInstance.shares;
    expect(shared.view).toMatchObject({ name: "All invoices", state: { sort: "amount" } });
    expect(decodeView(shared.token)).toEqual({ name: "All invoices", state: { sort: "amount" } });
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Link to “All invoices” copied."));
  });

  it("the keyboard path: Enter opens, arrows move, Enter picks", async () => {
    const { fixture } = await render(Host);
    trigger().focus();
    await realUser.keyboard("{Enter}");
    await screen.findByRole("menu");
    await vi.waitFor(() => expect(screen.getAllByRole("menuitemradio")[0]).toHaveFocus());
    await realUser.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await vi.waitFor(() => expect(fixture.componentInstance.selected.map((v) => v?.id)).toEqual(["team"]));
    await vi.waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("without callbacks: no Save, Save as, Open with, Copy link or Manage; Standard name default", async () => {
    await render(Minimal);
    const t = screen.getByRole("button", { name: "View: Standard" });
    await realUser.click(t);
    const menu = await screen.findByRole("menu");
    expect(within(menu).queryAllByRole("menuitem")).toEqual([]);
    expect(within(menu).getAllByRole("menuitemradio")).toHaveLength(3);
    await realUser.keyboard("{Escape}");
  });
});

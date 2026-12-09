import { ApplicationRef, Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { LookupField, type LookupColumn } from "./lookup-field";

type Item = { code: string; name: string; group: string; stock: number };
const ITEMS: Item[] = [
  { code: "ITM-0042", name: "Hex Bolt M8 x 40", group: "Fasteners", stock: 1240 },
  { code: "ITM-0043", name: "Hex Nut M8", group: "Fasteners", stock: 3100 },
  { code: "ITM-0051", name: "Hex Bolt M10 x 50", group: "Fasteners", stock: 860 },
  { code: "ITM-0100", name: "Carbolt Adhesive", group: "Consumables", stock: 42 },
  { code: "ITM-0200", name: "MS Sheet 2mm", group: "Raw Material", stock: 5400 },
  { code: "ITM-0400", name: "Café Table Top", group: "Finished Goods", stock: 12 },
];
const COLUMNS: LookupColumn<Item>[] = [
  { key: "code", header: "Code", width: "6.5rem" },
  { key: "name", header: "Item" },
  { key: "group", header: "Group" },
  { key: "stock", header: "In stock", align: "end", searchable: false },
];
const byCode = (i: Item) => i.code;
const label = (i: Item) => `${i.code} · ${i.name}`;

@Component({
  imports: [LookupField],
  template: `
    <button>before</button>
    <zen-lookup-field id="item" aria-label="Item" [columns]="columns" [rows]="items" [rowKey]="byCode" [rowLabel]="label"
      [(value)]="item" (valueChange)="changes.push($event?.code ?? null)" />
    <output>{{ item()?.code ?? "none" }}</output>
    <button>after</button>
  `,
})
class Host {
  columns = COLUMNS;
  items = ITEMS;
  byCode = byCode;
  label = label;
  item = signal<Item | null>(null);
  changes: (string | null)[] = [];
}

/*
 * Real keys, then wait for Angular rather than assume it has rendered: the
 * key round trip resolving says the browser has the events, not that change
 * detection has run. Under a loaded full run the first assertion after a key
 * read the previous render. (The model is form.spec.ts's settle().)
 */
const settle = async () => {
  await TestBed.inject(ApplicationRef).whenStable();
  await new Promise((r) => requestAnimationFrame(() => r(null)));
};
const press = async (keys: string) => {
  await realUser.keyboard(keys);
  await settle();
};
/** The first assertion after a settle, given room for a slow render. */
const eventually = (check: () => void) => vi.waitFor(check, { timeout: 2000 });

const combo = () => screen.getByRole("combobox");
const options = () => screen.queryAllByRole("option");
const active = () => document.getElementById(combo().getAttribute("aria-activedescendant") ?? "");

describe("LookupField", () => {
  it("a combobox with its id and name on the input; the list is a portalled listbox with a header row", async () => {
    const { container } = await render(Host);
    expect(combo()).toHaveAttribute("id", "item");
    expect(screen.getByRole("combobox", { name: "Item" })).toBe(combo());
    expect(container.querySelector("zen-lookup-field")).not.toHaveAttribute("id");
    expect(screen.queryByRole("button", { name: "Search all (F4)" })).toBeNull();
    await realUser.click(combo());
    await settle();
    const list = await screen.findByRole("listbox", {}, { timeout: 2000 });
    expect(list.parentElement).toBe(document.body);
    expect(list.querySelector("[data-lookup-head]")).toHaveTextContent("CodeItemGroupIn stock");
    expect(options()).toHaveLength(6);
    expect(options()[0]).toHaveAttribute("aria-label", "ITM-0042, Hex Bolt M8 x 40, Fasteners, 1240");
    expect(getComputedStyle(list).display).toBe("grid");
    expect(screen.getByText("6 results")).toHaveClass("zen-sr-only");
  });

  it("searches every searchable column, words in any order, accents folded; marks the matches", async () => {
    await render(Host);
    combo().focus();
    await press("m8 bolt");
    await eventually(() => expect(options().map((o) => o.getAttribute("aria-label")!.split(",")[0])).toEqual(["ITM-0042"]));
    expect(Array.from(options()[0].querySelectorAll("mark"), (m) => m.textContent)).toEqual(["Bolt", "M8"]);
    await press("{Control>}a{/Control}cafe");
    await eventually(() => expect(options()).toHaveLength(1));
    expect(options()[0]).toHaveTextContent("Café Table Top");
    await press("{Control>}a{/Control}1240");
    await eventually(() => expect(options()).toHaveLength(0));
    expect(screen.getByRole("listbox")).toHaveTextContent("No matches");
  });

  it("keys: ↓ opens, ↓ ↑ PageDown PageUp move, Enter picks the whole row and shows its label", async () => {
    const { fixture } = await render(Host);
    combo().focus();
    await press("{ArrowDown}");
    await eventually(() => expect(active()).toHaveAttribute("aria-label", expect.stringContaining("ITM-0042")));
    await press("{ArrowDown}{ArrowDown}");
    await eventually(() => expect(active()).toHaveAttribute("aria-label", expect.stringContaining("ITM-0051")));
    await press("{PageDown}");
    await eventually(() => expect(active()).toHaveAttribute("aria-label", expect.stringContaining("ITM-0400")));
    await press("{PageUp}{ArrowUp}");
    await eventually(() => expect(active()).toHaveAttribute("aria-label", expect.stringContaining("ITM-0042")));
    await press("{ArrowDown}{Enter}");
    await eventually(() => expect(combo()).toHaveValue("ITM-0043 · Hex Nut M8"));
    expect(screen.getByRole("status")).toHaveTextContent("ITM-0043");
    expect(fixture.componentInstance.changes).toEqual(["ITM-0043"]);
    expect(screen.queryByRole("listbox")).toBeNull();
    // Reopening lands on the chosen row.
    await press("{ArrowDown}");
    await eventually(() => expect(active()).toHaveAttribute("aria-selected", "true"));
  });

  it("Tab after a search takes the likeliest row; Esc closes then undoes; blur reverts typing, an emptied field clears", async () => {
    const { fixture } = await render(Host);
    combo().focus();
    await press("sheet");
    await press("{Tab}");
    await eventually(() => expect(combo()).toHaveValue("ITM-0200 · MS Sheet 2mm"));
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
    combo().focus();
    await press("{Control>}a{/Control}nut");
    await press("{Escape}");
    await eventually(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(combo()).toHaveValue("nut");
    await press("{Escape}");
    await eventually(() => expect(combo()).toHaveValue("ITM-0200 · MS Sheet 2mm"));
    await press("bolt");
    combo().blur();
    await vi.waitFor(() => expect(combo()).toHaveValue("ITM-0200 · MS Sheet 2mm"));
    combo().focus();
    await press("{Control>}a{/Control}{Backspace}");
    combo().blur();
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("none"));
    expect(fixture.componentInstance.changes).toEqual(["ITM-0200", null]);
  });

  it("valueHelp: bound, it adds the button and F4 emits what is typed", async () => {
    const asked: string[] = [];
    await render(
      `<zen-lookup-field aria-label="Part" [columns]="columns" [rows]="items" [rowKey]="byCode" (valueHelp)="asked.push($event)" />`,
      { imports: [LookupField], componentProperties: { columns: COLUMNS, items: ITEMS, byCode, asked } },
    );
    expect(combo()).toHaveAttribute("aria-keyshortcuts", "F4");
    combo().focus();
    await press("hex{F4}");
    await eventually(() => expect(asked).toEqual(["hex"]));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(combo()).toHaveValue("");
    await realUser.click(screen.getByRole("button", { name: "Search all (F4)" }));
    await eventually(() => expect(asked).toEqual(["hex", ""]));
  });

  it("onSearch: waits for the minimum, debounces, aborts the stale request, newest wins", async () => {
    // Typing is DISPATCHED here, not real input: a real key round trip can take
    // longer than the debounce under load, which is a timing assertion's enemy.
    // Each request answers when the TEST says, not after a timer: with a
    // 150 ms reply, a loaded event loop could let "hex n" finish before the
    // edit meant to abort it in flight arrived — the abort then never happens.
    const seen: string[] = [];
    const applied: string[] = [];
    const answer = new Map<string, () => void>();
    let abortedInFlight = 0;
    const search = (q: string, signal: AbortSignal) =>
      new Promise<Item[]>((resolve, reject) => {
        seen.push(q);
        let done = false;
        answer.set(q, () => {
          if (signal.aborted) return;
          done = true;
          applied.push(q);
          resolve(ITEMS.filter((i) => i.name.toLowerCase().includes(q.toLowerCase())));
        });
        signal.addEventListener("abort", () => {
          if (!done) abortedInFlight++;
          reject(new DOMException("aborted", "AbortError"));
        });
      });
    await render(
      `<zen-lookup-field aria-label="Remote" [columns]="columns" [onSearch]="search" [minQueryLength]="2" [debounce]="300" [rowKey]="byCode" />`,
      { imports: [LookupField], componentProperties: { columns: COLUMNS, byCode, search } },
    );
    const type = (text: string) => {
      (combo() as HTMLInputElement).value = text;
      combo().dispatchEvent(new Event("input", { bubbles: true }));
    };
    type("h");
    await eventually(() => expect(screen.getByRole("listbox")).toHaveTextContent("Type 2 or more characters to search"));
    // Two edits inside the debounce, a render apart: "he" is never asked for.
    // "A render apart" is waited for, not slept: whenStable resolves once the
    // render that started "he"'s timer has run, typically a few ms — the
    // 300 ms debounce is the margin, two orders of magnitude over it.
    type("he");
    await settle();
    type("hex");
    await eventually(() => expect(seen).toEqual(["hex"]));
    answer.get("hex")!();
    await eventually(() => expect(options()).toHaveLength(3));
    expect(seen).toEqual(["hex"]);
    // "hex n" is asked for and left unanswered; the next edit lands while it
    // is in flight and aborts it.
    type("hex n");
    await eventually(() => expect(seen).toEqual(["hex", "hex n"]));
    type("hex nu");
    await eventually(() => expect(seen).toEqual(["hex", "hex n", "hex nu"]));
    expect(abortedInFlight).toBe(1);
    answer.get("hex nu")!();
    await eventually(() => expect(options()).toHaveLength(1));
    expect(applied).toEqual(["hex", "hex nu"]);
    expect(options()).toHaveLength(1);
  });

  it("defaultValue seeds without emitting; invalid and disabled", async () => {
    const quiet: unknown[] = [];
    await render(
      `<zen-lookup-field aria-label="A" [columns]="columns" [rows]="items" [rowKey]="byCode" [defaultValue]="items[1]" disabled (valueChange)="quiet.push($event)" />
       <zen-lookup-field aria-label="B" [columns]="columns" [rows]="items" [rowKey]="byCode" invalid />`,
      { imports: [LookupField], componentProperties: { columns: COLUMNS, items: ITEMS, byCode, quiet } },
    );
    const [a, b] = screen.getAllByRole("combobox");
    expect(a).toHaveValue("ITM-0043");
    expect(a).toBeDisabled();
    expect(quiet).toEqual([]);
    expect(b).toHaveAttribute("aria-invalid", "true");
    expect(b.parentElement).toHaveClass("zen-border-zen-error");
  });
});

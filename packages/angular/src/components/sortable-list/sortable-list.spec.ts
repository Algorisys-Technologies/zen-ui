import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { SortableList, SortableListHandle, SortableListItem } from "./sortable-list";

const imports = [SortableList, SortableListItem, SortableListHandle];

@Component({
  imports,
  template: `
    <button>before</button>
    <zen-sortable-list
      [items]="ids()"
      (reorder)="ids.set($event); log.push($event)"
      (dragStart)="events.push('start:' + $event)"
      (dragEnd)="events.push('end:' + $event)"
      [orientation]="orientation"
      [disabled]="disabled"
      class="zen-max-w-md"
    >
      @for (id of ids(); track id) {
        <li zenSortableListItem [id]="id">
          <button zenSortableListHandle [label]="'Reorder ' + id"></button>
          <span>{{ id }}</span>
        </li>
      }
    </zen-sortable-list>
  `,
})
class Host {
  ids = signal(["a", "b", "c", "d"]);
  log: string[][] = [];
  events: string[] = [];
  orientation: "vertical" | "horizontal" = "vertical";
  disabled = false;
}

const handle = (id: string) => screen.getByRole("button", { name: `Reorder ${id}` });
const order = () => Array.from(document.querySelectorAll("li[zenSortableListItem] span"), (s) => s.textContent);
const live = () => document.querySelector('[aria-live="polite"]')!;

describe("SortableList", () => {
  it("renders a <ul> with the caller's class; items and handles carry React's ARIA", async () => {
    await render(Host);
    const ul = document.querySelector("zen-sortable-list > ul")!;
    expect(ul).toHaveClass("zen-flex-col", "zen-max-w-md");
    expect(ul.children).toHaveLength(4);
    const li = ul.children[0];
    expect(li).toHaveAttribute("aria-roledescription", "sortable item");
    expect(li).not.toHaveAttribute("id");
    expect(handle("a")).toHaveAttribute("aria-pressed", "false");
    expect(handle("a")).toHaveAttribute("type", "button");
    expect(handle("a").querySelector("svg")).not.toBeNull();
    expect(live()).toHaveClass("zen-sr-only");
  });

  it("keyboard: Space picks up, arrows move (committing each step), Space drops; announced; focus stays", async () => {
    const { fixture } = await render(Host);
    handle("a").focus();
    await realUser.keyboard(" ");
    expect(handle("a")).toHaveAttribute("aria-pressed", "true");
    expect(live()).toHaveTextContent("Picked up item 1 of 4.");
    await realUser.keyboard("{ArrowDown}");
    expect(order()).toEqual(["b", "a", "c", "d"]);
    expect(live()).toHaveTextContent("Moved from position 1 to 2.");
    await vi.waitFor(() => expect(handle("a")).toHaveFocus());
    await realUser.keyboard("{ArrowDown}");
    expect(order()).toEqual(["b", "c", "a", "d"]);
    await vi.waitFor(() => expect(handle("a")).toHaveFocus());
    await realUser.keyboard(" ");
    expect(live()).toHaveTextContent("Dropped at position 3.");
    expect(handle("a")).toHaveAttribute("aria-pressed", "false");
    expect(fixture.componentInstance.log).toEqual([
      ["b", "a", "c", "d"],
      ["b", "c", "a", "d"],
    ]);
  });

  it("Escape cancels back to the start; End / Home jump; an arrow with nothing held is not claimed", async () => {
    const { fixture } = await render(Host);
    handle("b").focus();
    const arrow = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    handle("b").dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(false);
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    handle("b").dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(false);
    await realUser.keyboard("{Enter}");
    await realUser.keyboard("{End}");
    expect(order()).toEqual(["a", "c", "d", "b"]);
    await vi.waitFor(() => expect(handle("b")).toHaveFocus());
    await realUser.keyboard("{Home}");
    expect(order()).toEqual(["b", "a", "c", "d"]);
    await vi.waitFor(() => expect(handle("b")).toHaveFocus());
    await realUser.keyboard("{Escape}");
    expect(order()).toEqual(["a", "b", "c", "d"]);
    expect(live()).toHaveTextContent("Reorder cancelled.");
    expect(fixture.componentInstance.log).toHaveLength(3);
  });

  it("keys faster than a frame: each one sees the order the last one made, and focus never drops", async () => {
    // Dispatched back to back with no await between them, so nothing gets a
    // render for free: a held key is reduced against the order the PREVIOUS
    // key emitted, as React's synchronous discrete-event flush guarantees.
    const { fixture } = await render(Host);
    const key = (k: string) =>
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    handle("a").focus();
    key(" ");
    expect(live()).toHaveTextContent("Picked up item 1 of 4.");
    key("ArrowDown");
    expect(order()).toEqual(["b", "a", "c", "d"]);
    expect(handle("a")).toHaveFocus();
    key("ArrowDown");
    key("Escape");
    expect(order()).toEqual(["a", "b", "c", "d"]);
    expect(handle("a")).toHaveFocus();
    expect(live()).toHaveTextContent("Reorder cancelled.");
    expect(fixture.componentInstance.log).toEqual([
      ["b", "a", "c", "d"],
      ["b", "c", "a", "d"],
      ["a", "b", "c", "d"],
    ]);
  });

  it("horizontal claims ← → and ignores ↑ ↓", async () => {
    await render(Host, { componentProperties: { orientation: "horizontal" } });
    expect(document.querySelector("zen-sortable-list > ul")).toHaveClass("zen-flex-row");
    handle("a").focus();
    await realUser.keyboard(" ");
    await realUser.keyboard("{ArrowDown}");
    expect(order()).toEqual(["a", "b", "c", "d"]);
    await realUser.keyboard("{ArrowRight}");
    expect(order()).toEqual(["b", "a", "c", "d"]);
  });

  it("disabled: handles disable, keys do nothing", async () => {
    await render(Host, { componentProperties: { disabled: true } });
    expect(handle("a")).toBeDisabled();
    const ev = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    handle("a").dispatchEvent(ev);
    expect(live().textContent).toBe("");
  });

  it("custom announcements replace the defaults", async () => {
    await render(
      `<zen-sortable-list [items]="ids" [announcements]="say">
        @for (id of ids; track id) { <li zenSortableListItem [id]="id"><button zenSortableListHandle></button>{{ id }}</li> }
      </zen-sortable-list>`,
      { imports, componentProperties: { ids: ["x", "y"], say: { onPickUp: (id: string, i: number, n: number) => `${id} up, ${i + 1}/${n}` } } },
    );
    screen.getAllByRole("button", { name: "Reorder" })[1].focus();
    await realUser.keyboard(" ");
    expect(live()).toHaveTextContent("y up, 2/2");
  });

  it("handle=false: the whole row is focusable and takes the keys", async () => {
    await render(
      `<zen-sortable-list [items]="ids()" (reorder)="ids.set($event)" [handle]="false">
        @for (id of ids(); track id) { <li zenSortableListItem [id]="id">{{ id }}</li> }
      </zen-sortable-list>`,
      { imports, componentProperties: { ids: signal(["x", "y", "z"]) } },
    );
    const rows = () => Array.from(document.querySelectorAll<HTMLElement>("li[zenSortableListItem]"));
    expect(rows()[0]).toHaveAttribute("tabindex", "0");
    rows()[0].focus();
    await realUser.keyboard(" {ArrowDown} ");
    expect(rows().map((r) => r.textContent!.trim())).toEqual(["y", "x", "z"]);
    await vi.waitFor(() => expect(rows()[1]).toHaveFocus());
  });

  it("pointer: dragging a handle past the next row reorders through the same moveItem", async () => {
    const { fixture } = await render(Host);
    const items = document.querySelectorAll<HTMLElement>("li[zenSortableListItem]");
    // Real pointer input, in steps: CDK sorts on each move past its 5px threshold.
    await realUser.dragAndDrop(handle("a"), items[2], {
      targetPosition: { x: 20, y: items[2].offsetHeight - 4 },
      steps: 20,
    } as Parameters<typeof realUser.dragAndDrop>[2]);
    await vi.waitFor(() => expect(order()).toEqual(["b", "c", "a", "d"]));
    expect(fixture.componentInstance.events).toEqual(["start:a", "end:a"]);
    expect(live()).toHaveTextContent("Dropped at position 3.");
  });
});

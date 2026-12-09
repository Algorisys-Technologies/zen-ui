import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { AndonBoard, AndonTile, type AndonItem } from "./andon";

const imports = [AndonBoard, AndonTile];
const NOW = Date.UTC(2026, 10, 13, 12, 30);
const M = 60_000;
const plant: AndonItem[] = [
  { id: "p4", name: "Press 4", line: "Line A", state: "running", since: NOW - 50 * M },
  { id: "p5", name: "Press 5", line: "Line A", state: "fault", cause: "Hydraulic pressure low", since: NOW - 23 * M },
  { id: "t1", name: "Trim 1", line: "Line A", state: "setup", cause: "Changeover to SKU 4471", since: NOW - 11 * M },
  { id: "w2", name: "Weld 2", line: "Line B", state: "unknown", since: NOW - 5 * M - 12_000 },
  { id: "pk2", name: "Pack 2", line: "Line B", state: "idle", since: NOW - 7 * M },
];

const tileNames = () =>
  [...document.querySelectorAll("li > *")].map((t) => t.querySelector("span span")!.textContent);

describe("AndonTile / AndonBoard", () => {
  it("a named region with one list item per tile, in the order given", async () => {
    await render(`<zen-andon-board [items]="items" [now]="now" [lastUpdated]="now - 12000" />`, {
      imports,
      componentProperties: { items: plant, now: NOW },
    });
    const board = screen.getByRole("region", { name: "Plant status" });
    expect(board.querySelectorAll("li")).toHaveLength(5);
    expect(tileNames()).toEqual(["Press 4", "Press 5", "Trim 1", "Weld 2", "Pack 2"]);
    expect(screen.getByText("Updated 12s ago")).toBeInTheDocument();
    expect(board).not.toHaveAttribute("data-stale");
  });

  it("a tile: state in words, cause, and a clock for trouble only", async () => {
    await render(`<zen-andon-board [items]="items" [now]="now" />`, { imports, componentProperties: { items: plant, now: NOW } });
    const tiles = [...document.querySelectorAll<HTMLElement>("zen-andon-tile")];
    const [running, fault, , unknown, idle] = tiles;
    expect(fault).toHaveAttribute("data-tone", "down");
    expect(fault).toHaveClass("zen-bg-zen-state-down-soft", "zen-border-zen-state-down", "zen-border-2");
    expect(fault).toHaveTextContent("Fault");
    expect(fault).toHaveTextContent("Hydraulic pressure low");
    expect(fault.querySelector(".zen-text-3xl")).toHaveTextContent("23m");
    expect(running.querySelector(".zen-text-3xl")).toBeNull();
    expect(idle.querySelector(".zen-text-3xl")).toBeNull();
    expect(unknown).toHaveClass("zen-border-dashed");
    expect(unknown.querySelector(".zen-text-3xl")).toHaveTextContent("5m 12s");
    expect(getComputedStyle(fault).display).toBe("flex");
  });

  it("sort puts trouble first, longest first", async () => {
    await render(`<zen-andon-board sort [items]="items" [now]="now" />`, { imports, componentProperties: { items: plant, now: NOW } });
    expect(tileNames()).toEqual(["Press 5", "Weld 2", "Trim 1", "Pack 2", "Press 4"]);
  });

  it("stale: a status banner with the age, and the tiles in greyscale", async () => {
    await render(`<zen-andon-board [items]="items" [now]="now" [lastUpdated]="now - 6 * 60000" />`, {
      imports,
      componentProperties: { items: plant, now: NOW },
    });
    expect(screen.getByRole("status")).toHaveTextContent("Not updated for 6m. What you see may be out of date.");
    expect(screen.getByRole("region")).toHaveAttribute("data-stale", "");
    expect(screen.getByRole("list")).toHaveClass("zen-grayscale");
    expect(getComputedStyle(screen.getByRole("list")).filter).toContain("grayscale");
    expect(screen.queryByText(/^Updated/)).toBeNull();
  });

  it("without (tileClick) tiles are not buttons; with it, a click reports the item", async () => {
    const picked: AndonItem[] = [];
    await render(`<zen-andon-board [items]="items" [now]="now" (tileClick)="pick($event)" />`, {
      imports,
      componentProperties: { items: plant, now: NOW, pick: (i: AndonItem) => picked.push(i) },
    });
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(5);
    expect(buttons[0]).toHaveAttribute("type", "button");
    await realUser.click(screen.getByRole("button", { name: /Press 5/ }));
    expect(picked.map((i) => i.id)).toEqual(["p5"]);
  });

  it("a board with no listener has no buttons", async () => {
    await render(`<zen-andon-board [items]="items" [now]="now" />`, { imports, componentProperties: { items: plant, now: NOW } });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("a tile on its own is a button when the caller puts it on one", async () => {
    let clicks = 0;
    await render(`<button zenAndonTile [item]="item" [now]="now" (click)="hit()"></button><zen-andon-tile [item]="item" [now]="now" class="x" />`, {
      imports,
      componentProperties: { item: plant[1], now: NOW, hit: () => clicks++ },
    });
    const button = screen.getByRole("button");
    expect(button).toHaveClass("zen-cursor-pointer", "focus-visible:zen-ring-2");
    await realUser.click(button);
    expect(clicks).toBe(1);
    expect(document.querySelector("zen-andon-tile")).toHaveClass("x");
    expect(document.querySelector("zen-andon-tile")).not.toHaveClass("zen-cursor-pointer");
  });

  it("a tile with no `now` runs its own clock", async () => {
    await render(`<zen-andon-tile [item]="item" />`, {
      imports,
      componentProperties: { item: { id: "x", name: "X", state: "fault", since: Date.now() - 10_000 } satisfies AndonItem },
    });
    const clock = document.querySelector(".zen-text-3xl")!;
    const first = clock.textContent;
    await new Promise((r) => setTimeout(r, 1_300));
    expect(clock.textContent).not.toBe(first);
  });
});

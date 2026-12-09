import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Icon } from "../icon/icon";
import { Tile, TileGrid } from "./tile";

const imports = [Tile, TileGrid, Icon];
/** 3 columns at 600px with 11rem tiles; six tiles = two rows. */
const GRID = (extra = "") => `
  <div style="width: 600px">
    <zen-tile-grid aria-label="Accounts" minTileWidth="11rem">
      <a zenTile href="#si" avatar="si" title="Sales Invoice" subtitle="131 records"></a>
      <a zenTile href="#pe" avatar="PE" title="Payment Entry" subtitle="48 records"></a>
      <a zenTile href="#je" avatar="JE" title="Journal Entry" subtitle="Open"></a>
      <a zenTile href="#pr" avatar="PR" title="Pricing Rule" loading></a>
      <button zenTile avatar="AS" title="Asset" locked lockedLabel="Not in your plan"></button>
      <button zenTile avatar="BU" title="Budget" subtitle="Archived" disabled></button>
      ${extra}
    </zen-tile-grid>
  </div>`;
/** What Tab can land on: a disabled <button> never can, whatever its tabIndex says. */
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>("[data-tile]")].filter(
    (t) => t.tabIndex === 0 && !(t as HTMLButtonElement).disabled,
  );

describe("Tile", () => {
  it("a link tile: mark, name and live line; the mark is decorative initials", async () => {
    await render(GRID(), { imports });
    const si = screen.getByRole("link", { name: /Sales Invoice/ });
    expect(si).toHaveAttribute("href", "#si");
    expect(si).toHaveAttribute("data-tile");
    const mark = si.querySelector("span[aria-hidden]")!;
    expect(mark.textContent).toBe("SI");
    expect(mark).toHaveClass("zen-h-10", "zen-w-10", "zen-bg-zen-primary-soft");
    expect(si).toHaveTextContent("131 records");
    expect(si).toHaveClass("zen-cursor-pointer", "zen-no-underline");
    // `title` is an input, not a native tooltip.
    expect(si).not.toHaveAttribute("title");
  });

  it("loading: the subtitle is a skeleton and the tile is busy", async () => {
    await render(GRID(), { imports });
    const pr = screen.getByRole("link", { name: /Pricing Rule/ });
    expect(pr).toHaveAttribute("aria-busy", "true");
    expect(pr.querySelector("zen-skeleton")).not.toBeNull();
  });

  it("locked: still a button, dashed and muted, with a lock and the locked label", async () => {
    const clicked = vi.fn();
    await render(`<button zenTile avatar="AS" title="Asset" locked (click)="clicked()"></button>`, {
      imports,
      componentProperties: { clicked },
    });
    const t = screen.getByRole("button", { name: /Asset/ });
    expect(t).toHaveAttribute("type", "button");
    expect(t).toHaveClass("zen-border-dashed", "zen-bg-zen-muted");
    expect(t).toHaveTextContent("Locked");
    expect(t.querySelector("svg[zenIcon]")).not.toBeNull();
    await realUser.click(t);
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it("disabled: a button is disabled; a link is aria-disabled and does not navigate", async () => {
    const before = location.hash;
    await render(
      `<button zenTile title="Budget" disabled></button><a zenTile href="#nowhere" title="Archive" disabled></a>`,
      { imports },
    );
    expect(screen.getByRole("button", { name: /Budget/ })).toBeDisabled();
    const link = screen.getByRole("link", { name: /Archive/ });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveClass("zen-cursor-not-allowed", "zen-opacity-50");
    link.click();
    expect(location.hash).toBe(before);
  });

  it("a projected icon replaces the initials", async () => {
    await render(`<button zenTile title="Home" avatar="HO"><svg zenIcon icon name="home"></svg></button>`, { imports });
    const mark = screen.getByRole("button").querySelector("span[aria-hidden]")!;
    expect(mark.querySelector("svg")).not.toBeNull();
    expect(mark.textContent!.trim()).toBe("");
  });
});

describe("TileGrid", () => {
  it("a named group, laid out in columns of the minimum width", async () => {
    await render(GRID(), { imports });
    const grid = screen.getByRole("group", { name: "Accounts" });
    expect(getComputedStyle(grid).display).toBe("grid");
    expect(getComputedStyle(grid).gridTemplateColumns.split(" ")).toHaveLength(3);
  });

  it("one tab stop: the first enabled tile; disabled tiles are never one", async () => {
    await render(GRID(), { imports });
    await vi.waitFor(() => expect(tabStops()).toHaveLength(1));
    expect(tabStops()[0]).toHaveAccessibleName(/Sales Invoice/);
    expect(screen.getByRole("button", { name: /Budget/ })).toBeDisabled();
    // Every other enabled tile is out of the tab order.
    for (const name of [/Payment Entry/, /Journal Entry/, /Pricing Rule/]) {
      expect(screen.getByRole("link", { name }).tabIndex).toBe(-1);
    }
  });

  it("arrows move by one, up/down by the columns as laid out, Home/End to the ends; the tab stop follows", async () => {
    await render(GRID(), { imports });
    await vi.waitFor(() => expect(tabStops()).toHaveLength(1));
    const name = () => (document.activeElement as HTMLElement).textContent;
    tabStops()[0].focus();
    await realUser.keyboard("{ArrowRight}");
    expect(name()).toContain("Payment Entry");
    await realUser.keyboard("{ArrowDown}");
    expect(name()).toContain("Asset");
    await realUser.keyboard("{ArrowUp}");
    expect(name()).toContain("Payment Entry");
    await realUser.keyboard("{End}");
    // The disabled Budget is skipped: Asset is the last enabled tile.
    expect(name()).toContain("Asset");
    await realUser.keyboard("{Home}");
    expect(name()).toContain("Sales Invoice");
    await realUser.keyboard("{ArrowLeft}");
    expect(name()).toContain("Sales Invoice");
    await realUser.keyboard("{End}");
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]).toHaveAccessibleName(/Asset/);
  });

  it("RTL: Left is forward", async () => {
    await render(`<div dir="rtl">${GRID()}</div>`, { imports });
    await vi.waitFor(() => expect(tabStops()).toHaveLength(1));
    tabStops()[0].focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toHaveAccessibleName(/Payment Entry/);
  });

  it("a clicked tile becomes the tab stop", async () => {
    await render(GRID(), { imports });
    await vi.waitFor(() => expect(tabStops()).toHaveLength(1));
    screen.getByRole("link", { name: /Journal Entry/ }).focus();
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]).toHaveAccessibleName(/Journal Entry/);
  });

  it("a caller's style for the columns wins, as React spreads style last", async () => {
    await render(`<zen-tile-grid style="grid-template-columns: 50px 50px"><button zenTile title="A"></button></zen-tile-grid>`, {
      imports,
    });
    expect(getComputedStyle(screen.getByRole("group")).gridTemplateColumns).toBe("50px 50px");
  });
});

import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Toolbar, type ToolbarAction } from "./toolbar";

const actions = (log: string[] = []): ToolbarAction[] => [
  { id: "create", label: "Create", icon: "plus", variant: "solid", color: "primary", overflow: "never", onSelect: () => log.push("create") },
  { id: "edit", label: "Edit", icon: "edit", onSelect: () => log.push("edit") },
  { id: "copy", label: "Duplicate", icon: "file" },
  { id: "share", label: "Share", icon: "external-link" },
  { id: "download", label: "Download", icon: "download", disabled: true },
  { id: "flag", label: "Flag", icon: "flag", onSelect: () => log.push("flag") },
  { id: "delete", label: "Delete", icon: "trash", color: "error", separatorBefore: true },
];

const frame = (width: number, inner = "") =>
  `<div style="width: ${width}px"><zen-toolbar [actions]="actions" aria-label="Order actions">${inner}</zen-toolbar></div>`;

/** The buttons a user can reach: not the hidden measuring row. */
const barButtons = () =>
  within(screen.getByRole("toolbar")).getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent!.trim());

const names = (bar: HTMLElement) =>
  within(bar).getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent!.trim());

/**
 * React's fit rule, checked from geometry (fonts differ between this runner
 * and the demo, so counts are not portable): nothing overlaps the leading
 * content or leaves the bar, and the first hidden action would not have fit.
 * Returns how many collapsible actions are on the bar.
 */
function assertFits(bar: HTMLElement): number {
  const reachable = within(bar).getAllByRole("button");
  const group = reachable[0]!.parentElement!;
  const leading = bar.firstElementChild as HTMLElement;
  const start = leading.offsetWidth ? leading.getBoundingClientRect().right + 8 : bar.getBoundingClientRect().left;
  const free = group.getBoundingClientRect().left - start;
  expect(free).toBeGreaterThanOrEqual(-0.5);
  expect(group.getBoundingClientRect().right).toBeLessThanOrEqual(bar.getBoundingClientRect().right + 0.5);
  const shown = names(bar);
  const measured = Array.from(bar.querySelectorAll(":scope > [aria-hidden=true] > button")) as HTMLElement[];
  const hidden = measured.filter((b) => !shown.includes(b.textContent!.trim()));
  if (hidden.length) {
    const trigger = within(bar).getByRole("button", { name: /More|Weitere/ });
    const nextWidth = hidden[0]!.offsetWidth + 8;
    // Showing the last hidden one would also drop the trigger.
    const reclaimed = hidden.length === 1 ? trigger.offsetWidth + 8 : 0;
    expect(nextWidth).toBeGreaterThan(free + reclaimed);
  }
  return shown.filter((n) => n !== "Create" && !/More|Weitere/.test(n)).length;
}

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

describe("Toolbar", () => {
  it("is a named role=toolbar; with room every action is a button and nothing overflows", async () => {
    await render(frame(1200), { imports: [Toolbar], componentProperties: { actions: actions() } });
    await settle();
    const bar = screen.getByRole("toolbar", { name: "Order actions" });
    expect(bar.tagName).toBe("ZEN-TOOLBAR");
    expect(getComputedStyle(bar).display).toBe("flex");
    expect(barButtons()).toEqual(["Create", "Edit", "Duplicate", "Share", "Download", "Flag", "Delete"]);
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
    // Ghost by default, size sm; the pinned Create keeps its own variant.
    const edit = screen.getByRole("button", { name: "Edit" });
    expect(edit).toHaveClass("zen-h-8", "zen-bg-transparent");
    expect(screen.getByRole("button", { name: "Create" })).toHaveClass("zen-bg-zen-primary");
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
    // A separator before Delete.
    expect(screen.getByRole("button", { name: "Delete" }).previousElementSibling).toHaveClass("zen-w-px");
  });

  it("collapses what does not fit into a ••• menu, as many as fit and no more; pinned actions stay", async () => {
    await render(frame(402) + frame(222) + frame(160), { imports: [Toolbar], componentProperties: { actions: actions() } });
    await settle();
    const bars = screen.getAllByRole("toolbar");
    const checked = bars.map(assertFits);
    // Each width shows fewer actions; the narrowest keeps only the pinned one.
    expect(checked[0]!).toBeGreaterThan(checked[1]!);
    expect(names(bars[2]!)).toEqual(["Create", "More actions"]);
    expect(names(bars[0]!)[0]).toBe("Create");
  });

  it("the overflow menu holds the hidden actions as items, separators and disabled state included", async () => {
    const log: string[] = [];
    await render(frame(330), { imports: [Toolbar], componentProperties: { actions: actions(log) } });
    await settle();
    const trigger = screen.getByRole("button", { name: "More actions" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await realUser.click(trigger);
    const menu = await screen.findByRole("menu");
    const rows = Array.from(menu.children).map((c) => `${c.getAttribute("role")}:${c.textContent!.trim()}`);
    expect(rows).toEqual(["menuitem:Duplicate", "menuitem:Share", "menuitem:Download", "menuitem:Flag", "separator:", "menuitem:Delete"]);
    expect(screen.getByRole("menuitem", { name: "Download" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("menuitem", { name: "Share" }).querySelector("svg")).toHaveClass("zen-mr-2");
    // End-aligned under the trigger.
    expect(Math.abs(menu.getBoundingClientRect().right - trigger.getBoundingClientRect().right)).toBeLessThan(1.5);
    await realUser.click(screen.getByRole("menuitem", { name: "Flag" }));
    expect(log).toEqual(["flag"]);
  });

  it("a bar button runs its action", async () => {
    const log: string[] = [];
    await render(frame(1200), { imports: [Toolbar], componentProperties: { actions: actions(log) } });
    await settle();
    await realUser.click(screen.getByRole("button", { name: "Edit" }));
    expect(log).toEqual(["edit"]);
  });

  it("re-fits when the bar resizes", async () => {
    await render(frame(1200), { imports: [Toolbar], componentProperties: { actions: actions() } });
    await settle();
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
    (screen.getByRole("toolbar").parentElement as HTMLElement).style.width = "160px";
    await settle();
    await settle();
    expect(barButtons()).toEqual(["Create", "More actions"]);
    assertFits(screen.getByRole("toolbar"));
  });

  it("leading content takes room first and never overflows; overflowLabel names the trigger", async () => {
    await render(
      `<div style="width: 400px"><zen-toolbar [actions]="actions" aria-label="Orders" overflowLabel="Weitere">
        <h3 style="margin: 0; width: 200px">Orders</h3></zen-toolbar></div>`,
      { imports: [Toolbar], componentProperties: { actions: actions() } },
    );
    await settle();
    expect(screen.getByRole("heading", { name: "Orders" })).toBeVisible();
    // The title keeps its 200px: it is not squeezed by actions that do not fit.
    expect(screen.getByRole("toolbar").firstElementChild!.getBoundingClientRect().width).toBe(200);
    expect(barButtons().at(-1)).toBe("Weitere");
    assertFits(screen.getByRole("toolbar"));
  });

  it("the measuring row is out of the tab order and the accessibility tree", async () => {
    await render(frame(1200), { imports: [Toolbar], componentProperties: { actions: actions() } });
    await settle();
    const all = screen.getByRole("toolbar").querySelectorAll("button");
    expect(all.length).toBe(14);
    expect(within(screen.getByRole("toolbar")).getAllByRole("button")).toHaveLength(7);
    const hiddenRow = screen.getByRole("toolbar").querySelector(":scope > [aria-hidden=true]") as HTMLElement;
    expect(getComputedStyle(hiddenRow).visibility).toBe("hidden");
    expect(getComputedStyle(hiddenRow).position).toBe("absolute");
  });
});

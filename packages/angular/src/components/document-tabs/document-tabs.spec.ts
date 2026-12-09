import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { DocumentTabs, type DocumentTab } from "./document-tabs";

const START: DocumentTab[] = [
  { id: "home", label: "Dashboard", pinned: true },
  { id: "si12", label: "SI/26/00012", description: "Sales Invoice", dirty: true },
  { id: "so4", label: "SO/26/00004", description: "Sales Order" },
  { id: "it", label: "STEEL-SHEET-2MM", description: "Item" },
];

/** A working set, as React's demo: select, close, pin. */
@Component({
  imports: [DocumentTabs],
  template: `
    <div [style.width.px]="width()">
      <zen-document-tabs
        [tabs]="tabs()"
        [activeId]="active()"
        [closeLabel]="hint"
        (select)="active.set($event); log.push('select ' + $event)"
        (close)="onClose($event)"
        (pinChange)="onPin($event)"
      />
    </div>
  `,
})
class Workspace {
  width = signal(1000);
  tabs = signal<DocumentTab[]>(START);
  active = signal<string | null>("si12");
  log: string[] = [];
  hint = () => "Close (Alt+W)";
  onClose(id: string) {
    const tabs = this.tabs();
    const i = tabs.findIndex((t) => t.id === id);
    const next = tabs.filter((t) => t.id !== id);
    this.tabs.set(next);
    if (this.active() === id) this.active.set(next[Math.min(i, next.length - 1)]?.id ?? null);
    this.log.push(`close ${id}`);
  }
  onPin({ id, pinned }: { id: string; pinned: boolean }) {
    const list = this.tabs().map((t) => (t.id === id ? { ...t, pinned } : t));
    this.tabs.set([...list.filter((t) => t.pinned), ...list.filter((t) => !t.pinned)]);
    this.log.push(`${pinned ? "pin" : "unpin"} ${id}`);
  }
}

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

describe("DocumentTabs", () => {
  it("is a named tablist; the active tab is selected and the one tab stop", async () => {
    await render(Workspace);
    const list = screen.getByRole("tablist", { name: "Open documents" });
    expect(list).toHaveAttribute("aria-orientation", "horizontal");
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.id)).toEqual(["home", "si12", "so4", "it"].map((id) => `zen-doc-tab-${id}`));
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "false", "false"]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(tabs[1]).toHaveAttribute("title", "SI/26/00012 · Sales Invoice");
    expect(tabs[1]).toHaveAccessibleName("Sales Invoice SI/26/00012 , unsaved changes");
    // Active: primary underline, 2px.
    const wrap = tabs[1]!.parentElement!;
    expect(wrap).toHaveAttribute("data-active", "");
    expect(getComputedStyle(wrap).borderBottomWidth).toBe("2px");
    expect(wrap).toHaveClass("zen-border-zen-primary");
    expect(wrap).not.toHaveClass("zen-border-transparent");
  });

  it("close and pin buttons are labelled, out of the tab order; pinned tabs have no close", async () => {
    await render(Workspace);
    const close = screen.getByRole("button", { name: "Close SI/26/00012" });
    expect(close).toHaveAttribute("tabindex", "-1");
    expect(close).toHaveAttribute("title", "Close (Alt+W)");
    expect(screen.queryByRole("button", { name: "Close Dashboard" })).toBeNull();
    const unpin = screen.getByRole("button", { name: "Unpin Dashboard" });
    expect(unpin).toHaveAttribute("aria-pressed", "true");
    expect(unpin).toHaveAttribute("title", "Unpin");
    expect(screen.getByRole("button", { name: "Pin SO/26/00004" })).toHaveAttribute("aria-pressed", "false");
    // A pin control is the pinned mark: no second pin icon inside the tab.
    expect(screen.getAllByRole("tab")[0]!.querySelector("svg")).toBeNull();
  });

  it("without (close) or (pinChange) bound there are no close or pin buttons; a pinned tab shows its pin", async () => {
    await render(`<zen-document-tabs [tabs]="tabs" activeId="so4" (select)="0" />`, {
      imports: [DocumentTabs],
      componentProperties: { tabs: START },
    });
    expect(screen.queryAllByRole("button", { name: /Close|Pin|Unpin/ })).toHaveLength(0);
    expect(screen.getAllByRole("tab")[0]!.querySelector("svg")).not.toBeNull();
  });

  it("arrows move focus (wrapping), Home/End jump, Enter selects — manual activation", async () => {
    const { fixture } = await render(Workspace);
    const tabs = screen.getAllByRole("tab");
    tabs[1]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tabs[2]);
    expect(tabs[2]).toHaveAttribute("aria-selected", "false");
    await realUser.keyboard("{End}{ArrowRight}");
    expect(document.activeElement).toBe(tabs[0]);
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(tabs[3]);
    await realUser.keyboard("{Home}{ArrowRight}{ArrowRight}{Enter}");
    expect(fixture.componentInstance.log).toEqual(["select so4"]);
    expect(screen.getAllByRole("tab")[2]).toHaveAttribute("aria-selected", "true");
  });

  it("Delete closes the focused tab and focuses its neighbour; a pinned tab ignores it", async () => {
    const { fixture } = await render(Workspace);
    screen.getAllByRole("tab")[2]!.focus();
    await realUser.keyboard("{Delete}");
    expect(fixture.componentInstance.log).toEqual(["close so4"]);
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: /STEEL-SHEET-2MM/ }));
    screen.getAllByRole("tab")[0]!.focus();
    await realUser.keyboard("{Delete}");
    expect(fixture.componentInstance.log).toEqual(["close so4"]);
  });

  it("✕ and a middle-click close; the pin button reports the toggle", async () => {
    const { fixture } = await render(Workspace);
    await realUser.click(screen.getByRole("button", { name: "Close SI/26/00012" }));
    expect(fixture.componentInstance.log).toEqual(["close si12"]);
    const so4 = screen.getByRole("tab", { name: /SO\/26\/00004/ }).parentElement!;
    so4.dispatchEvent(new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.log).toEqual(["close si12", "close so4"]);
    await realUser.click(screen.getByRole("button", { name: "Pin STEEL-SHEET-2MM" }), { force: true });
    expect(fixture.componentInstance.log.at(-1)).toBe("pin it");
    await new Promise((r) => setTimeout(r));
    expect(screen.getAllByRole("tab").map((t) => t.id)).toEqual(["home", "it"].map((id) => `zen-doc-tab-${id}`));
    expect(screen.queryByRole("button", { name: "Close STEEL-SHEET-2MM" })).toBeNull();
  });

  it("more tabs than fit: the strip scrolls the active tab into view and an all-tabs menu appears", async () => {
    const many: DocumentTab[] = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, label: `SI/26/0001${i}`, description: "Sales Invoice" }));
    const pageScroll = window.scrollY;
    await render(
      `<div style="width: 380px"><zen-document-tabs [tabs]="tabs" activeId="t7" (select)="picked = $event" /></div>`,
      { imports: [DocumentTabs], componentProperties: { tabs: many, picked: "" } },
    );
    await settle();
    const list = screen.getByRole("tablist");
    expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    const active = screen.getByRole("tab", { selected: true }).parentElement!;
    const l = list.getBoundingClientRect();
    const a = active.getBoundingClientRect();
    expect(a.left).toBeGreaterThanOrEqual(l.left - 0.5);
    expect(a.right).toBeLessThanOrEqual(l.right + 0.5);
    expect(window.scrollY).toBe(pageScroll);
    const trigger = screen.getByRole("button", { name: "All open documents (10)" });
    expect(trigger).toHaveAttribute("title", "All open documents");
    expect(trigger.getBoundingClientRect().width).toBe(32);
    await realUser.click(trigger);
    const items = await screen.findAllByRole("menuitem");
    expect(items).toHaveLength(10);
    expect(items[7]).toHaveTextContent("Sales Invoice · SI/26/00017");
    expect(items[7]!.querySelector("span")).toHaveClass("zen-font-medium");
  });

  it("no all-tabs menu while everything fits", async () => {
    await render(Workspace);
    await settle();
    expect(screen.queryByRole("button", { name: /All open documents/ })).toBeNull();
  });

  it("panelId sets aria-controls; label names the strip", async () => {
    await render(`<zen-document-tabs [tabs]="tabs" activeId="so4" label="Workspace" [panelId]="panel" (select)="0" />`, {
      imports: [DocumentTabs],
      componentProperties: { tabs: START, panel: (id: string) => `panel-${id}` },
    });
    expect(screen.getByRole("tablist", { name: "Workspace" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab")[2]).toHaveAttribute("aria-controls", "panel-so4");
    expect(document.querySelector("zen-document-tabs")).not.toHaveAttribute("label");
  });
});

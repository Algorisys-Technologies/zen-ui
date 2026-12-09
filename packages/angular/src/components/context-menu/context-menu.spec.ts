import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
// Real input: right-click is a real contextmenu event at a real point.
import { userEvent as realUser } from "vitest/browser";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "./context-menu";

const imports = [
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
];

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const menus = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]'));
const active = () => document.activeElement as HTMLElement;
const area = () => document.querySelector<HTMLElement>("[zenContextMenuTrigger]")!;

/** A right-click at an offset inside the trigger (dispatched: coordinates must be exact). */
async function rightClick(x: number, y: number, target: HTMLElement = area()) {
  const r = target.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, button: 2 }),
  );
  await settle();
  return { x: r.left + x, y: r.top + y };
}

const basic = (rootAttrs = "", triggerAttrs = "") => `
  <button>Before</button>
  <zen-context-menu ${rootAttrs}>
    <div zenContextMenuTrigger ${triggerAttrs} style="display:block; width: 380px; height: 300px; border: 1px dashed">Right-click here</div>
    <ng-template zenContextMenuContent panelClass="zen-w-56">
      <zen-context-menu-label>Page</zen-context-menu-label>
      <zen-context-menu-separator />
      <zen-context-menu-item>Back</zen-context-menu-item>
      <zen-context-menu-item disabled>Forward</zen-context-menu-item>
      <zen-context-menu-item>Reload</zen-context-menu-item>
    </ng-template>
  </zen-context-menu>`;

describe("ContextMenu", () => {
  afterEach(async () => {
    await realUser.keyboard("{Escape}");
    await settle(20);
  });

  it("a right-click opens a role=menu at the pointer (side right, 2px off, start-aligned) and suppresses the native menu", async () => {
    await render(basic(), { imports });
    expect(area()).toHaveAttribute("data-state", "closed");
    const r = area().getBoundingClientRect();
    const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 30, button: 2 });
    area().dispatchEvent(ev);
    await settle();
    expect(ev.defaultPrevented).toBe(true);
    const menu = screen.getByRole("menu");
    expect(area()).toHaveAttribute("data-state", "open");
    expect(menu).toHaveAttribute("data-side", "right");
    expect(menu).toHaveAttribute("data-align", "start");
    const m = menu.getBoundingClientRect();
    expect(Math.round(m.left)).toBe(Math.round(r.left + 20 + 2));
    expect(Math.round(m.top)).toBe(Math.round(r.top + 30));
    expect(menu.className).toContain("zen-w-56");
    // Opened by pointer: the panel has focus (Radix).
    expect(active()).toBe(menu);
  });

  it("a second right-click inside the trigger moves the menu to the new point", async () => {
    await render(basic(), { imports });
    await rightClick(20, 20);
    const first = screen.getByRole("menu").getBoundingClientRect();
    // Through the modal backdrop, as a real right-click would land.
    const backdrop = document.querySelector<HTMLElement>(".cdk-overlay-backdrop")!;
    const r = area().getBoundingClientRect();
    backdrop.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 100, clientY: r.top + 250, button: 2 }),
    );
    await settle();
    expect(menus()).toHaveLength(1);
    // (A 224px panel in the 414px test viewport: x+100 is as far right as fits unflipped.)
    const second = screen.getByRole("menu").getBoundingClientRect();
    expect(Math.round(second.left)).toBe(Math.round(r.left + 102));
    expect(Math.round(second.top)).toBe(Math.round(r.top + 250));
    expect(second.left).not.toBe(first.left);
  });

  it("a right-click outside the trigger closes it", async () => {
    await render(basic(), { imports });
    await rightClick(20, 20);
    const backdrop = document.querySelector<HTMLElement>(".cdk-overlay-backdrop")!;
    const before = screen.getByRole("button", { name: "Before", hidden: true }).getBoundingClientRect();
    backdrop.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: before.left + 5, clientY: before.top + 5, button: 2 }));
    await settle();
    expect(menus()).toHaveLength(0);
    expect(area()).toHaveAttribute("data-state", "closed");
  });

  it("keyboard runs over the rows as in DropdownMenu, and Escape returns focus to what had it before", async () => {
    await render(basic(), { imports });
    const before = screen.getByRole("button", { name: "Before" });
    before.focus();
    await rightClick(20, 20);
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toBe(screen.getByRole("menuitem", { name: "Back" }));
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toBe(screen.getByRole("menuitem", { name: "Reload" })); // Forward is disabled
    await realUser.keyboard("{Escape}");
    await settle();
    expect(menus()).toHaveLength(0);
    expect(active()).toBe(before);
  });

  it("choosing a row emits (select) and closes; (openChange) reports both ways", async () => {
    @Component({
      imports,
      template: `
        <zen-context-menu (openChange)="log.set(log() + ($event ? 'o' : 'c'))">
          <div zenContextMenuTrigger style="display:block; width: 300px; height: 200px">Area</div>
          <ng-template zenContextMenuContent>
            <zen-context-menu-item (select)="chosen.set('reload')">Reload</zen-context-menu-item>
            <zen-context-menu-checkbox-item [(checked)]="bookmarks">Show bookmarks</zen-context-menu-checkbox-item>
          </ng-template>
        </zen-context-menu>`,
    })
    class Host {
      chosen = signal("");
      log = signal("");
      bookmarks = signal(false);
    }
    const { fixture } = await render(Host);
    await rightClick(10, 10);
    await realUser.click(screen.getByRole("menuitemcheckbox", { name: "Show bookmarks" }));
    await settle();
    expect(fixture.componentInstance.bookmarks()).toBe(true);
    expect(menus()).toHaveLength(0);
    await rightClick(10, 10);
    await realUser.click(screen.getByRole("menuitem", { name: "Reload" }));
    await settle();
    expect(fixture.componentInstance.chosen()).toBe("reload");
    expect(fixture.componentInstance.log()).toBe("ococ");
  });

  it("submenus work as in DropdownMenu", async () => {
    await render(
      `<zen-context-menu>
        <div zenContextMenuTrigger style="display:block; width: 380px; height: 300px">Area</div>
        <ng-template zenContextMenuContent>
          <zen-context-menu-item>Back</zen-context-menu-item>
          <zen-context-menu-sub>
            <zen-context-menu-sub-trigger>More tools</zen-context-menu-sub-trigger>
            <ng-template zenContextMenuSubContent>
              <zen-context-menu-item>Save page as…</zen-context-menu-item>
            </ng-template>
          </zen-context-menu-sub>
        </ng-template>
      </zen-context-menu>`,
      { imports },
    );
    await rightClick(10, 10);
    await realUser.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}");
    await settle();
    expect(menus()).toHaveLength(2);
    expect(active()).toBe(screen.getByRole("menuitem", { name: "Save page as…" }));
    await realUser.keyboard("{ArrowLeft}");
    await settle();
    expect(menus()).toHaveLength(1);
  });

  it("the menu key or Shift+F10 opens it at the focused element's bottom-start corner, first row active; focus returns there", async () => {
    await render(
      `<zen-context-menu>
        <div zenContextMenuTrigger style="display:block; padding: 20px">
          <button>Q3 report.pdf</button>
          <button>Invoice 1042.pdf</button>
        </div>
        <ng-template zenContextMenuContent>
          <zen-context-menu-item>Open</zen-context-menu-item>
          <zen-context-menu-item>Rename</zen-context-menu-item>
        </ng-template>
      </zen-context-menu>`,
      { imports },
    );
    const doc = screen.getByRole("button", { name: "Invoice 1042.pdf" });
    doc.focus();
    await realUser.keyboard("{Shift>}{F10}{/Shift}");
    await settle();
    const menu = screen.getByRole("menu");
    const d = doc.getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    expect(Math.round(m.left)).toBe(Math.round(d.left + 2));
    expect(Math.round(m.top)).toBe(Math.round(d.bottom));
    expect(active()).toBe(screen.getByRole("menuitem", { name: "Open" }));
    await realUser.keyboard("{Escape}");
    await settle();
    expect(active()).toBe(doc);
    // The menu key too.
    await realUser.keyboard("{ContextMenu}");
    await settle();
    expect(menus()).toHaveLength(1);
    expect(active()).toBe(screen.getByRole("menuitem", { name: "Open" }));
  });

  it("disabled: the native menu is left alone and nothing opens", async () => {
    await render(basic("", "disabled"), { imports });
    expect(area()).toHaveAttribute("data-disabled", "");
    const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 });
    area().dispatchEvent(ev);
    await settle();
    expect(ev.defaultPrevented).toBe(false);
    expect(menus()).toHaveLength(0);
  });

  it("touch: a 700 ms long-press opens it; moving cancels", async () => {
    await render(basic(), { imports });
    const r = area().getBoundingClientRect();
    const touch = (type: string) =>
      area().dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "touch", clientX: r.left + 40, clientY: r.top + 40 }));
    touch("pointerdown");
    await settle(300);
    touch("pointermove");
    await settle(600);
    expect(menus()).toHaveLength(0);
    touch("pointerdown");
    await settle(800);
    expect(menus()).toHaveLength(1);
    expect(Math.round(screen.getByRole("menu").getBoundingClientRect().left)).toBe(Math.round(r.left + 42));
  });

  it("non-modal: no backdrop; a right-click inside the trigger still moves it", async () => {
    await render(basic('[modal]="false"'), { imports });
    await rightClick(20, 20);
    expect(document.querySelector(".cdk-overlay-backdrop")).toBeNull();
    const p = await rightClick(100, 100);
    expect(menus()).toHaveLength(1);
    expect(Math.round(screen.getByRole("menu").getBoundingClientRect().left)).toBe(Math.round(p.x + 2));
  });
});

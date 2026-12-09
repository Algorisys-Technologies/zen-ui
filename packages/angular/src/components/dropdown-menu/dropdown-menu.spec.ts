import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
// Real input: the menu opens on pointer-DOWN and reads pointerType, and
// keys must reach the focused row through the real event path.
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./dropdown-menu";

const imports = [
  Button,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
];

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const menus = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]'));
const active = () => document.activeElement as HTMLElement;
const item = (name: string) => screen.getByRole("menuitem", { name });

const basic = (contentAttrs = "", rootAttrs = "") => `
  <div style="padding: 120px 40px">
    <zen-dropdown-menu ${rootAttrs}>
      <button zenButton zenDropdownMenuTrigger>Actions</button>
      <ng-template zenDropdownMenuContent ${contentAttrs}>
        <zen-dropdown-menu-label>My account</zen-dropdown-menu-label>
        <zen-dropdown-menu-separator />
        <zen-dropdown-menu-group>
          <zen-dropdown-menu-item>Profile <zen-dropdown-menu-shortcut>⇧P</zen-dropdown-menu-shortcut></zen-dropdown-menu-item>
          <zen-dropdown-menu-item disabled>Billing</zen-dropdown-menu-item>
          <zen-dropdown-menu-item>Settings</zen-dropdown-menu-item>
          <zen-dropdown-menu-item variant="destructive">Sign out</zen-dropdown-menu-item>
        </zen-dropdown-menu-group>
      </ng-template>
    </zen-dropdown-menu>
    <button>Elsewhere</button>
  </div>`;

describe("DropdownMenu", () => {
  afterEach(async () => {
    // Close anything a test left open, so overlays do not leak between tests.
    await realUser.keyboard("{Escape}");
    await settle(20);
  });

  it("wires the trigger and opens a labelled role=menu on pointer-down", async () => {
    await render(basic(), { imports });
    const trigger = screen.getByRole("button", { name: "Actions" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("data-state", "closed");
    expect(menus()).toHaveLength(0);

    await realUser.click(trigger);
    await settle();
    const menu = screen.getByRole("menu");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
    expect(menu.getAttribute("aria-labelledby")).toBe(trigger.id);
    expect(menu).toHaveAttribute("aria-orientation", "vertical");
    expect(menu).toHaveAttribute("data-side", "bottom");
    expect(menu).toHaveAttribute("data-align", "center");
    // Opened by pointer: the panel has focus, no row is highlighted (Radix).
    expect(active()).toBe(menu);
    expect(menu.querySelector("[data-highlighted]")).toBeNull();
    expect(screen.getAllByRole("menuitem")).toHaveLength(4);
    expect(screen.getByRole("group")).toBeTruthy();
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "horizontal");
  });

  it("renders React's classes: content, item variants, label, separator, shortcut", async () => {
    await render(basic('panelClass="extra-panel"'), { imports });
    await realUser.click(screen.getByRole("button", { name: "Actions" }));
    await settle();
    const menu = screen.getByRole("menu");
    expect(menu.className).toContain("zen-min-w-32");
    expect(menu.className).toContain("extra-panel");
    expect(item("Sign out").className).toContain("zen-text-zen-error");
    expect(item("Settings").className).toContain("data-[highlighted]:zen-bg-zen-muted");
    expect(item("Billing")).toHaveAttribute("data-disabled", "");
    expect(item("Billing")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("My account").className).toContain("zen-font-semibold");
    expect(screen.getByRole("separator").className).toContain("zen-h-px");
    expect(screen.getByText("⇧P").className).toContain("zen-ml-auto");
  });

  it("Enter on the trigger opens with the first row focused; arrows skip disabled rows and stop at the ends", async () => {
    await render(basic(), { imports });
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await realUser.keyboard("{Enter}");
    await settle();
    expect(active()).toBe(item("Profile ⇧P"));
    expect(active()).toHaveAttribute("data-highlighted", "");
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toBe(item("Settings")); // Billing is disabled
    expect(item("Profile ⇧P")).not.toHaveAttribute("data-highlighted");
    await realUser.keyboard("{ArrowDown}{ArrowDown}");
    expect(active()).toBe(item("Sign out")); // no loop by default
    await realUser.keyboard("{Home}");
    expect(active()).toBe(item("Profile ⇧P"));
    await realUser.keyboard("{End}");
    expect(active()).toBe(item("Sign out"));
    await realUser.keyboard("{ArrowUp}");
    expect(active()).toBe(item("Settings"));
  });

  it("ArrowDown on the trigger opens too; `loop` wraps; Tab is held inside", async () => {
    await render(basic("loop"), { imports });
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await realUser.keyboard("{ArrowDown}");
    await settle();
    expect(active()).toBe(item("Profile ⇧P"));
    await realUser.keyboard("{ArrowUp}");
    expect(active()).toBe(item("Sign out"));
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toBe(item("Profile ⇧P"));
    await realUser.keyboard("{Tab}");
    expect(active()).toBe(item("Profile ⇧P"));
    expect(menus()).toHaveLength(1);
  });

  it("typeahead moves to the next row starting with the typed letter", async () => {
    await render(basic(), { imports });
    screen.getByRole("button", { name: "Actions" }).focus();
    await realUser.keyboard("{Enter}");
    await settle();
    // Typeahead keys are DISPATCHED, in one task where they must share a search
    // buffer: two real key round trips took over a second under a loaded full
    // run, the 1 s reset fell between "b" and "p", and "p" alone matched
    // Profile. The "s" moves prove dispatched keys reach the menu, so the
    // stay-put assertions below are not vacuous. (The waits only need the reset
    // to HAVE happened, which a slow machine makes surer; the last key is real.)
    const key = (k: string) => active().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    key("s");
    expect(active()).toBe(item("Settings"));
    key("s");
    expect(active()).toBe(item("Sign out"));
    await settle(1100); // the search buffer resets after 1 s (Radix)
    key("b"); // "Billing" is disabled: not a candidate
    expect(active()).toBe(item("Sign out"));
    key("p");
    expect(active()).toBe(item("Sign out")); // "bp" matches nothing: stay put
    await settle(1100);
    await realUser.keyboard("p");
    expect(active()).toBe(item("Profile ⇧P"));
  });

  it("Escape closes and returns focus to the trigger", async () => {
    await render(basic(), { imports });
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await realUser.keyboard("{Enter}");
    await settle();
    await realUser.keyboard("{Escape}");
    await settle();
    expect(menus()).toHaveLength(0);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(active()).toBe(trigger);
  });

  it("choosing a row emits (select), closes the menu and refocuses the trigger; preventDefault keeps it open", async () => {
    @Component({
      imports,
      template: `
        <zen-dropdown-menu>
          <button zenButton zenDropdownMenuTrigger>Open</button>
          <ng-template zenDropdownMenuContent>
            <zen-dropdown-menu-item (select)="chosen.set(chosen() + 'a')">Close me</zen-dropdown-menu-item>
            <zen-dropdown-menu-item (select)="$event.preventDefault(); chosen.set(chosen() + 'b')">Stay open</zen-dropdown-menu-item>
            <zen-dropdown-menu-item disabled (select)="chosen.set(chosen() + 'x')">Never</zen-dropdown-menu-item>
          </ng-template>
        </zen-dropdown-menu>`,
    })
    class Host {
      chosen = signal("");
    }
    const { fixture } = await render(Host);
    const trigger = screen.getByRole("button", { name: "Open" });
    await realUser.click(trigger);
    await settle();
    await realUser.click(item("Stay open"));
    await settle();
    expect(fixture.componentInstance.chosen()).toBe("b");
    expect(menus()).toHaveLength(1);
    // Enter selects the focused row (it has focus after the click above).
    await realUser.keyboard("{ArrowUp}{Enter}");
    await settle();
    expect(fixture.componentInstance.chosen()).toBe("ba");
    expect(menus()).toHaveLength(0);
    expect(active()).toBe(trigger);
  });

  it("checkbox and radio rows: roles, aria-checked, data-state, two-way binding", async () => {
    @Component({
      imports,
      template: `
        <zen-dropdown-menu>
          <button zenButton zenDropdownMenuTrigger>View</button>
          <ng-template zenDropdownMenuContent>
            <zen-dropdown-menu-checkbox-item [(checked)]="toolbar">Toolbar</zen-dropdown-menu-checkbox-item>
            <zen-dropdown-menu-radio-group [(value)]="position">
              <zen-dropdown-menu-radio-item value="top">Top</zen-dropdown-menu-radio-item>
              <zen-dropdown-menu-radio-item value="bottom" [closeOnSelect]="false">Bottom</zen-dropdown-menu-radio-item>
            </zen-dropdown-menu-radio-group>
          </ng-template>
        </zen-dropdown-menu>`,
    })
    class Host {
      toolbar = signal(true);
      position = signal("top");
    }
    const { fixture } = await render(Host);
    const trigger = screen.getByRole("button", { name: "View" });
    await realUser.click(trigger);
    await settle();
    const box = screen.getByRole("menuitemcheckbox", { name: "Toolbar" });
    expect(box).toHaveAttribute("aria-checked", "true");
    expect(box).toHaveAttribute("data-state", "checked");
    expect(box.querySelector("svg")).not.toBeNull();
    expect(screen.getByRole("menuitemradio", { name: "Top" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Bottom" })).toHaveAttribute("data-state", "unchecked");

    // closeOnSelect=false: the menu stays open and the choice moves.
    await realUser.click(screen.getByRole("menuitemradio", { name: "Bottom" }));
    await settle();
    expect(fixture.componentInstance.position()).toBe("bottom");
    expect(menus()).toHaveLength(1);
    expect(screen.getByRole("menuitemradio", { name: "Bottom" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Top" })).toHaveAttribute("aria-checked", "false");

    // A checkbox row toggles and (by default) closes the menu.
    await realUser.click(screen.getByRole("menuitemcheckbox", { name: "Toolbar" }));
    await settle();
    expect(fixture.componentInstance.toolbar()).toBe(false);
    expect(menus()).toHaveLength(0);
  });

  const withSub = `
    <div style="padding: 40px">
      <zen-dropdown-menu>
        <button zenButton zenDropdownMenuTrigger>File</button>
        <ng-template zenDropdownMenuContent align="start">
          <zen-dropdown-menu-item>New file</zen-dropdown-menu-item>
          <zen-dropdown-menu-sub>
            <zen-dropdown-menu-sub-trigger>Share</zen-dropdown-menu-sub-trigger>
            <ng-template zenDropdownMenuSubContent>
              <zen-dropdown-menu-item>Email</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Slack</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu-sub>
          <zen-dropdown-menu-item>Delete</zen-dropdown-menu-item>
        </ng-template>
      </zen-dropdown-menu>
    </div>`;

  it("submenu by keyboard: ArrowRight opens it on its first row, ArrowLeft closes it back, Escape closes everything", async () => {
    await render(withSub, { imports });
    const trigger = screen.getByRole("button", { name: "File" });
    trigger.focus();
    await realUser.keyboard("{Enter}");
    await settle();
    await realUser.keyboard("{ArrowDown}");
    const share = item("Share");
    expect(active()).toBe(share);
    expect(share).toHaveAttribute("aria-haspopup", "menu");
    expect(share).toHaveAttribute("aria-expanded", "false");

    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(menus()).toHaveLength(2);
    const sub = menus()[1];
    expect(share).toHaveAttribute("aria-expanded", "true");
    expect(share).toHaveAttribute("data-state", "open");
    expect(share.getAttribute("aria-controls")).toBe(sub.id);
    expect(sub.getAttribute("aria-labelledby")).toBe(share.id);
    expect(sub).toHaveAttribute("data-side", "right");
    expect(active()).toBe(item("Email"));
    // Flush against its trigger (sideOffset 0, align start), as in Radix.
    const s = share.getBoundingClientRect();
    const r = sub.getBoundingClientRect();
    expect(Math.round(r.left)).toBe(Math.round(s.right));
    expect(Math.abs(r.top - s.top)).toBeLessThanOrEqual(1);

    await realUser.keyboard("{ArrowLeft}");
    await settle();
    expect(menus()).toHaveLength(1);
    expect(active()).toBe(share);

    await realUser.keyboard("{Enter}");
    await settle();
    expect(active()).toBe(item("Email"));
    await realUser.keyboard("{Escape}");
    await settle();
    expect(menus()).toHaveLength(0);
    expect(active()).toBe(trigger);
  });

  it("submenu by pointer: hover opens it, a sibling row closes it", async () => {
    await render(withSub, { imports });
    await realUser.click(screen.getByRole("button", { name: "File" }));
    await settle();
    await realUser.hover(item("Share"));
    await settle(250);
    expect(menus()).toHaveLength(2);
    // Opened by hover: focus stays on the sub-trigger (Radix).
    expect(active()).toBe(item("Share"));
    await realUser.hover(item("Email"));
    await settle();
    expect(active()).toBe(item("Email"));
    await realUser.hover(item("Delete"));
    await settle();
    expect(menus()).toHaveLength(1);
    expect(active()).toBe(item("Delete"));
  });

  it("modal (default): an outside click closes and refocuses the trigger; non-modal leaves focus where it went", async () => {
    await render(basic(), { imports });
    const trigger = screen.getByRole("button", { name: "Actions" });
    await realUser.click(trigger);
    await settle();
    expect(document.querySelector(".cdk-overlay-backdrop")).not.toBeNull();
    // Radix's hideOthers: the page behind a modal menu is out of the a11y tree.
    expect(trigger.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByRole("menu").closest('[aria-hidden="true"]')).toBeNull();
    (document.querySelector(".cdk-overlay-backdrop") as HTMLElement).click();
    await settle();
    expect(menus()).toHaveLength(0);
    expect(active()).toBe(trigger);
    expect(document.querySelectorAll('[aria-hidden="true"]:not(svg)')).toHaveLength(0);
  });

  it("non-modal: no backdrop, and an outside click keeps the focus it moved", async () => {
    await render(basic("", '[modal]="false"'), { imports });
    const trigger = screen.getByRole("button", { name: "Actions" });
    await realUser.click(trigger);
    await settle();
    expect(document.querySelector(".cdk-overlay-backdrop")).toBeNull();
    expect(trigger.closest('[aria-hidden="true"]')).toBeNull();
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    await realUser.click(elsewhere);
    await settle();
    expect(menus()).toHaveLength(0);
    expect(active()).toBe(elsewhere);
  });

  it("[(open)] is two-way and controls the menu", async () => {
    @Component({
      imports,
      template: `
        <zen-dropdown-menu [(open)]="open">
          <button zenButton zenDropdownMenuTrigger>Ctl</button>
          <ng-template zenDropdownMenuContent><zen-dropdown-menu-item>One</zen-dropdown-menu-item></ng-template>
        </zen-dropdown-menu>`,
    })
    class Host {
      open = signal(false);
    }
    const { fixture } = await render(Host);
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await settle();
    expect(menus()).toHaveLength(1);
    await realUser.keyboard("{Escape}");
    await settle();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it("RTL: the submenu opens with ArrowLeft on the left side, and ArrowRight closes it", async () => {
    await render(`<div dir="rtl" style="padding: 40px 20px">${withSub}</div>`, { imports });
    screen.getByRole("button", { name: "File" }).focus();
    await realUser.keyboard("{Enter}");
    await settle();
    await realUser.keyboard("{ArrowDown}");
    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(menus()).toHaveLength(1);
    await realUser.keyboard("{ArrowLeft}");
    await settle();
    expect(menus()).toHaveLength(2);
    const sub = menus()[1];
    expect(sub).toHaveAttribute("data-side", "left");
    expect(sub.getBoundingClientRect().right).toBeLessThanOrEqual(item("Share").getBoundingClientRect().left);
    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(menus()).toHaveLength(1);
    expect(active()).toBe(item("Share"));
  });
});

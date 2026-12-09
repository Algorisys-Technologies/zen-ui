import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ShellBar, type ShellBarItem, type ShellBarMenuItem, type ShellBarProfile } from "./shellbar";
import { DropdownMenuCheckboxItem } from "../dropdown-menu/dropdown-menu";

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const ITEMS: ShellBarItem[] = [
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "inbox", label: "Inbox", icon: "inbox" },
  { id: "files", label: "Files", icon: "folder" },
  { id: "team", label: "Team", icon: "users" },
  { id: "settings", label: "Settings", icon: "cog" },
];
const PROFILE_MENU: ShellBarMenuItem[] = [
  { id: "profile", label: "My profile", icon: "eye" },
  { id: "signout", label: "Sign out", icon: "lock", separatorBefore: true },
];
const PROFILE: ShellBarProfile = { name: "Rajesh Pillai", menuItems: PROFILE_MENU };

const bar = (width: number, attrs = "", inner = "") =>
  `<div style="width: ${width}px"><zen-shell-bar primaryTitle="Purchase Orders" secondaryTitle="Northwind" ${attrs}>${inner}</zen-shell-bar></div>`;

/** Buttons a user can reach (not the hidden measuring row), by name. */
const reachable = (root: HTMLElement) =>
  within(root).getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent!.trim());

describe("ShellBar", () => {
  it("renders a <header> named by primaryTitle, with titles, items, search, bell and profile at full width", async () => {
    await render(bar(1200, `searchable [items]="items" [notificationCount]="3" [profile]="profile" class="zen-shadow-sm"`), {
      imports: [ShellBar],
      componentProperties: { items: ITEMS, profile: PROFILE },
    });
    await settle();
    const host = document.querySelector("zen-shell-bar") as HTMLElement;
    expect(getComputedStyle(host).display).toBe("contents");
    expect(host).not.toHaveAttribute("class");
    const header = host.querySelector("header")!;
    expect(header).toHaveAttribute("aria-label", "Purchase Orders");
    expect(header).toHaveClass("zen-border-b", "zen-px-3", "zen-shadow-sm");
    expect(screen.getByText("Purchase Orders")).toHaveClass("zen-font-semibold");
    expect(screen.getByText("Northwind")).toHaveClass("zen-text-xs");
    expect(reachable(header)).toEqual(["Calendar", "Inbox", "Files", "Team", "Settings", "Notifications, 3 unread", "Rajesh Pillai"]);
    // The search field, labelled by its placeholder.
    const search = screen.getByRole("searchbox", { name: "Search" });
    expect(search).toHaveAttribute("placeholder", "Search");
    expect(search.closest("form")).toHaveAttribute("role", "search");
    // Badge with the count, hidden from AT (the count is in the bell's name).
    const badge = screen.getByText("3");
    expect(badge).toHaveAttribute("aria-hidden", "true");
    // Initials in the avatar.
    expect(screen.getByText("RP")).toBeInTheDocument();
    // 56px tall row.
    expect((header.firstElementChild as HTMLElement).getBoundingClientRect().height).toBe(56);
  });

  it("aria-label wins over primaryTitle and lands on the header, not the host; 99+ caps the badge", async () => {
    await render(bar(900, `aria-label="Main header" [notificationCount]="250"`), { imports: [ShellBar] });
    const host = document.querySelector("zen-shell-bar")!;
    expect(host).not.toHaveAttribute("aria-label");
    expect(host.querySelector("header")).toHaveAttribute("aria-label", "Main header");
    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("collapses items that do not fit into a ••• menu whose rows run the item; pinned items stay", async () => {
    const log: string[] = [];
    const items: ShellBarItem[] = [
      { id: "settings", label: "Settings", icon: "cog", overflow: "never", onSelect: () => log.push("settings") },
      ...ITEMS.filter((i) => i.id !== "settings").map((i) => ({ ...i, onSelect: () => log.push(i.id) })),
    ];
    await render(bar(300, `[items]="items" [profile]="profile"`), {
      imports: [ShellBar],
      componentProperties: { items, profile: PROFILE },
    });
    await settle();
    const header = document.querySelector("header")!;
    const names = reachable(header);
    expect(names[0]).toBe("Settings");
    expect(names).toContain("More actions");
    // Nothing leaves the bar.
    const row = header.firstElementChild as HTMLElement;
    for (const b of within(header).getAllByRole("button")) {
      expect(b.getBoundingClientRect().right).toBeLessThanOrEqual(row.getBoundingClientRect().right + 0.5);
    }
    const onBar = names.filter((n) => ITEMS.some((i) => i.label === n));
    await realUser.click(screen.getByRole("button", { name: "More actions" }));
    const menu = await screen.findByRole("menu");
    const rows = within(menu).getAllByRole("menuitem").map((m) => m.textContent!.trim());
    // Every item is on the bar or in the menu, once.
    expect([...onBar, ...rows].sort()).toEqual(ITEMS.map((i) => i.label).sort());
    await realUser.click(within(menu).getAllByRole("menuitem").at(-1)!);
    expect(log).toEqual(["team"]);
  });

  it("the search field submits (search) with its value; the native search event does not leak out", async () => {
    const got: unknown[] = [];
    await render(bar(1000, `searchable (search)="got.push($event)"`), {
      imports: [ShellBar],
      componentProperties: { got },
    });
    await settle();
    const field = screen.getByRole("searchbox", { name: "Search" });
    await realUser.type(field, "acme{Enter}");
    expect(got).toEqual(["acme"]);
  });

  it("below 640px the search is a magnifier that opens an overlay; Escape closes it and focus returns", async () => {
    await render(bar(480, `searchable searchPlaceholder="Find orders"`), { imports: [ShellBar] });
    await settle();
    expect(screen.queryByRole("searchbox")).toBeNull();
    const trigger = screen.getByRole("button", { name: "Find orders" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await realUser.click(trigger);
    const field = await screen.findByRole("searchbox", { name: "Find orders" });
    await settle();
    expect(field).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    // The overlay covers the bar.
    const overlay = field.closest("form")!.parentElement!;
    const row = document.querySelector("header")!.firstElementChild as HTMLElement;
    expect(overlay.getBoundingClientRect().width).toBe(row.getBoundingClientRect().width);
    await realUser.keyboard("{Escape}");
    await settle();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(trigger).toHaveFocus();
    // The close button closes it too.
    await realUser.click(trigger);
    await realUser.click(await screen.findByRole("button", { name: "Close search" }));
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("widening past 640px brings the field back and drops an open overlay", async () => {
    await render(bar(480, `searchable`), { imports: [ShellBar] });
    await settle();
    await realUser.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByRole("searchbox");
    (document.querySelector("zen-shell-bar")!.parentElement as HTMLElement).style.width = "900px";
    await settle();
    await settle();
    expect(screen.getAllByRole("searchbox")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Close search" })).toBeNull();
    // Narrowing again shows the magnifier, closed — the overlay was dropped, not just hidden.
    (document.querySelector("zen-shell-bar")!.parentElement as HTMLElement).style.width = "480px";
    await settle();
    await settle();
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("a search template replaces the field and is told when the bar is compact", async () => {
    await render(
      `<ng-template #palette let-bar><button data-testid="palette">{{ bar.compact ? "icon" : "Search…" }}</button></ng-template>
       <div style="width: 900px"><zen-shell-bar primaryTitle="A" searchable [search]="palette" /></div>
       <div style="width: 480px"><zen-shell-bar primaryTitle="B" [search]="palette" /></div>`,
      { imports: [ShellBar] },
    );
    await settle();
    await settle();
    expect(screen.getAllByTestId("palette").map((b) => b.textContent!.trim())).toEqual(["Search…", "icon"]);
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getAllByTestId("palette")[0]!.parentElement).toHaveAttribute("data-shellbar-search");
  });

  it("menuItems turn the title into a product switcher", async () => {
    const log: string[] = [];
    const products: ShellBarMenuItem[] = [
      { id: "orders", label: "Purchase Orders", icon: "file" },
      { id: "reports", label: "Reports", separatorBefore: true, onSelect: () => log.push("reports") },
    ];
    await render(bar(900, `[menuItems]="products"`), { imports: [ShellBar], componentProperties: { products } });
    const trigger = screen.getByRole("button", { name: /Purchase Orders/ });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await realUser.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(Array.from(menu.children).map((c) => c.getAttribute("role"))).toEqual(["menuitem", "separator", "menuitem"]);
    await realUser.click(screen.getByRole("menuitem", { name: "Reports" }));
    expect(log).toEqual(["reports"]);
  });

  it("listening draws the bell and makes the logo a Home button; neither appears otherwise", async () => {
    const log: string[] = [];
    await render(
      `<zen-shell-bar primaryTitle="A" (notificationsClick)="log.push('bell')" (logoClick)="log.push('logo')"><b logo>Z</b></zen-shell-bar>
       <zen-shell-bar primaryTitle="B"><b logo>Y</b></zen-shell-bar>`,
      { imports: [ShellBar], componentProperties: { log } },
    );
    const [a, b] = Array.from(document.querySelectorAll("header"));
    await realUser.click(within(a!).getByRole("button", { name: "Notifications" }));
    await realUser.click(within(a!).getByRole("button", { name: "Home" }));
    expect(log).toEqual(["bell", "logo"]);
    expect(within(a!).getByRole("button", { name: "Home" })).toContainElement(screen.getByText("Z"));
    expect(within(b!).queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText("Y").parentElement!.tagName).toBe("SPAN");
  });

  it("the profile menu has the name as heading, then the rows; a profile without a menu is a button", async () => {
    const clicks: string[] = [];
    await render(
      bar(390, `[profile]="profile"`) + bar(390, `[profile]="plain"`),
      {
        imports: [ShellBar],
        componentProperties: { profile: PROFILE, plain: { name: "Ada Lovelace", initials: "AL", onClick: () => clicks.push("plain") } },
      },
    );
    const [a, b] = Array.from(document.querySelectorAll("header"));
    const trigger = within(a!).getByRole("button", { name: "Rajesh Pillai" });
    await realUser.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(Array.from(menu.children).map((c) => c.getAttribute("role") ?? c.textContent!.trim())).toEqual([
      "Rajesh Pillai",
      "separator",
      "menuitem",
      "separator",
      "menuitem",
    ]);
    // End-aligned under the trigger.
    expect(Math.abs(menu.getBoundingClientRect().right - trigger.getBoundingClientRect().right)).toBeLessThan(1.5);
    await realUser.keyboard("{Escape}");
    const plain = within(b!).getByRole("button", { name: "Ada Lovelace" });
    expect(plain).not.toHaveAttribute("aria-haspopup");
    expect(plain).toHaveTextContent("AL");
    await realUser.click(plain);
    expect(clicks).toEqual(["plain"]);
  });

  it("profile.menu is a template of DropdownMenu parts rendered inside the profile menu", async () => {
    await render(
      `<ng-template #settings><zen-dropdown-menu-checkbox-item [(checked)]="compact">Compact</zen-dropdown-menu-checkbox-item></ng-template>
       <div style="width: 900px"><zen-shell-bar primaryTitle="A" [profile]="{ name: 'Rajesh Pillai', menu: settings }" /></div>`,
      { imports: [ShellBar, DropdownMenuCheckboxItem], componentProperties: { compact: false } },
    );
    await realUser.click(screen.getByRole("button", { name: "Rajesh Pillai" }));
    const item = await screen.findByRole("menuitemcheckbox", { name: "Compact" });
    expect(item).toHaveAttribute("aria-checked", "false");
    await realUser.click(item);
    // Selecting closes the menu, as a menu item does.
    expect(screen.queryByRole("menu")).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "Rajesh Pillai" }));
    expect(await screen.findByRole("menuitemcheckbox", { name: "Compact" })).toHaveAttribute("aria-checked", "true");
  });

  it("the measuring row is out of the tab order and the accessibility tree", async () => {
    await render(bar(1200, `[items]="items"`), { imports: [ShellBar], componentProperties: { items: ITEMS } });
    await settle();
    const header = document.querySelector("header")!;
    const row = header.querySelector("[aria-hidden=true].zen-absolute") as HTMLElement;
    expect(row.querySelectorAll("button")).toHaveLength(5);
    expect(getComputedStyle(row).visibility).toBe("hidden");
    expect(within(header).getAllByRole("button")).toHaveLength(5);
  });
});

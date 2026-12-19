import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarHeaderLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarMenuSubLabel,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "./sidebar";

const imports = [
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarHeaderLabel,
  SidebarMenuBadge,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarMenuSubLabel,
  SidebarTrigger,
];

const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
/** Wait out the width / grid-rows transitions (the sidebar clock is --zen-duration-fast). */
const afterMotion = () => settle(400);
const aside = () => document.querySelector<HTMLElement>("aside")!;
const width = (el: Element) => Math.round(el.getBoundingClientRect().width);
const panel = () => document.querySelector<HTMLElement>("zen-popover-panel");

const rail = `
  <div style="display: flex; height: 320px; width: 400px">
    <aside zenSidebar>
      <zen-sidebar-header>
        <button zenSidebarTrigger></button>
        <strong>Acme</strong>
      </zen-sidebar-header>
      <zen-sidebar-content>
        <zen-sidebar-group>
          <zen-sidebar-group-label>Main</zen-sidebar-group-label>
          <ul zenSidebarMenu>
            <li zenSidebarMenuItem>
              <button zenSidebarMenuButton active class="extra"><svg width="16" height="16"></svg><span>Dashboard</span></button>
            </li>
            <li zenSidebarMenuItem>
              <zen-sidebar-menu-sub label="Reports" [badge]="badge" [open]="open()" (openChange)="onOpen($event)">
                <svg icon width="16" height="16"></svg>
                <li zenSidebarMenuSubLabel>Views</li>
                <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#sales" active>Sales</a></li>
                <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#forecast">Forecast</a></li>
              </zen-sidebar-menu-sub>
            </li>
          </ul>
        </zen-sidebar-group>
      </zen-sidebar-content>
      <zen-sidebar-footer><button zenSidebarMenuButton><span>Settings</span></button></zen-sidebar-footer>
    </aside>
    <div style="flex: 1">Page</div>
  </div>`;

function renderRail(opts: { provider?: string; open?: boolean | undefined; badge?: number } = {}) {
  const collapsedLog: boolean[] = [];
  const openLog: boolean[] = [];
  const open = signal<boolean | undefined>(opts.open);
  return render(
    `<zen-sidebar-provider ${opts.provider ?? ""} (collapsedChange)="onCollapsed($event)">${rail}</zen-sidebar-provider>`,
    {
      imports,
      componentProperties: {
        open,
        badge: opts.badge,
        onCollapsed: (v: boolean) => collapsedLog.push(v),
        onOpen: (v: boolean) => {
          open.set(v);
          openLog.push(v);
        },
      },
    },
  ).then((r) => ({ ...r, collapsedLog, openLog }));
}

const ngErrors: string[] = [];
let spy: ReturnType<typeof vi.spyOn>;

describe("Sidebar", () => {
  beforeEach(async () => {
    ngErrors.length = 0;
    const orig = console.error;
    spy = vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => {
      const msg = a.map(String).join(" ");
      if (msg.includes("NG0")) ngErrors.push(msg);
      orig(...a);
    });
    // Park the real pointer where nothing renders (it stays where the last spec left it).
    const park = document.createElement("div");
    park.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
    document.body.append(park);
    await realUser.hover(park);
    park.remove();
  });
  afterEach(() => {
    spy.mockRestore();
    expect(ngErrors).toEqual([]);
  });

  it("renders React's DOM: an <aside> 256px wide, list parts on native elements", async () => {
    await renderRail();
    expect(aside().tagName).toBe("ASIDE");
    expect(width(aside())).toBe(256);
    expect(aside()).not.toHaveAttribute("data-collapsed");
    expect(aside()).not.toHaveAttribute("inert");
    const ul = document.querySelector("ul[zenSidebarMenu]")!;
    expect(getComputedStyle(ul).listStyleType).toBe("none");
    expect(getComputedStyle(ul).paddingInlineStart).toBe("0px");
    const dash = screen.getByRole("button", { name: "Dashboard" });
    expect(dash).toHaveAttribute("data-active", "true");
    expect(dash.className).toContain("extra");
    expect(dash.className).toContain("zen-bg-zen-primary-soft");
    expect(getComputedStyle(document.querySelector("zen-sidebar-group-label")!).display).toBe("block");
  });

  it("the trigger is named, toggles the rail to 64px and back, and reports through (collapsedChange)", async () => {
    const { collapsedLog } = await renderRail();
    const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
    expect(trigger).toHaveAttribute("data-sidebar-trigger");
    expect(trigger.querySelector("svg")).not.toBeNull();
    await realUser.click(trigger);
    expect(aside()).toHaveAttribute("data-collapsed", "true");
    // Moving: rows keep to one line until the width arrives.
    expect(aside()).toHaveAttribute("data-transitioning", "true");
    await afterMotion();
    expect(aside()).not.toHaveAttribute("data-transitioning");
    expect(width(aside())).toBe(64);
    expect(collapsedLog).toEqual([true]);
    // Faded, not removed: the row keeps its accessible name.
    const label = screen.getByRole("button", { name: "Dashboard" }).querySelector("span")!;
    expect(getComputedStyle(label).opacity).toBe("0");
    // On the rail the 16px icon sits dead centre of the 64px rail.
    const icon = screen.getByRole("button", { name: "Dashboard" }).querySelector("svg")!.getBoundingClientRect();
    expect(Math.round(icon.left - aside().getBoundingClientRect().left + icon.width / 2)).toBe(32);
    await realUser.click(trigger);
    await afterMotion();
    expect(width(aside())).toBe(256);
    expect(collapsedLog).toEqual([true, false]);
  });

  it("a caller's aria-label and projected icon replace the trigger's defaults", async () => {
    await render(
      `<zen-sidebar-provider><button zenSidebarTrigger aria-label="Menu"><i>≡</i></button></zen-sidebar-provider>`,
      { imports },
    );
    const t = screen.getByRole("button", { name: "Menu" });
    expect(t.querySelector("svg")).toBeNull();
    expect(t.querySelector("i")).not.toBeNull();
  });

  it("defaultCollapsed starts on the rail; [collapsed] controls it", async () => {
    await renderRail({ provider: "defaultCollapsed" });
    expect(width(aside())).toBe(64);
    expect(aside()).toHaveAttribute("data-collapsed", "true");
  });

  it('collapseMode="hidden" hides it entirely and makes it inert', async () => {
    await renderRail({ provider: 'collapseMode="hidden"' });
    await realUser.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    await afterMotion();
    expect(width(aside())).toBe(0);
    expect(aside()).toHaveAttribute("inert", "");
  });

  it("SidebarMenuSub discloses inline and reports (openChange); the badge sits before the chevron", async () => {
    const { openLog } = await renderRail({ badge: 3 });
    const row = screen.getByRole("button", { name: /Reports/ });
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(row).not.toHaveAttribute("aria-haspopup");
    expect(row.querySelector("[data-sidebar-badge]")?.textContent).toBe("3");
    expect(row.querySelector("svg[icon]")).not.toBeNull();
    expect(screen.queryByRole("link", { name: "Sales" })).toBeNull();
    await realUser.click(row);
    await afterMotion();
    expect(row).toHaveAttribute("aria-expanded", "true");
    const sales = screen.getByRole("link", { name: "Sales" });
    expect(sales).toHaveAttribute("data-active", "true");
    expect(sales.closest("ul")).toHaveAttribute("data-sidebar", "menu-sub");
    expect(document.querySelector("li[zenSidebarMenuSubLabel]")).toHaveAttribute("role", "presentation");
    expect(openLog).toEqual([true]);
    // Eased open: the track reached 1fr and the list has height.
    expect(sales.closest("ul")!.getBoundingClientRect().height).toBeGreaterThan(40);
    await realUser.click(row);
    await afterMotion();
    expect(openLog).toEqual([true, false]);
    expect(screen.queryByRole("link", { name: "Sales" })).toBeNull();
  });

  it("collapsing re-hosts the SAME children into a flyout; the app's open group is never closed for it", async () => {
    const { openLog } = await renderRail({ open: true });
    await afterMotion();
    expect(screen.getByRole("link", { name: "Sales" })).toBeVisible();
    await realUser.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    await afterMotion();
    const row = screen.getByRole("button", { name: /Reports/ });
    expect(row).toHaveAttribute("aria-haspopup", "dialog");
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Sales" })).toBeNull();

    await realUser.click(row);
    await settle();
    const dialog = panel()!;
    expect(dialog).not.toBeNull();
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(dialog.textContent).toContain("Reports");
    expect(dialog.querySelectorAll("a").length).toBe(2);
    // To the right of the rail, top-aligned with the row.
    expect(Math.round(dialog.getBoundingClientRect().left)).toBeGreaterThanOrEqual(Math.round(row.getBoundingClientRect().right));
    expect(Math.abs(dialog.getBoundingClientRect().top - row.getBoundingClientRect().top)).toBeLessThan(2);

    // Pressing the row again closes it, rather than closing then reopening.
    await realUser.click(row);
    await settle();
    expect(panel()).toBeNull();
    expect(row).toHaveAttribute("aria-expanded", "false");

    // Expanding brings the children back inline, the group still open.
    await realUser.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    await afterMotion();
    expect(screen.getByRole("link", { name: "Sales" })).toBeVisible();
    expect(openLog).toEqual([]);
  });

  it("the children survive a flyout opened while the inline list is still closing", async () => {
    await renderRail({ open: true });
    await afterMotion();
    await realUser.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    // Straight away: the inline list is still easing shut.
    screen.getByRole("button", { name: /Reports/ }).click();
    await settle();
    expect(panel()?.querySelectorAll("a").length).toBe(2);
    await afterMotion();
    expect(panel()?.querySelectorAll("a").length).toBe(2);
    await realUser.keyboard("{Escape}");
    await settle();
    expect(panel()).toBeNull();
    // Focus goes back to the row (there is no Popover trigger).
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Reports/ }));
    await realUser.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    await afterMotion();
    expect(screen.getAllByRole("link", { name: /Sales|Forecast/ }).length).toBe(2);
  });

  it("overlay: starts closed, opens over the content taking focus, and closes on Esc (focus back), outside press and link", async () => {
    await render(
      `<zen-sidebar-provider [overlay]="true">
        <div style="display: flex; height: 320px; width: 380px">
          <aside zenSidebar>
            <ul zenSidebarMenu>
              <li zenSidebarMenuItem><a zenSidebarMenuButton href="#home"><span>Home</span></a></li>
            </ul>
          </aside>
          <div style="flex: 1; display: flex"><button zenSidebarTrigger></button><button style="margin-left: auto">Elsewhere</button></div>
        </div>
      </zen-sidebar-provider>`,
      { imports },
    );
    await settle(100);
    expect(aside()).toHaveAttribute("data-overlay", "");
    expect(aside()).toHaveAttribute("data-collapsed", "true");
    expect(aside()).toHaveAttribute("inert", "");
    expect(getComputedStyle(aside()).visibility).toBe("hidden");
    // Takes no room in the row: the content starts where the aside does.
    const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
    expect(Math.round(trigger.getBoundingClientRect().left)).toBe(Math.round(aside().parentElement!.getBoundingClientRect().left));

    await realUser.click(trigger);
    await afterMotion();
    expect(aside()).not.toHaveAttribute("inert");
    expect(getComputedStyle(aside()).visibility).toBe("visible");
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Home" }));
    await realUser.keyboard("{Escape}");
    await afterMotion();
    expect(aside()).toHaveAttribute("data-collapsed", "true");
    expect(document.activeElement).toBe(trigger);

    await realUser.click(trigger);
    await afterMotion();
    await realUser.click(screen.getByRole("button", { name: "Elsewhere" }));
    await settle();
    expect(aside()).toHaveAttribute("data-collapsed", "true");

    await realUser.click(trigger);
    await afterMotion();
    const home = screen.getByRole("link", { name: "Home" });
    home.addEventListener("click", (e) => e.preventDefault());
    await realUser.click(home);
    await settle();
    expect(aside()).toHaveAttribute("data-collapsed", "true");
  });

  it("overlay { below }: measured on the container; widening restores the in-flow state it had", async () => {
    @Component({
      imports,
      template: `<zen-sidebar-provider [overlay]="{ below: 900 }">
        <div [style.width.px]="w()" style="display: flex; height: 200px">
          <aside zenSidebar><ul zenSidebarMenu><li zenSidebarMenuItem><button zenSidebarMenuButton><span>Home</span></button></li></ul></aside>
          <div style="flex: 1">Page</div>
        </div>
      </zen-sidebar-provider>`,
    })
    class Host {
      readonly w = signal(1000);
    }
    const { fixture } = await render(Host);
    await settle(100);
    expect(aside()).not.toHaveAttribute("data-overlay");
    expect(width(aside())).toBe(256);
    fixture.componentInstance.w.set(600);
    fixture.detectChanges();
    await afterMotion();
    expect(aside()).toHaveAttribute("data-overlay", "");
    expect(aside()).toHaveAttribute("data-collapsed", "true");
    fixture.componentInstance.w.set(1000);
    fixture.detectChanges();
    await afterMotion();
    expect(aside()).not.toHaveAttribute("data-overlay");
    expect(aside()).not.toHaveAttribute("data-collapsed");
    expect(width(aside())).toBe(256);
  });

  it("useSidebar() hands out the provider's state, and throws outside one", async () => {
    @Component({ selector: "zen-probe-sb", template: `{{ sb.collapsed() }}/{{ sb.rail() }}` })
    class Probe {
      readonly sb = useSidebar();
    }
    await render(`<zen-sidebar-provider defaultCollapsed><zen-probe-sb /></zen-sidebar-provider>`, {
      imports: [SidebarProvider, Probe],
    });
    expect(document.querySelector("zen-probe-sb")!.textContent).toBe("true/true");
    expect(() => TestBed.runInInjectionContext(() => useSidebar())).toThrow(/within a <SidebarProvider>/);
  });

  const named = `
    <zen-sidebar-provider defaultCollapsed>
      <div style="display: flex; height: 320px; width: 400px">
        <aside zenSidebar>
          <zen-sidebar-header><button zenSidebarTrigger></button></zen-sidebar-header>
          <zen-sidebar-content>
            <ul zenSidebarMenu>
              <li zenSidebarMenuItem>
                <button zenSidebarMenuButton tooltip="Dashboard"><span>Dashboard</span></button>
              </li>
              <li zenSidebarMenuItem>
                <zen-sidebar-menu-sub label="Reports" tooltip="Reports">
                  <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#sales">Sales</a></li>
                </zen-sidebar-menu-sub>
              </li>
              <li zenSidebarMenuItem>
                <button zenSidebarMenuButton><span>Plain</span></button>
              </li>
            </ul>
          </zen-sidebar-content>
        </aside>
      </div>
    </zen-sidebar-provider>`;
  const railTip = () => document.querySelector<HTMLElement>("zen-sidebar-rail-tip");

  it("tooltip: on the rail a row names itself on focus and hover, and is described by it", async () => {
    await render(named, { imports });
    const row = screen.getByRole("button", { name: "Dashboard" });
    row.focus();
    await settle();
    expect(railTip()?.textContent).toBe("Dashboard");
    expect(railTip()).toHaveAttribute("role", "tooltip");
    expect(row.getAttribute("aria-describedby")).toBe(railTip()!.id);
    row.blur();
    await settle();
    expect(railTip()).toBeNull();
    expect(row).not.toHaveAttribute("aria-describedby");

    const sub = screen.getByRole("button", { name: "Reports" });
    sub.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    await settle(450);
    expect(railTip()?.textContent).toBe("Reports");
    sub.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    await settle();
    expect(railTip()).toBeNull();

    // A row without one shows nothing.
    screen.getByRole("button", { name: "Plain" }).focus();
    await settle();
    expect(railTip()).toBeNull();
  });

  it("tooltip: opening the flyout, Escape, and expanding the sidebar all close it; expanded it never opens", async () => {
    await render(named, { imports });
    const sub = screen.getByRole("button", { name: "Reports" });
    sub.focus();
    await settle();
    expect(railTip()).not.toBeNull();
    await realUser.keyboard("{Enter}");
    await settle(100);
    expect(panel()).not.toBeNull();
    expect(railTip()).toBeNull();
    await realUser.keyboard("{Escape}");
    await settle(100);

    const row = screen.getByRole("button", { name: "Dashboard" });
    row.focus();
    await settle();
    expect(railTip()).not.toBeNull();
    await realUser.keyboard("{Escape}");
    await settle();
    expect(railTip()).toBeNull();

    row.blur();
    row.focus();
    await settle();
    expect(railTip()).not.toBeNull();
    screen.getByRole("button", { name: /toggle sidebar/i }).click();
    await afterMotion();
    expect(railTip()).toBeNull();
    row.blur();
    row.focus();
    await settle();
    expect(railTip()).toBeNull();
  });
});

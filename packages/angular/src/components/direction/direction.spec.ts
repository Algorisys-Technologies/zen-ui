import { Component, inject, signal } from "@angular/core";
import { Directionality } from "@angular/cdk/bidi";
import { By } from "@angular/platform-browser";
import { render, screen } from "@testing-library/angular";
// Real keys and pointer: the menus, tabs and sliders read the event path.
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { RadioGroup, RadioGroupItem } from "../radio-group/radio-group";
import { Slider } from "../slider/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip/tooltip";
import { DirectionProvider } from "./direction";

/** Reads CDK's Directionality where it sits, as Tooltip and Popover do. */
@Component({ selector: "zen-test-dir-probe", template: `{{ dir.value }}` })
class Probe {
  readonly dir = inject(Directionality);
}

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const rtl = (body: string) => `<zen-direction-provider dir="rtl">${body}</zen-direction-provider>`;

/**
 * Every spec below puts `dir` on the provider and NOWHERE else: no `dir` on a
 * component, no `<div dir>` around it, the document left ltr.
 */
describe("DirectionProvider", () => {
  afterEach(() => document.documentElement.removeAttribute("dir"));

  it("is no box, writes dir for the DOM and provides Directionality for CDK", async () => {
    const { container } = await render(rtl(`<p>text</p><zen-test-dir-probe />`), { imports: [DirectionProvider, Probe] });
    const host = container.querySelector<HTMLElement>("zen-direction-provider")!;
    expect(getComputedStyle(host).display).toBe("contents");
    expect(host).toHaveAttribute("dir", "rtl");
    expect(getComputedStyle(screen.getByText("text")).direction).toBe("rtl");
    expect(container.querySelector("zen-test-dir-probe")!.textContent).toBe("rtl");
    expect(document.documentElement.hasAttribute("dir")).toBe(false);
  });

  it("without dir follows <html dir> live and writes no attribute of its own", async () => {
    const { container, fixture } = await render(`<zen-direction-provider><zen-test-dir-probe /></zen-direction-provider>`, {
      imports: [DirectionProvider, Probe],
    });
    const host = container.querySelector("zen-direction-provider")!;
    const dir = fixture.debugElement.query(By.directive(Probe)).injector.get(Directionality);
    const seen: string[] = [];
    dir.change.subscribe((d) => seen.push(d));
    expect(host.hasAttribute("dir")).toBe(false);
    expect(dir.value).toBe("ltr");
    document.documentElement.setAttribute("dir", "rtl");
    await settle(20);
    fixture.detectChanges();
    expect(dir.value).toBe("rtl");
    expect(container.querySelector("zen-test-dir-probe")!.textContent).toBe("rtl");
    expect(seen).toEqual(["rtl"]);
    expect(host.hasAttribute("dir")).toBe(false);
  });

  it("a changed dir input reaches Directionality and emits change once", async () => {
    @Component({
      imports: [DirectionProvider, Probe],
      template: `<zen-direction-provider [dir]="d()"><zen-test-dir-probe /></zen-direction-provider>`,
    })
    class Host {
      readonly d = signal<"ltr" | "rtl">("ltr");
    }
    const { fixture, container } = await render(Host);
    const dir = fixture.debugElement.query(By.directive(Probe)).injector.get(Directionality);
    const seen: string[] = [];
    dir.change.subscribe((d) => seen.push(d));
    fixture.componentInstance.d.set("rtl");
    fixture.detectChanges();
    await fixture.whenStable();
    expect(dir.value).toBe("rtl");
    expect(container.querySelector("zen-direction-provider")).toHaveAttribute("dir", "rtl");
    expect(seen).toEqual(["rtl"]);
  });

  it("DropdownMenu: the submenu opens with ArrowLeft, on the left", async () => {
    await render(
      rtl(`
        <div style="padding: 40px 20px">
          <zen-dropdown-menu>
            <button zenButton zenDropdownMenuTrigger>File</button>
            <ng-template zenDropdownMenuContent align="start">
              <zen-dropdown-menu-item>New file</zen-dropdown-menu-item>
              <zen-dropdown-menu-sub>
                <zen-dropdown-menu-sub-trigger>Share</zen-dropdown-menu-sub-trigger>
                <ng-template zenDropdownMenuSubContent>
                  <zen-dropdown-menu-item>Email</zen-dropdown-menu-item>
                </ng-template>
              </zen-dropdown-menu-sub>
            </ng-template>
          </zen-dropdown-menu>
        </div>`),
      {
        imports: [
          DirectionProvider,
          Button,
          DropdownMenu,
          DropdownMenuTrigger,
          DropdownMenuContent,
          DropdownMenuItem,
          DropdownMenuSub,
          DropdownMenuSubTrigger,
          DropdownMenuSubContent,
        ],
      },
    );
    const menus = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]'));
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
    expect(menus()[1]).toHaveAttribute("data-side", "left");
    const share = screen.getByRole("menuitem", { name: "Share" }).getBoundingClientRect();
    expect(menus()[1].getBoundingClientRect().right).toBeLessThanOrEqual(share.left);
  });

  it("Slider: ArrowRight lowers, ArrowLeft raises", async () => {
    await render(rtl(`<zen-slider aria-label="v" [defaultValue]="[50]" />`), { imports: [DirectionProvider, Slider] });
    const thumb = screen.getByRole("slider", { name: "v" });
    thumb.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(thumb).toHaveAttribute("aria-valuenow", "49");
    await realUser.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(thumb).toHaveAttribute("aria-valuenow", "51");
  });

  it("Tabs: ArrowLeft moves to the next tab", async () => {
    await render(
      rtl(`
        <zen-tabs defaultValue="a">
          <zen-tabs-list>
            <button zenTabsTrigger value="a">Alpha</button>
            <button zenTabsTrigger value="b">Beta</button>
          </zen-tabs-list>
          <zen-tabs-content value="a">A</zen-tabs-content>
          <zen-tabs-content value="b">B</zen-tabs-content>
        </zen-tabs>`),
      { imports: [DirectionProvider, Tabs, TabsList, TabsTrigger, TabsContent] },
    );
    screen.getByRole("tab", { name: "Alpha" }).focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveFocus();
  });

  it("RadioGroup: ArrowLeft checks the next radio", async () => {
    await render(
      rtl(`
        <zen-radio-group aria-label="Plan" defaultValue="free">
          <zen-radio-group-item value="free" aria-label="Free" />
          <zen-radio-group-item value="pro" aria-label="Pro" />
        </zen-radio-group>`),
      { imports: [DirectionProvider, RadioGroup, RadioGroupItem] },
    );
    screen.getByRole("radio", { name: "Free" }).focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Pro" })).toHaveAttribute("aria-checked", "true");
  });

  it("Tooltip: side stays physical — side=right is to the right", async () => {
    await render(
      rtl(`
        <zen-tooltip-provider>
          <div style="padding: 40px 150px">
            <zen-tooltip defaultOpen>
              <button zenTooltipTrigger>X</button>
              <ng-template zenTooltipContent side="right" [sideOffset]="6">Tip</ng-template>
            </zen-tooltip>
          </div>
        </zen-tooltip-provider>`),
      { imports: [DirectionProvider, TooltipProvider, Tooltip, TooltipTrigger, TooltipContent] },
    );
    await settle();
    screen.getByRole("tooltip");
    const tip = document.querySelector<HTMLElement>("zen-tooltip-panel")!;
    const trigger = screen.getByRole("button", { name: "X" }).getBoundingClientRect();
    expect(tip).toHaveAttribute("data-side", "right");
    expect(Math.round(tip.getBoundingClientRect().left - trigger.right)).toBe(6);
  });

  it("Popover: side stays physical — side=left is to the left", async () => {
    await render(
      rtl(`
        <div style="padding: 40px 150px">
          <zen-popover>
            <button zenPopoverTrigger>Open</button>
            <ng-template zenPopoverContent side="left" [sideOffset]="8" panelClass="zen-w-24">Panel</ng-template>
          </zen-popover>
        </div>`),
      { imports: [DirectionProvider, Popover, PopoverTrigger, PopoverContent] },
    );
    const trigger = screen.getByRole("button", { name: "Open" });
    trigger.click();
    await settle();
    const panel = screen.getByRole("dialog");
    expect(panel).toHaveAttribute("data-side", "left");
    expect(Math.round(trigger.getBoundingClientRect().left - panel.getBoundingClientRect().right)).toBe(8);
    // CDK puts the provider's direction on the overlay, so the panel's text reads rtl too.
    expect(getComputedStyle(panel).direction).toBe("rtl");
  });

  // Radix's align is LOGICAL (floating-ui flips start/end in RTL; measured on
  // React's demo under <html dir="rtl">: align="start" lines up the right edges).
  it("Popover: align=start lines up the right edges, and alignOffset moves inward", async () => {
    await render(
      rtl(`
        <div style="padding: 40px 20px">
          <zen-popover>
            <button zenPopoverTrigger style="width: 160px">Open</button>
            <ng-template zenPopoverContent align="start" [alignOffset]="10" panelClass="zen-w-24">Panel</ng-template>
          </zen-popover>
        </div>`),
      { imports: [DirectionProvider, Popover, PopoverTrigger, PopoverContent] },
    );
    const trigger = screen.getByRole("button", { name: "Open" });
    trigger.click();
    await settle();
    const box = screen.getByRole("dialog").getBoundingClientRect();
    expect(Math.round(trigger.getBoundingClientRect().right - box.right)).toBe(10);
  });

  it("DropdownMenu: align=start lines up the right edges", async () => {
    await render(
      rtl(`
        <div style="padding: 40px 20px">
          <zen-dropdown-menu>
            <button zenDropdownMenuTrigger style="width: 60px">Go</button>
            <ng-template zenDropdownMenuContent align="start">
              <zen-dropdown-menu-item>A longer item label</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </div>`),
      { imports: [DirectionProvider, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem] },
    );
    // Read before opening: a modal menu hides the page from the accessibility tree.
    const go = screen.getByRole("button", { name: "Go" });
    await realUser.click(go);
    await settle();
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!.getBoundingClientRect();
    const trigger = go.getBoundingClientRect();
    expect(menu.width).toBeGreaterThan(trigger.width);
    expect(Math.round(menu.right)).toBe(Math.round(trigger.right));
  });
});

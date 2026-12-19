import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
// Real pointer and key events: hover is pointerenter/leave, and CDK and the
// tooltip listen on the document for Escape.
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const imports = [TooltipProvider, Tooltip, TooltipTrigger, TooltipContent, Button];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tip = () => document.querySelector<HTMLElement>("zen-tooltip-panel");

const basic = (provider = `[delayDuration]="80"`) => `
  <zen-tooltip-provider ${provider}>
    <div style="height: 60px"></div>
    <zen-tooltip>
      <button zenButton zenTooltipTrigger>Save</button>
      <ng-template zenTooltipContent panelClass="extra">Saves the draft</ng-template>
    </zen-tooltip>
    <zen-tooltip>
      <button zenButton zenTooltipTrigger>Share</button>
      <ng-template zenTooltipContent>Copies a link</ng-template>
    </zen-tooltip>
    <button>Away</button>
  </zen-tooltip-provider>`;

describe("Tooltip", () => {
  // The real (Playwright) pointer stays wherever the previous spec FILE left
  // it. If a button renders under it, a real pointerenter opens that tooltip,
  // and the skip window then opens Save instantly — failing only in the full
  // run, never alone. Park the pointer on an element of our own first.
  beforeEach(async () => {
    const park = document.createElement("div");
    park.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
    document.body.append(park);
    await realUser.hover(park);
    park.remove();
  });

  it("opens on hover only after the delay, as delayed-open, described by role=tooltip", async () => {
    await render(basic(), { imports });
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toHaveAttribute("data-state", "closed");
    // Dispatched, not driven through Playwright: a real hover's round trip can
    // outlast the 80 ms delay on a loaded machine, so "not yet open" would be
    // checked too late. Overdue timers still fire in due order, so the 30 ms
    // check always runs before the 80 ms open.
    save.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    await wait(30);
    expect(tip()).toBeNull();
    await wait(120);
    const t = screen.getByRole("tooltip");
    expect(t.textContent).toContain("Saves the draft");
    expect(save).toHaveAttribute("data-state", "delayed-open");
    expect(t).toHaveAttribute("data-state", "delayed-open");
    expect(save.getAttribute("aria-describedby")).toBe(t.id);
    expect(t).toHaveAttribute("data-side", "top");
    expect(t.className).toContain("zen-bg-zen-neutral");
    expect(t.className).toContain("extra");
  });

  it("closes when the pointer leaves, and a second tooltip inside the skip window opens instantly", async () => {
    await render(basic(), { imports });
    await realUser.hover(screen.getByRole("button", { name: "Save" }));
    await wait(150);
    expect(tip()).not.toBeNull();
    const share = screen.getByRole("button", { name: "Share" });
    await realUser.hover(share);
    await wait(30); // another tooltip is open: no delay, and it closes the first
    expect(screen.getByRole("tooltip").textContent).toContain("Copies a link");
    expect(share).toHaveAttribute("data-state", "instant-open");
    expect(document.querySelectorAll("zen-tooltip-panel").length).toBe(1);
    await realUser.hover(screen.getByRole("button", { name: "Away" }));
    await wait(150);
    expect(tip()).toBeNull();
    expect(share).not.toHaveAttribute("aria-describedby");
  });

  it("opens at once on keyboard focus and closes on blur and on Escape", async () => {
    await render(basic(`[delayDuration]="5000"`), { imports });
    const save = screen.getByRole("button", { name: "Save" });
    save.focus();
    await wait(20);
    expect(screen.getByRole("tooltip").textContent).toContain("Saves the draft");
    expect(save).toHaveAttribute("data-state", "instant-open");
    await realUser.keyboard("{Escape}");
    await wait(20);
    expect(tip()).toBeNull();
    save.blur();
    save.focus();
    await wait(20);
    expect(tip()).not.toBeNull();
    save.blur();
    await wait(20);
    expect(tip()).toBeNull();
  });

  it("closes on pointer-down on the trigger and does not reopen from the focus that press causes", async () => {
    await render(basic(`[delayDuration]="0"`), { imports });
    const save = screen.getByRole("button", { name: "Save" });
    await realUser.hover(save);
    await wait(20);
    expect(tip()).not.toBeNull();
    await realUser.click(save);
    await wait(30);
    expect(tip()).toBeNull();
  });

  it("stays open while the pointer moves onto the content, unless hoverable content is disabled", async () => {
    await render(
      `<zen-tooltip-provider [delayDuration]="0">
         <div style="padding: 60px">
           <zen-tooltip><button zenTooltipTrigger>A</button><ng-template zenTooltipContent [sideOffset]="0">Tip A</ng-template></zen-tooltip>
           <zen-tooltip disableHoverableContent><button zenTooltipTrigger>B</button><ng-template zenTooltipContent [sideOffset]="0">Tip B</ng-template></zen-tooltip>
         </div>
       </zen-tooltip-provider>`,
      { imports },
    );
    await realUser.hover(screen.getByRole("button", { name: "A" }));
    await wait(20);
    await realUser.hover(screen.getByRole("tooltip"));
    await wait(200);
    expect(screen.getByRole("tooltip").textContent).toContain("Tip A");

    await realUser.hover(screen.getByRole("button", { name: "B" }));
    await wait(200);
    const b = screen.getByRole("tooltip");
    expect(b.textContent).toContain("Tip B");
    await realUser.hover(b);
    await wait(200);
    expect(document.querySelector("zen-tooltip-panel")?.textContent ?? "").not.toContain("Tip B");
  });

  it("a per-tooltip delayDuration overrides the provider's", async () => {
    await render(
      `<zen-tooltip-provider [delayDuration]="5000">
         <zen-tooltip [delayDuration]="0"><button zenTooltipTrigger>Now</button><ng-template zenTooltipContent>Instant</ng-template></zen-tooltip>
       </zen-tooltip-provider>`,
      { imports },
    );
    await realUser.hover(screen.getByRole("button", { name: "Now" }));
    await wait(30);
    expect(screen.getByRole("tooltip").textContent).toContain("Instant");
  });

  it("works without a provider, with Radix's defaults", async () => {
    await render(`<zen-tooltip defaultOpen><button zenTooltipTrigger>X</button><ng-template zenTooltipContent>Default</ng-template></zen-tooltip>`, {
      imports,
    });
    await wait(30);
    expect(screen.getByRole("tooltip").textContent).toContain("Default");
  });

  it("supports [(open)]", async () => {
    @Component({
      imports,
      template: `<zen-tooltip [(open)]="open"><button zenTooltipTrigger>T</button><ng-template zenTooltipContent>Hi</ng-template></zen-tooltip>`,
    })
    class Host {
      open = signal(false);
    }
    const { fixture } = await render(Host);
    fixture.componentInstance.open.set(true);
    await wait(30);
    expect(screen.getByRole("tooltip").textContent).toContain("Hi");
    await realUser.keyboard("{Escape}");
    await wait(30);
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it("draws the arrow on the side facing the trigger, centred on it", async () => {
    await render(
      `<div style="padding: 80px 120px">
         <zen-tooltip defaultOpen><button zenTooltipTrigger style="width: 40px">X</button><ng-template zenTooltipContent arrow side="bottom">A long tooltip text</ng-template></zen-tooltip>
       </div>`,
      { imports },
    );
    await wait(60);
    const t = screen.getByRole("tooltip");
    expect(t).toHaveAttribute("data-side", "bottom");
    const arrow = t.querySelector("svg")!.getBoundingClientRect();
    const trigger = screen.getByRole("button", { name: "X" }).getBoundingClientRect();
    // Pointing up from the panel's top edge, at the trigger's centre.
    expect(Math.round(arrow.bottom)).toBe(Math.round(t.getBoundingClientRect().top));
    expect(Math.abs(arrow.left + arrow.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(1.5);
  });

  const scroller = (behavior: "auto" | "smooth") => `
    <zen-tooltip-provider [delayDuration]="0">
      <button>Before</button>
      <div data-testid="box" tabindex="0" style="height: 80px; overflow: auto; scroll-behavior: ${behavior}">
        <p style="height: 300px; margin: 0">filler</p>
        <zen-tooltip>
          <button zenTooltipTrigger>Below</button>
          <ng-template zenTooltipContent>Still here</ng-template>
        </zen-tooltip>
      </div>
    </zen-tooltip-provider>`;

  for (const behavior of ["auto", "smooth"] as const) {
    it(`a tip opened by Tab stays open through the scroll that focus caused (scroll-behavior: ${behavior})`, async () => {
      await render(scroller(behavior), { imports });
      const box = screen.getByTestId("box");
      box.focus({ preventScroll: true });
      await realUser.keyboard("{Tab}");
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Below" }));
      await wait(900);
      expect(box.scrollTop).toBeGreaterThan(0);
      expect(tip()?.textContent).toContain("Still here");
      // …and a real scroll afterwards closes it, as Radix's does.
      box.scrollTo({ top: box.scrollTop - 40, behavior: "instant" });
      await wait(200);
      expect(tip()).toBeNull();
    });
  }

  it("closes when a container around the trigger scrolls, not only the page", async () => {
    await render(scroller("auto"), { imports });
    const box = screen.getByTestId("box");
    box.scrollTo({ top: 300, behavior: "instant" });
    await wait(50);
    screen.getByRole("button", { name: "Below" }).dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    await wait(60);
    expect(tip()?.textContent).toContain("Still here");
    const at = box.scrollTop;
    box.scrollTo({ top: at - 40, behavior: "instant" });
    await wait(100);
    expect(box.scrollTop).toBe(at - 40);
    expect(tip()).toBeNull();
  });
});

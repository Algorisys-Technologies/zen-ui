import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
// Real key presses: CDK listens for Esc and Tab on the document (see dialog.spec.ts).
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import { LocaleProvider } from "../locale/locale";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  sheetContentVariants,
} from "./sheet";

const imports = [Sheet, SheetTrigger, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription, SheetClose, Button];

const basic = (attrs = "") => `
  <zen-sheet>
    <button zenButton zenSheetTrigger>Open filters</button>
    <ng-template zenSheetContent ${attrs}>
      <zen-sheet-header>
        <h2 zenSheetTitle>Filters</h2>
        <p zenSheetDescription>Narrow the dashboard.</p>
      </zen-sheet-header>
      <input aria-label="Search" />
      <zen-sheet-footer><button zenButton zenSheetClose>Cancel</button></zen-sheet-footer>
    </ng-template>
  </zen-sheet>`;

/**
 * The running keyframes, without the prefix: check:css-live reads every quoted
 * `zen-…` string as a utility class, and keyframe names are not utilities.
 */
const keyframes = (el: HTMLElement) => getComputedStyle(el).animationName.replace(/^zen-/, "");

/** Geometry is only final once the slide-in has played. */
const settled = (el: HTMLElement) => vi.waitFor(() => expect(el.getAnimations()).toHaveLength(0), { timeout: 2000 });

const backdrop = () => document.querySelector<HTMLElement>(".cdk-overlay-backdrop");

/**
 * What the panel and overlay look like AT the close — read in the
 * MutationObserver callback for the data-state flip, before any frame can run.
 * A poll (vi.waitFor's 50 ms interval, stretched by a busy event loop) can
 * first look after the 200 ms exit has already ended and removed the panel;
 * this spec failed that way under a loaded full run.
 */
function whenClosed(sheet: HTMLElement, overlay: HTMLElement) {
  return new Promise<{ connected: boolean; sheet: string; backdrop: string }>((resolve) => {
    const mo = new MutationObserver(() => {
      if (sheet.dataset["state"] !== "closed" || overlay.dataset["state"] !== "closed") return;
      mo.disconnect();
      resolve({ connected: sheet.isConnected, sheet: keyframes(sheet), backdrop: keyframes(overlay) });
    });
    for (const el of [sheet, overlay]) mo.observe(el, { attributes: true, attributeFilter: ["data-state"] });
  });
}

async function openSheet(attrs = "") {
  await render(basic(attrs), { imports });
  const trigger = screen.getByRole("button", { name: "Open filters" });
  await userEvent.click(trigger);
  const sheet = await screen.findByRole("dialog");
  return { trigger, sheet };
}

describe("Sheet", () => {
  it("is closed until the trigger is clicked; the trigger reports it", async () => {
    await render(basic(), { imports });
    const trigger = screen.getByRole("button", { name: "Open filters" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("data-state", "closed");
    await userEvent.click(trigger);
    const sheet = await screen.findByRole("dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger.getAttribute("aria-controls")).toBe(sheet.id);
  });

  it("is modal, named by its title and described by its description", async () => {
    const { sheet } = await openSheet();
    expect(sheet).toHaveAccessibleName("Filters");
    expect(sheet).toHaveAttribute("aria-modal", "true");
    expect(sheet).toHaveAccessibleDescription("Narrow the dashboard.");
    expect(sheet).toHaveAttribute("data-state", "open");
  });

  it("slides from the right by default, from the edge `side` names, and takes panelClass", async () => {
    const { sheet } = await openSheet(`panelClass="extra zen-max-w-lg"`);
    expect(sheet).toHaveClass("zen-right-0", "zen-inset-y-0", "zen-border-l", "data-[state=open]:zen-anim-slide-in-right", "extra", "zen-max-w-lg");
    expect(sheet).not.toHaveClass("zen-max-w-md");
    expect(keyframes(sheet)).toBe("slide-in-right");
    await settled(sheet);
    // Pinned to the right edge of the viewport, full height.
    const r = sheet.getBoundingClientRect();
    expect(Math.round(r.right)).toBe(window.innerWidth);
    expect(Math.round(r.height)).toBe(window.innerHeight);
  });

  it.each([
    ["left", "zen-left-0", "slide-in-left"],
    ["top", "zen-top-0", "slide-in-top"],
    ["bottom", "zen-bottom-0", "slide-in-bottom"],
  ])("side=%s", async (side, edge, anim) => {
    const { sheet } = await openSheet(`side="${side}"`);
    expect(sheet).toHaveClass(edge);
    expect(keyframes(sheet)).toBe(anim);
    await settled(sheet);
    const r = sheet.getBoundingClientRect();
    if (side === "left") expect(Math.round(r.left)).toBe(0);
    if (side === "top") expect(Math.round(r.top)).toBe(0);
    if (side === "bottom") expect(Math.round(r.bottom)).toBe(window.innerHeight);
  });

  it("the overlay dims the page and fades with data-state", async () => {
    await openSheet();
    const b = backdrop()!;
    expect(b).toHaveClass("zen-bg-black/40", "zen-z-[var(--zen-z-overlay,50)]");
    expect(b).toHaveAttribute("data-state", "open");
    expect(keyframes(b)).toBe("fade-in");
    // CDK's own 400ms transition is off; the fade is the overlay's.
    expect(b).toHaveClass("cdk-overlay-backdrop-noop-animation");
  });

  it("moves focus inside, traps Tab, and returns focus to the trigger on Esc", async () => {
    const { trigger, sheet } = await openSheet();
    await vi.waitFor(() => expect(sheet.contains(document.activeElement)).toBe(true));
    for (let i = 0; i < 5; i++) {
      await realUser.tab();
      expect(sheet.contains(document.activeElement)).toBe(true);
    }
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await vi.waitFor(() => expect(trigger).toHaveFocus());
  });

  it("locks page scroll while open", async () => {
    // CDK only blocks a page that can scroll (the test runner's body clips).
    const tall = document.body.appendChild(Object.assign(document.createElement("div"), { style: "height: 3000px" }));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "visible";
    onTestFinished(() => {
      tall.remove();
      document.body.style.overflow = overflow;
    });
    await openSheet();
    expect(document.documentElement).toHaveClass("cdk-global-scrollblock");
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(document.documentElement).not.toHaveClass("cdk-global-scrollblock"));
  });

  it("closing PLAYS the exit animation before the panel is removed", async () => {
    const { sheet } = await openSheet();
    const b = backdrop()!;
    // Let the slide-in finish, so the next animation is unambiguously the exit.
    await settled(sheet);
    const ended: string[] = [];
    sheet.addEventListener("animationend", (e) => ended.push(e.animationName.replace(/^zen-/, "")));
    const closing = whenClosed(sheet, b);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    // Still in the document, now closed and sliding out; the overlay fades.
    expect(await closing).toEqual({ connected: true, sheet: "slide-out-right", backdrop: "fade-out" });
    await vi.waitFor(() => expect(sheet.isConnected).toBe(false), { timeout: 2000 });
    expect(ended).toContain("slide-out-right");
  });

  it.each(["Esc", "an overlay click"])("closing by %s plays the exit animation too", async (how) => {
    const { sheet } = await openSheet();
    await settled(sheet);
    // Event-based, not timed: an instant close removes the panel before any
    // exit animation can start, so none is ever reported.
    const started: string[] = [];
    sheet.addEventListener("animationstart", (e) => started.push(e.animationName.replace(/^zen-/, "")));
    if (how === "Esc") await realUser.keyboard("{Escape}");
    else await userEvent.click(backdrop()!);
    await vi.waitFor(() => expect(sheet.isConnected).toBe(false), { timeout: 2000 });
    expect(started).toEqual(["slide-out-right"]);
  });

  it("re-opening mid-exit keeps the same panel and slides it back in", async () => {
    @Component({
      imports,
      template: `
        <zen-sheet [(open)]="open">
          <ng-template zenSheetContent><h2 zenSheetTitle>T</h2></ng-template>
        </zen-sheet>`,
    })
    class Host {
      open = signal(true);
    }
    const { fixture } = await render(Host);
    const sheet = await screen.findByRole("dialog");
    // Re-open the moment the close lands, from the MutationObserver callback:
    // a poll for "closed" could first look after the 200 ms exit had ended,
    // which re-opens a NEW panel and tests nothing about mid-exit.
    const reopened = new Promise<void>((resolve) => {
      const mo = new MutationObserver(() => {
        if (sheet.dataset["state"] !== "closed") return;
        mo.disconnect();
        fixture.componentInstance.open.set(true);
        resolve();
      });
      mo.observe(sheet, { attributes: true, attributeFilter: ["data-state"] });
    });
    fixture.componentInstance.open.set(false);
    await reopened;
    await vi.waitFor(() => expect(sheet).toHaveAttribute("data-state", "open"), { timeout: 2000 });
    // Past the end of the abandoned exit: it must not remove the re-opened
    // panel. A lower bound — a slow machine only makes the wait longer.
    await new Promise((r) => setTimeout(r, 600));
    expect(sheet.isConnected).toBe(true);
    expect(sheet).toHaveAttribute("data-state", "open");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("closes on an overlay click", async () => {
    await openSheet();
    await userEvent.click(backdrop()!);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes from SheetClose and from the built-in ✕, whose label is the sheet's", async () => {
    await openSheet();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await userEvent.click(screen.getByRole("button", { name: "Open filters" }));
    const close = await screen.findByRole("button", { name: "Close sheet" });
    expect(close).toHaveClass("zen-end-3", "zen-top-3");
    expect(close.querySelector("svg")).toHaveAttribute("stroke-width", "2.5");
    await userEvent.click(close);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it('[showCloseButton]="false" hides the ✕', async () => {
    await openSheet(`[showCloseButton]="false"`);
    expect(screen.queryByRole("button", { name: "Close sheet" })).toBeNull();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("the ✕ label is localised", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'sheet.closeSheet': 'Blatt schließen' }">
         <zen-sheet defaultOpen><ng-template zenSheetContent><h2 zenSheetTitle>T</h2></ng-template></zen-sheet>
       </zen-locale-provider>`,
      { imports: [...imports, LocaleProvider] },
    );
    expect(await screen.findByRole("button", { name: "Blatt schließen" })).toBeInTheDocument();
  });

  it("[(open)] opens and closes from outside, and reports a user close", async () => {
    @Component({
      imports,
      template: `
        <zen-sheet [(open)]="open">
          <ng-template zenSheetContent><h2 zenSheetTitle>T</h2></ng-template>
        </zen-sheet>
        <output>{{ open() }}</output>`,
    })
    class Host {
      open = signal(false);
    }
    const { fixture } = await render(Host);
    fixture.componentInstance.open.set(true);
    await screen.findByRole("dialog", { name: "T" });
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("false"));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("header, footer, title and description carry React's classes and merge a caller's", async () => {
    await render(
      `<zen-sheet defaultOpen><ng-template zenSheetContent>
         <zen-sheet-header class="hx"><h2 zenSheetTitle class="tx">T</h2><p zenSheetDescription>D</p></zen-sheet-header>
         <zen-sheet-footer class="fx">F</zen-sheet-footer>
       </ng-template></zen-sheet>`,
      { imports },
    );
    const title = await screen.findByRole("heading", { name: "T" });
    expect(title).toHaveClass("zen-text-base", "zen-font-semibold", "zen-m-0", "tx");
    expect(screen.getByText("D")).toHaveClass("zen-text-sm", "zen-text-zen-muted-fg", "zen-m-0");
    expect(title.parentElement).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-1.5", "hx");
    expect(screen.getByText("F")).toHaveClass("zen-mt-auto", "zen-flex-col-reverse", "fx");
  });

  it("sheetContentVariants is React's table", () => {
    expect(sheetContentVariants()).toContain("zen-right-0");
    expect(sheetContentVariants({ side: "bottom" })).toContain("zen-rounded-t-zen-lg");
  });
});

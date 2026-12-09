import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
// Real key presses: CDK's overlay listens for Esc on the document.
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover";

const imports = [Popover, PopoverTrigger, PopoverContent, PopoverAnchor, Button];

const basic = `
  <zen-popover>
    <button zenButton zenPopoverTrigger>Open popover</button>
    <ng-template zenPopoverContent panelClass="extra">
      <h4>Profile</h4>
      <button zenButton>Sign in</button>
    </ng-template>
  </zen-popover>
  <button>Elsewhere</button>`;

const panel = () => document.querySelector<HTMLElement>("zen-popover-panel");
const settle = () => new Promise((r) => setTimeout(r, 50));

describe("Popover", () => {
  it("wires the trigger's ARIA and opens a role=dialog panel on click", async () => {
    await render(basic, { imports });
    const trigger = screen.getByRole("button", { name: "Open popover" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("data-state", "closed");
    expect(trigger).not.toHaveAttribute("aria-controls");
    expect(panel()).toBeNull();

    await userEvent.click(trigger);
    await settle();
    const dialog = screen.getByRole("dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("data-state", "open");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(dialog).toHaveAttribute("data-side", "bottom");
    expect(dialog).toHaveAttribute("data-align", "center");
    expect(dialog.textContent).toContain("Profile");
  });

  it("merges panelClass into React's panel classes", async () => {
    await render(basic, { imports });
    await userEvent.click(screen.getByRole("button", { name: "Open popover" }));
    await settle();
    const cls = screen.getByRole("dialog").className;
    expect(cls).toContain("zen-w-72");
    expect(cls).toContain("zen-rounded-zen-md");
    expect(cls).toContain("extra");
  });

  it("panelStyle lands on the panel as inline style (React's style on PopoverContent)", async () => {
    await render(
      `<zen-popover>
        <button zenButton zenPopoverTrigger>Open popover</button>
        <ng-template zenPopoverContent [panelStyle]="{ width: '240px' }">x</ng-template>
      </zen-popover>`,
      { imports },
    );
    await userEvent.click(screen.getByRole("button", { name: "Open popover" }));
    await settle();
    const dialog = screen.getByRole("dialog");
    expect(dialog.style.width).toBe("240px");
    expect(dialog.getBoundingClientRect().width).toBe(240);
  });

  it("moves focus into the panel, and Escape closes it and returns focus to the trigger", async () => {
    await render(basic, { imports });
    const trigger = screen.getByRole("button", { name: "Open popover" });
    await userEvent.click(trigger);
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Sign in" }));
    await realUser.keyboard("{Escape}");
    await settle();
    expect(panel()).toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(trigger);
  });

  it("(openAutoFocus) / (closeAutoFocus) can place focus themselves with preventDefault (Radix's onOpenAutoFocus / onCloseAutoFocus)", async () => {
    const seen: string[] = [];
    await render(
      `<zen-popover>
        <button zenButton zenPopoverTrigger>Open popover</button>
        <ng-template zenPopoverContent (openAutoFocus)="opened($event)" (closeAutoFocus)="closed($event)">
          <button zenButton>First</button><button zenButton data-testid="second">Second</button>
        </ng-template>
      </zen-popover>
      <input aria-label="field" />`,
      {
        imports,
        componentProperties: {
          opened: (e: Event) => {
            seen.push(`open:${(e.target as HTMLElement).getAttribute("role")}`);
            e.preventDefault();
            screen.getByTestId("second").focus();
          },
          closed: (e: Event) => {
            seen.push("close");
            e.preventDefault();
            screen.getByRole("textbox", { name: "field" }).focus();
          },
        },
      },
    );
    await userEvent.click(screen.getByRole("button", { name: "Open popover" }));
    await settle();
    expect(document.activeElement).toBe(screen.getByTestId("second"));
    await realUser.keyboard("{Escape}");
    await settle();
    expect(seen).toEqual(["open:dialog", "close"]);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "field" }));
  });

  it("clicking the trigger again closes it (toggle)", async () => {
    await render(basic, { imports });
    const trigger = screen.getByRole("button", { name: "Open popover" });
    await userEvent.click(trigger);
    await settle();
    await userEvent.click(trigger);
    await settle();
    expect(panel()).toBeNull();
  });

  it("an outside click closes it without pulling focus back to the trigger", async () => {
    await render(basic, { imports });
    await userEvent.click(screen.getByRole("button", { name: "Open popover" }));
    await settle();
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    await realUser.click(elsewhere);
    await settle();
    expect(panel()).toBeNull();
    expect(document.activeElement).not.toBe(screen.getByRole("button", { name: "Open popover" }));
  });

  it("supports [(open)] and does not instantiate the content while closed", async () => {
    let built = 0;
    @Component({ selector: "zen-probe", template: `probe` })
    class Probe {
      constructor() {
        built++;
      }
    }
    @Component({
      imports: [...imports, Probe],
      template: `
        <zen-popover [(open)]="open">
          <button zenButton zenPopoverTrigger>T</button>
          <ng-template zenPopoverContent><zen-probe /></ng-template>
        </zen-popover>`,
    })
    class Host {
      open = signal(false);
    }
    const { fixture } = await render(Host);
    await settle();
    expect(built).toBe(0);
    fixture.componentInstance.open.set(true);
    await settle();
    expect(panel()).not.toBeNull();
    expect(built).toBe(1);
    await realUser.keyboard("{Escape}");
    await settle();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it("opens initially with defaultOpen", async () => {
    await render(
      `<zen-popover defaultOpen><button zenPopoverTrigger>T</button><ng-template zenPopoverContent>Hi</ng-template></zen-popover>`,
      { imports },
    );
    await settle();
    expect(screen.getByRole("dialog").textContent).toContain("Hi");
  });

  it("places the panel on the requested side and against a separate anchor", async () => {
    await render(
      `<div style="padding: 40px 20px">
         <zen-popover>
           <input zenPopoverAnchor aria-label="Field" style="width: 150px" />
           <button zenPopoverTrigger>Open</button>
           <ng-template zenPopoverContent side="right" align="start" [sideOffset]="10" panelClass="zen-w-24">Panel</ng-template>
         </zen-popover>
       </div>`,
      { imports },
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await settle();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-side", "right");
    const field = screen.getByRole("textbox", { name: "Field" }).getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    // Right of the ANCHOR (not the trigger), by sideOffset, top edges aligned.
    expect(Math.round(box.left - field.right)).toBe(10);
    expect(Math.round(box.top)).toBe(Math.round(field.top));
  });

  it("flips to the opposite side when the preferred one has no room", async () => {
    await render(
      `<div style="position: fixed; top: 4px; left: 300px">
         <zen-popover>
           <button zenPopoverTrigger>Edge</button>
           <ng-template zenPopoverContent side="top">Panel</ng-template>
         </zen-popover>
       </div>`,
      { imports },
    );
    await userEvent.click(screen.getByRole("button", { name: "Edge" }));
    await settle();
    const d = screen.getByRole("dialog");
    // No room above: flipped to the opposite side, and shifted to stay inside
    // the (narrow) viewport rather than moved round to a perpendicular side.
    expect(d).toHaveAttribute("data-side", "bottom");
    const box = d.getBoundingClientRect();
    expect(box.right).toBeLessThanOrEqual(innerWidth);
    expect(box.left).toBeGreaterThanOrEqual(0);
  });

  it("modal traps Tab inside the panel and sets aria-modal", async () => {
    await render(
      `<zen-popover modal>
         <button zenPopoverTrigger>Open</button>
         <ng-template zenPopoverContent><button>One</button><button>Two</button></ng-template>
       </zen-popover>`,
      { imports },
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await settle();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "One" }));
    await realUser.keyboard("{Tab}");
    await realUser.keyboard("{Tab}");
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "One" }));
  });
});

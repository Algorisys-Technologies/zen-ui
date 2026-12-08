import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
// Real key presses through Playwright: CDK listens for Esc and Tab on the
// document, and synthetic events from @testing-library/user-event do not reach
// it the way a browser's do.
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import { LocaleProvider } from "../locale/locale";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

const imports = [Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose, Button];

let constructed = 0;
@Component({ selector: "zen-probe", template: `probe` })
class Probe {
  constructor() {
    constructed++;
  }
}

const basic = `
  <zen-dialog>
    <button zenButton zenDialogTrigger>Edit order</button>
    <ng-template zenDialogContent>
      <zen-dialog-header>
        <h2 zenDialogTitle>Edit order</h2>
        <p zenDialogDescription>Changes apply to every line.</p>
      </zen-dialog-header>
      <input aria-label="Qty" />
      <zen-dialog-footer><button zenButton zenDialogClose>Cancel</button></zen-dialog-footer>
    </ng-template>
  </zen-dialog>`;


describe("Dialog", () => {
  it("is closed until the trigger is clicked; the trigger reports it", async () => {
    await render(basic, { imports });
    const trigger = screen.getByRole("button", { name: "Edit order" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
  });

  it("is modal, named by its title and described by its description", async () => {
    await render(basic, { imports });
    await userEvent.click(screen.getByRole("button", { name: "Edit order" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit order" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Changes apply to every line.");
    expect(dialog).toHaveClass("zen-max-w-lg", "zen-rounded-zen-md");
  });

  it("moves focus inside, traps Tab, and returns focus to the trigger on Esc", async () => {
    await render(basic, { imports });
    const trigger = screen.getByRole("button", { name: "Edit order" });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    await vi.waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    for (let i = 0; i < 5; i++) {
      await realUser.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await vi.waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes from DialogClose and from the built-in ✕", async () => {
    await render(basic, { imports });
    await userEvent.click(screen.getByRole("button", { name: "Edit order" }));
    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await userEvent.click(screen.getByRole("button", { name: "Edit order" }));
    await userEvent.click(await screen.findByRole("button", { name: "Close" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes on a backdrop click", async () => {
    await render(basic, { imports });
    await userEvent.click(screen.getByRole("button", { name: "Edit order" }));
    await screen.findByRole("dialog");
    const backdrop = document.querySelector<HTMLElement>(".cdk-overlay-backdrop")!;
    expect(backdrop).toHaveClass("zen-bg-black/50");
    await userEvent.click(backdrop);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("[(open)] opens and closes from outside, and reports a user close", async () => {
    @Component({
      imports,
      template: `
        <zen-dialog [(open)]="open">
          <ng-template zenDialogContent><h2 zenDialogTitle>T</h2></ng-template>
        </zen-dialog>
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
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("defaultOpen renders open on first paint", async () => {
    await render(`<zen-dialog defaultOpen><ng-template zenDialogContent><h2 zenDialogTitle>Hi</h2></ng-template></zen-dialog>`, {
      imports,
    });
    expect(await screen.findByRole("dialog", { name: "Hi" })).toBeInTheDocument();
  });

  it("does not instantiate content while closed", async () => {
    constructed = 0;
    await render(
      `<zen-dialog><button zenDialogTrigger>Open</button><ng-template zenDialogContent><zen-probe /></ng-template></zen-dialog>`,
      { imports: [...imports, Probe] },
    );
    expect(constructed).toBe(0);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByText("probe");
    expect(constructed).toBe(1);
  });

  it("paper variant, caller class, and hideClose", async () => {
    await render(
      `<zen-dialog defaultOpen><ng-template zenDialogContent variant="paper" panelClass="extra" hideClose><h2 zenDialogTitle>Doc</h2></ng-template></zen-dialog>`,
      { imports },
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveClass("zen-max-w-3xl", "extra");
    expect(dialog).not.toHaveClass("zen-fixed");
    expect(dialog.parentElement).toHaveClass("zen-overflow-y-auto");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("panelClass binds, and overrides the variant through cn()", async () => {
    await render(
      `<zen-dialog defaultOpen><ng-template zenDialogContent [panelClass]="cls"><h2 zenDialogTitle>Doc</h2></ng-template></zen-dialog>`,
      { imports, componentProperties: { cls: "bound-x zen-max-w-xl" } },
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveClass("bound-x", "zen-max-w-xl");
    expect(dialog).not.toHaveClass("zen-max-w-lg");
  });

  it("the ✕ label is localised", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'common.close': 'Schließen' }">
         <zen-dialog defaultOpen><ng-template zenDialogContent><h2 zenDialogTitle>T</h2></ng-template></zen-dialog>
       </zen-locale-provider>`,
      { imports: [...imports, LocaleProvider] },
    );
    expect(await screen.findByRole("button", { name: "Schließen" })).toBeInTheDocument();
  });
});

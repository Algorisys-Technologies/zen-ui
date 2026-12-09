import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { Button } from "../button/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog";

const imports = [
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
  Button,
];

const tpl = `
  <zen-alert-dialog>
    <button zenButton color="error" zenAlertDialogTrigger>Delete account</button>
    <ng-template zenAlertDialogContent>
      <zen-alert-dialog-header>
        <h2 zenAlertDialogTitle>Delete account?</h2>
        <p zenAlertDialogDescription>This cannot be undone.</p>
      </zen-alert-dialog-header>
      <zen-alert-dialog-footer>
        <button zenButton zenAlertDialogAction (click)="removed()">Delete</button>
        <button zenButton variant="ghost" zenAlertDialogCancel>Cancel</button>
      </zen-alert-dialog-footer>
    </ng-template>
  </zen-alert-dialog>
`;

async function open(removed = vi.fn()) {
  await render(tpl, { imports, componentProperties: { removed } });
  await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
  return { dialog: await screen.findByRole("alertdialog"), removed };
}

describe("AlertDialog", () => {
  it("is an alertdialog named and described by its title and description, with no ✕", async () => {
    const { dialog } = await open();
    expect(dialog).toHaveAccessibleName("Delete account?");
    expect(dialog).toHaveAccessibleDescription("This cannot be undone.");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("opens with focus on Cancel — the safe answer — not the first control", async () => {
    await open();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());
  });

  it("a click outside does not dismiss", async () => {
    await open();
    const backdrop = document.querySelector(".cdk-overlay-backdrop") as HTMLElement;
    expect(backdrop).not.toBeNull();
    await userEvent.click(backdrop);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("Esc still closes, and focus returns to the trigger", async () => {
    await open();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Delete account" })).toHaveFocus());
  });

  it("Action runs the caller's handler and closes; Cancel just closes", async () => {
    const { removed } = await open();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(removed).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
    await screen.findByRole("alertdialog");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(removed).toHaveBeenCalledTimes(1);
  });
});

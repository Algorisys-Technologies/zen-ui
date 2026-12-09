import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { LocaleProvider } from "../locale/locale";
import { Alert, AlertActions, AlertClose, AlertContent, AlertDescription, AlertIcon, AlertTitle, alertVariants } from "./alert";

const imports = [Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription, AlertActions, AlertClose];

describe("Alert", () => {
  it("is role=alert by default with every part rendered", async () => {
    await render(
      `<zen-alert>
         <zen-alert-icon><svg data-testid="ico"></svg></zen-alert-icon>
         <zen-alert-content>
           <zen-alert-title>Heads up</zen-alert-title>
           <zen-alert-description>Your trial expires in 3 days.</zen-alert-description>
         </zen-alert-content>
         <zen-alert-actions><button>Act</button></zen-alert-actions>
         <button zenAlertClose></button>
       </zen-alert>`,
      { imports },
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Heads up");
    expect(alert).toHaveTextContent("Your trial expires in 3 days.");
    expect(screen.getByTestId("ico").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("ico").parentElement).toHaveClass("zen-shrink-0", "zen-mt-0.5");
    expect(screen.getByRole("button", { name: "Act" }).parentElement).toHaveClass("zen-ml-auto", "zen-gap-4");
  });

  it("defaults to soft + info, the same classes as alertVariants", async () => {
    await render(`<zen-alert>x</zen-alert>`, { imports });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass("zen-bg-zen-info-soft", "zen-text-zen-info-soft-fg", "zen-rounded-zen-md", "zen-flex");
    expect([...alert.classList].sort()).toEqual(alertVariants({}).split(" ").sort());
  });

  it("color + variant pick the compound classes; destructive renders as error", async () => {
    await render(
      `<zen-alert color="warning" variant="outline">o</zen-alert><zen-alert color="destructive">d</zen-alert>`,
      { imports },
    );
    const [outline, destructive] = screen.getAllByRole("alert");
    expect(outline).toHaveClass("zen-bg-zen-background", "zen-border-zen-warning", "zen-text-zen-foreground");
    expect(outline).not.toHaveClass("zen-bg-zen-info-soft");
    expect(destructive).toHaveClass("zen-bg-zen-error-soft", "zen-border-zen-error-soft");
  });

  it("role can be status for less urgent messages", async () => {
    await render(`<zen-alert role="status">Saved</zen-alert>`, { imports });
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a caller's class merges through cn() on every part", async () => {
    await render(
      `<zen-alert class="zen-p-6 mine">
         <zen-alert-content class="c"><zen-alert-title class="zen-text-lg">T</zen-alert-title>
         <zen-alert-description class="d">D</zen-alert-description></zen-alert-content>
       </zen-alert>`,
      { imports },
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass("zen-p-6", "mine");
    expect(alert).not.toHaveClass("zen-p-3");
    const title = screen.getByText("T");
    expect(title).toHaveClass("zen-text-lg", "zen-font-semibold");
    expect(title).not.toHaveClass("zen-text-sm");
    expect(screen.getByText("D")).toHaveClass("d", "zen-opacity-90");
    expect(title.parentElement).toHaveClass("c", "zen-flex-col");
  });

  it("title and description work as attributes on the caller's element", async () => {
    await render(
      `<zen-alert><zen-alert-content><h3 zenAlertTitle>T</h3><p zenAlertDescription>D</p></zen-alert-content></zen-alert>`,
      { imports },
    );
    expect(screen.getByRole("heading", { name: "T" })).toHaveClass("zen-font-semibold");
    expect(screen.getByText("D").tagName).toBe("P");
    expect(screen.getByText("D")).toHaveClass("zen-leading-snug");
  });

  it("AlertClose is a type=button named Dismiss; click, Enter and Space all reach (click)", async () => {
    const dismissed = vi.fn();
    await render(`<zen-alert><button zenAlertClose (click)="dismissed()"></button></zen-alert>`, {
      imports,
      componentProperties: { dismissed },
    });
    const close = screen.getByRole("button", { name: "Dismiss" });
    expect(close).toHaveAttribute("type", "button");
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(close);
    close.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(dismissed).toHaveBeenCalledTimes(3);
  });

  it("hides when the caller's click handler says so", async () => {
    @Component({
      imports: [Alert, AlertClose],
      template: `
        @if (visible()) {
          <zen-alert><button zenAlertClose (click)="visible.set(false)"></button></zen-alert>
        }`,
    })
    class Host {
      visible = signal(true);
    }
    await render(Host);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("AlertClose: class merges, aria-label can be overridden", async () => {
    await render(`<zen-alert><button zenAlertClose class="zen-h-8 x" aria-label="Close notice"></button></zen-alert>`, {
      imports,
    });
    const close = screen.getByRole("button", { name: "Close notice" });
    expect(close).toHaveClass("zen-h-8", "x", "zen-w-6");
    expect(close).not.toHaveClass("zen-h-6");
  });

  it("the dismiss label is localised (alert.dismiss)", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'alert.dismiss': 'Schließen' }"><zen-alert><button zenAlertClose></button></zen-alert></zen-locale-provider>`,
      { imports: [...imports, LocaleProvider] },
    );
    expect(screen.getByRole("button", { name: "Schließen" })).toBeInTheDocument();
  });
});

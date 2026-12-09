import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { PasswordInput } from "./password-input";

const field = () => document.querySelector("zen-password-input input") as HTMLInputElement;
const toggle = () => document.querySelector("zen-password-input button") as HTMLButtonElement;

describe("PasswordInput", () => {
  it("masks by default; the toggle is a labelled button whose pressed state follows", async () => {
    await render(`<zen-password-input placeholder="Password" />`, { imports: [PasswordInput] });
    expect(field()).toHaveAttribute("type", "password");
    expect(toggle()).toHaveAttribute("type", "button");
    expect(toggle()).toHaveAccessibleName("Show password");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle());
    expect(field()).toHaveAttribute("type", "text");
    expect(toggle()).toHaveAccessibleName("Hide password");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle());
    expect(field()).toHaveAttribute("type", "password");
  });

  it("toggles from the keyboard (Space and Enter on the button)", async () => {
    await render(`<zen-password-input aria-label="pw" />`, { imports: [PasswordInput] });
    await realUser.click(field());
    await realUser.keyboard("{Tab}");
    expect(toggle()).toHaveFocus();
    await realUser.keyboard(" ");
    await vi.waitFor(() => expect(field()).toHaveAttribute("type", "text"));
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(field()).toHaveAttribute("type", "password"));
  });

  it("native attributes land on the input, not the host; <label for> focuses it", async () => {
    const { container } = await render(
      `<label for="pw">Password</label>
       <zen-password-input id="pw" name="password" autocomplete="current-password" required placeholder="Password" minLength="8" maxLength="64" aria-describedby="hint" />
       <p id="hint">At least 8.</p>`,
      { imports: [PasswordInput] },
    );
    const input = screen.getByLabelText("Password") as HTMLInputElement;
    expect(input).toBe(field());
    expect(input).toHaveAttribute("name", "password");
    expect(input).toHaveAttribute("autocomplete", "current-password");
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("placeholder", "Password");
    expect(input).toHaveAttribute("minlength", "8");
    expect(input).toHaveAttribute("maxlength", "64");
    expect(input).toHaveAccessibleDescription("At least 8.");
    const host = container.querySelector("zen-password-input")!;
    for (const a of ["id", "name", "autocomplete", "required", "placeholder", "aria-describedby", "minlength"]) {
      expect(host).not.toHaveAttribute(a);
    }
    await realUser.click(container.querySelector("label")!);
    expect(input).toHaveFocus();
  });

  it("class lands on the input (React's className), not on the wrapper", async () => {
    const { container } = await render(`<zen-password-input aria-label="pw" class="zen-h-12" />`, { imports: [PasswordInput] });
    expect(field()).toHaveClass("zen-h-12");
    expect(field()).not.toHaveClass("zen-h-zen-control");
    expect(container.querySelector("zen-password-input")).not.toHaveClass("zen-h-12");
  });

  it("disabled disables the input and the toggle", async () => {
    await render(`<zen-password-input aria-label="pw" disabled defaultValue="secret" />`, { imports: [PasswordInput] });
    expect(field()).toBeDisabled();
    expect(field()).toHaveValue("secret");
    expect(toggle()).toBeDisabled();
  });

  it("showLabel / hideLabel override the default words", async () => {
    await render(`<zen-password-input aria-label="pw" showLabel="Reveal" hideLabel="Conceal" />`, { imports: [PasswordInput] });
    expect(toggle()).toHaveAccessibleName("Reveal");
    await userEvent.click(toggle());
    expect(toggle()).toHaveAccessibleName("Conceal");
  });

  it("uses the locale's words", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'passwordInput.show': 'Passwort anzeigen' }"><zen-password-input aria-label="pw" /></zen-locale-provider>`,
      { imports: [PasswordInput, LocaleProvider] },
    );
    expect(toggle()).toHaveAccessibleName("Passwort anzeigen");
  });

  it("autoHideMs re-masks after the delay", async () => {
    vi.useFakeTimers();
    try {
      const { fixture } = await render(`<zen-password-input aria-label="pw" [autoHideMs]="1000" />`, { imports: [PasswordInput] });
      toggle().click();
      fixture.detectChanges();
      expect(field()).toHaveAttribute("type", "text");
      vi.advanceTimersByTime(999);
      fixture.detectChanges();
      expect(field()).toHaveAttribute("type", "text");
      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      expect(field()).toHaveAttribute("type", "password");
      expect(toggle()).toHaveAttribute("aria-pressed", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("two-way [(value)]", async () => {
    @Component({
      imports: [PasswordInput],
      template: `<zen-password-input aria-label="pw" [(value)]="pw" /><output>{{ pw() }}</output>`,
    })
    class Host {
      pw = signal("ab");
    }
    const { fixture } = await render(Host);
    expect(field()).toHaveValue("ab");
    await userEvent.type(field(), "cd");
    expect(screen.getByRole("status")).toHaveTextContent("abcd");
    fixture.componentInstance.pw.set("zz");
    await vi.waitFor(() => expect(field()).toHaveValue("zz"));
  });

  it("defaultValue seeds without emitting valueChange", async () => {
    const changed = vi.fn();
    await render(`<zen-password-input aria-label="pw" defaultValue="seed" (valueChange)="changed($event)" />`, {
      imports: [PasswordInput],
      componentProperties: { changed },
    });
    expect(field()).toHaveValue("seed");
    expect(changed).not.toHaveBeenCalled();
    // Clearing back to the model's initial "" must still emit.
    await userEvent.clear(field());
    expect(changed).toHaveBeenLastCalledWith("");
  });

  it("reactive forms round-trip, touch and disable", async () => {
    const control = new FormControl("x", { nonNullable: true });
    await render(`<zen-password-input aria-label="pw" [formControl]="control" /><button>out</button>`, {
      imports: [PasswordInput, ReactiveFormsModule],
      componentProperties: { control },
    });
    expect(field()).toHaveValue("x");
    await userEvent.type(field(), "yz");
    expect(control.value).toBe("xyz");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(control.touched).toBe(true);
    control.setValue("reset");
    await vi.waitFor(() => expect(field()).toHaveValue("reset"));
    control.disable();
    await vi.waitFor(() => expect(field()).toBeDisabled());
    expect(toggle()).toBeDisabled();
  });

  it("signal forms: [formField] round-trips, touches and reports required", async () => {
    @Component({
      imports: [PasswordInput, FormField],
      template: `<zen-password-input aria-label="pw" [formField]="f.pw" /><output>{{ model().pw }}</output><button>out</button>`,
    })
    class Host {
      model = signal({ pw: "" });
      f = form(this.model, (p) => required(p.pw));
    }
    const { fixture } = await render(Host);
    await userEvent.type(field(), "hunter2");
    expect(screen.getByRole("status")).toHaveTextContent("hunter2");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(fixture.componentInstance.f.pw().touched()).toBe(true);
    fixture.componentInstance.model.set({ pw: "" });
    await vi.waitFor(() => expect(field()).toHaveValue(""));
    expect(fixture.componentInstance.f.pw().invalid()).toBe(true);
  });

  it("submits with a native form under its name", async () => {
    await render(`<form><zen-password-input name="pw" aria-label="pw" defaultValue="s3cret" /></form>`, { imports: [PasswordInput] });
    expect(new FormData(document.querySelector("form")!).get("pw")).toBe("s3cret");
  });
});

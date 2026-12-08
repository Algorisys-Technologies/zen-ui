import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Input } from "./input";

describe("Input", () => {
  it("styles the native input; class merges last", async () => {
    await render(`<input zenInput aria-label="Email" type="email" class="zen-h-12 x" />`, { imports: [Input] });
    const box = screen.getByRole("textbox", { name: "Email" });
    expect(box).toHaveAttribute("type", "email");
    expect(box).toHaveClass("zen-rounded-zen-md", "zen-h-12", "x");
    expect(box).not.toHaveClass("zen-h-zen-control");
  });

  it("works with reactive forms and ngModel unchanged", async () => {
    const control = new FormControl("a", { nonNullable: true });
    @Component({
      imports: [Input, ReactiveFormsModule, FormsModule],
      template: `<input zenInput aria-label="r" [formControl]="control" /><input zenInput aria-label="m" [(ngModel)]="m" /><output>{{ m() }}</output>`,
    })
    class Host {
      control = control;
      m = signal("");
    }
    await render(Host);
    await userEvent.type(screen.getByRole("textbox", { name: "r" }), "b");
    expect(control.value).toBe("ab");
    await userEvent.type(screen.getByRole("textbox", { name: "m" }), "hi");
    expect(screen.getByRole("status")).toHaveTextContent("hi");
  });

  // Signal forms do not write aria-invalid on a native input — the caller (or
  // zen-ui's Form, as in React) says it, and the input's style follows.
  it("signal forms bind; aria-invalid from the field shows the error border", async () => {
    @Component({
      imports: [Input, FormField],
      template: `<input zenInput aria-label="Name" [formField]="f.name" [attr.aria-invalid]="f.name().invalid() && f.name().touched()" />`,
    })
    class Host {
      model = signal({ name: "" });
      f = form(this.model, (p) => required(p.name));
    }
    const { fixture } = await render(Host);
    const box = screen.getByRole("textbox", { name: "Name" });
    await userEvent.type(box, "x");
    expect(fixture.componentInstance.model().name).toBe("x");
    await userEvent.clear(box);
    await userEvent.tab();
    await vi.waitFor(() => expect(box).toHaveAttribute("aria-invalid", "true"));
    const error = getComputedStyle(document.documentElement).getPropertyValue("--zen-color-error").trim();
    const probe = document.createElement("div");
    probe.style.color = error;
    document.body.append(probe);
    expect(getComputedStyle(box).borderTopColor).toBe(getComputedStyle(probe).color);
    probe.remove();
  });
});

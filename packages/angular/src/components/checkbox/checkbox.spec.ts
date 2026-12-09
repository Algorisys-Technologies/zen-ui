import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "./checkbox";

describe("Checkbox", () => {
  it("is a role=checkbox button, unchecked by default", async () => {
    await render(`<button zenCheckbox aria-label="Agree"></button>`, { imports: [Checkbox] });
    const box = screen.getByRole("checkbox", { name: "Agree" });
    expect(box.tagName).toBe("BUTTON");
    expect(box).toHaveAttribute("type", "button");
    expect(box).toHaveAttribute("aria-checked", "false");
    expect(box).toHaveAttribute("data-state", "unchecked");
  });

  it("toggles on click and on Space, not on Enter, and emits checkedChange", async () => {
    const changed = vi.fn();
    await render(`<button zenCheckbox aria-label="Agree" (checkedChange)="changed($event)"></button>`, {
      imports: [Checkbox],
      componentProperties: { changed },
    });
    const box = screen.getByRole("checkbox");
    await userEvent.click(box);
    expect(box).toHaveAttribute("aria-checked", "true");
    expect(box).toHaveAttribute("data-state", "checked");
    expect(changed).toHaveBeenLastCalledWith(true);

    box.focus();
    await userEvent.keyboard(" ");
    expect(box).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard("{Enter}");
    expect(box).toHaveAttribute("aria-checked", "false");
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it("two-way binds [(checked)]", async () => {
    @Component({
      imports: [Checkbox],
      template: `<button zenCheckbox aria-label="x" [(checked)]="v"></button><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal(true);
    }
    await render(Host);
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("status").textContent).toBe("false");
  });

  it("indeterminate reads as mixed, and a click checks it", async () => {
    const { rerender } = await render(
      `<button zenCheckbox aria-label="x" [indeterminate]="ind" (checkedChange)="ind = false"></button>`,
      { imports: [Checkbox], componentProperties: { ind: true } },
    );
    const box = screen.getByRole("checkbox");
    expect(box).toHaveAttribute("aria-checked", "mixed");
    expect(box).toHaveAttribute("data-state", "indeterminate");
    await userEvent.click(box);
    await rerender({ componentProperties: { ind: false } });
    expect(box).toHaveAttribute("aria-checked", "true");
  });

  it("an external <label for> names and toggles it", async () => {
    await render(`<label for="terms">Accept terms</label><button zenCheckbox id="terms"></button>`, {
      imports: [Checkbox],
    });
    const box = screen.getByRole("checkbox", { name: "Accept terms" });
    await userEvent.click(screen.getByText("Accept terms"));
    expect(box).toHaveAttribute("aria-checked", "true");
  });

  it("disabled does not toggle", async () => {
    await render(`<button zenCheckbox aria-label="x" disabled></button>`, { imports: [Checkbox] });
    const box = screen.getByRole("checkbox");
    expect(box).toBeDisabled();
    await userEvent.click(box);
    expect(box).toHaveAttribute("aria-checked", "false");
  });

  it("size maps to box classes and class merges", async () => {
    await render(`<button zenCheckbox aria-label="x" size="lg" class="zen-h-8 extra"></button>`, { imports: [Checkbox] });
    const box = screen.getByRole("checkbox");
    expect(box).toHaveClass("zen-w-5", "zen-h-8", "extra");
    expect(box).not.toHaveClass("zen-h-5");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, disable", async () => {
      const control = new FormControl(true, { nonNullable: true });
      await render(`<button zenCheckbox aria-label="x" [formControl]="control"></button>`, {
        imports: [Checkbox, ReactiveFormsModule],
        componentProperties: { control },
      });
      const box = screen.getByRole("checkbox");
      expect(box).toHaveAttribute("aria-checked", "true");
      await userEvent.click(box);
      expect(control.value).toBe(false);
      control.setValue(true);
      await screen.findByRole("checkbox", { checked: true });
      control.disable();
      await vi.waitFor(() => expect(box).toBeDisabled());
    });

    it("reactive forms: blur marks touched", async () => {
      const control = new FormControl(false, { nonNullable: true });
      await render(`<button zenCheckbox aria-label="x" [formControl]="control"></button>`, {
        imports: [Checkbox, ReactiveFormsModule],
        componentProperties: { control },
      });
      screen.getByRole("checkbox").focus();
      await userEvent.tab();
      expect(control.touched).toBe(true);
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [Checkbox, FormsModule],
        template: `<button zenCheckbox aria-label="x" [(ngModel)]="v"></button><output>{{ v }}</output>`,
      })
      class Host {
        v = false;
      }
      await render(Host);
      await userEvent.click(screen.getByRole("checkbox"));
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("true"));
    });

    it("signal forms: [formField] round-trips and reports invalid", async () => {
      @Component({
        imports: [Checkbox, FormField],
        template: `<button zenCheckbox aria-label="x" [formField]="f.agreed"></button><output>{{ model().agreed }}</output>`,
      })
      class Host {
        model = signal({ agreed: false });
        f = form(this.model, (p) => required(p.agreed));
      }
      await render(Host);
      const box = screen.getByRole("checkbox");
      expect(box).toHaveAttribute("aria-invalid", "true");
      await userEvent.click(box);
      expect(screen.getByRole("status").textContent).toBe("true");
      expect(box).not.toHaveAttribute("aria-invalid");
    });
  });
});

describe("Checkbox — native forms and defaults", () => {
  it("defaultChecked seeds an uncontrolled box", async () => {
    await render(`<button zenCheckbox defaultChecked aria-label="a"></button>`, { imports: [Checkbox] });
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  });

  it("name + value submit with a native form only while checked", async () => {
    const { container } = await render(
      `<form><button zenCheckbox name="interests" value="design" aria-label="Design"></button><button zenCheckbox name="interests" aria-label="Dev" defaultChecked></button></form>`,
      { imports: [Checkbox] },
    );
    const form = container.querySelector("form")!;
    expect(new FormData(form).getAll("interests")).toEqual(["on"]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Design" }));
    expect(new FormData(form).getAll("interests")).toEqual(["design", "on"]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Dev" }));
    expect(new FormData(form).getAll("interests")).toEqual(["design"]);
  });
});

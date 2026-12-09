import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Textarea } from "./textarea";

describe("Textarea", () => {
  it("styles the native textarea; native attributes pass through; class merges last", async () => {
    await render(`<textarea zenTextarea aria-label="Bio" rows="4" maxlength="120" placeholder="Tell us more…" class="zen-min-h-40 x"></textarea>`, {
      imports: [Textarea],
    });
    const box = screen.getByRole("textbox", { name: "Bio" });
    expect(box.tagName).toBe("TEXTAREA");
    expect(box).toHaveAttribute("rows", "4");
    expect(box).toHaveAttribute("maxlength", "120");
    expect(box).toHaveClass("zen-rounded-zen-md", "zen-w-full", "zen-min-h-40", "x");
    expect(box).not.toHaveClass("zen-min-h-20");
  });

  it("disabled and readonly are the platform's", async () => {
    await render(`<textarea zenTextarea aria-label="d" disabled></textarea><textarea zenTextarea aria-label="r" readonly defaultValue="Read-only"></textarea>`, {
      imports: [Textarea],
    });
    expect(screen.getByRole("textbox", { name: "d" })).toBeDisabled();
    const ro = screen.getByRole("textbox", { name: "r" }) as HTMLTextAreaElement;
    await userEvent.type(ro, "x");
    expect(ro.value).toBe("Read-only");
  });

  it("defaultValue seeds an uncontrolled field and submits with a native form", async () => {
    const { container } = await render(`<form><textarea zenTextarea name="bio" aria-label="Bio" defaultValue="Hello"></textarea></form>`, {
      imports: [Textarea],
    });
    const box = screen.getByRole("textbox", { name: "Bio" });
    expect(box).toHaveValue("Hello");
    await userEvent.type(box, "!");
    expect(new FormData(container.querySelector("form")!).get("bio")).toBe("Hello!");
  });

  it("reactive forms and ngModel: value in, value out, disable; defaultValue does not fight the form", async () => {
    const control = new FormControl("a", { nonNullable: true });
    @Component({
      imports: [Textarea, ReactiveFormsModule, FormsModule],
      template: `<textarea zenTextarea aria-label="r" defaultValue="ignored" [formControl]="control"></textarea><textarea zenTextarea aria-label="m" [(ngModel)]="m"></textarea><output>{{ m() }}</output>`,
    })
    class Host {
      control = control;
      m = signal("");
    }
    await render(Host);
    const r = screen.getByRole("textbox", { name: "r" });
    expect(r).toHaveValue("a");
    await userEvent.type(r, "b");
    expect(control.value).toBe("ab");
    control.setValue("z");
    await vi.waitFor(() => expect(r).toHaveValue("z"));
    control.disable();
    await vi.waitFor(() => expect(r).toBeDisabled());
    await userEvent.type(screen.getByRole("textbox", { name: "m" }), "hi");
    expect(screen.getByRole("status")).toHaveTextContent("hi");
  });

  it("signal forms: [formField] round-trips and marks touched", async () => {
    @Component({
      imports: [Textarea, FormField],
      template: `<textarea zenTextarea aria-label="Notes" [formField]="f.notes"></textarea>`,
    })
    class Host {
      model = signal({ notes: "seed" });
      f = form(this.model, (p) => required(p.notes));
    }
    const { fixture } = await render(Host);
    const box = screen.getByRole("textbox", { name: "Notes" });
    expect(box).toHaveValue("seed");
    await userEvent.clear(box);
    await userEvent.type(box, "line 1{Enter}line 2");
    expect(fixture.componentInstance.model().notes).toBe("line 1\nline 2");
    await userEvent.tab();
    expect(fixture.componentInstance.f.notes().touched()).toBe(true);
    fixture.componentInstance.model.set({ notes: "" });
    await vi.waitFor(() => expect(box).toHaveValue(""));
    expect(fixture.componentInstance.f.notes().invalid()).toBe(true);
  });
});

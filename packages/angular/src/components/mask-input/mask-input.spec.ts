import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { MaskInput } from "./mask-input";

const box = () => screen.getByRole("textbox") as HTMLInputElement;

describe("MaskInput", () => {
  it("is a native text input with the skeleton as placeholder and Input's styling", async () => {
    await render(`<input zenMaskInput mask="99-9999" aria-label="Code" class="zen-w-40" />`, { imports: [MaskInput] });
    const el = box();
    expect(el).toHaveAccessibleName("Code");
    expect(el).toHaveAttribute("type", "text");
    expect(el).toHaveAttribute("placeholder", "__-____");
    expect(el).toHaveAttribute("autocomplete", "off");
    expect(el).toHaveAttribute("inputmode", "numeric");
    expect(el).toHaveClass("zen-h-zen-control", "zen-w-40");
    expect(el).not.toHaveClass("zen-w-full");
  });

  it("a letter slot means the text keypad; placeholderChar and placeholder", async () => {
    await render(`<input zenMaskInput mask="aa-99" placeholderChar="•" /><input zenMaskInput mask="99" placeholder="Code" />`, {
      imports: [MaskInput],
    });
    const [a, b] = screen.getAllByRole("textbox");
    expect(a).toHaveAttribute("inputmode", "text");
    expect(a).toHaveAttribute("placeholder", "••-••");
    expect(b).toHaveAttribute("placeholder", "Code");
  });

  it("typing formats as you go; a character that cannot go there never lands; maskChange carries raw and complete", async () => {
    const detail = vi.fn();
    @Component({
      imports: [MaskInput],
      template: `<input zenMaskInput mask="aa-9999" [(value)]="v" (maskChange)="detail($event)" /><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal("");
      detail = detail;
    }
    await render(Host);
    await realUser.click(box());
    await realUser.keyboard("1a");
    expect(box()).toHaveValue("a");
    await realUser.keyboard("b");
    expect(box()).toHaveValue("ab-");
    await realUser.keyboard("x12");
    expect(box()).toHaveValue("ab-12");
    expect(screen.getByRole("status").textContent).toBe("ab-12");
    expect(detail).toHaveBeenLastCalledWith({ masked: "ab-12", raw: "ab12", complete: false });
    await realUser.keyboard("34");
    expect(detail).toHaveBeenLastCalledWith({ masked: "ab-1234", raw: "ab1234", complete: true });
  });

  it("Backspace deletes a data character through the literals, never jams", async () => {
    await render(`<input zenMaskInput [mask]="mask" aria-label="Phone" />`, {
      imports: [MaskInput],
      componentProperties: { mask: String.raw`+\9\1 99999 99999` },
    });
    await realUser.click(box());
    await realUser.keyboard("12345");
    expect(box()).toHaveValue("+91 12345 ");
    await realUser.keyboard("{Backspace}");
    expect(box()).toHaveValue("+91 1234");
    await realUser.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
    expect(box()).toHaveValue("");
    await realUser.keyboard("{Backspace}");
    expect(box()).toHaveValue("");
  });

  it("rules merge with the defaults", async () => {
    await render(`<input zenMaskInput mask="AAA-999" [rules]="rules" />`, {
      imports: [MaskInput],
      componentProperties: { rules: { A: /[A-Z]/ } },
    });
    await realUser.click(box());
    await realUser.keyboard("abABC123");
    expect(box()).toHaveValue("ABC-123");
  });

  it("defaultValue is run through the mask and seeds without emitting", async () => {
    const changed = vi.fn();
    await render(`<input zenMaskInput mask="99999 999999" defaultValue="(020) 7946 0018" (valueChange)="changed($event)" />`, {
      imports: [MaskInput],
      componentProperties: { changed },
    });
    expect(box()).toHaveValue("02079 460018");
    expect(changed).not.toHaveBeenCalled();
  });

  it("a bound value is masked for display", async () => {
    await render(`<input zenMaskInput mask="99-99" value="1x234" />`, { imports: [MaskInput] });
    expect(box()).toHaveValue("12-34");
  });

  it("paste finds the characters and skips the furniture", async () => {
    await render(`<input zenMaskInput mask="99999 999999" />`, { imports: [MaskInput] });
    await realUser.click(box());
    // A paste lands the whole string at once, as Playwright's fill does.
    await realUser.fill(box(), "(020) 7946 0018");
    expect(box()).toHaveValue("02079 460018");
  });

  describe("forms", () => {
    it("reactive forms round-trip, touch and disable", async () => {
      const control = new FormControl("12", { nonNullable: true });
      await render(`<input zenMaskInput mask="99-99" [formControl]="control" />`, {
        imports: [MaskInput, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(box()).toHaveValue("12-");
      await realUser.click(box());
      await realUser.keyboard("3");
      expect(control.value).toBe("12-3");
      control.setValue("9876");
      await vi.waitFor(() => expect(box()).toHaveValue("98-76"));
      box().blur();
      expect(control.touched).toBe(true);
      control.disable();
      await vi.waitFor(() => expect(box()).toBeDisabled());
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [MaskInput, FormsModule],
        template: `<input zenMaskInput mask="99-99" [(ngModel)]="v" /><output>{{ v }}</output>`,
      })
      class Host {
        v = "";
      }
      await render(Host);
      await realUser.click(box());
      await realUser.keyboard("123");
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("12-3"));
    });

    it("signal forms: [formField] round-trips and reports invalid", async () => {
      @Component({
        imports: [MaskInput, FormField],
        template: `<input zenMaskInput mask="99-99" [formField]="f.code" /><output>{{ model().code }}</output>`,
      })
      class Host {
        model = signal({ code: "" });
        f = form(this.model, (p) => required(p.code));
      }
      const { fixture } = await render(Host);
      expect(box()).toHaveAttribute("aria-invalid", "true");
      await realUser.click(box());
      await realUser.keyboard("42");
      expect(screen.getByRole("status").textContent).toBe("42-");
      expect(box()).not.toHaveAttribute("aria-invalid");
      fixture.componentInstance.model.set({ code: "7777" });
      await vi.waitFor(() => expect(box()).toHaveValue("77-77"));
    });

    it("a caller's static aria-invalid is kept", async () => {
      await render(`<input zenMaskInput mask="99" aria-invalid="true" />`, { imports: [MaskInput] });
      expect(box()).toHaveAttribute("aria-invalid", "true");
    });
  });
});

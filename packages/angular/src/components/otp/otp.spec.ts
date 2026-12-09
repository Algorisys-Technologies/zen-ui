import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, maxLength, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "./otp";

const ALL = [InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator];
const slots = () => screen.getAllByRole("textbox") as HTMLInputElement[];
const values = () => slots().map((s) => s.value).join("");

/** A real paste: a ClipboardEvent carrying text, dispatched on the focused slot. */
function paste(el: HTMLElement, text: string): void {
  const data = new DataTransfer();
  data.setData("text", text);
  el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
}

describe("InputOTP", () => {
  describe("default layout", () => {
    it("6 digits render as two groups of 3 with one separator; labelled per digit", async () => {
      const { container } = await render(`<zen-input-otp />`, { imports: ALL });
      expect(slots()).toHaveLength(6);
      expect(container.querySelectorAll("zen-input-otp-group")).toHaveLength(2);
      expect(screen.getAllByRole("separator")).toHaveLength(1);
      expect(slots()[0]).toHaveAccessibleName("Digit 1 of 6");
      expect(slots()[5]).toHaveAccessibleName("Digit 6 of 6");
      expect(slots()[0]).toHaveAttribute("autocomplete", "one-time-code");
      expect(slots()[1]).toHaveAttribute("autocomplete", "off");
      expect(slots()[0]).toHaveAttribute("inputmode", "numeric");
    });

    it("maxLength 4 is one group, no separator", async () => {
      const { container } = await render(`<zen-input-otp [maxLength]="4" />`, { imports: ALL });
      expect(slots()).toHaveLength(4);
      expect(container.querySelectorAll("zen-input-otp-group")).toHaveLength(1);
      expect(screen.queryAllByRole("separator")).toHaveLength(0);
    });

    it("groupSizes [2,2,2] gives three groups and two separators", async () => {
      const { container } = await render(`<zen-input-otp [maxLength]="6" [groupSizes]="[2, 2, 2]" />`, { imports: ALL });
      expect(container.querySelectorAll("zen-input-otp-group")).toHaveLength(3);
      expect(screen.getAllByRole("separator")).toHaveLength(2);
    });

    it("a separator template replaces the default dash", async () => {
      await render(`<ng-template #dot><span data-testid="dot">·</span></ng-template><zen-input-otp [separator]="dot" />`, {
        imports: ALL,
      });
      expect(screen.getAllByTestId("dot")).toHaveLength(1);
      expect(screen.queryAllByRole("separator")).toHaveLength(0);
    });
  });

  describe("typing and keys (real input)", () => {
    it("typing advances, emits valueChange and complete once full", async () => {
      const complete = vi.fn();
      @Component({
        imports: [InputOTP],
        template: `<zen-input-otp [(value)]="code" (complete)="complete($event)" /><output>{{ code() }}</output>`,
      })
      class Host {
        code = signal("");
        complete = complete;
      }
      await render(Host);
      await realUser.click(slots()[0]!);
      await realUser.keyboard("12345");
      expect(slots()[5]).toHaveFocus();
      expect(screen.getByRole("status").textContent).toBe("12345");
      expect(complete).not.toHaveBeenCalled();
      await realUser.keyboard("6");
      expect(screen.getByRole("status").textContent).toBe("123456");
      expect(complete).toHaveBeenCalledWith("123456");
    });

    it("a letter never lands", async () => {
      await render(`<zen-input-otp />`, { imports: ALL });
      await realUser.click(slots()[0]!);
      await realUser.keyboard("a");
      expect(slots()[0]).toHaveValue("");
      expect(slots()[0]).toHaveFocus();
      await realUser.keyboard("7");
      expect(values()).toBe("7");
      expect(slots()[1]).toHaveFocus();
    });

    it("Backspace on an empty slot clears the previous digit and moves back", async () => {
      await render(`<zen-input-otp />`, { imports: ALL });
      await realUser.click(slots()[0]!);
      await realUser.keyboard("123");
      expect(slots()[3]).toHaveFocus();
      await realUser.keyboard("{Backspace}");
      expect(values()).toBe("12");
      expect(slots()[2]).toHaveFocus();
      // A filled slot: Backspace clears it and stays.
      await realUser.click(slots()[1]!);
      await realUser.keyboard("{Backspace}");
      expect(slots()[1]).toHaveValue("");
      expect(slots()[1]).toHaveFocus();
    });

    it("arrows move between slots, and reverse in RTL", async () => {
      await render(`<div dir="rtl"><zen-input-otp [maxLength]="4" /></div><zen-input-otp [maxLength]="4" />`, {
        imports: ALL,
      });
      const all = slots();
      const rtl = all.slice(0, 4);
      const ltr = all.slice(4);
      await realUser.click(ltr[1]!);
      await realUser.keyboard("{ArrowRight}");
      expect(ltr[2]).toHaveFocus();
      await realUser.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(ltr[0]).toHaveFocus();
      await realUser.keyboard("{ArrowLeft}");
      expect(ltr[0]).toHaveFocus();
      await realUser.click(rtl[1]!);
      await realUser.keyboard("{ArrowLeft}");
      expect(rtl[2]).toHaveFocus();
    });
  });

  describe("paste", () => {
    it("fills from a paste, digits only, and focuses the last filled slot", async () => {
      const complete = vi.fn();
      @Component({ imports: [InputOTP], template: `<zen-input-otp (complete)="complete($event)" />` })
      class Host {
        complete = complete;
      }
      await render(Host);
      slots()[2]!.focus();
      paste(slots()[2]!, "Code: 98-76 54");
      await vi.waitFor(() => expect(values()).toBe("987654"));
      expect(slots()[5]).toHaveFocus();
      expect(complete).toHaveBeenCalledWith("987654");
    });

    it("pasteTransformer runs before digits are extracted", async () => {
      await render(`<zen-input-otp [pasteTransformer]="t" />`, {
        imports: ALL,
        componentProperties: { t: (s: string) => s.replace(/O/g, "0") },
      });
      slots()[0]!.focus();
      paste(slots()[0]!, "1O2");
      await vi.waitFor(() => expect(values()).toBe("102"));
      expect(slots()[2]).toHaveFocus();
    });
  });

  describe("compound API", () => {
    it("projected groups, slots and separator replace the default layout", async () => {
      await render(
        `<zen-input-otp [maxLength]="4" defaultValue="12">
          <zen-input-otp-group class="zen-gap-4"><input zenInputOTPSlot [index]="0" /><input zenInputOTPSlot [index]="1" /></zen-input-otp-group>
          <zen-input-otp-separator />
          <zen-input-otp-group><input zenInputOTPSlot [index]="2" /><input zenInputOTPSlot [index]="3" /></zen-input-otp-group>
        </zen-input-otp>`,
        { imports: ALL },
      );
      expect(slots()).toHaveLength(4);
      expect(screen.getAllByRole("separator")).toHaveLength(1);
      expect(values()).toBe("12");
      expect(document.querySelector("zen-input-otp-group")).toHaveClass("zen-gap-4");
      await realUser.click(slots()[2]!);
      await realUser.keyboard("3");
      expect(values()).toBe("123");
      expect(slots()[3]).toHaveFocus();
    });
  });

  describe("defaults, disabled, styling", () => {
    it("defaultValue seeds without emitting", async () => {
      const changed = vi.fn();
      await render(`<zen-input-otp defaultValue="4321" (valueChange)="changed($event)" />`, {
        imports: ALL,
        componentProperties: { changed },
      });
      expect(values()).toBe("4321");
      expect(changed).not.toHaveBeenCalled();
    });

    it("disabled disables every slot and dims the container", async () => {
      const { container } = await render(`<zen-input-otp [maxLength]="4" disabled value="1234" />`, { imports: ALL });
      for (const s of slots()) expect(s).toBeDisabled();
      expect(values()).toBe("1234");
      expect(getComputedStyle(container.querySelector("zen-input-otp")!).opacity).toBe("0.5");
    });

    it("borderColor / focusBorderColor set the slot border variables; slotClass reaches every slot", async () => {
      await render(`<zen-input-otp [maxLength]="4" borderColor="rgb(255, 0, 0)" focusBorderColor="rgb(0, 0, 255)" slotClass="zen-w-8" />`, {
        imports: ALL,
      });
      const s = slots()[0]!;
      expect(getComputedStyle(s).borderTopColor).toBe("rgb(255, 0, 0)");
      expect(getComputedStyle(s).borderTopWidth).toBe("1px");
      s.focus();
      await vi.waitFor(() => expect(getComputedStyle(s).borderTopColor).toBe("rgb(0, 0, 255)"));
      expect(getComputedStyle(s).borderTopWidth).toBe("2px");
      for (const x of slots()) expect(x).toHaveClass("zen-w-8");
      expect(s.getBoundingClientRect().width).toBe(32);
    });

    it("class and containerClass merge onto the container", async () => {
      const { container } = await render(`<zen-input-otp class="zen-gap-6" containerClass="zen-p-1" />`, { imports: ALL });
      const host = container.querySelector("zen-input-otp")!;
      expect(host).toHaveClass("zen-gap-6", "zen-p-1", "zen-flex");
      expect(host).not.toHaveClass("zen-gap-2");
    });
  });

  describe("forms", () => {
    it("reactive forms round-trip and disable", async () => {
      const control = new FormControl("12", { nonNullable: true });
      await render(`<zen-input-otp [maxLength]="4" [formControl]="control" />`, {
        imports: [...ALL, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(values()).toBe("12");
      await realUser.click(slots()[2]!);
      await realUser.keyboard("3");
      expect(control.value).toBe("123");
      control.setValue("9876");
      await vi.waitFor(() => expect(values()).toBe("9876"));
      (document.activeElement as HTMLElement).blur();
      expect(control.touched).toBe(true);
      control.disable();
      await vi.waitFor(() => expect(slots()[0]).toBeDisabled());
    });

    it("signal forms: [formField] round-trips and reports invalid", async () => {
      @Component({
        imports: [InputOTP, FormField],
        // A signal-forms field owns maxLength: it comes from the schema, not a binding.
        template: `<zen-input-otp [formField]="f.code" /><output>{{ model().code }}</output>`,
      })
      class Host {
        model = signal({ code: "" });
        f = form(this.model, (p) => {
          required(p.code);
          maxLength(p.code, 4);
        });
      }
      const { fixture } = await render(Host);
      expect(slots()[0]).toHaveAttribute("aria-invalid", "true");
      await realUser.click(slots()[0]!);
      await realUser.keyboard("42");
      expect(screen.getByRole("status").textContent).toBe("42");
      expect(slots()).toHaveLength(4);
      expect(slots()[0]).not.toHaveAttribute("aria-invalid");
      fixture.componentInstance.model.set({ code: "7" });
      await vi.waitFor(() => expect(values()).toBe("7"));
    });
  });
});

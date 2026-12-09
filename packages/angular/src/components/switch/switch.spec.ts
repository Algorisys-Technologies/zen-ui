import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { Switch } from "./switch";

describe("Switch", () => {
  it("is a role=switch button with a thumb, unchecked by default (Radix's DOM)", async () => {
    await render(`<button zenSwitch aria-label="Wifi"></button>`, { imports: [Switch] });
    const sw = screen.getByRole("switch", { name: "Wifi" });
    expect(sw.tagName).toBe("BUTTON");
    expect(sw).toHaveAttribute("type", "button");
    expect(sw).toHaveAttribute("aria-checked", "false");
    expect(sw).toHaveAttribute("data-state", "unchecked");
    expect(sw).toHaveAttribute("value", "on");
    const thumb = sw.querySelector("span")!;
    expect(thumb).toHaveAttribute("data-state", "unchecked");
    expect(thumb).toHaveClass("zen-rounded-zen-full", "zen-h-4", "zen-w-4");
  });

  it("toggles on click, Space AND Enter (real keys), emitting checkedChange", async () => {
    const changed = vi.fn();
    await render(`<button zenSwitch aria-label="x" (checkedChange)="changed($event)"></button>`, {
      imports: [Switch],
      componentProperties: { changed },
    });
    const sw = screen.getByRole("switch");
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    expect(sw).toHaveAttribute("data-state", "checked");
    expect(sw.querySelector("span")).toHaveAttribute("data-state", "checked");
    expect(changed).toHaveBeenLastCalledWith(true);

    sw.focus();
    await realUser.keyboard(" ");
    await vi.waitFor(() => expect(sw).toHaveAttribute("aria-checked", "false"));
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(sw).toHaveAttribute("aria-checked", "true"));
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it("two-way binds [(checked)]", async () => {
    @Component({
      imports: [Switch],
      template: `<button zenSwitch aria-label="x" [(checked)]="v"></button><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal(true);
    }
    await render(Host);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("switch"));
    expect(screen.getByRole("status").textContent).toBe("false");
  });

  it("sizes map to track and thumb classes; md by default; class merges on the track", async () => {
    await render(
      `<button zenSwitch aria-label="sm" size="sm"></button><button zenSwitch aria-label="md"></button><button zenSwitch aria-label="lg" size="lg" class="zen-w-14 data-[state=checked]:zen-bg-zen-success"></button>`,
      { imports: [Switch] },
    );
    const sm = screen.getByRole("switch", { name: "sm" });
    expect(sm).toHaveClass("zen-h-4", "zen-w-7");
    expect(sm.querySelector("span")).toHaveClass("zen-h-3", "zen-w-3", "data-[state=checked]:zen-translate-x-3");
    expect(screen.getByRole("switch", { name: "md" })).toHaveClass("zen-h-5", "zen-w-9", "zen-peer");
    const lg = screen.getByRole("switch", { name: "lg" });
    expect(lg).toHaveClass("zen-h-6", "zen-w-14", "data-[state=checked]:zen-bg-zen-success");
    expect(lg).not.toHaveClass("zen-w-11");
    expect(lg).not.toHaveClass("data-[state=checked]:zen-bg-zen-primary");
    expect(lg.querySelector("span")).toHaveClass("zen-h-5", "zen-w-5");
  });

  it("the checked thumb really moves (data-state translate is live CSS)", async () => {
    await render(`<button zenSwitch aria-label="a"></button><button zenSwitch aria-label="b" defaultChecked></button>`, { imports: [Switch] });
    const left = (name: string) => screen.getByRole("switch", { name }).querySelector("span")!.getBoundingClientRect().left - screen.getByRole("switch", { name }).getBoundingClientRect().left;
    expect(left("b") - left("a")).toBeCloseTo(14, 0); // translate-x-4 minus translate-x-0.5 = 16px - 2px
  });

  it("an external <label for> names and toggles it", async () => {
    await render(`<label for="as">Autosave</label><button zenSwitch id="as"></button>`, { imports: [Switch] });
    const sw = screen.getByRole("switch", { name: "Autosave" });
    await userEvent.click(screen.getByText("Autosave"));
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("disabled does not toggle and sets data-disabled", async () => {
    await render(`<button zenSwitch aria-label="x" disabled defaultChecked></button>`, { imports: [Switch] });
    const sw = screen.getByRole("switch");
    expect(sw).toBeDisabled();
    expect(sw).toHaveAttribute("data-disabled", "");
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
  });

  it("required and invalid reach ARIA", async () => {
    await render(`<button zenSwitch aria-label="x" required invalid></button>`, { imports: [Switch] });
    const sw = screen.getByRole("switch");
    expect(sw).toHaveAttribute("aria-required", "true");
    expect(sw).toHaveAttribute("aria-invalid", "true");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, disable, touched", async () => {
      const control = new FormControl(true, { nonNullable: true });
      await render(`<button zenSwitch aria-label="x" [formControl]="control"></button>`, {
        imports: [Switch, ReactiveFormsModule],
        componentProperties: { control },
      });
      const sw = screen.getByRole("switch");
      expect(sw).toHaveAttribute("aria-checked", "true");
      await userEvent.click(sw);
      expect(control.value).toBe(false);
      control.setValue(true);
      await screen.findByRole("switch", { checked: true });
      await userEvent.tab();
      expect(control.touched).toBe(true);
      control.disable();
      await vi.waitFor(() => expect(sw).toBeDisabled());
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [Switch, FormsModule],
        template: `<button zenSwitch aria-label="x" [(ngModel)]="v"></button><output>{{ v }}</output>`,
      })
      class Host {
        v = false;
      }
      await render(Host);
      await userEvent.click(screen.getByRole("switch"));
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("true"));
    });

    it("signal forms: [formField] round-trips and reports invalid", async () => {
      @Component({
        imports: [Switch, FormField],
        template: `<button zenSwitch aria-label="x" [formField]="f.on"></button><output>{{ model().on }}</output>`,
      })
      class Host {
        model = signal({ on: false });
        f = form(this.model, (p) => required(p.on));
      }
      const { fixture } = await render(Host);
      const sw = screen.getByRole("switch");
      expect(sw).toHaveAttribute("aria-invalid", "true");
      await userEvent.click(sw);
      expect(screen.getByRole("status").textContent).toBe("true");
      expect(sw).not.toHaveAttribute("aria-invalid");
      fixture.componentInstance.model.set({ on: false });
      await vi.waitFor(() => expect(sw).toHaveAttribute("aria-checked", "false"));
    });
  });

  describe("native forms and defaults", () => {
    it("defaultChecked seeds an uncontrolled switch", async () => {
      await render(`<button zenSwitch defaultChecked aria-label="a"></button>`, { imports: [Switch] });
      expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
    });

    it("name + value submit with a native form only while checked", async () => {
      const { container } = await render(
        `<form><button zenSwitch name="notifications" defaultChecked aria-label="N"></button><button zenSwitch name="beta" value="yes" aria-label="B"></button></form>`,
        { imports: [Switch] },
      );
      const fd = () => new FormData(container.querySelector("form")!);
      expect(fd().get("notifications")).toBe("on");
      expect(fd().get("beta")).toBeNull();
      await userEvent.click(screen.getByRole("switch", { name: "B" }));
      expect(fd().get("beta")).toBe("yes");
      await userEvent.click(screen.getByRole("switch", { name: "N" }));
      expect(fd().get("notifications")).toBeNull();
    });
  });
});

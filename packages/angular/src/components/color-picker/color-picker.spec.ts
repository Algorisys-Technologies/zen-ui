import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { ColorPicker } from "./color-picker";

const BRAND = [
  { value: "#1e3a8a", label: "Navy" },
  { value: "#3b82f6", label: "Ocean" },
];

@Component({
  imports: [ColorPicker],
  template: `<zen-color-picker [(value)]="v" (valueChange)="seen.push($event)" /><output>{{ v() }}</output>`,
})
class Picker {
  v = signal("#3b82f6");
  seen: string[] = [];
}

const trigger = () => screen.getByRole("button", { name: "Choose a colour" });

describe("ColorPicker", () => {
  it("the trigger is an outline button named by label, showing the swatch and the colour's name", async () => {
    await render(Picker);
    const t = trigger();
    expect(t).toHaveAttribute("aria-haspopup", "dialog");
    expect(t).toHaveAttribute("aria-expanded", "false");
    expect(t).toHaveClass("zen-justify-start", "zen-gap-2", "zen-font-normal");
    expect(t).toHaveTextContent("Blue");
    const swatch = t.querySelector("span[aria-hidden]")!;
    expect(getComputedStyle(swatch).backgroundColor).toBe("rgb(59, 130, 246)");
    expect(swatch.getBoundingClientRect().width).toBe(16);
  });

  it("an off-palette value shows its hex; no value shows the placeholder, muted", async () => {
    await render(`<zen-color-picker defaultValue="#7C3AED" /><zen-color-picker label="Empty" placeholder="Pick a brand colour" />`, {
      imports: [ColorPicker],
    });
    expect(trigger()).toHaveTextContent("#7c3aed");
    const empty = screen.getByRole("button", { name: "Empty" });
    expect(empty).toHaveTextContent("Pick a brand colour");
    expect(empty.lastElementChild).toHaveClass("zen-text-zen-muted-fg");
  });

  it("opens a dialog under the trigger, start-aligned, with the palette, the platform picker and a hex field; focus lands on the chosen swatch", async () => {
    await render(Picker);
    await realUser.click(trigger());
    const dialog = await screen.findByRole("dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAttribute("data-align", "start");
    expect(dialog).toHaveClass("zen-w-auto", "zen-flex", "zen-flex-col", "zen-gap-3");
    const group = screen.getByRole("radiogroup", { name: "Choose a colour" });
    expect(screen.getAllByRole("radio").map((r) => r.getAttribute("aria-label"))).toEqual([
      "Red", "Orange", "Yellow", "Green", "Blue", "Indigo", "Purple", "Pink", "Stone", "Black",
    ]);
    await vi.waitFor(() => expect(screen.getByRole("radio", { name: "Blue" })).toHaveFocus());
    expect(group).toBeInTheDocument();
    const native = dialog.querySelector<HTMLInputElement>('input[type="color"]')!;
    expect(native.value).toBe("#3b82f6");
    expect(native.closest("label")).toHaveAttribute("title", "Custom colour");
    expect(native.closest("label")).toHaveTextContent("Custom colour");
    const hex = screen.getByRole("textbox", { name: "Hex colour" });
    expect(hex).toHaveValue("#3b82f6");
    expect(hex).toHaveAttribute("placeholder", "#3b82f6");
    expect(hex).toHaveAttribute("spellcheck", "false");
    expect(hex).toHaveAttribute("autocomplete", "off");
  });

  // A narrow palette: the default one is 408px wide, wider than the 414px test viewport allows unpushed.
  it("the panel sits 4px under the trigger with their start edges aligned", async () => {
    await render(`<div style="padding: 40px"><zen-color-picker [colors]="brand" [allowCustom]="false" /></div>`, {
      imports: [ColorPicker],
      componentProperties: { brand: BRAND },
    });
    await realUser.click(trigger());
    const d = (await screen.findByRole("dialog")).getBoundingClientRect();
    const t = trigger().getBoundingClientRect();
    expect(Math.round(d.left)).toBe(Math.round(t.left));
    expect(Math.round(d.top - t.bottom)).toBe(4);
  });

  it("a swatch click commits and keeps the panel open; Escape closes", async () => {
    const { fixture } = await render(Picker);
    await realUser.click(trigger());
    await realUser.click(await screen.findByRole("radio", { name: "Green" }));
    expect(fixture.componentInstance.v()).toBe("#22c55e");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(trigger()).toHaveTextContent("Green");
    expect(screen.getByRole("textbox", { name: "Hex colour" })).toHaveValue("#22c55e");
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("arrow keys in the palette change the colour", async () => {
    const { fixture } = await render(Picker);
    await realUser.click(trigger());
    await vi.waitFor(() => expect(screen.getByRole("radio", { name: "Blue" })).toHaveFocus());
    await realUser.keyboard("{ArrowRight}");
    expect(fixture.componentInstance.v()).toBe("#6366f1");
  });

  it("the hex field commits only a colour that parses, and does not fight the typing", async () => {
    const { fixture } = await render(Picker);
    await realUser.click(trigger());
    const hex = await screen.findByRole("textbox", { name: "Hex colour" });
    await userEvent.clear(hex);
    await userEvent.type(hex, "#3b");
    expect(fixture.componentInstance.v()).toBe("#3b82f6");
    await userEvent.type(hex, "8");
    // "#3b8" is already a colour — committed, but the field keeps what was typed.
    expect(fixture.componentInstance.v()).toBe("#33bb88");
    expect(hex).toHaveValue("#3b8");
    await userEvent.type(hex, "2f6");
    expect(hex).toHaveValue("#3b82f6");
    expect(fixture.componentInstance.v()).toBe("#3b82f6");
    await userEvent.clear(hex);
    await userEvent.type(hex, " ABC ");
    expect(fixture.componentInstance.v()).toBe("#aabbcc");
    expect(fixture.componentInstance.seen).not.toContain("");
  });

  it("the platform picker commits its colour", async () => {
    const { fixture } = await render(Picker);
    await realUser.click(trigger());
    const native = (await screen.findByRole("dialog")).querySelector<HTMLInputElement>('input[type="color"]')!;
    native.value = "#ff0000";
    native.dispatchEvent(new Event("input", { bubbles: true }));
    expect(fixture.componentInstance.v()).toBe("#ff0000");
  });

  it("allowCustom=false leaves the palette alone; a custom palette replaces the default", async () => {
    await render(`<zen-color-picker [colors]="brand" [allowCustom]="false" />`, { imports: [ColorPicker], componentProperties: { brand: BRAND } });
    await realUser.click(trigger());
    const dialog = await screen.findByRole("dialog");
    expect(screen.getAllByRole("radio").map((r) => r.getAttribute("aria-label"))).toEqual(["Navy", "Ocean"]);
    expect(dialog.querySelector("input")).toBeNull();
  });

  it("an empty palette shows only the custom row", async () => {
    await render(`<zen-color-picker [colors]="[]" />`, { imports: [ColorPicker] });
    await realUser.click(trigger());
    await screen.findByRole("dialog");
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Hex colour" })).toBeInTheDocument();
  });

  it("disabled: the trigger does not open", async () => {
    await render(`<zen-color-picker disabled />`, { imports: [ColorPicker] });
    expect(trigger()).toBeDisabled();
  });

  it("defaultValue seeds without emitting", async () => {
    const seen: string[] = [];
    await render(`<zen-color-picker defaultValue="F97316" (valueChange)="seen.push($event)" />`, {
      imports: [ColorPicker],
      componentProperties: { seen },
    });
    expect(trigger()).toHaveTextContent("Orange");
    expect(seen).toEqual([]);
  });

  it("reactive forms and signal forms bind the value", async () => {
    const control = new FormControl("#000000", { nonNullable: true });
    @Component({
      imports: [ColorPicker, ReactiveFormsModule, FormField],
      template: `<zen-color-picker label="r" [formControl]="control" /><zen-color-picker label="s" [formField]="f.c" />`,
    })
    class Host {
      control = control;
      model = signal({ c: "#ec4899" });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    expect(screen.getByRole("button", { name: "r" })).toHaveTextContent("Black");
    expect(screen.getByRole("button", { name: "s" })).toHaveTextContent("Pink");
    await realUser.click(screen.getByRole("button", { name: "r" }));
    await realUser.click(await screen.findByRole("radio", { name: "Red" }));
    expect(control.value).toBe("#ef4444");
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(control.touched).toBe(true);
    await realUser.click(screen.getByRole("button", { name: "s" }));
    await realUser.click(await screen.findByRole("radio", { name: "Stone" }));
    expect(fixture.componentInstance.model().c).toBe("#78716c");
    control.disable();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "r" })).toBeDisabled());
  });
});

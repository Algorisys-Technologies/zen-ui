import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { ColorPalette } from "./color-palette";

const BRAND = [
  { value: "#1e3a8a", label: "Navy" },
  { value: "#3b82f6", label: "Ocean" },
  { value: "#facc15", label: "Sun" },
];

describe("ColorPalette", () => {
  it("is a named radiogroup of swatches; a bare hex is named by its hex", async () => {
    const { container } = await render(`<zen-color-palette label="Unnamed" [colors]="['#3B82F6', '#ef4444']" class="x" />`, {
      imports: [ColorPalette],
    });
    const group = screen.getByRole("radiogroup", { name: "Unnamed" });
    expect(group).toBe(container.querySelector("zen-color-palette"));
    expect(group).toHaveClass("zen-flex", "zen-flex-wrap", "zen-gap-1.5", "x");
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("aria-label"))).toEqual(["#3b82f6", "#ef4444"]);
    expect(radios[0]).toHaveAttribute("title", "#3b82f6");
    expect(radios[0]).toHaveAttribute("type", "button");
    expect(radios[0]).toHaveAttribute("aria-checked", "false");
    expect(getComputedStyle(radios[0]).backgroundColor).toBe("rgb(59, 130, 246)");
    // Nothing chosen: the first swatch is the tab stop.
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1]);
    expect(radios[0].getBoundingClientRect().width).toBe(32);
  });

  it("labels name the swatches; size sets the swatch", async () => {
    await render(`<zen-color-palette label="Named" size="lg" [colors]="brand" />`, { imports: [ColorPalette], componentProperties: { brand: BRAND } });
    expect(screen.getAllByRole("radio").map((r) => r.getAttribute("aria-label"))).toEqual(["Navy", "Ocean", "Sun"]);
    expect(screen.getByRole("radio", { name: "Navy" }).getBoundingClientRect().width).toBe(40);
  });

  it("a click chooses; the chosen swatch is checked, the tab stop, and ticked in a readable ink", async () => {
    @Component({
      imports: [ColorPalette],
      template: `<zen-color-palette label="p" [colors]="brand" [(value)]="v" />`,
    })
    class Host {
      brand = BRAND;
      v = signal("#3B82F6");
    }
    const { fixture } = await render(Host);
    // "#3B82F6" and "#3b82f6" are one colour.
    expect(screen.getByRole("radio", { name: "Ocean" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("radio", { name: "Navy" }));
    expect(fixture.componentInstance.v()).toBe("#1e3a8a");
    const navy = screen.getByRole("radio", { name: "Navy" });
    expect(navy).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByRole("radio").map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    expect(navy.querySelector("svg")).toHaveAttribute("stroke", "#ffffff");
    await userEvent.click(screen.getByRole("radio", { name: "Sun" }));
    expect(screen.getByRole("radio", { name: "Sun" }).querySelector("svg")).toHaveAttribute("stroke", "#000000");
    expect(navy.querySelector("svg")).toBeNull();
  });

  it("arrows move the choice (Down/Up too), clamped at the ends; Home/End jump; focus follows", async () => {
    const seen: string[] = [];
    await render(`<zen-color-palette label="p" [colors]="brand" defaultValue="#3b82f6" (valueChange)="seen.push($event)" />`, {
      imports: [ColorPalette],
      componentProperties: { brand: BRAND, seen },
    });
    screen.getByRole("radio", { name: "Ocean" }).focus();
    await realUser.keyboard("{ArrowRight}");
    expect(seen.at(-1)).toBe("#facc15");
    expect(screen.getByRole("radio", { name: "Sun" })).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(seen.at(-1)).toBe("#facc15");
    await realUser.keyboard("{Home}");
    expect(seen.at(-1)).toBe("#1e3a8a");
    await realUser.keyboard("{ArrowUp}");
    expect(seen.at(-1)).toBe("#1e3a8a");
    await realUser.keyboard("{ArrowDown}");
    expect(seen.at(-1)).toBe("#3b82f6");
    await realUser.keyboard("{End}");
    expect(seen.at(-1)).toBe("#facc15");
    await realUser.keyboard("{ArrowLeft}");
    expect(seen.at(-1)).toBe("#3b82f6");
    expect(screen.getByRole("radio", { name: "Ocean" })).toHaveFocus();
  });

  it("in RTL ArrowLeft moves forward", async () => {
    const seen: string[] = [];
    await render(`<div dir="rtl"><zen-color-palette label="p" [colors]="brand" defaultValue="#1e3a8a" (valueChange)="seen.push($event)" /></div>`, {
      imports: [ColorPalette],
      componentProperties: { brand: BRAND, seen },
    });
    screen.getByRole("radio", { name: "Navy" }).focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(seen).toEqual(["#3b82f6"]);
  });

  it("disabled: dimmed, aria-disabled, every swatch disabled, keys do nothing", async () => {
    const seen: string[] = [];
    await render(`<zen-color-palette label="p" disabled [colors]="brand" (valueChange)="seen.push($event)" />`, {
      imports: [ColorPalette],
      componentProperties: { brand: BRAND, seen },
    });
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveClass("zen-opacity-50");
    expect(screen.getAllByRole("radio").every((r) => (r as HTMLButtonElement).disabled)).toBe(true);
    group.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(seen).toEqual([]);
  });

  it("defaultValue seeds (normalised) without emitting", async () => {
    const seen: string[] = [];
    await render(`<zen-color-palette label="p" [colors]="brand" defaultValue="FACC15" (valueChange)="seen.push($event)" />`, {
      imports: [ColorPalette],
      componentProperties: { brand: BRAND, seen },
    });
    expect(screen.getByRole("radio", { name: "Sun" })).toHaveAttribute("aria-checked", "true");
    expect(seen).toEqual([]);
  });

  it("reactive forms and signal forms bind the value", async () => {
    const control = new FormControl("#1e3a8a", { nonNullable: true });
    @Component({
      imports: [ColorPalette, ReactiveFormsModule, FormField],
      template: `<zen-color-palette label="r" [colors]="brand" [formControl]="control" /><zen-color-palette label="s" [colors]="brand" [formField]="f.c" />`,
    })
    class Host {
      brand = BRAND;
      control = control;
      model = signal({ c: "#facc15" });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    const r = screen.getByRole("radiogroup", { name: "r" });
    expect(r.querySelector('[aria-checked="true"]')).toHaveAttribute("aria-label", "Navy");
    await userEvent.click(r.querySelector('[aria-label="Sun"]')!);
    expect(control.value).toBe("#facc15");
    control.disable();
    await vi.waitFor(() => expect(r).toHaveAttribute("aria-disabled", "true"));
    const s = screen.getByRole("radiogroup", { name: "s" });
    expect(s.querySelector('[aria-checked="true"]')).toHaveAttribute("aria-label", "Sun");
    await userEvent.click(s.querySelector('[aria-label="Navy"]')!);
    expect(fixture.componentInstance.model().c).toBe("#1e3a8a");
  });
});

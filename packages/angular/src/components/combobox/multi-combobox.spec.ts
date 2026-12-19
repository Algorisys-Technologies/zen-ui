import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import type { ComboboxOption } from "./combobox";
import { MultiCombobox } from "./multi-combobox";

const ROLES: ComboboxOption[] = [
  { value: "engineer", label: "Engineer" },
  { value: "designer", label: "Designer" },
  { value: "pm", label: "Product Manager" },
  { value: "sales", label: "Sales" },
  { value: "support", label: "Support" },
];

const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
const trigger = () => document.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
const input = () => document.querySelector<HTMLInputElement>("[cmdk-input]")!;
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="dialog"] [role="option"]')];
const chips = () => [...trigger().querySelectorAll<HTMLElement>(".zen-truncate")].map((c) => c.textContent!.trim());
const removeButtons = () => [...trigger().querySelectorAll<HTMLElement>('[role="button"]')];

async function open() {
  await userEvent.click(trigger());
  await settle();
}

describe("MultiCombobox", () => {
  it("shows the placeholder when empty, chips when not, with React's trigger classes", async () => {
    await render(`<zen-multi-combobox [options]="o" placeholder="Pick roles" [width]="320" />`, { componentProperties: { o: ROLES }, imports: [MultiCombobox] });
    const t = trigger();
    expect(t.textContent!.trim()).toBe("Pick roles");
    expect(t.className).toContain("zen-text-zen-muted-fg");
    expect(t.className).toContain("zen-min-h-10");
    expect(t.style.minWidth).toBe("320px");
    expect(t).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("picking toggles membership and keeps the panel open; ticks and chips follow", async () => {
    const seen: unknown[] = [];
    await render(`<zen-multi-combobox [options]="o" (valueChange)="v($event)" (optionsChange)="opts($event)" />`, {
      componentProperties: {
        o: ROLES,
        v: (x: string[]) => seen.push(x),
        opts: (x: ComboboxOption[]) => seen.push(x.map((o) => o.label)),
      },
      imports: [MultiCombobox],
    });
    await open();
    await realUser.keyboard("{ArrowDown}");
    await realUser.keyboard("{Enter}");
    await realUser.keyboard("{ArrowDown}");
    await realUser.keyboard("{Enter}");
    await settle();
    expect(seen).toEqual([["designer"], ["Designer"], ["designer", "pm"], ["Designer", "Product Manager"]]);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(document.activeElement).toBe(input());
    expect(chips()).toEqual(["Designer", "Product Manager"]);
    const ticks = rows().map((r) => (r.querySelector("svg") as SVGElement).style.opacity);
    expect(ticks).toEqual(["0", "1", "1", "0", "0"]);
    // The highlight stays where it was after a pick.
    expect(document.querySelector('[data-selected="true"]')!.textContent!.trim()).toBe("Product Manager");
    await realUser.keyboard("{ArrowUp}");
    await realUser.keyboard("{Enter}");
    await settle();
    expect(chips()).toEqual(["Product Manager"]);
  });

  it("a chip's ✕ removes it by click or Enter without opening the panel", async () => {
    await render(`<zen-multi-combobox [options]="o" [defaultValue]="['engineer', 'designer', 'pm']" />`, { componentProperties: { o: ROLES }, imports: [MultiCombobox] });
    expect(chips()).toEqual(["Engineer", "Designer", "Product Manager"]);
    const x = removeButtons()[0];
    expect(x).toHaveAttribute("aria-label", "Remove Engineer");
    expect(x.tabIndex).toBe(0);
    await userEvent.click(x);
    await settle();
    expect(chips()).toEqual(["Designer", "Product Manager"]);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    removeButtons()[0].focus();
    await realUser.keyboard("{Enter}");
    await settle();
    expect(chips()).toEqual(["Product Manager"]);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    removeButtons()[0].focus();
    await realUser.keyboard(" ");
    await settle();
    expect(trigger().textContent!.trim()).toBe("Select…");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("collapses past maxDisplayed into +N more", async () => {
    await render(`<zen-multi-combobox [options]="o" [maxDisplayed]="2" [defaultValue]="['engineer', 'designer', 'pm', 'sales', 'support']" />`, {
      componentProperties: { o: ROLES },
      imports: [MultiCombobox],
    });
    expect(chips()).toEqual(["Engineer", "Designer"]);
    expect(trigger().textContent).toContain("+3 more");
  });

  it("Clear all empties the selection and keeps the panel open; showClearAll=false hides it", async () => {
    const { rerender } = await render(`<zen-multi-combobox [options]="o" [defaultValue]="['engineer', 'pm']" />`, {
      componentProperties: { o: ROLES },
      imports: [MultiCombobox],
    });
    await open();
    const clear = screen.getByRole("button", { name: "Clear all (2)" });
    await userEvent.click(clear);
    await settle();
    expect(trigger().textContent!.trim()).toBe("Select…");
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Clear all/ })).toBeNull();
    void rerender;
  });

  it("Tab cycles between the search input and Clear all, inside the open panel (Radix's loop)", async () => {
    await render(`<zen-multi-combobox [options]="o" [defaultValue]="['engineer']" />`, { componentProperties: { o: ROLES }, imports: [MultiCombobox] });
    await open();
    const clear = screen.getByRole("button", { name: "Clear all (1)" });
    expect(document.activeElement).toBe(input());
    await realUser.keyboard("{Tab}");
    expect(document.activeElement).toBe(clear);
    await realUser.keyboard("{Tab}");
    expect(document.activeElement).toBe(input());
    await realUser.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(clear);
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("showClearAll=false hides the Clear all button", async () => {
    await render(`<zen-multi-combobox [options]="o" [defaultValue]="['engineer']" [showClearAll]="false" />`, {
      componentProperties: { o: ROLES },
      imports: [MultiCombobox],
    });
    await open();
    expect(screen.queryByRole("button", { name: /Clear all/ })).toBeNull();
  });

  it("creatable appends the returned option and keeps the panel open", async () => {
    @Component({
      imports: [MultiCombobox],
      template: `<zen-multi-combobox [options]="tags()" [(value)]="picked" creatable [onCreate]="add" />`,
    })
    class Host {
      tags = signal<ComboboxOption[]>([{ value: "bug", label: "bug" }]);
      picked = signal<string[]>(["bug"]);
      add = (label: string) => {
        const opt = { value: label.toLowerCase(), label };
        this.tags.update((t) => [...t, opt]);
        return opt;
      };
    }
    const { fixture } = await render(Host);
    await open();
    await realUser.type(input(), "Design");
    await settle();
    await realUser.keyboard("{Enter}");
    await settle();
    expect(fixture.componentInstance.picked()).toEqual(["bug", "design"]);
    expect(chips()).toEqual(["bug", "Design"]);
    expect(input().value).toBe("");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("async: chips keep their labels after the result page rotates", async () => {
    const all = Array.from({ length: 20 }, (_, i) => ({ value: `user-${i + 1}`, label: `User ${i + 1}` }));
    const search = async (q: string) => all.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())).slice(0, 3);
    await render(`<zen-multi-combobox [onSearch]="s" [debounceMs]="0" />`, { componentProperties: { s: search }, imports: [MultiCombobox] });
    await open();
    await settle(30);
    await realUser.keyboard("{Enter}");
    await settle();
    expect(chips()).toEqual(["User 1"]);
    await realUser.type(input(), "User 2");
    await settle(30);
    expect(rows().map((r) => r.textContent!.trim())).toEqual(["User 2", "User 20"]);
    expect(chips()).toEqual(["User 1"]);
  });

  it("disabled locks the trigger", async () => {
    await render(`<zen-multi-combobox [options]="o" [defaultValue]="['engineer']" disabled />`, { componentProperties: { o: ROLES }, imports: [MultiCombobox] });
    expect(trigger()).toBeDisabled();
    expect(chips()).toEqual(["Engineer"]);
  });

  it("defaultValue seeds without emitting; removing through the UI emits once", async () => {
    const seen: string[][] = [];
    await render(`<zen-multi-combobox [options]="o" [defaultValue]="['engineer']" (valueChange)="v($event)" />`, {
      componentProperties: { o: ROLES, v: (x: string[]) => seen.push(x) },
      imports: [MultiCombobox],
    });
    expect(seen).toEqual([]);
    await userEvent.click(removeButtons()[0]);
    await settle();
    expect(seen).toEqual([[]]);
  });

  it("works as a reactive-forms control", async () => {
    const control = new FormControl<string[]>(["sales"]);
    await render(`<zen-multi-combobox [options]="o" [formControl]="c" />`, {
      componentProperties: { o: ROLES, c: control },
      imports: [MultiCombobox, ReactiveFormsModule],
    });
    expect(chips()).toEqual(["Sales"]);
    await open();
    await userEvent.click(rows()[0]);
    await settle();
    expect(control.value).toEqual(["sales", "engineer"]);
  });

  it("aria-describedby lands on the trigger, not the host", async () => {
    const { container } = await render(
      `<zen-multi-combobox aria-describedby="hint" [options]="opts" /><p id="hint">Pick any roles.</p>`,
      { imports: [MultiCombobox], componentProperties: { opts: ROLES } },
    );
    const trigger = document.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
    await vi.waitFor(() => expect(trigger).toHaveAccessibleDescription("Pick any roles."));
    expect(container.querySelector("zen-multi-combobox")).not.toHaveAttribute("aria-describedby");
  });
});

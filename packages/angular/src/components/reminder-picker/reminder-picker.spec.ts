import { Component, signal } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ReminderPicker } from "./reminder-picker";

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const chips = () => [...document.querySelectorAll<HTMLElement>("li[data-reminder]")].map((li) => li.textContent!.trim());
const addTrigger = () => document.querySelector<HTMLElement>('button[role="combobox"][aria-label="Add reminder"]');
const option = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((o) => o.textContent!.trim() === label)!;

async function pick(label: string): Promise<void> {
  await realUser.click(addTrigger()!);
  await settle();
  await realUser.click(option(label));
  await settle();
}

@Component({
  imports: [ReminderPicker, JsonPipe],
  template: `<zen-reminder-picker [(value)]="reminders" (change)="changes.push($event)" class="extra" /><code data-testid="v">{{ reminders() | json }}</code>`,
})
class Host {
  reminders = signal<number[]>([10, 1440]);
  changes: number[][] = [];
}

describe("ReminderPicker", () => {
  it("is a labelled group listing the reminders as chips, sorted", async () => {
    await render(`<zen-reminder-picker [value]="[1440, 10]" class="extra" />`, { imports: [ReminderPicker] });
    const group = screen.getByRole("group", { name: "Reminders" });
    expect(group).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-2", "extra");
    expect(chips()).toEqual(["10 minutes before", "1 day before"]);
    expect(screen.getByRole("button", { name: "Remove reminder: 10 minutes before" })).toBeInTheDocument();
    expect(document.querySelector("li[data-reminder]")).toHaveClass("zen-rounded-zen-full", "zen-bg-zen-muted");
    expect(addTrigger()).toHaveTextContent("Add reminder");
  });

  it("adds a preset, sorted, emits once, and does not offer it again", async () => {
    const { fixture } = await render(Host);
    await pick("30 minutes before");
    expect(chips()).toEqual(["10 minutes before", "30 minutes before", "1 day before"]);
    expect(fixture.componentInstance.changes).toEqual([[10, 30, 1440]]);
    // The Add control is back to its placeholder.
    expect(addTrigger()).toHaveTextContent("Add reminder");
    await realUser.click(addTrigger()!);
    await settle();
    const offered = [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent!.trim());
    expect(offered).not.toContain("30 minutes before");
    expect(offered).not.toContain("10 minutes before");
    expect(offered.at(-1)).toBe("Custom…");
    await realUser.keyboard("{Escape}");
  });

  it("removing moves focus to the next reminder, else the previous, else the Add control", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.reminders.set([0, 10, 1440]);
    await settle();
    // Three chips, so "the next" and "the one after" are different buttons.
    await realUser.click(screen.getByRole("button", { name: "Remove reminder: At the start" }));
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove reminder: 10 minutes before" }));
    await realUser.keyboard("{Enter}");
    await settle();
    expect(fixture.componentInstance.reminders()).toEqual([1440]);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove reminder: 1 day before" }));
    await realUser.keyboard("{Enter}");
    await settle();
    expect(screen.getByText("No reminders")).toBeInTheDocument();
    expect(document.activeElement).toBe(addTrigger());
  });

  it("Custom… takes an amount and a unit", async () => {
    const { fixture } = await render(Host);
    await pick("Custom…");
    // The Add list goes back to its placeholder even for a choice it still offers.
    expect(addTrigger()).toHaveTextContent("Add reminder");
    const amount = screen.getByRole("spinbutton", { name: "Amount" });
    await realUser.tripleClick(amount);
    await realUser.keyboard("3");
    const add = screen.getByRole("button", { name: "Add" });
    await realUser.click(add);
    await settle();
    // Default unit is hours: 3 hours = 180 minutes.
    expect(fixture.componentInstance.reminders()).toEqual([10, 180, 1440]);
    expect(screen.queryByRole("spinbutton", { name: "Amount" })).toBeNull();
    // Native change events from the inner field do not reach (change).
    expect(fixture.componentInstance.changes.every((c) => Array.isArray(c))).toBe(true);
  });

  it("max hides the Add control at the limit", async () => {
    await render(`<zen-reminder-picker [defaultValue]="[0, 15]" [max]="2" />`, { imports: [ReminderPicker] });
    expect(chips()).toEqual(["At the start", "15 minutes before"]);
    expect(addTrigger()).toBeNull();
  });

  it("defaultValue seeds without emitting; removing the last emits []", async () => {
    const changes: number[][] = [];
    await render(`<zen-reminder-picker [defaultValue]="[30]" (valueChange)="log($event)" />`, {
      imports: [ReminderPicker],
      componentProperties: { log: (v: number[]) => changes.push(v) },
    });
    expect(changes).toEqual([]);
    await realUser.click(screen.getByRole("button", { name: "Remove reminder: 30 minutes before" }));
    expect(changes).toEqual([[]]);
  });

  it("disabled disables the remove buttons and the Add control", async () => {
    await render(`<zen-reminder-picker [defaultValue]="[30]" disabled />`, { imports: [ReminderPicker] });
    expect(screen.getByRole("button", { name: "Remove reminder: 30 minutes before" })).toBeDisabled();
    expect(addTrigger()).toBeDisabled();
  });

  it("label renames the group; presets narrow the list", async () => {
    await render(`<zen-reminder-picker label="Alerts" [presets]="[5, 60]" />`, { imports: [ReminderPicker] });
    expect(screen.getByRole("group", { name: "Alerts" })).toBeInTheDocument();
    await realUser.click(addTrigger()!);
    await settle();
    expect([...document.querySelectorAll('[role="option"]')].map((o) => o.textContent!.trim())).toEqual([
      "5 minutes before",
      "1 hour before",
      "Custom…",
    ]);
    await realUser.keyboard("{Escape}");
  });

  it("works with a reactive FormControl", async () => {
    const ctrl = new FormControl<number[]>([60]);
    await render(`<zen-reminder-picker [formControl]="ctrl" />`, {
      imports: [ReminderPicker, ReactiveFormsModule],
      componentProperties: { ctrl },
    });
    expect(chips()).toEqual(["1 hour before"]);
    await pick("5 minutes before");
    expect(ctrl.value).toEqual([5, 60]);
    ctrl.disable();
    await settle();
    expect(addTrigger()).toBeDisabled();
  });
});

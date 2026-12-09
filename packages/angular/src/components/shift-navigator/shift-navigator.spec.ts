import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { ShiftDef, ShiftRef } from "@algorisys/zen-ui-core/shifts";
import { ShiftNavigator } from "./shift-navigator";

const imports = [ShiftNavigator];
const three: ShiftDef[] = [
  { id: "A", start: "06:00", end: "14:00", label: "Morning" },
  { id: "B", start: "14:00", end: "22:00", label: "Afternoon" },
  { id: "C", start: "22:00", end: "06:00", label: "Night" },
];
// 03:00 on the 13th in Pune: inside the 12th's night shift.
const NOW = Date.UTC(2026, 10, 12, 21, 30);

describe("ShiftNavigator", () => {
  it("a group that starts on the current shift; a night shift belongs to the day it starts", async () => {
    await render(`<zen-shift-navigator [shifts]="three" timeZone="Asia/Kolkata" [now]="now" />`, {
      imports,
      componentProperties: { three, now: NOW },
    });
    const group = screen.getByRole("group", { name: "Shift" });
    expect(group.textContent).toMatch(/Night · Thu, 12 Nov|Night · Thu, Nov 12/);
    expect(group).toHaveTextContent("Now");
    expect(screen.queryByRole("button", { name: "Current shift" })).toBeNull();
    expect(screen.getByRole("button", { name: "Next shift" })).toBeDisabled();
    expect(group.querySelector("[aria-live='polite']")).not.toBeNull();
  });

  it("previous emits the ref and its window; Current shift comes back and returns", async () => {
    const changes: { ref: ShiftRef; window: { start: number; end: number } }[] = [];
    const values: (ShiftRef | null)[] = [];
    await render(
      `<zen-shift-navigator [shifts]="three" timeZone="Asia/Kolkata" [now]="now" (change)="changes.push($event)" (valueChange)="values.push($event)" />`,
      { imports, componentProperties: { three, now: NOW, changes, values } },
    );
    await realUser.click(screen.getByRole("button", { name: "Previous shift" }));
    expect(changes).toHaveLength(1);
    expect(changes[0].ref).toEqual({ id: "B", day: "2026-11-12" });
    expect(new Date(changes[0].window.start).toISOString()).toBe("2026-11-12T08:30:00.000Z");
    expect(new Date(changes[0].window.end).toISOString()).toBe("2026-11-12T16:30:00.000Z");
    expect(values).toEqual([{ id: "B", day: "2026-11-12" }]);
    expect(screen.getByRole("group")).toHaveTextContent("Afternoon");
    expect(screen.getByRole("button", { name: "Next shift" })).toBeEnabled();
    await realUser.click(screen.getByRole("button", { name: "Current shift" }));
    expect(changes.at(-1)!.ref).toEqual({ id: "C", day: "2026-11-12" });
    expect(screen.queryByRole("button", { name: "Current shift" })).toBeNull();
  });

  it("allowFuture lets next go past now", async () => {
    await render(`<zen-shift-navigator [shifts]="three" timeZone="Asia/Kolkata" [now]="now" allowFuture />`, {
      imports,
      componentProperties: { three, now: NOW },
    });
    const next = screen.getByRole("button", { name: "Next shift" });
    expect(next).toBeEnabled();
    await realUser.click(next);
    expect(screen.getByRole("group")).toHaveTextContent("Morning");
  });

  it("defaultValue seeds without emitting; a DST night keeps its wall-clock times", async () => {
    const values: unknown[] = [];
    await render(
      `<zen-shift-navigator [shifts]="three" timeZone="Europe/Berlin" [now]="now" [defaultValue]="{ id: 'C', day: '2026-10-24' }" (valueChange)="values.push($event)" />`,
      { imports, componentProperties: { three, now: Date.UTC(2026, 10, 1), values } },
    );
    expect(values).toEqual([]);
    expect(screen.getByRole("group").textContent).toMatch(/Night · Sat, 24 Oct|Night · Sat, Oct 24/);
    expect(screen.getByRole("group").textContent).toMatch(/22:00–06:00|10:00 PM–06:00 AM/);
    await realUser.click(screen.getByRole("button", { name: "Next shift" }));
    expect(values).toEqual([{ id: "A", day: "2026-10-25" }]);
  });

  it("controlled through [(value)]", async () => {
    @Component({
      imports: [ShiftNavigator],
      template: `<zen-shift-navigator [shifts]="three" timeZone="Asia/Kolkata" [now]="now" [(value)]="v" /><output>{{ v()?.id }}</output>`,
    })
    class Host {
      readonly three = three;
      readonly now = NOW;
      readonly v = signal<ShiftRef | null>({ id: "A", day: "2026-11-12" });
    }
    await render(Host);
    expect(screen.getByRole("group")).toHaveTextContent("Morning");
    await realUser.click(screen.getByRole("button", { name: "Next shift" }));
    expect(screen.getByRole("status")).toHaveTextContent("B");
  });

  it("works with a reactive FormControl: write, change, disable", async () => {
    const control = new FormControl<ShiftRef | null>({ id: "A", day: "2026-11-12" });
    await render(`<zen-shift-navigator [shifts]="three" timeZone="Asia/Kolkata" [now]="now" [formControl]="control" />`, {
      imports: [ShiftNavigator, ReactiveFormsModule],
      componentProperties: { three, now: NOW, control },
    });
    expect(screen.getByRole("group")).toHaveTextContent("Morning");
    await realUser.click(screen.getByRole("button", { name: "Previous shift" }));
    expect(control.value).toEqual({ id: "C", day: "2026-11-11" });
    expect(control.touched).toBe(true);
    control.disable();
    await new Promise((r) => setTimeout(r));
    expect(screen.getByRole("button", { name: "Previous shift" })).toBeDisabled();
  });
});

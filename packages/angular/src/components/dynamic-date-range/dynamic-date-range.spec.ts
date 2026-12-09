import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { DateRangeValue, ResolvedRange } from "@algorisys/zen-ui-core/date-range";
import { DynamicDateRange } from "./dynamic-date-range";

const NOW = new Date(2026, 6, 15, 10, 0);
const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const trigger = () => document.querySelector<HTMLButtonElement>("zen-dynamic-date-range button, button[zenPopoverTrigger]")!;
const opt = (name: string) => screen.getByRole("option", { name });

@Component({
  imports: [DynamicDateRange],
  template: `<zen-dynamic-date-range [(value)]="value" (resolvedChange)="resolved.push($event)" [now]="now" [formatDate]="fmt" class="extra" />`,
})
class Host {
  value = signal<DateRangeValue | null>({ operator: "LAST_DAYS", count: 7 });
  resolved: ResolvedRange[] = [];
  now = NOW;
  fmt = fmt;
}

describe("DynamicDateRange", () => {
  it("the trigger names the period and the dates it means today", async () => {
    await render(Host);
    const t = trigger();
    expect(t).toHaveClass("zen-justify-start", "zen-gap-2", "zen-font-normal", "extra");
    expect(t).toHaveTextContent("Last 7 days");
    expect(t).toHaveTextContent("(2026-07-08 – 2026-07-14)");
    expect(t.querySelector("svg")).toHaveClass("zen-shrink-0", "zen-text-zen-muted-fg");
  });

  it("empty: the placeholder, muted, and no dates", async () => {
    await render(`<zen-dynamic-date-range />`, { imports: [DynamicDateRange] });
    const t = trigger();
    expect(t).toHaveTextContent("Select a period");
    expect(t.querySelector("span.zen-text-zen-muted-fg")).toHaveTextContent("Select a period");
    expect(t.querySelectorAll("span")).toHaveLength(1);
  });

  it("opens a grouped listbox with the current operator selected and a live preview", async () => {
    await render(Host);
    await realUser.click(trigger());
    await settle();
    const list = screen.getByRole("listbox", { name: "Period" });
    expect(list).toHaveClass("zen-max-h-72", "zen-w-48", "zen-overflow-y-auto");
    expect(opt("Last…days")).toHaveAttribute("aria-selected", "true");
    expect(opt("Last…days")).toHaveClass("zen-bg-zen-primary");
    expect(opt("Today")).toHaveAttribute("aria-selected", "false");
    expect(list.textContent).toContain("Day");
    const count = screen.getByRole("spinbutton", { name: "Number of days" });
    expect(count).toHaveValue(7);
    expect(document.querySelector("[aria-live=polite]")).toHaveTextContent("2026-07-08 – 2026-07-14");
  });

  it("edits a draft: Cancel throws it away, Apply commits it and hands back the dates", async () => {
    const { fixture } = await render(Host);
    await realUser.click(trigger());
    await settle();
    await realUser.click(opt("This quarter"));
    expect(document.querySelector("[aria-live=polite]")).toHaveTextContent("2026-07-01 – 2026-09-30");
    await realUser.click(screen.getByRole("button", { name: "Cancel" }));
    await settle();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(fixture.componentInstance.value()).toEqual({ operator: "LAST_DAYS", count: 7 });
    await realUser.click(trigger());
    await settle();
    // The draft is reseeded on open.
    expect(opt("Last…days")).toHaveAttribute("aria-selected", "true");
    await realUser.click(opt("This quarter"));
    await realUser.click(screen.getByRole("button", { name: "Apply" }));
    await settle();
    expect(fixture.componentInstance.value()).toEqual({ operator: "THIS_QUARTER" });
    const r = fixture.componentInstance.resolved.at(-1)!;
    expect([fmt(r.from!), fmt(r.to!)]).toEqual(["2026-07-01", "2026-09-30"]);
    expect(trigger()).toHaveTextContent("This quarter");
  });

  it("carries the count across a change of unit; includeCurrent is a visible flag", async () => {
    const { fixture } = await render(Host);
    await realUser.click(trigger());
    await settle();
    await realUser.click(opt("Last…weeks"));
    expect(screen.getByRole("spinbutton", { name: "Number of weeks" })).toHaveValue(7);
    const box = screen.getByRole("checkbox");
    expect(box.closest("label")).toHaveTextContent("Include the current week");
    await realUser.click(box);
    const n = screen.getByRole("spinbutton", { name: "Number of weeks" });
    await realUser.tripleClick(n);
    await realUser.keyboard("2");
    await realUser.click(screen.getByRole("button", { name: "Apply" }));
    await settle();
    expect(fixture.componentInstance.value()).toEqual({ operator: "LAST_WEEKS", count: 2, includeCurrent: true });
    expect(trigger()).toHaveTextContent("Last 2 weeks, incl. current");
  });

  it("a date operator picks one day in a calendar; Between picks a range", async () => {
    const { fixture } = await render(Host);
    await realUser.click(trigger());
    await settle();
    await realUser.click(opt("From"));
    expect(screen.getByRole("grid")).toBeInTheDocument();
    await realUser.click(opt("Between"));
    expect(fixture.componentInstance.value()).toEqual({ operator: "LAST_DAYS", count: 7 });
    await realUser.click(screen.getByRole("button", { name: "Apply" }));
    await settle();
    const v = fixture.componentInstance.value() as { operator: string; from: string; to: string };
    expect(v.operator).toBe("BETWEEN");
    expect(v.from).toBe(v.to);
  });

  it("operators narrows the list and drops empty groups", async () => {
    await render(`<zen-dynamic-date-range [operators]="ops" />`, {
      imports: [DynamicDateRange],
      componentProperties: { ops: ["THIS_QUARTER", "LAST_QUARTER", "BETWEEN"] },
    });
    await realUser.click(trigger());
    await settle();
    expect(screen.getAllByRole("option").map((o) => o.textContent!.trim())).toEqual(["This quarter", "Last quarter", "Between"]);
    expect(screen.getByRole("listbox").textContent).not.toContain("Day");
    // Nothing chosen yet: a prompt, and Apply is disabled.
    expect(screen.getByText(/Pick a period on the/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("a parent clearing the value clears the trigger", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.value.set(null);
    fixture.detectChanges();
    expect(trigger()).toHaveTextContent("Select a period");
  });

  it("disabled locks the trigger; defaultValue seeds without emitting", async () => {
    let emits = 0;
    await render(`<zen-dynamic-date-range disabled [defaultValue]="v" (valueChange)="hit()" />`, {
      imports: [DynamicDateRange],
      componentProperties: { v: { operator: "TODAY" }, hit: () => emits++ },
    });
    expect(trigger()).toBeDisabled();
    expect(trigger()).toHaveTextContent("Today");
    expect(emits).toBe(0);
  });

  it("works with a reactive FormControl", async () => {
    const ctrl = new FormControl<DateRangeValue | null>({ operator: "YESTERDAY" });
    await render(`<zen-dynamic-date-range [formControl]="ctrl" />`, {
      imports: [DynamicDateRange, ReactiveFormsModule],
      componentProperties: { ctrl },
    });
    expect(trigger()).toHaveTextContent("Yesterday");
    await realUser.click(trigger());
    await settle();
    await realUser.click(opt("Today"));
    await realUser.click(screen.getByRole("button", { name: "Apply" }));
    await settle();
    expect(ctrl.value).toEqual({ operator: "TODAY" });
    expect(ctrl.touched).toBe(true);
  });
});

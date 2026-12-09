import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { RecurrencePicker } from "./recurrence-picker";

/* 2026-07-21 is a Tuesday, the third of its month. */
const START = new Date(2026, 6, 21, 9, 0);
const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const repeat = () => document.querySelector<HTMLElement>('button[role="combobox"]')!;
const summary = () => document.querySelector<HTMLElement>("[data-recurrence-summary]")!;
const option = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((o) => o.textContent!.trim() === label)!;
async function choose(label: string): Promise<void> {
  await realUser.click(repeat());
  await settle();
  await realUser.click(option(label));
  await settle();
}

@Component({
  imports: [RecurrencePicker],
  template: `<zen-recurrence-picker [start]="start" [(value)]="rule" (change)="changes.push($event)" class="extra" /><code data-testid="v">{{ rule() ?? "null" }}</code>`,
})
class Host {
  start = START;
  rule = signal<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");
  changes: (string | null)[] = [];
}

describe("RecurrencePicker", () => {
  it("is a fieldset: Repeat select, interval, weekday toggles from Monday, ends, and a live summary", async () => {
    await render(Host);
    const fs = document.querySelector("fieldset")!;
    expect(fs).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-3", "zen-border-0", "extra");
    expect(fs).toHaveAttribute("aria-describedby", summary().id);
    expect(screen.getByLabelText("Repeat")).toBe(repeat());
    expect(repeat()).toHaveTextContent("Weekly");
    const every = screen.getByLabelText("Every");
    expect(every).toHaveValue(1);
    expect(screen.getByText("week")).toBeInTheDocument();
    const days = screen.getByRole("group", { name: "On" });
    const buttons = [...days.querySelectorAll("button")];
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
    ]);
    expect(buttons.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent!.trim())).toEqual(["Tue", "Thu"]);
    expect(screen.getByRole("radiogroup", { name: "Ends" })).toBeInTheDocument();
    expect(summary()).toHaveTextContent("Every week on Tuesday and Thursday");
    expect(summary()).toHaveAttribute("aria-live", "polite");
  });

  it("toggling a day emits the rule; the last day cannot be unpressed", async () => {
    const { fixture } = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Wednesday" }));
    expect(fixture.componentInstance.rule()).toBe("FREQ=WEEKLY;BYDAY=TU,WE,TH");
    await realUser.click(screen.getByRole("button", { name: "Tuesday" }));
    await realUser.click(screen.getByRole("button", { name: "Thursday" }));
    expect(fixture.componentInstance.rule()).toBe("FREQ=WEEKLY;BYDAY=WE");
    const n = fixture.componentInstance.changes.length;
    await realUser.click(screen.getByRole("button", { name: "Wednesday" }));
    expect(fixture.componentInstance.changes.length).toBe(n);
    expect(screen.getByRole("button", { name: "Wednesday" })).toHaveAttribute("aria-pressed", "true");
  });

  it("monthly offers the start's day and its nth weekday", async () => {
    const { fixture } = await render(Host);
    await choose("Monthly");
    expect(fixture.componentInstance.rule()).toBe("FREQ=MONTHLY");
    const on = screen.getByRole("radiogroup", { name: "On" });
    expect([...on.querySelectorAll('[role="radio"]')].map((r) => r.closest("label")?.textContent?.trim())).toEqual([
      "Day 21",
      "The third Tuesday",
    ]);
    await realUser.click(screen.getByRole("radio", { name: "The third Tuesday" }));
    expect(fixture.componentInstance.rule()).toBe("FREQ=MONTHLY;BYDAY=3TU");
    expect(summary()).toHaveTextContent("Every month on the third Tuesday");
  });

  it("interval and an end count: typing never leaks a native change to (change)", async () => {
    const { fixture } = await render(Host);
    await choose("Daily");
    const every = screen.getByLabelText("Every");
    await realUser.tripleClick(every);
    await realUser.keyboard("2");
    await realUser.click(screen.getByRole("radio", { name: "After" }));
    const count = screen.getByRole("spinbutton", { name: "occurrences" });
    await realUser.tripleClick(count);
    await realUser.keyboard("5");
    await realUser.click(document.body);
    expect(fixture.componentInstance.rule()).toBe("FREQ=DAILY;INTERVAL=2;COUNT=5");
    expect(summary()).toHaveTextContent("Every 2 days, 5 times");
    expect(fixture.componentInstance.changes.every((c) => c === null || typeof c === "string")).toBe(true);
  });

  it("Does not repeat is null, and hides the rest of the form", async () => {
    const { fixture } = await render(Host);
    await choose("Does not repeat");
    expect(fixture.componentInstance.rule()).toBeNull();
    expect(screen.queryByLabelText("Every")).toBeNull();
    expect(summary()).toHaveTextContent("Does not repeat");
  });

  it("a rule it cannot show is kept as it was, labelled Custom rule, until a repeat is chosen", async () => {
    const changes: (string | null)[] = [];
    const custom = "FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR";
    await render(`<zen-recurrence-picker [start]="start" [defaultValue]="rule" (change)="log($event)" />`, {
      imports: [RecurrencePicker],
      componentProperties: { start: START, rule: custom, log: (v: string | null) => changes.push(v) },
    });
    expect(repeat()).toHaveTextContent("Custom rule");
    expect(screen.getByText(/This rule was set elsewhere/)).toBeInTheDocument();
    expect(summary()).toHaveTextContent("Custom rule");
    expect(screen.queryByLabelText("Every")).toBeNull();
    expect(changes).toEqual([]);
    await choose("Yearly");
    expect(changes).toEqual(["FREQ=YEARLY"]);
    expect(summary()).toHaveTextContent("Every year on July 21");
    expect(screen.queryByText(/This rule was set elsewhere/)).toBeNull();
  });

  it("a value from outside replaces the form; weekStartsOn reorders the days", async () => {
    const { fixture } = await render(
      `<zen-recurrence-picker [start]="start" [value]="rule" [weekStartsOn]="0" />`,
      { imports: [RecurrencePicker], componentProperties: { start: START, rule: "FREQ=WEEKLY;BYDAY=MO" as string | null } },
    );
    const first = () => screen.getByRole("group", { name: "On" }).querySelector("button")!;
    expect(first()).toHaveAttribute("aria-label", "Sunday");
    expect(screen.getByRole("button", { name: "Monday" })).toHaveAttribute("aria-pressed", "true");
    fixture.componentInstance.rule = "FREQ=WEEKLY;INTERVAL=3;BYDAY=FR";
    fixture.detectChanges();
    await settle();
    expect(screen.getByLabelText("Every")).toHaveValue(3);
    expect(screen.getByRole("button", { name: "Friday" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Monday" })).toHaveAttribute("aria-pressed", "false");
  });

  it("an end date: the date picker refuses days before the start", async () => {
    const { fixture } = await render(Host);
    await realUser.click(screen.getByRole("radio", { name: "On" }));
    const picker = screen.getByRole("button", { name: "End date" });
    expect(picker.closest("div")).toHaveClass("zen-ps-6");
    await realUser.click(picker);
    await settle();
    // The calendar opens on today's month; walk to July 2026.
    const grid = () => screen.getByRole("grid");
    for (let i = 0; i < 36 && grid().getAttribute("aria-label") !== "July 2026"; i++) {
      const dir = new Date() > START ? "Previous month" : "Next month";
      await realUser.click(screen.getByRole("button", { name: dir }));
    }
    expect(document.querySelector('td[data-day="2026-07-20"]')).toHaveAttribute("data-disabled");
    await realUser.click(document.querySelector<HTMLButtonElement>('td[data-day="2026-07-31"] button')!);
    await settle();
    expect(fixture.componentInstance.rule()).toBe("FREQ=WEEKLY;UNTIL=20260731;BYDAY=TU,TH");
  });

  it("disabled disables every control, and the summary still says what the rule is", async () => {
    await render(`<zen-recurrence-picker [start]="start" defaultValue="FREQ=DAILY;COUNT=5" disabled />`, {
      imports: [RecurrencePicker],
      componentProperties: { start: START },
    });
    expect(document.querySelector("fieldset")).toBeDisabled();
    expect(repeat()).toBeDisabled();
    expect(screen.getByLabelText("Every")).toBeDisabled();
    expect(summary()).toHaveTextContent("Every day, 5 times");
  });

  it("label renames the select; a reactive FormControl drives it", async () => {
    const ctrl = new FormControl<string | null>("FREQ=DAILY");
    await render(`<zen-recurrence-picker label="Repeats" [start]="start" [formControl]="ctrl" />`, {
      imports: [RecurrencePicker, ReactiveFormsModule],
      componentProperties: { start: START, ctrl },
    });
    expect(screen.getByLabelText("Repeats")).toBe(repeat());
    await choose("Weekly");
    expect(ctrl.value).toBe("FREQ=WEEKLY;BYDAY=TU");
    ctrl.setValue("FREQ=YEARLY");
    await settle();
    expect(repeat()).toHaveTextContent("Yearly");
  });
});

import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, disabled, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { DatePicker } from "./date-picker";

const settle = () => new Promise((r) => setTimeout(r, 60));
const day = (iso: string) =>
  document.querySelector<HTMLButtonElement>(`zen-popover-panel td[data-day="${iso}"]:not([data-outside]) button`)!;
const today = new Date();
const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
/** A day of this month that is not today, so a click on it changes the value. */
const otherDay = today.getDate() === 15 ? 16 : 15;
const otherIso = todayIso.slice(0, 8) + String(otherDay);

@Component({
  imports: [DatePicker],
  template: `<zen-date-picker [(value)]="date" class="extra" /><span data-testid="out">{{ date()?.getDate() ?? "none" }}</span>`,
})
class Host {
  date = signal<Date | null>(null);
}

describe("DatePicker", () => {
  it("is an outline button with the placeholder that opens a calendar in a dialog, focus on Previous month", async () => {
    await render(Host);
    const trigger = screen.getByRole("button", { name: "Pick a date" });
    expect(trigger).toHaveClass("zen-w-60", "zen-justify-between", "zen-text-zen-muted-fg", "extra");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger.getBoundingClientRect().width).toBe(240);
    await realUser.click(trigger);
    await settle();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("grid")).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Previous month" }));
  });

  it("choosing a day sets the value, closes, and returns focus to the button", async () => {
    await render(Host);
    const trigger = screen.getByRole("button", { name: "Pick a date" });
    await realUser.click(trigger);
    await settle();
    await realUser.click(day(otherIso));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("out").textContent).toBe(String(otherDay));
    expect(document.activeElement).toBe(trigger);
    expect(trigger).toHaveTextContent(new Date(today.getFullYear(), today.getMonth(), otherDay).toLocaleDateString());
    expect(trigger).not.toHaveClass("zen-text-zen-muted-fg");
  });

  it("by keyboard: Tab to the day, arrows, Enter chooses; Escape closes back to the button", async () => {
    await render(Host);
    const trigger = screen.getByRole("button", { name: "Pick a date" });
    await realUser.click(trigger);
    await settle();
    await realUser.keyboard("{Escape}");
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await realUser.keyboard("{Enter}");
    await settle();
    await realUser.keyboard("{Tab}{Tab}");
    expect(document.activeElement).toBe(day(todayIso));
    await realUser.keyboard("{ArrowDown}{Enter}");
    await settle();
    const week = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
    expect(screen.getByTestId("out").textContent).toBe(String(week.getDate()));
    expect(document.activeElement).toBe(trigger);
  });

  it('initialFocus="selected" opens on the chosen day, focused', async () => {
    await render(`<zen-date-picker initialFocus="selected" [defaultValue]="d" />`, {
      imports: [DatePicker],
      componentProperties: { d: new Date(2026, 2, 15) },
    });
    await realUser.click(screen.getByRole("button", { name: new Date(2026, 2, 15).toLocaleDateString() }));
    await settle();
    expect(screen.getByRole("grid")).toHaveAccessibleName("March 2026");
    expect(document.activeElement).toBe(day("2026-03-15"));
  });

  it("defaultValue seeds without emitting; choosing that day again clears it, emitting once, and the popover stays open", async () => {
    const changes: (Date | null)[] = [];
    await render(`<zen-date-picker initialFocus="selected" [defaultValue]="d" (valueChange)="changed($event)" />`, {
      imports: [DatePicker],
      componentProperties: { d: new Date(2026, 2, 15), changed: (v: Date | null) => changes.push(v) },
    });
    expect(changes).toEqual([]);
    await realUser.click(screen.getByRole("button", { name: new Date(2026, 2, 15).toLocaleDateString() }));
    await settle();
    await realUser.click(day("2026-03-15"));
    await settle();
    expect(changes).toEqual([null]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Pick a date" })[0]).toBeInTheDocument();
  });

  it("disabled locks the button; a Matcher disables days instead", async () => {
    await render(`<zen-date-picker disabled /><zen-date-picker [disabled]="rule" placeholder="Rules" />`, {
      imports: [DatePicker],
      componentProperties: { rule: { dayOfWeek: [0, 6] } },
    });
    expect(screen.getByRole("button", { name: "Pick a date" })).toBeDisabled();
    const rules = screen.getByRole("button", { name: "Rules" });
    expect(rules).toBeEnabled();
    await realUser.click(rules);
    await settle();
    const cells = [...document.querySelectorAll<HTMLElement>("zen-popover-panel td[data-day]:not([data-hidden])")];
    const weekend = cells.filter((c) => [0, 6].includes(new Date(c.dataset["day"]! + "T00:00").getDay()));
    expect(weekend.length).toBeGreaterThan(7);
    expect(weekend.every((c) => c.querySelector("button")!.disabled)).toBe(true);
    expect(cells.filter((c) => !weekend.includes(c)).some((c) => c.querySelector("button")!.disabled)).toBe(false);
  });

  it("works as a reactive form control: writes, reports and disables", async () => {
    const control = new FormControl<Date | null>(new Date(2026, 0, 5));
    await render(`<zen-date-picker [formControl]="control" />`, {
      imports: [DatePicker, ReactiveFormsModule],
      componentProperties: { control },
    });
    const trigger = screen.getByRole("button", { name: new Date(2026, 0, 5).toLocaleDateString() });
    await realUser.click(trigger);
    await settle();
    // React's day-picker opens on today's month unless initialFocus="selected".
    await realUser.click(day(otherIso));
    await settle();
    expect(control.value?.getDate()).toBe(otherDay);
    expect(control.touched).toBe(true);
    control.disable();
    await settle();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("signal forms: [formField] binds it through the value accessor, value and disabled", async () => {
    @Component({
      imports: [DatePicker, FormField],
      template: `<zen-date-picker [formField]="f.due" /><output>{{ model().due?.getDate() ?? "none" }}</output>`,
    })
    class SignalHost {
      locked = signal(false);
      model = signal<{ due: Date | null }>({ due: new Date(2026, 0, 5) });
      f = form(this.model, (p) => disabled(p.due, () => this.locked()));
    }
    const { fixture } = await render(SignalHost);
    const trigger = screen.getByRole("button", { name: new Date(2026, 0, 5).toLocaleDateString() });
    await realUser.click(trigger);
    await settle();
    await realUser.click(day(otherIso));
    await settle();
    expect(screen.getByRole("status").textContent).toBe(String(otherDay));
    fixture.componentInstance.locked.set(true);
    await settle();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it('captionLayout="dropdown": a date of birth is a year, a month and a day', async () => {
    @Component({
      imports: [DatePicker],
      template: `<zen-date-picker captionLayout="dropdown" [(value)]="date" />`,
    })
    class DobHost {
      date = signal<Date | null>(null);
    }
    const { fixture } = await render(DobHost);
    await realUser.click(screen.getByRole("button", { name: "Pick a date" }));
    await settle();
    await realUser.selectOptions(screen.getByRole("combobox", { name: "Year" }), "1990");
    await settle();
    await realUser.selectOptions(screen.getByRole("combobox", { name: "Month" }), "2");
    await settle();
    await realUser.click(day("1990-03-15"));
    await settle();
    expect(fixture.componentInstance.date()?.toDateString()).toBe(new Date(1990, 2, 15).toDateString());
  });
});

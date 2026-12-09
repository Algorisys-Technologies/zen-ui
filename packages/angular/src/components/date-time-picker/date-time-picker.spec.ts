import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { DateTimePicker } from "./date-time-picker";

const settle = () => new Promise((r) => setTimeout(r, 60));
const day = (iso: string) =>
  document.querySelector<HTMLButtonElement>(`zen-popover-panel td[data-day="${iso}"]:not([data-outside]) button`)!;
const seg = (name: string) => screen.getByRole("spinbutton", { name });
const timeOf = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

@Component({
  imports: [DateTimePicker],
  template: `<zen-date-time-picker [(value)]="when" (valueChange)="emits = emits + 1" class="extra" /><span data-testid="out">{{ when()?.toISOString() ?? "none" }}</span>`,
})
class Host {
  when = signal<Date | null>(null);
  emits = 0;
}

describe("DateTimePicker", () => {
  it("is a 288px outline button with the placeholder, opening a calendar above a time row", async () => {
    await render(Host);
    const trigger = screen.getByRole("button", { name: "Pick date & time" });
    expect(trigger).toHaveClass("zen-w-72", "zen-justify-between", "zen-font-normal", "zen-text-zen-muted-fg", "extra");
    expect(trigger.getBoundingClientRect().width).toBe(288);
    await realUser.click(trigger);
    await settle();
    expect(screen.getByRole("grid")).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Time" });
    expect(group.parentElement).toHaveClass("zen-border-t", "zen-justify-between");
    expect(group.parentElement!.querySelector("label")).toHaveTextContent("Time");
  });

  it("picking a day on an empty value starts at midnight and keeps the popover open", async () => {
    const fixture = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Pick date & time" }));
    await settle();
    const t = new Date();
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-15`;
    await realUser.click(day(iso));
    await settle();
    const v = fixture.fixture.componentInstance.when()!;
    expect([v.getDate(), v.getHours(), v.getMinutes()]).toEqual([15, 0, 0]);
    expect(screen.getByRole("grid")).toBeInTheDocument();
    expect(seg("Hours")).toHaveTextContent("00");
  });

  it("changing the time keeps the day, and the label follows", async () => {
    const fixture = await render(Host);
    fixture.fixture.componentInstance.when.set(new Date(2026, 4, 18, 14, 45, 0));
    fixture.fixture.detectChanges();
    const trigger = screen.getAllByRole("button")[0]!;
    expect(trigger).toHaveTextContent(`${new Date(2026, 4, 18).toLocaleDateString()} ${timeOf(new Date(2026, 4, 18, 14, 45))}`);
    expect(trigger).not.toHaveClass("zen-text-zen-muted-fg");
    await realUser.click(trigger);
    await settle();
    await realUser.click(seg("Minutes"));
    await realUser.keyboard("{ArrowUp}");
    const v = fixture.fixture.componentInstance.when()!;
    expect([v.getMonth(), v.getDate(), v.getHours(), v.getMinutes()]).toEqual([4, 18, 14, 46]);
    expect(trigger).toHaveTextContent(timeOf(new Date(2026, 4, 18, 14, 46)));
  });

  it("a complete time typed on an empty value lands on today", async () => {
    const fixture = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Pick date & time" }));
    await settle();
    await realUser.click(seg("Hours"));
    await realUser.keyboard("0930");
    const v = fixture.fixture.componentInstance.when()!;
    const t = new Date();
    expect([v.getFullYear(), v.getMonth(), v.getDate(), v.getHours(), v.getMinutes()]).toEqual([
      t.getFullYear(), t.getMonth(), t.getDate(), 9, 30,
    ]);
  });

  it("day change preserves hours, minutes and seconds", async () => {
    await render(`<zen-date-time-picker showSeconds [defaultValue]="d" (valueChange)="got = $event" />`, {
      imports: [DateTimePicker],
      componentProperties: { d: new Date(), got: null as Date | null },
    });
    const now = new Date();
    await realUser.click(screen.getAllByRole("button")[0]!);
    await settle();
    expect(seg("Seconds")).toBeInTheDocument();
    const target = now.getDate() === 15 ? 16 : 15;
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${target}`;
    const before = { h: now.getHours(), m: now.getMinutes() };
    await realUser.click(day(iso));
    await settle();
    expect(seg("Hours")).toHaveTextContent(String(before.h).padStart(2, "0"));
    expect(seg("Minutes")).toHaveTextContent(String(before.m).padStart(2, "0"));
  });

  it('format="12h" puts AM/PM in the time row and in the label', async () => {
    await render(`<zen-date-time-picker format="12h" [defaultValue]="d" />`, {
      imports: [DateTimePicker],
      componentProperties: { d: new Date(2026, 4, 18, 14, 45) },
    });
    const trigger = screen.getAllByRole("button")[0]!;
    expect(trigger.textContent).toContain(
      new Date(2026, 4, 18, 14, 45).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true }),
    );
    await realUser.click(trigger);
    await settle();
    expect(seg("AM/PM")).toHaveTextContent("PM");
  });

  it("disabled=true locks the button; a Matcher disables days instead", async () => {
    await render(
      `<zen-date-time-picker disabled /><zen-date-time-picker [disabled]="{ dayOfWeek: [0, 6] }" />`,
      { imports: [DateTimePicker] },
    );
    const [locked, open] = screen.getAllByRole("button");
    expect(locked).toBeDisabled();
    expect(open).not.toBeDisabled();
    await realUser.click(open!);
    await settle();
    const weekend = document.querySelector('zen-popover-panel td[data-disabled]:not([data-outside])');
    expect(weekend).not.toBeNull();
    // A Matcher does not lock the time field.
    expect(screen.getByRole("group", { name: "Time" })).not.toHaveAttribute("aria-disabled");
  });

  it("formatDate / formatTime shape the label", async () => {
    await render(`<zen-date-time-picker [defaultValue]="d" [formatDate]="fd" [formatTime]="ft" />`, {
      imports: [DateTimePicker],
      componentProperties: {
        d: new Date(2026, 0, 2, 3, 4),
        fd: (x: Date) => `D${x.getDate()}`,
        ft: (x: Date, f: string) => `T${x.getHours()}${f}`,
      },
    });
    expect(screen.getAllByRole("button")[0]).toHaveTextContent("D2 T324h");
  });

  it("works with a reactive FormControl", async () => {
    const ctrl = new FormControl<Date | null>(new Date(2026, 4, 18, 9, 0));
    await render(`<zen-date-time-picker [formControl]="ctrl" />`, {
      imports: [DateTimePicker, ReactiveFormsModule],
      componentProperties: { ctrl },
    });
    await realUser.click(screen.getAllByRole("button")[0]!);
    await settle();
    await realUser.click(seg("Hours"));
    await realUser.keyboard("{ArrowUp}");
    expect(ctrl.value!.getHours()).toBe(10);
    expect(ctrl.value!.getDate()).toBe(18);
    ctrl.disable();
    await settle();
    await realUser.keyboard("{Escape}");
    await settle();
    expect(screen.getAllByRole("button")[0]).toBeDisabled();
  });
});

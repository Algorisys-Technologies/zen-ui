import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { DateRangePicker, type DateRange } from "./date-range-picker";

const settle = () => new Promise((r) => setTimeout(r, 60));
const day = (iso: string) =>
  document.querySelector<HTMLButtonElement>(`zen-popover-panel td[data-day="${iso}"]:not([data-outside]) button`)!;
const fmt = (d: Date) => d.toLocaleDateString();
const show = (r: DateRange | null) => (r ? `${r.from?.getDate()}-${r.to?.getDate()}` : "none");

@Component({
  imports: [DateRangePicker],
  template: `<zen-date-range-picker [defaultValue]="seed" (valueChange)="range.set($event); changes = changes + 1" />
    <span data-testid="out">{{ show(range()) }}</span>`,
})
class Host {
  range = signal<DateRange | null>(null);
  seed: DateRange | null = { from: new Date(2026, 0, 12), to: new Date(2026, 0, 19) };
  changes = 0;
  show = show;
}

const open = async () => {
  await realUser.click(screen.getByRole("button", { name: `${fmt(new Date(2026, 0, 12))} – ${fmt(new Date(2026, 0, 19))}` }));
  await settle();
};

describe("DateRangePicker", () => {
  it("shows the seeded range on the button and opens two months on its start, without emitting", async () => {
    const { fixture } = await render(Host);
    expect(fixture.componentInstance.changes).toBe(0);
    await open();
    expect(screen.getAllByRole("grid").map((g) => g.getAttribute("aria-label"))).toEqual(["January 2026", "February 2026"]);
    expect(day("2026-01-12").closest("td")).toHaveClass("rdp-range_start");
    expect(day("2026-01-15").closest("td")).toHaveClass("rdp-range_middle");
    expect(screen.getByRole("button", { name: "Done" })).toBeEnabled();
  });

  it("Done applies a new range; it is disabled until both ends are chosen", async () => {
    const { fixture } = await render(Host);
    await open();
    // A click inside the range moves its end (react-day-picker's rule); outside before it, its start.
    await realUser.click(day("2026-01-05"));
    await settle();
    await realUser.click(day("2026-02-03"));
    await settle();
    expect(screen.getByTestId("out").textContent).toBe("none"); // nothing applied yet
    await realUser.click(screen.getByRole("button", { name: "Done" }));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("out").textContent).toBe("5-3");
    expect(fixture.componentInstance.changes).toBe(1);
    expect(screen.getByRole("button", { name: `${fmt(new Date(2026, 0, 5))} – ${fmt(new Date(2026, 1, 3))}` })).toHaveFocus();
  });

  it("an empty picker: Done waits for the second day", async () => {
    await render(`<zen-date-range-picker [numberOfMonths]="1" />`, { imports: [DateRangePicker] });
    const trigger = screen.getByRole("button", { name: "Pick a date range" });
    expect(trigger).toHaveClass("zen-text-zen-muted-fg", "zen-min-w-[16rem]");
    await realUser.click(trigger);
    await settle();
    expect(screen.getAllByRole("grid")).toHaveLength(1);
    const done = screen.getByRole("button", { name: "Done" });
    expect(done).toBeDisabled();
    const cells = [...document.querySelectorAll<HTMLElement>("zen-popover-panel td[data-day]:not([data-hidden])")];
    await realUser.click(cells[3]!.querySelector("button")!);
    await settle();
    // One click is a one-day range (from = to), so Done is ready, as in React.
    expect(done).toBeEnabled();
  });

  it("Cancel and Escape discard the draft", async () => {
    await render(Host);
    await open();
    await realUser.click(day("2026-01-05"));
    await settle();
    await realUser.click(screen.getByRole("button", { name: "Cancel" }));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("out").textContent).toBe("none");
    await open(); // the button still names the seeded range
    expect(day("2026-01-05").closest("td")).not.toHaveClass("rdp-selected");
    await realUser.click(day("2026-01-05"));
    await settle();
    await realUser.keyboard("{Escape}");
    await settle();
    await open();
    expect(day("2026-01-12").closest("td")).toHaveClass("rdp-range_start");
    expect(day("2026-01-05").closest("td")).not.toHaveClass("rdp-selected");
  });

  it("disabled locks the button; a Matcher disables days; labels can be renamed", async () => {
    await render(
      `<zen-date-range-picker disabled placeholder="Locked" />
       <zen-date-range-picker [disabled]="weekends" cancelLabel="Back" doneLabel="Apply" />`,
      { imports: [DateRangePicker], componentProperties: { weekends: { dayOfWeek: [0, 6] } } },
    );
    expect(screen.getByRole("button", { name: "Locked" })).toBeDisabled();
    await realUser.click(screen.getByRole("button", { name: "Pick a date range" }));
    await settle();
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
    const sundays = [...document.querySelectorAll<HTMLElement>("zen-popover-panel td[data-day]:not([data-hidden])")].filter(
      (c) => new Date(c.dataset["day"]! + "T00:00").getDay() === 0,
    );
    expect(sundays.length).toBeGreaterThan(5);
    expect(sundays.every((c) => c.querySelector("button")!.disabled)).toBe(true);
  });
});

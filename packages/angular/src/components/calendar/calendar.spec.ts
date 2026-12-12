import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Calendar, type DateRange, type Matcher } from "./calendar";

const settle = () => new Promise((r) => setTimeout(r, 30));
const cell = (day: string) => document.querySelector<HTMLElement>(`td[data-day="${day}"]:not([data-outside])`)!;
const btn = (day: string) => cell(day).querySelector("button")!;
const focusedDay = () => (document.activeElement as HTMLElement).closest<HTMLElement>("td")?.dataset["day"];
const captions = () => [...document.querySelectorAll(".rdp-caption_label")].map((c) => c.textContent);
const TODAY = new Date(2026, 2, 9); // Monday 9 March 2026

@Component({
  imports: [Calendar],
  template: `<zen-calendar
    [mode]="mode"
    [(selected)]="selected"
    (monthChange)="months.push($event!)"
    [today]="today"
    [defaultMonth]="defaultMonth"
    [disabled]="disabled"
    [numberOfMonths]="n"
    [startMonth]="startMonth"
    [endMonth]="endMonth"
    [weekStartsOn]="weekStartsOn"
    [locale]="locale"
    [required]="required"
    [captionLayout]="captionLayout"
  />`,
})
class Host {
  mode: "single" | "multiple" | "range" = "single";
  selected = signal<Date | Date[] | DateRange | undefined>(undefined);
  months: Date[] = [];
  today = TODAY;
  defaultMonth: Date | undefined = new Date(2026, 2, 1);
  disabled: Matcher | Matcher[] | undefined = undefined;
  n = 1;
  startMonth: Date | undefined = undefined;
  endMonth: Date | undefined = undefined;
  weekStartsOn: number | undefined = undefined;
  locale: string | undefined = undefined;
  required = false;
  captionLayout: "label" | "dropdown" = "label";
}

async function setup(props: Partial<Host> = {}) {
  const r = await render(Host, { componentProperties: props as Host });
  await settle();
  return r;
}

describe("Calendar", () => {
  it("renders react-day-picker's grid: a labelled role=grid per month, weekday headers, a live caption and labelled month buttons", async () => {
    const { container } = await setup();
    const root = container.querySelector("zen-calendar")!;
    expect(root).toHaveClass("rdp-root", "zen-calendar", "zen-p-3");
    expect(root).toHaveAttribute("data-mode", "single");
    expect(root).toHaveAttribute("lang", "en-US");
    const grid = screen.getByRole("grid", { name: "March 2026" });
    expect(grid).toHaveAttribute("aria-multiselectable", "false");
    const heads = [...grid.querySelectorAll("th")];
    expect(heads.map((h) => h.textContent?.trim())).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(heads[0]).toHaveAttribute("aria-label", "Sunday");
    expect(grid.querySelector("thead")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("status")).toHaveTextContent("March 2026");
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("button", { name: "Previous month" })).toHaveClass("rdp-button_previous");
    expect(screen.getByRole("button", { name: "Next month" })).toHaveClass("rdp-button_next");
    // March 2026 starts on a Sunday and ends on a Tuesday: 5 weeks, the April tail hidden.
    expect(grid.querySelectorAll("tr.rdp-week")).toHaveLength(5);
    const tail = container.querySelector('td[data-day="2026-04-01"]')!;
    expect(tail).toHaveClass("rdp-day", "rdp-hidden", "rdp-outside");
    expect(tail).toHaveAttribute("data-month", "2026-04");
    expect(tail.querySelector("button")).toBeNull();
    expect(btn("2026-03-15")).toHaveAccessibleName("Sunday, March 15, 2026");
    expect(cell("2026-03-09")).toHaveClass("rdp-today");
    expect(btn("2026-03-09")).toHaveAttribute("aria-current", "date");
    // 44px cells, 42px day buttons, the 14px numerals of React's calendar.css.
    expect(cell("2026-03-15").getBoundingClientRect().width).toBe(44);
    expect(btn("2026-03-15").getBoundingClientRect().height).toBe(42);
    expect(getComputedStyle(btn("2026-03-15")).fontSize).toBe("14px");
  });

  it("clicking a day selects it (aria-selected on the cell), clicking it again clears it", async () => {
    const { fixture } = await setup();
    await realUser.click(btn("2026-03-15"));
    await settle();
    const sel = fixture.componentInstance.selected() as Date;
    expect(sel.getDate()).toBe(15);
    expect(cell("2026-03-15")).toHaveAttribute("aria-selected", "true");
    expect(cell("2026-03-15")).toHaveClass("rdp-selected");
    expect(cell("2026-03-15")).toHaveAttribute("data-selected", "true");
    expect(cell("2026-03-16")).not.toHaveAttribute("aria-selected");
    // Themed by --zen-color-primary, not the day-picker's default blue.
    const probe = document.createElement("i");
    probe.style.color = "var(--zen-color-primary)";
    document.body.append(probe);
    expect(getComputedStyle(btn("2026-03-15")).borderTopColor).toBe(getComputedStyle(probe).color);
    expect(getComputedStyle(btn("2026-03-15")).borderTopColor).not.toBe("rgb(0, 0, 255)");
    probe.remove();
    await realUser.click(btn("2026-03-15"));
    await settle();
    expect(fixture.componentInstance.selected()).toBeUndefined();
  });

  it("an arrow within the page moves focus at once, so Enter straight after it chooses the new day", async () => {
    const { fixture } = await setup();
    btn("2026-03-15").focus();
    // Dispatched, not typed: the assertion is that focus moved BEFORE any render ran.
    btn("2026-03-15").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(btn("2026-03-16"));
    await realUser.keyboard("{Enter}");
    await settle();
    expect((fixture.componentInstance.selected() as Date).getDate()).toBe(16);
  });

  it("required keeps the selection when the chosen day is clicked again", async () => {
    const { fixture } = await setup({ required: true, selected: signal<Date | Date[] | DateRange | undefined>(new Date(2026, 2, 15)) });
    await realUser.click(btn("2026-03-15"));
    await settle();
    expect((fixture.componentInstance.selected() as Date).getDate()).toBe(15);
  });

  it("one day is the tab stop: today when nothing is chosen", async () => {
    await setup();
    expect(document.querySelectorAll('.rdp-day_button[tabindex="0"]')).toHaveLength(1);
    expect(btn("2026-03-09")).toHaveAttribute("tabindex", "0");
  });

  it("one day is the tab stop: the chosen day over today", async () => {
    await setup({ selected: signal<Date | Date[] | DateRange | undefined>(new Date(2026, 2, 20)) });
    expect(btn("2026-03-20")).toHaveAttribute("tabindex", "0");
    expect(btn("2026-03-09")).toHaveAttribute("tabindex", "-1");
  });

  it("keys move between days, weeks, months and years, turning the page; Enter chooses", async () => {
    const { fixture } = await setup();
    btn("2026-03-15").focus();
    const press = async (k: string) => {
      await realUser.keyboard(k);
      await settle();
      return focusedDay();
    };
    expect(await press("{ArrowRight}")).toBe("2026-03-16");
    expect(await press("{ArrowDown}")).toBe("2026-03-23");
    expect(await press("{ArrowLeft}")).toBe("2026-03-22");
    expect(await press("{ArrowUp}")).toBe("2026-03-15");
    expect(await press("{End}")).toBe("2026-03-21");
    expect(await press("{Home}")).toBe("2026-03-15");
    expect(await press("{PageDown}")).toBe("2026-04-15");
    expect(captions()).toEqual(["April 2026"]);
    expect(await press("{PageUp}")).toBe("2026-03-15");
    expect(await press("{Shift>}{PageDown}{/Shift}")).toBe("2027-03-15");
    expect(captions()).toEqual(["March 2027"]);
    expect(await press("{Shift>}{PageUp}{/Shift}")).toBe("2026-03-15");
    // Off the end of the month: the page turns.
    btn("2026-03-31").focus();
    expect(await press("{ArrowRight}")).toBe("2026-04-01");
    expect(captions()).toEqual(["April 2026"]);
    expect(fixture.componentInstance.months.at(-1)?.getMonth()).toBe(3);
    expect(document.querySelectorAll('.rdp-day_button[tabindex="0"]')).toHaveLength(1);
    await press("{Enter}");
    expect((fixture.componentInstance.selected() as Date).getDate()).toBe(1);
  });

  it("disabled days are disabled buttons and the keys skip them", async () => {
    await setup({ disabled: [{ before: new Date(2026, 2, 10) }, { dayOfWeek: [0, 6] }] });
    expect(btn("2026-03-09")).toBeDisabled();
    expect(cell("2026-03-09")).toHaveAttribute("data-disabled", "true");
    expect(cell("2026-03-09")).toHaveClass("rdp-disabled");
    expect(getComputedStyle(cell("2026-03-09")).opacity).toBe("0.5");
    expect(btn("2026-03-14")).toBeDisabled(); // a Saturday
    expect(btn("2026-03-13")).toBeEnabled();
    btn("2026-03-13").focus();
    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(focusedDay()).toBe("2026-03-16"); // over Saturday and Sunday
  });

  it("the arrow keys mirror right to left", async () => {
    const { container } = await setup();
    container.setAttribute("dir", "rtl");
    btn("2026-03-15").focus();
    await realUser.keyboard("{ArrowLeft}");
    await settle();
    expect(focusedDay()).toBe("2026-03-16");
    expect(getComputedStyle(container.querySelector(".rdp-chevron")!).transform).not.toBe("none");
  });

  it("the month buttons turn the page and report it; startMonth / endMonth bound them", async () => {
    const { fixture } = await setup({ startMonth: new Date(2026, 1, 1), endMonth: new Date(2026, 3, 1) });
    const next = screen.getByRole("button", { name: "Next month" });
    const prev = screen.getByRole("button", { name: "Previous month" });
    await realUser.click(next);
    await settle();
    expect(captions()).toEqual(["April 2026"]);
    expect(fixture.componentInstance.months.at(-1)?.getMonth()).toBe(3);
    expect(next).toHaveAttribute("aria-disabled", "true");
    next.click(); // aria-disabled: a real pointer would not be let through either
    await settle();
    expect(captions()).toEqual(["April 2026"]);
    await realUser.click(prev);
    await realUser.click(prev);
    await settle();
    expect(captions()).toEqual(["February 2026"]);
    expect(prev).toHaveAttribute("aria-disabled", "true");
  });

  it("weekStartsOn sets the first day", async () => {
    await setup({ weekStartsOn: 1 });
    expect(document.querySelector("th")).toHaveAttribute("aria-label", "Monday");
    expect(document.querySelectorAll("th")[6]).toHaveAttribute("aria-label", "Sunday");
  });

  it("locale names the months and days, and picks its first day of the week", async () => {
    const { container } = await setup({ locale: "de-DE" });
    expect(container.querySelector("zen-calendar")).toHaveAttribute("lang", "de-DE");
    const de = screen.getByRole("grid");
    expect(de).toHaveAccessibleName("März 2026");
    expect(de.querySelector("th")).toHaveAttribute("aria-label", "Montag");
    expect(de.querySelector("th")?.textContent?.trim()).toBe("Mo");
  });

  it("range: anchors, extends and re-anchors as react-day-picker does, over two months", async () => {
    const { fixture } = await setup({ mode: "range", n: 2 });
    expect(screen.getAllByRole("grid")).toHaveLength(2);
    expect(screen.getAllByRole("grid")[0]).toHaveAttribute("aria-multiselectable", "true");
    expect(document.querySelectorAll(".rdp-nav")).toHaveLength(1);
    expect(captions()).toEqual(["March 2026", "April 2026"]);
    await realUser.click(btn("2026-03-10"));
    await settle();
    let r = fixture.componentInstance.selected() as DateRange;
    expect([r.from?.getDate(), r.to?.getDate()]).toEqual([10, 10]);
    expect(cell("2026-03-10")).toHaveClass("rdp-range_start", "rdp-range_end");
    await realUser.click(btn("2026-04-02"));
    await settle();
    r = fixture.componentInstance.selected() as DateRange;
    expect([r.from?.getDate(), r.to?.getMonth(), r.to?.getDate()]).toEqual([10, 3, 2]);
    expect(cell("2026-03-10")).toHaveClass("rdp-range_start");
    expect(cell("2026-03-20")).toHaveClass("rdp-range_middle");
    expect(cell("2026-03-20")).toHaveAttribute("aria-selected", "true");
    expect(cell("2026-04-02")).toHaveClass("rdp-range_end");
    // Before the start moves the start.
    await realUser.click(btn("2026-03-05"));
    await settle();
    r = fixture.componentInstance.selected() as DateRange;
    expect([r.from?.getDate(), r.to?.getDate()]).toEqual([5, 2]);
  });

  describe('captionLayout="dropdown"', () => {
    const select = (name: "Month" | "Year") => screen.getByRole("combobox", { name }) as HTMLSelectElement;
    const values = (el: HTMLSelectElement) => [...el.options].map((o) => o.value);

    it("replaces the caption with a month and a year select, years 100 back to the end of this year, as react-day-picker", async () => {
      await setup({ captionLayout: "dropdown" });
      expect(select("Month").value).toBe("2");
      const years = values(select("Year"));
      expect(years.length).toBe(101);
      expect([years[0], years.at(-1)]).toEqual(["1926", "2026"]);
      // The month name and year still announce, from a hidden live region.
      expect(screen.getByRole("status")).toHaveTextContent("March 2026");
    });

    it("goes to the picked year and month", async () => {
      await setup({ captionLayout: "dropdown" });
      await realUser.selectOptions(select("Year"), "1990");
      await settle();
      expect(screen.getByRole("grid", { name: "March 1990" })).toBeTruthy();
      await realUser.selectOptions(select("Month"), "6");
      await settle();
      expect(screen.getByRole("grid", { name: "July 1990" })).toBeTruthy();
    });

    it("offers only the years and months startMonth / endMonth allow, and a year change stays inside them", async () => {
      await setup({ captionLayout: "dropdown", startMonth: new Date(2026, 2, 1), endMonth: new Date(2027, 5, 1), defaultMonth: new Date(2027, 0, 1) });
      expect(values(select("Year"))).toEqual(["2026", "2027"]);
      const disabled = () => [...select("Month").options].filter((o) => o.disabled).map((o) => o.value);
      expect(disabled()).toEqual(["6", "7", "8", "9", "10", "11"]); // 2027: after June
      await realUser.selectOptions(select("Year"), "2026"); // January 2026 is before March
      await settle();
      expect(screen.getByRole("grid", { name: "March 2026" })).toBeTruthy();
      expect(disabled()).toEqual(["0", "1"]);
    });

    it("leaves the label caption alone by default", async () => {
      await setup();
      expect(screen.queryByRole("combobox")).toBeNull();
      expect(captions()).toEqual(["March 2026"]);
    });
  });
});

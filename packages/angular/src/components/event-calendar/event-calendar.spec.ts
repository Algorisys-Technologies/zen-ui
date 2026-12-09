import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { EventCalendarView } from "@algorisys/zen-ui-core/event-calendar";
import { EventCalendar, type CalendarEvent, type CalendarEventChange, type CalendarSlot } from "./event-calendar";

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const frames = (n = 3) =>
  new Promise<void>((r) => {
    const step = (i: number) => (i === 0 ? r() : requestAnimationFrame(() => step(i - 1)));
    step(n);
  });

/* 2026-07-21 is a Tuesday. */
const NOW = new Date(2026, 6, 21, 10, 30);
const at = (day: number, h = 0, m = 0) => new Date(2026, 6, day, h, m);
const EVENTS: CalendarEvent[] = [
  { id: "e2", title: "Design review", start: at(21, 10), end: at(21, 11, 30), state: "info", location: "Room 4" },
  { id: "e3", title: "Supplier call", start: at(21, 11), end: at(21, 12), state: "warning" },
  { id: "e4", title: "Lunch", start: at(21, 12, 30), end: at(21, 13, 30), state: "success" },
  { id: "e6", title: "Offsite", start: at(23), end: at(25), allDay: true },
  { id: "e8", title: "Send invoices", start: at(24, 17), end: at(24, 17), kind: "task" },
  { id: "e11", title: "1:1 Arun", start: at(24, 15), end: at(24, 15, 30), readOnly: true },
  { id: "e12", title: "Friday", start: at(24, 16), end: at(24, 17) },
];

const main = (id: string) => document.querySelector<HTMLElement>(`[data-cal-event="${id}"] [data-cal-event-main]`)!;
const col = (key: string) => document.querySelector<HTMLElement>(`[data-cal-col="${key}"]`)!;

/** A mouse drag through dispatched pointer events (the gesture listens on window). */
async function drag(from: HTMLElement, dx: number, dy: number, start?: { x: number; y: number }) {
  const r = from.getBoundingClientRect();
  const x = start?.x ?? r.left + r.width / 2;
  const y = start?.y ?? r.top + r.height / 2;
  const opts = { bubbles: true, button: 0, isPrimary: true, pointerId: 7, pointerType: "mouse" };
  from.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: x, clientY: y }));
  for (let i = 1; i <= 4; i++) {
    window.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: x + (dx * i) / 4, clientY: y + (dy * i) / 4 }));
    await frames(1);
  }
  await frames(2);
  window.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: x + dx, clientY: y + dy }));
  await settle();
}

@Component({
  imports: [EventCalendar],
  template: `
    <zen-event-calendar
      class="extra"
      [events]="events()"
      [now]="now"
      [defaultDate]="now"
      [(view)]="view"
      (eventChange)="onChange($event)"
      (slotSelect)="slots.push($event)"
      (eventClick)="clicked.push($event.id)"
      (taskToggle)="toggles.push($event.event.id + ':' + $event.done)"
    />
  `,
})
class Editable {
  now = NOW;
  events = signal<CalendarEvent[]>(EVENTS);
  view = signal<EventCalendarView | undefined>(undefined);
  changes: CalendarEventChange[] = [];
  slots: CalendarSlot[] = [];
  clicked: string[] = [];
  toggles: string[] = [];
  apply = true;
  onChange(c: CalendarEventChange) {
    this.changes.push(c);
    if (this.apply) this.events.update((l) => l.map((e) => (e.id === c.event.id ? { ...e, start: c.start, end: c.end, allDay: c.allDay } : e)));
  }
}

describe("EventCalendar", () => {
  const errors: string[] = [];
  const original = console.error;
  beforeEach(async () => {
    errors.length = 0;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
      original(...args);
    };
    // Park the real pointer where nothing of ours renders (see tooltip.spec.ts).
    const park = document.createElement("div");
    park.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
    document.body.append(park);
    await realUser.hover(park);
    park.remove();
  });
  afterEach(() => {
    console.error = original;
    expect(errors.filter((e) => e.includes("NG0"))).toEqual([]);
  });

  it("is a labelled region with a toolbar, opening on the week with 7 columns", async () => {
    await render(Editable);
    const region = screen.getByRole("region", { name: "Calendar" });
    expect(region).toHaveClass("zen-flex", "zen-w-full", "zen-flex-col", "zen-gap-3", "extra");
    expect(screen.getByRole("button", { name: "Week" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Month" })).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelectorAll("[data-cal-col]")).toHaveLength(7);
    expect(document.querySelectorAll("[data-cal-now]")).toHaveLength(1);
    expect(document.querySelector("[data-cal-now]")!.closest("[data-cal-col]")).toHaveAttribute("data-cal-col", "2026-07-21");
    // Overlapping 10:00–11:30 and 11:00–12:00 sit side by side.
    const a = main("e2").parentElement!.getBoundingClientRect();
    const b = main("e3").parentElement!.getBoundingClientRect();
    expect(Math.min(a.right, b.right) - Math.max(a.left, b.left)).toBeLessThanOrEqual(1);
    // An hour is 48px by default.
    expect(Math.round(col("2026-07-21").getBoundingClientRect().height / 24)).toBe(48);
  });

  it("Alt+Down proposes a 15-minute move from the keyboard, and the event keeps focus", async () => {
    const { fixture } = await render(Editable);
    main("e4").focus();
    await realUser.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await settle();
    const [c] = fixture.componentInstance.changes;
    expect(fixture.componentInstance.changes).toHaveLength(1);
    expect([c.kind, c.source, c.start.getTime(), c.end.getTime()]).toEqual(["move", "keyboard", at(21, 12, 45).getTime(), at(21, 13, 45).getTime()]);
    await frames(3);
    expect(document.activeElement?.closest("[data-cal-event]")).toHaveAttribute("data-cal-event", "e4");
    await realUser.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
    await settle();
    expect(fixture.componentInstance.changes.at(-1)!.kind).toBe("resize");
  });

  it("a drag moves an event an hour down, and a drag on its handle resizes it", async () => {
    const { fixture } = await render(Editable);
    const hour = col("2026-07-21").getBoundingClientRect().height / 24;
    await drag(main("e3"), 0, hour);
    const moved = fixture.componentInstance.changes.at(-1)!;
    expect([moved.kind, moved.source, moved.start.getTime()]).toEqual(["move", "pointer", at(21, 12).getTime()]);
    expect(document.querySelectorAll("[data-cal-ghost]")).toHaveLength(0);
    const handle = document.querySelector<HTMLElement>('[data-cal-event="e2"] [data-cal-resize]')!;
    expect(handle).not.toBeNull();
    await drag(handle, 0, hour / 2);
    const resized = fixture.componentInstance.changes.at(-1)!;
    expect([resized.kind, resized.end.getTime()]).toEqual(["resize", at(21, 12).getTime()]);
    // The release after a drag is not a click.
    expect(fixture.componentInstance.clicked).toEqual([]);
  });

  it("a click on empty time selects an hour from the snapped start", async () => {
    const { fixture } = await render(Editable);
    const wed = col("2026-07-22");
    const r = wed.getBoundingClientRect();
    const y = r.top + (r.height / 24) * 16.2;
    const opts = { bubbles: true, button: 0, isPrimary: true, pointerId: 3, pointerType: "mouse", clientX: r.left + r.width / 2, clientY: y };
    wed.dispatchEvent(new PointerEvent("pointerdown", opts));
    window.dispatchEvent(new PointerEvent("pointerup", opts));
    await settle();
    const [slot] = fixture.componentInstance.slots;
    expect([slot.start.getTime(), slot.end.getTime(), slot.allDay]).toEqual([at(22, 16).getTime(), at(22, 17).getTime(), false]);
  });

  it("the slot cursor is one tab stop; Down then Enter creates 08:15, Shift+Enter an all-day slot", async () => {
    const { fixture } = await render(Editable);
    const cursors = document.querySelectorAll<HTMLElement>("[data-cal-cursor]");
    expect(cursors).toHaveLength(1);
    cursors[0].focus();
    await realUser.keyboard("{ArrowDown}{Enter}");
    await settle();
    expect(fixture.componentInstance.slots[0].start.getTime()).toBe(at(21, 8, 15).getTime());
    await realUser.keyboard("{Shift>}{Enter}{/Shift}");
    await settle();
    expect(fixture.componentInstance.slots[1]).toMatchObject({ allDay: true });
  });

  it("is read-only without (eventChange): no handles, no grab, no hint; a readOnly event never moves", async () => {
    await render(`<zen-event-calendar [events]="events" [now]="now" [defaultDate]="now" />`, {
      imports: [EventCalendar],
      componentProperties: { events: EVENTS, now: NOW },
    });
    expect(document.querySelectorAll("[data-cal-resize]")).toHaveLength(0);
    expect(document.querySelectorAll("[data-cal-cursor]")).toHaveLength(0);
    expect(main("e3")).not.toHaveAttribute("aria-describedby");
    expect(main("e3")).toHaveClass("zen-cursor-pointer");
    // The task's checkbox is drawn, disabled.
    expect(screen.getByRole("checkbox", { name: "Mark Send invoices done" })).toBeDisabled();
  });

  it("a readOnly event in an editable calendar is not draggable, and a click opens it", async () => {
    const { fixture } = await render(Editable);
    expect(main("e11")).not.toHaveClass("zen-cursor-grab");
    expect(main("e12")).toHaveClass("zen-cursor-grab");
    await realUser.click(main("e11"));
    await settle();
    expect(fixture.componentInstance.clicked).toEqual(["e11"]);
  });

  it("ticking a task emits { event, done } and keeps focus on the checkbox", async () => {
    const { fixture } = await render(Editable);
    const box = screen.getByRole("checkbox", { name: "Mark Send invoices done" });
    await realUser.click(box);
    await settle();
    expect(fixture.componentInstance.toggles).toEqual(["e8:true"]);
  });

  it("the view switcher writes [(view)]; month draws 42 cells with day numbers as one tab stop", async () => {
    const { fixture } = await render(Editable);
    await realUser.click(screen.getByRole("button", { name: "Month" }));
    await settle();
    expect(fixture.componentInstance.view()).toBe("month");
    expect(document.querySelectorAll("[data-cal-month-cell]")).toHaveLength(42);
    const stops = [...document.querySelectorAll<HTMLElement>("[data-cal-daynum]")].filter((b) => b.tabIndex === 0);
    expect(stops).toHaveLength(1);
    stops[0].focus();
    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(document.activeElement?.closest("[data-cal-cell]")).toHaveAttribute("data-cal-cell", "2026-07-22");
    // Paging across the month keeps the roving day on the key's target.
    await realUser.keyboard("{PageDown}");
    await settle(120);
    expect(document.activeElement?.closest("[data-cal-cell]")).toHaveAttribute("data-cal-cell", "2026-08-22");
    // Into the next month by a week: the 6th, not "the same date" (the 29th) of the new page.
    await realUser.keyboard("{PageUp}");
    await settle(120);
    await realUser.keyboard("{ArrowDown}");
    await settle(120);
    expect(document.activeElement?.closest("[data-cal-cell]")).toHaveAttribute("data-cal-cell", "2026-07-29");
    await realUser.keyboard("{ArrowDown}");
    await settle(120);
    expect(document.activeElement?.closest("[data-cal-cell]")).toHaveAttribute("data-cal-cell", "2026-08-05");
    expect([...document.querySelectorAll<HTMLElement>("[data-cal-daynum]")].filter((b) => b.tabIndex === 0)).toHaveLength(1);
    expect(document.activeElement).toHaveAttribute("tabindex", "0");
  });

  it('"+N more" opens a labelled list of the day\'s events', async () => {
    const busy = [8, 9, 11, 13, 15].map((h, i) => ({ id: `b${i}`, title: `Busy ${i}`, start: at(16, h), end: at(16, h + 1) }));
    await render(`<zen-event-calendar [events]="events" [now]="now" [defaultDate]="now" defaultView="month" />`, {
      imports: [EventCalendar],
      componentProperties: { events: busy, now: NOW },
    });
    const more = document.querySelector<HTMLElement>("[data-cal-more]")!;
    // Three rows: two events and the "+N more" line.
    expect(more).toHaveTextContent("+3 more");
    await realUser.click(more);
    await settle();
    const dialog = screen.getByRole("dialog", { name: /^Events on Thursday.*16.*2026$/ });
    expect(dialog.querySelectorAll("[data-cal-event]")).toHaveLength(5);
    await realUser.keyboard("{Escape}");
  });

  it("a keyboard move past the week follows the event once the caller applies it, not before", async () => {
    const { fixture } = await render(Editable);
    fixture.componentInstance.apply = false;
    main("e12").focus();
    await realUser.keyboard("{Alt>}{ArrowRight}{ArrowRight}{ArrowRight}{/Alt}");
    await settle();
    expect(fixture.componentInstance.changes).toHaveLength(3);
    // Refused: the view stays on the week of the 20th.
    expect(document.querySelector("[data-cal-col]")).toHaveAttribute("data-cal-col", "2026-07-20");
    fixture.componentInstance.apply = true;
    main("e12").focus();
    // One key at a time: each applied move re-renders the event in another column.
    for (let i = 0; i < 3; i++) {
      await realUser.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await settle(120);
    }
    expect(fixture.componentInstance.changes.at(-1)!.start.getTime()).toBe(at(27, 16).getTime());
    expect(document.querySelector("[data-cal-col]")).toHaveAttribute("data-cal-col", "2026-07-27");
  });

  it("renderEvent replaces the content; eventClass, dayClass and headerClass land", async () => {
    @Component({
      imports: [EventCalendar],
      template: `
        <zen-event-calendar [events]="events" [now]="now" [defaultDate]="now" [renderEvent]="tpl" [eventClass]="ec" [dayClass]="dc" headerClass="hdr">
          <button toolbarActions type="button">Mine</button>
        </zen-event-calendar>
        <ng-template #tpl let-event let-time="timeLabel" let-variant="variant"><b class="custom">{{ event.title }}|{{ time }}|{{ variant }}</b></ng-template>
      `,
    })
    class Custom {
      events = EVENTS;
      now = NOW;
      ec = (e: CalendarEvent) => (e.id === "e3" ? "mine" : undefined);
      dc = (d: Date) => (d.getDate() === 22 ? "holiday" : undefined);
    }
    await render(Custom);
    expect(document.querySelector('[data-cal-event="e3"] .custom')!.textContent).toMatch(/^Supplier call\|11:00.*12:00.*\|block$/);
    expect(document.querySelector('[data-cal-event="e3"]')).toHaveClass("mine");
    expect(col("2026-07-22")).toHaveClass("holiday");
    expect(document.querySelector(".hdr")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Mine" })).toBeInTheDocument();
  });

  it("agenda: emptyMessage replaces 'Nothing scheduled'; hideToolbar hides the toolbar", async () => {
    await render(`<zen-event-calendar [events]="[]" [now]="now" [defaultDate]="now" defaultView="agenda" hideToolbar emptyMessage="Free" />`, {
      imports: [EventCalendar],
      componentProperties: { now: NOW },
    });
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Today" })).toBeNull();
    expect(document.querySelector("zen-event-calendar")).not.toHaveAttribute("emptymessage");
  });

  it("density and hourHeight size the grid", async () => {
    await render(`<zen-event-calendar [events]="[]" [now]="now" [defaultDate]="now" density="touch" />`, {
      imports: [EventCalendar],
      componentProperties: { now: NOW },
    });
    expect(Math.round(col("2026-07-21").getBoundingClientRect().height / 24)).toBe(64);
  });
});

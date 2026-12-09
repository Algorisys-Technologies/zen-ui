import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { PlanningCalendar, type PlanningAppointmentChange, type PlanningRow } from "./planning-calendar";

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const frames = (n = 3) =>
  new Promise<void>((r) => {
    const step = (i: number) => (i === 0 ? r() : requestAnimationFrame(() => step(i - 1)));
    step(n);
  });

/* 2026-07-21 is a Tuesday. */
const NOW = new Date(2026, 6, 21, 11, 30);
const at = (day: number, h: number, m = 0) => new Date(2026, 6, day, h, m);
const ROWS: PlanningRow[] = [
  {
    id: "r1",
    title: "Rhea Iyer",
    subtitle: "Field engineer",
    appointments: [
      { id: "a2", start: at(21, 10), end: at(21, 11, 30), title: "Install", subtitle: "Bay 4", state: "success" },
      { id: "a3", start: at(21, 11), end: at(21, 13), title: "Handover", state: "warning" },
      { id: "a4", start: at(23, 8), end: at(23, 17), title: "Training", icon: "calendar" },
    ],
  },
  {
    id: "r2",
    title: "Arun Fernandes",
    appointments: [
      { id: "b2", start: at(24, 9), end: at(24, 10), title: "Standup" },
      { id: "c2", start: at(25, 9), end: at(26, 18), title: "Maintenance", state: "error" },
    ],
  },
];

const block = (id: string) => document.querySelector<HTMLElement>(`[data-plan-appointment="${id}"]`)!;

@Component({
  imports: [PlanningCalendar],
  template: `
    <zen-planning-calendar
      class="extra"
      [rows]="rows()"
      [now]="now"
      [defaultDate]="now"
      [allowRowChange]="cross()"
      [canEditAppointment]="notError"
      (appointmentChange)="onChange($event)"
      (appointmentClick)="clicks.push($event.appointment.id + '@' + $event.row.id)"
    />
  `,
})
class Editable {
  now = NOW;
  rows = signal<PlanningRow[]>(structuredClone(ROWS));
  cross = signal(false);
  changes: PlanningAppointmentChange[] = [];
  clicks: string[] = [];
  apply = true;
  notError = (a: { state?: string }) => a.state !== "error";
  onChange(c: PlanningAppointmentChange) {
    this.changes.push(c);
    if (!this.apply) return;
    this.rows.update((rows) =>
      rows.map((row) => {
        const rest = row.appointments.filter((a) => a.id !== c.appointment.id);
        return row.id === c.toRow.id ? { ...row, appointments: [...rest, { ...c.appointment, start: c.start, end: c.end }] } : { ...row, appointments: rest };
      }),
    );
  }
}

describe("PlanningCalendar", () => {
  const errors: string[] = [];
  const original = console.error;
  beforeEach(async () => {
    errors.length = 0;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
      original(...args);
    };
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

  it("draws a week: one row per resource, seven columns, blocks in lanes, the now line", async () => {
    await render(Editable);
    const host = document.querySelector("zen-planning-calendar")!;
    expect(host).toHaveClass("zen-flex", "zen-w-full", "zen-flex-col", "zen-gap-3", "extra");
    expect(screen.getByRole("button", { name: "Week" })).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelectorAll("[data-plan-lane]")).toHaveLength(2);
    expect(screen.getByText("Rhea Iyer")).toBeInTheDocument();
    // Install and Handover overlap: two lanes, 30px each.
    const install = block("a2").getBoundingClientRect();
    const handover = block("a3").getBoundingClientRect();
    expect(Math.round(handover.top - install.top)).toBe(30);
    expect(Math.round(install.height)).toBe(24);
    // 90 minutes is under 3% of a week: a mark, its time in the accessible name, its title in the tooltip.
    expect(block("a2")).toHaveAccessibleName(/^10:00\D+11:30$/);
    expect(block("a2").getAttribute("title")).toMatch(/^Install · 10:00\D+11:30$/);
    expect(block("a4")).toHaveAccessibleName(/Training/);
    expect(block("a4").querySelector("svg")).not.toBeNull();
  });

  it("a click emits { appointment, row }", async () => {
    const { fixture } = await render(Editable);
    await realUser.click(block("b2"));
    await settle();
    expect(fixture.componentInstance.clicks).toEqual(["b2@r2"]);
  });

  it("Alt+Right proposes the next day from the keyboard; the block keeps focus", async () => {
    const { fixture } = await render(Editable);
    block("b2").focus();
    await realUser.keyboard("{Alt>}{ArrowRight}{/Alt}");
    await settle();
    const [c] = fixture.componentInstance.changes;
    expect([c.source, c.start.getTime(), c.toRow.id]).toEqual(["keyboard", at(25, 9).getTime(), "r2"]);
    await frames(4);
    expect(document.activeElement).toBe(block("b2"));
    // Up and Down do nothing without allowRowChange.
    await realUser.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await settle();
    expect(fixture.componentInstance.changes).toHaveLength(1);
  });

  it("allowRowChange: Alt+Up proposes the row above", async () => {
    const { fixture } = await render(Editable);
    fixture.componentInstance.cross.set(true);
    await settle();
    expect(block("b2")).toHaveAttribute("aria-keyshortcuts", "Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown");
    block("b2").focus();
    await realUser.keyboard("{Alt>}{ArrowUp}{/Alt}");
    await settle();
    const c = fixture.componentInstance.changes[0];
    expect([c.row.id, c.toRow.id, c.start.getTime()]).toEqual(["r2", "r1", at(24, 9).getTime()]);
  });

  it("a drag along the row proposes whole days in a week", async () => {
    const { fixture } = await render(Editable);
    // The grid is wider than the test viewport: bring the block into view first.
    block("b2").scrollIntoView({ block: "center", inline: "center" });
    const lane = document.querySelector<HTMLElement>('[data-plan-lane="r2"]')!.getBoundingClientRect();
    const r = block("b2").getBoundingClientRect();
    const opts = { bubbles: true, button: 0, isPrimary: true, pointerId: 9, pointerType: "mouse" };
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const day = lane.width / 7;
    block("b2").dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: x, clientY: y }));
    for (let i = 1; i <= 4; i++) {
      window.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: x + (day * i) / 4, clientY: y }));
      await frames(1);
    }
    await frames(2);
    expect(document.querySelectorAll("[data-plan-ghost]")).toHaveLength(1);
    window.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: x + day, clientY: y }));
    await settle();
    const c = fixture.componentInstance.changes[0];
    expect([c.source, c.start.getTime(), c.end.getTime()]).toEqual(["pointer", at(25, 9).getTime(), at(25, 10).getTime()]);
    expect(document.querySelectorAll("[data-plan-ghost]")).toHaveLength(0);
    // The release after a drag is not a click.
    expect(fixture.componentInstance.clicks).toEqual([]);
  });

  it("canEditAppointment blocks one; without (appointmentChange) nothing is editable", async () => {
    await render(Editable);
    expect(block("c2")).not.toHaveAttribute("aria-keyshortcuts");
    expect(block("c2")).not.toHaveClass("zen-cursor-grab");
    expect(block("b2")).toHaveClass("zen-cursor-grab");
  });

  it("read-only: no grab, no hint, no shortcuts", async () => {
    await render(`<zen-planning-calendar [rows]="rows" [now]="now" [defaultDate]="now" />`, {
      imports: [PlanningCalendar],
      componentProperties: { rows: ROWS, now: NOW },
    });
    expect(block("b2")).not.toHaveClass("zen-cursor-grab");
    expect(block("b2")).not.toHaveAttribute("aria-describedby");
    expect(block("b2")).not.toHaveClass("hover:zen-brightness-95");
  });

  it("no rows: the empty message and no toolbar, unless toolbarActions are given", async () => {
    await render(
      `<div id="a"><zen-planning-calendar [rows]="[]" emptyMessage="Nobody" /></div>
       <div id="b"><zen-planning-calendar [rows]="[]"><button toolbarActions type="button">Show everyone</button></zen-planning-calendar></div>`,
      { imports: [PlanningCalendar] },
    );
    await settle();
    expect(screen.getByText("Nobody")).toBeInTheDocument();
    const prev = screen.getAllByRole("button", { name: "Previous", hidden: true });
    const visible = prev.filter((b) => b.getBoundingClientRect().width > 0);
    expect(visible).toHaveLength(1);
    expect(document.querySelector("#b")!.contains(visible[0])).toBe(true);
    expect(screen.getByRole("button", { name: "Show everyone" })).toBeVisible();
  });

  it("day view: hours as columns; switching views writes [(view)]", async () => {
    const view = signal<"day" | "week" | "month" | undefined>(undefined);
    await render(`<zen-planning-calendar [rows]="rows" [now]="now" [defaultDate]="now" [(view)]="view" />`, {
      imports: [PlanningCalendar],
      componentProperties: { rows: ROWS, now: NOW, view },
    });
    await realUser.click(screen.getByRole("button", { name: "Day" }));
    await settle();
    expect(view()).toBe("day");
    // 24 hour columns in the header.
    const header = document.querySelector('[data-plan-lane="r1"] > div[aria-hidden="true"]')!;
    expect(header.children).toHaveLength(24);
  });

  it("density and laneHeight size the blocks; renderAppointment replaces the content", async () => {
    @Component({
      imports: [PlanningCalendar],
      template: `
        <div id="touch"><zen-planning-calendar [rows]="rows" [now]="now" [defaultDate]="now" density="touch" /></div>
        <div id="tall"><zen-planning-calendar [rows]="rows" [now]="now" [defaultDate]="now" [laneHeight]="44" [renderAppointment]="tpl" /></div>
        <ng-template #tpl let-a let-compact="compact" let-row="row"><i class="mine">{{ a.title }}/{{ row.id }}/{{ compact }}</i></ng-template>
      `,
    })
    class Sizes {
      rows = ROWS;
      now = NOW;
    }
    await render(Sizes);
    const height = (sel: string) => Math.round(document.querySelector<HTMLElement>(`${sel} [data-plan-appointment="b2"]`)!.getBoundingClientRect().height);
    expect(height("#touch")).toBe(48);
    expect(height("#tall")).toBe(38);
    expect(document.querySelector('#tall [data-plan-appointment="b2"] .mine')).toHaveTextContent("Standup/r2/true");
  });
});

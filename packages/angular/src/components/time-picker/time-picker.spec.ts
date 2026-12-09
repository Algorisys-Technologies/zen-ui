import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { TimePicker } from "./time-picker";

const seg = (name: string) => screen.getByRole("spinbutton", { name });

@Component({
  imports: [TimePicker],
  template: `<zen-time-picker [(value)]="time" (valueChange)="emits = emits + 1" class="extra" /><span data-testid="out">{{ time() ?? "none" }}</span>`,
})
class Host {
  time = signal<string | null>(null);
  emits = 0;
}

describe("TimePicker", () => {
  it("is a labelled group of hour and minute spinbuttons, empty by default", async () => {
    await render(Host);
    const group = screen.getByRole("group", { name: "Time" });
    expect(group.tagName).toBe("ZEN-TIME-PICKER");
    expect(group).toHaveClass("zen-inline-flex", "zen-h-10", "zen-rounded-zen-md", "extra");
    expect(seg("Hours")).toHaveTextContent("––");
    expect(seg("Hours")).toHaveAttribute("aria-valuetext", "empty");
    expect(seg("Hours")).toHaveAttribute("aria-valuemax", "23");
    expect(seg("Minutes")).toHaveAttribute("aria-valuemax", "59");
    expect(screen.queryByRole("spinbutton", { name: "Seconds" })).toBeNull();
    expect(screen.queryByRole("spinbutton", { name: "AM/PM" })).toBeNull();
    // Clock notation stays left-to-right in every locale.
    expect(seg("Hours").parentElement).toHaveAttribute("dir", "ltr");
  });

  it("typing two digits fills a segment and moves on; the value is 24h HH:MM", async () => {
    await render(Host);
    await realUser.click(seg("Hours"));
    await realUser.keyboard("09");
    expect(document.activeElement).toBe(seg("Minutes"));
    expect(screen.getByTestId("out").textContent).toBe("none");
    await realUser.keyboard("45");
    expect(screen.getByTestId("out").textContent).toBe("09:45");
    expect(seg("Hours")).toHaveTextContent("09");
    expect(seg("Minutes")).toHaveAttribute("aria-valuenow", "45");
  });

  it("a first digit that cannot start a two-digit value advances at once (7 → 07)", async () => {
    await render(Host);
    await realUser.click(seg("Hours"));
    await realUser.keyboard("7");
    expect(document.activeElement).toBe(seg("Minutes"));
    await realUser.keyboard("6");
    expect(seg("Minutes")).toHaveTextContent("06");
    expect(screen.getByTestId("out").textContent).toBe("07:06");
  });

  it("arrows step with wrap, minuteStep on minutes; Backspace clears; Left/Right move", async () => {
    await render(`<zen-time-picker defaultValue="23:50" [minuteStep]="15" (valueChange)="v = $event" />`, {
      imports: [TimePicker],
      componentProperties: { v: "" as string | null },
    });
    await realUser.click(seg("Hours"));
    await realUser.keyboard("{ArrowUp}");
    expect(seg("Hours")).toHaveTextContent("00");
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(seg("Minutes"));
    await realUser.keyboard("{ArrowUp}");
    // (50 + 15) wraps over 60 values: 5
    expect(seg("Minutes")).toHaveTextContent("05");
    await realUser.keyboard("{ArrowDown}{ArrowDown}");
    expect(seg("Minutes")).toHaveTextContent("35");
    await realUser.keyboard("{Backspace}");
    expect(seg("Minutes")).toHaveTextContent("––");
    // Clearing one segment keeps the other: the hour is still there.
    expect(seg("Hours")).toHaveTextContent("00");
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(seg("Hours"));
  });

  it("defaultValue seeds without emitting, and clearing a seeded value emits null once", async () => {
    const changes: (string | null)[] = [];
    await render(`<zen-time-picker defaultValue="09:30" (valueChange)="log($event)" />`, {
      imports: [TimePicker],
      componentProperties: { log: (v: string | null) => changes.push(v) },
    });
    expect(seg("Hours")).toHaveTextContent("09");
    expect(changes).toEqual([]);
    await realUser.click(seg("Hours"));
    await realUser.keyboard("{Backspace}");
    expect(changes).toEqual([null]);
  });

  it('format="12h" shows 1–12 and AM/PM; the value stays 24h; A / P / arrows toggle', async () => {
    const changes: (string | null)[] = [];
    await render(`<zen-time-picker format="12h" defaultValue="14:45" (valueChange)="log($event)" />`, {
      imports: [TimePicker],
      componentProperties: { log: (v: string | null) => changes.push(v) },
    });
    expect(seg("Hours")).toHaveTextContent("02");
    expect(seg("Hours")).toHaveAttribute("aria-valuemin", "1");
    expect(seg("Hours")).toHaveAttribute("aria-valuemax", "12");
    const period = seg("AM/PM");
    expect(period).toHaveTextContent("PM");
    expect(period).toHaveClass("zen-uppercase", "zen-ml-1");
    await realUser.click(period);
    await realUser.keyboard("a");
    expect(period).toHaveTextContent("AM");
    expect(changes.at(-1)).toBe("02:45");
    await realUser.keyboard("{ArrowUp}");
    expect(changes.at(-1)).toBe("14:45");
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(seg("Minutes"));
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(period);
    // Typing 12 in PM is noon, not midnight.
    await realUser.click(seg("Hours"));
    await realUser.keyboard("12");
    expect(changes.at(-1)).toBe("12:45");
  });

  it("showSeconds adds a seconds segment and emits HH:MM:SS", async () => {
    const changes: (string | null)[] = [];
    await render(`<zen-time-picker showSeconds defaultValue="08:15:30" (valueChange)="log($event)" />`, {
      imports: [TimePicker],
      componentProperties: { log: (v: string | null) => changes.push(v) },
    });
    expect(seg("Seconds")).toHaveTextContent("30");
    await realUser.click(seg("Seconds"));
    await realUser.keyboard("{ArrowUp}");
    expect(changes).toEqual(["08:15:31"]);
  });

  it("readOnly ignores keys; disabled takes the segments out of the tab order", async () => {
    await render(`<zen-time-picker value="07:00" readOnly /><zen-time-picker value="07:00" disabled />`, {
      imports: [TimePicker],
    });
    const [ro, off] = screen.getAllByRole("group");
    expect(ro).toHaveAttribute("aria-readonly", "true");
    expect(ro).toHaveClass("zen-bg-zen-muted");
    const roHours = ro!.querySelector<HTMLElement>("[role=spinbutton]")!;
    await realUser.click(roHours);
    await realUser.keyboard("{ArrowUp}5");
    expect(roHours).toHaveTextContent("07");
    expect(off).toHaveAttribute("aria-disabled", "true");
    expect(off).toHaveClass("zen-opacity-50", "zen-pointer-events-none");
    expect(off!.querySelector("[role=spinbutton]")).toHaveAttribute("tabindex", "-1");
  });

  it("name posts the value through a hidden input", async () => {
    await render(`<form><zen-time-picker name="meeting_time" defaultValue="13:30" /></form>`, { imports: [TimePicker] });
    const fd = new FormData(document.querySelector("form")!);
    expect(fd.get("meeting_time")).toBe("13:30");
  });

  it("id lands on the group, never as the string null", async () => {
    await render(`<zen-time-picker id="t1" /><zen-time-picker />`, { imports: [TimePicker] });
    const [a, b] = screen.getAllByRole("group");
    expect(a).toHaveAttribute("id", "t1");
    expect(b).not.toHaveAttribute("id");
  });

  it("works with a reactive FormControl, including disable", async () => {
    const ctrl = new FormControl<string | null>("10:05");
    await render(`<zen-time-picker [formControl]="ctrl" />`, {
      imports: [TimePicker, ReactiveFormsModule],
      componentProperties: { ctrl },
    });
    expect(seg("Hours")).toHaveTextContent("10");
    await realUser.click(seg("Minutes"));
    await realUser.keyboard("{ArrowUp}");
    expect(ctrl.value).toBe("10:06");
    expect(ctrl.touched).toBe(false);
    await realUser.click(document.body);
    expect(ctrl.touched).toBe(true);
    ctrl.disable();
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByRole("group")).toHaveAttribute("aria-disabled", "true");
  });

  it("is a signal-forms control", async () => {
    @Component({
      imports: [TimePicker, FormField],
      template: `<zen-time-picker [formField]="f.at" /><span data-testid="m">{{ model().at }}</span>`,
    })
    class SignalHost {
      model = signal({ at: "06:00" as string | null });
      f = form(this.model);
    }
    await render(SignalHost);
    expect(seg("Hours")).toHaveTextContent("06");
    await realUser.click(seg("Hours"));
    await realUser.keyboard("{ArrowDown}");
    expect(screen.getByTestId("m").textContent).toBe("05:00");
  });
});

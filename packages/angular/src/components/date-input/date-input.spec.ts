import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { formatDateInput } from "@algorisys/zen-ui-core/date-input";
import { DateInput, isTypedDate } from "./date-input";

const box = () => screen.getByRole("textbox") as HTMLInputElement;
const iso = (d: Date | null | undefined) =>
  d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : String(d);

@Component({
  imports: [DateInput],
  template: `<label for="due">Due</label>
    <zen-date-input
      id="due"
      locale="en-IN"
      [(value)]="due"
      (invalidInput)="rejected.set($event)"
      [min]="min"
      [max]="max"
      [isDateDisabled]="noSundays"
    />
    <output>{{ show(due()) }}</output><span data-testid="rej">{{ rejected() }}</span>`,
})
class Host {
  due = signal<Date | null>(new Date(2026, 2, 15));
  rejected = signal("");
  min: Date | undefined = undefined;
  max: Date | undefined = undefined;
  noSundays: ((d: Date) => boolean) | undefined = undefined;
  show = iso;
}

describe("DateInput", () => {
  it("the input is named by <label for>, shows the value in the locale's order and carries the hint", async () => {
    const { container } = await render(Host);
    const el = screen.getByRole("textbox", { name: "Due" });
    expect(el).toHaveValue("15/03/2026");
    expect(el).toHaveAttribute("placeholder", "DD/MM/YYYY");
    expect(el).toHaveAccessibleDescription(/Type a date as DD\/MM\/YYYY/);
    const host = container.querySelector("zen-date-input")!;
    expect(host).not.toHaveAttribute("id");
    expect(host.getBoundingClientRect().width).toBe(160); // --zen-date-input-width: 10rem
  });

  it("reads typed shorthands on Enter and on blur", async () => {
    await render(Host);
    const el = box();
    await realUser.clear(el);
    await realUser.type(el, "010426{Enter}");
    expect(screen.getByRole("status").textContent).toBe("2026-4-1");
    expect(el).toHaveValue("01/04/2026");
    await realUser.clear(el);
    await realUser.type(el, "t");
    await realUser.keyboard("{Tab}");
    const today = new Date();
    expect(screen.getByRole("status").textContent).toBe(iso(today));
    expect(el).toHaveValue(formatDateInput(today, "dmy"));
  });

  it("a date that does not exist is kept as typed and marked, never rolled over", async () => {
    await render(Host);
    const el = box();
    await realUser.clear(el);
    await realUser.type(el, "31/02/2026{Enter}");
    expect(el).toHaveValue("31/02/2026");
    expect(el).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("rej").textContent).toBe("31/02/2026");
    expect(screen.getByRole("status").textContent).toBe("2026-3-15");
    // Typing again clears the mark; Esc puts back the value.
    await realUser.keyboard("x");
    expect(el).not.toHaveAttribute("aria-invalid");
    await realUser.keyboard("{Escape}");
    expect(el).toHaveValue("15/03/2026");
  });

  it("clearing the field sets null", async () => {
    await render(Host);
    await realUser.clear(box());
    await realUser.keyboard("{Enter}");
    expect(screen.getByRole("status").textContent).toBe("null");
  });

  it("↑ / ↓ move a day, Shift a month", async () => {
    await render(Host);
    await realUser.click(box());
    await realUser.keyboard("{ArrowUp}");
    expect(box()).toHaveValue("16/03/2026");
    expect(screen.getByRole("status").textContent).toBe("2026-3-16");
    await realUser.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(box()).toHaveValue("16/02/2026");
  });

  it("min, max and isDateDisabled refuse typed dates and arrow steps", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.min = new Date(2026, 2, 1);
    fixture.componentInstance.max = new Date(2026, 2, 31);
    fixture.componentInstance.noSundays = (d) => d.getDay() === 0;
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const el = box();
    await realUser.clear(el);
    await realUser.type(el, "01/04/2026{Enter}");
    expect(el).toHaveAttribute("aria-invalid", "true");
    await realUser.clear(el);
    // 15/03/2026 is a Sunday.
    await realUser.type(el, "15/03/2026{Enter}");
    expect(el).toHaveAttribute("aria-invalid", "true");
    await realUser.clear(el);
    await realUser.type(el, "31/03/2026{Enter}");
    expect(el).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("status").textContent).toBe("2026-3-31");
    // Past max: the step is refused, nothing changes.
    await realUser.keyboard("{ArrowUp}");
    expect(el).toHaveValue("31/03/2026");
  });

  it("month-first locale and order override", async () => {
    await render(`<zen-date-input locale="en-US" aria-label="Ship" [defaultValue]="d" /><zen-date-input order="ymd" aria-label="Iso" [defaultValue]="d" />`, {
      imports: [DateInput],
      componentProperties: { d: new Date(2026, 2, 15) },
    });
    expect(screen.getByRole("textbox", { name: "Ship" })).toHaveValue("03/15/2026");
    expect(screen.getByRole("textbox", { name: "Ship" })).toHaveAttribute("placeholder", "MM/DD/YYYY");
    expect(screen.getByRole("textbox", { name: "Iso" })).toHaveValue("2026-03-15");
  });

  it("defaultValue seeds without emitting; a value set from outside shows", async () => {
    const changed = vi.fn();
    @Component({
      imports: [DateInput],
      template: `<zen-date-input aria-label="d" locale="en-IN" [defaultValue]="seed" (valueChange)="changed($event)" />
        <zen-date-input aria-label="v" locale="en-IN" [value]="v()" />`,
    })
    class Seeded {
      seed = new Date(2026, 0, 1);
      v = signal<Date | null>(null);
      changed = changed;
    }
    const { fixture } = await render(Seeded);
    expect(screen.getByRole("textbox", { name: "d" })).toHaveValue("01/01/2026");
    expect(changed).not.toHaveBeenCalled();
    fixture.componentInstance.v.set(new Date(2026, 5, 30));
    await vi.waitFor(() => expect(screen.getByRole("textbox", { name: "v" })).toHaveValue("30/06/2026"));
  });

  it("disabled, invalid, width and class", async () => {
    const { container } = await render(
      `<zen-date-input aria-label="d" disabled invalid width="200px" class="zen-mt-2" />`,
      { imports: [DateInput] },
    );
    const host = container.querySelector("zen-date-input")!;
    expect(box()).toBeDisabled();
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(host).toHaveClass("zen-border-zen-error", "zen-opacity-50", "zen-mt-2");
    expect(host.getBoundingClientRect().width).toBe(200);
    expect(host).not.toHaveAttribute("aria-label");
  });

  describe("forms", () => {
    it("reactive forms round-trip, touch and disable", async () => {
      const control = new FormControl<Date | null>(new Date(2026, 2, 15));
      await render(`<zen-date-input aria-label="d" locale="en-IN" [formControl]="control" />`, {
        imports: [DateInput, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(box()).toHaveValue("15/03/2026");
      await realUser.clear(box());
      await realUser.type(box(), "1603{Enter}");
      expect(iso(control.value)).toBe("2026-3-16");
      box().blur();
      expect(control.touched).toBe(true);
      control.setValue(new Date(2027, 0, 2));
      await vi.waitFor(() => expect(box()).toHaveValue("02/01/2027"));
      control.disable();
      await vi.waitFor(() => expect(box()).toBeDisabled());
    });

    it("signal forms: [formField] round-trips and reports invalid", async () => {
      @Component({
        imports: [DateInput, FormField],
        template: `<zen-date-input aria-label="d" locale="en-IN" [formField]="f.due" /><output>{{ show(model().due) }}</output>`,
      })
      class SignalHost {
        model = signal<{ due: Date | null }>({ due: null });
        f = form(this.model, (p) => required(p.due));
        show = iso;
      }
      const { fixture } = await render(SignalHost);
      expect(box()).toHaveAttribute("aria-invalid", "true");
      await realUser.type(box(), "150326{Enter}");
      expect(screen.getByRole("status").textContent).toBe("2026-3-15");
      expect(box()).not.toHaveAttribute("aria-invalid");
      // Mid-edit (focused), a value from outside does not overwrite the field, as in React.
      box().blur();
      fixture.componentInstance.model.set({ due: new Date(2026, 6, 4) });
      await vi.waitFor(() => expect(box()).toHaveValue("04/07/2026"));
    });
  });

  it("isTypedDate reads text as the field would", () => {
    expect(isTypedDate("15/03/2026", "dmy")).toBe(true);
    expect(isTypedDate("31/02/2026", "dmy")).toBe(false);
    expect(isTypedDate("t", "dmy")).toBe(true);
  });
});

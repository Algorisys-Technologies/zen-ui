import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
// Real input: the trigger opens on pointer-DOWN and reads pointerType, and
// keys must reach the focused option through the real event path.
import { userEvent as realUser } from "vitest/browser";
import { Select, type SelectOption } from "./select";

const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const listbox = () => document.querySelector<HTMLElement>('[role="listbox"]');
const active = () => document.activeElement as HTMLElement;
// By selector, not role: while the list is open the page — trigger included —
// is aria-hidden (hideOthers, as Radix), so getByRole cannot see it.
const trigger = () => document.querySelector<HTMLElement>('button[role="combobox"]')!;

const COUNTRIES: SelectOption[] = [
  { value: "us", label: "United States" },
  { value: "ca", label: "Canada" },
  { value: "uk", label: "United Kingdom", disabled: true },
  { value: "au", label: "Australia" },
];

@Component({
  imports: [Select],
  template: `
    <div style="padding: 40px">
      <zen-select
        label="Country"
        placeholder="Choose a country"
        name="country"
        [options]="options"
        [(value)]="value"
        [errorMessage]="error()"
        [invalid]="invalid()"
        [disabled]="disabled()"
        (change)="changes.push($event)"
        (openChange)="opens.push($event)"
        class="zen-w-64"
      />
    </div>
  `,
})
class Host {
  options = COUNTRIES;
  value = signal<string | null>(null);
  error = signal<string | undefined>(undefined);
  invalid = signal(false);
  disabled = signal(false);
  changes: (string | null)[] = [];
  opens: boolean[] = [];
}

describe("Select", () => {
  it("is a named combobox showing the placeholder, labelled by its <label>", async () => {
    await render(Host);
    const t = screen.getByRole("combobox", { name: "Country" });
    expect(t.getAttribute("aria-expanded")).toBe("false");
    expect(t.getAttribute("aria-autocomplete")).toBe("none");
    expect(t.hasAttribute("data-placeholder")).toBe(true);
    expect(t.textContent?.trim()).toBe("Choose a country");
    expect(listbox()).toBeNull();
  });

  it("does not take focus when it renders (a list that never opened has nothing to return)", async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await render(Host);
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  it("opens on pointer-down, focuses the first option, and a click chooses and closes", async () => {
    const { fixture } = await render(Host);
    await realUser.click(trigger());
    await settle();
    const lb = listbox()!;
    expect(lb).not.toBeNull();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(trigger().getAttribute("aria-controls")).toBe(lb.id);
    expect(screen.getAllByRole("option").map((o) => o.textContent?.trim())).toEqual([
      "United States",
      "Canada",
      "United Kingdom",
      "Australia",
    ]);
    expect(active().textContent?.trim()).toBe("United States");
    await realUser.click(screen.getByRole("option", { name: "Canada" }));
    await settle();
    expect(listbox()).toBeNull();
    const host = fixture.componentInstance;
    expect(host.value()).toBe("ca");
    expect(host.changes).toEqual(["ca"]);
    expect(host.opens).toEqual([true, false]);
    expect(trigger().textContent?.trim()).toBe("Canada");
    expect(trigger().hasAttribute("data-placeholder")).toBe(false);
    expect(active()).toBe(trigger());
  });

  it("keyboard: ArrowDown opens, arrows skip a disabled option, Enter chooses", async () => {
    const { fixture } = await render(Host);
    trigger().focus();
    await realUser.keyboard("{ArrowDown}");
    await settle();
    expect(active().textContent?.trim()).toBe("United States");
    await realUser.keyboard("{ArrowDown}{ArrowDown}");
    expect(active().textContent?.trim()).toBe("Australia");
    await realUser.keyboard("{Enter}");
    await settle();
    expect(fixture.componentInstance.value()).toBe("au");
    expect(active()).toBe(trigger());
  });

  it("opens on the chosen option, marked checked and aria-selected", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.value.set("au");
    fixture.detectChanges();
    trigger().focus();
    await realUser.keyboard("{Enter}");
    await settle();
    const chosen = screen.getByRole("option", { name: "Australia" });
    expect(active()).toBe(chosen);
    expect(chosen.getAttribute("data-state")).toBe("checked");
    expect(chosen.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("option", { name: "Canada" }).getAttribute("aria-selected")).toBe("false");
  });

  it("Escape closes without choosing and returns focus to the trigger", async () => {
    const { fixture } = await render(Host);
    trigger().focus();
    await realUser.keyboard("{Enter}");
    await settle();
    await realUser.keyboard("{ArrowDown}{Escape}");
    await settle();
    expect(listbox()).toBeNull();
    expect(fixture.componentInstance.value()).toBeNull();
    expect(active()).toBe(trigger());
  });

  it("typeahead on the CLOSED trigger changes the value directly", async () => {
    const { fixture } = await render(Host);
    trigger().focus();
    await realUser.keyboard("c");
    await settle();
    expect(listbox()).toBeNull();
    expect(fixture.componentInstance.value()).toBe("ca");
    await settle(1100);
    await realUser.keyboard("a");
    await settle();
    expect(fixture.componentInstance.value()).toBe("au");
  });

  it("an outside click closes it without choosing", async () => {
    const { fixture } = await render(Host);
    await realUser.click(trigger());
    await settle();
    expect(listbox()).not.toBeNull();
    await realUser.click(document.body, { position: { x: 5, y: 5 } });
    await settle();
    expect(listbox()).toBeNull();
    expect(fixture.componentInstance.value()).toBeNull();
  });

  it("an error message marks the trigger invalid and describes it; `invalid` alone sets aria-invalid", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.error.set("Pick one");
    fixture.detectChanges();
    const err = screen.getByText("Pick one");
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
    expect(trigger().getAttribute("aria-describedby")).toBe(err.id);
    host.error.set(undefined);
    fixture.detectChanges();
    expect(trigger().hasAttribute("aria-invalid")).toBe(false);
    host.invalid.set(true);
    fixture.detectChanges();
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
    expect(trigger().hasAttribute("aria-describedby")).toBe(false);
  });

  it("disabled: the trigger is disabled and does not open", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect((trigger() as HTMLButtonElement).disabled).toBe(true);
    trigger().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
    await settle();
    expect(listbox()).toBeNull();
  });

  it("a value no option has shows the placeholder", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.value.set("zz");
    fixture.detectChanges();
    expect(trigger().textContent?.trim()).toBe("Choose a country");
    expect(trigger().hasAttribute("data-placeholder")).toBe(true);
  });

  it("an empty-string option (All) can be chosen, and is not 'nothing chosen'", async () => {
    @Component({
      imports: [Select],
      template: `<zen-select label="Scope" [options]="opts" [(value)]="v" />`,
    })
    class Scope {
      opts: SelectOption[] = [
        { value: "", label: "All" },
        { value: "mine", label: "Mine" },
      ];
      v = signal<string | null>("mine");
    }
    const { fixture } = await render(Scope);
    trigger().focus();
    await realUser.keyboard("{Enter}");
    await settle();
    await realUser.keyboard("{ArrowUp}{Enter}");
    await settle();
    expect(fixture.componentInstance.v()).toBe("");
    expect(trigger().textContent?.trim()).toBe("All");
    expect(trigger().hasAttribute("data-placeholder")).toBe(false);
  });

  it("works with reactive forms: writes, reports, disables, touches", async () => {
    @Component({
      imports: [Select, ReactiveFormsModule],
      template: `<zen-select aria-label="Country" [options]="opts" [formControl]="ctrl" />`,
    })
    class Form {
      opts = COUNTRIES;
      ctrl = new FormControl<string | null>("ca");
    }
    const { fixture } = await render(Form);
    const ctrl = fixture.componentInstance.ctrl;
    expect(trigger().textContent?.trim()).toBe("Canada");
    trigger().focus();
    await realUser.keyboard("a");
    await settle();
    expect(ctrl.value).toBe("au");
    trigger().blur();
    expect(ctrl.touched).toBe(true);
    ctrl.disable();
    fixture.detectChanges();
    expect((trigger() as HTMLButtonElement).disabled).toBe(true);
    ctrl.setValue("us");
    fixture.detectChanges();
    expect(trigger().textContent?.trim()).toBe("United States");
  });

  it("a hidden native <select> carries name and value into a plain form", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.value.set("au");
    fixture.detectChanges();
    const native = document.querySelector<HTMLSelectElement>('select[name="country"]')!;
    expect(native.getAttribute("aria-hidden")).toBe("true");
    expect(native.value).toBe("au");
  });

  it("an external <label for> names it through the caller's id", async () => {
    @Component({
      imports: [Select],
      template: `<label for="ship-to">Ship to</label><zen-select id="ship-to" [options]="opts" />`,
    })
    class External {
      opts = COUNTRIES;
    }
    await render(External);
    expect(screen.getByRole("combobox", { name: "Ship to" }).id).toBe("ship-to");
  });

  it("the list is at least the trigger's width and sits under it", async () => {
    await render(Host);
    await realUser.click(trigger());
    await settle();
    const t = trigger().getBoundingClientRect();
    const l = listbox()!.getBoundingClientRect();
    expect(l.width).toBeGreaterThanOrEqual(t.width);
    expect(Math.round(l.left)).toBe(Math.round(t.left));
    expect(l.top).toBeGreaterThan(t.bottom);
    expect(l.top - t.bottom).toBeLessThan(6);
  });
});

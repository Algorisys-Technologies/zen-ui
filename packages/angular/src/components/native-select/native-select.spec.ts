import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { NativeSelect } from "./native-select";

const OPTIONS = `<option value="">Choose</option><option value="eng">Engineering</option><option value="sales">Sales</option>`;

describe("NativeSelect", () => {
  it("is ONE native <select> (combobox) with Input's class list minus the width, and the chevron as a background", async () => {
    await render(`<select zenNativeSelect aria-label="Dept">${OPTIONS}</select>`, { imports: [NativeSelect] });
    const select = screen.getByRole("combobox", { name: "Dept" });
    expect(select.tagName).toBe("SELECT");
    expect(select.parentElement!.tagName).toBe("DIV"); // no wrapper of its own
    expect(select).toHaveClass("zen-h-zen-control", "zen-rounded-zen-md", "zen-appearance-none", "zen-pe-9");
    expect(select).not.toHaveClass("zen-w-full");
    expect(select.style.backgroundImage).toContain("data:image/svg+xml");
    expect(select.style.backgroundRepeat).toBe("no-repeat");
    expect(select.style.backgroundSize).toBe("1rem");
    expect(getComputedStyle(select).appearance).toBe("none");
  });

  it("class merges last; a caller's style overrides the chevron's", async () => {
    await render(`<select zenNativeSelect aria-label="x" class="zen-w-32 zen-h-12" style="background-size: 2rem">${OPTIONS}</select>`, {
      imports: [NativeSelect],
    });
    const select = screen.getByRole("combobox");
    expect(select).toHaveClass("zen-w-32", "zen-h-12");
    expect(select).not.toHaveClass("zen-h-zen-control");
    expect(select.style.backgroundSize).toBe("2rem");
    expect(select.style.backgroundImage).toContain("data:image/svg+xml");
  });

  it("defaultValue selects an option — including options rendered by @for — and submits natively", async () => {
    @Component({
      imports: [NativeSelect],
      template: `<form><select zenNativeSelect name="dept_id" aria-label="Dept" defaultValue="sales">
        <option value="">Choose</option>
        @for (o of opts; track o) { <option [value]="o">{{ o }}</option> }
      </select></form>`,
    })
    class Host {
      opts = ["eng", "sales", "ops"];
    }
    const { container } = await render(Host);
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    await vi.waitFor(() => expect(select.value).toBe("sales"));
    const fd = () => new FormData(container.querySelector("form")!).get("dept_id");
    expect(fd()).toBe("sales");
    await userEvent.selectOptions(select, "ops");
    expect(fd()).toBe("ops");
  });

  it("disabled is the platform's", async () => {
    await render(`<select zenNativeSelect aria-label="x" disabled>${OPTIONS}</select>`, { imports: [NativeSelect] });
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("reactive forms and ngModel: value in, value out, disable; defaultValue does not fight the form", async () => {
    const control = new FormControl("eng", { nonNullable: true });
    @Component({
      imports: [NativeSelect, ReactiveFormsModule, FormsModule],
      template: `<select zenNativeSelect aria-label="r" defaultValue="sales" [formControl]="control"><option value="">Choose</option><option value="eng">Engineering</option><option value="sales">Sales</option></select>
        <select zenNativeSelect aria-label="m" [(ngModel)]="m"><option value="">Choose</option><option value="eng">Engineering</option><option value="sales">Sales</option></select><output>{{ m() }}</output>`,
    })
    class Host {
      control = control;
      m = signal("");
    }
    await render(Host);
    const r = screen.getByRole("combobox", { name: "r" }) as HTMLSelectElement;
    expect(r.value).toBe("eng");
    await userEvent.selectOptions(r, "sales");
    expect(control.value).toBe("sales");
    control.setValue("");
    await vi.waitFor(() => expect(r.value).toBe(""));
    control.disable();
    await vi.waitFor(() => expect(r).toBeDisabled());
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "m" }), "eng");
    expect(screen.getByRole("status")).toHaveTextContent("eng");
  });

  it("signal forms: [formField] round-trips; defaultValue does not fight the field", async () => {
    @Component({
      imports: [NativeSelect, FormField],
      template: `<select zenNativeSelect aria-label="Dept" defaultValue="eng" [formField]="f.dept"><option value="">Choose</option><option value="eng">Engineering</option><option value="sales">Sales</option></select>`,
    })
    class Host {
      model = signal({ dept: "sales" });
      f = form(this.model, (p) => required(p.dept));
    }
    const { fixture } = await render(Host);
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    await vi.waitFor(() => expect(select.value).toBe("sales"));
    await userEvent.selectOptions(select, "eng");
    expect(fixture.componentInstance.model().dept).toBe("eng");
    await userEvent.selectOptions(select, "");
    expect(fixture.componentInstance.f.dept().invalid()).toBe(true);
  });
});

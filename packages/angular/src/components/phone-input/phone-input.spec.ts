import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { PhoneInput, type PhoneValue } from "./phone-input";
import { COUNTRY_CODES } from "./phone-input.constants";

const THREE = [
  { dialCode: "+91", name: "India" },
  { dialCode: "+1", name: "United States" },
  { dialCode: "+44", name: "United Kingdom" },
];

describe("PhoneInput", () => {
  it("composes the Select (country) with a tel input (number), side by side", async () => {
    const { container } = await render(`<zen-phone-input class="x" />`, { imports: [PhoneInput] });
    const host = container.querySelector("zen-phone-input")!;
    expect(host).toHaveClass("zen-flex", "zen-items-stretch", "zen-gap-2", "x");
    expect(host.querySelector("zen-select")).not.toBeNull();
    const tel = screen.getByPlaceholderText("Phone number");
    expect(tel).toHaveAttribute("type", "tel");
    expect(tel).toHaveAttribute("inputmode", "numeric");
    expect(tel).toHaveClass("zen-h-zen-control");
    // React's 120px country column beside a w-full number field, both shrinking.
    const trigger = screen.getByRole("combobox").getBoundingClientRect();
    expect(tel.getBoundingClientRect().left - trigger.right).toBe(8);
  });

  it("[(value)]: choosing a country and typing a number both emit the whole value", async () => {
    const seen: (PhoneValue | null)[] = [];
    @Component({
      imports: [PhoneInput],
      template: `<zen-phone-input [countries]="countries" [(value)]="phone" (valueChange)="seen.push($event)" />`,
    })
    class Host {
      countries = THREE;
      phone = signal<PhoneValue | null>({ country: "+91", number: "" });
      seen = seen;
    }
    const { fixture } = await render(Host);
    expect(screen.getByRole("combobox")).toHaveTextContent("+91 — India");
    await realUser.click(screen.getByRole("combobox"));
    await realUser.click(await screen.findByRole("option", { name: "+44 — United Kingdom" }));
    expect(fixture.componentInstance.phone()).toEqual({ country: "+44", number: "" });
    await userEvent.type(screen.getByPlaceholderText("Phone number"), "20");
    expect(fixture.componentInstance.phone()).toEqual({ country: "+44", number: "20" });
    expect(seen.at(-1)).toEqual({ country: "+44", number: "20" });
  });

  it("keeps only digits, spaces and hyphens in the number", async () => {
    const { fixture } = await render(`<zen-phone-input [(value)]="v" />`, {
      imports: [PhoneInput],
      componentProperties: { v: signal<PhoneValue | null>(null) },
    });
    const tel = screen.getByPlaceholderText("Phone number");
    await userEvent.type(tel, "98a7-6 5x");
    expect(tel).toHaveValue("987-6 5");
    expect((fixture.componentInstance as unknown as { v: () => PhoneValue }).v().number).toBe("987-6 5");
  });

  it("the default list shows every country with ONE plus on its dial code, and starts on the first", async () => {
    await render(`<zen-phone-input />`, { imports: [PhoneInput] });
    const first = Object.keys(COUNTRY_CODES)[0]!;
    expect(screen.getByRole("combobox")).toHaveTextContent(`${COUNTRY_CODES[first]} — Afghanistan`);
    await realUser.click(screen.getByRole("combobox"));
    const options = await screen.findAllByRole("option");
    expect(options.length).toBe(197);
    expect(options.every((o) => /^\+\d/.test(o.textContent!.trim()))).toBe(true);
    expect(screen.getByRole("option", { name: "+91 — India" })).toBeInTheDocument();
  });

  it("countries that share a dial code each keep their own row", async () => {
    const warn = vi.spyOn(console, "warn");
    await render(`<zen-phone-input [countries]="c" />`, {
      imports: [PhoneInput],
      componentProperties: { c: [{ dialCode: "+1", name: "United States" }, { dialCode: "+1", name: "Canada" }] },
    });
    await realUser.click(screen.getByRole("combobox"));
    expect((await screen.findAllByRole("option")).map((o) => o.textContent!.trim())).toEqual(["+1 — United States", "+1 — Canada"]);
    expect(warn.mock.calls.flat().join(" ")).not.toMatch(/NG0955|duplicated keys/);
    warn.mockRestore();
  });

  it("defaultValue seeds without emitting; clearing the seeded number emits once", async () => {
    const seen: (PhoneValue | null)[] = [];
    await render(`<zen-phone-input [countries]="c" [defaultValue]="{ country: '+1', number: '5' }" (valueChange)="seen.push($event)" />`, {
      imports: [PhoneInput],
      componentProperties: { c: THREE, seen },
    });
    const tel = screen.getByPlaceholderText("Phone number");
    expect(tel).toHaveValue("5");
    expect(screen.getByRole("combobox")).toHaveTextContent("+1 — United States");
    expect(seen).toEqual([]);
    await userEvent.clear(tel);
    expect(seen).toEqual([{ country: "+1", number: "" }]);
  });

  it("disabled applies to both children; name lands on the number", async () => {
    await render(`<zen-phone-input disabled name="phone" placeholder="Mobile" />`, { imports: [PhoneInput] });
    expect(screen.getByRole("combobox")).toBeDisabled();
    const tel = screen.getByPlaceholderText("Mobile");
    expect(tel).toBeDisabled();
    expect(tel).toHaveAttribute("name", "phone");
  });

  it("reactive forms: value in, value out, touched, disable", async () => {
    const control = new FormControl<PhoneValue | null>({ country: "+44", number: "1" });
    await render(`<zen-phone-input [countries]="c" [formControl]="control" />`, {
      imports: [PhoneInput, ReactiveFormsModule],
      componentProperties: { c: THREE, control },
    });
    const tel = screen.getByPlaceholderText("Phone number");
    expect(tel).toHaveValue("1");
    await userEvent.type(tel, "2");
    expect(control.value).toEqual({ country: "+44", number: "12" });
    tel.blur();
    expect(control.touched).toBe(true);
    control.setValue({ country: "+91", number: "9" });
    await vi.waitFor(() => expect(tel).toHaveValue("9"));
    expect(screen.getByRole("combobox")).toHaveTextContent("+91 — India");
    control.disable();
    await vi.waitFor(() => expect(screen.getByRole("combobox")).toBeDisabled());
    expect(tel).toBeDisabled();
  });

  it("signal forms: [formField] round-trips", async () => {
    @Component({
      imports: [PhoneInput, FormField],
      template: `<zen-phone-input [countries]="c" [formField]="f.phone" />`,
    })
    class Host {
      c = THREE;
      model = signal<{ phone: PhoneValue | null }>({ phone: { country: "+1", number: "" } });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    await userEvent.type(screen.getByPlaceholderText("Phone number"), "55");
    expect(fixture.componentInstance.model().phone).toEqual({ country: "+1", number: "55" });
  });

  it("focus() focuses the number field (React's forwarded ref)", async () => {
    const { fixture } = await render(`<zen-phone-input #p /><button (click)="p.focus()">go</button>`, { imports: [PhoneInput] });
    fixture.detectChanges();
    await userEvent.click(screen.getByRole("button", { name: "go" }));
    expect(screen.getByPlaceholderText("Phone number")).toHaveFocus();
  });
});

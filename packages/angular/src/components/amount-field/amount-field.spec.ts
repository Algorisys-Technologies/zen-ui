import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { AmountField, QuantityField } from "./amount-field";

const box = () => screen.getByRole("textbox") as HTMLInputElement;
const out = () => screen.getByRole("status").textContent;

@Component({
  imports: [AmountField],
  template: `<zen-amount-field aria-label="Rate" locale="en-IN" currency="INR" [(value)]="v" (invalidInput)="bad.set($event)" />
    <output>{{ v() ?? 'null' }}</output><button>out</button>`,
})
class AmountHost {
  v = signal<number | null>(125000);
  bad = signal("");
}

describe("AmountField", () => {
  it("formatted at rest, raw on focus (selected), formatted again on blur", async () => {
    await render(AmountHost);
    expect(box()).toHaveValue("1,25,000.00");
    await realUser.click(box());
    await vi.waitFor(() => expect(box()).toHaveValue("125000"));
    expect(box().selectionStart).toBe(0);
    expect(box().selectionEnd).toBe(6);
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(box()).toHaveValue("1,25,000.00");
  });

  it("reads clerk shorthand: 2.5L, 1.2Cr, 15k, 1,25,000", async () => {
    await render(AmountHost);
    for (const [typed, want] of [
      ["2.5L", "250000"],
      ["1.2Cr", "12000000"],
      ["15k", "15000"],
      ["1,25,000", "125000"],
    ] as const) {
      await userEvent.clear(box());
      await userEvent.type(box(), `${typed}{Enter}`);
      expect(out()).toBe(want);
    }
  });

  it("rounds to the currency's precision, half away from zero (1.005 → 1.01)", async () => {
    await render(AmountHost);
    await userEvent.clear(box());
    await userEvent.type(box(), "1.005");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(out()).toBe("1.01");
    expect(box()).toHaveValue("1.01");
  });

  it("text that is not a number is kept, marked invalid and reported; value unchanged", async () => {
    const { fixture } = await render(AmountHost);
    await userEvent.clear(box());
    await userEvent.type(box(), "12abc");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(box()).toHaveValue("12abc");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(fixture.componentInstance.bad()).toBe("12abc");
    expect(out()).toBe("125000");
    expect(document.querySelector("zen-amount-field")).toHaveClass("zen-border-zen-error");
  });

  it("a negative amount is rejected unless allowNegative", async () => {
    await render(AmountHost);
    await userEvent.clear(box());
    await userEvent.type(box(), "-5{Enter}");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(out()).toBe("125000");
  });

  it("Esc undoes the typing back to the raw value", async () => {
    await render(AmountHost);
    // Focus without a pointer: a click's mouseup places the caret after the
    // focus handler has selected, in React as here.
    box().focus();
    await vi.waitFor(() => expect(box()).toHaveValue("125000"));
    await realUser.keyboard("9");
    await vi.waitFor(() => expect(box()).toHaveValue("9"));
    await realUser.keyboard("{Escape}");
    await vi.waitFor(() => expect(box()).toHaveValue("125000"));
    expect(out()).toBe("125000");
  });

  it("emptying sets null; a value set from outside clears a stale invalid mark", async () => {
    const { fixture } = await render(AmountHost);
    await userEvent.clear(box());
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(out()).toBe("null");
    expect(box()).toHaveValue("");
    await userEvent.type(box(), "zz");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(box()).toHaveAttribute("aria-invalid", "true");
    fixture.componentInstance.v.set(42);
    await vi.waitFor(() => expect(box()).toHaveValue("42.00"));
    expect(box()).not.toHaveAttribute("aria-invalid");
  });

  it("currency symbol where the locale puts it, hint for assistive tech", async () => {
    await render(
      `<zen-amount-field aria-label="a" locale="en-IN" currency="INR" [defaultValue]="5" />
       <zen-amount-field aria-label="b" locale="de-DE" currency="EUR" [defaultValue]="5" />`,
      { imports: [AmountField] },
    );
    const [inr, eur] = Array.from(document.querySelectorAll("zen-amount-field"));
    const kids = (h: Element) => Array.from(h.children).map((c) => (c.tagName === "INPUT" ? "INPUT" : c.textContent!.trim()));
    expect(kids(inr!)[0]).toBe("₹");
    expect(kids(inr!)[1]).toBe("INPUT");
    expect(kids(eur!)[0]).toBe("INPUT");
    expect(kids(eur!)[1]).toBe("€");
    expect(screen.getByRole("textbox", { name: "a" })).toHaveAccessibleDescription(
      "Amount in Indian Rupee. You can type 2.5L for 2,50,000, 1.2Cr, or 15k.",
    );
    expect(screen.getByRole("textbox", { name: "b" })).toHaveValue("5,00");
  });

  it("currency precision: JPY 0 places, KWD 3", async () => {
    await render(
      `<zen-amount-field aria-label="y" locale="ja-JP" currency="JPY" [defaultValue]="125000.4" />
       <zen-amount-field aria-label="k" locale="en-US" currency="KWD" [defaultValue]="12.3456" />`,
      { imports: [AmountField] },
    );
    expect(screen.getByRole("textbox", { name: "y" })).toHaveValue("125,000");
    expect(screen.getByRole("textbox", { name: "k" })).toHaveValue("12.346");
  });

  it("takes locale and currency from the LocaleProvider", async () => {
    await render(
      `<zen-locale-provider locale="en-IN" currency="INR"><zen-amount-field aria-label="a" [defaultValue]="250000" /></zen-locale-provider>`,
      { imports: [AmountField, LocaleProvider] },
    );
    expect(box()).toHaveValue("2,50,000.00");
    expect(document.querySelector("zen-amount-field")!.textContent).toContain("₹");
  });

  it("id lands on the input for <label for>; width, class and inputs land where React puts them", async () => {
    const { container } = await render(
      `<label for="r">Rate</label><zen-amount-field id="r" name="rate" placeholder="0" width="200px" class="zen-mt-2" readOnly />`,
      { imports: [AmountField] },
    );
    const input = screen.getByLabelText("Rate");
    expect(input).toBe(box());
    expect(input).toHaveAttribute("name", "rate");
    expect(input).toHaveAttribute("placeholder", "0");
    expect(input).toHaveAttribute("readonly");
    expect(input).toHaveAttribute("inputmode", "decimal");
    expect(input).toHaveAttribute("autocomplete", "off");
    const host = container.querySelector("zen-amount-field") as HTMLElement;
    expect(host.style.width).toBe("200px");
    expect(host).toHaveClass("zen-mt-2");
    expect(host).not.toHaveAttribute("id");
    expect(host).not.toHaveAttribute("name");
  });

  it("min / max are enforced as invalid, not clamped", async () => {
    await render(`<zen-amount-field aria-label="a" [max]="100" [defaultValue]="5" />`, { imports: [AmountField] });
    await userEvent.clear(box());
    await userEvent.type(box(), "101{Enter}");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(box()).toHaveValue("101");
  });

  it("reactive forms round-trip and disable", async () => {
    const control = new FormControl<number | null>(10);
    await render(`<zen-amount-field aria-label="a" locale="en-US" [formControl]="control" /><button>out</button>`, {
      imports: [AmountField, ReactiveFormsModule],
      componentProperties: { control },
    });
    expect(box()).toHaveValue("10.00");
    await userEvent.clear(box());
    await userEvent.type(box(), "2k");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(control.value).toBe(2000);
    expect(control.touched).toBe(true);
    control.setValue(7);
    await vi.waitFor(() => expect(box()).toHaveValue("7.00"));
    control.disable();
    await vi.waitFor(() => expect(box()).toBeDisabled());
  });

  it("signal forms: [formField] round-trips and touches", async () => {
    @Component({
      imports: [AmountField, FormField],
      template: `<zen-amount-field aria-label="a" locale="en-US" [formField]="f.amt" /><output>{{ model().amt }}</output><button>out</button>`,
    })
    class Host {
      model = signal<{ amt: number | null }>({ amt: 3 });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    expect(box()).toHaveValue("3.00");
    await userEvent.clear(box());
    await userEvent.type(box(), "4.5");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(out()).toBe("4.5");
    expect(fixture.componentInstance.f.amt().touched()).toBe(true);
  });
});

describe("QuantityField", () => {
  it("unit after the number, precision 0 by default, hint names the unit", async () => {
    await render(`<zen-quantity-field aria-label="q" locale="en-US" unit="Nos" [defaultValue]="1250.6" />`, {
      imports: [QuantityField],
    });
    expect(box()).toHaveValue("1,251");
    const host = document.querySelector("zen-quantity-field")!;
    expect(host.children[1]!.textContent).toBe("Nos");
    expect(box()).toHaveAccessibleDescription("Quantity in Nos. You can type 2.5k for 2,500.");
  });

  it("precision 3 (Kg); raw while editing", async () => {
    @Component({
      imports: [QuantityField],
      template: `<zen-quantity-field aria-label="q" locale="en-US" unit="Kg" [precision]="3" [(value)]="v" /><output>{{ v() }}</output><button>out</button>`,
    })
    class Host {
      v = signal<number | null>(1250.5);
    }
    await render(Host);
    expect(box()).toHaveValue("1,250.500");
    await realUser.click(box());
    await vi.waitFor(() => expect(box()).toHaveValue("1250.5"));
    await userEvent.clear(box());
    await userEvent.type(box(), "2.5k");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(out()).toBe("2500");
    expect(box()).toHaveValue("2,500.000");
  });
});

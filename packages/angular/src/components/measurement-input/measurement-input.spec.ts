import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { MeasurementInput } from "./measurement-input";

const bore = { nominal: 10, lower: 9.9, upper: 10.1, warnLower: 9.95, warnUpper: 10.05 };
const box = () => screen.getByRole("textbox") as HTMLInputElement;
const verdict = () => document.getElementById(box().getAttribute("aria-describedby")!.split(" ")[1]!)!;
const marker = () => document.querySelector<HTMLElement>("[data-part=marker]");
const live = () => document.querySelector("[aria-live=polite]")!;

const retype = async (text: string) => {
  await realUser.clear(box());
  if (text) await realUser.type(box(), text);
};

describe("MeasurementInput", () => {
  it("a labelled field described by the spec and the verdict; the spec in words with the unit", async () => {
    await render(`<zen-measurement-input label="Bore diameter" unit="mm" [spec]="spec" />`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore },
    });
    expect(screen.getByLabelText("Bore diameter")).toBe(box());
    expect(box()).toHaveAttribute("inputmode", "decimal");
    const [specId] = box().getAttribute("aria-describedby")!.split(" ");
    expect(document.getElementById(specId!)).toHaveTextContent("10.00 ± 0.10 mm");
    expect(verdict().textContent!.trim()).toBe("");
    expect(marker()).toBeNull();
  });

  it("judges as it is typed: pass, warn, fail, and a typo pinned off the scale", async () => {
    await render(`<zen-measurement-input label="Bore" unit="mm" [spec]="spec" />`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore },
    });
    await retype("10.02");
    expect(verdict()).toHaveTextContent("Within tolerance");
    expect(box()).toHaveClass("zen-border-zen-success");
    expect(marker()).toHaveClass("zen-bg-zen-foreground");
    // lo 9.85, hi 10.15: 10.02 sits at 56.67%.
    expect(parseFloat(marker()!.style.insetInlineStart)).toBeCloseTo(56.667, 2);

    await retype("10.07");
    expect(verdict()).toHaveTextContent("Near the upper limit");
    expect(verdict()).toHaveClass("zen-text-zen-warning-soft-fg");
    expect(box()).not.toHaveAttribute("aria-invalid");

    await retype("10.12");
    expect(verdict()).toHaveTextContent("Above the upper limit");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(marker()).toHaveClass("zen-bg-zen-error");

    await retype("1000");
    expect(verdict()).toHaveTextContent("Above the upper limit (off the scale)");
    expect(marker()).toHaveAttribute("data-off-scale", "");
    expect(marker()!.style.insetInlineStart).toBe("100%");

    await retype("9.92");
    expect(verdict()).toHaveTextContent("Near the lower limit");
  });

  it("the scale draws the tolerance and warning bands and the nominal from the limits", async () => {
    const { container } = await render(`<zen-measurement-input label="Bore" [spec]="spec" />`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore },
    });
    const track = container.querySelector("[aria-hidden=true].zen-h-3")!;
    const [tol, warn, nominal] = [...track.children] as HTMLElement[];
    expect(parseFloat(tol.style.insetInlineStart)).toBeCloseTo(16.667, 2);
    expect(parseFloat(tol.style.width)).toBeCloseTo(66.667, 2);
    expect(parseFloat(warn.style.insetInlineStart)).toBeCloseTo(33.333, 2);
    expect(parseFloat(warn.style.width)).toBeCloseTo(33.333, 2);
    expect(parseFloat(nominal.style.insetInlineStart)).toBeCloseTo(50, 2);
  });

  it("text that is not a number says so and does not emit", async () => {
    const change = vi.fn();
    await render(`<zen-measurement-input label="Bore" [spec]="spec" (change)="change($event)" />`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore, change },
    });
    await realUser.type(box(), "1x");
    expect(verdict()).toHaveTextContent("Not a number");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(change.mock.calls.map((c) => c[0].value)).toEqual([1]);
  });

  it("(change) gets { value, judgement } per valid edit; the inner input's native change never reaches it", async () => {
    const change = vi.fn();
    await render(`<zen-measurement-input label="Bore" [spec]="spec" (change)="change($event)" />`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore, change },
    });
    await realUser.type(box(), "10.2");
    expect(change.mock.calls.map((c) => c[0].value)).toEqual([1, 10, 10, 10.2]);
    expect(change.mock.lastCall![0].judgement).toEqual({ verdict: "fail", side: "high", deviation: expect.closeTo(0.2, 9) });
    box().dispatchEvent(new Event("change", { bubbles: true }));
    expect(change.mock.calls.every((c) => !(c[0] instanceof Event))).toBe(true);
    await realUser.clear(box());
    expect(change.mock.lastCall![0]).toEqual({ value: null, judgement: { verdict: null, side: null, deviation: null } });
  });

  it("announces on Enter, and on leaving only when the text changed", async () => {
    await render(`<zen-measurement-input label="Bore" unit="mm" [spec]="spec" /><button>out</button>`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore },
    });
    await realUser.type(box(), "10.07");
    expect(live().textContent).toBe("");
    await realUser.keyboard("{Enter}");
    expect(live()).toHaveTextContent("Bore: 10.07 mm, Near the upper limit");
    await realUser.click(screen.getByRole("button", { name: "out" }));
    // Unchanged since Enter: nothing new.
    expect(live()).toHaveTextContent("Bore: 10.07 mm, Near the upper limit");
    await realUser.click(box());
    await realUser.keyboard("{End}{Backspace}");
    await realUser.click(screen.getByRole("button", { name: "out" }));
    expect(live()).toHaveTextContent("Bore: 10.00 mm, Within tolerance");
    await realUser.click(box());
    await realUser.keyboard("{End}q");
    await realUser.click(screen.getByRole("button", { name: "out" }));
    expect(live()).toHaveTextContent("Bore: Not a number");
  });

  it("visiting the field without changing it announces nothing", async () => {
    await render(`<zen-measurement-input label="Bore" [spec]="spec" [defaultValue]="10.02" /><button>out</button>`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore },
    });
    await realUser.click(box());
    await realUser.click(screen.getByRole("button", { name: "out" }));
    expect(live().textContent).toBe("");
  });

  it("defaultValue seeds the text without emitting; clearing it emits null once", async () => {
    const valueChange = vi.fn();
    await render(`<zen-measurement-input label="Bore" [spec]="spec" [defaultValue]="10.02" (valueChange)="valueChange($event)" />`, {
      imports: [MeasurementInput],
      componentProperties: { spec: bore, valueChange },
    });
    expect(box()).toHaveValue("10.02");
    expect(verdict()).toHaveTextContent("Within tolerance");
    expect(valueChange).not.toHaveBeenCalled();
    await realUser.clear(box());
    expect(valueChange).toHaveBeenCalledTimes(1);
    expect(valueChange).toHaveBeenCalledWith(null);
  });

  it("a reading keeps its own decimals; a value from outside rewrites the field unless it is the number typed", async () => {
    @Component({
      imports: [MeasurementInput],
      template: `<zen-measurement-input label="Burr" [spec]="spec" [(value)]="v" />`,
    })
    class Host {
      spec = { upper: 0.2, nominal: 0 };
      v = signal<number | null>(0.05);
    }
    const { fixture } = await render(Host);
    // 0.05 against a 1-decimal spec must not display as 0.1.
    expect(box()).toHaveValue("0.05");
    await realUser.clear(box());
    await realUser.type(box(), "0.10");
    expect(fixture.componentInstance.v()).toBe(0.1);
    expect(box()).toHaveValue("0.10");
    fixture.componentInstance.v.set(0.3);
    await vi.waitFor(() => expect(box()).toHaveValue("0.3"));
    expect(verdict()).toHaveTextContent("Above the upper limit");
    fixture.componentInstance.v.set(null);
    await vi.waitFor(() => expect(box()).toHaveValue(""));
  });

  it("one-sided: a minimum alone", async () => {
    await render(`<zen-measurement-input label="Bolt torque" unit="Nm" [spec]="{ lower: 40 }" [defaultValue]="38" />`, {
      imports: [MeasurementInput],
    });
    expect(screen.getByText("At least 40 Nm")).toBeInTheDocument();
    expect(verdict()).toHaveTextContent("Below the lower limit");
    expect(marker()).not.toBeNull();
  });

  it("reads and writes decimals in the provider's locale", async () => {
    const change = vi.fn();
    await render(
      `<zen-locale-provider locale="de-DE"><zen-measurement-input label="Bohrung" unit="mm" [spec]="spec" (change)="change($event)" /></zen-locale-provider>`,
      { imports: [MeasurementInput, LocaleProvider], componentProperties: { spec: bore, change } },
    );
    expect(screen.getByText("10,00 ± 0,10 mm")).toBeInTheDocument();
    await realUser.type(box(), "10,07");
    expect(change.mock.lastCall![0].value).toBe(10.07);
    expect(verdict()).toHaveTextContent("Near the upper limit");
  });

  it("reactive forms: value, touched, disabled", async () => {
    const control = new FormControl<number | null>(10);
    await render(`<zen-measurement-input label="Bore" [spec]="spec" [formControl]="control" /><button>out</button>`, {
      imports: [MeasurementInput, ReactiveFormsModule],
      componentProperties: { spec: bore, control },
    });
    expect(box()).toHaveValue("10.00");
    await retype("9.97");
    expect(control.value).toBe(9.97);
    await realUser.click(screen.getByRole("button", { name: "out" }));
    expect(control.touched).toBe(true);
    control.setValue(10.1);
    await vi.waitFor(() => expect(box()).toHaveValue("10.10"));
    control.disable();
    await vi.waitFor(() => expect(box()).toBeDisabled());
  });

  it("signal forms: [formField] round-trips", async () => {
    @Component({
      imports: [MeasurementInput, FormField],
      template: `<zen-measurement-input label="Bore" [spec]="spec" [formField]="f.bore" /><output>{{ model().bore }}</output>`,
    })
    class Host {
      spec = bore;
      model = signal<{ bore: number | null }>({ bore: null });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    await realUser.type(box(), "10.04");
    expect(screen.getByRole("status").textContent).toBe("10.04");
    fixture.componentInstance.model.set({ bore: 9.8 });
    await vi.waitFor(() => expect(box()).toHaveValue("9.80"));
  });
});

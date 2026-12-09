import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { NumberField } from "./number-field";

const box = () => screen.getByRole("spinbutton") as HTMLInputElement;
const dec = () => screen.getByRole("button", { name: "Decrement" });
const inc = () => screen.getByRole("button", { name: "Increment" });

describe("NumberField", () => {
  it("renders React's DOM: − button, native number input (spinbutton), + button", async () => {
    const { container } = await render(`<zen-number-field aria-label="Qty" [min]="0" [max]="10" />`, { imports: [NumberField] });
    const host = container.querySelector("zen-number-field")!;
    const kids = Array.from(host.children).map((e) => e.tagName);
    expect(kids).toEqual(["BUTTON", "INPUT", "BUTTON"]);
    expect(box()).toHaveAttribute("type", "number");
    expect(box()).toHaveAttribute("inputmode", "decimal");
    expect(box()).toHaveAttribute("min", "0");
    expect(box()).toHaveAttribute("max", "10");
    expect(box()).toHaveAttribute("step", "1");
    expect(box()).toHaveAccessibleName("Qty");
    expect(host).not.toHaveAttribute("aria-label");
    expect(dec()).toHaveAttribute("type", "button");
    expect(host).toHaveClass("zen-inline-flex");
  });

  it("steppers step and clamp; buttons disable at the bounds", async () => {
    const changed = vi.fn();
    await render(`<zen-number-field aria-label="n" [defaultValue]="9" [min]="0" [max]="10" (valueChange)="changed($event)" />`, {
      imports: [NumberField],
      componentProperties: { changed },
    });
    expect(box()).toHaveValue(9);
    expect(changed).not.toHaveBeenCalled();
    await userEvent.click(inc());
    expect(box()).toHaveValue(10);
    expect(changed).toHaveBeenLastCalledWith(10);
    expect(inc()).toBeDisabled();
    expect(dec()).toBeEnabled();
    await userEvent.click(dec());
    expect(box()).toHaveValue(9);
  });

  it("an empty field steps from min (or 0)", async () => {
    await render(`<zen-number-field aria-label="n" [min]="3" />`, { imports: [NumberField] });
    expect(box()).toHaveValue(null);
    await userEvent.click(inc());
    expect(box()).toHaveValue(4);
  });

  it("decimal step does not drift (0.1 + 0.2 is 0.3)", async () => {
    @Component({
      imports: [NumberField],
      template: `<zen-number-field aria-label="n" [(value)]="v" [step]="0.1" /><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal<number | null>(0.1);
    }
    await render(Host);
    await userEvent.click(inc());
    await userEvent.click(inc());
    expect(screen.getByRole("status").textContent).toBe("0.3");
    expect(box().value).toBe("0.3");
    for (let i = 0; i < 3; i++) await userEvent.click(dec());
    expect(screen.getByRole("status").textContent).toBe("0");
  });

  it("typing does not clamp per keystroke; out-of-range text is clamped on blur", async () => {
    @Component({
      imports: [NumberField],
      template: `<zen-number-field aria-label="n" [(value)]="v" [min]="70" [max]="100" /><output>{{ v() }}</output><button>out</button>`,
    })
    class Host {
      v = signal<number | null>(80);
    }
    await render(Host);
    await userEvent.clear(box());
    expect(screen.getByRole("status").textContent).toBe("");
    await userEvent.type(box(), "1");
    expect(box().value).toBe("1");
    expect(screen.getByRole("status").textContent).toBe("");
    await userEvent.type(box(), "8");
    expect(box().value).toBe("18");
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(box()).toHaveValue(70);
    expect(screen.getByRole("status").textContent).toBe("70");
  });

  it("Enter commits (clamps) before the caller's keydown handler runs", async () => {
    let seen: number | null = null;
    @Component({
      imports: [NumberField],
      template: `<zen-number-field aria-label="n" [(value)]="v" [max]="5" (keydown.enter)="save()" />`,
    })
    class Host {
      v = signal<number | null>(1);
      save() {
        seen = this.v();
      }
    }
    await render(Host);
    await userEvent.clear(box());
    await userEvent.type(box(), "9{Enter}");
    expect(seen).toBe(5);
    expect(box()).toHaveValue(5);
  });

  it("native ArrowUp / ArrowDown on the input step it (real keys)", async () => {
    @Component({
      imports: [NumberField],
      template: `<zen-number-field aria-label="n" [(value)]="v" [step]="0.5" [max]="2" /><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal<number | null>(1);
    }
    await render(Host);
    await realUser.click(box());
    await realUser.keyboard("{ArrowUp}");
    await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("1.5"));
    await realUser.keyboard("{ArrowUp}{ArrowUp}");
    await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("2"));
    await realUser.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("1.5"));
  });

  it("clearing reports null", async () => {
    const changed = vi.fn();
    await render(`<zen-number-field aria-label="n" [defaultValue]="4" (valueChange)="changed($event)" />`, {
      imports: [NumberField],
      componentProperties: { changed },
    });
    await userEvent.clear(box());
    expect(changed).toHaveBeenLastCalledWith(null);
  });

  it("disabled disables everything and dims the wrapper", async () => {
    const { container } = await render(`<zen-number-field aria-label="n" [defaultValue]="3" disabled />`, { imports: [NumberField] });
    expect(box()).toBeDisabled();
    expect(dec()).toBeDisabled();
    expect(inc()).toBeDisabled();
    expect(container.querySelector("zen-number-field")).toHaveClass("zen-opacity-50");
  });

  it("button labels come from the locale", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'numberField.increment': 'Erhöhen' }"><zen-number-field aria-label="n" /></zen-locale-provider>`,
      { imports: [NumberField, LocaleProvider] },
    );
    expect(screen.getByRole("button", { name: "Erhöhen" })).toBeInTheDocument();
  });

  it("<label for> names the input; class merges onto the wrapper", async () => {
    const { container } = await render(`<label for="q">Quantity</label><zen-number-field id="q" name="qty" class="zen-w-40" />`, {
      imports: [NumberField],
    });
    expect(screen.getByLabelText("Quantity")).toBe(box());
    expect(box()).toHaveAttribute("name", "qty");
    const host = container.querySelector("zen-number-field")!;
    expect(host).toHaveClass("zen-w-40");
    expect(host).not.toHaveAttribute("id");
  });

  it("reactive forms round-trip, touch and disable", async () => {
    const control = new FormControl<number | null>(2);
    await render(`<zen-number-field aria-label="n" [formControl]="control" /><button>out</button>`, {
      imports: [NumberField, ReactiveFormsModule],
      componentProperties: { control },
    });
    expect(box()).toHaveValue(2);
    await userEvent.click(inc());
    expect(control.value).toBe(3);
    await userEvent.click(box());
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(control.touched).toBe(true);
    control.setValue(7);
    await vi.waitFor(() => expect(box()).toHaveValue(7));
    control.disable();
    await vi.waitFor(() => expect(box()).toBeDisabled());
    expect(inc()).toBeDisabled();
  });

  it("signal forms: [formField] round-trips and touches", async () => {
    @Component({
      imports: [NumberField, FormField],
      template: `<zen-number-field aria-label="n" [formField]="f.qty" /><output>{{ model().qty }}</output><button>out</button>`,
    })
    class Host {
      model = signal<{ qty: number | null }>({ qty: 1 });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    expect(box()).toHaveValue(1);
    await userEvent.click(inc());
    expect(screen.getByRole("status").textContent).toBe("2");
    await userEvent.click(box());
    await userEvent.click(screen.getByRole("button", { name: "out" }));
    expect(fixture.componentInstance.f.qty().touched()).toBe(true);
    fixture.componentInstance.model.set({ qty: 9 });
    await vi.waitFor(() => expect(box()).toHaveValue(9));
  });
});

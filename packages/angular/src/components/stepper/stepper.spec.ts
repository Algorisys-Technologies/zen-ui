import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Stepper, StepperList, StepperNavigation, StepperPanel, injectStepper, type StepperStep } from "./stepper";

const imports = [Stepper, StepperList, StepperPanel, StepperNavigation];
const STEPS: StepperStep[] = [
  { value: "a", label: "Welcome" },
  { value: "b", label: "Profile", description: "Who you are" },
  { value: "c", label: "Done" },
];
const markup = (attrs = "", nav = "") => `
  <zen-stepper [steps]="steps" ${attrs}>
    <ol zenStepperList></ol>
    <zen-stepper-panel value="a"><p>Welcome screen</p><zen-stepper-navigation ${nav} /></zen-stepper-panel>
    <zen-stepper-panel value="b"><p>Profile screen</p><zen-stepper-navigation ${nav} /></zen-stepper-panel>
    <zen-stepper-panel value="c"><p>Final screen</p><zen-stepper-navigation submitLabel="Finish" ${nav} /></zen-stepper-panel>
  </zen-stepper>`;
const stepButton = (n: number) => screen.getAllByRole("listitem")[n].querySelector("button")!;

describe("Stepper", () => {
  it("an ordered list named Steps; each step's button is named with its position and status; aria-current=step", async () => {
    await render(markup(), { imports, componentProperties: { steps: STEPS } });
    const list = screen.getByRole("list", { name: "Steps" });
    expect(list.tagName).toBe("OL");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute("aria-current", "step");
    expect(items[1]).not.toHaveAttribute("aria-current");
    expect(stepButton(0)).toHaveAccessibleName("Welcome, step 1 of 3, current");
    expect(stepButton(1)).toHaveAccessibleName("Profile, step 2 of 3, pending");
    expect(screen.getByText("Who you are")).toBeInTheDocument();
    // Connectors between steps, none after the last.
    expect(items.map((li) => li.querySelectorAll(":scope > div[aria-hidden]").length)).toEqual([1, 1, 0]);
  });

  it("only the active panel's content is in the page; the panel is a tabpanel", async () => {
    await render(markup(), { imports, componentProperties: { steps: STEPS } });
    expect(screen.getByText("Welcome screen")).toBeVisible();
    expect(screen.queryByText("Profile screen")).toBeNull();
    expect(screen.getByRole("tabpanel")).toHaveAttribute("data-state", "active");
  });

  it("Continue advances; Back returns; the last step's button is Submit (its label) and calls onSubmit", async () => {
    const changed = vi.fn();
    const submit = vi.fn();
    await render(markup(`(valueChange)="changed($event)"`, `[onSubmit]="submit"`), {
      imports,
      componentProperties: { steps: STEPS, changed, submit },
    });
    // Back is hidden on the first step by default.
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "Continue" }));
    expect(changed).toHaveBeenLastCalledWith("b");
    expect(screen.getByText("Profile screen")).toBeVisible();
    expect(stepButton(0)).toHaveAccessibleName("Welcome, step 1 of 3, completed");
    // A completed step's indicator is a check mark.
    expect(stepButton(0).querySelector("svg polyline")).not.toBeNull();
    await realUser.click(screen.getByRole("button", { name: "Back" }));
    expect(changed).toHaveBeenLastCalledWith("a");
    await realUser.click(screen.getByRole("button", { name: "Continue" }));
    await realUser.click(screen.getByRole("button", { name: "Continue" }));
    expect(changed).toHaveBeenLastCalledWith("c");
    await realUser.click(screen.getByRole("button", { name: "Finish" }));
    expect(submit).toHaveBeenCalledTimes(1);
    // a→b, b→a, a→b, b→c — Submit on the last step moves nowhere.
    expect(changed).toHaveBeenCalledTimes(4);
  });

  it("onBeforeNext returning false (or a promise of false) blocks; the button is busy meanwhile", async () => {
    let resolve!: (ok: boolean) => void;
    const before = vi.fn(() => new Promise<boolean>((r) => (resolve = r)));
    await render(markup("", `[onBeforeNext]="before"`), { imports, componentProperties: { steps: STEPS, before } });
    const next = screen.getByRole("button", { name: "Continue" });
    await realUser.click(next);
    await vi.waitFor(() => expect(next).toHaveAttribute("aria-busy", "true"));
    expect(next).toBeDisabled();
    resolve(false);
    await vi.waitFor(() => expect(next).not.toHaveAttribute("aria-busy"));
    expect(screen.getByText("Welcome screen")).toBeVisible();
    await realUser.click(next);
    resolve(true);
    await vi.waitFor(() => expect(screen.getByText("Profile screen")).toBeVisible());
    expect(before).toHaveBeenCalledTimes(2);
  });

  it("linear: a pending step's header is disabled, a completed one goes back", async () => {
    await render(markup(`defaultValue="b"`), { imports, componentProperties: { steps: STEPS } });
    expect(screen.getByText("Profile screen")).toBeVisible();
    expect(stepButton(2)).toBeDisabled();
    expect(stepButton(0)).toBeEnabled();
    await realUser.click(stepButton(0));
    expect(screen.getByText("Welcome screen")).toBeVisible();
  });

  it("linear: goTo() from code refuses a step ahead, and goes back to a completed one", async () => {
    // The header buttons are already disabled, so only a programmatic goTo
    // (injectStepper().goTo, or a viewChild) can reach the guard.
    @Component({
      selector: "zen-test-jumper",
      template: `<button type="button" (click)="s.goTo('c')">Jump to c</button><button type="button" (click)="s.goTo('a')">Jump to a</button>`,
    })
    class Jumper {
      protected readonly s = injectStepper();
    }
    const changed = vi.fn();
    await render(
      `<zen-stepper [steps]="steps" (valueChange)="changed($event)">
        <zen-stepper-panel value="a"><zen-test-jumper /><zen-stepper-navigation /></zen-stepper-panel>
        <zen-stepper-panel value="b"><zen-test-jumper /></zen-stepper-panel>
        <zen-stepper-panel value="c"><p>Final screen</p></zen-stepper-panel>
      </zen-stepper>`,
      { imports: [...imports, Jumper], componentProperties: { steps: STEPS, changed } },
    );
    await realUser.click(screen.getByRole("button", { name: "Jump to c" }));
    expect(changed).not.toHaveBeenCalled();
    expect(screen.queryByText("Final screen")).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "Continue" }));
    expect(changed).toHaveBeenLastCalledWith("b");
    await realUser.click(screen.getByRole("button", { name: "Jump to c" }));
    expect(changed).toHaveBeenCalledTimes(1);
    await realUser.click(screen.getByRole("button", { name: "Jump to a" }));
    expect(changed).toHaveBeenLastCalledWith("a");
  });

  it("defaultValue seeds without emitting; a later move emits once", async () => {
    const changed = vi.fn();
    await render(markup(`defaultValue="b" (valueChange)="changed($event)"`), {
      imports,
      componentProperties: { steps: STEPS, changed },
    });
    expect(changed).not.toHaveBeenCalled();
    await realUser.click(stepButton(0));
    expect(changed).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith("a");
  });

  it("non-linear: any header jumps; a disabled step never does", async () => {
    const steps = [...STEPS.slice(0, 2), { value: "c", label: "Done", disabled: true }];
    await render(markup(`[linear]="false"`), { imports, componentProperties: { steps } });
    expect(stepButton(1)).toBeEnabled();
    await realUser.click(stepButton(1));
    expect(screen.getByText("Profile screen")).toBeVisible();
    expect(stepButton(2)).toBeDisabled();
  });

  it("status: 'error' overrides the derived status: named error, a '!' marker, the error colour", async () => {
    const steps: StepperStep[] = [
      { value: "a", label: "Account" },
      { value: "b", label: "Payment", status: "error" },
      { value: "c", label: "Confirmation" },
    ];
    await render(markup(`value="c" [linear]="false"`), { imports, componentProperties: { steps } });
    expect(stepButton(1)).toHaveAccessibleName("Payment, step 2 of 3, error");
    const indicator = stepButton(1).querySelector("span[aria-hidden]")!;
    expect(indicator.textContent).toBe("!");
    expect(indicator).toHaveClass("zen-bg-zen-error");
    expect(screen.getByText("Payment")).toHaveClass("zen-text-zen-error");
  });

  it("vertical: the list is a column beside the panels", async () => {
    const { container } = await render(markup(`orientation="vertical"`), { imports, componentProperties: { steps: STEPS } });
    expect(container.querySelector("zen-stepper")).toHaveClass("zen-flex", "zen-gap-6");
    expect(container.querySelector("zen-stepper")).not.toHaveClass("zen-flex-col");
    expect(screen.getByRole("list")).toHaveClass("zen-flex-col");
  });

  it("forceMount keeps an inactive panel's DOM, hidden", async () => {
    await render(
      `<zen-stepper [steps]="steps"><zen-stepper-panel value="a">A</zen-stepper-panel><zen-stepper-panel value="b" forceMount><p>Kept</p></zen-stepper-panel></zen-stepper>`,
      { imports, componentProperties: { steps: STEPS } },
    );
    const kept = screen.getByText("Kept");
    expect(kept).not.toBeVisible();
    // (its host: check:css-live reads any quoted "zen-…" string as a utility class)
    expect(kept.parentElement).toHaveAttribute("data-state", "inactive");
  });

  it("injectStepper() reads and drives the stepper from inside a panel", async () => {
    @Component({
      selector: "zen-test-caption",
      template: `<p>Step {{ s.currentIndex() + 1 }} of {{ s.steps().length }}</p><button type="button" (click)="s.goTo('a')">Start over</button>`,
    })
    class Caption {
      protected readonly s = injectStepper();
    }
    const value = signal("b");
    await render(
      `<zen-stepper [steps]="steps" [(value)]="value" [linear]="false"><zen-stepper-panel value="b"><zen-test-caption /></zen-stepper-panel></zen-stepper>`,
      { imports: [...imports, Caption], componentProperties: { steps: STEPS, value } },
    );
    expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
    await realUser.click(screen.getByRole("button", { name: "Start over" }));
    expect(value()).toBe("a");
  });
});

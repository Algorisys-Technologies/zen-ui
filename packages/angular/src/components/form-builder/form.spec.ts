import { ApplicationRef, Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl as NgFormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { FormField as SignalFormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Input } from "../input/input";
import { Select } from "../select/select";
import { Checkbox } from "../checkbox/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./form";
import {
  BoundCheckbox,
  BoundInput,
  BoundRadioGroup,
  BoundSelect,
  BoundSlider,
  BoundSwitch,
  BoundTextarea,
} from "./bound-fields";

/*
 * Wait for Angular, not for a clock: a fixed 60 ms timeout failed under a
 * loaded full run (the checkbox's aria-invalid not yet written). whenStable
 * resolves once change detection — effects included — has run.
 */
const settle = async () => {
  await TestBed.inject(ApplicationRef).whenStable();
  await new Promise((r) => requestAnimationFrame(() => r(null)));
};
const PRIMS = [Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage];
const describedBy = (el: Element) =>
  (el.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean).map((id) => document.getElementById(id));

/** A validator whose error value IS its message, as a Zod refinement's is. */
const emailRule = (c: { value: unknown }) =>
  typeof c.value === "string" && c.value !== "" && !c.value.includes("@") ? { email: "Enter a valid email" } : null;

@Component({
  imports: [ReactiveFormsModule, Input, Select, Checkbox, ...PRIMS],
  template: `
    <form zenForm [formGroup]="profile" (ngSubmit)="submitted = true">
      <zen-form-field name="email" [messages]="{ required: 'Email is required' }">
        <zen-form-item>
          <label zenFormLabel>Email</label>
          <input zenInput zenFormControl type="email" formControlName="email" />
          <p zenFormDescription>We'll never share it.</p>
          <zen-form-message />
        </zen-form-item>
      </zen-form-field>
      <zen-form-field name="plan" [messages]="{ required: 'Pick a plan' }">
        <zen-form-item>
          <label zenFormLabel>Plan</label>
          <zen-select zenFormControl placeholder="Choose" [options]="plans" formControlName="plan" />
          <zen-form-message />
        </zen-form-item>
      </zen-form-field>
      <zen-form-field name="agree">
        <zen-form-item>
          <button zenCheckbox zenFormControl formControlName="agree"></button>
          <label zenFormLabel>I agree</label>
          <zen-form-message>Required to continue</zen-form-message>
        </zen-form-item>
      </zen-form-field>
      <button type="submit">Save</button>
    </form>
  `,
})
class Compound {
  submitted = false;
  plans = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
  ];
  profile = new FormGroup({
    email: new NgFormControl("", [Validators.required, emailRule]),
    plan: new NgFormControl<string | null>(null, Validators.required),
    agree: new NgFormControl(false, Validators.requiredTrue),
  });
}

describe("Form primitives (reactive forms)", () => {
  it("label, control, description and message are wired by id", async () => {
    await render(Compound);
    const email = screen.getByRole("textbox", { name: "Email" });
    expect(email.id).toMatch(/-form-item$/);
    const [desc] = describedBy(email);
    expect(desc?.textContent).toBe("We'll never share it.");
    expect(email.getAttribute("aria-invalid")).toBe("false");
  });

  it("shows the error once touched; the validator's own text is the message", async () => {
    await render(Compound);
    const email = screen.getByRole("textbox", { name: "Email" });
    await realUser.type(email, "nope");
    expect(screen.queryByText("Enter a valid email")).toBeNull();
    email.blur();
    await settle();
    const msg = await screen.findByText("Enter a valid email", undefined, { timeout: 2000 });
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(describedBy(email).map((e) => e?.textContent)).toEqual(["We'll never share it.", "Enter a valid email"]);
    expect(msg.id).toMatch(/-form-item-message$/);
    // FormLabel turns the error colour.
    expect(screen.getByText("Email").className).toContain("zen-text-zen-error");
    await realUser.clear(email);
    await realUser.type(email, "a@b.co");
    await settle();
    await vi.waitFor(() => expect(screen.queryByText("Enter a valid email")).toBeNull(), { timeout: 2000 });
    expect(email.getAttribute("aria-invalid")).toBe("false");
  });

  it("submit marks every field touched: all messages at once, [messages] words for built-ins", async () => {
    await render(Compound);
    await realUser.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    await vi.waitFor(() => expect(screen.getByText("Email is required")).toBeTruthy(), { timeout: 2000 });
    expect(screen.getByText("Pick a plan")).toBeTruthy();
  });

  it("reset() takes the messages away with the values", async () => {
    const { fixture } = await render(Compound);
    await realUser.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    await vi.waitFor(() => expect(screen.getByText("Email is required")).toBeTruthy(), { timeout: 2000 });
    fixture.componentInstance.profile.reset();
    fixture.detectChanges();
    await settle();
    await vi.waitFor(() => expect(screen.queryByText("Email is required")).toBeNull(), { timeout: 2000 });
    expect(screen.getByRole("textbox", { name: "Email" }).getAttribute("aria-invalid")).toBe("false");
  });

  it("zenFormControl on Select lands on its trigger: label names it, invalid and described there", async () => {
    await render(Compound);
    const trigger = screen.getByRole("combobox", { name: "Plan" });
    expect(trigger.id).toMatch(/-form-item$/);
    await realUser.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    await vi.waitFor(() => expect(trigger.getAttribute("aria-invalid")).toBe("true"), { timeout: 2000 });
    expect(describedBy(trigger).map((e) => e?.textContent)).toContain("Pick a plan");
    // The <zen-select> host itself carries no id: the trigger is the control.
    expect(document.querySelector("zen-select")!.hasAttribute("id")).toBe(false);
  });

  it("zenFormControl on Checkbox: one aria-invalid (the checkbox's), and the projected fallback message", async () => {
    await render(Compound);
    const box = screen.getByRole("checkbox", { name: "I agree" });
    expect(box.id).toMatch(/-form-item$/);
    // One attribute, written by the checkbox: "false" under a FormControl, as React's.
    expect(box.getAttribute("aria-invalid")).toBe("false");
    // No error: FormMessage shows what was projected (React's children).
    expect(screen.getByText("Required to continue")).toBeTruthy();
    await realUser.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    await vi.waitFor(() => expect(box.getAttribute("aria-invalid")).toBe("true"), { timeout: 2000 });
  });

  it("FormMessage renders nothing visible with neither an error nor content", async () => {
    await render(Compound);
    const p = document.querySelector<HTMLElement>("zen-form-field[name=email] zen-form-message p, zen-form-message p")!;
    expect(p.hidden).toBe(true);
  });
});

describe("Form primitives (signal forms)", () => {
  it("submitting <form zenForm> shows untouched fields' errors, and does not navigate", async () => {
    @Component({
      imports: [SignalFormField, Input, ...PRIMS],
      template: `
        <form zenForm (submit)="submits = submits + 1">
          <zen-form-field [field]="f.name">
            <zen-form-item>
              <label zenFormLabel>Name</label>
              <input zenInput zenFormControl [formField]="f.name" />
              <zen-form-message />
            </zen-form-item>
          </zen-form-field>
          <button type="submit">Send</button>
        </form>
      `,
    })
    class Submit {
      submits = 0;
      model = signal({ name: "" });
      f = form(this.model, (p) => required(p.name, { message: "Name is required" }));
    }
    const { fixture } = await render(Submit);
    const href = location.href;
    await realUser.click(screen.getByRole("button", { name: "Send" }));
    await settle();
    await vi.waitFor(() => expect(fixture.componentInstance.submits).toBe(1), { timeout: 2000 });
    expect(location.href).toBe(href);
    expect(screen.getByText("Name is required")).toBeTruthy();
  });

  it("FormField [field] reads a signal-forms field's errors", async () => {
    @Component({
      imports: [SignalFormField, Input, ...PRIMS],
      template: `
        <zen-form-field [field]="f.name">
          <zen-form-item>
            <label zenFormLabel>Name</label>
            <input zenInput zenFormControl [formField]="f.name" />
            <zen-form-message />
          </zen-form-item>
        </zen-form-field>
      `,
    })
    class Signals {
      model = signal({ name: "" });
      f = form(this.model, (p) => required(p.name, { message: "Name is required" }));
    }
    await render(Signals);
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(screen.queryByText("Name is required")).toBeNull();
    name.focus();
    name.blur();
    await settle();
    await vi.waitFor(() => expect(screen.getByText("Name is required")).toBeTruthy(), { timeout: 2000 });
    expect(name.getAttribute("aria-invalid")).toBe("true");
  });
});

@Component({
  imports: [
    ReactiveFormsModule,
    Form,
    BoundInput,
    BoundTextarea,
    BoundSelect,
    BoundCheckbox,
    BoundSwitch,
    BoundRadioGroup,
    BoundSlider,
  ],
  template: `
    <form zenForm [formGroup]="fg" (ngSubmit)="saved = fg.getRawValue()">
      <zen-bound-input name="email" label="Email" description="We'll never share it." required
        [rules]="{ required: 'Email is required', pattern: { value: at, message: 'Enter a valid email' } }" />
      <zen-bound-textarea name="bio" label="Bio" [rules]="{ maxLength: { value: 5, message: 'Too long' } }" />
      <zen-bound-select name="plan" label="Plan" placeholder="Choose" [options]="plans" [rules]="{ required: 'Pick a plan' }" />
      <zen-bound-checkbox name="agree" label="I agree" [rules]="{ validate: mustAgree }" />
      <zen-bound-switch name="news" label="Newsletter" description="Monday summary" />
      <zen-bound-radio-group name="priority" label="Priority" [options]="priorities" orientation="horizontal" />
      <zen-bound-slider name="volume" label="Volume" />
      @if (showLocked) {
        <zen-bound-input name="locked" label="Locked" disabled />
      }
      <button type="submit">Save</button>
    </form>
  `,
})
class Bound {
  at = /@/;
  mustAgree = (v: unknown) => v === true || "You must accept the terms";
  showLocked = true;
  saved: unknown = null;
  plans = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
  ];
  priorities = [
    { value: "low", label: "Low" },
    { value: "high", label: "High" },
  ];
  fg = new FormGroup({
    email: new NgFormControl(""),
    bio: new NgFormControl(""),
    plan: new NgFormControl<string | null>(null),
    agree: new NgFormControl(false),
    news: new NgFormControl(true),
    priority: new NgFormControl("low"),
    volume: new NgFormControl([50]),
    locked: new NgFormControl("x"),
  });
}

describe("Bound* fields", () => {
  it("draw label (+ required mark), control and description, wired by id", async () => {
    await render(Bound);
    const email = screen.getByRole("textbox", { name: /Email/ });
    expect(email.id).toMatch(/^email-/);
    expect(document.querySelector(`label[for="${email.id}"] [aria-hidden="true"]`)?.textContent).toBe("*");
    // React points aria-describedby at `${id}-msg` with no element of that id; here it resolves.
    expect(describedBy(email).map((e) => e?.textContent)).toEqual(["We'll never share it."]);
  });

  it("rules become validators; messages show after submit and replace the description", async () => {
    const { fixture } = await render(Bound);
    await realUser.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    await vi.waitFor(() => expect(screen.getByText("Email is required").getAttribute("role")).toBe("alert"), { timeout: 2000 });
    expect(screen.queryByText("We'll never share it.")).toBeNull();
    expect(screen.getByText("Pick a plan")).toBeTruthy();
    expect(screen.getByText("You must accept the terms")).toBeTruthy();
    expect(fixture.componentInstance.fg.valid).toBe(false);
    const email = screen.getByRole("textbox", { name: /Email/ });
    expect(email.getAttribute("aria-invalid")).toBe("true");
    await realUser.type(email, "nope");
    await settle();
    await vi.waitFor(() => expect(screen.getByText("Enter a valid email")).toBeTruthy(), { timeout: 2000 });
  });

  it("values flow both ways through every control", async () => {
    const { fixture } = await render(Bound);
    const fg = fixture.componentInstance.fg;
    await realUser.type(screen.getByRole("textbox", { name: /Email/ }), "a@b.co");
    await realUser.type(screen.getByRole("textbox", { name: "Bio" }), "hi");
    screen.getByRole("combobox", { name: "Plan" }).focus();
    await realUser.keyboard("p");
    await realUser.click(screen.getByRole("checkbox", { name: "I agree" }));
    await realUser.click(screen.getByRole("switch", { name: "Newsletter" }));
    await realUser.click(screen.getByRole("radio", { name: "High" }));
    await settle();
    expect(fg.getRawValue()).toMatchObject({
      email: "a@b.co",
      bio: "hi",
      plan: "pro",
      agree: true,
      news: false,
      priority: "high",
      volume: [50],
    });
    fg.patchValue({ email: "x@y.z", plan: "free", agree: false, priority: "low" });
    fixture.detectChanges();
    await settle();
    await vi.waitFor(() => expect((screen.getByRole("textbox", { name: /Email/ }) as HTMLInputElement).value).toBe("x@y.z"), { timeout: 2000 });
    expect(screen.getByRole("combobox", { name: "Plan" }).textContent?.trim()).toBe("Free");
    expect(screen.getByRole("checkbox", { name: "I agree" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("radio", { name: "Low" }).getAttribute("aria-checked")).toBe("true");
  });

  it("a radio group and a slider are named by their label's id", async () => {
    await render(Bound);
    expect(screen.getByRole("radiogroup", { name: "Priority" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Volume" }).getAttribute("aria-valuenow")).toBe("50");
  });

  it("disabled is an input: the control is disabled, the form value is untouched", async () => {
    const { fixture } = await render(Bound);
    const locked = screen.getByRole("textbox", { name: "Locked" }) as HTMLInputElement;
    expect(locked.disabled).toBe(true);
    expect(fixture.componentInstance.fg.controls.locked.enabled).toBe(true);
  });

  it("rules leave the control when the field is destroyed", async () => {
    @Component({
      imports: [ReactiveFormsModule, Form, BoundInput],
      template: `
        <form zenForm [formGroup]="fg">
          @if (show()) { <zen-bound-input name="code" label="Code" [rules]="{ required: 'Needed' }" /> }
        </form>
      `,
    })
    class Toggle {
      show = signal(true);
      fg = new FormGroup({ code: new NgFormControl("") });
    }
    const { fixture } = await render(Toggle);
    const ctrl = fixture.componentInstance.fg.controls.code;
    expect(ctrl.valid).toBe(false);
    fixture.componentInstance.show.set(false);
    fixture.detectChanges();
    await settle();
    await vi.waitFor(() => expect(ctrl.valid).toBe(true), { timeout: 2000 });
  });
});

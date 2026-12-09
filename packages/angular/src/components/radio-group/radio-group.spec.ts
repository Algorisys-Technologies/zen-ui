import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { RadioGroup, RadioGroupItem } from "./radio-group";

const imports = [RadioGroup, RadioGroupItem];
const ITEMS = `
    <zen-radio-group-item value="free" aria-label="Free" />
    <zen-radio-group-item value="pro" aria-label="Pro" />
    <zen-radio-group-item value="team" aria-label="Team" />`;
const three = (attrs = "") => `<zen-radio-group aria-label="Plan" ${attrs}>${ITEMS}</zen-radio-group>`;
const radio = (name: string) => screen.getByRole("radio", { name });
const checkedName = () => screen.getAllByRole("radio").find((r) => r.getAttribute("aria-checked") === "true")?.getAttribute("aria-label");
const tabStops = () => screen.getAllByRole("radio").filter((r) => r.tabIndex === 0);

describe("RadioGroup", () => {
  it("has Radix's DOM: radiogroup of role=radio buttons with aria-checked and data-state", async () => {
    await render(three(`defaultValue="pro" required`), { imports });
    const group = screen.getByRole("radiogroup", { name: "Plan" });
    expect(group).toHaveAttribute("aria-required", "true");
    const pro = radio("Pro");
    expect(pro.tagName).toBe("BUTTON");
    expect(pro).toHaveAttribute("type", "button");
    expect(pro).toHaveAttribute("value", "pro");
    expect(pro).toHaveAttribute("aria-checked", "true");
    expect(pro).toHaveAttribute("data-state", "checked");
    expect(radio("Free")).toHaveAttribute("aria-checked", "false");
    expect(radio("Free")).toHaveAttribute("data-state", "unchecked");
    // The indicator renders only inside the checked item.
    expect(pro.querySelector("[data-state=checked]")).not.toBeNull();
    expect(radio("Free").children.length).toBe(0);
  });

  it("one tab stop: the checked item, else the first", async () => {
    const { rerender } = await render(three(), { imports });
    expect(tabStops()).toEqual([radio("Free")]);
    await rerender({ componentProperties: {} });
    await realUser.click(radio("Team"));
    expect(tabStops()).toEqual([radio("Team")]);
  });

  it("Tab enters at the checked item and leaves the group in one press", async () => {
    await render(`<button>before</button>${three(`defaultValue="pro"`)}<button>after</button>`, { imports });
    screen.getByRole("button", { name: "before" }).focus();
    await realUser.keyboard("{Tab}");
    expect(radio("Pro")).toHaveFocus();
    await realUser.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });

  it("arrow keys move focus AND select, wrapping; emits valueChange", async () => {
    const changed = vi.fn();
    await render(three(`defaultValue="free" (valueChange)="changed($event)"`), { imports, componentProperties: { changed } });
    radio("Free").focus();
    await realUser.keyboard("{ArrowDown}");
    expect(radio("Pro")).toHaveFocus();
    expect(checkedName()).toBe("Pro");
    await realUser.keyboard("{ArrowRight}");
    expect(checkedName()).toBe("Team");
    await realUser.keyboard("{ArrowDown}");
    expect(radio("Free")).toHaveFocus();
    expect(checkedName()).toBe("Free");
    await realUser.keyboard("{ArrowUp}");
    expect(checkedName()).toBe("Team");
    await realUser.keyboard("{ArrowLeft}");
    expect(checkedName()).toBe("Pro");
    expect(changed.mock.calls.map((c) => c[0])).toEqual(["pro", "team", "free", "team", "pro"]);
  });

  it("Home/End/PageUp/PageDown move focus without selecting", async () => {
    await render(three(`defaultValue="pro"`), { imports });
    radio("Pro").focus();
    await realUser.keyboard("{End}");
    expect(radio("Team")).toHaveFocus();
    await realUser.keyboard("{Home}");
    expect(radio("Free")).toHaveFocus();
    await realUser.keyboard("{PageDown}");
    expect(radio("Team")).toHaveFocus();
    await realUser.keyboard("{PageUp}");
    expect(radio("Free")).toHaveFocus();
    expect(checkedName()).toBe("Pro");
    // Radix keeps the tab stop on the item last focused.
    expect(tabStops()).toEqual([radio("Free")]);
  });

  it("Space selects; Enter does not", async () => {
    await render(three(), { imports });
    radio("Pro").focus();
    await realUser.keyboard("{Enter}");
    expect(checkedName()).toBeUndefined();
    await realUser.keyboard(" ");
    expect(checkedName()).toBe("Pro");
  });

  it("loop=false stops at the ends", async () => {
    await render(three(`defaultValue="team" [loop]="false"`), { imports });
    radio("Team").focus();
    await realUser.keyboard("{ArrowDown}");
    expect(radio("Team")).toHaveFocus();
    expect(checkedName()).toBe("Team");
  });

  it("orientation limits the arrows to its axis", async () => {
    await render(three(`defaultValue="free" orientation="vertical"`), { imports });
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-orientation", "vertical");
    radio("Free").focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checkedName()).toBe("Free");
    await realUser.keyboard("{ArrowDown}");
    expect(checkedName()).toBe("Pro");
  });

  it("RTL flips Left/Right — from dir and from an inherited direction", async () => {
    await render(`<div dir="rtl">${three(`defaultValue="pro"`)}</div>`, { imports });
    radio("Pro").focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checkedName()).toBe("Team");
    await realUser.keyboard("{ArrowRight}");
    expect(checkedName()).toBe("Pro");
  });

  it("dir input flips Left/Right", async () => {
    await render(three(`defaultValue="pro" dir="rtl"`), { imports });
    expect(screen.getByRole("radiogroup")).toHaveAttribute("dir", "rtl");
    radio("Pro").focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checkedName()).toBe("Free");
  });

  it("a disabled item is skipped by the arrows and cannot be clicked", async () => {
    await render(
      `<zen-radio-group aria-label="P" defaultValue="a">
        <zen-radio-group-item value="a" aria-label="A" />
        <zen-radio-group-item value="b" aria-label="B" disabled />
        <zen-radio-group-item value="c" aria-label="C" />
      </zen-radio-group>`,
      { imports },
    );
    expect(radio("B")).toBeDisabled();
    expect(radio("B")).toHaveAttribute("data-disabled", "");
    radio("A").focus();
    await realUser.keyboard("{ArrowDown}");
    expect(checkedName()).toBe("C");
  });

  it("a disabled group disables every item and has no tab stop", async () => {
    await render(three(`disabled defaultValue="pro"`), { imports });
    expect(screen.getByRole("radiogroup")).toHaveAttribute("data-disabled", "");
    for (const r of screen.getAllByRole("radio")) expect(r).toBeDisabled();
    expect(tabStops()).toEqual([]);
  });

  it("an external <label for> names and checks an item", async () => {
    await render(
      `<zen-radio-group aria-label="P">
        <zen-radio-group-item value="a" id="opt-a" /><label for="opt-a">Alpha</label>
        <zen-radio-group-item value="b" id="opt-b" /><label for="opt-b">Beta</label>
      </zen-radio-group>`,
      { imports },
    );
    const beta = screen.getByRole("radio", { name: "Beta" });
    expect(beta).toHaveAttribute("id", "opt-b");
    expect(document.querySelector("zen-radio-group-item#opt-b")).toBeNull();
    await realUser.click(screen.getByText("Beta"));
    expect(beta).toHaveAttribute("aria-checked", "true");
  });

  it("item label wraps the radio in a <label> that names and checks it", async () => {
    await render(
      `<zen-radio-group aria-label="P"><zen-radio-group-item value="x" label="Express" /></zen-radio-group>`,
      { imports },
    );
    await realUser.click(screen.getByText("Express"));
    expect(screen.getByRole("radio", { name: "Express" })).toHaveAttribute("aria-checked", "true");
  });

  it("group label and description wire aria-labelledby / aria-describedby, keeping the caller's", async () => {
    await render(
      `<span id="mine">Mine</span>
      <zen-radio-group label="Shipping speed" description="Same day before 2 pm." aria-labelledby="mine" orientation="horizontal">
        <zen-radio-group-item value="s" label="Standard" />
      </zen-radio-group>`,
      { imports },
    );
    const group = screen.getByRole("radiogroup", { name: "Mine Shipping speed" });
    expect(group).toHaveAccessibleDescription("Same day before 2 pm.");
    expect(group.querySelector(".zen-flex.zen-gap-3")).not.toBeNull();
  });

  it("size maps to item classes and class lands on the radio", async () => {
    await render(
      `<zen-radio-group aria-label="P"><zen-radio-group-item value="a" aria-label="A" size="lg" class="extra" /></zen-radio-group>`,
      { imports },
    );
    expect(radio("A")).toHaveClass("zen-h-5", "zen-w-5", "extra");
  });

  it("two-way [(value)]", async () => {
    @Component({
      imports,
      template: `<zen-radio-group aria-label="Plan" [(value)]="v"><zen-radio-group-item value="free" aria-label="Free" /><zen-radio-group-item value="pro" aria-label="Pro" /><zen-radio-group-item value="team" aria-label="Team" /></zen-radio-group><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal("team");
    }
    await render(Host);
    expect(checkedName()).toBe("Team");
    await realUser.click(radio("Free"));
    expect(screen.getByRole("status").textContent).toBe("free");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, disable, touched", async () => {
      const control = new FormControl("pro", { nonNullable: true });
      await render(three(`[formControl]="control"`), {
        imports: [...imports, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(checkedName()).toBe("Pro");
      await realUser.click(radio("Team"));
      expect(control.value).toBe("team");
      control.setValue("free");
      await vi.waitFor(() => expect(checkedName()).toBe("Free"));
      await realUser.keyboard("{Tab}");
      expect(control.touched).toBe(true);
      control.disable();
      await vi.waitFor(() => expect(radio("Free")).toBeDisabled());
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [...imports, FormsModule],
        template: `<zen-radio-group aria-label="Plan" [(ngModel)]="v"><zen-radio-group-item value="free" aria-label="Free" /><zen-radio-group-item value="pro" aria-label="Pro" /><zen-radio-group-item value="team" aria-label="Team" /></zen-radio-group><output>{{ v }}</output>`,
      })
      class Host {
        v = "free";
      }
      await render(Host);
      await vi.waitFor(() => expect(checkedName()).toBe("Free"));
      await realUser.click(radio("Pro"));
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("pro"));
    });

    it("signal forms: [formField] round-trips and reports required / invalid", async () => {
      @Component({
        imports: [...imports, FormField],
        template: `<zen-radio-group aria-label="Plan" [formField]="f.plan"><zen-radio-group-item value="free" aria-label="Free" /><zen-radio-group-item value="pro" aria-label="Pro" /><zen-radio-group-item value="team" aria-label="Team" /></zen-radio-group><output>{{ model().plan }}</output>`,
      })
      class Host {
        model = signal({ plan: "" });
        f = form(this.model, (p) => required(p.plan));
      }
      await render(Host);
      const group = screen.getByRole("radiogroup");
      expect(group).toHaveAttribute("aria-required", "true");
      expect(group).toHaveAttribute("aria-invalid", "true");
      await realUser.click(radio("Pro"));
      expect(screen.getByRole("status").textContent).toBe("pro");
      expect(group).not.toHaveAttribute("aria-invalid");
    });
  });

  describe("native <form>", () => {
    it("name submits the checked value; required validates; reset restores", async () => {
      const { container } = await render(
        `<form>${three(`name="priority" required`)}</form>`,
        { imports },
      );
      const formEl = container.querySelector("form")!;
      await vi.waitFor(() => expect(formEl.querySelectorAll("input[type=radio]").length).toBe(3));
      expect(new FormData(formEl).get("priority")).toBeNull();
      expect(formEl.checkValidity()).toBe(false);
      await realUser.click(radio("Team"));
      await vi.waitFor(() => expect(new FormData(formEl).get("priority")).toBe("team"));
      expect(formEl.checkValidity()).toBe(true);
      formEl.reset();
      await vi.waitFor(() => expect(checkedName()).toBeUndefined());
    });

    it("defaultValue is what submits before any interaction", async () => {
      const { container } = await render(`<form>${three(`name="p" defaultValue="free"`)}</form>`, { imports });
      const formEl = container.querySelector("form")!;
      await vi.waitFor(() => expect(new FormData(formEl).get("p")).toBe("free"));
    });

    it("no bubble inputs outside a form", async () => {
      const { container } = await render(three(`name="p"`), { imports });
      expect(container.querySelectorAll("input").length).toBe(0);
    });
  });

  it("items from a loop inside another component's template: no item is read before its value is set", async () => {
    // A group whose host bindings refresh before the @for items' inputs are
    // set read an item's required `value` too early (NG0950) — found on the
    // Bound* fields page. Angular's ErrorHandler logs it; it does not throw.
    @Component({
      selector: "zen-test-choices",
      imports: [RadioGroup, RadioGroupItem],
      template: `
        <zen-radio-group aria-label="Priority" [value]="value">
          @for (o of opts; track o) { <zen-radio-group-item [value]="o" /> }
        </zen-radio-group>
      `,
    })
    class Choices {
      opts = ["low", "medium", "high"];
      value = "medium";
    }
    const errors: unknown[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...a: unknown[]) => void errors.push(a.join(" ")));
    try {
      await render(Choices);
      await new Promise((r) => setTimeout(r, 50));
    } finally {
      spy.mockRestore();
    }
    expect(errors.filter((e) => String(e).includes("NG0950"))).toEqual([]);
    expect(document.querySelector('[role="radio"][value="medium"]')!.getAttribute("tabindex")).toBe("0");
    // No id given: no id attribute — a property binding of null writes the string "null".
    expect([...document.querySelectorAll('[role="radio"]')].map((r) => r.getAttribute("id"))).toEqual([null, null, null]);
  });
});

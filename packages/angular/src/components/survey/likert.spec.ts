import { Component, type TemplateRef, signal, viewChild } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form, required } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { Likert, type LikertOption } from "./likert";

const radios = () => screen.getAllByRole("radio");
const checked = () => radios().filter((r) => r.getAttribute("aria-checked") === "true");
const tabStops = () => radios().filter((r) => r.tabIndex === 0);
const SHORT: LikertOption[] = [
  { value: "no", label: "No" },
  { value: "maybe", label: "Maybe" },
  { value: "yes", label: "Yes" },
];

describe("Likert", () => {
  it("defaults to the five-point agreement scale; question names the radiogroup", async () => {
    const { container } = await render(`<zen-likert question="Easy to follow?" />`, { imports: [Likert] });
    expect(screen.getByText("Easy to follow?").tagName).toBe("P");
    const group = screen.getByRole("radiogroup", { name: "Easy to follow?" });
    expect(container.querySelector("zen-likert")).not.toHaveAttribute("role");
    expect(group.tagName).toBe("DIV");
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual([
      "Strongly disagree",
      "Disagree",
      "Neutral",
      "Agree",
      "Strongly agree",
    ]);
    // Segmented: full label from md up, short label below it.
    expect(radios()[0]).toHaveAttribute("title", "Strongly disagree");
    expect(radios()[0]).toHaveTextContent("SD");
  });

  it("the default scale's words come from the locale", async () => {
    @Component({
      imports: [Likert, LocaleProvider],
      template: `<zen-locale-provider [messages]="msgs"><zen-likert question="q" /></zen-locale-provider>`,
    })
    class Host {
      msgs = { "likert.stronglyAgree": "Stimme voll zu", "likert.stronglyAgreeShort": "SVZ" };
    }
    await render(Host);
    expect(radios()[4]).toHaveAttribute("aria-label", "Stimme voll zu");
    expect(radios()[4]).toHaveTextContent("SVZ");
  });

  it("click selects, emits valueChange; segmented selection is primary-filled", async () => {
    const changed = vi.fn();
    await render(`<zen-likert question="q" (valueChange)="changed($event)" />`, {
      imports: [Likert],
      componentProperties: { changed },
    });
    await userEvent.click(screen.getByRole("radio", { name: "Agree" }));
    expect(screen.getByRole("radio", { name: "Agree" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Agree" })).toHaveClass("zen-bg-zen-primary");
    expect(changed).toHaveBeenLastCalledWith("agree");
  });

  it("two-way [(value)] and defaultValue without emitting", async () => {
    const changed = vi.fn();
    @Component({
      imports: [Likert],
      template: `<zen-likert question="a" [options]="opts" [(value)]="v" /><output>{{ v() }}</output>
        <zen-likert question="b" [options]="opts" defaultValue="maybe" (valueChange)="changed($event)" />`,
    })
    class Host {
      opts = SHORT;
      v = signal<string | null>("no");
      changed = changed;
    }
    await render(Host);
    const [a, b] = screen.getAllByRole("radiogroup");
    expect(a!.querySelector('[aria-checked="true"]')).toHaveAttribute("aria-label", "No");
    expect(b!.querySelector('[aria-checked="true"]')).toHaveAttribute("aria-label", "Maybe");
    expect(changed).not.toHaveBeenCalled();
    await userEvent.click(a!.querySelectorAll<HTMLElement>('[role="radio"]')[2]!);
    expect(screen.getByRole("status").textContent).toBe("yes");
  });

  it("one tab stop; horizontal arrows move value and focus, Home/End, clamped", async () => {
    await render(`<button>before</button><zen-likert question="q" defaultValue="neutral" /><button>after</button>`, {
      imports: [Likert],
    });
    expect(tabStops()).toEqual([radios()[2]]);
    screen.getByRole("button", { name: "before" }).focus();
    await realUser.keyboard("{Tab}");
    expect(radios()[2]).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[3]]);
    expect(radios()[3]).toHaveFocus();
    await realUser.keyboard("{End}{ArrowRight}");
    expect(checked()).toEqual([radios()[4]]);
    await realUser.keyboard("{Home}{ArrowLeft}");
    expect(checked()).toEqual([radios()[0]]);
    await realUser.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });

  it("with no answer the first radio holds the stop and arrows do nothing (as React)", async () => {
    await render(`<zen-likert question="q" />`, { imports: [Likert] });
    expect(tabStops()).toEqual([radios()[0]]);
    radios()[0]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toHaveLength(0);
  });

  it("in RTL ArrowLeft is forward", async () => {
    await render(`<div dir="rtl"><zen-likert question="q" defaultValue="neutral" /></div>`, { imports: [Likert] });
    radios()[2]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checked()).toEqual([radios()[3]]);
  });

  it("stacked: a vertical list, Up/Down move and Left/Right do not", async () => {
    await render(`<zen-likert question="q" layout="stacked" [options]="opts" defaultValue="maybe" />`, {
      imports: [Likert],
      componentProperties: { opts: SHORT },
    });
    expect(screen.getByRole("radiogroup")).toHaveClass("zen-flex-col");
    expect(radios()[1]).toHaveTextContent("Maybe");
    radios()[1]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[1]]);
    await realUser.keyboard("{ArrowDown}");
    expect(checked()).toEqual([radios()[2]]);
    expect(radios()[2]).toHaveFocus();
    await realUser.keyboard("{ArrowUp}{ArrowUp}");
    expect(checked()).toEqual([radios()[0]]);
  });

  it("scale: mark over a dot, min/max captions, options drive the length", async () => {
    const seven = Array.from({ length: 7 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
    await render(`<zen-likert question="q" layout="scale" [options]="opts" minLabel="Never" maxLabel="Always" />`, {
      imports: [Likert],
      componentProperties: { opts: seven },
    });
    expect(radios()).toHaveLength(7);
    expect(screen.getByText("Never")).toBeInTheDocument();
    expect(screen.getByText("Always")).toHaveClass("zen-text-end");
    await userEvent.click(radios()[6]!);
    expect(radios()[6]!.querySelector(".zen-bg-zen-primary")).not.toBeNull();
  });

  it("min/max captions render only in the scale layout", async () => {
    await render(`<zen-likert question="q" minLabel="Never" maxLabel="Always" />`, { imports: [Likert] });
    expect(screen.queryByText("Never")).toBeNull();
  });

  it("renderOption: the mark is aria-hidden and the label stays the name — text or a template", async () => {
    @Component({
      imports: [Likert],
      template: `<ng-template #star><b>★</b></ng-template>
        <zen-likert question="q" layout="scale" [options]="opts()" />`,
    })
    class Host {
      star = viewChild.required<TemplateRef<unknown>>("star");
      opts = () => [
        { value: "1", label: "Very dissatisfied", renderOption: () => "😞" },
        { value: "5", label: "Very satisfied", renderOption: () => this.star() },
      ];
    }
    await render(Host);
    const sad = screen.getByRole("radio", { name: "Very dissatisfied" });
    expect(sad).toHaveTextContent("😞");
    expect(sad).not.toHaveTextContent("Very dissatisfied");
    expect(screen.getByText("😞").closest("[aria-hidden]")).not.toBeNull();
    const happy = screen.getByRole("radio", { name: "Very satisfied" });
    expect(happy.querySelector("b")).toHaveTextContent("★");
    expect(happy.querySelector("b")!.closest("[aria-hidden]")).not.toBeNull();
  });

  it("readOnly: aria-readonly, no clicks or keys", async () => {
    await render(`<zen-likert question="q" readOnly defaultValue="agree" />`, { imports: [Likert] });
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-readonly", "true");
    await userEvent.click(radios()[0]!);
    radios()[3]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checked()).toEqual([radios()[3]]);
  });

  it("disabled: radios disabled, aria-disabled, faded", async () => {
    await render(`<zen-likert question="q" disabled defaultValue="disagree" />`, { imports: [Likert] });
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveClass("zen-opacity-50");
    for (const r of radios()) expect(r).toBeDisabled();
  });

  it("name submits the answer once there is one; class merges onto the host", async () => {
    const { container } = await render(`<form><zen-likert question="q" name="ease" class="extra" /></form>`, {
      imports: [Likert],
    });
    expect(container.querySelector("zen-likert")).toHaveClass("extra", "zen-flex-col");
    const f = container.querySelector("form")!;
    expect(new FormData(f).has("ease")).toBe(false);
    await userEvent.click(radios()[1]!);
    expect(new FormData(f).get("ease")).toBe("disagree");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, touched, reset, disable", async () => {
      const control = new FormControl<string | null>("agree");
      await render(`<zen-likert question="q" [formControl]="control" /><button>out</button>`, {
        imports: [Likert, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(checked()).toEqual([radios()[3]]);
      await userEvent.click(radios()[0]!);
      expect(control.value).toBe("strongly_disagree");
      await userEvent.click(screen.getByRole("button", { name: "out" }));
      expect(control.touched).toBe(true);
      control.reset();
      await vi.waitFor(() => expect(checked()).toHaveLength(0));
      control.disable();
      await vi.waitFor(() => expect(radios()[0]).toBeDisabled());
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [Likert, FormsModule],
        template: `<zen-likert question="q" [(ngModel)]="v" /><output>{{ v }}</output>`,
      })
      class Host {
        v: string | null = null;
      }
      await render(Host);
      await userEvent.click(radios()[2]!);
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("neutral"));
    });

    it("signal forms: [formField] round-trips, reports invalid, marks touched", async () => {
      @Component({
        imports: [Likert, FormField],
        template: `<zen-likert question="q" [formField]="f.answer" /><output>{{ model().answer }}</output><button>out</button>`,
      })
      class Host {
        model = signal<{ answer: string | null }>({ answer: null });
        f = form(this.model, (p) => required(p.answer));
      }
      const { fixture } = await render(Host);
      expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
      await userEvent.click(radios()[4]!);
      expect(screen.getByRole("status").textContent).toBe("strongly_agree");
      expect(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-invalid");
      await userEvent.click(screen.getByRole("button", { name: "out" }));
      expect(fixture.componentInstance.f.answer().touched()).toBe(true);
    });
  });

  it("id and aria-labelledby land on the radiogroup, not the host", async () => {
    const { container } = await render(
      `<h3 id="q7">How was onboarding?</h3><zen-likert id="lk" aria-labelledby="q7" [options]="opts" question="Ignored name" />`,
      { imports: [Likert], componentProperties: { opts: SHORT } },
    );
    const group = screen.getByRole("radiogroup", { name: "How was onboarding?" });
    expect(group.id).toBe("lk");
    expect(group).not.toHaveAttribute("aria-label");
    const host = container.querySelector("zen-likert")!;
    expect(host).not.toHaveAttribute("id");
    expect(host).not.toHaveAttribute("aria-labelledby");
  });
});

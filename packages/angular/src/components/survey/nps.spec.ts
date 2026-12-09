import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { NPS } from "./nps";

const radios = () => screen.getAllByRole("radio");
const checked = () => radios().filter((r) => r.getAttribute("aria-checked") === "true");
const tabStops = () => radios().filter((r) => r.tabIndex === 0);

describe("NPS", () => {
  it("is a radiogroup of 0–10 named by the default question, ends anchored", async () => {
    await render(`<zen-nps />`, { imports: [NPS] });
    const group = screen.getByRole("radiogroup", { name: "How likely are you to recommend us?" });
    expect(group.tagName).toBe("ZEN-NPS");
    expect(radios()).toHaveLength(11);
    expect(radios()[0]).toHaveAttribute("aria-label", "0 — Not at all likely");
    expect(radios()[5]).toHaveAttribute("aria-label", "5");
    expect(radios()[10]).toHaveAttribute("aria-label", "10 — Extremely likely");
    expect(screen.getByText("Not at all likely")).toBeInTheDocument();
    expect(screen.getByText("Extremely likely")).toBeInTheDocument();
    expect(checked()).toHaveLength(0);
  });

  it("label / lowLabel / highLabel override the copy", async () => {
    await render(`<zen-nps label="Satisfied?" lowLabel="Very dissatisfied" highLabel="Very satisfied" />`, { imports: [NPS] });
    expect(screen.getByRole("radiogroup", { name: "Satisfied?" })).toBeInTheDocument();
    expect(radios()[0]).toHaveAttribute("aria-label", "0 — Very dissatisfied");
    expect(radios()[10]).toHaveAttribute("aria-label", "10 — Very satisfied");
  });

  it("the words come from the locale", async () => {
    @Component({
      imports: [NPS, LocaleProvider],
      template: `<zen-locale-provider [messages]="msgs"><zen-nps [defaultValue]="9" /></zen-locale-provider>`,
    })
    class Host {
      msgs = {
        "nps.howLikelyAreYouTo": "Empfehlen?",
        "nps.notAtAllLikely": "Gar nicht",
        "nps.extremelyLikely": "Äußerst",
        "nps.promoter": "Förderer",
      };
    }
    await render(Host);
    expect(screen.getByRole("radiogroup", { name: "Empfehlen?" })).toBeInTheDocument();
    expect(radios()[0]).toHaveAttribute("aria-label", "0 — Gar nicht");
    expect(screen.getByText("Äußerst")).toBeInTheDocument();
    expect(screen.getByText("9 · Förderer")).toBeInTheDocument();
  });

  it("click selects with the bucket's saturated fill and a live caption", async () => {
    const changed = vi.fn();
    await render(`<zen-nps (valueChange)="changed($event)" />`, { imports: [NPS], componentProperties: { changed } });
    await userEvent.click(radios()[3]!);
    expect(radios()[3]).toHaveAttribute("aria-checked", "true");
    expect(radios()[3]).toHaveClass("zen-bg-zen-error");
    expect(changed).toHaveBeenLastCalledWith(3);
    expect(screen.getByText("3 · Detractor")).toHaveAttribute("aria-live", "polite");
    await userEvent.click(radios()[7]!);
    expect(radios()[7]).toHaveClass("zen-bg-zen-warning");
    expect(screen.getByText("7 · Passive")).toBeInTheDocument();
    await userEvent.click(radios()[10]!);
    expect(radios()[10]).toHaveClass("zen-bg-zen-success");
    expect(screen.getByText("10 · Promoter")).toBeInTheDocument();
    // Unselected keep their soft tint.
    expect(radios()[0]).toHaveClass("zen-border-zen-error-soft");
    expect(radios()[8]).toHaveClass("zen-border-zen-warning-soft");
    expect(radios()[9]).toHaveClass("zen-border-zen-success-soft");
  });

  it("showBucket=false hides the caption", async () => {
    await render(`<zen-nps [defaultValue]="6" [showBucket]="false" />`, { imports: [NPS] });
    expect(screen.queryByText(/Detractor/)).toBeNull();
  });

  it("two-way [(value)] and defaultValue without emitting", async () => {
    const changed = vi.fn();
    @Component({
      imports: [NPS],
      template: `<zen-nps [(value)]="v" /><output>{{ v() }}</output><zen-nps label="b" [defaultValue]="8" (valueChange)="changed($event)" />`,
    })
    class Host {
      v = signal<number | null>(2);
      changed = changed;
    }
    await render(Host);
    const [a, b] = screen.getAllByRole("radiogroup");
    expect(a!.querySelectorAll('[aria-checked="true"]')[0]).toHaveTextContent("2");
    expect(b!.querySelectorAll('[aria-checked="true"]')[0]).toHaveTextContent("8");
    expect(changed).not.toHaveBeenCalled();
    await userEvent.click(a!.querySelectorAll<HTMLElement>('[role="radio"]')[9]!);
    expect(screen.getByRole("status").textContent).toBe("9");
  });

  it("one tab stop; arrows move the value and focus, Home/End jump, clamped", async () => {
    await render(`<button>before</button><zen-nps [defaultValue]="5" /><button>after</button>`, { imports: [NPS] });
    expect(tabStops()).toEqual([radios()[5]]);
    screen.getByRole("button", { name: "before" }).focus();
    await realUser.keyboard("{Tab}");
    expect(radios()[5]).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[6]]);
    expect(radios()[6]).toHaveFocus();
    await realUser.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(checked()).toEqual([radios()[4]]);
    await realUser.keyboard("{End}");
    expect(checked()).toEqual([radios()[10]]);
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[10]]);
    await realUser.keyboard("{Home}");
    expect(checked()).toEqual([radios()[0]]);
    expect(radios()[0]).toHaveFocus();
    await realUser.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });

  it("with no answer, the first radio holds the stop and arrows do nothing (as React)", async () => {
    await render(`<zen-nps />`, { imports: [NPS] });
    expect(tabStops()).toEqual([radios()[0]]);
    radios()[0]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toHaveLength(0);
  });

  it("in RTL ArrowLeft is forward", async () => {
    await render(`<div dir="rtl"><zen-nps [defaultValue]="5" /></div>`, { imports: [NPS] });
    radios()[5]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checked()).toEqual([radios()[6]]);
  });

  it("readOnly: aria-readonly, no clicks or keys", async () => {
    await render(`<zen-nps readOnly [defaultValue]="9" />`, { imports: [NPS] });
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-readonly", "true");
    await userEvent.click(radios()[2]!);
    radios()[9]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checked()).toEqual([radios()[9]]);
  });

  it("disabled: radios disabled, aria-disabled, faded", async () => {
    await render(`<zen-nps disabled [defaultValue]="7" />`, { imports: [NPS] });
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveClass("zen-opacity-50");
    for (const r of radios()) expect(r).toBeDisabled();
  });

  it("name submits the score once there is one", async () => {
    const { container } = await render(`<form><zen-nps name="nps" /></form>`, { imports: [NPS] });
    const f = container.querySelector("form")!;
    expect(new FormData(f).has("nps")).toBe(false);
    await userEvent.click(radios()[8]!);
    expect(new FormData(f).get("nps")).toBe("8");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, touched, disable", async () => {
      const control = new FormControl<number | null>(null);
      await render(`<zen-nps [formControl]="control" /><button>out</button>`, {
        imports: [NPS, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(checked()).toHaveLength(0);
      await userEvent.click(radios()[4]!);
      expect(control.value).toBe(4);
      await userEvent.click(screen.getByRole("button", { name: "out" }));
      expect(control.touched).toBe(true);
      control.setValue(10);
      await vi.waitFor(() => expect(checked()).toEqual([radios()[10]]));
      control.reset();
      await vi.waitFor(() => expect(checked()).toHaveLength(0));
      control.disable();
      await vi.waitFor(() => expect(radios()[0]).toBeDisabled());
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [NPS, FormsModule],
        template: `<zen-nps [(ngModel)]="v" /><output>{{ v }}</output>`,
      })
      class Host {
        v: number | null = null;
      }
      await render(Host);
      await userEvent.click(radios()[6]!);
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("6"));
    });

    it("signal forms: [formField] round-trips and marks touched", async () => {
      @Component({
        imports: [NPS, FormField],
        template: `<zen-nps [formField]="f.score" /><output>{{ model().score }}</output><button>out</button>`,
      })
      class Host {
        model = signal<{ score: number | null }>({ score: 3 });
        f = form(this.model);
      }
      const { fixture } = await render(Host);
      expect(checked()).toEqual([radios()[3]]);
      await userEvent.click(radios()[9]!);
      expect(screen.getByRole("status").textContent).toBe("9");
      await userEvent.click(screen.getByRole("button", { name: "out" }));
      expect(fixture.componentInstance.f.score().touched()).toBe(true);
    });
  });
});

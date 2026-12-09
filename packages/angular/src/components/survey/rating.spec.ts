import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { Rating } from "./rating";

const radios = () => screen.getAllByRole("radio");
const checked = () => radios().filter((r) => r.getAttribute("aria-checked") === "true");
const tabStops = () => radios().filter((r) => r.tabIndex === 0);
/** How much of each star is lit, read off the clipped overlay's width. */
const lit = (container: Element) =>
  [...container.querySelectorAll("[data-star]")].map((s) => {
    const fill = s.querySelector<HTMLElement>("[data-fill]");
    return fill ? fill.style.width : "0%";
  });

describe("Rating", () => {
  it("is a named radiogroup of one radio per star, announced as 'n stars'", async () => {
    await render(`<zen-rating label="Rate the agent" />`, { imports: [Rating] });
    const group = screen.getByRole("radiogroup", { name: "Rate the agent" });
    expect(group.tagName).toBe("ZEN-RATING");
    expect(radios()).toHaveLength(5);
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["1 star", "2 stars", "3 stars", "4 stars", "5 stars"]);
    expect(checked()).toHaveLength(0);
    for (const r of radios()) expect(r).toHaveAttribute("type", "button");
  });

  it("max sets the star count", async () => {
    await render(`<zen-rating label="r" max="3" />`, { imports: [Rating] });
    expect(radios()).toHaveLength(3);
  });

  it("click commits, emits valueChange, and clicking the chosen star clears it", async () => {
    const changed = vi.fn();
    await render(`<zen-rating label="r" (valueChange)="changed($event)" />`, {
      imports: [Rating],
      componentProperties: { changed },
    });
    await userEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
    expect(changed).toHaveBeenLastCalledWith(3);
    await userEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(checked()).toHaveLength(0);
    expect(changed).toHaveBeenLastCalledWith(0);
  });

  it("allowClear=false keeps the value on a second click", async () => {
    await render(`<zen-rating label="r" [defaultValue]="2" [allowClear]="false" />`, { imports: [Rating] });
    await userEvent.click(screen.getByRole("radio", { name: "2 stars" }));
    expect(screen.getByRole("radio", { name: "2 stars" })).toHaveAttribute("aria-checked", "true");
  });

  it("two-way [(value)]", async () => {
    @Component({
      imports: [Rating],
      template: `<zen-rating label="r" [(value)]="v" /><output>{{ v() }}</output>`,
    })
    class Host {
      v = signal(4);
    }
    await render(Host);
    expect(screen.getByRole("radio", { name: "4 stars" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("radio", { name: "1 star" }));
    expect(screen.getByRole("status").textContent).toBe("1");
  });

  it("defaultValue seeds an uncontrolled rating without emitting", async () => {
    const changed = vi.fn();
    const { container } = await render(`<zen-rating label="r" [defaultValue]="3" (valueChange)="changed($event)" />`, {
      imports: [Rating],
      componentProperties: { changed },
    });
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
    expect(lit(container)).toEqual(["100%", "100%", "100%", "0%", "0%"]);
    expect(changed).not.toHaveBeenCalled();
  });

  it("is ONE tab stop: the checked radio, else the first", async () => {
    await render(`<button>before</button><zen-rating label="r" /><button>after</button>`, { imports: [Rating] });
    expect(tabStops()).toEqual([radios()[0]]);
    await realUser.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(tabStops()).toEqual([radios()[3]]);
    screen.getByRole("button", { name: "before" }).focus();
    await realUser.keyboard("{Tab}");
    expect(radios()[3]).toHaveFocus();
    await realUser.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });

  it("arrows step the value (and focus follows), Home/End jump, clamped at the ends", async () => {
    await render(`<zen-rating label="r" [defaultValue]="2" />`, { imports: [Rating] });
    radios()[1]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[2]]);
    expect(radios()[2]).toHaveFocus();
    await realUser.keyboard("{ArrowUp}");
    expect(checked()).toEqual([radios()[3]]);
    await realUser.keyboard("{End}");
    expect(checked()).toEqual([radios()[4]]);
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[4]]);
    await realUser.keyboard("{Home}");
    expect(checked()).toEqual([radios()[0]]);
    await realUser.keyboard("{ArrowDown}");
    expect(checked()).toHaveLength(0);
    expect(radios()[0]).toHaveFocus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checked()).toHaveLength(0);
  });

  it("in RTL ArrowLeft is forward", async () => {
    await render(`<div dir="rtl"><zen-rating label="r" [defaultValue]="2" /></div>`, { imports: [Rating] });
    radios()[1]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(checked()).toEqual([radios()[2]]);
    await realUser.keyboard("{ArrowRight}");
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[0]]);
  });

  it("hover previews without committing; leaving restores the value", async () => {
    const { container } = await render(`<zen-rating label="r" [defaultValue]="1" />`, { imports: [Rating] });
    await realUser.hover(screen.getByRole("radio", { name: "4 stars" }));
    expect(lit(container)).toEqual(["100%", "100%", "100%", "100%", "0%"]);
    expect(checked()).toEqual([radios()[0]]);
    await realUser.unhover(screen.getByRole("radio", { name: "4 stars" }));
    expect(lit(container)).toEqual(["100%", "0%", "0%", "0%", "0%"]);
  });

  it("allowHalf: two options per star, half labels, half fill, 0.5 steps", async () => {
    const { container } = await render(`<zen-rating label="r" allowHalf [defaultValue]="2.5" />`, { imports: [Rating] });
    expect(radios()).toHaveLength(10);
    expect(radios()[0]).toHaveAttribute("aria-label", "0.5 stars");
    expect(screen.getByRole("radio", { name: "2.5 stars" })).toHaveAttribute("aria-checked", "true");
    expect(lit(container)).toEqual(["100%", "100%", "50%", "0%", "0%"]);
    screen.getByRole("radio", { name: "2.5 stars" }).focus();
    await realUser.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
    await realUser.keyboard("{Home}");
    expect(screen.getByRole("radio", { name: "0.5 stars" })).toHaveAttribute("aria-checked", "true");
    await realUser.click(screen.getByRole("radio", { name: "4.5 stars" }));
    expect(screen.getByRole("radio", { name: "4.5 stars" })).toHaveAttribute("aria-checked", "true");
  });

  it("readOnly: no clicks, no keys, no hover, full opacity", async () => {
    const { container } = await render(`<zen-rating label="r" readOnly [defaultValue]="2" />`, { imports: [Rating] });
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-readonly", "true");
    expect(group).not.toHaveClass("zen-opacity-50");
    await userEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    await realUser.hover(screen.getByRole("radio", { name: "5 stars" }));
    expect(lit(container)).toEqual(["100%", "100%", "0%", "0%", "0%"]);
    radios()[1]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(checked()).toEqual([radios()[1]]);
  });

  it("disabled: radios disabled, group aria-disabled and faded", async () => {
    await render(`<zen-rating label="r" disabled [defaultValue]="2" />`, { imports: [Rating] });
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveClass("zen-opacity-50");
    for (const r of radios()) expect(r).toBeDisabled();
  });

  it("size sets the star box and class merges onto the host", async () => {
    const { container } = await render(`<zen-rating label="r" size="lg" class="extra" />`, { imports: [Rating] });
    expect(container.querySelector<HTMLElement>("[data-star]")!.style.width).toBe("32px");
    expect(screen.getByRole("radiogroup")).toHaveClass("extra", "zen-gap-1.5");
  });

  it("showValue renders 'n / max', or a dash when empty", async () => {
    await render(`<zen-rating label="r" showValue max="10" [defaultValue]="7" /><zen-rating label="e" showValue />`, {
      imports: [Rating],
    });
    expect(screen.getByText("7 / 10")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("name submits the value with a native form", async () => {
    const { container } = await render(`<form><zen-rating label="r" name="stars" [defaultValue]="3" /></form>`, {
      imports: [Rating],
    });
    const f = container.querySelector("form")!;
    expect(new FormData(f).get("stars")).toBe("3");
    await userEvent.click(screen.getByRole("radio", { name: "5 stars" }));
    expect(new FormData(f).get("stars")).toBe("5");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, touched, disable", async () => {
      const control = new FormControl(2, { nonNullable: true });
      await render(`<zen-rating label="r" [formControl]="control" /><button>out</button>`, {
        imports: [Rating, ReactiveFormsModule],
        componentProperties: { control },
      });
      expect(screen.getByRole("radio", { name: "2 stars" })).toHaveAttribute("aria-checked", "true");
      await userEvent.click(screen.getByRole("radio", { name: "4 stars" }));
      expect(control.value).toBe(4);
      await userEvent.click(screen.getByRole("button", { name: "out" }));
      expect(control.touched).toBe(true);
      control.setValue(1);
      await vi.waitFor(() => expect(screen.getByRole("radio", { name: "1 star" })).toHaveAttribute("aria-checked", "true"));
      control.disable();
      await vi.waitFor(() => expect(radios()[0]).toBeDisabled());
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [Rating, FormsModule],
        template: `<zen-rating label="r" [(ngModel)]="v" /><output>{{ v }}</output>`,
      })
      class Host {
        v = 0;
      }
      await render(Host);
      await userEvent.click(screen.getByRole("radio", { name: "5 stars" }));
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("5"));
    });

    it("signal forms: [formField] round-trips and marks touched", async () => {
      @Component({
        imports: [Rating, FormField],
        template: `<zen-rating label="r" [formField]="f.stars" /><output>{{ model().stars }}</output><button>out</button>`,
      })
      class Host {
        model = signal({ stars: 3 });
        f = form(this.model);
      }
      const { fixture } = await render(Host);
      expect(screen.getByRole("radio", { name: "3 stars" })).toHaveAttribute("aria-checked", "true");
      await userEvent.click(screen.getByRole("radio", { name: "5 stars" }));
      expect(screen.getByRole("status").textContent).toBe("5");
      await userEvent.click(screen.getByRole("button", { name: "out" }));
      expect(fixture.componentInstance.f.stars().touched()).toBe(true);
      fixture.componentInstance.model.set({ stars: 1 });
      await vi.waitFor(() => expect(screen.getByRole("radio", { name: "1 star" })).toHaveAttribute("aria-checked", "true"));
    });
  });
});

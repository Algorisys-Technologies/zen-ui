import { Component, signal } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Slider } from "./slider";

const imports = [Slider];
const now = (el: HTMLElement) => Number(el.getAttribute("aria-valuenow"));
const nows = () => screen.getAllByRole("slider").map(now);
/** A 200px-wide slider, so pointer positions are easy to reason about. */
const WIDE = `style="width: 200px; display: flex"`;

describe("Slider", () => {
  it("one role=slider thumb with Radix's ARIA; aria-label names the thumb, not the host", async () => {
    const { container } = await render(`<zen-slider aria-label="Volume" [defaultValue]="[30]" />`, { imports });
    const thumb = screen.getByRole("slider", { name: "Volume" });
    expect(thumb).toHaveAttribute("aria-valuemin", "0");
    expect(thumb).toHaveAttribute("aria-valuemax", "100");
    expect(thumb).toHaveAttribute("aria-valuenow", "30");
    expect(thumb).toHaveAttribute("aria-orientation", "horizontal");
    expect(thumb).toHaveAttribute("tabindex", "0");
    const host = container.querySelector("zen-slider")!;
    expect(host).not.toHaveAttribute("aria-label");
    expect(host).toHaveAttribute("data-orientation", "horizontal");
    expect(host).toHaveAttribute("aria-disabled", "false");
  });

  it("defaults to [min]", async () => {
    await render(`<zen-slider aria-label="x" [min]="10" />`, { imports });
    expect(nows()).toEqual([10]);
  });

  it("a range renders one thumb per value, named Minimum / Maximum by default", async () => {
    await render(`<zen-slider [defaultValue]="[20, 80]" />`, { imports });
    expect(screen.getByRole("slider", { name: "Minimum" })).toHaveAttribute("aria-valuenow", "20");
    expect(screen.getByRole("slider", { name: "Maximum" })).toHaveAttribute("aria-valuenow", "80");
  });

  it("keys: arrows ±step, Shift ×10, PageUp/PageDown ±10 steps, Home/End; each commits", async () => {
    const commit = vi.fn();
    await render(`<zen-slider aria-label="x" [defaultValue]="[50]" [step]="2" (valueCommit)="commit($event)" />`, {
      imports,
      componentProperties: { commit },
    });
    const t = screen.getByRole("slider");
    t.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(now(t)).toBe(52);
    await realUser.keyboard("{ArrowUp}");
    expect(now(t)).toBe(54);
    await realUser.keyboard("{ArrowLeft}{ArrowDown}");
    expect(now(t)).toBe(50);
    await realUser.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(now(t)).toBe(70);
    await realUser.keyboard("{PageDown}");
    expect(now(t)).toBe(50);
    // A page is 10 steps: ±20 here.
    await realUser.keyboard("{PageUp}{PageUp}");
    expect(now(t)).toBe(90);
    await realUser.keyboard("{Home}");
    expect(now(t)).toBe(0);
    await realUser.keyboard("{End}{End}{ArrowRight}");
    expect(now(t)).toBe(100);
    expect(commit).toHaveBeenLastCalledWith([100]);
    // The presses that change nothing (End and ArrowRight at max) do not commit.
    expect(commit).toHaveBeenCalledTimes(10);
  });

  it("RTL: Left raises, Right lowers — from dir and from an inherited direction", async () => {
    await render(
      `<zen-slider aria-label="a" dir="rtl" [defaultValue]="[50]" /><div dir="rtl"><zen-slider aria-label="b" [defaultValue]="[50]" /></div>`,
      { imports },
    );
    for (const name of ["a", "b"]) {
      const t = screen.getByRole("slider", { name });
      t.focus();
      await realUser.keyboard("{ArrowLeft}");
      expect(now(t)).toBe(51);
      await realUser.keyboard("{ArrowRight}{ArrowRight}");
      expect(now(t)).toBe(49);
    }
  });

  it("inverted flips the horizontal arrows; vertical arrows follow Up/Down", async () => {
    await render(
      `<zen-slider aria-label="inv" inverted [defaultValue]="[50]" /><div style="height: 100px"><zen-slider aria-label="v" orientation="vertical" [defaultValue]="[50]" /></div>`,
      { imports },
    );
    const inv = screen.getByRole("slider", { name: "inv" });
    inv.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(now(inv)).toBe(49);
    const v = screen.getByRole("slider", { name: "v" });
    expect(v).toHaveAttribute("aria-orientation", "vertical");
    v.focus();
    await realUser.keyboard("{ArrowUp}");
    expect(now(v)).toBe(51);
    await realUser.keyboard("{ArrowDown}{ArrowDown}");
    expect(now(v)).toBe(49);
  });

  it("range: Home moves the FIRST thumb and End the LAST (Radix); crossing thumbs swap and focus follows", async () => {
    await render(`<zen-slider [defaultValue]="[40, 42]" />`, { imports });
    const [lo, hi] = screen.getAllByRole("slider");
    hi!.focus();
    await realUser.keyboard("{Home}");
    expect(nows()).toEqual([0, 42]);
    lo!.focus();
    await realUser.keyboard("{End}");
    expect(nows()).toEqual([0, 100]);
  });

  it("range: a thumb pushed past its neighbour swaps with it, and focus follows the value", async () => {
    await render(`<zen-slider aria-label="c" [defaultValue]="[40, 41]" />`, { imports });
    const [a, b] = screen.getAllByRole("slider", { name: "c" });
    a!.focus();
    await realUser.keyboard("{ArrowRight}{ArrowRight}");
    expect([now(a!), now(b!)]).toEqual([41, 42]);
    expect(b).toHaveFocus();
  });

  it("minStepsBetweenThumbs holds thumbs apart", async () => {
    await render(`<zen-slider [defaultValue]="[40, 50]" [step]="5" [minStepsBetweenThumbs]="2" />`, { imports });
    const [lo] = screen.getAllByRole("slider");
    lo!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(nows()).toEqual([40, 50]);
    await realUser.keyboard("{ArrowLeft}");
    expect(nows()).toEqual([35, 50]);
  });

  it("disabled: no tab stop, keys and pointer do nothing", async () => {
    const { container } = await render(`<zen-slider aria-label="x" disabled [defaultValue]="[60]" ${WIDE} />`, { imports });
    const host = container.querySelector("zen-slider")!;
    expect(host).toHaveAttribute("aria-disabled", "true");
    expect(host).toHaveAttribute("data-disabled", "");
    const t = screen.getByRole("slider");
    expect(t).not.toHaveAttribute("tabindex");
    expect(t).toHaveAttribute("data-disabled", "");
    t.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(now(t)).toBe(60);
    await realUser.click(host, { position: { x: 10, y: 4 }, force: true });
    expect(now(t)).toBe(60);
  });

  describe("pointer", () => {
    it("a click on the track jumps the thumb there, focuses it, and commits once", async () => {
      const changed = vi.fn();
      const commit = vi.fn();
      const { container } = await render(
        `<zen-slider aria-label="x" [defaultValue]="[0]" ${WIDE} (valueChange)="changed($event)" (valueCommit)="commit($event)" />`,
        { imports, componentProperties: { changed, commit } },
      );
      const host = container.querySelector("zen-slider") as HTMLElement;
      await realUser.click(host, { position: { x: 150, y: host.offsetHeight / 2 } });
      expect(now(screen.getByRole("slider"))).toBe(75);
      expect(screen.getByRole("slider")).toHaveFocus();
      expect(changed).toHaveBeenLastCalledWith([75]);
      expect(commit).toHaveBeenCalledTimes(1);
      expect(commit).toHaveBeenLastCalledWith([75]);
    });

    it("dragging a thumb follows the pointer live and commits on release", async () => {
      const changed = vi.fn();
      const commit = vi.fn();
      const { container } = await render(
        `<zen-slider aria-label="x" [defaultValue]="[10]" ${WIDE} (valueChange)="changed($event)" (valueCommit)="commit($event)" />`,
        { imports, componentProperties: { changed, commit } },
      );
      const host = container.querySelector("zen-slider") as HTMLElement;
      const thumb = screen.getByRole("slider");
      await realUser.dragAndDrop(thumb, host, { targetPosition: { x: 100, y: host.offsetHeight / 2 } });
      expect(now(thumb)).toBe(50);
      expect(changed).toHaveBeenLastCalledWith([50]);
      expect(commit).toHaveBeenCalledTimes(1);
      expect(commit).toHaveBeenLastCalledWith([50]);
    });

    it("on a range, the nearest thumb moves", async () => {
      const { container } = await render(`<zen-slider [defaultValue]="[20, 80]" ${WIDE} />`, { imports });
      const host = container.querySelector("zen-slider") as HTMLElement;
      await realUser.click(host, { position: { x: 140, y: host.offsetHeight / 2 } });
      expect(nows()).toEqual([20, 70]);
    });

    it("RTL measures from the right edge", async () => {
      const { container } = await render(`<zen-slider aria-label="x" dir="rtl" ${WIDE} />`, { imports });
      const host = container.querySelector("zen-slider") as HTMLElement;
      await realUser.click(host, { position: { x: 50, y: host.offsetHeight / 2 } });
      expect(now(screen.getByRole("slider"))).toBe(75);
    });
  });

  it("two-way [(value)]", async () => {
    @Component({
      imports,
      template: `<zen-slider aria-label="x" [(value)]="v" /><output>{{ v().join(",") }}</output>`,
    })
    class Host {
      v = signal([5]);
    }
    await render(Host);
    screen.getByRole("slider").focus();
    await realUser.keyboard("{ArrowRight}");
    expect(screen.getByRole("status").textContent).toBe("6");
  });

  describe("forms", () => {
    it("reactive forms: value in, value out, disable, touched", async () => {
      const control = new FormControl([30], { nonNullable: true });
      await render(`<zen-slider aria-label="x" [formControl]="control" />`, {
        imports: [Slider, ReactiveFormsModule],
        componentProperties: { control },
      });
      const t = screen.getByRole("slider");
      expect(now(t)).toBe(30);
      t.focus();
      await realUser.keyboard("{ArrowRight}");
      expect(control.value).toEqual([31]);
      control.setValue([70]);
      await vi.waitFor(() => expect(now(t)).toBe(70));
      await realUser.keyboard("{Tab}");
      expect(control.touched).toBe(true);
      control.disable();
      await vi.waitFor(() => expect(t).not.toHaveAttribute("tabindex"));
    });

    it("template forms: [(ngModel)]", async () => {
      @Component({
        imports: [Slider, FormsModule],
        template: `<zen-slider aria-label="x" [(ngModel)]="v" /><output>{{ v.join(",") }}</output>`,
      })
      class Host {
        v = [10, 20];
      }
      await render(Host);
      await vi.waitFor(() => expect(nows()).toEqual([10, 20]));
      screen.getAllByRole("slider")[1]!.focus();
      await realUser.keyboard("{End}");
      await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("10,100"));
    });

    it("signal forms: [formField] round-trips", async () => {
      @Component({
        imports: [Slider, FormField],
        template: `<zen-slider aria-label="x" [formField]="f.price" /><output>{{ model().price.join(",") }}</output>`,
      })
      class Host {
        model = signal({ price: [40] });
        f = form(this.model);
      }
      await render(Host);
      const t = screen.getByRole("slider");
      expect(now(t)).toBe(40);
      t.focus();
      await realUser.keyboard("{PageUp}");
      expect(screen.getByRole("status").textContent).toBe("50");
    });
  });

  describe("native <form>", () => {
    it("name submits each thumb — name[] for a range — and reset restores", async () => {
      const { container } = await render(
        `<form><zen-slider aria-label="v" name="volume" [defaultValue]="[30]" /><zen-slider name="price" [defaultValue]="[10, 90]" /></form>`,
        { imports },
      );
      const formEl = container.querySelector("form")!;
      await vi.waitFor(() => expect(new FormData(formEl).get("volume")).toBe("30"));
      expect(new FormData(formEl).getAll("price[]")).toEqual(["10", "90"]);
      const t = screen.getByRole("slider", { name: "v" });
      t.focus();
      await realUser.keyboard("{End}");
      await vi.waitFor(() => expect(new FormData(formEl).get("volume")).toBe("100"));
      formEl.reset();
      await vi.waitFor(() => expect(now(t)).toBe(30));
      expect(new FormData(formEl).get("volume")).toBe("30");
    });
  });

  it("marks draw ticks and labels, reserve space, and are ignored when vertical", async () => {
    const marks = [{ value: 1, label: "Never" }, { value: 3 }, { value: 5, label: "Always" }];
    const { container } = await render(
      `<zen-slider aria-label="h" [min]="1" [max]="5" [marks]="marks" /><zen-slider aria-label="v" orientation="vertical" [marks]="marks" />`,
      { imports, componentProperties: { marks } },
    );
    const [h, v] = Array.from(container.querySelectorAll("zen-slider"));
    expect(h!.querySelector("[aria-hidden=true]")!.children.length).toBe(3);
    expect(h).toHaveTextContent("NeverAlways");
    expect(h).toHaveClass("zen-mb-7");
    expect((h!.querySelector("[aria-hidden=true]")!.children[1] as HTMLElement).style.left).toBe("50%");
    expect(v!.querySelector("[aria-hidden=true]")).toBeNull();
  });

  it("the range fill spans the thumbs", async () => {
    const { container } = await render(`<zen-slider [defaultValue]="[25, 75]" />`, { imports });
    const range = container.querySelector("zen-slider > span > span") as HTMLElement;
    expect(range.style.left).toBe("25%");
    expect(range.style.right).toBe("25%");
  });

  it("getAriaValueText: each thumb's aria-valuetext is the word for its value, and follows it", async () => {
    const words = ["Never", "Rarely", "Sometimes", "Often", "Always"];
    @Component({
      imports,
      template: `<zen-slider aria-label="How often" [defaultValue]="[3]" [min]="1" [max]="5" [getAriaValueText]="text" />`,
    })
    class Host {
      text = (v: number) => words[v - 1]!;
    }
    await render(Host);
    const thumb = screen.getByRole("slider", { name: "How often" });
    expect(thumb).toHaveAttribute("aria-valuenow", "3");
    expect(thumb).toHaveAttribute("aria-valuetext", "Sometimes");
    thumb.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(thumb).toHaveAttribute("aria-valuetext", "Often");
    await realUser.keyboard("{Home}");
    expect(thumb).toHaveAttribute("aria-valuetext", "Never");
  });

  it("without getAriaValueText there is no aria-valuetext: the number is read", async () => {
    await render(`<zen-slider aria-label="Plain" [defaultValue]="[30]" />`, { imports });
    expect(screen.getByRole("slider", { name: "Plain" })).not.toHaveAttribute("aria-valuetext");
  });
});

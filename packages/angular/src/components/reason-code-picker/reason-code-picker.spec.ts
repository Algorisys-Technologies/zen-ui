import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { ReasonCode } from "@algorisys/zen-ui-core/reason-codes";
import { ReasonCodePicker } from "./reason-code-picker";

const downtime: ReasonCode[] = [
  { id: "m12", code: "M12", label: "Hydraulic pressure low", category: "Mechanical" },
  { id: "m07", code: "M07", label: "Tool breakage", category: "Mechanical" },
  { id: "m03", code: "M03", label: "Jam at infeed", category: "Mechanical" },
  { id: "m21", code: "M21", label: "Lubrication alarm", category: "Mechanical" },
  { id: "e02", code: "E02", label: "Power loss", category: "Electrical" },
  { id: "e05", code: "E05", label: "Sensor fault", category: "Electrical", description: "Light curtain or proximity sensor not reading" },
  { id: "e09", code: "E09", label: "Drive overload", category: "Electrical" },
  { id: "s01", code: "S01", label: "No blanks", category: "Supply" },
  { id: "s04", code: "S04", label: "Waiting for crane", category: "Supply" },
  { id: "s06", code: "S06", label: "Packaging material out", category: "Supply" },
  { id: "q01", code: "Q01", label: "First-off inspection", category: "Quality" },
  { id: "q03", code: "Q03", label: "Dimension out of tolerance", category: "Quality" },
  { id: "o01", code: "O01", label: "No operator", category: "Organisational" },
];
const scrap: ReasonCode[] = [
  { id: "burr", label: "Burr" },
  { id: "scratch", label: "Scratch" },
  { id: "crack", label: "Crack" },
  { id: "dim", label: "Wrong dimension" },
];

const options = () => screen.getAllByRole("option");
const opt = (name: RegExp | string) => screen.getByRole("option", { name });

describe("ReasonCodePicker", () => {
  it("a short uncategorised list: a named listbox, no chips, no search, one tab stop", async () => {
    await render(`<zen-reason-code-picker label="Scrap reason" [reasons]="r" />`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: scrap },
    });
    expect(screen.getByRole("listbox", { name: "Scrap reason" })).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
    expect(options().map((o) => o.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1"]);
    expect(options().every((o) => o.getAttribute("aria-selected") === "false")).toBe(true);
    // A touch target: 56px tall (min-h-14).
    expect(options()[0]!.getBoundingClientRect().height).toBeGreaterThanOrEqual(56);
  });

  it("over 12 reasons with categories: a search box controlling the list and chips with counts", async () => {
    await render(`<zen-reason-code-picker [reasons]="r" />`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: downtime },
    });
    const search = screen.getByRole("searchbox", { name: "Search reasons or type a code" });
    const list = screen.getByRole("listbox", { name: "Reason" });
    await vi.waitFor(() => expect(search).toHaveAttribute("aria-controls", list.id));
    const chips = screen.getAllByRole("button");
    expect(chips.map((c) => c.textContent!.replace(/\s+/g, ""))).toEqual(["All", "Mechanical4", "Electrical3", "Supply3", "Quality2", "Organisational1"]);
    expect(chips[0]).toHaveAttribute("aria-pressed", "true");
    await realUser.click(chips[2]!);
    expect(chips[2]).toHaveAttribute("aria-pressed", "true");
    expect(options().map((o) => o.dataset["reasonId"])).toEqual(["e02", "e05", "e09"]);
    await realUser.click(chips[2]!); // pressing again clears it
    expect(options()).toHaveLength(13);
  });

  it("search matches label, code and description, every word in any order", async () => {
    await render(`<zen-reason-code-picker [reasons]="r" />`, { imports: [ReasonCodePicker], componentProperties: { r: downtime } });
    const search = screen.getByRole("searchbox");
    await realUser.type(search, "m12");
    expect(options().map((o) => o.dataset["reasonId"])).toEqual(["m12"]);
    await realUser.clear(search);
    await realUser.type(search, "low hyd");
    expect(options().map((o) => o.dataset["reasonId"])).toEqual(["m12"]);
    await realUser.clear(search);
    await realUser.type(search, "proximity");
    expect(options().map((o) => o.dataset["reasonId"])).toEqual(["e05"]);
    await realUser.clear(search);
    await realUser.type(search, "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No reason matches “zzz”.")).toBeInTheDocument();
  });

  it("arrow keys move focus without choosing; Enter and Space choose", async () => {
    const change = vi.fn();
    await render(`<zen-reason-code-picker [reasons]="r" (change)="change($event)" style="display: block; width: 360px" />`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: scrap, change },
    });
    options()[0]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(opt("Scratch")).toHaveFocus();
    expect(opt("Scratch")).toHaveAttribute("tabindex", "0");
    expect(opt("Burr")).toHaveAttribute("tabindex", "-1");
    await realUser.keyboard("{End}");
    expect(opt("Wrong dimension")).toHaveFocus();
    await realUser.keyboard("{Home}");
    expect(opt("Burr")).toHaveFocus();
    expect(change).not.toHaveBeenCalled();
    await realUser.keyboard("{ArrowLeft}"); // clamps at the start
    expect(opt("Burr")).toHaveFocus();
    await realUser.keyboard("{ArrowRight}{Enter}");
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0][0]).toEqual({ id: "scratch", reason: scrap[1] });
    expect(opt("Scratch")).toHaveAttribute("aria-selected", "true");
    expect(opt("Scratch")).toHaveClass("zen-border-zen-primary", "zen-bg-zen-primary-soft");
    await realUser.keyboard("{ArrowRight} ");
    expect(change.mock.lastCall![0].id).toBe("crack");
  });

  it("Up and Down move by the row the layout draws", async () => {
    await render(`<zen-reason-code-picker [reasons]="r" style="display: block; width: 400px" />`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: scrap },
    });
    // 400px / 10rem minimum: two per row.
    const tops = options().map((o) => o.offsetTop);
    expect(tops[0]).toBe(tops[1]);
    expect(tops[2]).toBeGreaterThan(tops[0]!);
    options()[0]!.focus();
    await realUser.keyboard("{ArrowDown}");
    expect(opt("Crack")).toHaveFocus();
    await realUser.keyboard("{ArrowUp}");
    expect(opt("Burr")).toHaveFocus();
  });

  it("RTL swaps Left and Right", async () => {
    await render(`<div dir="rtl"><zen-reason-code-picker [reasons]="r" /></div>`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: scrap },
    });
    options()[0]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(opt("Scratch")).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(opt("Burr")).toHaveFocus();
  });

  it("a tap chooses; the selection is the tab stop; a filtered-out selection stays selected and is named", async () => {
    @Component({
      imports: [ReasonCodePicker],
      template: `<zen-reason-code-picker [reasons]="r" [(value)]="v" />`,
    })
    class Host {
      r = downtime;
      v = signal<string | null>("e05");
    }
    const { fixture } = await render(Host);
    expect(opt(/Sensor fault/)).toHaveAttribute("tabindex", "0");
    await realUser.click(screen.getByRole("button", { name: /Supply/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Selected: E05 Sensor fault (hidden by the filter)");
    expect(fixture.componentInstance.v()).toBe("e05");
    await realUser.click(opt(/No blanks/));
    expect(fixture.componentInstance.v()).toBe("s01");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("defaultValue seeds without emitting; searchable and showCategories override the defaults", async () => {
    const valueChange = vi.fn();
    await render(`<zen-reason-code-picker [reasons]="r" defaultValue="crack" searchable [showCategories]="false" (valueChange)="valueChange($event)" />`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: scrap, valueChange },
    });
    expect(opt("Crack")).toHaveAttribute("aria-selected", "true");
    expect(opt("Crack")).toHaveAttribute("tabindex", "0");
    expect(valueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
    await realUser.click(opt("Burr"));
    expect(valueChange).toHaveBeenCalledWith("burr");
  });

  it("the search field's native change never reaches (change)", async () => {
    const change = vi.fn();
    await render(`<zen-reason-code-picker [reasons]="r" (change)="change($event)" />`, {
      imports: [ReasonCodePicker],
      componentProperties: { r: downtime, change },
    });
    const search = screen.getByRole("searchbox");
    await realUser.type(search, "jam");
    search.dispatchEvent(new Event("change", { bubbles: true }));
    expect(change).not.toHaveBeenCalled();
  });

  it("reactive forms and signal forms carry the id", async () => {
    const control = new FormControl<string | null>("dim");
    await render(`<zen-reason-code-picker [reasons]="r" [formControl]="control" />`, {
      imports: [ReasonCodePicker, ReactiveFormsModule],
      componentProperties: { r: scrap, control },
    });
    expect(opt("Wrong dimension")).toHaveAttribute("aria-selected", "true");
    await realUser.click(opt("Burr"));
    expect(control.value).toBe("burr");
    expect(control.touched).toBe(true);
    control.setValue("scratch");
    await vi.waitFor(() => expect(opt("Scratch")).toHaveAttribute("aria-selected", "true"));
  });

  it("signal forms: [formField] round-trips", async () => {
    @Component({
      imports: [ReasonCodePicker, FormField],
      template: `<zen-reason-code-picker [reasons]="r" [formField]="f.reason" /><output>{{ model().reason }}</output>`,
    })
    class Host {
      r = scrap;
      model = signal<{ reason: string | null }>({ reason: null });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    await realUser.click(opt("Crack"));
    expect(screen.getByRole("status").textContent).toBe("crack");
    fixture.componentInstance.model.set({ reason: "burr" });
    await vi.waitFor(() => expect(opt("Burr")).toHaveAttribute("aria-selected", "true"));
  });
});

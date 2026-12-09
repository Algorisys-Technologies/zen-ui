import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { SegmentedButton, SegmentedButtonItem, SplitButton, ToggleButton } from "./button-family";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "../dropdown-menu/dropdown-menu";

const imports = [ToggleButton, SegmentedButton, SegmentedButtonItem, SplitButton, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator];

describe("ToggleButton", () => {
  it("is a native button with aria-pressed, outline by default, toggled by a click", async () => {
    await render(`<button zenToggleButton>Italic</button>`, { imports });
    const btn = screen.getByRole("button", { name: "Italic" });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveAttribute("type", "button");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).toHaveClass("zen-border-zen-primary", "zen-bg-transparent");
    await realUser.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveClass("zen-bg-zen-primary-soft", "zen-text-zen-primary-soft-fg");
    await realUser.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("defaultPressed seeds the state without emitting; the first click emits false", async () => {
    const changed = vi.fn();
    await render(`<button zenToggleButton defaultPressed (pressedChange)="changed($event)">Bold</button>`, {
      imports,
      componentProperties: { changed },
    });
    const btn = screen.getByRole("button", { name: "Bold" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(changed).not.toHaveBeenCalled();
    await realUser.click(btn);
    expect(changed).toHaveBeenCalledExactlyOnceWith(false);
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("[(pressed)] two-way binds", async () => {
    @Component({
      imports: [ToggleButton],
      template: `<button zenToggleButton [(pressed)]="bold">Bold</button><span data-testid="v">{{ bold() }}</span>`,
    })
    class Host {
      bold = signal(true);
    }
    await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Bold" }));
    expect(screen.getByTestId("v")).toHaveTextContent("false");
  });

  it("a caller's preventDefault in (click) keeps the state", async () => {
    await render(`<button zenToggleButton (click)="$event.preventDefault()">Lock</button>`, { imports });
    const btn = screen.getByRole("button", { name: "Lock" });
    await realUser.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps every Button input and merges the caller's class", async () => {
    await render(`<button zenToggleButton variant="soft" color="success" size="xs" class="my-own" defaultPressed>Soft</button>`, { imports });
    const btn = screen.getByRole("button", { name: "Soft" });
    expect(btn).toHaveClass("zen-h-7", "my-own", "zen-bg-zen-primary-soft");
  });

  it("disabled does not toggle", async () => {
    await render(`<button zenToggleButton disabled>Off</button>`, { imports });
    const btn = screen.getByRole("button", { name: "Off" });
    expect(btn).toBeDisabled();
    await realUser.click(btn, { force: true });
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });
});

const segmented = (attrs = 'defaultValue="day"') => `
  <zen-segmented-button aria-label="Range" ${attrs}>
    <button zenSegmentedButtonItem value="day">Day</button>
    <button zenSegmentedButtonItem value="week">Week</button>
    <button zenSegmentedButtonItem value="month">Month</button>
  </zen-segmented-button>`;

describe("SegmentedButton", () => {
  it("is a named radiogroup of radios; defaultValue checks one", async () => {
    await render(segmented(), { imports });
    const group = screen.getByRole("radiogroup", { name: "Range" });
    const radios = screen.getAllByRole("radio");
    expect(group.tagName).toBe("ZEN-SEGMENTED-BUTTON");
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
    expect(radios[0]).toHaveClass("zen-bg-zen-primary-soft", "zen-font-semibold");
    // size sm cascades from the group; ghost is the item's variant.
    expect(radios[1]).toHaveClass("zen-h-8", "zen-bg-transparent");
  });

  it("joins the segments: one outer border, inner dividers, outer corners only", async () => {
    await render(segmented(), { imports });
    const [first, mid, last] = screen.getAllByRole("radio").map((r) => getComputedStyle(r));
    expect(first!.borderLeftWidth).toBe("0px");
    expect(mid!.borderLeftWidth).toBe("1px");
    expect(first!.borderTopRightRadius).toBe("0px");
    expect(first!.borderTopLeftRadius).not.toBe("0px");
    expect(mid!.borderTopLeftRadius).toBe("0px");
    expect(last!.borderTopRightRadius).not.toBe("0px");
    expect(getComputedStyle(screen.getByRole("radiogroup")).borderTopWidth).toBe("1px");
  });

  it("a click selects and emits once; each item is its own tab stop, arrows do nothing (as React)", async () => {
    const changed = vi.fn();
    await render(segmented('defaultValue="day" (valueChange)="changed($event)"'), { imports, componentProperties: { changed } });
    const radios = screen.getAllByRole("radio");
    await realUser.click(radios[2]!);
    expect(changed).toHaveBeenCalledExactlyOnceWith("month");
    expect(radios[2]).toHaveAttribute("aria-checked", "true");
    expect(radios[0]).toHaveAttribute("aria-checked", "false");
    radios[0]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(radios[0]);
    await realUser.keyboard("{Tab}");
    expect(document.activeElement).toBe(radios[1]);
  });

  it("[(value)] two-way binds", async () => {
    @Component({
      imports: [SegmentedButton, SegmentedButtonItem],
      template: `
        <zen-segmented-button aria-label="Range" [(value)]="view">
          <button zenSegmentedButtonItem value="day">Day</button>
          <button zenSegmentedButtonItem value="week">Week</button>
          <button zenSegmentedButtonItem value="month">Month</button>
        </zen-segmented-button>
        <span data-testid="v">{{ view() }}</span>`,
    })
    class Host {
      view = signal("week");
    }
    await render(Host);
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true");
    await realUser.click(screen.getByRole("radio", { name: "Month" }));
    expect(screen.getByTestId("v")).toHaveTextContent("month");
  });

  it("works with a reactive FormControl", async () => {
    const control = new FormControl("week");
    await render(`<zen-segmented-button aria-label="Range" [formControl]="control">
        <button zenSegmentedButtonItem value="day">Day</button>
        <button zenSegmentedButtonItem value="week">Week</button>
      </zen-segmented-button>`, { imports: [...imports, ReactiveFormsModule], componentProperties: { control } });
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true");
    await realUser.click(screen.getByRole("radio", { name: "Day" }));
    expect(control.value).toBe("day");
    control.setValue("week");
    await new Promise((r) => setTimeout(r));
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true");
  });

  it("a count is a chip, inverted when selected, and names the item 'Paid, 4'", async () => {
    await render(`<zen-segmented-button aria-label="Status" defaultValue="all">
        <button zenSegmentedButtonItem value="all" [count]="206">All</button>
        <button zenSegmentedButtonItem value="paid" [count]="4">Paid</button>
        <button zenSegmentedButtonItem value="x" [count]="1" aria-label="Own name">X</button>
        <button zenSegmentedButtonItem value="y" [count]="2"><b>Rich</b></button>
      </zen-segmented-button>`, { imports });
    const all = screen.getByRole("radio", { name: "All, 206" });
    const paid = screen.getByRole("radio", { name: "Paid, 4" });
    expect(all.querySelector("[data-count]")).toHaveClass("zen-bg-zen-primary");
    expect(paid.querySelector("[data-count]")).toHaveClass("zen-bg-zen-muted");
    expect(paid.querySelector(".zen-sr-only")).toHaveTextContent(",");
    expect(screen.getByRole("radio", { name: "Own name" })).toBeInTheDocument();
    // Not plain text: no aria-label; the hidden separator names it.
    const rich = screen.getAllByRole("radio")[3]!;
    expect(rich).not.toHaveAttribute("aria-label");
    await realUser.click(paid);
    expect(paid.querySelector("[data-count]")).toHaveClass("zen-bg-zen-primary");
  });
});

const split = (attrs = "") => `
  <zen-split-button (click)="main()" [menu]="m" ${attrs}>Save</zen-split-button>
  <ng-template #m>
    <zen-dropdown-menu-label>Save options</zen-dropdown-menu-label>
    <zen-dropdown-menu-item (select)="pick('as')">Save as…</zen-dropdown-menu-item>
    <zen-dropdown-menu-separator />
    <zen-dropdown-menu-item variant="destructive" (select)="pick('discard')">Discard</zen-dropdown-menu-item>
  </ng-template>`;

describe("SplitButton", () => {
  it("renders two real buttons: the action, and a menu trigger named 'More actions'", async () => {
    const main = vi.fn();
    await render(split(), { imports, componentProperties: { main, pick: vi.fn() } });
    const action = screen.getByRole("button", { name: "Save" });
    const arrow = screen.getByRole("button", { name: "More actions" });
    expect(arrow).toHaveAttribute("aria-haspopup", "menu");
    expect(arrow).toHaveAttribute("aria-expanded", "false");
    expect(action).toHaveClass("zen-rounded-r-none", "zen-bg-zen-primary");
    expect(arrow).toHaveClass("zen-rounded-l-none", "zen-px-2", "zen-border-l");
    expect(action.parentElement).toBe(document.querySelector("zen-split-button"));
    await realUser.click(action);
    expect(main).toHaveBeenCalledTimes(1);
  });

  it("the arrow opens the menu (aligned to the end) and does NOT run the default action", async () => {
    const main = vi.fn();
    const pick = vi.fn();
    await render(split('style="margin-left: 250px"'), { imports, componentProperties: { main, pick } });
    const arrow = screen.getByRole("button", { name: "More actions" });
    await realUser.click(arrow);
    const menu = await screen.findByRole("menu");
    expect(main).not.toHaveBeenCalled();
    expect(arrow).toHaveAttribute("aria-expanded", "true");
    const host = document.querySelector("zen-split-button")!.getBoundingClientRect();
    expect(Math.abs(menu.getBoundingClientRect().right - host.right)).toBeLessThan(1.5);
    await realUser.click(screen.getByRole("menuitem", { name: "Save as…" }));
    expect(pick).toHaveBeenCalledExactlyOnceWith("as");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(main).not.toHaveBeenCalled();
  });

  it("opens from the keyboard and returns focus to the arrow on Escape", async () => {
    await render(split(), { imports, componentProperties: { main: vi.fn(), pick: vi.fn() } });
    const arrow = screen.getByRole("button", { name: "More actions" });
    arrow.focus();
    await realUser.keyboard("{Enter}");
    await screen.findByRole("menu");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Save as…" }));
    await realUser.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(arrow);
  });

  it("menuLabel names the arrow; disabled disables both halves; variant/size reach both", async () => {
    await render(split('menuLabel="More export options" variant="outline" color="neutral" size="sm" disabled'), {
      imports,
      componentProperties: { main: vi.fn(), pick: vi.fn() },
    });
    const arrow = screen.getByRole("button", { name: "More export options" });
    const action = screen.getByRole("button", { name: "Save" });
    expect(arrow).toBeDisabled();
    expect(action).toBeDisabled();
    expect(arrow).toHaveClass("zen-h-8");
    expect(action).toHaveClass("zen-h-8");
  });

  it("a click on a disabled action (which lands on the wrapper) does not run the default action", async () => {
    const main = vi.fn();
    await render(split("disabled"), { imports, componentProperties: { main, pick: vi.fn() } });
    await realUser.click(screen.getByRole("button", { name: "Save" }), { force: true });
    await realUser.click(screen.getByRole("button", { name: "More actions" }), { force: true });
    expect(main).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

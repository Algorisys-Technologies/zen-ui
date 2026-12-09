import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { SelectableCard, SelectableCardGroup } from "./selectable-card";

const imports = [SelectableCardGroup, SelectableCard];
const GOALS = `
  <zen-selectable-card value="invoice" title="Send invoices"><svg icon width="16" height="16"></svg>Bill customers.</zen-selectable-card>
  <zen-selectable-card value="track" title="Track expenses">Log receipts.</zen-selectable-card>
  <zen-selectable-card value="report" title="File taxes" [disabled]="reportOff">Exports.</zen-selectable-card>`;

const cards = () => screen.getAllByRole("radio");

describe("SelectableCard", () => {
  it("a radiogroup of radio buttons, each named by its title and description; title is no native tooltip", async () => {
    await render(`<zen-selectable-card-group aria-label="Goal" value="track">${GOALS}</zen-selectable-card-group>`, {
      imports,
      componentProperties: { reportOff: false },
    });
    const group = screen.getByRole("radiogroup", { name: "Goal" });
    expect(group.className).toContain("zen-gap-3");
    expect(cards()).toHaveLength(3);
    expect(cards()[0].tagName).toBe("BUTTON");
    expect(cards()[0]).toHaveAccessibleName("Send invoices Bill customers.");
    expect(cards()[1]).toHaveAttribute("aria-checked", "true");
    expect(cards()[1]).toHaveAttribute("data-state", "checked");
    expect(cards()[0]).toHaveAttribute("data-state", "unchecked");
    // The heading is an input, not the host's title attribute.
    expect(document.querySelector("[title]")).toBeNull();
  });

  it("the check indicator is drawn only on the checked card; the selected surface takes the primary border", async () => {
    await render(`<zen-selectable-card-group aria-label="Goal" value="track">${GOALS}</zen-selectable-card-group>`, {
      imports,
      componentProperties: { reportOff: false },
    });
    expect(cards().map((c) => !!c.querySelector("polyline"))).toEqual([false, true, false]);
    expect(getComputedStyle(cards()[1]).borderTopWidth).toBe("2px");
    expect(getComputedStyle(cards()[1]).borderTopColor).not.toBe(getComputedStyle(cards()[0]).borderTopColor);
  });

  it("empty slots take no room: no icon box, no badge, no description without content", async () => {
    await render(
      `<zen-selectable-card-group aria-label="Plan" value="free">
        <zen-selectable-card value="free" title="Free" />
        <zen-selectable-card value="pro" title="Pro"><span badge>Most popular</span>Unlimited.</zen-selectable-card>
      </zen-selectable-card-group>`,
      { imports },
    );
    const [free, pro] = cards();
    const shown = (c: HTMLElement) => [...c.querySelectorAll("span, div")].filter((e) => (e as HTMLElement).offsetParent).length;
    // free: the row, the text column, the title row, the title, the indicator.
    expect(shown(free)).toBe(5);
    expect(free.querySelector(".zen-h-8")!.getBoundingClientRect().width).toBe(0);
    expect(pro.querySelector(".zen-ml-auto")!.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(free.getBoundingClientRect().height).toBeLessThan(pro.getBoundingClientRect().height);
  });

  it("click selects; arrows move and select, skipping a disabled card; one tab stop", async () => {
    const value = signal("invoice");
    @Component({
      selector: "zen-test-host",
      imports,
      template: `
        <zen-selectable-card-group aria-label="Goal" [(value)]="value">
          <zen-selectable-card value="invoice" title="Send invoices">Bill customers.</zen-selectable-card>
          <zen-selectable-card value="track" title="Track expenses">Log receipts.</zen-selectable-card>
          <zen-selectable-card value="report" title="File taxes" [disabled]="reportOff">Exports.</zen-selectable-card>
        </zen-selectable-card-group>
      `,
    })
    class Host {
      value = value;
      reportOff = true;
    }
    await render(Host);
    expect(cards().map((c) => c.tabIndex)).toEqual([0, -1, -1]);
    await realUser.click(cards()[1]);
    expect(value()).toBe("track");
    expect(document.activeElement).toBe(cards()[1]);
    await realUser.keyboard("{ArrowDown}");
    // report is disabled: wraps to invoice.
    expect(value()).toBe("invoice");
    expect(document.activeElement).toBe(cards()[0]);
    expect(cards()[2]).toBeDisabled();
  });

  it("reactive forms: writes, reads, and disables the group", async () => {
    const ctrl = new FormControl("report");
    await render(`<zen-selectable-card-group aria-label="Goal" [formControl]="ctrl">${GOALS}</zen-selectable-card-group>`, {
      imports: [...imports, ReactiveFormsModule],
      componentProperties: { ctrl, reportOff: false },
    });
    expect(cards()[2]).toHaveAttribute("aria-checked", "true");
    await realUser.click(cards()[0]);
    expect(ctrl.value).toBe("invoice");
    ctrl.disable();
    await new Promise((r) => setTimeout(r));
    expect(cards().every((c) => (c as HTMLButtonElement).disabled)).toBe(true);
  });
});

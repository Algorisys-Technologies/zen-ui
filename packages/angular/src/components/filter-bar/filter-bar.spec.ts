import { Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { FilterBar, type FilterBarField } from "./filter-bar";

@Component({
  imports: [FilterBar],
  template: `
    <ng-template #supplierTpl><input data-testid="supplier" placeholder="Any" /></ng-template>
    <ng-template #orderTpl><input data-testid="order" placeholder="Any" /></ng-template>
    <ng-template #cityTpl><input data-testid="city" placeholder="Any" /></ng-template>
    @if (withHandlers) {
      <zen-filter-bar [fields]="fields()" (go)="gos = gos + 1" (clear)="clears = clears + 1" [defaultExpanded]="expanded">
        <span ngProjectAs="[variant]" data-testid="variant">Default view</span>
      </zen-filter-bar>
    } @else {
      <zen-filter-bar [fields]="fields()" [(visibleIds)]="visible" [collapsible]="false" [adaptable]="adaptable" />
    }
  `,
})
class Host {
  withHandlers = true;
  expanded = true;
  adaptable = true;
  gos = 0;
  clears = 0;
  visible = signal<string[] | undefined>(["supplier", "order"]);
  private readonly supplier = viewChild.required<TemplateRef<unknown>>("supplierTpl");
  private readonly order = viewChild.required<TemplateRef<unknown>>("orderTpl");
  private readonly city = viewChild.required<TemplateRef<unknown>>("cityTpl");
  fields = computed<FilterBarField[]>(() => [
    { id: "supplier", label: "Supplier", render: this.supplier() },
    { id: "order", label: "Order number", render: this.order() },
    { id: "city", label: "City", render: this.city(), hiddenByDefault: true },
  ]);
}

describe("FilterBar", () => {
  it("draws the bar as React does: chevron, variant slot, Adapt / Clear / Go, and the labelled fields in a grid", async () => {
    const { container } = await render(Host);
    const bar = container.querySelector("zen-filter-bar")!;
    expect(bar).toHaveClass("zen-flex", "zen-flex-col", "zen-rounded-zen-md", "zen-border", "zen-px-4");
    const chevron = screen.getByRole("button", { name: "Collapse filters" });
    expect(chevron).toHaveAttribute("aria-expanded", "true");
    expect(chevron.querySelector("svg")).toHaveClass("zen-rotate-90");
    expect(screen.getByTestId("variant")).toHaveTextContent("Default view");
    const buttons = within(bar as HTMLElement).getAllByRole("button").map((b) => b.textContent!.trim());
    expect(buttons).toEqual(["", "Adapt filters", "Clear", "Go"]);
    // Each field is a label wrapping its control, so the label names it.
    expect(screen.getByRole("textbox", { name: "Supplier" })).toBe(screen.getByTestId("supplier"));
    expect(screen.getByRole("textbox", { name: "Order number" })).toBeInTheDocument();
    expect(screen.queryByTestId("city")).toBeNull();
    const grid = screen.getByTestId("supplier").closest("label")!.parentElement!;
    expect(getComputedStyle(grid).display).toBe("grid");
    expect(getComputedStyle(grid).gridTemplateColumns).not.toBe("none");
  });

  it("Go and Clear call the caller; the chevron collapses and expands the fields", async () => {
    const { fixture } = await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Go" }));
    await realUser.click(screen.getByRole("button", { name: "Clear" }));
    expect(fixture.componentInstance.gos).toBe(1);
    expect(fixture.componentInstance.clears).toBe(1);
    const chevron = screen.getByRole("button", { name: "Collapse filters" });
    chevron.focus();
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(screen.queryByTestId("supplier")).toBeNull());
    expect(chevron).toHaveAttribute("aria-expanded", "false");
    expect(chevron).toHaveAccessibleName("Expand filters");
    await realUser.keyboard(" ");
    await vi.waitFor(() => expect(screen.getByTestId("supplier")).toBeInTheDocument());
  });

  it("defaultExpanded=false starts collapsed", async () => {
    await render(Host, { componentProperties: { expanded: false } });
    expect(screen.getByRole("button", { name: "Expand filters" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("supplier")).toBeNull();
  });

  it("Adapt filters brings a hidden field in, in declared order, not tick order", async () => {
    await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Adapt filters" }));
    const dialog = screen.getByRole("dialog", { name: "Adapt filters" });
    expect(dialog).toHaveAccessibleDescription("Choose which filters appear on the bar.");
    await realUser.click(within(dialog).getByRole("checkbox", { name: "Supplier" }));
    await realUser.click(within(dialog).getByRole("checkbox", { name: "City" }));
    await realUser.click(within(dialog).getByRole("checkbox", { name: "Supplier" }));
    await realUser.click(within(dialog).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const labels = [...document.querySelectorAll("zen-filter-bar label > span")].map((s) => s.textContent);
    expect(labels).toEqual(["Supplier", "Order number", "City"]);
  });

  it("controlled visibleIds: no Go / Clear without listeners, no chevron; unticking everything shows the hint", async () => {
    const { fixture } = await render(Host, { componentProperties: { withHandlers: false } });
    const bar = document.querySelector("zen-filter-bar") as HTMLElement;
    expect(within(bar).getAllByRole("button").map((b) => b.textContent!.trim())).toEqual(["Adapt filters"]);
    await realUser.click(screen.getByRole("button", { name: "Adapt filters" }));
    const dialog = screen.getByRole("dialog");
    await realUser.click(within(dialog).getByRole("checkbox", { name: "Supplier" }));
    await realUser.click(within(dialog).getByRole("checkbox", { name: "Order number" }));
    await realUser.click(within(dialog).getByRole("button", { name: "OK" }));
    await vi.waitFor(() => expect(fixture.componentInstance.visible()).toEqual([]));
    expect(screen.getByText("No filters shown. Use Adapt filters to add some.")).toBeInTheDocument();
  });

  it("fields render in declared order whatever order visibleIds lists them in", async () => {
    await render(Host, { componentProperties: { withHandlers: false, visible: signal(["city", "order", "supplier"]) } });
    const labels = [...document.querySelectorAll("zen-filter-bar label > span")].map((s) => s.textContent);
    expect(labels).toEqual(["Supplier", "Order number", "City"]);
  });

  it("adaptable=false: no Adapt button and no dialog", async () => {
    await render(Host, { componentProperties: { withHandlers: false, adaptable: false } });
    expect(screen.queryByRole("button", { name: "Adapt filters" })).toBeNull();
    expect(document.querySelector("zen-select-dialog")).toBeNull();
  });
});

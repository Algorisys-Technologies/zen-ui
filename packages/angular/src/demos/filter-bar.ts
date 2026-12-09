import { ChangeDetectionStrategy, Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { FilterBar, type FilterBarField } from "../components/filter-bar/filter-bar";
import { Input } from "../components/input/input";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const CODE = {
  bar: `<ng-template #supplierField><input zenInput [value]="supplier()" (input)="supplier.set($any($event.target).value)" placeholder="Any" /></ng-template>
<!-- …one template per field… -->

fields = computed<FilterBarField[]>(() => [
  { id: "supplier", label: "Supplier", render: this.supplierField() },
  { id: "order", label: "Order number", render: this.orderField() },
  { id: "city", label: "City", render: this.cityField(), hiddenByDefault: true },
]);

<zen-filter-bar
  [fields]="fields()"
  (go)="runQuery({ supplier: supplier(), order: order(), city: city() })"
  (clear)="supplier.set(''); order.set(''); city.set('')"
>
  <zen-badge ngProjectAs="[variant]">Default view</zen-badge>
</zen-filter-bar>`,
  controlled: `visibleIds = signal(["supplier", "order"]);

<zen-filter-bar
  [fields]="fields()"
  [(visibleIds)]="visibleIds"
  [collapsible]="false"
/>`,
};

/**
 * FilterBar demo — the same sections and examples as React's demos/filter-bar.tsx.
 * The bar collects and reveals; it does not filter — so the sections show what
 * the caller gets on Go, not a fake filtered table.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBar, Input, Badge, CodeExample],
  template: `
    <ng-template #supplierField><input zenInput [value]="supplier()" (input)="supplier.set($any($event.target).value)" placeholder="Any" /></ng-template>
    <ng-template #orderField><input zenInput [value]="order()" (input)="order.set($any($event.target).value)" placeholder="Any" /></ng-template>
    <ng-template #cityField><input zenInput [value]="city()" (input)="city.set($any($event.target).value)" placeholder="Any" /></ng-template>

    <div class="demo-page">
      <h1>FilterBar</h1>
      <p class="lede">
        The structured filter area above a table — the gap analysis calls the List Report unbuildable without it. Fields
        are <em>data</em> with a <code>render</code> template, not children, so every binding can build the Adapt filters
        list from the same source. <strong>Adapt filters</strong> is a <code>SelectDialog</code> over the field labels,
        because picking which filters are visible is exactly a searchable multi-select. The bar never filters anything
        itself: <code>(go)</code> is your cue to run the query.
      </p>

      <section class="demo-section">
        <h2>1. Fields, Go, and Adapt filters</h2>
        <zen-code-example
          title="FilterBar with a hidden-by-default field"
          description="City is hiddenByDefault, so it starts off the bar — open Adapt filters and tick it to bring it in. Fields always render in the order you declared them, not the order they were ticked. Collapse the bar with the chevron."
          [code]="code.bar"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-filter-bar [fields]="fields()" (go)="go()" (clear)="clear()">
              <zen-badge ngProjectAs="[variant]">Default view</zen-badge>
            </zen-filter-bar>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              onGo → <code>{{ ran() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled visibility</h2>
        <zen-code-example
          title="visibleIds + onVisibleIdsChange"
          description="Take over which fields are shown so the choice can be persisted — this is the seam a variant / saved-view feature would plug into later."
          [code]="code.controlled"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-filter-bar [fields]="fields()" [(visibleIds)]="visibleIds" [collapsible]="false" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              visibleIds → <code>{{ visibleIds().join(", ") || "none" }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class FilterBarDemo {
  protected readonly code = CODE;
  protected readonly supplier = signal("");
  protected readonly order = signal("");
  protected readonly city = signal("");
  protected readonly ran = signal("—");
  protected readonly visibleIds = signal<string[]>(["supplier", "order"]);

  private readonly supplierField = viewChild.required<TemplateRef<unknown>>("supplierField");
  private readonly orderField = viewChild.required<TemplateRef<unknown>>("orderField");
  private readonly cityField = viewChild.required<TemplateRef<unknown>>("cityField");
  protected readonly fields = computed<FilterBarField[]>(() => [
    { id: "supplier", label: "Supplier", render: this.supplierField() },
    { id: "order", label: "Order number", render: this.orderField() },
    { id: "city", label: "City", render: this.cityField(), hiddenByDefault: true },
  ]);

  protected go(): void {
    this.ran.set(`supplier="${this.supplier()}" order="${this.order()}" city="${this.city()}"`);
  }
  protected clear(): void {
    this.supplier.set("");
    this.order.set("");
    this.city.set("");
    this.ran.set("—");
  }
}

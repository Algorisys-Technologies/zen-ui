import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  FlexibleColumnLayout,
  type FlexibleColumnLayoutChangeDetail,
  type FlexibleColumnLayoutType,
} from "../components/flexible-column-layout/flexible-column-layout";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

/**
 * FlexibleColumnLayout demo — the same sections as React's
 * demos/flexible-column-layout.tsx. Every section pins the layout to a
 * fixed-height box: the component fills its parent and never grows it.
 *
 * React's Panel / OrderList / OrderDetail / LineItemDetail helpers are
 * `<ng-template>`s here, stamped into the column slots.
 */

const LAYOUTS: FlexibleColumnLayoutType[] = [
  "OneColumn",
  "TwoColumnsBeginExpanded",
  "TwoColumnsMidExpanded",
  "ThreeColumnsMidExpanded",
  "ThreeColumnsEndExpanded",
  "MidColumnFullScreen",
  "EndColumnFullScreen",
];

const ORDERS = [
  { id: "SO-4711", customer: "Northwind Traders", total: "12,480.00", status: "Open" },
  { id: "SO-4712", customer: "Contoso Ltd", total: "3,910.50", status: "Shipped" },
  { id: "SO-4713", customer: "Fabrikam Inc", total: "27,004.20", status: "Open" },
  { id: "SO-4714", customer: "Adventure Works", total: "880.00", status: "Blocked" },
  { id: "SO-4715", customer: "Tailspin Toys", total: "6,150.75", status: "Shipped" },
  { id: "SO-4716", customer: "Wide World Importers", total: "19,220.00", status: "Open" },
  { id: "SO-4717", customer: "Proseware GmbH", total: "45,600.00", status: "Open" },
  { id: "SO-4718", customer: "Litware Inc", total: "2,300.10", status: "Shipped" },
];

const LINE_ITEMS = [
  { id: "10", material: "Hydraulic pump HP-200", qty: 4, net: "3,200.00" },
  { id: "20", material: "Seal kit SK-14", qty: 12, net: "480.00" },
  { id: "30", material: "Control valve CV-9", qty: 2, net: "5,400.00" },
  { id: "40", material: "Pressure sensor PS-3", qty: 6, net: "1,860.00" },
  { id: "50", material: "Coupling C-77", qty: 20, net: "1,540.00" },
];

const FILLER = Array.from({ length: 40 }, (_, i) => i + 1);

const CODE = {
  states: `layout = signal<FlexibleColumnLayoutType>("ThreeColumnsMidExpanded");

<zen-flexible-column-layout
  [layout]="layout()"
  (layoutChange)="console.log($event.layout, $event.maxColumnsCount, $event.visibleColumns)"
>
  <order-list startColumn />
  <order-detail midColumn />
  <line-item-detail endColumn />
</zen-flexible-column-layout>`,
  nav: `<zen-flexible-column-layout [layout]="navLayout()">
  <order-list startColumn (select)="navLayout.set('TwoColumnsMidExpanded')" />
  <order-detail midColumn (select)="navLayout.set('ThreeColumnsEndExpanded')" />
  <line-item-detail endColumn />
</zen-flexible-column-layout>`,
  responsive: `<!-- identical inputs, different parents -->
<div style="width: 420px">
  <zen-flexible-column-layout layout="ThreeColumnsMidExpanded">…</zen-flexible-column-layout>
</div>`,
  scroll: `<div style="height: 300px">
  <zen-flexible-column-layout layout="ThreeColumnsMidExpanded">…</zen-flexible-column-layout>
</div>`,
};

const PANEL_HEADER =
  "zen-sticky zen-top-0 zen-z-10 zen-flex zen-shrink-0 zen-items-center zen-justify-between zen-gap-2 zen-border-b zen-border-zen-border zen-bg-zen-background zen-px-3 zen-py-2";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FlexibleColumnLayout, Button, NgTemplateOutlet, CodeExample],
  template: `
    <!-- Column chrome: a sticky header over a scrolling body. -->
    <ng-template #panelHead let-title let-subtitle="subtitle">
      <div class="zen-min-w-0">
        <div class="zen-truncate zen-text-sm zen-font-semibold">{{ title }}</div>
        @if (subtitle) {
          <div class="zen-truncate zen-text-xs zen-text-zen-muted-fg">{{ subtitle }}</div>
        }
      </div>
    </ng-template>

    <ng-template #orderList let-select="select">
      <header [class]="panelHeader">
        <ng-container *ngTemplateOutlet="panelHead; context: { $implicit: 'Orders', subtitle: orders.length + ' items' }" />
      </header>
      <div class="zen-flex-1 zen-p-3">
        <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-1 zen-p-0">
          @for (o of orders; track o.id) {
            <li>
              <button type="button" (click)="select?.()" class="zen-w-full zen-rounded-zen-sm zen-border zen-border-transparent zen-bg-transparent zen-px-2 zen-py-1.5 zen-text-left hover:zen-bg-zen-muted">
                <div class="zen-truncate zen-text-sm zen-font-medium">{{ o.customer }}</div>
                <div class="zen-text-xs zen-text-zen-muted-fg">{{ o.id }} · {{ o.status }}</div>
              </button>
            </li>
          }
        </ul>
      </div>
    </ng-template>

    <ng-template #orderDetail let-select="select" let-back="back">
      <header [class]="panelHeader">
        <ng-container *ngTemplateOutlet="panelHead; context: { $implicit: 'SO-4713 — Fabrikam Inc', subtitle: 'Open · 27,004.20' }" />
        @if (back) {
          <button zenButton type="button" size="sm" variant="ghost" (click)="back()">Back</button>
        }
      </header>
      <div class="zen-flex-1 zen-p-3">
        <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-1 zen-p-0">
          @for (i of lineItems; track i.id) {
            <li>
              <button type="button" (click)="select?.()" class="zen-w-full zen-rounded-zen-sm zen-border zen-border-transparent zen-bg-transparent zen-px-2 zen-py-1.5 zen-text-left hover:zen-bg-zen-muted">
                <div class="zen-truncate zen-text-sm zen-font-medium">{{ i.material }}</div>
                <div class="zen-text-xs zen-text-zen-muted-fg">Item {{ i.id }} · {{ i.qty }} pc · {{ i.net }}</div>
              </button>
            </li>
          }
        </ul>
      </div>
    </ng-template>

    <ng-template #lineItem let-close="close">
      <header [class]="panelHeader">
        <ng-container *ngTemplateOutlet="panelHead; context: { $implicit: 'Item 30', subtitle: 'Control valve CV-9' }" />
        @if (close) {
          <button zenButton type="button" size="sm" variant="ghost" (click)="close()">Close</button>
        }
      </header>
      <div class="zen-flex-1 zen-p-3">
        <dl class="zen-m-0 zen-grid zen-grid-cols-2 zen-gap-x-2 zen-gap-y-1 zen-text-xs">
          <dt class="zen-text-zen-muted-fg">Quantity</dt>
          <dd class="zen-m-0">2 pc</dd>
          <dt class="zen-text-zen-muted-fg">Net value</dt>
          <dd class="zen-m-0">5,400.00</dd>
          <dt class="zen-text-zen-muted-fg">Plant</dt>
          <dd class="zen-m-0">1010 Hamburg</dd>
          <dt class="zen-text-zen-muted-fg">Delivery</dt>
          <dd class="zen-m-0">2026-08-03</dd>
        </dl>
      </div>
    </ng-template>

    <ng-template #filler let-title>
      <header [class]="panelHeader">
        <ng-container *ngTemplateOutlet="panelHead; context: { $implicit: title, subtitle: '40 rows' }" />
      </header>
      <div class="zen-flex-1 zen-p-3">
        <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-1 zen-p-0">
          @for (n of fillerRows; track n) {
            <li class="zen-rounded-zen-sm zen-bg-zen-muted zen-px-2 zen-py-1.5 zen-text-xs">{{ title }} row {{ n }}</li>
          }
        </ul>
      </div>
    </ng-template>

    <div class="demo-page">
      <h1>FlexibleColumnLayout</h1>
      <p class="lede">
        The master-detail frame: one to three columns for list → detail → detail, each independently scrollable,
        collapsing as room runs out. The layout names are SAP's verbatim — the layout state machine is what apps drive,
        so <code>ThreeColumnsMidExpanded</code> means here exactly what it means there. Collapse is measured on the
        <em>container</em>, not the window, so the component behaves the same inside a split pane or a builder canvas.
      </p>

      <section class="demo-section">
        <h2>1. The layout state machine</h2>
        <zen-code-example
          title="Seven named layouts"
          description="The component is controlled: it never changes \`layout\` itself. (layoutChange) reports what was actually rendered — including the responsive tier."
          [code]="code.states"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <div class="zen-flex zen-flex-wrap zen-gap-1">
              @for (l of layouts; track l) {
                <button
                  zenButton
                  type="button"
                  size="sm"
                  [variant]="l === layout() ? 'solid' : 'outline'"
                  [color]="l === layout() ? 'primary' : 'neutral'"
                  (click)="layout.set(l)"
                >
                  {{ l }}
                </button>
              }
            </div>
            <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 360px; width: 100%">
              <zen-flexible-column-layout [layout]="layout()" (layoutChange)="detail.set($event)">
                <div startColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderList" /></div>
                <div midColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderDetail" /></div>
                <div endColumn class="zen-contents"><ng-container *ngTemplateOutlet="lineItem" /></div>
              </zen-flexible-column-layout>
            </div>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              (layoutChange) → layout: <code>{{ detail()?.layout ?? "—" }}</code> · maxColumnsCount:
              <code>{{ detail()?.maxColumnsCount ?? "—" }}</code> · visibleColumns:
              <code>{{ detail()?.visibleColumns?.join(", ") || "—" }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Master-detail navigation</h2>
        <zen-code-example
          title="A router drives the layout"
          description="Pick an order to open the detail, pick a line item to open the third column. Back walks the state machine down again."
          [code]="code.nav"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 360px; width: 100%">
            <zen-flexible-column-layout [layout]="navLayout()">
              <div startColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderList; context: { select: toDetail }" /></div>
              <div midColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderDetail; context: { select: toItem, back: toList }" /></div>
              <div endColumn class="zen-contents"><ng-container *ngTemplateOutlet="lineItem; context: { close: toDetail }" /></div>
            </zen-flexible-column-layout>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Responsive collapse — measured on the container</h2>
        <zen-code-example
          title="Same layout, three container widths"
          description="A column needs ~300px, so the container takes as many as it can afford: under 900px the start column drops, under 600px only the most-recently-navigated column survives. No media query is involved — a ResizeObserver watches the layout's own box."
          [code]="code.responsive"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-3">
            <div>
              <p class="zen-mb-1 zen-mt-0 zen-text-xs zen-text-zen-muted-fg">720px — two columns, start dropped</p>
              <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 260px; width: 720px">
                <zen-flexible-column-layout layout="ThreeColumnsMidExpanded">
                  <div startColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderList" /></div>
                  <div midColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderDetail" /></div>
                  <div endColumn class="zen-contents"><ng-container *ngTemplateOutlet="lineItem" /></div>
                </zen-flexible-column-layout>
              </div>
            </div>
            <div>
              <p class="zen-mb-1 zen-mt-0 zen-text-xs zen-text-zen-muted-fg">420px — one column, the end column wins</p>
              <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 260px; width: 420px">
                <zen-flexible-column-layout layout="ThreeColumnsMidExpanded">
                  <div startColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderList" /></div>
                  <div midColumn class="zen-contents"><ng-container *ngTemplateOutlet="orderDetail" /></div>
                  <div endColumn class="zen-contents"><ng-container *ngTemplateOutlet="lineItem" /></div>
                </zen-flexible-column-layout>
              </div>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. The columns scroll — the page does not</h2>
        <zen-code-example
          title="Pinned height, three independent scrollers"
          description="The root is h-full + overflow-hidden, never min-h-*: min-height is a floor, not a ceiling, and a root that can grow means the inner scrollers never scroll and the page sprouts a second scrollbar."
          [code]="code.scroll"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 300px; width: 100%">
            <zen-flexible-column-layout layout="ThreeColumnsMidExpanded">
              <div startColumn class="zen-contents"><ng-container *ngTemplateOutlet="filler; context: { $implicit: 'Start' }" /></div>
              <div midColumn class="zen-contents"><ng-container *ngTemplateOutlet="filler; context: { $implicit: 'Mid' }" /></div>
              <div endColumn class="zen-contents"><ng-container *ngTemplateOutlet="filler; context: { $implicit: 'End' }" /></div>
            </zen-flexible-column-layout>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class FlexibleColumnLayoutDemo {
  protected readonly code = CODE;
  protected readonly layouts = LAYOUTS;
  protected readonly orders = ORDERS;
  protected readonly lineItems = LINE_ITEMS;
  protected readonly fillerRows = FILLER;
  protected readonly panelHeader = PANEL_HEADER;
  protected readonly layout = signal<FlexibleColumnLayoutType>("ThreeColumnsMidExpanded");
  protected readonly detail = signal<FlexibleColumnLayoutChangeDetail | null>(null);
  protected readonly navLayout = signal<FlexibleColumnLayoutType>("OneColumn");
  protected readonly toDetail = () => this.navLayout.set("TwoColumnsMidExpanded");
  protected readonly toItem = () => this.navLayout.set("ThreeColumnsEndExpanded");
  protected readonly toList = () => this.navLayout.set("OneColumn");
}

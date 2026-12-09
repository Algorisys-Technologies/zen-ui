import { ChangeDetectionStrategy, Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { ObjectPageLayout, type ObjectPageSection } from "../components/object-page/object-page";
import { ObjectIdentifier, ObjectMarker, ObjectNumber, ObjectStatus } from "../components/object/object";
import { Icon } from "../components/icon/icon";
import { CodeExample } from "./demo-helpers";

/**
 * ObjectPageLayout demo — the same sections as React's demos/object-page.tsx.
 * Every preview pins its own height: the component is `h-full`, and a
 * container that grows to fit leaves the inner scroller nothing to scroll.
 *
 * Section contents are `<ng-template>`s (a ReactNode inside data is a
 * TemplateRef here); a template can be stamped into any number of pages, so
 * the four pages share them and differ only in their id prefix — a section id
 * is its DOM id and must be unique in the document.
 */

const CODE = {
  anchored: `sections: ObjectPageSection[] = [
  { id: "general", title: "General Information", content: this.generalTpl() },
  { id: "items", title: "Line Items", content: this.itemsTpl() },
  { id: "delivery", title: "Delivery", content: this.deliveryTpl() },
];

<!-- The height must come from the container: the layout is h-full, and a
     container that grows to fit leaves the inner scroller nothing to scroll. -->
<div style="height: 520px">
  <zen-object-page-layout
    title="SO-4711"
    [sections]="sections"
    (selectedSectionChange)="log($event)"
  >
    <order-header header />
  </zen-object-page-layout>
</div>`,
  sub: `sections: ObjectPageSection[] = [
  {
    id: "general",
    title: "General Information",
    subSections: [
      { id: "general-basic", title: "Basic data", content: this.basicTpl() },
      { id: "general-org", title: "Organisational data", content: this.orgTpl() },
    ],
  },
];`,
  controlled: `section = signal("delivery");

<zen-object-page-layout
  title="SO-4711"
  [sections]="sections"
  [selectedSectionId]="section()"
  (selectedSectionChange)="section.set($event)"
/>`,
  bare: `<zen-object-page-layout
  title="SO-4711"
  [sections]="sections"
  [showAnchorBar]="false"
>
  <order-header header />
</zen-object-page-layout>`,
  level: `<zen-object-page-layout
  title="SO-4711"
  [sections]="subSections"
  [headingLevel]="1"
/>`,
};

type Field = { label: string; value: string; status?: "none" | "warning"; number?: string };

const GENERAL: Field[] = [
  { label: "Order number", value: "SO-4711" },
  { label: "Order type", value: "Standard (OR)" },
  { label: "Sales organisation", value: "1000 — Germany" },
  { label: "Distribution channel", value: "10 — Direct sales" },
  { label: "Division", value: "00 — Cross-division" },
  { label: "Currency", value: "EUR" },
  { label: "Incoterms", value: "CIF Hamburg" },
  { label: "Payment terms", value: "Net 30" },
  { label: "Created by", value: "R. Pillai" },
];
const DELIVERY: Field[] = [
  { label: "Ship-to", value: "Nordwind Logistik, Oslo" },
  { label: "Shipping point", value: "1000 — Hamburg" },
  { label: "Route", value: "EU-N-01" },
  { label: "Requested date", value: "28 Jul 2026" },
  { label: "Confirmed date", value: "26 Jul 2026" },
  { label: "Delivery block", value: "None", status: "none" },
];
const BILLING: Field[] = [
  { label: "Billing block", value: "Price review", status: "warning" },
  { label: "Invoice", value: "90012345" },
  { label: "Net value", value: "", number: "128,400.00" },
  { label: "Tax", value: "", number: "24,396.00" },
  { label: "Terms", value: "Net 30" },
  { label: "Dunning level", value: "0" },
];
const BASIC: Field[] = [
  { label: "Order number", value: "SO-4711" },
  { label: "Order type", value: "Standard (OR)" },
  { label: "Currency", value: "EUR" },
];
const ORG: Field[] = [
  { label: "Sales organisation", value: "1000 — Germany" },
  { label: "Distribution channel", value: "10 — Direct sales" },
  { label: "Division", value: "00 — Cross-division" },
];
const LINES: [string, string, string][] = [
  ["10", "Titanium Bracket 50×20", "48,000.00"],
  ["20", "Stainless Fastener M8", "12,400.00"],
  ["30", "Assembly Service", "18,000.00"],
  ["40", "Protective Coating", "24,000.00"],
  ["50", "Packaging, export grade", "6,000.00"],
  ["60", "Freight, Hamburg → Oslo", "20,000.00"],
];
const FILES = ["Purchase order.pdf", "Drawing rev-C.dwg", "Certificate of origin.pdf"];
const HISTORY = [
  ["14 Jul 2026", "Order created by R. Pillai"],
  ["18 Jul 2026", "Credit check passed"],
  ["26 Jul 2026", "Goods issued from Hamburg"],
  ["29 Jul 2026", "Delivered, signed by K. Halvorsen"],
];

type Tpl = TemplateRef<unknown> | undefined;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, ObjectPageLayout, ObjectIdentifier, ObjectNumber, ObjectStatus, ObjectMarker, Icon, CodeExample],
  template: `
    <ng-template #gridTpl let-fields>
      <div class="zen-grid zen-grid-cols-2 zen-gap-4 md:zen-grid-cols-3">
        @for (f of fields; track f.label) {
          <div class="zen-flex zen-flex-col zen-gap-0.5">
            <span class="zen-text-xs zen-text-zen-muted-fg">{{ f.label }}</span>
            <span class="zen-text-sm">
              @if (f.status) {
                <zen-object-status [state]="f.status">{{ f.value }}</zen-object-status>
              } @else if (f.number) {
                <zen-object-number [value]="f.number" unit="EUR" />
              } @else {
                {{ f.value }}
              }
            </span>
          </div>
        }
      </div>
    </ng-template>
    <ng-template #generalTpl><ng-container *ngTemplateOutlet="gridTpl; context: { $implicit: general }" /></ng-template>
    <ng-template #deliveryTpl><ng-container *ngTemplateOutlet="gridTpl; context: { $implicit: delivery }" /></ng-template>
    <ng-template #billingTpl><ng-container *ngTemplateOutlet="gridTpl; context: { $implicit: billing }" /></ng-template>
    <ng-template #basicTpl><ng-container *ngTemplateOutlet="gridTpl; context: { $implicit: basic }" /></ng-template>
    <ng-template #orgTpl><ng-container *ngTemplateOutlet="gridTpl; context: { $implicit: org }" /></ng-template>
    <ng-template #itemsTpl>
      <table class="zen-w-full zen-border-collapse zen-text-sm">
        <thead>
          <tr class="zen-text-left zen-text-xs zen-text-zen-muted-fg">
            <th class="zen-py-1 zen-font-medium">Item</th>
            <th class="zen-py-1 zen-font-medium">Material</th>
            <th class="zen-py-1 zen-text-right zen-font-medium">Net value</th>
          </tr>
        </thead>
        <tbody>
          @for (r of lines; track r[0]) {
            <tr class="zen-border-t zen-border-zen-border">
              <td class="zen-py-1.5">{{ r[0] }}</td>
              <td class="zen-py-1.5">{{ r[1] }}</td>
              <td class="zen-py-1.5 zen-text-right zen-tabular-nums">{{ r[2] }}</td>
            </tr>
          }
        </tbody>
      </table>
    </ng-template>
    <ng-template #attachmentsTpl>
      <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-2 zen-p-0 zen-text-sm">
        @for (f of files; track f) {
          <li class="zen-flex zen-items-center zen-gap-2">
            <svg zenIcon name="file" [size]="14" class="zen-text-zen-muted-fg"></svg>
            {{ f }}
          </li>
        }
      </ul>
    </ng-template>
    <ng-template #soldTpl>
      <div class="zen-flex zen-flex-col zen-gap-0.5">
        <span class="zen-text-xs zen-text-zen-muted-fg">Customer</span>
        <span class="zen-text-sm">Nordwind Logistik GmbH (0000102345)</span>
      </div>
    </ng-template>
    <ng-template #shipTpl>
      <div class="zen-flex zen-flex-col zen-gap-0.5">
        <span class="zen-text-xs zen-text-zen-muted-fg">Customer</span>
        <span class="zen-text-sm">Nordwind Oslo Terminal (0000102377)</span>
      </div>
    </ng-template>
    <ng-template #historyTpl>
      <ol class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-3 zen-p-0 zen-text-sm">
        @for (h of history; track h[0]) {
          <li class="zen-flex zen-gap-3">
            <span class="zen-w-24 zen-shrink-0 zen-text-xs zen-text-zen-muted-fg">{{ h[0] }}</span>
            <span>{{ h[1] }}</span>
          </li>
        }
      </ol>
    </ng-template>
    <ng-template #orderHeaderTpl>
      <div class="zen-flex zen-flex-wrap zen-items-start zen-justify-between zen-gap-4">
        <div class="zen-flex zen-flex-col zen-gap-2">
          <zen-object-identifier title="Titanium Bracket, 50×20mm" text="Sold-to: Nordwind Logistik GmbH" />
          <div class="zen-flex zen-items-center zen-gap-3">
            <zen-object-status state="success" stateAnnouncement="Status">Delivered</zen-object-status>
            <zen-object-marker type="favorite" showLabel />
            <span class="zen-inline-flex zen-items-center zen-gap-1 zen-text-xs zen-text-zen-muted-fg">
              <svg zenIcon name="calendar" [size]="12"></svg>
              Created 14 Jul 2026
            </span>
          </div>
        </div>
        <zen-object-number value="128,400.00" unit="EUR" state="success" emphasized />
      </div>
    </ng-template>

    <div class="demo-page">
      <h1>ObjectPageLayout</h1>
      <p class="lede">
        The object detail page: a title bar that stays, an object header that scrolls away, and a sticky anchor bar
        whose links stay in sync with the section you are reading. <code>sections</code> is data rather than children —
        the anchor bar has to render the whole list before any section is on screen, and the scroll-spy needs an element
        per section to observe. Both would otherwise mean rebuilding the list out of the DOM on every scroll.
      </p>

      <section class="demo-section">
        <h2>1. Anchored sections, synced to the scroll</h2>
        <zen-code-example
          title="Click an anchor; then scroll the content"
          description="Clicking scrolls the section to just under the bar. Scrolling by hand moves the current anchor — an IntersectionObserver rooted at the content scroller, not the window (this demo shell's .app-content owns page scrolling, so a window-based spy would never fire)."
          [previewStyle]="{ display: 'block' }"
          [code]="code.anchored"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 520px">
            <zen-object-page-layout title="SO-4711" [sections]="sections()">
              <div header><ng-container *ngTemplateOutlet="orderHeaderTpl" /></div>
              <zen-object-status state="info">Open</zen-object-status>
            </zen-object-page-layout>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Sub-sections</h2>
        <zen-code-example
          title="A section can be split into labelled sub-sections"
          description="Sub-sections render inside their section with their own heading and id, so they can be linked to directly. The anchor bar stays at section level — a per-section sub-menu is not implemented."
          [previewStyle]="{ display: 'block' }"
          [code]="code.sub"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 420px">
            <zen-object-page-layout title="SO-4711 — details" [sections]="subSections()" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Controlled selection</h2>
        <zen-code-example
          title="selectedSectionId is a command, not a mirror"
          description="Setting it scrolls there. (selectedSectionChange) fires for both a click and a scroll, so the two stay in step without fighting."
          [previewStyle]="{ display: 'block' }"
          [code]="code.controlled"
        >
          <div class="zen-flex zen-flex-col zen-gap-3">
            <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2 zen-text-sm">
              <span class="zen-text-zen-muted-fg">Jump to:</span>
              @for (s of controlledSections(); track s.id) {
                <button
                  type="button"
                  (click)="section.set(s.id)"
                  class="zen-cursor-pointer zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-2 zen-py-1 zen-text-xs hover:zen-bg-zen-muted"
                >
                  {{ s.title }}
                </button>
              }
              <span class="zen-ml-auto zen-text-xs zen-text-zen-muted-fg">
                selectedSectionId: <code>{{ section() }}</code>
              </span>
            </div>
            <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 420px">
              <zen-object-page-layout
                title="SO-4711"
                [sections]="controlledSections()"
                [selectedSectionId]="section()"
                (selectedSectionChange)="section.set($event)"
              />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Without the anchor bar</h2>
        <zen-code-example
          title="[showAnchorBar]=&quot;false&quot;"
          description="Sections still render as labelled regions and the header still scrolls — there is just nothing to anchor to. For a short object with two sections, the bar is noise."
          [previewStyle]="{ display: 'block' }"
          [code]="code.bare"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 360px">
            <zen-object-page-layout title="SO-4711" [sections]="bareSections()" [showAnchorBar]="false">
              <div header><ng-container *ngTemplateOutlet="orderHeaderTpl" /></div>
            </zen-object-page-layout>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Heading level</h2>
        <zen-code-example
          title="[headingLevel]=&quot;1&quot;"
          description="When the object page IS the page, its title is the page's h1, sections are h2 and sub-sections h3, so the outline starts at the top and never skips. The default, 2, suits an object page inside a page that already has its h1."
          [previewStyle]="{ display: 'block' }"
          [code]="code.level"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="height: 360px">
            <zen-object-page-layout title="SO-4711" [sections]="levelSections()" [headingLevel]="1" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ObjectPageDemo {
  protected readonly code = CODE;
  protected readonly general = GENERAL;
  protected readonly delivery = DELIVERY;
  protected readonly billing = BILLING;
  protected readonly basic = BASIC;
  protected readonly org = ORG;
  protected readonly lines = LINES;
  protected readonly files = FILES;
  protected readonly history = HISTORY;
  protected readonly section = signal("ctl-delivery");

  private readonly generalTpl = viewChild<TemplateRef<unknown>>("generalTpl");
  private readonly itemsTpl = viewChild<TemplateRef<unknown>>("itemsTpl");
  private readonly deliveryTpl = viewChild<TemplateRef<unknown>>("deliveryTpl");
  private readonly billingTpl = viewChild<TemplateRef<unknown>>("billingTpl");
  private readonly attachmentsTpl = viewChild<TemplateRef<unknown>>("attachmentsTpl");
  private readonly basicTpl = viewChild<TemplateRef<unknown>>("basicTpl");
  private readonly orgTpl = viewChild<TemplateRef<unknown>>("orgTpl");
  private readonly soldTpl = viewChild<TemplateRef<unknown>>("soldTpl");
  private readonly shipTpl = viewChild<TemplateRef<unknown>>("shipTpl");
  private readonly historyTpl = viewChild<TemplateRef<unknown>>("historyTpl");

  private makeSections(p: string): ObjectPageSection[] {
    const t = (tpl: Tpl) => tpl ?? "";
    return [
      { id: p + "general", title: "General Information", content: t(this.generalTpl()) },
      { id: p + "items", title: "Line Items", content: t(this.itemsTpl()) },
      { id: p + "delivery", title: "Delivery", content: t(this.deliveryTpl()) },
      { id: p + "billing", title: "Billing", content: t(this.billingTpl()) },
      { id: p + "attachments", title: "Attachments", content: t(this.attachmentsTpl()) },
    ];
  }

  private makeSubSections(p: string): ObjectPageSection[] {
    const t = (tpl: Tpl) => tpl ?? "";
    return [
      {
        id: p + "sub-general",
        title: "General Information",
        subSections: [
          { id: p + "sub-general-basic", title: "Basic data", content: t(this.basicTpl()) },
          { id: p + "sub-general-org", title: "Organisational data", content: t(this.orgTpl()) },
        ],
      },
      {
        id: p + "sub-partners",
        title: "Business Partners",
        subSections: [
          { id: p + "sub-partners-sold", title: "Sold-to party", content: t(this.soldTpl()) },
          { id: p + "sub-partners-ship", title: "Ship-to party", content: t(this.shipTpl()) },
        ],
      },
      { id: p + "sub-history", title: "History", content: t(this.historyTpl()) },
    ];
  }

  protected readonly sections = computed(() => this.makeSections(""));
  protected readonly controlledSections = computed(() => this.makeSections("ctl-"));
  protected readonly bareSections = computed(() => this.makeSections("bare-"));
  protected readonly subSections = computed(() => this.makeSubSections(""));
  protected readonly levelSections = computed(() => this.makeSubSections("level-"));
}

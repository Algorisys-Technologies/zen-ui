import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { DynamicPage, DynamicPageFooter, DynamicPageHeader, DynamicPageTitle } from "../components/dynamic-page/dynamic-page";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/breadcrumb/breadcrumb";
import { Button } from "../components/button/button";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

/**
 * DynamicPage demo — the same sections as React's demos/dynamic-page.tsx.
 * Every section gives the page an explicit HEIGHT: a page free to grow to its
 * content never scrolls and so never snaps.
 */

const CODE = {
  snap: `<zen-dynamic-page class="zen-h-[420px] zen-rounded-zen-md zen-border zen-border-zen-border">
  <zen-dynamic-page-title heading="Order 4711" subheading="Acme Corporation">
    <button zenButton actions size="sm" variant="solid" color="primary">Save</button>
  </zen-dynamic-page-title>
  <zen-dynamic-page-header aria-label="Order details">
    <header-facts />
  </zen-dynamic-page-header>
  <rows />
</zen-dynamic-page>`,
  pin: `<zen-dynamic-page headerPinnable class="zen-h-[420px]">
  <zen-dynamic-page-title heading="Order 4711" subheading="Pin me, then scroll" />
  <zen-dynamic-page-header aria-label="Order details">
    <header-facts />
  </zen-dynamic-page-header>
  <rows />
</zen-dynamic-page>`,
  snapped: `<zen-dynamic-page-title heading="Order 4711">
  <nav zenBreadcrumb breadcrumbs>…</nav>
  <p expandedContent>Created 2 Aug 2026 by R. Pillai</p>
  <zen-badge snappedContent variant="soft" color="success">€ 48,200.00 · Confirmed</zen-badge>
</zen-dynamic-page-title>`,
  footer: `<zen-dynamic-page [showFooter]="showFooter" class="zen-h-[420px]">
  <zen-dynamic-page-title heading="Order 4711" />
  <zen-dynamic-page-header aria-label="Order details"><header-facts /></zen-dynamic-page-header>
  <rows />
  <zen-dynamic-page-footer>
    <button zenButton size="sm" variant="ghost">Cancel</button>
    <button zenButton size="sm" variant="solid" color="primary">Submit</button>
  </zen-dynamic-page-footer>
</zen-dynamic-page>`,
  controlled: `expanded = signal(true);

<zen-dynamic-page
  [(headerExpanded)]="expanded"
  [headerPinnable]="false"
  class="zen-h-[420px]"
>
  …
</zen-dynamic-page>`,
};

const FACTS = [
  { label: "Customer", value: "Acme Corporation" },
  { label: "Delivery", value: "14 Aug 2026" },
  { label: "Net value", value: "€ 48,200.00" },
  { label: "Incoterms", value: "DAP Hamburg" },
];

const ROWS = Array.from({ length: 24 }, (_, i) => ({
  label: `Line item ${String(i + 1).padStart(2, "0")}`,
  value: `€ ${(120 + i * 37).toLocaleString()}.00`,
}));


@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DynamicPage,
    DynamicPageTitle,
    DynamicPageHeader,
    DynamicPageFooter,
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Button,
    NgTemplateOutlet,
    Badge,
    CodeExample,
  ],
  template: `
    <ng-template #factsTpl>
      <div class="zen-grid zen-grid-cols-2 zen-gap-3 sm:zen-grid-cols-4">
        @for (f of factList; track f.label) {
          <div class="zen-min-w-0">
            <div class="zen-text-xs zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ f.label }}</div>
            <div class="zen-truncate zen-text-sm zen-font-medium">{{ f.value }}</div>
          </div>
        }
      </div>
    </ng-template>
    <ng-template #rowsTpl>
      <div class="zen-flex zen-flex-col zen-gap-2 zen-p-4">
        @for (r of rowData; track r.label) {
          <div class="zen-flex zen-items-center zen-justify-between zen-rounded-zen-md zen-border zen-border-zen-border zen-px-3 zen-py-2 zen-text-sm">
            <span>{{ r.label }}</span>
            <span class="zen-text-zen-muted-fg">{{ r.value }}</span>
          </div>
        }
      </div>
    </ng-template>

    <div class="demo-page">
      <h1>DynamicPage</h1>
      <p class="lede">
        A page whose header <strong>snaps</strong> — collapses — as the content scrolls, leaving the title bar sticky
        behind it, plus an optional floating footer. This is the frame under the List Report and Object Page. Snapping
        is driven by the page's own scroll container, never by <code>window</code>, so it works inside any container —
        including this demo shell, where the document itself does not scroll at all.
      </p>

      <section class="demo-section">
        <h2>1. Snapping — scroll the content</h2>
        <zen-code-example
          title="The header collapses; the title stays"
          description="Scroll inside the page. The header content snaps away and the title bar remains fixed at the top. Scroll back to the very top and it expands again."
          [code]="code.snap"
        >
          <zen-dynamic-page class="zen-h-[420px] zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-dynamic-page-title heading="Order 4711" subheading="Acme Corporation">
              <button zenButton actions type="button" size="sm" variant="solid" color="primary">Save</button>
            </zen-dynamic-page-title>
            <zen-dynamic-page-header aria-label="Order details">
              <ng-container [ngTemplateOutlet]="factsTpl" />
            </zen-dynamic-page-header>
            <ng-container [ngTemplateOutlet]="rowsTpl" />
          </zen-dynamic-page>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Pinning holds the header open</h2>
        <zen-code-example
          title="headerPinnable (default true)"
          description="Press the pin in the header's trailing edge, then scroll: the header stays expanded and rides along under the title instead of snapping away. Press it again to release."
          [code]="code.pin"
        >
          <zen-dynamic-page class="zen-h-[420px] zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-dynamic-page-title heading="Order 4711" subheading="Pin me, then scroll" />
            <zen-dynamic-page-header aria-label="Order details (pinnable)">
              <ng-container [ngTemplateOutlet]="factsTpl" />
            </zen-dynamic-page-header>
            <ng-container [ngTemplateOutlet]="rowsTpl" />
          </zen-dynamic-page>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Different title content when snapped</h2>
        <zen-code-example
          title="expandedContent / snappedContent"
          description="The page shows different title content once the header is gone — the facts you would otherwise lose. Scroll to swap the two."
          [code]="code.snapped"
        >
          <zen-dynamic-page class="zen-h-[420px] zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-dynamic-page-title heading="Order 4711">
              <nav zenBreadcrumb breadcrumbs>
                <ol zenBreadcrumbList>
                  <li zenBreadcrumbItem><a zenBreadcrumbLink href="#">Sales</a></li>
                  <li zenBreadcrumbSeparator></li>
                  <li zenBreadcrumbItem><a zenBreadcrumbLink href="#">Orders</a></li>
                  <li zenBreadcrumbSeparator></li>
                  <li zenBreadcrumbItem><span zenBreadcrumbPage>4711</span></li>
                </ol>
              </nav>
              <p expandedContent class="zen-m-0 zen-px-1 zen-text-sm zen-text-zen-muted-fg">Created 2 Aug 2026 by R. Pillai</p>
              <div snappedContent class="zen-px-1 zen-pt-1">
                <zen-badge variant="soft" color="success">€ 48,200.00 · Confirmed</zen-badge>
              </div>
            </zen-dynamic-page-title>
            <zen-dynamic-page-header aria-label="Order details (snapped content)">
              <ng-container [ngTemplateOutlet]="factsTpl" />
            </zen-dynamic-page-header>
            <ng-container [ngTemplateOutlet]="rowsTpl" />
          </zen-dynamic-page>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Floating footer</h2>
        <zen-code-example
          title="DynamicPageFooter + showFooter"
          description="The footer floats above the scrolling content and stays put. showFooter toggles it without unmounting the page."
          [code]="code.footer"
        >
          <zen-dynamic-page class="zen-h-[420px] zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-dynamic-page-title heading="Order 4711" subheading="With a floating footer" />
            <zen-dynamic-page-header aria-label="Order details (footer)">
              <ng-container [ngTemplateOutlet]="factsTpl" />
            </zen-dynamic-page-header>
            <ng-container [ngTemplateOutlet]="rowsTpl" />
            <zen-dynamic-page-footer>
              <button zenButton type="button" size="sm" variant="ghost">Cancel</button>
              <button zenButton type="button" size="sm" variant="solid" color="primary">Submit</button>
            </zen-dynamic-page-footer>
          </zen-dynamic-page>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Controlled</h2>
        <zen-code-example
          title="headerExpanded + onHeaderExpandedChange"
          description="Drive the header from outside. Scrolling and clicking the title still report through (headerExpandedChange) — the page never owns the state."
          [code]="code.controlled"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <div class="zen-flex zen-items-center zen-gap-2">
              <button zenButton type="button" size="sm" variant="outline" (click)="expanded.set(!expanded())">
                {{ expanded() ? "Collapse" : "Expand" }} header
              </button>
              <span class="zen-text-xs zen-text-zen-muted-fg">headerExpanded = {{ expanded() }}</span>
            </div>
            <zen-dynamic-page [(headerExpanded)]="expanded" [headerPinnable]="false" class="zen-h-[420px] zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
              <zen-dynamic-page-title heading="Order 4711" subheading="Controlled header" />
              <zen-dynamic-page-header aria-label="Order details (controlled)">
                <ng-container [ngTemplateOutlet]="factsTpl" />
              </zen-dynamic-page-header>
              <ng-container [ngTemplateOutlet]="rowsTpl" />
            </zen-dynamic-page>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DynamicPageDemo {
  protected readonly code = CODE;
  protected readonly factList = FACTS;
  protected readonly rowData = ROWS;
  protected readonly expanded = signal<boolean | undefined>(true);
}

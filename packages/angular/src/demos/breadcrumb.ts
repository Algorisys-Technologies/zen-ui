import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/breadcrumb/breadcrumb";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<nav zenBreadcrumb>
  <ol zenBreadcrumbList>
    <li zenBreadcrumbItem>
      <a zenBreadcrumbLink href="/">Home</a>
    </li>
    <li zenBreadcrumbSeparator></li>
    <li zenBreadcrumbItem>
      <a zenBreadcrumbLink href="/settings">Settings</a>
    </li>
    <li zenBreadcrumbSeparator></li>
    <li zenBreadcrumbItem>
      <span zenBreadcrumbPage>Profile</span>
    </li>
  </ol>
</nav>`,
  ellipsis: `<li zenBreadcrumbItem>
  <span zenBreadcrumbEllipsis></span>
</li>`,
  separator: `<li zenBreadcrumbSeparator>&rsaquo;</li>`,
};

/** Breadcrumb demo — the same sections and examples as React's demos/breadcrumb.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
    BreadcrumbEllipsis,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>Breadcrumb</h1>
      <p class="lede">
        Navigation trail. Accessible compound built on semantic <code>&lt;nav&gt;/&lt;ol&gt;/&lt;li&gt;</code>, themed
        via <code>--zen-*</code> tokens. Every part is an attribute on its own element, so
        <code>zenBreadcrumbLink</code> sits on the same <code>&lt;a&gt;</code> as a <code>routerLink</code>.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="Trail ending on the current page" [code]="code.basic">
          <nav zenBreadcrumb>
            <ol zenBreadcrumbList>
              <li zenBreadcrumbItem><a zenBreadcrumbLink href="/">Home</a></li>
              <li zenBreadcrumbSeparator></li>
              <li zenBreadcrumbItem><a zenBreadcrumbLink href="/settings">Settings</a></li>
              <li zenBreadcrumbSeparator></li>
              <li zenBreadcrumbItem><span zenBreadcrumbPage>Profile</span></li>
            </ol>
          </nav>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Collapsed with ellipsis</h2>
        <zen-code-example title="Use zenBreadcrumbEllipsis for long trails" [code]="code.ellipsis">
          <nav zenBreadcrumb>
            <ol zenBreadcrumbList>
              <li zenBreadcrumbItem><a zenBreadcrumbLink href="/">Home</a></li>
              <li zenBreadcrumbSeparator></li>
              <li zenBreadcrumbItem><span zenBreadcrumbEllipsis></span></li>
              <li zenBreadcrumbSeparator></li>
              <li zenBreadcrumbItem><span zenBreadcrumbPage>Final page</span></li>
            </ol>
          </nav>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Custom separator</h2>
        <zen-code-example title="Project content into zenBreadcrumbSeparator" [code]="code.separator">
          <nav zenBreadcrumb>
            <ol zenBreadcrumbList>
              <li zenBreadcrumbItem><a zenBreadcrumbLink href="/">Dashboard</a></li>
              <li zenBreadcrumbSeparator>&rsaquo;</li>
              <li zenBreadcrumbItem><span zenBreadcrumbPage>Reports</span></li>
            </ol>
          </nav>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class BreadcrumbDemo {
  protected readonly code = CODE;
}

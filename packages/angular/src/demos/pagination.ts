import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Pagination } from "../components/pagination/pagination";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `page = signal(1);

<nav zenPagination [(page)]="page" [pageCount]="10"></nav>`,
  many: `<nav zenPagination [(page)]="page2" [pageCount]="50"></nav>`,
  window: `<nav
  zenPagination
  [(page)]="page2"
  [pageCount]="50"
  [siblingCount]="2"
  [boundaryCount]="2"
></nav>`,
  numbers: `<nav zenPagination [(page)]="page" [pageCount]="8" hidePrevNext></nav>`,
};

/** Pagination demo — the same sections and examples as React's demos/pagination.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Pagination, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Pagination</h1>
      <p class="lede">
        Standalone, controlled page navigator for lists / cards / server-driven feeds (zen-ui's
        <code>DataTable</code> has its own built-in pager). Renders Prev / numbered pages with ellipses / Next.
        <code>page</code> is 1-based. It sits on your own <code>&lt;nav&gt;</code>.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example [title]="'page ' + page() + ' of 10'" [code]="code.basic">
          <nav zenPagination [(page)]="page" [pageCount]="10"></nav>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Many pages (ellipsis on both sides)</h2>
        <zen-code-example [title]="'page ' + page2() + ' of 50'" [code]="code.many">
          <nav zenPagination [(page)]="page2" [pageCount]="50"></nav>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Wider sibling/boundary window</h2>
        <zen-code-example title="siblingCount + boundaryCount control how many numbers show" [code]="code.window">
          <nav zenPagination [(page)]="page2" [pageCount]="50" [siblingCount]="2" [boundaryCount]="2"></nav>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Numbers only (no Prev / Next)</h2>
        <zen-code-example title="hidePrevNext" [code]="code.numbers">
          <nav zenPagination [(page)]="page" [pageCount]="8" hidePrevNext></nav>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PaginationDemo {
  protected readonly code = CODE;
  protected readonly page = signal(1);
  protected readonly page2 = signal(6);
}

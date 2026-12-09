import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { PageHeader } from "../components/page-header/page-header";
import { Button } from "../components/button/button";
import { Badge } from "../components/badge/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/breadcrumb/breadcrumb";
import { CodeExample } from "./demo-helpers";

/**
 * PageHeader demo — the same sections and examples as React's
 * demos/page-header.tsx. `(back)` is the whole point of the component, so it
 * reports.
 */

const CODE = {
  plain: `<zen-page-header title="Settings" />`,
  full: `<zen-page-header
  title="Assessment results"
  subtitle="32 responses · last updated 2 hours ago"
  (back)="location.back()"
>
  <button zenButton actions variant="outline" color="neutral">Share</button>
  <button zenButton actions>Export</button>
</zen-page-header>`,
  slots: `<zen-page-header title="Onboarding survey" subtitle="11 questions">
  <nav zenBreadcrumb breadcrumb>
    <ol zenBreadcrumbList>…</ol>
  </nav>
  <zen-badge info variant="soft">Draft</zen-badge>
  <button zenButton actions>Publish</button>
</zen-page-header>`,
  long: `<zen-page-header
  title="A page title long enough that it has nowhere left to go"
  (back)="location.back()"
>
  <button zenButton actions>Save</button>
</zen-page-header>`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    Button,
    Badge,
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>PageHeader</h1>
      <p class="lede">
        A heading with a back affordance and one action. <code>DynamicPage</code> and
        <code>ObjectPageLayout</code> already exist, but they are app-frame weight — snapping headers, pinnable title bars,
        anchored sections. Most screens want none of that and just need a title, somewhere to go back to, and a button on
        the right. Everything except <code>title</code> is optional and renders nothing when absent.
      </p>

      <section class="demo-section">
        <h2>1. Just a title</h2>
        <zen-code-example
          title="The plain case stays plain"
          description="No back button, no actions, no wrapper. The title renders as an h2 — the h1 belongs to the application shell, and a page-level component that claims it fights the app it is dropped into."
          [code]="code.plain"
        >
          <div style="width: 100%">
            <zen-page-header title="Settings" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Back, subtitle and actions</h2>
        <zen-code-example
          title="The shape most screens want"
          description="Listening to (back) renders the back control and is the only way it appears. It is icon-only, so backLabel is its accessible name."
          [code]="code.full"
        >
          <div style="display: flex; flex-direction: column; gap: 12px; width: 100%">
            <zen-page-header
              title="Assessment results"
              subtitle="32 responses · last updated 2 hours ago"
              (back)="went.set('location.back()')"
            >
              <button zenButton actions variant="outline" color="neutral" size="sm">Share</button>
              <button zenButton actions size="sm">Export</button>
            </zen-page-header>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              (back) → <code>{{ went() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Breadcrumb and info</h2>
        <zen-code-example
          title="Slots, not props"
          description="breadcrumb sits above the title and info beside it. Both take any content, so the header does not need to know what a Breadcrumb is."
          [code]="code.slots"
        >
          <div style="width: 100%">
            <zen-page-header title="Onboarding survey" subtitle="11 questions">
              <nav zenBreadcrumb breadcrumb>
                <ol zenBreadcrumbList>
                  <li zenBreadcrumbItem><a zenBreadcrumbLink href="#">Surveys</a></li>
                  <li zenBreadcrumbSeparator></li>
                  <li zenBreadcrumbItem><span zenBreadcrumbPage>Onboarding survey</span></li>
                </ol>
              </nav>
              <zen-badge info variant="soft">Draft</zen-badge>
              <button zenButton actions size="sm">Publish</button>
            </zen-page-header>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. A long title truncates</h2>
        <zen-code-example
          title="The title yields, the actions do not"
          description="A title long enough to collide with the actions truncates rather than shoving them off the right edge. Narrow the window to watch it give way."
          [code]="code.long"
        >
          <div style="width: 100%; max-width: 420px">
            <zen-page-header
              title="A page title long enough that it has nowhere left to go"
              subtitle="The subtitle wraps instead — it has room to"
              (back)="went.set('location.back()')"
            >
              <button zenButton actions size="sm">Save</button>
            </zen-page-header>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PageHeaderDemo {
  protected readonly code = CODE;
  protected readonly went = signal("—");
}

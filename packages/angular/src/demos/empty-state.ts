import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from "../components/empty-state/empty-state";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = {
  default: `<zen-empty-state>
  <zen-empty-state-icon><svg …><!-- inbox --></svg></zen-empty-state-icon>
  <h3 zenEmptyStateTitle>No invoices yet</h3>
  <p zenEmptyStateDescription>
    Create your first invoice to start tracking revenue. We'll save
    drafts as you go.
  </p>
  <zen-empty-state-actions>
    <button zenButton><svg iconLeft …><!-- plus --></svg>New invoice</button>
    <button zenButton variant="outline" color="neutral">Import from CSV</button>
  </zen-empty-state-actions>
</zen-empty-state>`,
  noResults: `<zen-empty-state>
  <zen-empty-state-icon><svg …><!-- search --></svg></zen-empty-state-icon>
  <h3 zenEmptyStateTitle>No matches for "acme"</h3>
  <p zenEmptyStateDescription>
    Try a shorter search term or clear the active filters.
  </p>
  <zen-empty-state-actions>
    <button zenButton variant="outline" color="neutral">Clear filters</button>
  </zen-empty-state-actions>
</zen-empty-state>`,
  sizes: `<zen-empty-state size="sm">…</zen-empty-state>
<zen-empty-state size="md">…</zen-empty-state>  <!-- default -->
<zen-empty-state size="lg">…</zen-empty-state>`,
  bordered: `<zen-empty-state bordered>
  <zen-empty-state-icon><svg …><!-- inbox --></svg></zen-empty-state-icon>
  <h3 zenEmptyStateTitle>Drop files here</h3>
  <p zenEmptyStateDescription>or click to browse</p>
</zen-empty-state>`,
  inline: `<zen-empty-state size="sm">
  <h3 zenEmptyStateTitle>No rows match the current filters</h3>
</zen-empty-state>`,
};

/** EmptyState demo — the same sections and examples as React's demos/empty-state.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState, EmptyStateIcon, EmptyStateTitle, EmptyStateDescription, EmptyStateActions, Button, CodeExample, NgTemplateOutlet],
  template: `
    <ng-template #inboxIcon>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      </svg>
    </ng-template>

    <div class="demo-page">
      <h1>Empty State</h1>
      <p class="lede">
        First-run / no-data surface for any list, table, or dashboard. Compound API: icon → title → description →
        actions. The onboarding equivalent of a blank canvas — the prompt that nudges the user to take their first
        action.
      </p>

      <section class="demo-section">
        <h2>1. Default — first-run prompt</h2>
        <zen-code-example title="Icon + title + description + primary action" [code]="code.default">
          <div style="width: 100%">
            <zen-empty-state>
              <zen-empty-state-icon><ng-container [ngTemplateOutlet]="inboxIcon" /></zen-empty-state-icon>
              <h3 zenEmptyStateTitle>No invoices yet</h3>
              <p zenEmptyStateDescription>
                Create your first invoice to start tracking revenue. We'll save drafts as you go.
              </p>
              <zen-empty-state-actions>
                <button zenButton>
                  <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  New invoice
                </button>
                <button zenButton variant="outline" color="neutral">Import from CSV</button>
              </zen-empty-state-actions>
            </zen-empty-state>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. No-results state</h2>
        <zen-code-example
          title="Different copy for empty-filter vs empty-data"
          description='The "no results" pattern is distinct from first-run — it suggests adjusting the query, not creating data. Same primitive, different content.'
          [code]="code.noResults"
        >
          <div style="width: 100%">
            <zen-empty-state>
              <zen-empty-state-icon>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </zen-empty-state-icon>
              <h3 zenEmptyStateTitle>No matches for "acme"</h3>
              <p zenEmptyStateDescription>Try a shorter search term or clear the active filters.</p>
              <zen-empty-state-actions>
                <button zenButton variant="outline" color="neutral">Clear filters</button>
              </zen-empty-state-actions>
            </zen-empty-state>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example
          title='size="sm" | "md" | "lg"'
          description="sm fits inline (table body, dropdown). lg suits a full-page first-run screen with extra breathing room."
          [code]="code.sizes"
        >
          <div style="width: 100%; display: grid; gap: 12px">
            @for (size of sizes; track size) {
              <div style="border: 1px solid var(--zen-color-border); border-radius: 6px">
                <zen-empty-state [size]="size">
                  <zen-empty-state-icon><ng-container [ngTemplateOutlet]="inboxIcon" /></zen-empty-state-icon>
                  <h3 zenEmptyStateTitle>size="{{ size }}"</h3>
                  <p zenEmptyStateDescription>Padding and gap scale with the size variant.</p>
                </zen-empty-state>
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Bordered (drop-zone / placeholder)</h2>
        <zen-code-example
          title="Dashed border + muted surface"
          description="The bordered variant communicates 'this region is empty on purpose' — drop-zones, placeholder columns on a kanban, empty Kanban swimlanes."
          [code]="code.bordered"
        >
          <div style="width: 100%">
            <zen-empty-state bordered>
              <zen-empty-state-icon><ng-container [ngTemplateOutlet]="inboxIcon" /></zen-empty-state-icon>
              <h3 zenEmptyStateTitle>Drop files here</h3>
              <p zenEmptyStateDescription>or click to browse</p>
            </zen-empty-state>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Inline (no icon, no actions)</h2>
        <zen-code-example
          title="Just title + description — fits inside a table body or list"
          description="Skip EmptyStateIcon / EmptyStateActions for the lightest variant. Common inside DataTable when filters return zero rows but the action lives at the toolbar level."
          [code]="code.inline"
        >
          <div style="width: 100%">
            <zen-empty-state size="sm">
              <h3 zenEmptyStateTitle>No rows match the current filters</h3>
            </zen-empty-state>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class EmptyStateDemo {
  protected readonly code = CODE;
  protected readonly sizes = ["sm", "md", "lg"] as const;
}

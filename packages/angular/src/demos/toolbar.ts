import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Toolbar, type ToolbarAction } from "../components/toolbar/toolbar";
import { CodeExample } from "./demo-helpers";

/**
 * Toolbar demo — the same sections and examples as React's demos/toolbar.tsx.
 * The sections constrain width, because the component's point only shows up
 * when the actions do not fit.
 */

const ACTIONS: ToolbarAction[] = [
  { id: "create", label: "Create", icon: "plus", variant: "solid", color: "primary", overflow: "never" },
  { id: "edit", label: "Edit", icon: "edit" },
  { id: "copy", label: "Duplicate", icon: "file" },
  { id: "share", label: "Share", icon: "external-link" },
  { id: "download", label: "Download", icon: "download" },
  { id: "flag", label: "Flag", icon: "flag" },
  { id: "delete", label: "Delete", icon: "trash", color: "error", separatorBefore: true },
];

const CODE = {
  full: `actions: ToolbarAction[] = [
  { id: "create", label: "Create", icon: "plus", variant: "solid", color: "primary", overflow: "never" },
  { id: "edit", label: "Edit", icon: "edit" },
  { id: "delete", label: "Delete", icon: "trash", color: "error", separatorBefore: true },
];

<zen-toolbar [actions]="actions" aria-label="Order actions">
  <h3>Orders</h3>
</zen-toolbar>`,
  constrained: `<div style="width: 420px">
  <zen-toolbar [actions]="actions" aria-label="Order actions" />
</div>`,
  narrow: `<div style="width: 240px">
  <zen-toolbar [actions]="actions" aria-label="Order actions" />
</div>`,
  leading: `<zen-toolbar [actions]="actions" aria-label="Order actions">
  <h3>Orders</h3>
  <span class="zen-text-xs zen-text-zen-muted-fg">128 items</span>
</zen-toolbar>`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Toolbar, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Toolbar</h1>
      <p class="lede">
        A row of actions that collapses into an overflow menu when it runs out of room. <code>actions</code> is data
        rather than children: an overflowed action has to re-render as a <em>menu item</em>, which is a different element
        than the button it was — the same element cannot be in two places, so the toolbar needs the action's intent to
        render it either way.
      </p>

      <section class="demo-section">
        <h2>1. Full width — everything fits</h2>
        <zen-code-example
          title="No overflow when there is room"
          description="Resize the window: actions collapse into the ••• menu as space runs out."
          [code]="code.full"
        >
          <div class="zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-p-2">
            <zen-toolbar [actions]="actions" aria-label="Order actions (full width)">
              <h3 class="zen-m-0 zen-text-sm zen-font-semibold">Orders</h3>
            </zen-toolbar>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Constrained — actions collapse</h2>
        <zen-code-example
          title="Same actions, 420px of room"
          description="Create is pinned with overflow:'never', so it stays on the bar however tight it gets."
          [code]="code.constrained"
        >
          <div class="zen-rounded-zen-md zen-border zen-border-zen-border zen-p-2" style="width: 420px">
            <zen-toolbar [actions]="actions" aria-label="Order actions (420px)" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Very narrow — only the pinned action survives</h2>
        <zen-code-example
          title="240px"
          description="Everything collapsible is in the menu; the pinned Create and the ••• trigger remain."
          [code]="code.narrow"
        >
          <div class="zen-rounded-zen-md zen-border zen-border-zen-border zen-p-2" style="width: 240px">
            <zen-toolbar [actions]="actions" aria-label="Order actions (240px)" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With leading content</h2>
        <zen-code-example
          title="children are leading content and never overflow"
          description="A title, a count — whatever names the bar. Only \`actions\` collapse."
          [code]="code.leading"
        >
          <div class="zen-rounded-zen-md zen-border zen-border-zen-border zen-p-2" style="width: 560px">
            <zen-toolbar [actions]="actions" aria-label="Order actions (leading)">
              <h3 class="zen-m-0 zen-text-sm zen-font-semibold">Orders</h3>
              <span class="zen-text-xs zen-text-zen-muted-fg">128 items</span>
            </zen-toolbar>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ToolbarDemo {
  protected readonly code = CODE;
  protected readonly actions = ACTIONS;
}

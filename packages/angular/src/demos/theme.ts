import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { Badge } from "../components/badge/badge";
import { Button } from "../components/button/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/card/card";
import { Input } from "../components/input/input";
import { Theme } from "../components/theme/theme";
import { CodeExample } from "./demo-helpers";

/** A card that paints with whatever tokens are in scope — React's `Sample`. */
@Component({
  selector: "zen-demo-theme-sample",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card, CardHeader, CardTitle, CardContent, Button, Badge],
  host: { style: "display: block" },
  template: `
    <zen-card>
      <zen-card-header><h3 zenCardTitle>{{ label() }}</h3></zen-card-header>
      <zen-card-content style="display: flex; flex-direction: column; gap: 12px">
        <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
          Body copy, a border and a muted line — all read from the tokens in scope.
        </p>
        <div style="display: flex; gap: 8px; align-items: center">
          <button zenButton size="sm">Primary</button>
          <zen-badge>Badge</zen-badge>
        </div>
      </zen-card-content>
    </zen-card>
  `,
})
class Sample {
  readonly label = input.required<string>();
}

/** React's `DensitySample`: a field, a button and a card at the density in scope. */
@Component({
  selector: "zen-demo-density-sample",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Sample, Button, Input],
  host: { style: "display: flex; flex-direction: column; gap: 12px" },
  template: `
    <p class="zen-m-0 zen-text-sm zen-font-semibold">{{ label() }}</p>
    <div style="display: flex; gap: 8px">
      <input zenInput placeholder="Customer" />
      <button zenButton>Save</button>
    </div>
    <zen-demo-theme-sample label="A card" />
  `,
})
class DensitySample {
  readonly label = input.required<string>();
}

const CODE = {
  scoped: `<zen-theme name="dark">
  <zen-card>…</zen-card>
</zen-theme>`,
  nested: `<zen-theme name="dark">
  <zen-card>…</zen-card>

  <zen-theme name="zen-theme">
    <zen-card>…</zen-card>   <!-- zen-theme, not dark -->
  </zen-theme>
</zen-theme>`,
  transparent: `<div style="display: grid; grid-template-columns: 1fr 1fr">
  <!-- without transparent, both cards land in ONE grid cell -->
  <zen-theme name="dark" transparent>
    <zen-card>…</zen-card>
    <zen-card>…</zen-card>
  </zen-theme>
</div>`,
  portal: `<zen-theme name="dark">
  <zen-dialog>…</zen-dialog>   <!-- the OVERLAY is not dark — it renders under <body> -->
</zen-theme>`,
  compact: `<html data-density="compact">  <!-- or any element: a compact panel -->`,
  touch: `<html data-density="touch">  <!-- or just the operator panel -->`,
};

/** Theme demo — the same sections and examples as React's demos/theme.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Theme, Sample, DensitySample, CodeExample],
  styles: `.panel { display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 8px; }`,
  template: `
    <div class="demo-page">
      <h1>Theme</h1>
      <p class="lede">
        Themes used to be all-or-nothing: <code>applyTheme()</code> sets <code>data-theme</code> on
        <code>&lt;html&gt;</code> and the whole document moves. <code>&lt;zen-theme&gt;</code> narrows that to one
        subtree, so a dark panel can sit inside a light page.
      </p>

      <section class="demo-section">
        <h2>1. A theme for part of the page</h2>
        <zen-code-example
          title="Three palettes, one document"
          description="Each panel below sets its own theme. Nothing else on the page changes, and no JavaScript runs — tokens.css declares each theme as an unanchored [data-theme] block, and CSS custom properties inherit down the tree."
          [code]="code.scoped"
        >
          <div class="zen-grid zen-grid-cols-1 zen-gap-4 sm:zen-grid-cols-3">
            <zen-demo-theme-sample label="Inherited" />
            <zen-theme name="dark"><zen-demo-theme-sample label="dark" /></zen-theme>
            <zen-theme name="zen-theme"><zen-demo-theme-sample label="zen-theme" /></zen-theme>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Nesting</h2>
        <zen-code-example
          title="The nearest themed ancestor wins"
          description="Themes nest without any bookkeeping — no level counting, no provider depth. A themed element inside another themed element simply rebinds the tokens for its own subtree, because that is how CSS custom properties already work."
          [code]="code.nested"
        >
          <zen-theme name="dark">
            <div class="panel zen-bg-zen-background">
              <zen-demo-theme-sample label="dark" />
              <zen-theme name="zen-theme"><zen-demo-theme-sample label="zen-theme, inside dark" /></zen-theme>
            </div>
          </zen-theme>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. transparent — when the wrapper must not be a box</h2>
        <zen-code-example
          title="display: contents, for grid and flex children"
          description="Theme renders an element, and an element in the middle of a grid or flex container becomes a layout box that swallows the children's participation in it. transparent renders the wrapper as display: contents so the children lay out as if it were not there. It is off by default because display: contents removes the element from the layout tree, which also drops any border or background set on it."
          [code]="code.transparent"
        >
          <div style="display: grid; gap: 16px; grid-template-columns: 1fr 1fr">
            <zen-theme name="dark" transparent>
              <zen-demo-theme-sample label="grid child 1" />
              <zen-demo-theme-sample label="grid child 2" />
            </zen-theme>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. What it does not do yet</h2>
        <zen-code-example
          title="Portalled content keeps the document theme"
          description="Dialog, AlertDialog, Popover, Sheet, Tooltip and DropdownMenu render their content in an overlay under <body> — which is outside the themed element, so they fall back to the document theme. Open the dialog below from inside the dark panel and it comes back light. This is a known limitation rather than a bug in your code; the fix is tracked as Phase 2."
          [code]="code.portal"
        >
          <zen-theme name="dark">
            <div class="panel zen-bg-zen-background">
              <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
                This panel is dark. Anything it portals to <code>&lt;body&gt;</code> — a dialog, a popover, a tooltip —
                is not.
              </p>
            </div>
          </zen-theme>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Density</h2>
        <zen-code-example
          title="Comfortable, or compact for people working all day"
          description='Comfortable is the default and is the size every component always had. Set data-density="compact" on any element (usually <html>) and what is inside tightens: inputs, selects and md buttons drop from 40px to 32px, table rows, menu items, cards and object-page sections lose padding. Type does not shrink. Like a theme it is a block of custom properties (tokens.css, "Density"), so it scopes to a subtree and needs no JavaScript; menus and popovers portalled to <body> follow the density on <html>.'
          [code]="code.compact"
        >
          <div class="zen-grid zen-grid-cols-1 zen-gap-6 sm:zen-grid-cols-2">
            <zen-demo-density-sample label="comfortable" />
            <div data-density="compact"><zen-demo-density-sample label="compact" /></div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Touch density</h2>
        <zen-code-example
          title="48px targets for shop-floor tablets and gloved hands"
          description='data-density="touch" takes inputs, selects, md buttons, table rows and menu items to 48px. Type does not grow. Checkbox, radio, switch and the sm / xs buttons keep their fixed sizes: on a touch screen, wrap them in a label so the label is the target, or use md.'
          [code]="code.touch"
        >
          <div class="zen-grid zen-grid-cols-1 zen-gap-6 sm:zen-grid-cols-2">
            <zen-demo-density-sample label="comfortable" />
            <div data-density="touch"><zen-demo-density-sample label="touch" /></div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ThemeDemo {
  protected readonly code = CODE;
}

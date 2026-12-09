import { ChangeDetectionStrategy, Component } from "@angular/core";
import { ScrollArea, ScrollBar } from "../components/scroll-area/scroll-area";
import { CodeExample } from "./demo-helpers";

const CODE = {
  vertical: `<zen-scroll-area class="h-48 w-64 rounded-zen-md border border-zen-border p-3">
  …long list…
</zen-scroll-area>`,
  horizontal: `<zen-scroll-area class="w-96 rounded-zen-md border border-zen-border whitespace-nowrap">
  <div class="flex gap-2 p-3">…wide tags…</div>
  <zen-scroll-bar orientation="horizontal" />
</zen-scroll-area>`,
  both: `<zen-scroll-area class="h-64 w-80 rounded-zen-md border border-zen-border">
  <div style="width: 800px; padding: 12px">…wide content…</div>
  <zen-scroll-bar orientation="horizontal" />
</zen-scroll-area>`,
};

/** ScrollArea demo — the same sections and examples as React's demos/scroll-area.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ScrollArea, ScrollBar, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ScrollArea</h1>
      <p class="lede">Custom scrollbars while preserving native scrolling (mouse, touch, keyboard, screen-reader).</p>

      <section class="demo-section">
        <h2>1. Vertical (default)</h2>
        <zen-code-example title="ScrollArea ships a vertical scrollbar by default" [code]="code.vertical">
          <zen-scroll-area class="zen-h-48 zen-w-64 zen-rounded-zen-md zen-border zen-border-zen-border zen-p-3">
            <div style="display: flex; flex-direction: column; gap: 6px; font-size: 0.8125rem">
              @for (i of forty; track i) {
                <div>Item {{ i }}</div>
              }
            </div>
          </zen-scroll-area>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Horizontal</h2>
        <zen-code-example title='Add <zen-scroll-bar orientation="horizontal" /> for X-axis scrolling' [code]="code.horizontal">
          <zen-scroll-area class="zen-w-96 zen-rounded-zen-md zen-border zen-border-zen-border zen-whitespace-nowrap">
            <div style="display: flex; gap: 8px; padding: 12px">
              @for (i of twenty; track i) {
                <span
                  style="background: var(--zen-color-primary-soft); color: var(--zen-color-primary-soft-fg); padding: 0.25rem 0.5rem; border-radius: 9999px; font-size: 0.8125rem; white-space: nowrap"
                  >tag-{{ i }}</span
                >
              }
            </div>
            <zen-scroll-bar orientation="horizontal" />
          </zen-scroll-area>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Both axes</h2>
        <zen-code-example title="Mount both vertical (default) and horizontal scrollbars" [code]="code.both">
          <zen-scroll-area class="zen-h-64 zen-w-80 zen-rounded-zen-md zen-border zen-border-zen-border">
            <div style="width: 800px; padding: 12px; font-size: 0.8125rem; line-height: 1.8">
              @for (i of twelve; track i) {
                <p style="margin: 0 0 0.625rem 0">
                  Line {{ i }}: Lorem ipsum dolor sit amet consectetur adipiscing elit, sed do eiusmod tempor incididunt
                  ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris
                  nisi ut aliquip ex ea commodo consequat.
                </p>
              }
            </div>
            <zen-scroll-bar orientation="horizontal" />
          </zen-scroll-area>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ScrollAreaDemo {
  protected readonly code = CODE;
  protected readonly forty = Array.from({ length: 40 }, (_, i) => i + 1);
  protected readonly twenty = Array.from({ length: 20 }, (_, i) => i + 1);
  protected readonly twelve = Array.from({ length: 12 }, (_, i) => i + 1);
}

import { ChangeDetectionStrategy, Component } from "@angular/core";
import { SkipToContent } from "../components/skip-to-content/skip-to-content";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<a zenSkipToContent href="#main-content"></a>
<!-- …header, nav… -->
<main id="main-content" tabindex="-1">…</main>`,
};

/** SkipToContent demo — the same section and example as React's demos/skip-to-content.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkipToContent, CodeExample],
  template: `
    <div class="demo-page">
      <h1>SkipToContent</h1>
      <p class="lede">
        The keyboard bypass an app frame owes its users. It is the first focusable thing on the page and is visually
        hidden until it takes focus, so the first <kbd>Tab</kbd> reveals a "Skip to main content" link and
        <kbd>Enter</kbd> jumps past the header and nav straight to the content. WCAG 2.4.1 (Bypass Blocks) asks for
        exactly this.
      </p>

      <section class="demo-section">
        <h2>Try it</h2>
        <zen-code-example title="First Tab reveals the link; Enter jumps to the target" [code]="code.basic">
          <div style="position: relative; display: grid; gap: 12px">
            <a zenSkipToContent href="#demo-main"></a>
            <p style="font-size: 0.875rem; color: var(--zen-color-muted-fg)">
              Click here, then press <kbd>Tab</kbd> — the link appears at the top-left of the viewport. Press
              <kbd>Enter</kbd> to move focus to the target below.
            </p>
            <div
              id="demo-main"
              tabindex="-1"
              style="padding: 16px; border-radius: 8px; border: 1px solid var(--zen-color-border); background: var(--zen-color-muted)"
            >
              Main content target (<code>id="demo-main"</code>, <code>tabindex="-1"</code>).
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SkipToContentDemo {
  protected readonly code = CODE;
}

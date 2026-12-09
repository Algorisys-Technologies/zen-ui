import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Bar, Page } from "../components/page/page";
import { Button } from "../components/button/button";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const CODE = {
  page: `<zen-page>
  <zen-bar header design="header"><strong startContent>Orders</strong></zen-bar>
  …content…
  <zen-bar footer design="footer"><button zenButton size="sm" endContent>Save</button></zen-bar>
</zen-page>`,
  bar: `<zen-bar design="header">
  <button zenButton size="sm" variant="ghost" startContent>Back</button>
  <strong middleContent>Order #1042</strong>
  <button zenButton size="sm" endContent>Edit</button>
</zen-bar>`,
  flush: `<zen-page flush>
  <zen-bar header design="header"><strong startContent>Map</strong></zen-bar>
  <app-map-or-table-that-should-touch-the-edges />
</zen-page>`,
};

/** Page and Bar demo — the same sections and examples as React's demos/page.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Bar, Button, Badge, CodeExample],
  // A fixed-height box, because Page fills its parent and needs one to fill.
  styles: `.frame { height: 320px; border-radius: 8px; overflow: hidden; }`,
  template: `
    <div class="demo-page">
      <h1>Page and Bar</h1>
      <p class="lede">
        Two small structural pieces that everything else in the app frame assumes.
        <code>zen-page</code> is a whole-screen container where <em>only the content scrolls</em>.
        <code>zen-bar</code> is the three-slot row used for headers, subheaders and footers. Neither is clever; both are
        load-bearing.
      </p>

      <section class="demo-section">
        <h2>1. Page — the header and footer stay put</h2>
        <zen-code-example
          title="Only the middle scrolls"
          description="Page is h-full, not min-h-full. A min-height is a floor, not a ceiling: a page that grows to fit its content means the content area never scrolls, it just expands, and the overflow lands on whatever ancestor can take it — producing a second scrollbar and a header that scrolls away. That exact bug shipped in this repo's own demo shell, which is why the comment is in the source. Scroll the box below: the bars do not move."
          [code]="code.page"
        >
          <div class="frame zen-border zen-border-zen-border">
            <zen-page>
              <zen-bar header design="header">
                <strong startContent class="zen-text-sm">Orders</strong>
                <zen-badge endContent>24 open</zen-badge>
              </zen-bar>
              @for (i of lines; track i) {
                <p class="zen-mt-0 zen-text-sm zen-text-zen-muted-fg">
                  Line {{ i }}. Only this pane scrolls — the header and footer stay put, which is the whole reason to
                  reach for <code>zen-page</code> instead of a plain div.
                </p>
              }
              <zen-bar footer design="footer">
                <button zenButton size="sm" variant="outline" endContent>Save</button>
              </zen-bar>
            </zen-page>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Bar — the middle is centred against the page, not the gap</h2>
        <zen-code-example
          title="Three slots, and the middle does not drift"
          description="startContent and endContent take whatever width they need; middleContent stays centred on the bar regardless. That is the point of Bar over a flex row with justify-between — with three unequal children, 'centre' in a flex row means centred in the leftover space, which moves as soon as either side changes. Here the title stays put while the buttons around it come and go."
          [code]="code.bar"
        >
          <div class="zen-flex zen-flex-col zen-gap-3">
            <zen-bar design="header">
              <button zenButton size="sm" variant="ghost" startContent>Back</button>
              <strong middleContent class="zen-text-sm">Order #1042</strong>
              <button zenButton size="sm" variant="outline" endContent>Edit</button>
            </zen-bar>
            <zen-bar design="subheader">
              <span startContent class="zen-text-xs zen-text-zen-muted-fg">Filters</span>
              <strong middleContent class="zen-text-sm">Order #1042</strong>
            </zen-bar>
            <zen-bar design="footer">
              <strong middleContent class="zen-text-sm">Order #1042</strong>
              <button zenButton size="sm" variant="outline" endContent>Only an end slot</button>
            </zen-bar>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. flush — for a table or a map</h2>
        <zen-code-example
          title="Content padding off"
          description="Page pads its content area by default, which is right for prose and wrong for anything that should reach the edges. flush removes it. The bars are unaffected — they carry their own padding, so a flush page still has a properly inset header."
          [code]="code.flush"
        >
          <div class="frame zen-border zen-border-zen-border">
            <zen-page flush>
              <zen-bar header design="header"><strong startContent class="zen-text-sm">Map</strong></zen-bar>
              <div class="zen-h-full zen-bg-zen-muted zen-p-0">
                <div class="zen-grid zen-h-full zen-place-items-center zen-text-sm zen-text-zen-muted-fg">
                  Edge to edge — no content padding
                </div>
              </div>
            </zen-page>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PageDemo {
  protected readonly code = CODE;
  protected readonly lines = Array.from({ length: 8 }, (_, i) => i + 1);
}

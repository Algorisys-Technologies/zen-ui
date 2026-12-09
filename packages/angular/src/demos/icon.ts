import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Icon, ZEN_ICON_NAMES } from "../components/icon/icon";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<svg zenIcon name="check"></svg>
<svg zenIcon name="bell"></svg>
<svg zenIcon name="search"></svg>`,
  all: `import { Icon, ZEN_ICON_NAMES } from "@algorisys/zen-ui-angular";

@for (name of names; track name) {
  <figure>
    <svg zenIcon [name]="name" [size]="20"></svg>
    <figcaption>{{ name }}</figcaption>
  </figure>
}`,
  sizes: `<svg zenIcon name="star" [size]="12"></svg>
<svg zenIcon name="star" [size]="16"></svg>
<svg zenIcon name="star" [size]="24"></svg>
<svg zenIcon name="star" [size]="48"></svg>`,
  colour: `<svg zenIcon name="check-circle" class="zen-text-zen-success"></svg>
<svg zenIcon name="warn" class="zen-text-zen-warning"></svg>
<svg zenIcon name="error" class="zen-text-zen-error"></svg>

<!-- or let it inherit from a parent -->
<span class="zen-text-zen-primary">
  <svg zenIcon name="info"></svg> Inherited
</span>`,
  a11y: `<!-- decorative — the word "Delete" already says it -->
<svg zenIcon name="trash"></svg> Delete

<!-- meaningful — the glyph is the whole message -->
<svg zenIcon name="lock" title="Locked"></svg>`,
  context: `<button zenButton><svg zenIcon iconLeft name="plus"></svg>New</button>
<button zenButton variant="outline" color="neutral" shape="square" aria-label="Settings">
  <svg zenIcon name="cog"></svg>
</button>`,
};

/** Icon demo — the same sections and examples as React's demos/icon.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Button, CodeExample],
  styles: `
    .row { display: flex; gap: 16px; flex-wrap: wrap; align-items: center; }
    .cell {
      display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 0.75rem 0.25rem;
      border: 1px solid var(--zen-color-border); border-radius: var(--zen-radius-md);
      font-size: 0.6875rem; color: var(--zen-color-muted-fg); text-align: center; word-break: break-word;
    }
  `,
  template: `
    <div class="demo-page">
      <h1>Icon</h1>
      <p class="lede">
        Renders a glyph from the zen-ui icon set — {{ names.length }} icons, no runtime dependency. Geometry lives in
        <code>&#64;algorisys/zen-ui-core/icons</code>, so every binding draws the same set. Icons are stroke-based with
        <code>stroke="currentColor"</code>, so they inherit text colour: <code>zen-text-zen-error</code> on the icon or a
        parent just works, with no colour input. Decorative by default (<code>aria-hidden</code>) — pass
        <code>title</code> when the glyph is the only thing carrying meaning.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="name is the only required input" [code]="code.basic">
          <div class="row">
            <svg zenIcon name="check"></svg>
            <svg zenIcon name="bell"></svg>
            <svg zenIcon name="search"></svg>
            <svg zenIcon name="star"></svg>
            <svg zenIcon name="cog"></svg>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The full set</h2>
        <zen-code-example
          [title]="'All ' + names.length + ' icons, rendered from ZEN_ICON_NAMES'"
          description="ZEN_ICON_NAMES is exported alongside Icon. IconName is a union of these literals, so a typo is a type error rather than a blank box."
          [code]="code.all"
          previewStyle="display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px"
        >
          @for (name of names; track name) {
            <div class="cell">
              <svg zenIcon [name]="name" [size]="20" class="zen-text-zen-foreground"></svg>
              <span>{{ name }}</span>
            </div>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="size is width and height in px — default 16" [code]="code.sizes">
          <div class="row">
            @for (s of sizes; track s) {
              <div style="display: flex; flex-direction: column; align-items: center; gap: 4px">
                <svg zenIcon name="star" [size]="s"></svg>
                <span style="font-size: 0.6875rem; color: var(--zen-color-muted-fg)">{{ s }}</span>
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Colour — inherited from text colour</h2>
        <zen-code-example
          title="stroke=currentColor, so zen-text-* is the whole colour API"
          description="No colour input: put the utility on the icon, or on any parent."
          [code]="code.colour"
        >
          <div style="display: flex; flex-direction: column; gap: 12px">
            <div class="row">
              <svg zenIcon name="check-circle" [size]="24" class="zen-text-zen-success"></svg>
              <svg zenIcon name="warn" [size]="24" class="zen-text-zen-warning"></svg>
              <svg zenIcon name="error" [size]="24" class="zen-text-zen-error"></svg>
              <svg zenIcon name="info" [size]="24" class="zen-text-zen-info"></svg>
              <svg zenIcon name="star" [size]="24" class="zen-text-zen-primary"></svg>
              <svg zenIcon name="dot" [size]="24" class="zen-text-zen-muted-fg"></svg>
            </div>
            <span class="zen-text-zen-primary" style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.875rem">
              <svg zenIcon name="info" [size]="16"></svg> Colour inherited from the parent span
            </span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Accessibility — title</h2>
        <zen-code-example
          title="title promotes the icon to role='img' with an accessible name"
          description="Without title an icon is aria-hidden, which is right when a text label sits next to it. With title it is announced — use it when the glyph is the only message."
          [code]="code.a11y"
        >
          <div class="row">
            <span style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.875rem">
              <svg zenIcon name="trash" [size]="16"></svg> Delete (icon is aria-hidden)
            </span>
            <svg zenIcon name="lock" [size]="20" title="Locked"></svg>
            <svg zenIcon name="eye" [size]="20" title="Visible to everyone"></svg>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. In context</h2>
        <zen-code-example title="Icons compose with everything — they are just SVGs" [code]="code.context">
          <div class="row">
            <button zenButton><svg zenIcon iconLeft name="plus"></svg>New</button>
            <button zenButton variant="outline" color="neutral"><svg zenIcon iconLeft name="download"></svg>Download</button>
            <button zenButton variant="soft" color="error"><svg zenIcon iconLeft name="trash"></svg>Delete</button>
            <button zenButton variant="outline" color="neutral" shape="square" aria-label="Settings"><svg zenIcon name="cog"></svg></button>
            <button zenButton variant="ghost" color="neutral" shape="square" aria-label="More actions"><svg zenIcon name="more"></svg></button>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class IconDemo {
  protected readonly code = CODE;
  protected readonly names = ZEN_ICON_NAMES;
  protected readonly sizes = [12, 14, 16, 20, 24, 32, 48, 64];
}

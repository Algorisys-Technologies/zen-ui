import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Card, CardContent } from "../components/card/card";
import { Button } from "../components/button/button";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const CODE = {
  props: `<zen-card padding="sm">…</zen-card>
<zen-card padding="lg">…</zen-card>

<button zenButton size="sm">Small</button>
<zen-stat-card label="Churn" value="3.1%" color="error" />`,
  classes: `<!-- the component's own padding is replaced, not appended -->
<zen-card class="zen-p-8" />

<!-- works for anything: spacing, radius, colour, shadow, type -->
<zen-card class="zen-rounded-zen-full zen-bg-zen-primary-soft" />

// cn("zen-p-5", "zen-p-8")  ->  "zen-p-8"
// cn("zen-p-5", "p-8")      ->  "p-8"      (your own class wins)`,
  tokens: `/* app-wide */
:root {
  --zen-color-primary: #7c3aed;
  --zen-radius-md: 2px;
}

<!-- or scoped to a subtree -->
<div style="--zen-color-primary: #7c3aed; --zen-radius-md: 2px">
  <button zenButton>Inherits the override</button>
</div>`,
  spacing: `/* compiled output — the difference that matters */
.zen-p-4              { padding: 1rem }                       /* literal   */
.zen-rounded-zen-md   { border-radius: var(--zen-radius-md) } /* token     */
.zen-bg-zen-primary   { background: var(--zen-color-primary) }/* token     */

/* so this does nothing: */
:root { --zen-space-4: 3rem; }

<!-- do this instead: -->
<zen-card class="zen-p-8" />`,
  prefix: `hover:zen-bg-zen-primary     ✓   variant outside the prefix
-zen-mt-2                    ✓   negation outside
!zen-p-4                     ✓   important outside
data-[state=open]:zen-p-4    ✓   data variant outside
zen-[grid-template-columns:1fr_2fr]  ✓  prefix before the bracket

zen-hover:bg-zen-primary     ✗   generates nothing, silently
zen--mt-2                    ✗   same`,
};

/**
 * Customizing — the three ways to change how a zen-ui component looks, and the
 * one place that does NOT work the way people assume (spacing is not
 * tokenised). The same sections, prose and live examples as React's
 * demos/customizing.tsx, in Angular syntax: React's `className` is `class`
 * here, merged through the same `cn()`, and a `style` object is a style
 * attribute. Everything claimed is demonstrated live rather than described.
 *
 * StatCard is not ported to Angular yet: section 5's preview is a plain-HTML
 * stand-in carrying the classes React's StatCard renders with that class
 * override (measured), so the override is shown on the same markup.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card, CardContent, Button, Badge, CodeExample],
  styles: `
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      align-items: flex-start;
      width: 100%;
    }
  `,
  template: `
    <div class="demo-page">
      <h1>Customizing</h1>
      <p class="lede">
        Three ways to change how a component looks, in the order you should reach for them: a <strong>prop</strong> if
        one exists, a <strong>class</strong> for this one instance, a <strong>token</strong> to move the whole system.
        The first two are local, the third is global — most mistakes are reaching for the wrong one.
      </p>

      <section class="demo-section">
        <h2>1. Props first</h2>
        <zen-code-example
          title="If a prop exists, it is the answer"
          description="Padding, size and colour are inputs on the components that have them. Reach for a class only when no input covers what you need — an input is API and will keep working; a class is a wager on internals."
          [code]="code.props"
        >
          <div class="row">
            <zen-card padding="sm" style="width: 150px">
              <zen-card-content style="padding: 0">padding="sm"</zen-card-content>
            </zen-card>
            <zen-card padding="lg" style="width: 150px">
              <zen-card-content style="padding: 0">padding="lg"</zen-card-content>
            </zen-card>
            <button zenButton size="sm">size="sm"</button>
            <button zenButton size="lg">size="lg"</button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Classes, for one instance</h2>
        <zen-code-example
          title="class replaces our utility — it does not fight it"
          description="Every component merges your class through cn(), which is tailwind-merge taught about the zen- prefix. Passing zen-p-8 to a component whose padding is zen-p-5 REPLACES it: only one padding class survives, so there is no specificity race and no !important. Your own unprefixed classes win too."
          [code]="code.classes"
        >
          <div class="row">
            <zen-card padding="md" style="width: 150px">
              <zen-card-content style="padding: 0">default</zen-card-content>
            </zen-card>
            <zen-card padding="md" class="zen-p-8" style="width: 150px">
              <zen-card-content style="padding: 0">zen-p-8</zen-card-content>
            </zen-card>
            <zen-card padding="md" class="zen-rounded-zen-full zen-bg-zen-primary-soft zen-border-zen-primary" style="width: 190px">
              <zen-card-content style="padding: 0">rounded-full + soft</zen-card-content>
            </zen-card>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Tokens, for the whole system</h2>
        <zen-code-example
          title="Override --zen-* and every component follows"
          description="Colour, radius and shadow utilities compile to var(--zen-*), so setting a token retints everything under that scope — no inputs, no classes, no rebuild. Set them on :root for the app, or on any element to re-theme one subtree, which is exactly what the panel on the right does."
          [code]="code.tokens"
        >
          <div class="row">
            <div style="display: flex; flex-direction: column; gap: 8px">
              <span class="zen-text-xs zen-text-zen-muted-fg">default tokens</span>
              <div style="display: flex; gap: 8px; align-items: center">
                <button zenButton size="sm">Button</button>
                <zen-badge>Badge</zen-badge>
              </div>
            </div>
            <!-- A real override, not a screenshot: same components, different tokens. -->
            <div style="display: flex; flex-direction: column; gap: 8px; --zen-color-primary: #7c3aed; --zen-radius-md: 2px; --zen-radius-full: 2px">
              <span class="zen-text-xs zen-text-zen-muted-fg">--zen-color-primary + --zen-radius-*</span>
              <div style="display: flex; gap: 8px; align-items: center">
                <button zenButton size="sm">Button</button>
                <zen-badge>Badge</zen-badge>
              </div>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. What tokens do NOT cover</h2>
        <zen-code-example
          title="Spacing is per-instance, not global"
          description="--zen-space-* exists in tokens.css, but the utilities do not use it: zen-p-4 compiles to padding:1rem, a literal, while zen-rounded-zen-md compiles to var(--zen-radius-md). So overriding --zen-space-4 changes nothing. To change spacing, use an input or a class. This is the one place the token story does not go — worth knowing before you spend an afternoon on it."
          [code]="code.spacing"
        >
          <div class="row">
            <div style="--zen-space-4: 3rem">
              <zen-card padding="md" class="zen-p-4" style="width: 210px">
                <zen-card-content style="padding: 0">--zen-space-4: 3rem — unchanged</zen-card-content>
              </zen-card>
            </div>
            <zen-card padding="md" class="zen-p-8" style="width: 210px">
              <zen-card-content style="padding: 0">zen-p-8 — changed</zen-card-content>
            </zen-card>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Writing zen- classes</h2>
        <zen-code-example
          title="The prefix sits on the utility, variants sit outside it"
          description="Utilities are prefixed zen-. Variants, negation and important are NOT part of the prefix — they wrap it. Getting this wrong produces a class that matches nothing, generates no CSS, and fails silently: the build stays green and the style is simply absent."
          [code]="code.prefix"
        >
          <div class="row">
            <button zenButton class="hover:zen-bg-zen-error hover:zen-text-zen-error-fg" size="sm">Hover me</button>
            <!-- Stand-in for React's <StatCard label="With a class override" value="42" className="…" /> (not ported yet): its markup, with the override merged. -->
            <div
              class="zen-border zen-bg-zen-background zen-text-zen-foreground zen-p-zen-card zen-block zen-w-full zen-text-start zen-no-underline zen-max-w-56 zen-rounded-zen-full zen-border-zen-primary"
            >
              <div class="zen-flex zen-items-start zen-justify-between zen-gap-3">
                <div class="zen-flex zen-min-w-0 zen-flex-col zen-gap-1.5">
                  <span class="zen-truncate zen-text-sm zen-text-zen-muted-fg">With a class override</span>
                  <span class="zen-text-2xl zen-font-semibold zen-leading-none zen-text-zen-foreground">42</span>
                </div>
              </div>
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CustomizingDemo {
  protected readonly code = CODE;
}

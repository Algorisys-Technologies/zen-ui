import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NAV } from "../nav";
import { NavTag } from "./nav-tag";
import { injectTheme } from "../lib/theme";
import { BASE_URL } from "../lib/base-url";

/**
 * Landing page for the Angular demo. Mirrors the React and Solid Welcome pages
 * (same structure, same utilities), and renders its catalogue from ../nav, the
 * list the sidebar uses, so they cannot drift.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NavTag],
  template: `
    <div class="zen-mx-auto zen-max-w-5xl zen-px-6 zen-py-10">
      <header class="zen-mb-10">
        <h1 class="zen-m-0 zen-text-3xl zen-font-bold zen-tracking-tight zen-text-zen-foreground">Zen UI · Angular</h1>
        <p class="zen-mb-0 zen-mt-3 zen-max-w-2xl zen-text-sm zen-leading-relaxed zen-text-zen-muted-fg">
          Angular port of <code>&#64;algorisys/zen-ui-react</code>: standalone signal components on the Angular CDK.
          Components share design tokens, the UnoCSS preset and theme primitives with the other bindings via
          <code>&#64;algorisys/zen-ui-core</code>, so all of them render from the same <code>--zen-*</code> custom properties.
        </p>
      </header>

      <section class="zen-mb-10">
        <h2 class="zen-mb-3 zen-mt-0 zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">Themes</h2>
        <div class="zen-grid zen-grid-cols-1 zen-gap-3 sm:zen-grid-cols-3">
          @for (t of themes; track t.name) {
            <div [attr.data-theme]="t.name" class="zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-3 zen-shadow-zen-sm">
              <div class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ t.label }}</div>
              <div class="zen-my-2 zen-flex zen-gap-2">
                @for (c of t.preview; track $index) {
                  <span class="zen-h-5 zen-w-5 zen-rounded-zen-full zen-border zen-border-zen-border" [style.background-color]="c"></span>
                }
              </div>
              <div class="zen-text-xs zen-text-zen-muted-fg">{{ t.description }}</div>
            </div>
          }
        </div>
      </section>

      <section>
        <h2 class="zen-mb-3 zen-mt-0 zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">Components ({{ total }})</h2>
        @for (group of groups; track group.title) {
          <div class="zen-mb-8">
            <h3 class="zen-mb-3 zen-mt-0 zen-text-sm zen-font-semibold zen-text-zen-foreground">
              {{ group.title }}<span class="zen-ml-2 zen-font-normal zen-text-zen-muted-fg">{{ group.items.length }}</span>
            </h3>
            <div class="zen-grid zen-grid-cols-1 zen-gap-3 sm:zen-grid-cols-2 lg:zen-grid-cols-3">
              @for (item of group.items; track item.to) {
                <a
                  [routerLink]="item.to"
                  class="zen-block zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-no-underline zen-transition-colors hover:zen-border-zen-primary focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2"
                >
                  <!-- Generated thumbnail (bun run gen:previews, gitignored): a missing file must be survivable. -->
                  <img
                    [src]="preview(item.to)"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    class="zen-block zen-w-full zen-border-b zen-border-zen-border zen-bg-zen-background zen-object-cover zen-object-left-top"
                    style="aspect-ratio: 2 / 1"
                    (error)="$any($event.target).style.display = 'none'"
                  />
                  <div class="zen-p-4">
                    <div class="zen-flex zen-items-center zen-gap-2 zen-text-sm zen-font-semibold zen-text-zen-foreground">
                      {{ item.label }}<zen-nav-tag [item]="item" />
                    </div>
                    <p class="zen-mb-0 zen-mt-1 zen-text-xs zen-leading-relaxed zen-text-zen-muted-fg">{{ item.description }}</p>
                  </div>
                </a>
              }
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export default class Welcome {
  protected readonly themes = injectTheme().themes;
  protected readonly groups = NAV.filter((g) => g.catalogue !== false);
  // Counted as the header counts: Patterns (components: false) are screens built
  // from the components above.
  protected readonly total = this.groups.filter((g) => g.components !== false).reduce((n, g) => n + g.items.length, 0);

  protected preview(route: string): string {
    const slug = route === "/" ? "_welcome" : route.replace(/^\//, "").replace(/\//g, "-");
    return `${BASE_URL}previews/${slug}.jpg`;
  }
}

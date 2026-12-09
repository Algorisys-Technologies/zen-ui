import { ChangeDetectionStrategy, Component, ErrorHandler, computed, inject, signal } from "@angular/core";
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { toSignal } from "@angular/core/rxjs-interop";
import { filter, map } from "rxjs";
import { NAV } from "./nav";
import { NavTag } from "./demos/nav-tag";
import { ReleaseNotes } from "./demos/release-notes";
import { Search } from "./components/search/search";
import { Toaster } from "./components/toast/toaster";
import { DirectionProvider } from "./components/direction/direction";
import { injectTheme } from "./lib/theme";
import { BASE_URL } from "./lib/base-url";

/**
 * Derived from NAV, never hand-counted. `catalogue: false` groups are routes,
 * not components; `components: false` groups (Patterns) are screens built from
 * the components above.
 */
const COMPONENT_COUNT = NAV.filter((g) => g.catalogue !== false && g.components !== false).reduce(
  (n, g) => n + g.items.length,
  0,
);

/** The root site, one level up from this demo's base — derived, not "/". */
const ROOT_URL = new URL("..", new URL(BASE_URL, typeof window === "undefined" ? "http://x" : window.location.origin)).pathname;

/** "View code" opens the demo file for this route, pinned to `main` (see the React shell). */
const SOURCE_BASE = "https://github.com/Algorisys-Technologies/zen-ui/blob/main/";

/**
 * A render-time crash in one demo surfaces inline instead of leaving the
 * content area blank — React's and Solid's ErrorBoundary.
 */
export class DemoErrorHandler implements ErrorHandler {
  readonly error = signal<unknown>(null);
  handleError(err: unknown): void {
    console.error(err);
    this.error.set(err);
  }
}

/**
 * App shell — sticky header, collapsible sidebar, content area, footer.
 * Same structure and class names as the React and Solid shells (app.css is
 * copied verbatim), so the demos read identically.
 */
@Component({
  selector: "zen-demo-root",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NavTag, ReleaseNotes, Search, Toaster],
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NavTag, ReleaseNotes, Search, DirectionProvider],
  template: `
    <div class="app-shell">
      <header class="app-header">
        <div class="app-header-left">
          <button type="button" class="sidebar-toggle" (click)="collapsed.set(!collapsed())" [attr.aria-label]="collapsed() ? 'Open sidebar' : 'Close sidebar'">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
          </button>
          <div class="app-header-text">
            <h1 class="app-title">Zen UI · Angular</h1>
            <p class="app-subtitle">&#64;algorisys/zen-ui-angular · component demo · {{ componentCount }} components</p>
          </div>
        </div>
        <div class="app-header-actions">
          <!-- A real anchor, not routerLink: this leaves the SPA for the root site. -->
          <a class="app-home-link" [href]="rootUrl"><span aria-hidden="true">←</span> All demos</a>
          @if (sourceHref(); as href) {
            <a class="app-home-link" [href]="href" target="_blank" rel="noreferrer noopener" title="The demo source for this page on GitHub">
              View code <span aria-hidden="true">↗</span>
            </a>
          }
          <label style="display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            Theme
            <select
              [value]="theme.theme()"
              (change)="theme.setTheme($any($event.target).value)"
              style="padding: 0.3125rem 0.5rem; border-radius: 0.25rem; border: 1px solid var(--zen-color-border); background: var(--zen-color-background); color: var(--zen-color-foreground); font-size: 0.8125rem; cursor: pointer"
            >
              @for (t of theme.themes; track t.name) {
                <option [value]="t.name" [selected]="t.name === theme.theme()">{{ t.label }}</option>
              }
            </select>
          </label>
        </div>
      </header>

      <div class="app-body">
        <aside class="sidebar" [class.is-collapsed]="collapsed()">
          <div class="sidebar-search">
            <zen-search size="sm" [(value)]="query" placeholder="Search components" aria-label="Search components" />
          </div>
          <nav>
            @for (group of filteredNav(); track group.title) {
              <div class="sidebar-group">
                <h3 class="sidebar-group-title">{{ group.title }}</h3>
                <ul class="sidebar-list">
                  @for (item of group.items; track item.to) {
                    <li>
                      <a
                        [routerLink]="item.to"
                        class="sidebar-link"
                        routerLinkActive="sidebar-link-active"
                        [routerLinkActiveOptions]="{ exact: true }"
                      >
                        {{ item.label }}<zen-nav-tag [item]="item" extraClass="zen-ml-1.5" />
                      </a>
                    </li>
                  }
                </ul>
              </div>
            } @empty {
              <p class="sidebar-empty">No components match “{{ query() }}”.</p>
            }
          </nav>
        </aside>
        <main class="app-content">
          @if (errors.error(); as err) {
            <div style="padding: 1.5rem; max-width: 50rem; margin: 0 auto">
              <div style="background: var(--zen-color-error-soft); color: var(--zen-color-error-soft-fg); border: 1px solid var(--zen-color-error); border-radius: 0.375rem; padding: 1rem">
                <h2 style="margin: 0 0 0.5rem; font-size: 1rem">Demo failed to render</h2>
                <p style="margin: 0 0 0.625rem; font-size: 0.8125rem">{{ message(err) }}</p>
                <button type="button" (click)="errors.error.set(null)" style="padding: 0.375rem 0.75rem; border-radius: 0.25rem; border: 1px solid var(--zen-color-error); background: transparent; color: inherit; cursor: pointer; font-size: 0.8125rem">Retry</button>
              </div>
            </div>
          }
          <!-- Follows <html dir>, as React main.tsx's root DirectionProvider does. -->
          <zen-direction-provider><router-outlet /></zen-direction-provider>
        </main>
      </div>
      <footer class="app-footer">
        <span>
          © {{ year }}
          <a href="https://www.algorisys.com" target="_blank" rel="noreferrer noopener">Algorisys Technologies Pvt. Ltd</a>
          <span class="app-footer-sep">·</span>
          zen-ui · Angular CDK-backed components
          <span class="app-footer-sep">·</span>
          <a href="https://github.com/Algorisys-Technologies/zen-ui/blob/main/LICENSE" target="_blank" rel="noreferrer noopener">Free for noncommercial use</a>
        </span>
        <zen-release-notes />
      </footer>
    </div>
    <!-- Mounted once for the whole app, as React's App.tsx does: toast() from any demo shows here. -->
    <zen-toaster />
  `,
})
export class App {
  protected readonly theme = injectTheme();
  protected readonly errors = inject(ErrorHandler) as DemoErrorHandler;
  protected readonly collapsed = signal(false);
  protected readonly query = signal("");
  protected readonly componentCount = COMPONENT_COUNT;
  protected readonly rootUrl = ROOT_URL;
  protected readonly year = new Date().getFullYear();

  private readonly router = inject(Router);
  /** The current route as nav.ts spells it ("/button"): the router's url minus query/fragment. */
  private readonly route = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0] || "/"),
    ),
    { initialValue: "/" },
  );
  protected readonly sourceHref = computed(() => {
    for (const g of NAV) for (const i of g.items) if (i.to === this.route() && i.source) return SOURCE_BASE + i.source;
    return null;
  });

  /** The sidebar filtered by the search box: label AND description, empty groups dropped. */
  protected readonly filteredNav = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return NAV;
    return NAV.map((g) => ({
      ...g,
      items: g.items.filter((i) => i.label.toLowerCase().includes(q) || (i.description?.toLowerCase().includes(q) ?? false)),
    })).filter((g) => g.items.length > 0);
  });

  protected message(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
  }
}


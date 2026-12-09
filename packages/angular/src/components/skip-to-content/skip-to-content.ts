import { DOCUMENT } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * SkipToContent — the Angular port of React's keyboard bypass (WCAG 2.4.1).
 *
 *   <a zenSkipToContent href="#main"></a>
 *   …
 *   <main id="main" tabindex="-1">…</main>
 *
 * The first focusable thing on the page, visually hidden until it takes focus:
 * the first Tab reveals "Skip to main content" and Enter jumps past the header
 * and nav straight to the content. Projected text replaces the default words.
 *
 * One difference from React, and it is why there is a click handler: an Angular
 * app has `<base href>`, and a bare `href="#main"` resolves against the BASE,
 * not the current route — following it navigates to the app root. So a
 * same-page fragment is handled here: the default navigation is prevented and
 * focus moves to the target (which scrolls it into view). A target with no
 * `tabindex` is given `tabindex="-1"` first, because without one the jump
 * moves the viewport but not the focus.
 */

/** The class list, shared so an app frame can style its own bypass link alike. */
export const SKIP_TO_CONTENT_CLASS =
  "zen-sr-only focus:zen-not-sr-only " +
  "focus:zen-fixed focus:zen-top-4 focus:zen-left-4 focus:zen-z-50 " +
  "focus:zen-inline-flex focus:zen-items-center focus:zen-rounded-zen-md " +
  "focus:zen-bg-zen-primary focus:zen-px-4 focus:zen-py-2 focus:zen-text-sm focus:zen-font-medium focus:zen-text-zen-primary-fg " +
  "focus:zen-shadow-zen-lg focus:zen-outline-none focus:zen-ring-2 focus:zen-ring-zen-ring focus:zen-ring-offset-2";

@Component({
  selector: "a[zenSkipToContent]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.href]": "href()",
    "[class]": "classes()",
    "(click)": "skip($event)",
  },
  template: `<ng-content>{{ locale.t("skipToContent.skipToMainContent") }}</ng-content>`,
})
export class SkipToContent {
  readonly href = input<string>("#main-content");
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly document = inject(DOCUMENT);
  protected readonly classes = computed(() => cn(SKIP_TO_CONTENT_CLASS, this.userClass()));

  protected skip(event: MouseEvent): void {
    const href = this.href();
    if (!href.startsWith("#") || href.length < 2) return;
    const target = this.document.getElementById(decodeURIComponent(href.slice(1)));
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus();
  }
}

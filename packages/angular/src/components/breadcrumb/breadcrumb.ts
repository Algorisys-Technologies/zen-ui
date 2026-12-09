import { ChangeDetectionStrategy, Component, Directive, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Breadcrumb — the Angular port of React's navigation-trail compound, built on
 * semantic <nav>/<ol>/<li>.
 *
 *   <nav zenBreadcrumb>
 *     <ol zenBreadcrumbList>
 *       <li zenBreadcrumbItem><a zenBreadcrumbLink routerLink="/">Home</a></li>
 *       <li zenBreadcrumbSeparator></li>
 *       <li zenBreadcrumbItem><span zenBreadcrumbPage>Settings</span></li>
 *     </ol>
 *   </nav>
 *
 * Every React part renders exactly one native element, so every part here is
 * an attribute on that element. That is not only the porting rule: an <li>
 * must be a direct child of its <ol>, and a `zen-breadcrumb-item` element in
 * between would break the list for a screen reader. `routerLink` sits on the
 * same <a> as `zenBreadcrumbLink` — React's `asChild`.
 */

/** `<nav zenBreadcrumb>` — a navigation landmark named "breadcrumb" (localised). */
@Directive({
  selector: "nav[zenBreadcrumb]",
  host: { "[attr.aria-label]": "label()" },
})
export class Breadcrumb {
  /** A caller's own name for the landmark wins, as React spreads props after it. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
  private readonly locale = injectLocale();
  protected readonly label = computed(() => this.ariaLabel() ?? this.locale.t("breadcrumb.label"));
}

@Directive({ selector: "ol[zenBreadcrumbList]", host: { "[class]": "classes()" } })
export class BreadcrumbList {
  readonly userClass = input<string>("", { alias: "class" });
  // Its own reset: without the opt-in preflight every separator <li> drew a
  // list marker ("Home1. › Accounts2. ›").
  protected readonly classes = computed(() =>
    cn(
      "zen-m-0 zen-list-none zen-p-0",
      "zen-flex zen-flex-wrap zen-items-center zen-gap-1.5 zen-break-words zen-text-sm zen-text-zen-muted-fg sm:zen-gap-2.5",
      this.userClass(),
    ),
  );
}

@Directive({ selector: "li[zenBreadcrumbItem]", host: { "[class]": "classes()" } })
export class BreadcrumbItem {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-inline-flex zen-items-center zen-gap-1.5", this.userClass()));
}

/** `<a zenBreadcrumbLink href|routerLink>` — the anchor is the caller's. */
@Directive({ selector: "a[zenBreadcrumbLink]", host: { "[class]": "classes()" } })
export class BreadcrumbLink {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-rounded-zen-sm zen-transition-colors hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      this.userClass(),
    ),
  );
}

/** `<span zenBreadcrumbPage>` — the current page: aria-current="page", not clickable. */
@Directive({
  selector: "span[zenBreadcrumbPage]",
  host: {
    role: "link",
    "aria-disabled": "true",
    "aria-current": "page",
    "[class]": "classes()",
  },
})
export class BreadcrumbPage {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-font-medium zen-text-zen-foreground", this.userClass()));
}

/** `<li zenBreadcrumbSeparator>` — "/" unless the caller projects their own. Hidden from AT. */
@Component({
  selector: "li[zenBreadcrumbSeparator]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "presentation", "aria-hidden": "true", "[class]": "classes()" },
  template: `<ng-content><span aria-hidden="true">/</span></ng-content>`, // i18n-ignore (markup and a "/" glyph, no words)
})
export class BreadcrumbSeparator {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("[&>svg]:zen-size-3.5 zen-text-zen-muted-fg", this.userClass()));
}

/** `<span zenBreadcrumbEllipsis>` — the collapsed middle of a long trail. */
@Component({
  selector: "span[zenBreadcrumbEllipsis]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "presentation", "aria-hidden": "true", "[class]": "classes()" },
  template: `&#8230;<span class="zen-sr-only">{{ locale.t("breadcrumb.more") }}</span>`,
})
export class BreadcrumbEllipsis {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly locale = injectLocale();
  protected readonly classes = computed(() =>
    cn("zen-flex zen-h-9 zen-w-9 zen-items-center zen-justify-center", this.userClass()),
  );
}

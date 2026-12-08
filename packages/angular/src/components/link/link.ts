import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { Icon } from "../icon/icon";

/**
 * Link — the Angular port of React's `<Link>`: a styled anchor.
 *
 *   <a zenLink href="/pricing">Pricing</a>
 *   <a zenLink href="https://www.algorisys.com" external>Algorisys</a>
 *   <p>Read the <a zenLink href="/docs" inline>documentation</a> first.</p>
 *   <a zenLink routerLink="/orders">Orders</a>      (React's asChild)
 *
 * `disabled`: an anchor cannot be disabled, so React renders a <span>. Here
 * the anchor loses its `href` (an <a> without href is not a link, not
 * focusable and not clickable — the same thing a span is) and says
 * aria-disabled.
 */
export const linkVariants = cva(
  [
    "zen-rounded-zen-sm zen-transition-colors",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
  ].join(" "),
  {
    variants: {
      size: { sm: "zen-text-xs", md: "zen-text-sm", lg: "zen-text-base" },
      inline: {
        true: "zen-text-inherit zen-underline zen-underline-offset-2 hover:zen-text-zen-primary",
        false: "zen-text-zen-primary zen-no-underline hover:zen-underline hover:zen-underline-offset-2",
      },
      disabled: {
        true: "zen-cursor-not-allowed zen-text-zen-muted-fg zen-no-underline hover:zen-no-underline",
        false: "zen-cursor-pointer",
      },
    },
    compoundVariants: [{ inline: true, size: ["sm", "md", "lg"], class: "zen-text-inherit" }],
    defaultVariants: { size: "md", inline: false, disabled: false },
  },
);

export type LinkSize = NonNullable<VariantProps<typeof linkVariants>["size"]>;

@Component({
  selector: "a[zenLink]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    "[attr.href]": "disabled() ? null : href()",
    "[attr.target]": "disabled() ? null : (target() ?? (external() ? '_blank' : null))",
    "[attr.rel]": "disabled() ? null : (rel() ?? (external() ? 'noopener noreferrer' : null))",
    "[attr.aria-disabled]": "disabled() ? 'true' : null",
    "[class]": "classes()",
  },
  template: `
    <ng-content />
    @if (external()) {
      <svg zenIcon name="external-link" [size]="12" class="zen-shrink-0"></svg>
      <span class="zen-sr-only">{{ locale.t("link.opensInNewTab") }}</span>
    }
  `,
})
export class Link {
  readonly href = input<string | null>(null);
  readonly target = input<string>();
  readonly rel = input<string>();
  readonly size = input<LinkSize>();
  readonly inline = input(false, { transform: booleanAttribute });
  /** Opens in a new tab, says so, and renders the mark that means it. */
  readonly external = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly classes = computed(() =>
    cn(
      linkVariants({ size: this.size(), inline: this.inline(), disabled: this.disabled() }),
      "zen-inline-flex zen-items-center zen-gap-1",
      this.userClass(),
    ),
  );
}

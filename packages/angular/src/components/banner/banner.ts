import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Banner — the Angular port of React's compound `<Banner>`: a page-top
 * persistent callout for app-wide context (verification reminders,
 * maintenance windows, impersonation).
 *
 *   <zen-banner color="warning" sticky>
 *     <zen-banner-icon><svg …></svg></zen-banner-icon>
 *     <zen-banner-content>
 *       <zen-banner-title>Verification required.</zen-banner-title>
 *       <zen-banner-description>Verify your email before continuing.</zen-banner-description>
 *     </zen-banner-content>
 *     <zen-banner-actions>
 *       <button zenButton size="sm" variant="outline">Verify now</button>
 *     </zen-banner-actions>
 *     <button zenBannerClose (click)="show.set(false)"></button>
 *   </zen-banner>
 *
 * Differs from Alert: full container width with no rounded corners, `sticky`
 * pins it to the top of the scroll viewport, and an inner max-width row keeps
 * long lines readable on wide screens. A polite live region (role=status).
 */

export const bannerVariants = cva(["zen-w-full zen-flex zen-items-center zen-gap-3 zen-px-4 zen-py-3 zen-text-sm zen-border-y"], {
  variants: {
    color: {
      neutral: "zen-bg-zen-muted zen-text-zen-foreground zen-border-zen-border",
      primary: "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-border-zen-primary-soft",
      info: "zen-bg-zen-info-soft zen-text-zen-info-soft-fg zen-border-zen-info-soft",
      success: "zen-bg-zen-success-soft zen-text-zen-success-soft-fg zen-border-zen-success-soft",
      warning: "zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg zen-border-zen-warning-soft",
      error: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-border-zen-error-soft",
      /** @deprecated spell it `error` — same tokens, same rendering. */
      destructive: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-border-zen-error-soft",
    },
    sticky: {
      true: "zen-sticky zen-top-0 zen-z-30",
      false: "",
    },
  },
  defaultVariants: {
    color: "info",
    sticky: false,
  },
});

export type BannerVariantProps = VariantProps<typeof bannerVariants>;

@Component({
  selector: "zen-banner",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "status", "aria-live": "polite", "[class]": "classes()" },
  // Inner row: centres the content within a max-width on wide screens so the
  // banner does not span 1600 px of edge-to-edge text.
  template: `<div class="zen-flex zen-items-center zen-gap-3 zen-w-full zen-max-w-[100rem] zen-mx-auto"><ng-content /></div>`,
})
export class Banner {
  readonly color = input<BannerVariantProps["color"]>();
  /** Pins the banner to the top of the scroll viewport. */
  readonly sticky = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(bannerVariants({ color: this.color(), sticky: this.sticky() }), this.userClass()),
  );
}

@Component({
  selector: "zen-banner-icon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", "[class]": "classes()" },
  template: `<ng-content />`,
})
export class BannerIcon {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex-shrink-0 zen-inline-flex zen-items-center", this.userClass()));
}

@Component({
  selector: "zen-banner-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class BannerContent {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex-1 zen-min-w-0 zen-inline-flex zen-flex-wrap zen-items-baseline zen-gap-x-2", this.userClass()),
  );
}

@Component({
  selector: "zen-banner-title",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class BannerTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-font-semibold", this.userClass()));
}

@Component({
  selector: "zen-banner-description",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class BannerDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-opacity-90", this.userClass()));
}

@Component({
  selector: "zen-banner-actions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class BannerActions {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex-shrink-0 zen-flex zen-items-center zen-gap-2", this.userClass()));
}

/**
 * The ✕ button, on the native `<button>`: `<button zenBannerClose (click)="show.set(false)">`.
 * Named by the localised `banner.dismissBanner`; a caller's `aria-label` wins.
 */
@Component({
  selector: "button[zenBannerClose]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    "[attr.aria-label]": "ariaLabel() ?? locale.t('banner.dismissBanner')",
    "[class]": "classes()",
  },
  template: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  `,
})
export class BannerClose {
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly locale = injectLocale();
  protected readonly classes = computed(() =>
    cn(
      "zen-flex-shrink-0 zen-inline-flex zen-items-center zen-justify-center",
      "zen-h-6 zen-w-6 zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer",
      "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.userClass(),
    ),
  );
}

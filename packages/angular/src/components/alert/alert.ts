import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Alert — the Angular port of React's compound `<Alert>`: inline feedback.
 *
 *   <zen-alert color="info" variant="soft">
 *     <zen-alert-icon><svg …></svg></zen-alert-icon>
 *     <zen-alert-content>
 *       <p zenAlertTitle>Heads up</p>
 *       <div zenAlertDescription>Your trial expires in 3 days.</div>
 *     </zen-alert-content>
 *     <zen-alert-actions>
 *       <button zenButton size="sm">Action</button>
 *     </zen-alert-actions>
 *     <button zenAlertClose (click)="dismiss()"></button>
 *   </zen-alert>
 *
 * Every part is opt-in. `role` defaults to `alert` (announced at once); pass
 * `role="status"` for less urgent messages. AlertClose only renders the styled,
 * localised ✕ button — the caller decides what dismissing means, through the
 * native `(click)`, exactly as React's `onClick`.
 *
 * Title and description are attributes on the caller's element. React renders
 * the title as a `<p>` and, since 14.9.0, the description as a `<div>`, so
 * `<p zenAlertTitle>` and `<div zenAlertDescription>` are the same DOM. Use a
 * `<div>` (or `<zen-alert-description>`) for a description that holds a list:
 * a `<ul>` inside a `<p>` is invalid HTML and the parser closes the paragraph
 * before it. `<h3 zenAlertTitle>` gives a real heading. `<zen-alert-title>` /
 * `<zen-alert-description>` also work, as blocks with no margins.
 */

export const alertVariants = cva(["zen-relative zen-w-full zen-rounded-zen-md zen-p-3", "zen-flex zen-items-start zen-gap-2"], {
  variants: {
    color: {
      neutral: "",
      primary: "",
      info: "",
      success: "",
      warning: "",
      error: "",
      /** @deprecated spell it `error` — same tokens, same rendering. */
      destructive: "",
    },
    variant: {
      soft: "",
      outline: "zen-bg-zen-background",
    },
  },
  compoundVariants: [
    // soft (Zen theme "Sky Bg" / tinted background)
    { variant: "soft", color: "neutral", class: "zen-bg-zen-muted zen-text-zen-foreground zen-border zen-border-zen-border" },
    { variant: "soft", color: "primary", class: "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-border zen-border-zen-primary-soft" },
    { variant: "soft", color: "info", class: "zen-bg-zen-info-soft zen-text-zen-info-soft-fg zen-border zen-border-zen-info-soft" },
    { variant: "soft", color: "success", class: "zen-bg-zen-success-soft zen-text-zen-success-soft-fg zen-border zen-border-zen-success-soft" },
    { variant: "soft", color: "warning", class: "zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg zen-border zen-border-zen-warning-soft" },
    { variant: "soft", color: "error", class: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-border zen-border-zen-error-soft" },
    { variant: "soft", color: "destructive", class: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-border zen-border-zen-error-soft" },
    // outline (Zen theme "Opaque Bg" / white surface with colored border)
    { variant: "outline", color: "neutral", class: "zen-border zen-border-zen-border zen-text-zen-foreground" },
    { variant: "outline", color: "primary", class: "zen-border zen-border-zen-primary zen-text-zen-foreground" },
    { variant: "outline", color: "info", class: "zen-border zen-border-zen-info zen-text-zen-foreground" },
    { variant: "outline", color: "success", class: "zen-border zen-border-zen-success zen-text-zen-foreground" },
    { variant: "outline", color: "warning", class: "zen-border zen-border-zen-warning zen-text-zen-foreground" },
    { variant: "outline", color: "error", class: "zen-border zen-border-zen-error zen-text-zen-foreground" },
    { variant: "outline", color: "destructive", class: "zen-border zen-border-zen-error zen-text-zen-foreground" },
  ],
  defaultVariants: {
    variant: "soft",
    color: "info",
  },
});

export type AlertVariantProps = VariantProps<typeof alertVariants>;

@Component({
  selector: "zen-alert",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.role]": "role()", "[class]": "classes()" },
  template: `<ng-content />`,
})
export class Alert {
  readonly color = input<AlertVariantProps["color"]>();
  readonly variant = input<AlertVariantProps["variant"]>();
  /** `alert` announces at once; `status` politely. */
  readonly role = input<string>("alert");
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(alertVariants({ color: this.color(), variant: this.variant() }), this.userClass()),
  );
}

@Component({
  selector: "zen-alert-icon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertIcon {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-shrink-0 zen-inline-flex zen-items-center zen-justify-center zen-mt-0.5", this.userClass()),
  );
}

@Component({
  selector: "zen-alert-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertContent {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-min-w-0 zen-flex-1 zen-flex zen-flex-col zen-gap-1", this.userClass()));
}

/** React renders a `<p>`; the element form is a block, or put `zenAlertTitle` on a heading. */
@Component({
  selector: "zen-alert-title, [zenAlertTitle]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-block zen-font-semibold zen-leading-tight zen-text-sm", this.userClass()));
}

@Component({
  selector: "zen-alert-description, [zenAlertDescription]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-block zen-text-sm zen-opacity-90 zen-leading-snug", this.userClass()));
}

@Component({
  selector: "zen-alert-actions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertActions {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-ml-auto zen-shrink-0 zen-flex zen-items-center zen-gap-4 zen-self-center", this.userClass()),
  );
}

/**
 * The ✕ button, on the native `<button>`: `<button zenAlertClose (click)="hide()">`.
 * Named by the localised `alert.dismiss`; a caller's `aria-label` wins.
 */
@Component({
  selector: "button[zenAlertClose]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    "[attr.aria-label]": "ariaLabel() ?? locale.t('alert.dismiss')",
    "[class]": "classes()",
  },
  template: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  `,
})
export class AlertClose {
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly locale = injectLocale();
  protected readonly classes = computed(() =>
    cn(
      "zen-shrink-0 zen-inline-flex zen-items-center zen-justify-center zen-h-6 zen-w-6 zen-rounded-zen-sm",
      "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-current zen-opacity-70",
      "hover:zen-opacity-100 hover:zen-bg-[color-mix(in_srgb,currentColor_10%,transparent)]",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.userClass(),
    ),
  );
}

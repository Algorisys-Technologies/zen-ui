import { ChangeDetectionStrategy, Component, Directive, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Card — the Angular port of React's `<Card>`: a generic surface with opt-in
 * Header / Title / Description / Content / Footer parts.
 *
 *   <zen-card>
 *     <zen-card-header>
 *       <h3 zenCardTitle>Account</h3>
 *       <p zenCardDescription>Your billing + contact info.</p>
 *     </zen-card-header>
 *     <zen-card-content>…</zen-card-content>
 *     <zen-card-footer><button zenButton>Save</button></zen-card-footer>
 *   </zen-card>
 *
 * The title and description are attribute directives on the caller's heading
 * and paragraph, as DialogTitle is: React renders an `<h3>` and a `<p>`, and the
 * host IS that element here, so the heading level stays the caller's choice
 * without a wrapper element between the text and its role.
 *
 * The container parts are `zen-*` elements. A custom element is `display:
 * inline` by default, so the parts whose React classes set no display (Card,
 * CardContent) add `zen-block` — React's `<div>` is a block for free.
 */
export const cardVariants = cva(["zen-rounded-zen-md zen-border zen-bg-zen-background zen-text-zen-foreground"], {
  variants: {
    variant: {
      elevated: "zen-border-zen-border zen-shadow-zen-sm",
      outlined: "zen-border-zen-border",
      ghost: "zen-border-transparent",
    },
    padding: {
      none: "",
      sm: "zen-p-3",
      md: "zen-p-zen-card",
      lg: "zen-p-6",
    },
  },
  defaultVariants: {
    variant: "outlined",
    padding: "none",
  },
});

export type CardVariantProps = VariantProps<typeof cardVariants>;

@Component({
  selector: "zen-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class Card {
  readonly variant = input<CardVariantProps["variant"]>();
  readonly padding = input<CardVariantProps["padding"]>();
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-block", cardVariants({ variant: this.variant(), padding: this.padding() }), this.userClass()),
  );
}

@Component({
  selector: "zen-card-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class CardHeader {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-flex-col zen-gap-1 zen-p-zen-card zen-pb-3", this.userClass()),
  );
}

/** The card's heading. React renders an `<h3>`: `<h3 zenCardTitle>Account</h3>`. */
@Directive({ selector: "[zenCardTitle]", host: { "[class]": "classes()" } })
export class CardTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-text-base zen-font-semibold zen-leading-tight zen-m-0 zen-text-zen-foreground", this.userClass()),
  );
}

/** Supporting text under the title: `<p zenCardDescription>…</p>`. */
@Directive({ selector: "[zenCardDescription]", host: { "[class]": "classes()" } })
export class CardDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-text-sm zen-text-zen-muted-fg zen-m-0", this.userClass()));
}

@Component({
  selector: "zen-card-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class CardContent {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-block zen-p-zen-card zen-pt-0", this.userClass()));
}

@Component({
  selector: "zen-card-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class CardFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-items-center zen-gap-2 zen-p-zen-card zen-pt-3 zen-border-t zen-border-zen-border",
      this.userClass(),
    ),
  );
}

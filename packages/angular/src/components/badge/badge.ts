import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { badgeVariants, type BadgeVariantProps } from "@algorisys/zen-ui-core/variants";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Badge — the Angular port of React's `<Badge>`: a styled span.
 *
 *   <zen-badge color="success" variant="soft">Paid</zen-badge>
 *   <a zenBadge href="/inbox">3 new</a>      (React's asChild)
 */
@Component({
  selector: "zen-badge, [zenBadge]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class Badge {
  readonly variant = input<BadgeVariantProps["variant"]>();
  readonly color = input<BadgeVariantProps["color"]>();
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(badgeVariants({ variant: this.variant(), color: this.color() }), this.userClass()),
  );
}

export { badgeVariants };
export type { BadgeVariantProps };

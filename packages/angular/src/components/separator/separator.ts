import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Separator — the Angular port of React's Radix Separator.
 *
 *   <zen-separator />
 *   <zen-separator orientation="vertical" [decorative]="false" />
 *
 * Decorative by default (role=none, so screen readers skip it), like Radix;
 * `[decorative]="false"` makes it role=separator with aria-orientation.
 */
@Component({
  selector: "zen-separator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.role]": "decorative() ? 'none' : 'separator'",
    "[attr.aria-orientation]": "!decorative() && orientation() === 'vertical' ? 'vertical' : null",
    "[attr.data-orientation]": "orientation()",
    "[class]": "classes()",
  },
  template: ``,
})
export class Separator {
  readonly orientation = input<"horizontal" | "vertical">("horizontal");
  readonly decorative = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-block zen-shrink-0 zen-bg-zen-border",
      this.orientation() === "horizontal" ? "zen-h-px zen-w-full" : "zen-h-full zen-w-px",
      this.userClass(),
    ),
  );
}

import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Skeleton — the Angular port of React's `<Skeleton>`: an animated muted box
 * you size with utility classes, one per visual block while the real content
 * loads.
 *
 *   <zen-skeleton class="zen-h-4 zen-w-32" />
 *   <zen-skeleton class="zen-h-12 zen-w-12 zen-rounded-zen-full" />
 *
 * React renders a `<div>`; the host here is a custom element, which is inline
 * by default and would ignore the height and width a caller gives it, so
 * `zen-block` leads the class list. A caller's display class still wins
 * through `cn()`.
 */
@Component({
  selector: "zen-skeleton",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: ``,
})
export class Skeleton {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-block zen-animate-pulse zen-rounded-zen-md zen-bg-zen-muted", this.userClass()),
  );
}

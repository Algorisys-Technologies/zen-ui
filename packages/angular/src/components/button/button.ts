import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input } from "@angular/core";
import { buttonVariants, type ButtonVariantProps } from "@algorisys/zen-ui-core/variants";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Button — the Angular port of React's `<Button>`.
 *
 *   <button zenButton variant="outline" color="neutral" (click)="save()">Save</button>
 *   <a zenButton href="/orders">Orders</a>
 *
 * An ATTRIBUTE selector on the native element, not a `<zen-button>` wrapper: the
 * host IS the `<button>`/`<a>`, so `type`, `form`, `routerLink`, focus and form
 * submission behave exactly as the platform defines them. That is what React's
 * `asChild` exists to buy, so this binding has no `asChild` — putting the
 * directive on an `<a>` is the same thing.
 *
 * `class` is an input (aliased) so it is merged through `cn()` like React's
 * `className`: `class="zen-w-full"` overrides a variant's width instead of
 * racing it in stylesheet order.
 *
 * Icons: project them with `iconLeft` / `iconRight` attributes. While
 * `loading`, the left icon is replaced by a spinner and the right one hidden.
 */
@Component({
  selector: "button[zenButton], a[zenButton]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[attr.type]": "isAnchor ? null : (type() ?? 'button')",
    "[attr.disabled]": "!isAnchor && isDisabled() ? '' : null",
    "[attr.aria-disabled]": "isAnchor && isDisabled() ? 'true' : null",
    "[attr.aria-busy]": "loading() ? 'true' : null",
    "[attr.data-loading]": "loading() ? '' : null",
  },
  template: `
    @if (loading()) {
      <svg class="zen-animate-spin zen-h-4 zen-w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle class="zen-opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="zen-opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
    } @else {
      <ng-content select="[iconLeft]" />
    }
    <ng-content />
    @if (!loading()) {
      <ng-content select="[iconRight]" />
    }
  `,
})
export class Button {
  readonly variant = input<ButtonVariantProps["variant"]>();
  readonly color = input<ButtonVariantProps["color"]>();
  readonly size = input<ButtonVariantProps["size"]>();
  readonly shape = input<ButtonVariantProps["shape"]>();
  readonly multiline = input(false, { transform: booleanAttribute });
  /** Shows a spinner and disables the button. */
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Defaults to `"button"` so a Button inside a form does not submit it by accident. */
  readonly type = input<"button" | "submit" | "reset">();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly isAnchor: boolean;
  protected readonly isDisabled = computed(() => this.disabled() || this.loading());
  protected readonly classes = computed(() =>
    cn(
      buttonVariants({
        variant: this.variant(),
        color: this.color(),
        size: this.size(),
        shape: this.shape(),
        multiline: this.multiline(),
      }),
      this.userClass(),
    ),
  );

  constructor() {
    // Read once: an element cannot change its tag.
    this.isAnchor = inject(ElementRef<HTMLElement>).nativeElement.tagName === "A";
  }
}

export { buttonVariants };
export type { ButtonVariantProps };

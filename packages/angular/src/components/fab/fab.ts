import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { ButtonVariantProps } from "@algorisys/zen-ui-core/variants";
import { Button } from "../button/button";
import { swallowOwnClicks } from "../../lib/own-click";

/**
 * FAB — the Angular port of React's fixed-position floating action button:
 * a Button with positioning and elevation, inside a fixed container.
 *
 *   <zen-fab aria-label="Add" (click)="add()"><svg iconLeft …/></zen-fab>
 *   <zen-fab position="bottom-left" color="error" aria-label="Delete">…</zen-fab>
 *
 * The element is React's fixed `<div>`; the round `<button>` is inside it,
 * and — as in React — `class`, `aria-label` and the Button inputs go to the
 * button, `position` to the container. A `(click)` on the element is the
 * button's click bubbling (a disabled button fires none).
 *
 * For a speed-dial menu, compose with DropdownMenu, as React's demo does: put
 * `zenDropdownMenuTrigger` on an element around the FAB.
 */

const fabContainer = cva(["zen-fixed zen-z-40"], {
  variants: {
    position: {
      "bottom-right": "zen-bottom-6 zen-right-6",
      "bottom-left": "zen-bottom-6 zen-left-6",
      "top-right": "zen-top-6 zen-right-6",
      "top-left": "zen-top-6 zen-left-6",
    },
  },
  defaultVariants: {
    position: "bottom-right",
  },
});

type FabPosition = NonNullable<VariantProps<typeof fabContainer>["position"]>;

const SHAPE_BY_SIZE: Record<"md" | "lg" | "xl", string> = {
  md: "zen-h-12 zen-w-12",
  lg: "zen-h-14 zen-w-14",
  xl: "zen-h-16 zen-w-16",
};

@Component({
  selector: "zen-fab",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  host: {
    // [attr.class], not [class]: a caller's static class is the BUTTON's (as
    // React's className), and Angular would otherwise also write it here.
    "[attr.class]": "containerClasses()",
    // The name is the button's; the container is not a control.
    "[attr.aria-label]": "null",
  },
  template: `
    <button
      zenButton
      shape="circle"
      [color]="color()"
      [variant]="variant()"
      [type]="type()"
      [loading]="loading()"
      [disabled]="disabled()"
      [class]="buttonClasses()"
      [attr.aria-label]="ariaLabel() ?? null"
    >
      <ng-container ngProjectAs="[iconLeft]"><ng-content select="[iconLeft]" /></ng-container>
      <ng-content />
      <ng-container ngProjectAs="[iconRight]"><ng-content select="[iconRight]" /></ng-container>
    </button>
  `,
})
export class FAB {
  readonly position = input<FabPosition>("bottom-right");
  readonly size = input<"md" | "lg" | "xl">("lg");
  readonly color = input<ButtonVariantProps["color"]>("primary");
  readonly variant = input<ButtonVariantProps["variant"]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly type = input<"button" | "submit" | "reset">();
  /** The button's accessible name — an icon-only FAB needs one. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
  /** Classes for the BUTTON, as React's `className`. */
  readonly userClass = input<string>("", { alias: "class" });

  constructor() {
    swallowOwnClicks();
  }

  protected readonly containerClasses = computed(() => cn(fabContainer({ position: this.position() })));
  protected readonly buttonClasses = computed(() =>
    cn("zen-shadow-md hover:zen-shadow-lg", SHAPE_BY_SIZE[this.size()], this.userClass()),
  );
}

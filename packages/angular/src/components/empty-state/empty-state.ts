import { ChangeDetectionStrategy, Component, Directive, booleanAttribute, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * EmptyState — the Angular port of React's `<EmptyState>`: the surface shown
 * when a list, table or dashboard has no data yet.
 *
 *   <zen-empty-state>
 *     <zen-empty-state-icon><svg …></svg></zen-empty-state-icon>
 *     <h3 zenEmptyStateTitle>No invoices yet</h3>
 *     <p zenEmptyStateDescription>Create your first invoice to track revenue.</p>
 *     <zen-empty-state-actions>
 *       <button zenButton>Create invoice</button>
 *     </zen-empty-state-actions>
 *   </zen-empty-state>
 *
 * `size="sm"` for inline empty states (table body, menu), `size="lg"` for a
 * full-page first-run screen. `bordered` adds a dashed border and muted ground
 * for "drop something here" / "this is intentionally empty".
 *
 * The title and description are attribute directives on the caller's `<h3>` and
 * `<p>` (React renders exactly those), as DialogTitle is.
 */
export const emptyStateVariants = cva(
  ["zen-flex zen-flex-col zen-items-center zen-justify-center zen-text-center", "zen-text-zen-foreground"],
  {
    variants: {
      size: {
        sm: "zen-py-6 zen-px-3 zen-gap-1.5",
        md: "zen-py-10 zen-px-6 zen-gap-3",
        lg: "zen-py-16 zen-px-8 zen-gap-4",
      },
      bordered: {
        true: "zen-border-2 zen-border-dashed zen-border-zen-border zen-rounded-zen-md zen-bg-zen-muted",
        false: "",
      },
    },
    defaultVariants: {
      size: "md",
      bordered: false,
    },
  },
);

export type EmptyStateVariantProps = VariantProps<typeof emptyStateVariants>;

@Component({
  selector: "zen-empty-state",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "status", "[class]": "classes()" },
  template: `<ng-content />`,
})
export class EmptyState {
  readonly size = input<EmptyStateVariantProps["size"]>();
  readonly bordered = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(emptyStateVariants({ size: this.size(), bordered: this.bordered() }), this.userClass()),
  );
}

/**
 * Wraps the leading icon in a muted circular tile, so a projected SVG gets a
 * consistent frame. Hidden from assistive tech: the title says what it means.
 */
@Component({
  selector: "zen-empty-state-icon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", "[class]": "classes()" },
  template: `<ng-content />`,
})
export class EmptyStateIcon {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-inline-flex zen-items-center zen-justify-center",
      "zen-h-12 zen-w-12 zen-rounded-zen-full zen-bg-zen-muted zen-text-zen-muted-fg",
      "zen-mb-1",
      this.userClass(),
    ),
  );
}

/** React renders an `<h3>`: `<h3 zenEmptyStateTitle>No invoices yet</h3>`. */
@Directive({ selector: "[zenEmptyStateTitle]", host: { "[class]": "classes()" } })
export class EmptyStateTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-text-base zen-font-semibold zen-m-0", this.userClass()));
}

/** `<p zenEmptyStateDescription>…</p>`, capped at a short line length. */
@Directive({ selector: "[zenEmptyStateDescription]", host: { "[class]": "classes()" } })
export class EmptyStateDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-text-sm zen-text-zen-muted-fg zen-max-w-[40ch] zen-m-0 zen-leading-relaxed", this.userClass()),
  );
}

@Component({
  selector: "zen-empty-state-actions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class EmptyStateActions {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-flex-wrap zen-items-center zen-justify-center zen-gap-2 zen-mt-2", this.userClass()),
  );
}

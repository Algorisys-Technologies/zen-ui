import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Loading — the Angular port of React's `<Loading>`: an animated SVG spinner.
 *
 *   <zen-loading />                              sr-only label, md primary
 *   <zen-loading size="xl" label="Submitting…" />
 *   <zen-loading color="current" size="sm" label="" />   decorative, inside a Button
 *
 * The DOM is React's: an inline-flex `<span>` (the host) around the `<svg
 * role="status" aria-label>` and a visually hidden copy of the label. `class`
 * goes on the `<svg>`, as React's `className` does. `label` defaults to the
 * locale's "loading.label"; `label=""` makes the spinner presentational, so
 * the surrounding element must carry the loading semantics (aria-busy).
 */
const spinnerVariants = cva("zen-animate-spin", {
  variants: {
    size: {
      sm: "zen-h-3 zen-w-3",
      md: "zen-h-4 zen-w-4",
      lg: "zen-h-6 zen-w-6",
      xl: "zen-h-10 zen-w-10",
    },
    color: {
      primary: "zen-text-zen-primary",
      neutral: "zen-text-zen-foreground",
      info: "zen-text-zen-info",
      success: "zen-text-zen-success",
      warning: "zen-text-zen-warning",
      error: "zen-text-zen-error",
      current: "zen-text-current",
    },
  },
  defaultVariants: {
    size: "md",
    color: "primary",
  },
});

type SpinnerVariantProps = VariantProps<typeof spinnerVariants>;

@Component({
  selector: "zen-loading",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: inline-flex; align-items: center; gap: 6px" },
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      [attr.role]="text() ? 'status' : 'presentation'"
      [attr.aria-label]="text() || null"
      [attr.aria-hidden]="text() ? null : 'true'"
      [attr.class]="classes()"
    >
      <circle class="zen-opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
      <path class="zen-opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
    @if (text()) {
      <span
        style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0"
        >{{ text() }}</span
      >
    }
  `,
})
export class Loading {
  readonly size = input<SpinnerVariantProps["size"]>();
  readonly color = input<SpinnerVariantProps["color"]>();
  /** Accessible label (visually hidden). Default: the locale's "Loading". `""` marks it decorative. */
  readonly label = input<string | undefined>(undefined);
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly text = computed(() => this.label() ?? this.locale.t("loading.label"));
  protected readonly classes = computed(() =>
    cn(spinnerVariants({ size: this.size(), color: this.color() }), this.userClass()),
  );

  constructor() {
    // Angular also writes a static `class="…"` onto the host even though `class`
    // is an input here. React's className styles the <svg> only, and the host
    // is React's unstyled wrapper <span>, so take it back off.
    inject(ElementRef<HTMLElement>).nativeElement.removeAttribute("class");
  }
}

export { spinnerVariants };

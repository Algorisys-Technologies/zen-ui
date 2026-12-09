import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";

export const labelVariants = cva(["zen-font-medium zen-leading-none zen-text-zen-foreground"], {
  variants: {
    size: {
      sm: "zen-text-xs",
      md: "zen-text-sm",
      lg: "zen-text-base",
    },
    disabled: {
      true: "zen-cursor-not-allowed zen-opacity-70",
      false: "",
    },
  },
  defaultVariants: { size: "md", disabled: false },
});

/**
 * Label — the Angular port of React's `<Label>`: the standalone `<label>` for a
 * control that is not inside a Form.
 *
 *   <label zenLabel for="email">Email</label>
 *   <input zenInput id="email" />
 *
 * On the native `<label>`, so `for` names and focuses (or toggles) the control
 * — React's `htmlFor` is the platform attribute here.
 *
 * `required` renders the asterisk as decoration and states the requirement in
 * text for assistive tech, because a bare "*" is not a word a screen reader
 * conveys as "required". `disabled` dims the label and disables nothing.
 *
 * The `peer-disabled:` rules fire when the labelled control is an EARLIER
 * sibling carrying `zen-peer` that matches `:disabled` — Checkbox and Switch
 * here are native buttons, so they do (as in React).
 */
@Component({
  selector: "label[zenLabel]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[attr.data-disabled]": "disabled() ? '' : null",
  },
  template: `<ng-content />@if (required()) {<span aria-hidden="true" class="zen-ml-0.5 zen-text-zen-error">*</span><span class="zen-sr-only"> (required)</span>}`,
})
export class Label {
  readonly size = input<NonNullable<VariantProps<typeof labelVariants>["size"]>>("md");
  /** Appends a decorative asterisk plus screen-reader-only "(required)". */
  readonly required = input(false, { transform: booleanAttribute });
  /** Dims the label. Does not disable anything — labels take no input. */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      labelVariants({ size: this.size(), disabled: this.disabled() }),
      "peer-disabled:zen-cursor-not-allowed peer-disabled:zen-opacity-70",
      this.userClass(),
    ),
  );
}

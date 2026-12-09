import { ChangeDetectionStrategy, Component, HostAttributeToken, booleanAttribute, computed, inject, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Stack — the Angular port of React's `<Stack>`: a minimal flexbox layout
 * primitive laying its children out in a row or column with configurable
 * alignment, wrapping, gap and padding.
 *
 *   <zen-stack [gap]="16">…</zen-stack>
 *   <zen-stack direction="row" align="center" justify="between">…</zen-stack>
 *
 * The host is the flex container (`zen-flex`, so the custom element is not
 * inline). gap / padding are inline styles as in React, where a caller's
 * `style` is spread last and wins. Angular ranks a component's host style
 * binding ABOVE the element's static `style` attribute (measured), so the
 * static attribute is read once and a property it sets keeps its value.
 */

const ALIGN = {
  start: "zen-items-start",
  center: "zen-items-center",
  end: "zen-items-end",
  stretch: "zen-items-stretch",
} as const;

const JUSTIFY = {
  start: "zen-justify-start",
  center: "zen-justify-center",
  end: "zen-justify-end",
  between: "zen-justify-between",
} as const;

export type StackAlign = keyof typeof ALIGN;
export type StackJustify = keyof typeof JUSTIFY;

/**
 * number = px, or any CSS length. A bare number written as a static attribute
 * (`gap="8"`) arrives as the string "8" — it means px here too, where React
 * would pass the invalid length "8" through.
 */
const len = (v: number | string | undefined | null): string | null =>
  v === undefined || v === null || v === ""
    ? null
    : typeof v === "number" || /^\d+(\.\d+)?$/.test(v)
      ? `${v}px`
      : v;

@Component({
  selector: "zen-stack",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[style.gap]": "gapStyle()",
    "[style.padding]": "paddingStyle()",
  },
  template: `<ng-content />`,
})
export class Stack {
  /** Main-axis direction (default "column"). */
  readonly direction = input<"row" | "column">("column");
  /** Cross-axis alignment. */
  readonly align = input<StackAlign>();
  /** Main-axis distribution. */
  readonly justify = input<StackJustify>();
  /** Allow children to wrap (rows). */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Gap between children — number = px, or any CSS length. */
  readonly gap = input<number | string>();
  /** Inner padding — number = px, or any CSS length. */
  readonly padding = input<number | string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly callerStyle = inject(new HostAttributeToken("style"), { optional: true }) ?? "";
  /** The caller's static value for a property, if their `style` sets one. */
  private callerValue(prop: string): string | null {
    return new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i").exec(this.callerStyle)?.[1]?.trim() ?? null;
  }
  // Re-asserting the caller's value, not binding nothing: a host style binding
  // that goes null REMOVES the property, static value included (measured).
  protected readonly gapStyle = computed(() => this.callerValue("gap") ?? len(this.gap()));
  protected readonly paddingStyle = computed(() => this.callerValue("padding") ?? len(this.padding()));
  protected readonly classes = computed(() => {
    const align = this.align();
    const justify = this.justify();
    return cn(
      "zen-flex",
      this.direction() === "row" ? "zen-flex-row" : "zen-flex-col",
      this.wrap() && "zen-flex-wrap",
      align && ALIGN[align],
      justify && JUSTIFY[justify],
      this.userClass(),
    );
  });
}

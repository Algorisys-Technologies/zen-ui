import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Progress — the Angular port of React's Radix-backed `<Progress>`.
 *
 *   <zen-progress [value]="67" />            determinate
 *   <zen-progress [value]="null" />          indeterminate
 *
 * The ARIA and data attributes are Radix's, so the two bindings expose the
 * same thing: role=progressbar, aria-valuemin 0, aria-valuemax `max`,
 * aria-valuenow and aria-valuetext ("42%") while determinate, and
 * `data-state="indeterminate|loading|complete"` with `data-value`/`data-max`
 * on the track and the indicator. A value outside 0..max is indeterminate,
 * as in Radix.
 *
 * React renders a `<div>`; the host is a custom element, inline by default,
 * so `zen-block` leads the track's classes (a caller's display class wins).
 */
export type ProgressSize = "sm" | "md" | "lg";
export type ProgressColor = "primary" | "neutral" | "info" | "success" | "warning" | "error";

const TRACK_HEIGHT: Record<ProgressSize, string> = {
  sm: "zen-h-1",
  md: "zen-h-2",
  lg: "zen-h-3",
};
const FILL_BG: Record<ProgressColor, string> = {
  primary: "zen-bg-zen-primary",
  neutral: "zen-bg-zen-neutral",
  info: "zen-bg-zen-info",
  success: "zen-bg-zen-success",
  warning: "zen-bg-zen-warning",
  error: "zen-bg-zen-error",
};

const DEFAULT_MAX = 100;
const defaultValueLabel = (value: number, max: number): string => `${Math.round((value / max) * 100)}%`;

@Component({
  selector: "zen-progress",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "progressbar",
    "aria-valuemin": "0",
    "[attr.aria-valuemax]": "safeMax()",
    "[attr.aria-valuenow]": "safeValue()",
    "[attr.aria-valuetext]": "valueText()",
    "[attr.data-state]": "state()",
    "[attr.data-value]": "safeValue()",
    "[attr.data-max]": "safeMax()",
    "[class]": "classes()",
  },
  template: `<div
    [attr.data-state]="state()"
    [attr.data-value]="safeValue()"
    [attr.data-max]="safeMax()"
    [class]="indicatorClasses()"
    [style.transform]="transform()"
  ></div>`,
})
export class Progress {
  /** 0..max; `null` (the default) is indeterminate. */
  readonly value = input<number | null | undefined>(null);
  readonly max = input<number>(DEFAULT_MAX);
  /** The spoken value — Radix's `getValueLabel`. Default: the rounded percentage. */
  readonly getValueLabel = input<(value: number, max: number) => string>(defaultValueLabel);
  readonly size = input<ProgressSize>("md");
  readonly color = input<ProgressColor>("primary");
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly safeMax = computed(() => {
    const m = this.max();
    return typeof m === "number" && !Number.isNaN(m) && m > 0 ? m : DEFAULT_MAX;
  });
  protected readonly safeValue = computed(() => {
    const v = this.value();
    return typeof v === "number" && !Number.isNaN(v) && v >= 0 && v <= this.safeMax() ? v : null;
  });
  protected readonly state = computed(() => {
    const v = this.safeValue();
    if (v === null) return "indeterminate";
    return v === this.safeMax() ? "complete" : "loading";
  });
  protected readonly valueText = computed(() => {
    const v = this.safeValue();
    return v === null ? null : this.getValueLabel()(v, this.safeMax());
  });
  // React's: translateX(-(100 - value)%), reading the raw value as a percentage.
  protected readonly transform = computed(() => `translateX(-${100 - (this.value() ?? 0)}%)`);
  protected readonly classes = computed(() =>
    cn(
      "zen-block zen-relative zen-w-full zen-overflow-hidden zen-rounded-zen-full zen-bg-zen-muted",
      TRACK_HEIGHT[this.size()],
      this.userClass(),
    ),
  );
  protected readonly indicatorClasses = computed(() =>
    cn("zen-h-full zen-w-full zen-flex-1 zen-transition-transform", FILL_BG[this.color()]),
  );
}

import {
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { cardVariants } from "../card/card";
import { Icon } from "../icon/icon";
import { Skeleton } from "../skeleton/skeleton";
import { injectLocale } from "../locale/locale";

/**
 * StatCard — the Angular port of React's labelled figure: optionally an icon,
 * a delta, a line of context and somewhere to go.
 *
 *   <zen-stat-card label="Completion rate" value="87%" color="success"
 *                  [trend]="{ value: '+12%', direction: 'up' }">
 *     <svg zenIcon icon name="check-circle" [size]="22"></svg>
 *   </zen-stat-card>
 *
 * React picks the element from its props: `href` makes an `<a>`, `onClick` a
 * `<button>`, neither a `<div>`. Here the CALLER picks it, as with Button:
 * `<a zenStatCard href="/responses">` (or `routerLink`), `<button zenStatCard
 * (click)="open()">`, or `<zen-stat-card>`. So `href` is the anchor's own
 * attribute and `onClick` the button's own `(click)`, and a router link needs
 * no `as`.
 *
 * The surface is Card's — `cardVariants`, not a copy. The icon is bare (no
 * tinted tile) and an interactive card shifts tone rather than lifting.
 */

export type StatCardColor = "primary" | "neutral" | "info" | "success" | "warning" | "error";

export interface StatCardTrend {
  value: string | number;
  direction: "up" | "down" | "flat";
  /** Overrides the direction's default colour: up is not universally good (churn, cost, error rate). */
  color?: StatCardColor;
}

const TEXT: Record<StatCardColor, string> = {
  primary: "zen-text-zen-primary",
  neutral: "zen-text-zen-muted-fg",
  info: "zen-text-zen-info",
  success: "zen-text-zen-success",
  warning: "zen-text-zen-warning-text",
  error: "zen-text-zen-error",
};

/** The conventional reading, overridable per trend because it is only a convention. */
const TREND_COLOR: Record<StatCardTrend["direction"], StatCardColor> = { up: "success", down: "error", flat: "neutral" };
// No "flat" glyph in the set; a sideways arrow is the flat one.
const TREND_ICON = { up: "arrow-up", down: "arrow-down", flat: "arrow-right" } as const;
/** The arrow is the only thing carrying direction, so it is named, not hidden. */
const TREND_LABEL = { up: "statCard.trendingUp", down: "statCard.trendingDown", flat: "statCard.flat" } as const;

@Component({
  selector: "zen-stat-card, a[zenStatCard], button[zenStatCard]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Skeleton],
  host: {
    "[class]": "classes()",
    "[attr.type]": "isButton ? 'button' : null",
    "[attr.aria-busy]": "loading() ? 'true' : null",
    // `value` and `label` are inputs here, and Angular also writes a static
    // attribute that matches an input onto the element: a <button value> would
    // submit it. React puts neither attribute on the element.
    "[attr.value]": "null",
    "[attr.label]": "null",
  },
  template: `
    <div class="zen-flex zen-items-start zen-justify-between zen-gap-3">
      <div class="zen-flex zen-min-w-0 zen-flex-col zen-gap-1.5">
        <span class="zen-truncate zen-text-sm zen-text-zen-muted-fg">{{ label() }}</span>
        @if (loading()) {
          <zen-skeleton class="zen-h-7 zen-w-24" />
        } @else {
          <span [class]="valueClasses()">{{ value() }}</span>
        }
        @if (trendView(); as t) {
          <span [class]="t.classes">
            <svg zenIcon [name]="t.icon" [size]="13" [title]="t.label"></svg>{{ t.value }}
          </span>
        }
        @if (description() && !loading()) {
          <span class="zen-text-xs zen-text-zen-muted-fg">{{ description() }}</span>
        }
      </div>
      <!-- Bare: no tile, no chip. Out of layout when nothing is projected. -->
      <span aria-hidden="true" [class]="iconClasses()"><ng-content select="[icon]" /></span>
    </div>
    <div class="zen-mt-3" data-stat-chart="" [hidden]="!hasChart()">
      @if (loading()) {
        <zen-skeleton class="zen-h-12 zen-w-full" />
      }
      <div #chartSlot [class]="loading() ? 'zen-hidden' : 'zen-contents'"><ng-content select="[chart]" /></div>
    </div>
  `,
})
export class StatCard implements AfterViewInit {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  /** A line under the value in your own words ("62 invoices outstanding"). Not a trend. */
  readonly description = input<string>();
  /** Tints the icon and the default trend. Default "neutral" — a statistic is not an alert. */
  readonly color = input<StatCardColor>("neutral");
  readonly trend = input<StatCardTrend>();
  /** Swaps the figure (and chart) for a skeleton and marks the card busy. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** "lg": the hero of a dashboard row, with a larger figure. */
  readonly size = input<"md" | "lg">("md");
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  protected readonly isButton = this.host.tagName === "BUTTON";
  private readonly interactive = this.host.tagName === "A" || this.isButton;
  private readonly chartSlot = viewChild.required<ElementRef<HTMLElement>>("chartSlot");
  /* Projection cannot tell the template whether anything matched [chart], and
     React renders no chart row at all without one — so look, once the content
     is in place. */
  protected readonly hasChart = signal(false);

  protected readonly classes = computed(() =>
    cn(
      // The surface is Card's, not a copy of it.
      cardVariants({ variant: "outlined", padding: "md" }),
      // No element reset ships (the preflight is opt-in): an <a> keeps its underline otherwise.
      "zen-block zen-w-full zen-text-start zen-no-underline",
      this.interactive &&
        "zen-cursor-pointer zen-transition-colors hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.userClass(),
    ),
  );
  // The size goes FIRST: cn() lets a later font-size class drop an earlier leading-*.
  protected readonly valueClasses = computed(() =>
    cn(this.size() === "lg" ? "zen-text-4xl" : "zen-text-2xl", "zen-font-semibold zen-leading-none zen-text-zen-foreground"),
  );
  protected readonly iconClasses = computed(() => cn("zen-shrink-0 empty:zen-hidden", TEXT[this.color()]));
  protected readonly trendView = computed(() => {
    const t = this.trend();
    if (!t || this.loading()) return null;
    return {
      value: t.value,
      icon: TREND_ICON[t.direction],
      label: this.locale.t(TREND_LABEL[t.direction]),
      classes: cn("zen-inline-flex zen-items-center zen-gap-1 zen-text-xs", TEXT[t.color ?? TREND_COLOR[t.direction]]),
    };
  });

  ngAfterViewInit(): void {
    this.hasChart.set(this.chartSlot().nativeElement.childNodes.length > 0);
  }
}

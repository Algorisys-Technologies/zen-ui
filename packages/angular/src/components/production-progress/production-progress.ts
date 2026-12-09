import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { productionProgress, segmentFill } from "@algorisys/zen-ui-core/production-progress";
import { injectLocale } from "../locale/locale";

/**
 * ProductionProgress — the Angular port of React's work order: good and scrap
 * against the target.
 *
 *   <zen-production-progress label="WO-10042" [target]="500" [good]="361" [scrap]="19" />
 *   ▓▓▓▓▓▓▓▓▓▓▓▓░░░░  361 of 500 good · 19 scrap · 139 to go
 *
 * Scrap is drawn and counted separately and never counts toward the target;
 * good past the target is reported, not clamped. Started work that has not
 * earned a visible width still gets a 2px sliver. `segments` adds a row of
 * units (cartons, pallets) the good count fills.
 *
 * React renders a `<div>`; the host is the custom element, `zen-flex` leading
 * its classes.
 */

@Component({
  selector: "zen-production-progress",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    // `label` is an input; Angular would also write a static label="…" onto the host.
    "[attr.label]": "null",
  },
  template: `
    @if (label()) {
      <span class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ label() }}</span>
    }
    <div
      role="progressbar"
      [attr.aria-label]="label() || null"
      aria-valuemin="0"
      [attr.aria-valuemax]="p().target"
      [attr.aria-valuenow]="valueNow()"
      [attr.aria-valuetext]="valueText()"
      [class]="trackClasses()"
    >
      @if (p().good > 0) {
        <div
          data-part="good"
          [class]="p().done ? 'zen-h-full zen-bg-zen-success' : 'zen-h-full zen-bg-zen-primary'"
          [style.width.%]="p().goodFraction * 100"
          style="min-width: 2px"
        ></div>
      }
      @if (p().scrap > 0) {
        <div
          data-part="scrap"
          class="zen-h-full zen-bg-zen-error"
          [style.width.%]="p().scrapFraction * 100"
          style="min-width: 2px"
        ></div>
      }
    </div>
    @if (!hideText()) {
      <span class="zen-text-sm zen-tabular-nums zen-text-zen-foreground">{{ text() }}</span>
    }
    @if (segments()) {
      <div class="zen-flex zen-flex-col zen-gap-1">
        <div class="zen-flex zen-flex-wrap zen-gap-1" aria-hidden="true">
          @for (fill of fills(); track $index) {
            <span
              [attr.data-fill]="fill"
              [class]="
                fill >= 1
                  ? 'zen-relative zen-h-4 zen-w-4 zen-overflow-hidden zen-rounded-zen-sm zen-border zen-border-solid zen-border-zen-primary zen-bg-zen-primary'
                  : 'zen-relative zen-h-4 zen-w-4 zen-overflow-hidden zen-rounded-zen-sm zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background'
              "
            >
              @if (fill > 0 && fill < 1) {
                <span class="zen-absolute zen-inset-x-0 zen-bottom-0 zen-bg-zen-primary" [style.height.%]="fill * 100"></span>
              }
            </span>
          }
        </div>
        @if (!hideText()) {
          <span class="zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ segmentText() }}</span>
        }
      </div>
    }
  `,
})
export class ProductionProgress {
  readonly target = input.required<number>();
  readonly good = input.required<number>();
  readonly scrap = input<number>();
  /** Names the bar, visibly and for assistive tech: the work order, the step. */
  readonly label = input<string>();
  /** Units the good count fills, e.g. `{ size: 12, count: 42, unit: "cartons" }`. */
  readonly segments = input<{ size: number; count: number; unit: string }>();
  readonly size = input<"sm" | "md">();
  /** Hide the counts line (the label and the bar's accessible text stay). */
  readonly hideText = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();

  protected readonly p = computed(() => productionProgress({ target: this.target(), good: this.good(), scrap: this.scrap() }));
  private num(n: number): string {
    return new Intl.NumberFormat(this.locale.locale()).format(n);
  }
  protected readonly text = computed(() => {
    const p = this.p();
    const t = this.locale.t;
    const parts = [t("productionProgress.goodOfTarget", { good: this.num(p.good), target: this.num(p.target) })];
    if (p.scrap > 0) parts.push(t("productionProgress.scrap", { scrap: this.num(p.scrap) }));
    if (p.over > 0) parts.push(t("productionProgress.over", { over: this.num(p.over) }));
    else parts.push(p.done ? t("productionProgress.done") : t("productionProgress.remaining", { remaining: this.num(p.remaining) }));
    return parts.join(" · ");
  });
  protected readonly fills = computed(() => {
    const s = this.segments();
    return s ? segmentFill(this.p().good, s.size, s.count) : [];
  });
  protected readonly segmentText = computed(() => {
    const s = this.segments();
    if (!s) return "";
    return this.locale.t("productionProgress.segments", {
      full: this.num(this.fills().filter((x) => x >= 1).length),
      count: this.num(s.count),
      unit: s.unit,
    });
  });
  protected readonly valueNow = computed(() => Math.min(this.p().good, this.p().target));
  protected readonly valueText = computed(() => (this.segments() ? `${this.text()}. ${this.segmentText()}` : this.text()));

  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-1.5", this.userClass()));
  protected readonly trackClasses = computed(() =>
    cn(
      "zen-relative zen-flex zen-w-full zen-overflow-hidden zen-rounded-zen-full zen-bg-zen-muted",
      this.size() === "sm" ? "zen-h-1.5" : "zen-h-3",
    ),
  );
}

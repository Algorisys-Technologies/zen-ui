import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { ButtonVariantProps } from "@algorisys/zen-ui-core/variants";
import { Button } from "../button/button";
import { Icon, type IconName } from "../icon/icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu/dropdown-menu";
import { injectLocale } from "../locale/locale";

export interface ToolbarAction {
  id: string;
  label: string;
  icon?: IconName;
  onSelect?: () => void;
  disabled?: boolean;
  variant?: ButtonVariantProps["variant"];
  color?: ButtonVariantProps["color"];
  /** `never` pins the action to the bar; anything else collapses when needed. */
  overflow?: "never" | "auto";
  /** Renders a divider before this action, in the bar and in the menu. */
  separatorBefore?: boolean;
}

/** zen-gap-2 between the bar's items. */
const GAP = 8;

/**
 * The leading content's NATURAL (max-content) width, not its laid-out one. It
 * is a shrinkable flex item (and so are its children), so while too many
 * actions are shown it is squeezed — and fitting the actions around the
 * squeezed box makes the squeeze permanent. React measures offsetWidth and
 * does exactly that: its demo's section 4 draws the title 0px wide
 * (scrollWidth 87) beside five actions, while its doc says leading content
 * never overflows. That promise is what this keeps. Measured with the box
 * briefly unshrinkable and restored before anything paints.
 */
function naturalWidth(el: HTMLElement): number {
  if (!el.firstChild) return 0;
  const { flex, width } = el.style;
  el.style.flex = "none";
  el.style.width = "max-content";
  const w = el.offsetWidth;
  el.style.flex = flex;
  el.style.width = width;
  return w;
}

/**
 * Toolbar — the Angular port of React's: a row of actions that collapses into
 * an overflow menu when it runs out of room. The overflow is the point; a row
 * of buttons needs no component.
 *
 *   <zen-toolbar [actions]="actions" aria-label="Order actions">
 *     <h3>Orders</h3>
 *   </zen-toolbar>
 *
 * `actions` is DATA, as in React: an overflowed action re-renders as a menu
 * item, a different element than the button it was, so the toolbar needs the
 * action's intent (label, icon, onSelect) to render it either way. Projected
 * content is leading content (a title) and never overflows.
 *
 * As React's: role="toolbar" with every button its own tab stop (no roving
 * focus, no arrow keys — measured on React's demo). Widths come from a
 * hidden row holding every action at full size, so hiding an action never
 * changes what is measured; a ResizeObserver on the bar recomputes.
 */
@Component({
  selector: "zen-toolbar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Button, Icon, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator],
  host: { role: "toolbar", "[class]": "classes()" },
  template: `
    <ng-template #actionButton let-a>
      <button
        zenButton
        [size]="size()"
        [variant]="a.variant ?? 'ghost'"
        [color]="a.color"
        [disabled]="!!a.disabled"
        (click)="a.onSelect?.()"
      >
        @if (a.icon) {
          <svg zenIcon iconLeft [name]="a.icon" [size]="14"></svg>
        }
        {{ a.label }}
      </button>
    </ng-template>

    <div #leading class="zen-flex zen-min-w-0 zen-items-center zen-gap-2 empty:zen-hidden"><ng-content /></div>

    <div class="zen-ml-auto zen-flex zen-items-center zen-gap-2">
      @for (a of pinned(); track a.id) {
        @if (a.separatorBefore) {
          <span class="zen-h-5 zen-w-px zen-shrink-0 zen-bg-zen-border"></span>
        }
        <ng-container *ngTemplateOutlet="actionButton; context: { $implicit: a }" />
      }
      @for (a of shown(); track a.id) {
        @if (a.separatorBefore) {
          <span class="zen-h-5 zen-w-px zen-shrink-0 zen-bg-zen-border"></span>
        }
        <ng-container *ngTemplateOutlet="actionButton; context: { $implicit: a }" />
      }

      @if (hidden().length > 0) {
        <div #overflow>
          <zen-dropdown-menu>
            <button zenButton zenDropdownMenuTrigger [size]="size()" variant="ghost" [attr.aria-label]="overflowText()">
              <svg zenIcon name="more" [size]="16"></svg>
            </button>
            <ng-template zenDropdownMenuContent align="end">
              @for (a of hidden(); track a.id) {
                @if (a.separatorBefore) {
                  <zen-dropdown-menu-separator />
                }
                <zen-dropdown-menu-item [disabled]="!!a.disabled" (select)="a.onSelect?.()">
                  @if (a.icon) {
                    <svg zenIcon [name]="a.icon" [size]="14" class="zen-mr-2"></svg>
                  }
                  {{ a.label }}
                </zen-dropdown-menu-item>
              }
            </ng-template>
          </zen-dropdown-menu>
        </div>
      }
    </div>

    <!-- Hidden measurement row: every action at full width, out of flow.
         visibility: hidden takes it out of the tab order; aria-hidden out of
         the accessibility tree. -->
    <div
      #measure
      aria-hidden="true"
      class="zen-pointer-events-none zen-absolute zen-left-0 zen-top-0 zen-flex zen-gap-2 zen-opacity-0"
      style="visibility: hidden"
    >
      @for (a of actions(); track a.id) {
        <ng-container *ngTemplateOutlet="actionButton; context: { $implicit: a }" />
      }
    </div>
  `,
})
export class Toolbar {
  readonly actions = input<ToolbarAction[]>([]);
  /** The overflow trigger's accessible name. Default: the locale's "More actions". */
  readonly overflowLabel = input<string>();
  readonly size = input<ButtonVariantProps["size"]>("sm");
  readonly userClass = input<string>("", { alias: "class" });

  private readonly loc = injectLocale();
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly leading = viewChild.required<ElementRef<HTMLElement>>("leading");
  private readonly measureRow = viewChild.required<ElementRef<HTMLElement>>("measure");
  private readonly overflowBox = viewChild<ElementRef<HTMLElement>>("overflow");

  /** How many `auto` actions fit. Starts at "all", so the first paint is the common case. */
  private readonly visibleCount = signal(Number.POSITIVE_INFINITY);

  protected readonly overflowText = computed(() => this.overflowLabel() ?? this.loc.t("toolbar.moreActions"));
  protected readonly pinned = computed(() => this.actions().filter((a) => a.overflow === "never"));
  private readonly collapsible = computed(() => this.actions().filter((a) => a.overflow !== "never"));
  protected readonly shown = computed(() => this.collapsible().slice(0, this.visibleCount()));
  protected readonly hidden = computed(() => this.collapsible().slice(this.visibleCount()));
  protected readonly classes = computed(() =>
    cn("zen-relative zen-flex zen-w-full zen-items-center zen-gap-2 zen-overflow-hidden", this.userClass()),
  );

  constructor() {
    // Recompute after the actions render (the measure row holds the new set).
    // Only the actions are tracked, as React's effect deps: resizes come from the observer.
    afterRenderEffect({
      read: () => {
        const actions = this.actions();
        untracked(() => this.recompute(actions));
      },
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => this.recompute(this.actions()));
      ro.observe(this.host);
      // The leading content too, so a title that changes width re-fits.
      ro.observe(this.leading().nativeElement);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  private recompute(actions: ToolbarAction[]): void {
    const widths = Array.from(this.measureRow().nativeElement.children).map((el) => (el as HTMLElement).offsetWidth);
    const pinnedWidth = this.pinned().reduce((sum, a) => sum + (widths[actions.indexOf(a)] ?? 0) + GAP, 0);
    const overflowWidth = (this.overflowBox()?.nativeElement.offsetWidth ?? 36) + GAP;
    const leadingWidth = naturalWidth(this.leading().nativeElement);
    const collapsible = this.collapsible();

    let budget = this.host.offsetWidth - leadingWidth - pinnedWidth;
    let fit = 0;
    for (const a of collapsible) {
      const w = (widths[actions.indexOf(a)] ?? 0) + GAP;
      // Once anything is going to overflow, the trigger needs room too.
      const needsTrigger = fit < collapsible.length - 1;
      if (budget - w < (needsTrigger ? overflowWidth : 0)) break;
      budget -= w;
      fit++;
    }
    this.visibleCount.set(fit);
  }
}

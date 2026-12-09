import { ChangeDetectionStrategy, Component, type OnInit, computed, input, output, signal } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

/**
 * PageHeader — the Angular port of React's: a heading with a back affordance
 * and one action.
 *
 *   <zen-page-header title="Assessment results" subtitle="32 responses" (back)="goBack()">
 *     <button zenButton actions>Export</button>
 *   </zen-page-header>
 *
 * The light one: DynamicPage and ObjectPageLayout are app-frame weight; most
 * screens want a title, somewhere to go back to, and a button on the right.
 * Everything except `title` is optional.
 *
 * React's `onBack` is the `(back)` output, and as in React it is the only way
 * the back control appears — "was it passed?" is `isListened()`. React's
 * ReactNode props are named slots: `[breadcrumb]` above the title, `[info]`
 * beside it, `[actions]` at the end. React omits the info and actions wrappers
 * when absent; projection cannot know, so they stay and `empty:zen-hidden`
 * takes them out of layout. `title` renders as `<h2>` (the `<h1>` belongs to
 * the application shell), and the host binds `[attr.title]` to null so the
 * input does not also become the browser's tooltip.
 */
@Component({
  selector: "zen-page-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { "[class]": "classes()", "[attr.title]": "null" },
  template: `
    <ng-content select="[breadcrumb]" />
    <!-- items-start: a wrapping subtitle must not drag the back button and actions down. -->
    <div class="zen-flex zen-items-start zen-gap-3">
      @if (hasBack()) {
        <button
          type="button"
          [attr.aria-label]="backLabel() ?? loc.t('pageHeader.back')"
          class="zen-inline-flex zen-h-8 zen-w-8 zen-shrink-0 zen-items-center zen-justify-center zen-cursor-pointer zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-text-zen-muted-fg zen-transition-colors hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
          (click)="back.emit()"
        >
          <svg zenIcon name="arrow-left" [size]="18"></svg>
        </button>
      }
      <!-- min-w-0 lets the title truncate instead of shoving the actions off the edge. -->
      <div class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col zen-gap-0.5">
        <div class="zen-flex zen-min-w-0 zen-items-center zen-gap-2">
          <h2 class="zen-m-0 zen-min-w-0 zen-truncate zen-text-xl zen-font-semibold zen-leading-8 zen-text-zen-foreground">{{ title() }}</h2>
          <span data-slot="info" class="zen-inline-flex zen-shrink-0 zen-items-center empty:zen-hidden"><ng-content select="[info]" /></span>
        </div>
        @if (subtitle()) {
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ subtitle() }}</p>
        }
      </div>
      <div data-slot="actions" class="zen-flex zen-shrink-0 zen-items-center zen-gap-2 empty:zen-hidden"><ng-content select="[actions]" /></div>
    </div>
  `,
})
export class PageHeader implements OnInit {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  /** Accessible name for the back control — it is icon-only. Default: the locale's "Back". */
  readonly backLabel = input<string>();
  /** React's `onBack`: listening draws the back control. Without it, none. */
  readonly back = output<void>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  protected readonly hasBack = signal(false);
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-2", this.userClass()));

  ngOnInit(): void {
    this.hasBack.set(isListened(this.back));
  }
}

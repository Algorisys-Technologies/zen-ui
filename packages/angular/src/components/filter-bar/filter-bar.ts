import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  type TemplateRef,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { SelectDialog } from "../select-dialog/select-dialog";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

/** One filter on the bar. */
export interface FilterBarField {
  id: string;
  label: string;
  /**
   * The control for this filter — React's `render: () => ReactNode`, as a
   * template: `render: inject(TemplateRef)` or a `viewChild` of an
   * `<ng-template>` holding the `<input>`. A ReactNode inside data is a
   * TemplateRef here (projection cannot be per-item).
   */
  render: TemplateRef<unknown>;
  /** Kept off the bar until the user adds it via Adapt filters. */
  hiddenByDefault?: boolean;
}

/**
 * The prefix goes before the bracket: an unprefixed `[prop:value]` matches
 * nothing under ZEN_PREFIX and emits no CSS (React's note).
 */
const FIELD_GRID = "zen-[grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]";

/**
 * FilterBar — the Angular port of React's `<FilterBar>`: the structured filter
 * area above a table. Fields are data with a template, so the Adapt filters
 * list is built from the same source as the bar.
 *
 *   <zen-filter-bar [fields]="fields" (go)="runQuery()" (clear)="reset()">
 *     <zen-badge variant>Default view</zen-badge>
 *   </zen-filter-bar>
 *
 * "Adapt filters" is a SelectDialog over the field labels. The bar collects and
 * reveals; it does not filter — `(go)` is the caller's cue to run the query.
 * As in React, Go and Clear are drawn only when `(go)` / `(clear)` are bound.
 *
 * `visibleIds` is two-way (`[(visibleIds)]`). Unbound, the bar shows every
 * field not `hiddenByDefault` until the user adapts it.
 */
@Component({
  selector: "zen-filter-bar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Button, SelectDialog],
  host: { "[class]": "classes()" },
  template: `
    <div class="zen-flex zen-items-center zen-gap-2">
      @if (collapsible()) {
        <button
          type="button"
          [attr.aria-expanded]="expanded()"
          [attr.aria-label]="expanded() ? locale.t('filterBar.collapse') : locale.t('filterBar.expand')"
          class="zen-inline-flex zen-h-7 zen-w-7 zen-shrink-0 zen-cursor-pointer zen-items-center zen-justify-center zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-text-zen-muted-fg hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
          (click)="expanded.set(!expanded())"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            [attr.class]="expanded() ? 'zen-transition-transform zen-rotate-90' : 'zen-transition-transform'"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      }
      <ng-content select="[variant]" />
      <div class="zen-ml-auto zen-flex zen-items-center zen-gap-2">
        @if (adaptable()) {
          <button zenButton type="button" variant="ghost" color="neutral" size="sm" (click)="adaptOpen.set(true)">{{ adaptText() }}</button>
        }
        @if (hasClear) {
          <button zenButton type="button" variant="outline" color="neutral" size="sm" (click)="clear.emit()">{{ clearText() }}</button>
        }
        @if (hasGo) {
          <button zenButton type="button" size="sm" (click)="go.emit()">{{ goText() }}</button>
        }
      </div>
    </div>

    @if (expanded()) {
      @if (shown().length) {
        <div [class]="gridClass">
          @for (f of shown(); track f.id) {
            <!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -- the control is the caller's template, projected inside the label (React's implicit label) -->
            <label class="zen-flex zen-flex-col zen-gap-1">
              <span class="zen-text-xs zen-font-medium zen-text-zen-muted-fg">{{ f.label }}</span>
              <ng-container *ngTemplateOutlet="f.render" />
            </label>
          }
        </div>
      } @else {
        <p class="zen-m-0 zen-py-2 zen-text-sm zen-text-zen-muted-fg">{{ locale.t("filterBar.noFilters", { adapt: adaptText() }) }}</p>
      }
    }

    @if (adaptable()) {
      <zen-select-dialog
        [(open)]="adaptOpen"
        [title]="adaptText()"
        [description]="locale.t('filterBar.adaptDescription')"
        [items]="adaptItems()"
        multiple
        [selectedIds]="visible()"
        (confirm)="visibleIds.set($event)"
      />
    }
  `,
})
export class FilterBar implements OnInit {
  readonly fields = input<FilterBarField[]>([]);
  /** Two-way `[(visibleIds)]`: the ids on the bar. Unbound: every field not `hiddenByDefault`. */
  readonly visibleIds = model<string[] | undefined>(undefined);
  /** The Adapt filters affordance. Default: true. */
  readonly adaptable = input(true, { transform: booleanAttribute });
  /** The collapse chevron. Default: true. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  readonly defaultExpanded = input(true, { transform: booleanAttribute });
  readonly goLabel = input<string>();
  readonly clearLabel = input<string>();
  readonly adaptLabel = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Run the query. Without a listener, the Go button is not rendered. */
  readonly go = output<void>();
  /** Clear the controls. Without a listener, the Clear button is not rendered. */
  readonly clear = output<void>();

  protected readonly locale = injectLocale();
  protected readonly expanded = signal(true);
  protected readonly adaptOpen = signal(false);
  protected hasGo = false;
  protected hasClear = false;

  protected readonly goText = computed(() => this.goLabel() ?? this.locale.t("filterBar.go"));
  protected readonly clearText = computed(() => this.clearLabel() ?? this.locale.t("common.clear"));
  protected readonly adaptText = computed(() => this.adaptLabel() ?? this.locale.t("filterBar.adapt"));
  protected readonly visible = computed(
    () => this.visibleIds() ?? this.fields().filter((f) => !f.hiddenByDefault).map((f) => f.id),
  );
  /** Field order is the caller's, not the order the user ticked them in Adapt. */
  protected readonly shown = computed(() => {
    const ids = this.visible();
    return this.fields().filter((f) => ids.includes(f.id));
  });
  protected readonly adaptItems = computed(() => this.fields().map((f) => ({ id: f.id, label: f.label })));
  protected readonly gridClass = cn("zen-grid zen-gap-3", FIELD_GRID);
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-flex-col zen-gap-zen-bar-y zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-4 zen-py-zen-bar-y",
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    this.expanded.set(this.defaultExpanded());
    // React draws Go / Clear only when onGo / onClear are passed.
    this.hasGo = isListened(this.go);
    this.hasClear = isListened(this.clear);
  }
}

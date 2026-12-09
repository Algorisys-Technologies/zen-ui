import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  type Signal,
  booleanAttribute,
  computed,
  inject,
  input,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { PivotZone } from "@algorisys/zen-ui-core/pivot";
import type { IconName } from "@algorisys/zen-ui-core/icons";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";

/** @internal What a zone asks the workbench around it: is a drag over me? */
export interface PivotDragState {
  readonly overZone: Signal<PivotZone | null>;
}
/** @internal */
export const PIVOT_DRAG_STATE = new InjectionToken<PivotDragState>("PivotDragState");

/**
 * PivotDropZone — the Angular port of React's `<PivotDropZone>`: one of the
 * four bins a field can live in.
 *
 *   <zen-pivot-drop-zone id="rows" title="Rows" [isEmpty]="!rows.length">…chips…</zen-pivot-drop-zone>
 *
 * The droppable is the workbench's business (CDK DragDrop's `cdkDropList` goes
 * on this element, its items into `[data-pivot-zone-items]`); the zone draws
 * the dashed "drop here" state while a drag is over it, as React's does.
 * `id` and `title` are React's props; neither lands on the element as an HTML
 * attribute (React's `<div>` carries neither).
 */
@Component({
  selector: "zen-pivot-drop-zone",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    "[class]": "classes()",
    "[attr.id]": "null",
    "[attr.title]": "null",
  },
  template: `
    @if (!hideTitle()) {
      <div class="zen-mb-1.5 zen-flex zen-items-center zen-justify-between">
        <div class="zen-flex zen-select-none zen-items-center zen-gap-2 zen-text-sm zen-font-semibold zen-text-zen-foreground">
          @if (icon(); as name) {
            <svg zenIcon [name]="name" class="zen-h-4 zen-w-4"></svg>
          }{{ title() }}</div>
      </div>
    }
    <div data-pivot-zone-items [class]="itemsClass()">
      <ng-content />
      @if (isEmpty()) {
        <div class="zen-pointer-events-none zen-select-none zen-py-0.5 zen-text-xs zen-italic zen-text-zen-muted-fg">{{ locale.t("pivot.dropHere") }}</div>
      }
    </div>
  `,
})
export class PivotDropZone {
  readonly id = input.required<PivotZone>();
  readonly title = input.required<string>();
  readonly icon = input<IconName>();
  readonly hideTitle = input(false, { transform: booleanAttribute });
  readonly horizontal = input(false, { transform: booleanAttribute });
  readonly isEmpty = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly drag = inject(PIVOT_DRAG_STATE, { optional: true });
  protected readonly isOver = computed(() => this.drag?.overZone() === this.id());

  protected readonly classes = computed(() =>
    cn(
      "zen-block zen-min-h-5 zen-min-w-5 zen-border zen-border-zen-border zen-bg-zen-muted zen-p-2 zen-align-top zen-transition-colors",
      this.userClass(),
      this.isOver() && "zen-border zen-border-dashed zen-border-zen-primary zen-bg-zen-muted",
    ),
  );
  protected readonly itemsClass = computed(() =>
    cn(
      "zen-flex zen-min-h-0 zen-min-w-0 zen-flex-1 zen-content-start zen-gap-1.5",
      this.horizontal() ? "zen-flex-row zen-flex-wrap zen-items-center" : "zen-flex-col zen-items-stretch",
    ),
  );
}

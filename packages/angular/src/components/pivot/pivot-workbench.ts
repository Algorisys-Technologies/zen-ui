import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import {
  CdkDrag,
  CdkDragPreview,
  CdkDropList,
  CdkDropListGroup,
  type CdkDragDrop,
  type CdkDragEnter,
  type CdkDragExit,
  type CdkDragStart,
} from "@angular/cdk/drag-drop";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  availableFields,
  createEmptyLayout,
  fieldLabel,
  hasActiveFilters,
  isLayoutRenderable,
  moveFieldToZone,
  updateValueAggregation,
  zoneOf,
  type PivotAggregation,
  type PivotField,
  type PivotFilterSelection,
  type PivotLayout,
  type PivotMembersRequest,
  type PivotMembersResult,
  type PivotZone,
} from "@algorisys/zen-ui-core/pivot";
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from "../alert/alert";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";
import { PIVOT_DRAG_STATE, PivotDropZone } from "./pivot-drop-zone";
import { PivotFieldChip } from "./pivot-field-chip";

/**
 * CDK leaves a placeholder where the chip will land and floats a preview under
 * the pointer. React (dnd-kit) dims the source chip and floats an overlay: the
 * placeholder is dimmed the same way, and the neighbours' slide is CDK's
 * transform, transitioned.
 */
const STYLES = `
  [data-pivot-chip].cdk-drag-placeholder { opacity: 0.5; }
  .cdk-drop-list-dragging [data-pivot-chip]:not(.cdk-drag-placeholder),
  [data-pivot-chip].cdk-drag-animating { transition: transform 200ms ease; }
`;

/** Where a field sits inside its zone, or -1. */
const indexInZone = (layout: PivotLayout, fieldId: string, zone: PivotZone): number =>
  zone === "rows"
    ? layout.rows.indexOf(fieldId)
    : zone === "columns"
      ? layout.columns.indexOf(fieldId)
      : zone === "values"
        ? layout.values.findIndex((v) => v.id === fieldId)
        : -1;

/** Set or clear one field's filter. */
const withFilter = (layout: PivotLayout, fieldKey: string, sel: PivotFilterSelection | null): PivotLayout => {
  const filters = { ...layout.filters };
  if (sel) filters[fieldKey] = sel;
  else delete filters[fieldKey];
  return { ...layout, filters };
};

/**
 * PivotWorkbench — the Angular port of React's `<PivotWorkbench>`: drag fields
 * into zones, press View Data, get a layout.
 *
 *   <zen-pivot-workbench [fields]="fields" [loadMembers]="loadMembers"
 *     (layoutApply)="layout.set($event)" [totalRows]="rows()" [totalCols]="cols()">
 *     <zen-pivot-grid … />
 *   </zen-pivot-workbench>
 *
 * It computes nothing and holds no data: every layout rule is core's
 * (`@algorisys/zen-ui-core/pivot`), shared with every binding. Dragging edits a
 * DRAFT; `(layoutApply)` fires on View Data only. Every move is announced in a
 * polite live region, a cancelled drag included.
 *
 * Dragging is CDK DragDrop (React's is dnd-kit): the four zones are connected
 * drop lists, a chip is dropped at the position its placeholder shows, and
 * Escape cancels the drag (CDK has no cancel, so the workbench ends it and
 * ignores the drop). The keyboard path is React's: every chip's ⋮ handle is a
 * menu of zones. The grid is the projected content, rendered only once the
 * applied layout can produce one (React's `children`).
 */
@Component({
  selector: "zen-pivot-workbench",
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  imports: [
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragPreview,
    PivotDropZone,
    PivotFieldChip,
    Button,
    Icon,
    Alert,
    AlertIcon,
    AlertContent,
    AlertTitle,
    AlertDescription,
  ],
  providers: [{ provide: PIVOT_DRAG_STATE, useExisting: forwardRef(() => PivotWorkbench) }],
  host: { "[class]": "classes()" },
  template: `
    <div aria-live="polite" aria-atomic="true" class="zen-sr-only">{{ announcement() }}</div>

    <div class="zen-flex zen-w-full zen-flex-col zen-gap-2 zen-bg-zen-background zen-p-2" cdkDropListGroup>
      @if (showBuilder()) {
        <div class="zen-flex zen-items-center zen-justify-between zen-gap-2">
          <span class="zen-text-xs zen-text-zen-muted-fg">{{ counts() }}</span>
          <div class="zen-flex zen-items-center zen-gap-2">
            @if (filtersActive()) {
              <button
                type="button"
                class="-zen-m-1 zen-cursor-pointer zen-border-0 zen-bg-transparent zen-p-1 zen-text-sm zen-text-zen-muted-fg hover:zen-text-zen-foreground"
                (click)="clearAll()"
              >{{ locale.t("pivot.clearFilters") }}</button>
            }
            <button zenButton size="sm" (click)="apply()">{{ locale.t("pivot.viewData") }}</button>
          </div>
        </div>

        <!-- The droppable wraps the zone: CdkDropList's own id input would otherwise take the zone's id and write it to the DOM. -->
        <div
          cdkDropList
          cdkDropListElementContainer="[data-pivot-zone-items]"
          cdkDropListOrientation="mixed"
          [cdkDropListData]="'available'"
          (cdkDropListDropped)="onDrop($event)"
          (cdkDropListEntered)="onEnter($event)"
          (cdkDropListExited)="onExit($event)"
        >
        <zen-pivot-drop-zone id="available" [title]="locale.t('pivot.availableFields')" horizontal [isEmpty]="available().length === 0">
          @for (f of available(); track f.key) {
            <div
              cdkDrag
              [cdkDragData]="f.key"
              [attr.data-pivot-chip]="f.label"
              [class]="chipWrapClass('available')"
              (cdkDragStarted)="onDragStart($event)"
            >
              <!-- Available previews a field, so its filter picks ONE member. -->
              <zen-pivot-field-chip
                [fieldKey]="f.key"
                [fields]="fields()"
                zone="available"
                [filters]="draft().filters"
                [selection]="draft().filters[f.key]"
                [loadMembers]="loadMembers()"
                singleSelect
                (selectionChange)="setFilter(f.key, $event)"
                (moveToZone)="moveField(f.key, $event)"
              />
              <div *cdkDragPreview>
                <div data-pivot-drag-overlay class="zen-inline-flex zen-cursor-grabbing zen-opacity-90 zen-shadow-md">
                  <zen-pivot-field-chip [fieldKey]="f.key" [fields]="fields()" zone="available" />
                </div>
              </div>
            </div>
          }
        </zen-pivot-drop-zone>
        </div>

        <div class="zen-grid zen-grid-cols-1 zen-gap-2 sm:zen-grid-cols-3">
          @for (z of placedZones(); track z.id) {
            <div
              class="zen-grid"
              cdkDropList
              cdkDropListElementContainer="[data-pivot-zone-items]"
              [cdkDropListData]="z.data"
              (cdkDropListDropped)="onDrop($event)"
              (cdkDropListEntered)="onEnter($event)"
              (cdkDropListExited)="onExit($event)"
            >
            <zen-pivot-drop-zone [id]="z.id" [title]="z.title" [isEmpty]="z.keys.length === 0">
              @for (key of z.keys; track key) {
                <div
                  cdkDrag
                  [cdkDragData]="key"
                  [attr.data-pivot-chip]="labelOf(key)"
                  [class]="chipWrapClass(z.id)"
                  (cdkDragStarted)="onDragStart($event)"
                >
                  <zen-pivot-field-chip
                    [fieldKey]="key"
                    [fields]="fields()"
                    [zone]="z.id"
                    [filters]="draft().filters"
                    [selection]="draft().filters[key]"
                    [loadMembers]="loadMembers()"
                    [aggregation]="aggregationOf(key)"
                    (selectionChange)="setFilter(key, $event)"
                    (moveToZone)="moveField(key, $event)"
                    (remove)="moveField(key, 'available')"
                    (aggregationChange)="setAggregation(key, $event)"
                  />
                  <!-- The chip that follows the pointer (React's DragOverlay). -->
                  <div *cdkDragPreview>
                    <div data-pivot-drag-overlay class="zen-inline-flex zen-cursor-grabbing zen-opacity-90 zen-shadow-md">
                      <zen-pivot-field-chip [fieldKey]="key" [fields]="fields()" [zone]="z.id" />
                    </div>
                  </div>
                </div>
              }
            </zen-pivot-drop-zone>
            </div>
          }
        </div>
      }
    </div>

    <div class="zen-relative zen-min-h-0 zen-min-w-0 zen-flex-1 zen-bg-zen-background zen-p-2">
      @if (renderable()) {
        <ng-content />
      } @else {
        <div class="zen-flex zen-flex-col zen-gap-2">
          @if (applied().values.length === 0) {
            <zen-alert color="warning">
              <zen-alert-icon><svg zenIcon name="info"></svg></zen-alert-icon>
              <zen-alert-content>
                <p zenAlertTitle>{{ locale.t("pivot.valueRequired") }}</p>
                <p zenAlertDescription>{{ locale.t("pivot.valueRequiredHelp") }}</p>
              </zen-alert-content>
            </zen-alert>
          }
          @if (applied().rows.length === 0 && applied().columns.length === 0) {
            <zen-alert color="warning">
              <zen-alert-icon><svg zenIcon name="info"></svg></zen-alert-icon>
              <zen-alert-content>
                <p zenAlertTitle>{{ locale.t("pivot.dimensionRequired") }}</p>
                <p zenAlertDescription>{{ locale.t("pivot.dimensionRequiredHelp") }}</p>
              </zen-alert-content>
            </zen-alert>
          }
        </div>
      }
    </div>

  `,
})
export class PivotWorkbench implements OnInit {
  readonly fields = input.required<PivotField[]>();
  readonly initialLayout = input<PivotLayout>();
  readonly totalRows = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly totalCols = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly showBuilder = input(true, { transform: booleanAttribute });
  readonly loadMembers = input<(request: PivotMembersRequest) => Promise<PivotMembersResult>>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Fires on "View Data", not on every drag. */
  readonly layoutApply = output<PivotLayout>();
  /** React's `onClearFilters`: bound, it replaces the built-in "clear the draft's filters". */
  readonly clearFilters = output<void>();

  protected readonly locale = injectLocale();
  /** Draft vs applied: dragging edits the draft, View Data publishes it. */
  protected readonly draft = signal<PivotLayout>(createEmptyLayout());
  protected readonly applied = signal<PivotLayout>(createEmptyLayout());
  /** What a screen reader has just been told. A drag is otherwise silent. */
  protected readonly announcement = signal("");
  /** @internal The zone a drag is over (PivotDropZone's dashed state). */
  readonly overZone = signal<PivotZone | null>(null);
  private clearListened = false;
  /** Escape was pressed during the drag: its drop is ignored. */
  private cancelled = false;
  private stopEscape: (() => void) | null = null;

  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-h-full zen-w-full zen-min-w-0 zen-flex-col zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border",
      this.userClass(),
    ),
  );
  protected readonly available = computed(() => availableFields(this.draft(), this.fields()));
  protected readonly renderable = computed(() => isLayoutRenderable(this.applied()));
  protected readonly filtersActive = computed(() => hasActiveFilters(this.draft().filters));
  // The catalogue's sentence (vanilla uses it too; React's is the same English, inline).
  protected readonly counts = computed(() =>
    this.locale.t("pivot.counts", {
      rows: (this.totalRows() ?? 0).toLocaleString(),
      cols: (this.totalCols() ?? 0).toLocaleString(),
    }),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopEscape?.());
  }

  ngOnInit(): void {
    const initial = this.initialLayout();
    if (initial) {
      this.draft.set(initial);
      this.applied.set(initial);
    }
    this.clearListened = isListened(this.clearFilters);
  }

  /** Values, Rows, Columns — the three zones below Available, in React's order. */
  protected readonly placedZones = computed(() => {
    const d = this.draft();
    return [
      { id: "values" as const, data: "values" as string, title: this.locale.t("pivot.valuesZone"), keys: d.values.map((v) => v.id) },
      { id: "rows" as const, data: "rows" as string, title: this.locale.t("pivot.rowsZone"), keys: d.rows },
      { id: "columns" as const, data: "columns" as string, title: this.locale.t("pivot.columnsZone"), keys: d.columns },
    ];
  });

  protected aggregationOf(key: string): PivotAggregation | undefined {
    return this.draft().values.find((v) => v.id === key)?.aggregation;
  }

  protected labelOf(key: string): string {
    return fieldLabel(this.fields(), key);
  }

  protected chipWrapClass(zone: PivotZone): string {
    return cn("zen-max-w-full zen-touch-none", zone === "rows" || zone === "values" ? "zen-flex zen-w-full" : "zen-inline-flex");
  }

  /** The ONE way a field moves — a drop calls it, the chip's menu calls it. */
  protected moveField(fieldId: string, zone: PivotZone, index?: number): void {
    this.draft.update((prev) => moveFieldToZone(prev, fieldId, zone, { index }));
    // The catalogue's sentences, one per shape: a translator never stitches fragments.
    const field = fieldLabel(this.fields(), fieldId);
    const zoneName = this.locale.t(
      zone === "available" ? "pivot.zoneAvailable" : zone === "rows" ? "pivot.zoneRows" : zone === "columns" ? "pivot.zoneColumns" : "pivot.zoneValues",
    );
    this.announcement.set(
      zone === "available"
        ? this.locale.t("pivot.removedFromLayout", { field })
        : index === undefined
          ? this.locale.t("pivot.movedTo", { field, zone: zoneName })
          : this.locale.t("pivot.movedToAt", { field, zone: zoneName, position: index + 1 }),
    );
  }

  protected setFilter(fieldKey: string, sel: PivotFilterSelection | null): void {
    this.draft.update((prev) => withFilter(prev, fieldKey, sel));
  }

  protected setAggregation(fieldKey: string, agg: PivotAggregation): void {
    this.draft.update((prev) => updateValueAggregation(prev, fieldKey, agg));
  }

  protected apply(): void {
    const draft = this.draft();
    this.applied.set(draft);
    this.layoutApply.emit(draft);
  }

  protected clearAll(): void {
    if (this.clearListened) this.clearFilters.emit();
    else this.draft.update((prev) => ({ ...prev, filters: {} }));
  }

  protected onDragStart(e: CdkDragStart<string>): void {
    this.cancelled = false;
    this.overZone.set(zoneOf(this.draft(), e.source.data));
    // CDK has no cancel: Escape ends the drag with a synthetic release and the
    // drop is ignored (dnd-kit cancels on Escape; so does React's workbench).
    const onKey = (k: KeyboardEvent) => {
      if (k.key !== "Escape") return;
      k.preventDefault();
      this.cancelled = true;
      document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    };
    document.addEventListener("keydown", onKey, true);
    this.stopEscape = () => document.removeEventListener("keydown", onKey, true);
  }

  protected onEnter(e: CdkDragEnter<string>): void {
    this.overZone.set(e.container.data as PivotZone);
  }

  protected onExit(e: CdkDragExit<string>): void {
    if (this.overZone() === e.container.data) this.overZone.set(null);
  }

  protected onDrop(e: CdkDragDrop<string, string, string>): void {
    this.stopEscape?.();
    this.stopEscape = null;
    this.overZone.set(null);
    if (this.cancelled) {
      this.cancelled = false;
      this.announcement.set(this.locale.t("pivot.moveCancelled"));
      return;
    }
    // Released outside every zone: nothing moves (React: `if (!over) return`).
    if (!e.isPointerOverContainer) return;
    const zone = e.container.data as PivotZone;
    const fieldId = e.item.data;
    const same = e.previousContainer === e.container;
    if (same && e.previousIndex === e.currentIndex) return;
    // A drop ON a chip lands at that chip's position (React's indexInZone); a
    // drop past the last chip, or into Available, goes to the end.
    const length = zone === "available" ? 0 : zone === "values" ? this.draft().values.length : this.draft()[zone].length;
    const ownSlot = same ? 1 : 0;
    const index = zone !== "available" && e.currentIndex < length - ownSlot ? e.currentIndex : undefined;
    if (same && index === undefined && indexInZone(this.draft(), fieldId, zone) === length - 1) return;
    this.moveField(fieldId, zone, index);
  }
}

function optionalNumber(v: unknown): number | undefined {
  return v === undefined || v === null || v === "" ? undefined : numberAttribute(v);
}

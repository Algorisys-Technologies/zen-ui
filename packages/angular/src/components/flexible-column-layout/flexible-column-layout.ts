import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  flexibleColumnsForWidth,
  resolveFlexibleColumns,
  type FlexibleColumnLayoutType,
  type FlexibleColumnName,
  type FlexibleColumnShare,
} from "@algorisys/zen-ui-core/flexible-column-layout";
import { projectedContent } from "../../lib/projected";

/**
 * FlexibleColumnLayout — the Angular port of React's 1–3 column master-detail
 * frame (list → detail → detail), with responsive collapse.
 *
 *   <zen-flexible-column-layout [layout]="layout()" (layoutChange)="detail.set($event)">
 *     <order-list startColumn />
 *     <order-detail midColumn />
 *     <line-item endColumn />
 *   </zen-flexible-column-layout>
 *
 * React's `startColumn` / `midColumn` / `endColumn` ReactNode props are named
 * slots. Fiori's layout NAMES are kept verbatim, and the arithmetic (tiers,
 * shares, re-spreading an absent column's room) is core's, shared by every
 * binding and pinned by check:flexible-column-layout.
 *
 * CONTROLLED, as in React: it never changes `layout` itself. Responsive
 * collapse changes which columns are RENDERED, measured on the host's own
 * width (ResizeObserver), not the viewport's — the same layout inside a split
 * pane collapses on the pane. `(layoutChange)` reports what was rendered, once
 * per change; it is a notification, not a value to echo back.
 *
 * Presence: React gates a column on `startColumn != null`. Projection cannot
 * say whether a slot matched, so the wrapper's nodes are read once rendered and
 * observed after (`lib/projected.ts`) — an `@if`-filled slot comes and goes.
 * An empty column is display:none (React renders nothing; neither takes room).
 */

export type { FlexibleColumnLayoutType, FlexibleColumnName };

export interface FlexibleColumnLayoutChangeDetail {
  /** The `layout` input in effect — NOT rewritten by responsive collapse (as Fiori). */
  layout: FlexibleColumnLayoutType;
  /** How many columns the CONTAINER is wide enough for: 1, 2 or 3. */
  maxColumnsCount: 1 | 2 | 3;
  /** The columns actually rendered, in order. */
  visibleColumns: FlexibleColumnName[];
}

// Literal classes: Uno generates only what it finds in this package's source.
const BASIS_CLASS: Record<FlexibleColumnShare, string> = {
  full: "zen-basis-full",
  "2/3": "zen-basis-2/3",
  "1/2": "zen-basis-1/2",
  "1/3": "zen-basis-1/3",
  "1/4": "zen-basis-1/4",
};

const COLUMN_CLASS =
  "zen-flex zen-h-full zen-min-h-0 zen-min-w-0 zen-shrink zen-grow-0 zen-flex-col zen-overflow-y-auto zen-overflow-x-hidden zen-transition-all zen-duration-200 zen-ease-out";

@Component({
  selector: "zen-flexible-column-layout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[attr.data-layout]": "layout()",
    "[attr.data-max-columns]": "maxColumnsCount()",
  },
  template: `
    <div #startEl data-column="start" [attr.data-visible]="isVisible('start')" [class]="columnClass('start')"><ng-content select="[startColumn]" /></div>
    <div #midEl data-column="mid" [attr.data-visible]="isVisible('mid')" [class]="columnClass('mid')"><ng-content select="[midColumn]" /></div>
    <div #endEl data-column="end" [attr.data-visible]="isVisible('end')" [class]="columnClass('end')"><ng-content select="[endColumn]" /></div>
  `,
})
export class FlexibleColumnLayout {
  readonly layout = input<FlexibleColumnLayoutType>("OneColumn");
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onLayoutChange`: fires when the rendered result changes — layout, or container tier. */
  readonly layoutChange = output<FlexibleColumnLayoutChangeDetail>();

  /** Starts at 3 so the first paint is the widest case, as in React. */
  protected readonly maxColumnsCount = signal<1 | 2 | 3>(3);

  private readonly startEl = viewChild.required<ElementRef<HTMLElement>>("startEl");
  private readonly midEl = viewChild.required<ElementRef<HTMLElement>>("midEl");
  private readonly endEl = viewChild.required<ElementRef<HTMLElement>>("endEl");
  private readonly present = {
    start: projectedContent(() => this.startEl().nativeElement),
    mid: projectedContent(() => this.midEl().nativeElement),
    end: projectedContent(() => this.endEl().nativeElement),
  };

  protected readonly classes = computed(() =>
    cn("zen-flex zen-h-full zen-min-h-0 zen-w-full zen-overflow-hidden", this.userClass()),
  );

  private readonly columns = computed(() =>
    resolveFlexibleColumns(this.layout(), this.maxColumnsCount(), {
      start: this.present.start(),
      mid: this.present.mid(),
      end: this.present.end(),
    }),
  );

  /** The reported detail, keyed so an identical result is not re-sent. */
  private readonly detail = computed(
    () => ({
      layout: this.layout(),
      maxColumnsCount: this.maxColumnsCount(),
      visibleColumns: this.columns().map((c) => c.name),
    }),
    { equal: (a, b) => a.layout === b.layout && a.maxColumnsCount === b.maxColumnsCount && a.visibleColumns.join() === b.visibleColumns.join() },
  );

  /** Presence is read after the first render; nothing is reported before it is known. */
  private readonly ready = signal(false);

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    let ro: ResizeObserver | null = null;
    afterNextRender(() => {
      const recompute = () => {
        const width = host.offsetWidth;
        // Zero means "not laid out" (a hidden tab), not "very narrow".
        if (!width) return;
        this.maxColumnsCount.set(flexibleColumnsForWidth(width));
      };
      recompute();
      ro = new ResizeObserver(recompute);
      ro.observe(host);
      this.ready.set(true);
    });
    inject(DestroyRef).onDestroy(() => ro?.disconnect());

    effect(() => {
      if (!this.ready()) return;
      const d = this.detail();
      untracked(() => this.layoutChange.emit({ ...d, visibleColumns: [...d.visibleColumns] }));
    });
  }

  protected isVisible(name: FlexibleColumnName): "true" | "false" {
    return this.columns().some((c) => c.name === name) ? "true" : "false";
  }

  protected columnClass(name: FlexibleColumnName): string {
    const cols = this.columns();
    const index = cols.findIndex((c) => c.name === name);
    if (index < 0) return cn(COLUMN_CLASS, "zen-hidden");
    return cn(
      COLUMN_CLASS,
      BASIS_CLASS[cols[index]!.share],
      // A separator on every visible column but the first.
      index > 0 && "zen-border-l zen-border-zen-border",
    );
  }
}

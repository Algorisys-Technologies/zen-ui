import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { statusBarCollapse, statusBarSides, type StatusBarAlign } from "@algorisys/zen-ui-core/status-bar";
import { statusBarItemVariants, statusBarSeparatorClass, statusBarVariants } from "@algorisys/zen-ui-core/variants";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon, type IconName } from "../icon/icon";
import { injectLocale } from "../locale/locale";

export type StatusBarColor = "info" | "success" | "warning" | "error";

export interface StatusBarItem {
  id: string;
  /**
   * Text, or a template for anything richer (a live indicator, a clock) —
   * React's ReactNode. A template is rendered once, in place.
   */
  label?: string | TemplateRef<unknown>;
  icon?: IconName;
  /** Tooltip, and part of the accessible name ("Problems 2"); the whole name of an icon-only item. */
  title?: string;
  /** Shows the item as a soft chip in that colour. */
  color?: StatusBarColor;
  /** Makes the item a button. */
  onSelect?: () => void;
  disabled?: boolean;
  /** Default "start". */
  align?: StatusBarAlign;
  /** Higher stays longer when the bar is narrow. Default 0. */
  priority?: number;
  hidden?: boolean;
  /** Draws a divider before the item. */
  separatorBefore?: boolean;
  /** Announces changes to this item's text to screen readers (a polite live region). */
  announce?: boolean;
}

const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * StatusBar — the Angular port of React's: the strip along the bottom of an
 * app, an editor or a panel.
 *
 *   <zen-status-bar [items]="items" (collapse)="gone = $event" />
 *
 * Items are data, as in React, so the bar can decide what fits: when it is too
 * narrow, items give way lowest `priority` first, and among equals the one
 * later in the list (core's `statusBarCollapse`, shared by every binding). A
 * collapsed item is `display: none`, so it is gone from the accessibility tree
 * too. An item with `onSelect` is a button, otherwise text; `announce` makes its
 * text a polite live region.
 *
 * React's ReactNode `label` is `string | TemplateRef` here (a ReactNode inside
 * DATA, PORTING.md). Collapse is measured from the rendered slots themselves,
 * as React does, and slots are tracked by position so a caller that rebuilds
 * `items` keeps the same DOM — a live region then CHANGES rather than being
 * re-inserted already holding its text, which a screen reader ignores.
 * React's `onCollapse` is `(collapse)`.
 */
@Component({
  selector: "zen-status-bar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Icon],
  host: {
    role: "group",
    "[attr.aria-label]": "label() ?? loc.t('statusBar.label')",
    "[class]": "classes()",
  },
  template: `
    <ng-template #content let-it>
      @if (it.icon) {
        <svg zenIcon [name]="it.icon" [size]="size() === 'sm' ? 12 : 14"></svg>
      }
      <!-- The title is part of the name: a button that says "2" means nothing; "Problems 2" does. -->
      @if (it.title && !(iconOnly(it) && it.onSelect)) {
        <span class="zen-sr-only">{{ it.title }}</span>
      }
      @if (!iconOnly(it)) {
        <span class="zen-truncate" [attr.role]="it.announce ? 'status' : null">
          @if (templateOf(it); as tpl) {
            <ng-container [ngTemplateOutlet]="tpl" />
          } @else {
            {{ it.label }}
          }
        </span>
      }
    </ng-template>

    @for (it of ordered(); track $index) {
      <span
        #slot
        [attr.data-status-item]="it.id"
        [attr.data-collapsed]="collapsed().includes(it.id) ? '' : null"
        [class]="slotClass(it)"
      >
        @if (it.separatorBefore) {
          <span aria-hidden="true" [class]="separatorClass"></span>
        }
        @if (it.onSelect) {
          <button
            type="button"
            [class]="itemClass(it)"
            [attr.title]="it.title ?? null"
            [attr.aria-label]="iconOnly(it) ? (it.title ?? null) : null"
            [disabled]="!!it.disabled"
            (click)="it.onSelect()"
          >
            <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ $implicit: it }" />
          </button>
        } @else {
          <span [class]="itemClass(it)" [attr.title]="it.title ?? null">
            <ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ $implicit: it }" />
          </span>
        }
      </span>
    }
  `,
})
export class StatusBar {
  readonly items = input<StatusBarItem[]>([]);
  readonly variant = input<"default" | "muted" | "accent">();
  readonly size = input<"sm" | "md">();
  /** The bar's accessible name. Default: the locale's "Status bar". */
  readonly label = input<string>();
  /** React's `onCollapse`: the ids that gave way, whenever that set changes. */
  readonly collapse = output<string[]>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  protected readonly separatorClass = statusBarSeparatorClass;
  protected readonly collapsed = signal<string[]>([]);

  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly slots = viewChildren<ElementRef<HTMLElement>>("slot");
  /** Last measured width per id: a collapsed item cannot be measured, so the bar remembers. */
  private readonly widths: Record<string, number> = {};

  private readonly sides = computed(() => statusBarSides(this.items()));
  // One flex row, not two groups: an empty group would still take a gap, and the
  // collapse arithmetic counts exactly one gap between shown neighbours.
  protected readonly ordered = computed(() => [...this.sides().start, ...this.sides().end]);
  /** The first SHOWN end item pushes the end side over; if it collapses, the next one does. */
  private readonly firstEnd = computed(() => this.sides().end.find((it) => !this.collapsed().includes(it.id))?.id);
  protected readonly classes = computed(() =>
    cn(statusBarVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );

  constructor() {
    let ro: ResizeObserver | null = null;
    const observed = new Set<HTMLElement>();
    afterNextRender(() => {
      if (typeof ResizeObserver === "undefined") return;
      ro = new ResizeObserver(() => this.recompute());
      ro.observe(this.host);
      for (const el of observed) ro.observe(el);
    });
    // Observe the slots as they come and go. Observing fires once on its own,
    // so a new item is measured without a separate pass.
    afterRenderEffect({
      read: () => {
        const els = new Set(this.slots().map((r) => r.nativeElement));
        untracked(() => {
          for (const el of observed) if (!els.has(el)) ro?.unobserve(el);
          for (const el of els) if (!observed.has(el)) ro?.observe(el);
          observed.clear();
          for (const el of els) observed.add(el);
          // Items changed in place (same slots): measure again.
          this.recompute();
        });
      },
    });
    inject(DestroyRef).onDestroy(() => ro?.disconnect());
  }

  protected iconOnly(it: StatusBarItem): boolean {
    return it.label === undefined || it.label === null || it.label === "";
  }

  protected templateOf(it: StatusBarItem): TemplateRef<unknown> | null {
    return it.label instanceof TemplateRef ? it.label : null;
  }

  protected slotClass(it: StatusBarItem): string {
    return cn(
      this.collapsed().includes(it.id) ? "zen-hidden" : "zen-inline-flex zen-h-full zen-shrink-0 zen-items-center zen-gap-1",
      this.firstEnd() === it.id && "zen-ms-auto",
    );
  }

  protected itemClass(it: StatusBarItem): string {
    return statusBarItemVariants({ color: it.color ?? "none", interactive: !!it.onSelect });
  }

  private recompute(): void {
    const cs = getComputedStyle(this.host);
    const room = this.host.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    const gap = parseFloat(cs.columnGap) || 0;
    const collapsed = this.collapsed();
    const slots = this.slots();
    this.ordered().forEach((it, i) => {
      const el = slots[i]?.nativeElement;
      if (el && !collapsed.includes(it.id)) this.widths[it.id] = el.getBoundingClientRect().width;
    });
    const next = statusBarCollapse(this.items(), this.widths, room, gap);
    if (sameIds(next, collapsed)) return;
    this.collapsed.set(next);
    this.collapse.emit(next);
  }
}

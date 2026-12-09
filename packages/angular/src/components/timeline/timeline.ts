import { ChangeDetectionStrategy, Component, type TemplateRef, computed, input, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { IconName } from "@algorisys/zen-ui-core/icons";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";

/**
 * Timeline — the Angular port of React's sequence of things that happened, in
 * order: an audit trail, an order's history, a ticket's comments.
 *
 *   <zen-timeline [items]="events" />
 *
 * Data-driven, as in React: the shape is always a rail, a marker, a time and a
 * body. It renders an ORDERED list, because the order is the content.
 *
 * React's `children` on an item (a ReactNode) is a `TemplateRef` here:
 * `{ id: "1", title: "Deployed", children: badgesTpl }` with
 * `<ng-template #badgesTpl>…</ng-template>` and a `viewChild` — the same way
 * DataTable takes a cell renderer. It is the item's own body, rendered under
 * it; `collapsible` puts it behind a native `<details>`.
 *
 * The host is `display: contents`; `class` goes on the `<ol>`, as React's
 * `className` does.
 */

export type TimelineState = "default" | "info" | "success" | "warning" | "error";

const DOT_CLASS: Record<TimelineState, string> = {
  default: "zen-bg-zen-muted-fg",
  info: "zen-bg-zen-info",
  success: "zen-bg-zen-success",
  warning: "zen-bg-zen-warning",
  error: "zen-bg-zen-error",
};

const ICON_CLASS: Record<TimelineState, string> = {
  default: "zen-text-zen-muted-fg",
  info: "zen-text-zen-info",
  success: "zen-text-zen-success",
  warning: "zen-text-zen-warning",
  error: "zen-text-zen-error",
};

export interface TimelineItem {
  id: string;
  /** What happened. Keep it to a line; the body is for the rest. */
  title: string;
  description?: string;
  /** Shown beside the title. A display string, not a Date: formatting is the caller's locale decision. */
  timestamp?: string;
  /** Machine-readable form for `<time datetime>`, when `timestamp` is prose. */
  dateTime?: string;
  /** Replaces the dot. */
  icon?: IconName;
  state?: TimelineState;
  /** A heading that starts a new run of items — "Today", "March". */
  group?: string;
  /** Anything richer than a description: a diff, a quote, an attachment. */
  children?: TemplateRef<unknown>;
  /** Put `children` behind a disclosure. */
  collapsible?: boolean;
  /** Starting state when the disclosure is uncontrolled. */
  defaultOpen?: boolean;
  /** Controlled disclosure; pass it with `onOpenChange` and the caller owns which items are open. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The disclosure's label. Default "Details". A function receives the current state ("Show" / "Hide"). */
  collapseLabel?: string | ((open: boolean) => string);
}

@Component({
  selector: "zen-timeline",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NgTemplateOutlet],
  host: { style: "display: contents" },
  template: `
    @if (rows().length === 0) {
      <p class="zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{ emptyMessage() ?? locale.t("timeline.nothingYet") }}</p>
    } @else {
      <ol [class]="listClasses()">
        @for (row of rows(); track row.item.id) {
          @if (row.startsGroup) {
            <!-- Not an <li>: a heading is not one of the events, and would inflate the count a screen reader announces. -->
            <p class="zen-mb-2 zen-mt-4 zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg first:zen-mt-0">{{ row.item.group }}</p>
          }
          <li [class]="itemClasses()">
            @if (!row.isLast) {
              <!-- The rail. Logical inset, so it moves to the right under RTL; none after the last event. -->
              <span aria-hidden="true" class="zen-absolute zen-top-2 zen-bottom-0 zen-start-[7px] zen-w-px zen-bg-zen-border"></span>
            }
            @if (row.item.icon) {
              <span aria-hidden="true" [class]="row.iconClass">
                <svg zenIcon [name]="row.item.icon" [size]="14"></svg>
              </span>
            } @else {
              <span aria-hidden="true" [class]="row.dotClass"></span>
            }
            <div class="zen-flex zen-flex-col zen-gap-0.5">
              <div class="zen-flex zen-flex-wrap zen-items-baseline zen-gap-x-2">
                <span class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ row.item.title }}</span>
                @if (row.item.timestamp) {
                  <time [attr.datetime]="row.item.dateTime ?? null" class="zen-text-xs zen-text-zen-muted-fg">{{ row.item.timestamp }}</time>
                }
              </div>
              @if (!compact() && row.item.description) {
                <p class="zen-m-0 zen-text-sm zen-leading-relaxed zen-text-zen-muted-fg">{{ row.item.description }}</p>
              }
              @if (!compact() && row.item.children) {
                @if (row.item.collapsible) {
                  <details class="zen-mt-1" [open]="isOpen(row.item)" (toggle)="onToggle(row.item, $event)">
                    <summary
                      class="zen-inline-flex zen-cursor-pointer zen-list-none zen-items-center zen-gap-1 zen-rounded-zen-sm zen-text-xs zen-font-medium zen-text-zen-muted-fg hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                    >
                      <svg zenIcon name="chevron-down" [size]="14" [class]="chevronClass(row.item)"></svg>{{ collapseLabel(row.item) }}
                    </summary>
                    <div class="zen-mt-2"><ng-container [ngTemplateOutlet]="row.item.children" /></div>
                  </details>
                } @else {
                  <div class="zen-mt-1"><ng-container [ngTemplateOutlet]="row.item.children" /></div>
                }
              }
            </div>
          </li>
        }
      </ol>
    }
  `,
})
export class Timeline {
  readonly items = input.required<TimelineItem[]>();
  /** "compact" drops the description and body and tightens the spacing, for a sidebar. */
  readonly density = input<"default" | "compact">("default");
  /** Message when there is nothing yet. */
  readonly emptyMessage = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly compact = computed(() => this.density() === "compact");
  /* Each uncontrolled disclosure's state, by item id. Mirrored only so the
     chevron points the right way: the <details> stays the truth unless the
     caller passes `open`. */
  private readonly internalOpen = signal<Record<string, boolean>>({});

  /* Group boundaries computed once per change, not by peeking at the previous
     item inside the loop. */
  protected readonly rows = computed(() =>
    (this.items() ?? []).map((item, i, all) => ({
      item,
      startsGroup: !!item.group && item.group !== all[i - 1]?.group,
      isLast: i === all.length - 1,
      iconClass: cn(
        "zen-absolute zen-start-0 zen-top-0.5 zen-flex zen-h-4 zen-w-4 zen-items-center zen-justify-center zen-rounded-zen-full zen-bg-zen-background",
        ICON_CLASS[item.state ?? "default"],
      ),
      dotClass: cn("zen-absolute zen-start-1 zen-top-1.5 zen-h-2 zen-w-2 zen-rounded-zen-full", DOT_CLASS[item.state ?? "default"]),
    })),
  );
  protected readonly listClasses = computed(() => cn("zen-m-0 zen-list-none zen-p-0", this.userClass()));
  protected readonly itemClasses = computed(() => cn("zen-relative zen-ps-8", this.compact() ? "zen-pb-3" : "zen-pb-6"));

  protected isOpen(item: TimelineItem): boolean {
    return item.open ?? this.internalOpen()[item.id] ?? !!item.defaultOpen;
  }

  protected collapseLabel(item: TimelineItem): string {
    const l = item.collapseLabel;
    if (l === undefined) return this.locale.t("timeline.details");
    return typeof l === "function" ? l(this.isOpen(item)) : l;
  }

  protected chevronClass(item: TimelineItem): string {
    return cn("zen-transition-transform", this.isOpen(item) ? undefined : "-zen-rotate-90 rtl:zen-rotate-90");
  }

  protected onToggle(item: TimelineItem, e: Event): void {
    /* `toggle` also fires when the [open] binding itself changes the element;
       only a change the view does not already show is the user's. */
    const next = (e.currentTarget as HTMLDetailsElement).open;
    const open = this.isOpen(item);
    if (next === open) return;
    this.internalOpen.update((m) => ({ ...m, [item.id]: next }));
    item.onOpenChange?.(next);
  }
}

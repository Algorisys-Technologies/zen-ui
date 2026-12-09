import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  TemplateRef,
  computed,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { isListened } from "../../lib/listened";
import { injectLocale, type MessageKey } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";

/**
 * NotificationsInbox — the Angular port of React's bell + popover panel:
 * notifications grouped by day, an unread-count badge, read / unread states,
 * per-row actions.
 *
 *   <zen-notifications-inbox
 *     [notifications]="feed"
 *     (itemSelect)="router.navigateByUrl($event.href ?? '/')"
 *     (markAllRead)="markAll()"
 *   />
 *
 * The caller owns the data and the mutations; this is a presentation surface
 * over a `Notification[]`. `unreadCount` overrides the badge when the server
 * knows of more unread items than are loaded.
 *
 * React draws "Mark all as read", "View all" and interactive rows only when
 * `onMarkAllRead` / `onViewAll` / `onItemSelect` are passed; here that is
 * whether `(markAllRead)` / `(viewAll)` / `(itemSelect)` are bound
 * (`isListened`, as DocumentTabs).
 *
 * The panel is sized with PopoverContent's `panelStyle` (React's `style`):
 * React once shipped this panel clipped because its PopoverContent dropped
 * `style`, and the width is what keeps the rows from wrapping into a sliver.
 *
 * React's ReactNode fields (`title`, `description`, `icon`, `actions`) take a
 * string or a template given the notification as `$implicit`.
 */

/** Text, or a template rendered with the notification as `$implicit`. */
type NotificationContent = string | TemplateRef<{ $implicit: Notification }>;

export interface Notification {
  id: string;
  title: NotificationContent;
  description?: NotificationContent;
  /** Accepted as Date | ISO-string | epoch-ms. */
  timestamp: Date | string | number;
  /** Treated as unread when falsy. */
  read?: boolean;
  /** Leading icon (overrides the default unread dot when present). */
  icon?: NotificationContent;
  /** Optional row of action buttons rendered beside the timestamp. */
  actions?: NotificationContent;
  /** Renders the row as an `<a>` with this href. */
  href?: string;
}

type T = (key: MessageKey, values?: Record<string, string | number>) => string;

const toDate = (t: Date | string | number): Date => (t instanceof Date ? t : new Date(t));

const startOfDay = (d: Date): Date => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const daysBetween = (a: Date, b: Date): number =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86400000);

function dayLabel(d: Date, now: Date, t: T): string {
  const diff = daysBetween(d, now);
  if (diff === 0) return t("notificationsInbox.today");
  if (diff === 1) return t("notificationsInbox.yesterday");
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

/* Catalogue messages, not Intl.RelativeTimeFormat — React's reasoning. */
function relativeTime(d: Date, now: Date, t: T): string {
  const sec = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (sec < 45) return t("notificationsInbox.justNow");
  if (sec < 60 * 60) return t("notificationsInbox.minutesAgo", { count: Math.floor(sec / 60) });
  if (sec < 60 * 60 * 24) return t("notificationsInbox.hoursAgo", { count: Math.floor(sec / 3600) });
  if (sec < 60 * 60 * 24 * 7) return t("notificationsInbox.daysAgo", { count: Math.floor(sec / 86400) });
  return d.toLocaleDateString();
}

interface Row {
  n: Notification;
  time: string;
}
interface Group {
  label: string;
  items: Row[];
}

@Component({
  selector: "zen-notifications-inbox",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, NgTemplateOutlet],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <zen-popover [(open)]="open">
      <button type="button" zenPopoverTrigger [attr.aria-label]="bellLabel()" [class]="triggerClasses()">
        <ng-container [ngTemplateOutlet]="bellIcon" [ngTemplateOutletContext]="{ $implicit: 18 }" />
        @if (hasUnread()) {
          <span
            aria-hidden="true"
            class="zen-absolute -zen-top-0.5 -zen-end-0.5 zen-inline-flex zen-items-center zen-justify-center zen-min-w-[1.25rem] zen-h-5 zen-px-1 zen-rounded-zen-full zen-text-[0.65rem] zen-font-semibold zen-leading-none zen-bg-zen-error zen-text-zen-error-fg zen-ring-2 zen-ring-zen-background"
            >{{ badgeText() }}</span
          >
        }
      </button>
      <ng-template
        zenPopoverContent
        [align]="align()"
        [sideOffset]="8"
        [panelStyle]="{ width: width() + 'px' }"
        panelClass="zen-p-0 zen-overflow-hidden"
      >
        <div class="zen-flex zen-items-center zen-justify-between zen-px-4 zen-py-2.5 zen-border-b zen-border-zen-border">
          <h3 class="zen-text-sm zen-font-semibold zen-text-zen-foreground zen-m-0">
            {{ label() }}
            @if (hasUnread()) {
              <span class="zen-ml-1.5 zen-text-xs zen-font-normal zen-text-zen-muted-fg">({{ unread() }})</span>
            }
          </h3>
          @if (hasUnread() && hasMarkAll()) {
            <button
              type="button"
              class="zen-text-xs zen-font-medium zen-text-zen-primary hover:zen-underline focus-visible:zen-outline-none focus-visible:zen-underline zen-bg-transparent zen-border-0 zen-cursor-pointer zen-p-0"
              (click)="markAllRead.emit()"
            >
              {{ loc.t("notificationsInbox.markAllAsRead") }}
            </button>
          }
        </div>

        <div role="list" [attr.aria-label]="label()" [style.max-height.px]="maxHeight()" style="overflow-y: auto">
          @if (groups().length === 0) {
            <div class="zen-flex zen-flex-col zen-items-center zen-justify-center zen-px-6 zen-py-10 zen-text-center">
              <span class="zen-text-zen-muted-fg zen-mb-2">
                <ng-container [ngTemplateOutlet]="bellIcon" [ngTemplateOutletContext]="{ $implicit: 28 }" />
              </span>
              <p class="zen-text-sm zen-text-zen-muted-fg zen-m-0">
                {{ emptyMessage() ?? loc.t("notificationsInbox.youReAllCaughtUp") }}
              </p>
            </div>
          } @else {
            @for (g of groups(); track g.label) {
              <section [attr.aria-label]="g.label">
                <h4
                  class="zen-px-4 zen-pt-3 zen-pb-1 zen-text-[0.65rem] zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg zen-m-0"
                >
                  {{ g.label }}
                </h4>
                <ul class="zen-list-none zen-p-0 zen-m-0">
                  @for (r of g.items; track r.n.id) {
                    <li
                      role="listitem"
                      [attr.aria-current]="r.n.read ? null : 'true'"
                      class="zen-border-b zen-border-zen-border last:zen-border-b-0"
                    >
                      @if (r.n.href) {
                        <a [href]="r.n.href" [class]="rowClass(r.n, 'zen-no-underline zen-text-inherit')" (click)="onLink($event, r.n)">
                          <ng-container [ngTemplateOutlet]="rowContent" [ngTemplateOutletContext]="{ $implicit: r }" />
                        </a>
                      } @else if (hasSelect()) {
                        <button type="button" [class]="rowClass(r.n, 'zen-bg-transparent')" (click)="itemSelect.emit(r.n)">
                          <ng-container [ngTemplateOutlet]="rowContent" [ngTemplateOutletContext]="{ $implicit: r }" />
                        </button>
                      } @else {
                        <div [class]="rowClass(r.n, '')">
                          <ng-container [ngTemplateOutlet]="rowContent" [ngTemplateOutletContext]="{ $implicit: r }" />
                        </div>
                      }
                    </li>
                  }
                </ul>
              </section>
            }
          }
        </div>

        @if (hasViewAll()) {
          <div class="zen-border-t zen-border-zen-border">
            <button
              type="button"
              class="zen-block zen-w-full zen-px-4 zen-py-2.5 zen-text-center zen-text-sm zen-font-medium zen-text-zen-primary hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted zen-bg-transparent zen-border-0 zen-cursor-pointer"
              (click)="viewAll.emit()"
            >
              {{ loc.t("notificationsInbox.viewAll") }}
            </button>
          </div>
        }
      </ng-template>
    </zen-popover>

    <ng-template #rowContent let-r>
      <span aria-hidden="true" [class]="leadClass(r.n)">
        @if (r.n.icon) {
          <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: r.n.icon, n: r.n }" />
        }
      </span>
      <div class="zen-min-w-0 zen-flex-1">
        <div
          class="zen-text-sm zen-leading-snug"
          [class]="r.n.read ? 'zen-text-zen-muted-fg' : 'zen-font-medium zen-text-zen-foreground'"
        >
          <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: r.n.title, n: r.n }" />
        </div>
        @if (r.n.description) {
          <div class="zen-mt-0.5 zen-text-xs zen-text-zen-muted-fg zen-leading-snug">
            <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: r.n.description, n: r.n }" />
          </div>
        }
        <div class="zen-mt-1 zen-flex zen-items-center zen-justify-between zen-gap-2">
          <span class="zen-text-[0.65rem] zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ r.time }}</span>
          @if (r.n.actions) {
            <div class="zen-flex zen-items-center zen-gap-1.5">
              <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: r.n.actions, n: r.n }" />
            </div>
          }
        </div>
      </div>
    </ng-template>

    <ng-template #part let-c let-n="n">
      @if (isTemplate(c)) {
        <ng-container [ngTemplateOutlet]="c" [ngTemplateOutletContext]="{ $implicit: n }" />
      } @else {
        {{ c }}
      }
    </ng-template>

    <ng-template #bellIcon let-size>
      <svg
        [attr.width]="size"
        [attr.height]="size"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    </ng-template>
  `,
})
export class NotificationsInbox implements OnInit {
  readonly notifications = input.required<Notification[]>();
  /** Override the unread badge. Defaults to the count of unread notifications. */
  readonly unreadCount = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v == null || v === "" ? undefined : Number(v)),
  });
  /** Body when `notifications` is empty. Default "You're all caught up." */
  readonly emptyMessage = input<string>();
  /** aria-label for the bell, and the panel's heading. Default "Notifications". */
  readonly triggerLabel = input<string>();
  /** Max scrollable body height in px. Default 420. */
  readonly maxHeight = input(420, { transform: numberAttribute });
  /** Popover alignment. Default "end" (anchors to the right of the trigger). */
  readonly align = input<"start" | "center" | "end">("end");
  /** Two-way: `[(open)]`. Uncontrolled when unbound. */
  readonly open = model<boolean | undefined>(undefined);
  /** Panel width in px. Default 360. */
  readonly width = input(360, { transform: numberAttribute });
  /** Cap for the badge — anything above renders as `${badgeMax}+`. Default 99. */
  readonly badgeMax = input(99, { transform: numberAttribute });
  /** Classes for the bell button — React's `className`. */
  readonly userClass = input<string>("", { alias: "class" });
  /** Header "Mark all as read". Shown when bound and there are unread items. */
  readonly markAllRead = output<void>();
  /** A row was activated (click / Enter). Bound, rows become buttons. */
  readonly itemSelect = output<Notification>();
  /** Footer "View all". Shown when bound. */
  readonly viewAll = output<void>();

  protected readonly loc = injectLocale();
  protected readonly hasMarkAll = signal(false);
  protected readonly hasSelect = signal(false);
  protected readonly hasViewAll = signal(false);

  protected readonly label = computed(() => this.triggerLabel() ?? this.loc.t("notificationsInbox.notifications"));
  protected readonly unread = computed(
    () => this.unreadCount() ?? this.notifications().filter((n) => !n.read).length,
  );
  protected readonly hasUnread = computed(() => this.unread() > 0);
  protected readonly badgeText = computed(() =>
    this.unread() > this.badgeMax() ? `${this.badgeMax()}+` : String(this.unread()),
  );
  protected readonly bellLabel = computed(() =>
    this.hasUnread()
      ? this.loc.t("notificationsInbox.unread", { label: this.label(), count: this.unread() })
      : this.label(),
  );
  /** Bucketed by day once per feed; `now` is taken with it so every relative time agrees. */
  protected readonly groups = computed<Group[]>(() => {
    const now = new Date();
    const t: T = (k, v) => this.loc.t(k, v);
    const groups: Group[] = [];
    for (const n of this.notifications()) {
      const d = toDate(n.timestamp);
      const label = dayLabel(d, now, t);
      const row = { n, time: relativeTime(d, now, t) };
      const tail = groups[groups.length - 1];
      if (tail && tail.label === label) tail.items.push(row);
      else groups.push({ label, items: [row] });
    }
    return groups;
  });
  protected readonly triggerClasses = computed(() =>
    cn(
      "zen-relative zen-inline-flex zen-h-10 zen-w-10 zen-items-center zen-justify-center zen-rounded-zen-full",
      "zen-text-zen-foreground zen-bg-transparent",
      "hover:zen-bg-zen-muted",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      "zen-transition-colors",
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    // A template's (markAllRead)="…" has subscribed by now (lib/listened.ts).
    this.hasMarkAll.set(isListened(this.markAllRead));
    this.hasSelect.set(isListened(this.itemSelect));
    this.hasViewAll.set(isListened(this.viewAll));
  }

  protected isTemplate(c: unknown): c is TemplateRef<unknown> {
    return c instanceof TemplateRef;
  }

  protected leadClass(n: Notification): string {
    return cn(
      "zen-mt-1.5 zen-shrink-0 zen-flex zen-items-center zen-justify-center",
      n.icon ? "zen-h-5 zen-w-5 zen-text-zen-muted-fg" : "zen-h-2 zen-w-2 zen-rounded-zen-full",
      !n.icon && !n.read && "zen-bg-zen-primary",
      !n.icon && n.read && "zen-bg-transparent",
    );
  }

  protected rowClass(n: Notification, extra: string): string {
    const interactive = this.hasSelect() || !!n.href;
    return cn(
      "zen-flex zen-items-start zen-gap-3 zen-px-4 zen-py-2.5 zen-text-start zen-w-full",
      "zen-border-l-2",
      n.read ? "zen-border-transparent" : "zen-border-zen-primary zen-bg-zen-primary-soft",
      interactive &&
        "zen-cursor-pointer hover:zen-bg-zen-muted focus-visible:zen-bg-zen-muted focus-visible:zen-outline-none",
      extra,
    );
  }

  /** (itemSelect) owns navigation (a router push); with none bound the href is followed. */
  protected onLink(e: MouseEvent, n: Notification): void {
    if (this.hasSelect()) {
      e.preventDefault();
      this.itemSelect.emit(n);
    }
  }
}

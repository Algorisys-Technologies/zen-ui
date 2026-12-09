import { ChangeDetectionStrategy, Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { Button } from "../components/button/button";
import { NotificationsInbox, type Notification } from "../components/notifications-inbox/notifications-inbox";
import { CodeExample } from "./demo-helpers";

/** NotificationsInbox demo — the same sections and examples as React's demos/notifications-inbox.tsx. */

const NOW = Date.now();
const min = (n: number) => NOW - n * 60_000;
const hr = (n: number) => NOW - n * 3_600_000;
const day = (n: number) => NOW - n * 86_400_000;

const SEED: Notification[] = [
  { id: "1", title: "Acme Corp accepted your proposal", description: "Deal moved to ‘Won’ — $48,200 ARR", timestamp: min(2), read: false },
  { id: "2", title: "New comment on ‘Q3 roadmap’", description: "@priya: ‘Can we pull in the auth migration?’", timestamp: min(35), read: false },
  { id: "3", title: "Invoice #INV-2042 is overdue", description: "Customer: Globex • 4 days past due", timestamp: hr(3), read: false },
  { id: "4", title: "Weekly report is ready", timestamp: hr(20), read: true },
  { id: "5", title: "Maya Patel joined the workspace", timestamp: day(1) + hr(2), read: true },
  { id: "6", title: "Backup completed", description: "Took 12m 04s • 4.1 GB", timestamp: day(2), read: true },
  { id: "7", title: "Security review reminder", description: "Quarterly check is due this Friday.", timestamp: day(5), read: true },
];

const APPROVALS: Notification[] = [
  { id: "a1", title: "Expense claim — $1,840", description: "Submitted by Daniel K. for client travel", timestamp: min(10), read: false },
  { id: "a2", title: "Time-off request — 3 days", description: "Aug 12 – Aug 14 • Personal", timestamp: hr(2), read: false },
];

const CODE = {
  basic: `<zen-notifications-inbox
  [notifications]="feed()"
  (itemSelect)="markOneRead($event.id)"
  (markAllRead)="markAll()"
/>`,
  controlled: `open = signal(false);

<zen-notifications-inbox [(open)]="open" [notifications]="feed()" />
<button zenButton (click)="open.set(true)" [disabled]="open()">Open</button>
<button zenButton (click)="open.set(false)" [disabled]="!open()" variant="outline">Close</button>`,
  actions: `<ng-template #actions let-n>
  <button zenButton size="sm" (click)="$event.stopPropagation(); approve(n)">Approve</button>
  <button zenButton size="sm" variant="outline" (click)="$event.stopPropagation(); decline(n)">Decline</button>
</ng-template>

<zen-notifications-inbox [notifications]="queue.map(n => ({ ...n, actions }))" />`,
  viewAll: `<zen-notifications-inbox
  [notifications]="recent"
  (viewAll)="router.navigateByUrl('/notifications')"
/>`,
  overflow: `<zen-notifications-inbox
  [notifications]="loaded"
  [unreadCount]="142"
  [badgeMax]="99"
/>`,
  empty: `<zen-notifications-inbox [notifications]="[]" />`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NotificationsInbox, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>NotificationsInbox</h1>
      <p class="lede">
        Bell-icon trigger that opens a popover panel of notifications, grouped by day with a red unread-count badge, read /
        unread visual states, and optional per-row action buttons. Caller owns the data and mutations (mark-read,
        dismiss, fetch-more); the component is a pure presentation surface over a normalised <code>Notification[]</code>
        shape.
      </p>

      <section class="demo-section">
        <h2>1. Default — bell with unread badge</h2>
        <zen-code-example
          title="Click the bell to open the panel"
          description="Items default to unread when \`read\` is omitted; the unread count is auto-computed from the data."
          [code]="code.basic"
        >
          <div style="display: flex; align-items: center; gap: 16px; min-height: 56px">
            <zen-notifications-inbox [notifications]="feed()" (itemSelect)="select($event)" (markAllRead)="markAllRead()" />
            <button zenButton variant="outline" size="sm" (click)="feed.set(seed)">Reset feed</button>
            <span style="font-size: 0.75rem; color: var(--zen-color-muted-fg)">{{ unread() }} unread</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled open</h2>
        <zen-code-example
          title="open + onOpenChange"
          description="Drive the panel from anywhere — keyboard shortcut, deep link, parent menu state. Use explicit Open / Close buttons rather than a toggle so the external action doesn't race with Radix's outside-click dismissal."
          [code]="code.controlled"
        >
          <div style="display: flex; gap: 12px; align-items: center">
            <zen-notifications-inbox [notifications]="feed()" [(open)]="controlledOpen" />
            <button zenButton (click)="controlledOpen.set(true)" [disabled]="controlledOpen()">Open panel</button>
            <button zenButton variant="outline" (click)="controlledOpen.set(false)" [disabled]="!controlledOpen()">
              Close panel
            </button>
            <span style="font-size: 0.75rem; color: var(--zen-color-muted-fg)">
              open: <code>{{ controlledOpen() }}</code>
            </span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Per-row actions (Approve / Decline pattern)</h2>
        <zen-code-example
          title="actions slot — render any node alongside the timestamp"
          description="Useful for approval queues where the row IS the action surface, no detail-page navigation needed."
          [code]="code.actions"
        >
          <ng-template #approveActions let-n>
            <button zenButton size="sm" (click)="$event.stopPropagation(); log('Approved ' + n.id)">Approve</button>
            <button zenButton size="sm" variant="outline" (click)="$event.stopPropagation(); log('Declined ' + n.id)">
              Decline
            </button>
          </ng-template>
          <div style="display: flex; gap: 16px; align-items: center">
            <zen-notifications-inbox triggerLabel="Approvals" [notifications]="approvalFeed()" />
            <div style="font-size: 0.75rem; color: var(--zen-color-muted-fg)">
              @if (actionLog().length === 0) {
                <em>No actions yet</em>
              } @else {
                <ul style="list-style: none; padding: 0; margin: 0">
                  @for (a of actionLog(); track $index) {
                    <li>{{ a }}</li>
                  }
                </ul>
              }
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With "View all" footer</h2>
        <zen-code-example
          title="onViewAll — renders a footer link when set"
          description="Pair with a /notifications page that lists the full history; the panel itself usually paginates to the last 10–20."
          [code]="code.viewAll"
        >
          <zen-notifications-inbox [notifications]="recent()" (viewAll)="log('Navigated to /notifications')" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Badge overflow — 99+ cap</h2>
        <zen-code-example
          title='unreadCount + badgeMax — for "your inbox is on fire" states'
          description="When the server's unread total exceeds what's loaded in \`notifications\`, pass \`unreadCount\` to override the badge."
          [code]="code.overflow"
        >
          <zen-notifications-inbox [notifications]="feed()" [unreadCount]="142" [badgeMax]="99" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Empty state</h2>
        <zen-code-example title='No notifications — "all caught up"' [code]="code.empty">
          <zen-notifications-inbox [notifications]="[]" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class NotificationsInboxDemo {
  protected readonly code = CODE;
  protected readonly seed = SEED;
  protected readonly feed = signal<Notification[]>(SEED);
  protected readonly controlledOpen = signal(false);
  protected readonly actionLog = signal<string[]>([]);
  protected readonly unread = computed(() => this.feed().filter((n) => !n.read).length);
  protected readonly recent = computed(() => this.feed().slice(0, 5));
  private readonly approveActions = viewChild<TemplateRef<{ $implicit: Notification }>>("approveActions");
  protected readonly approvalFeed = computed(() => {
    const actions = this.approveActions();
    return APPROVALS.map((n) => ({ ...n, actions }));
  });

  protected log(s: string): void {
    this.actionLog.update((prev) => [s, ...prev].slice(0, 4));
  }

  protected markAllRead(): void {
    this.feed.update((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  protected select(n: Notification): void {
    this.feed.update((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    this.log(`Selected: ${n.id}`);
  }
}

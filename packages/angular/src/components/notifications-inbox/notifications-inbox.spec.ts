import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { NotificationsInbox, type Notification } from "./notifications-inbox";

const imports = [NotificationsInbox];
const NOW = Date.now();
const day = (n: number) => NOW - n * 86_400_000;

// "Today" items that cannot cross midnight into yesterday's group.
const midnight = new Date();
midnight.setHours(0, 0, 0, 0);
const recent = NOW - Math.min(10_000, NOW - midnight.getTime());

const FEED: Notification[] = [
  { id: "1", title: "Acme accepted", description: "Deal won", timestamp: recent },
  { id: "2", title: "New comment", timestamp: recent, read: false },
  { id: "3", title: "Report ready", timestamp: day(1), read: true },
  { id: "4", title: "Backup completed", timestamp: day(30), read: true },
];

const settle = () => new Promise((r) => setTimeout(r, 60));
const panel = () => document.querySelector<HTMLElement>("zen-popover-panel");
const bell = () => document.querySelector<HTMLButtonElement>("zen-notifications-inbox zen-popover > button")!;
const open = async () => {
  await userEvent.click(bell());
  await settle();
};

describe("NotificationsInbox", () => {
  it("the bell carries the unread count in its label and a badge", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" />`, { imports, componentProperties: { f: FEED } });
    expect(bell()).toHaveAttribute("aria-label", "Notifications, 2 unread");
    const badge = bell().querySelector("span[aria-hidden]")!;
    expect(badge.textContent?.trim()).toBe("2");
    expect(badge.className).toContain("zen-bg-zen-error");
    expect(bell()).toHaveAttribute("aria-haspopup", "dialog");
    expect(Math.round(bell().getBoundingClientRect().width)).toBe(40);
  });

  it("unreadCount overrides the count and badgeMax caps it", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" [unreadCount]="142" [badgeMax]="99" />`, {
      imports,
      componentProperties: { f: FEED },
    });
    expect(bell().querySelector("span[aria-hidden]")!.textContent?.trim()).toBe("99+");
    expect(bell()).toHaveAttribute("aria-label", "Notifications, 142 unread");
  });

  it("no badge when everything is read; triggerLabel names the bell", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" triggerLabel="Approvals" />`, {
      imports,
      componentProperties: { f: FEED.map((n) => ({ ...n, read: true })) },
    });
    expect(bell()).toHaveAttribute("aria-label", "Approvals");
    expect(bell().querySelector("span[aria-hidden]")).toBeNull();
  });

  it("opens a 360px panel with no padding, aligned to the bell's end, 8px below", async () => {
    await render(`<div style="display: flex; justify-content: flex-end; width: 390px"><zen-notifications-inbox [notifications]="f" /></div>`, {
      imports,
      componentProperties: { f: FEED },
    });
    await open();
    const p = panel()!;
    const r = p.getBoundingClientRect();
    const b = bell().getBoundingClientRect();
    expect(Math.round(r.width)).toBe(360);
    expect(p.style.width).toBe("360px");
    expect(p.className).toContain("zen-p-0");
    expect(p.className).toContain("zen-overflow-hidden");
    expect(p).toHaveAttribute("data-align", "end");
    expect(Math.round(r.right)).toBe(Math.round(b.right));
    expect(Math.round(r.top - b.bottom)).toBe(8);
    // Not clipped: the panel's scroll box shows everything its children take.
    expect(p.scrollWidth).toBe(p.clientWidth);
  });

  it("width and maxHeight are honoured; the list scrolls inside the panel", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" [width]="300" [maxHeight]="80" />`, {
      imports,
      componentProperties: { f: FEED },
    });
    await open();
    expect(Math.round(panel()!.getBoundingClientRect().width)).toBe(300);
    const list = screen.getByRole("list", { name: "Notifications" });
    expect(list.style.maxHeight).toBe("80px");
    expect(list.style.overflowY).toBe("auto");
    expect(list.getBoundingClientRect().height).toBeLessThanOrEqual(80);
    expect(list.scrollHeight).toBeGreaterThan(80);
  });

  it("groups by day with Today / Yesterday / a date, and relative times", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" />`, { imports, componentProperties: { f: FEED } });
    await open();
    const sections = [...panel()!.querySelectorAll("section")];
    expect(sections.map((s) => s.getAttribute("aria-label"))).toEqual([
      "Today",
      "Yesterday",
      new Date(day(30)).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: new Date(day(30)).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
      }),
    ]);
    expect(sections[0]!.querySelectorAll("li").length).toBe(2);
    expect(sections[0]!.querySelector("li")!.textContent).toContain("just now");
    expect(sections[1]!.textContent).toContain("1d ago");
    expect(sections[2]!.textContent).toContain(new Date(day(30)).toLocaleDateString());
  });

  it("unread rows are marked aria-current with the primary edge; read rows are muted", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" />`, { imports, componentProperties: { f: FEED } });
    await open();
    const items = [...panel()!.querySelectorAll("li")];
    expect(items.map((li) => li.getAttribute("aria-current"))).toEqual(["true", "true", null, null]);
    expect(items[0]!.firstElementChild!.className).toContain("zen-border-zen-primary");
    expect(items[2]!.firstElementChild!.className).toContain("zen-border-transparent");
    // Without (itemSelect) or href a row is not interactive.
    expect(items[0]!.firstElementChild!.tagName).toBe("DIV");
    expect(panel()!.querySelector("h3")!.textContent).toContain("(2)");
  });

  it("(itemSelect) makes rows buttons that emit the notification", async () => {
    const got: string[] = [];
    await render(`<zen-notifications-inbox [notifications]="f" (itemSelect)="sel($event)" />`, {
      imports,
      componentProperties: { f: FEED, sel: (n: Notification) => got.push(n.id) },
    });
    await open();
    const btn = panel()!.querySelector<HTMLButtonElement>("li > button")!;
    expect(btn.className).toContain("zen-cursor-pointer");
    await userEvent.click(btn);
    expect(got).toEqual(["1"]);
  });

  it("an href row is a link; (itemSelect) takes over its navigation", async () => {
    const got: string[] = [];
    let prevented: boolean | null = null;
    const onDoc = (e: Event) => (prevented = e.defaultPrevented);
    document.addEventListener("click", onDoc);
    await render(`<zen-notifications-inbox [notifications]="f" (itemSelect)="sel($event)" />`, {
      imports,
      componentProperties: {
        f: [{ id: "l", title: "Link", timestamp: NOW, href: "#somewhere" }],
        sel: (n: Notification) => got.push(n.id),
      },
    });
    await open();
    const a = panel()!.querySelector("a")!;
    expect(a).toHaveAttribute("href", "#somewhere");
    await userEvent.click(a);
    document.removeEventListener("click", onDoc);
    expect(got).toEqual(["l"]);
    expect(prevented).toBe(true);
  });

  it("Mark all as read shows only with a listener and unread items, and emits", async () => {
    let marked = 0;
    await render(`<zen-notifications-inbox [notifications]="f" (markAllRead)="mark()" />`, {
      imports,
      componentProperties: { f: FEED, mark: () => marked++ },
    });
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(marked).toBe(1);
  });

  it("no Mark all as read without a listener", async () => {
    await render(`<zen-notifications-inbox [notifications]="f" />`, { imports, componentProperties: { f: FEED } });
    await open();
    expect(screen.queryByRole("button", { name: "Mark all as read" })).toBeNull();
  });

  it("View all renders with (viewAll) and emits", async () => {
    let n = 0;
    await render(`<zen-notifications-inbox [notifications]="f" (viewAll)="v()" />`, {
      imports,
      componentProperties: { f: FEED, v: () => n++ },
    });
    await open();
    await userEvent.click(screen.getByRole("button", { name: "View all" }));
    expect(n).toBe(1);
  });

  it("empty: the caught-up message, or emptyMessage", async () => {
    await render(`<zen-notifications-inbox [notifications]="[]" />`, { imports });
    await open();
    expect(panel()!.textContent).toContain("You're all caught up.");
    expect(bell()).toHaveAttribute("aria-label", "Notifications");
  });

  it("actions and icon accept templates given the notification", async () => {
    await render(
      `<ng-template #act let-n><button class="approve">Approve {{ n.id }}</button></ng-template>
       <ng-template #ic><svg class="custom-ic"></svg></ng-template>
       <zen-notifications-inbox [notifications]="[{ id: 'a1', title: 'Claim', timestamp: now, actions: act, icon: ic }]" />`,
      { imports, componentProperties: { now: NOW } },
    );
    await open();
    expect(panel()!.querySelector("button.approve")!.textContent).toBe("Approve a1");
    const lead = panel()!.querySelector("li span[aria-hidden]")!;
    expect(lead.querySelector("svg.custom-ic")).not.toBeNull();
    expect(lead.className).toContain("zen-h-5");
  });

  it("two-way [(open)] drives and follows the panel", async () => {
    @Component({
      imports,
      template: `<zen-notifications-inbox [notifications]="f" [(open)]="open" /><button (click)="open.set(true)">Ext</button>`,
    })
    class Host {
      readonly open = signal(false);
      readonly f = FEED;
    }
    const { fixture } = await render(Host);
    await userEvent.click(screen.getByRole("button", { name: "Ext" }));
    await settle();
    expect(panel()).not.toBeNull();
    await realUser.keyboard("{Escape}");
    await settle();
    expect(panel()).toBeNull();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});

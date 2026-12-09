import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { ShellBar, type ShellBarItem, type ShellBarMenuItem, type ShellBarProfile } from "../components/shellbar/shellbar";
import { Button } from "../components/button/button";
import { Icon } from "../components/icon/icon";
import { CodeExample } from "./demo-helpers";

/**
 * ShellBar demo — the same sections and examples as React's demos/shellbar.tsx.
 * Several sections constrain width, because both collapse behaviours — items
 * into the ••• menu, search into a magnifier — only show up when the bar runs
 * out of room.
 */

const ITEMS: ShellBarItem[] = [
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "inbox", label: "Inbox", icon: "inbox" },
  { id: "files", label: "Files", icon: "folder" },
  { id: "team", label: "Team", icon: "users" },
  { id: "settings", label: "Settings", icon: "cog" },
];

/** A longer list, so the overflow is visible while the search is still a field. */
const MANY_ITEMS: ShellBarItem[] = [
  ...ITEMS,
  { id: "starred", label: "Starred", icon: "star" },
  { id: "flagged", label: "Flagged", icon: "flag" },
  { id: "recent", label: "Recent", icon: "clock" },
];

const PINNED_ITEMS: ShellBarItem[] = [
  { id: "settings", label: "Settings", icon: "cog", overflow: "never" },
  ...ITEMS.filter((i) => i.id !== "settings"),
];

const PRODUCTS: ShellBarMenuItem[] = [
  { id: "orders", label: "Purchase Orders", icon: "file" },
  { id: "invoices", label: "Invoices", icon: "draft" },
  { id: "suppliers", label: "Suppliers", icon: "users" },
  { id: "reports", label: "Reports", icon: "sort-desc", separatorBefore: true },
];

const PROFILE_MENU: ShellBarMenuItem[] = [
  { id: "profile", label: "My profile", icon: "eye" },
  { id: "settings", label: "Settings", icon: "cog" },
  { id: "signout", label: "Sign out", icon: "lock", separatorBefore: true },
];

const PROFILE: ShellBarProfile = {
  name: "Rajesh Pillai",
  image: "https://i.pravatar.cc/96?img=12",
  menuItems: PROFILE_MENU,
};

const CODE = {
  full: `items: ShellBarItem[] = [
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "inbox", label: "Inbox", icon: "inbox" },
  { id: "settings", label: "Settings", icon: "cog" },
];

<zen-shell-bar
  primaryTitle="Purchase Orders"
  secondaryTitle="Northwind"
  searchable
  (search)="find($event)"
  [items]="items"
  [notificationCount]="3"
  (notificationsClick)="openInbox()"
  [profile]="{ name: 'Rajesh Pillai', image: '/me.jpg', menuItems: profileMenu }"
  (logoClick)="goHome()"
>
  <app-logo logo />
</zen-shell-bar>`,
  products: `products: ShellBarMenuItem[] = [
  { id: "orders", label: "Purchase Orders", icon: "file" },
  { id: "invoices", label: "Invoices", icon: "draft" },
  { id: "reports", label: "Reports", icon: "sort-desc", separatorBefore: true },
];

<zen-shell-bar
  primaryTitle="Purchase Orders"
  secondaryTitle="Northwind"
  [menuItems]="products"
  [profile]="{ name: 'Rajesh Pillai' }"
>
  <app-logo logo />
</zen-shell-bar>`,
  constrained: `<div style="width: 700px">
  <zen-shell-bar primaryTitle="Purchase Orders" searchable [items]="manyItems" [profile]="profile">
    <app-logo logo />
  </zen-shell-bar>
</div>`,
  narrow: `<div style="width: 480px">
  <zen-shell-bar primaryTitle="Purchase Orders" searchable [items]="items" [profile]="profile">
    <app-logo logo />
  </zen-shell-bar>
</div>`,
  pinned: `<zen-shell-bar
  primaryTitle="Purchase Orders"
  [items]="[{ id: 'settings', label: 'Settings', icon: 'cog', overflow: 'never' }, ...rest]"
>
  <app-logo logo />
</zen-shell-bar>

<zen-shell-bar primaryTitle="Northwind"><app-logo logo /></zen-shell-bar>`,
  slot: `<ng-template #palette let-bar>
  <app-palette-button [compact]="bar.compact" (open)="openPalette()" />
</ng-template>

<zen-shell-bar primaryTitle="Algorisys One" [search]="palette" [profile]="profile">
  <app-logo logo />
</zen-shell-bar>`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShellBar, Button, Icon, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ShellBar</h1>
      <p class="lede">
        The global application header: logo, product title, search, action icons, notifications, profile. Two things
        collapse independently as it narrows — <code>items</code> overflow into a ••• menu (measured the way
        <code>Toolbar</code> does it), and the search field turns into a magnifier that expands over the bar.
      </p>

      <section class="demo-section">
        <h2>1. Full width — the whole bar</h2>
        <zen-code-example
          title="Everything fits"
          description="Logo, titles, five action icons, search, notifications, profile."
          [code]="code.full"
        >
          <div class="zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-shell-bar
              primaryTitle="Purchase Orders"
              secondaryTitle="Northwind"
              searchable
              [items]="items"
              [notificationCount]="3"
              (notificationsClick)="noop()"
              [profile]="profile"
              (logoClick)="noop()"
              aria-label="Purchase Orders (full width)"
            >
              <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
            </zen-shell-bar>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Product switcher on the title</h2>
        <zen-code-example
          title="menuItems turns the title into a dropdown"
          description="The product-switcher pattern: the title names the app and opens the list of them."
          [code]="code.products"
        >
          <div class="zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
            <zen-shell-bar
              primaryTitle="Purchase Orders"
              secondaryTitle="Northwind"
              [menuItems]="products"
              [notificationCount]="12"
              [profile]="profile"
              aria-label="Purchase Orders (product menu)"
            >
              <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
            </zen-shell-bar>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Constrained — action icons collapse</h2>
        <zen-code-example
          title="Eight items, 700px of room"
          description="The icons that no longer fit move into the ••• menu, as menu items with their labels. There is still room for the search field, so it stays a field — the two collapses are independent."
          [code]="code.constrained"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="width: 700px">
            <zen-shell-bar
              primaryTitle="Purchase Orders"
              secondaryTitle="Northwind"
              searchable
              [items]="manyItems"
              [notificationCount]="3"
              [profile]="profile"
              aria-label="Purchase Orders (700px)"
            >
              <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
            </zen-shell-bar>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Narrow — search collapses to an icon</h2>
        <zen-code-example
          title="480px"
          description="Below 640px the search field becomes a magnifier button; clicking it expands the field over the bar. Everything collapsible is in the ••• menu."
          [code]="code.narrow"
        >
          <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="width: 480px">
            <zen-shell-bar
              primaryTitle="Purchase Orders"
              secondaryTitle="Northwind"
              searchable
              [items]="items"
              [notificationCount]="3"
              [profile]="profile"
              aria-label="Purchase Orders (480px)"
            >
              <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
            </zen-shell-bar>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Pinned items and minimal bars</h2>
        <zen-code-example
          title="overflow:'never' pins an item; every part is optional"
          description="Settings stays on the bar however tight it gets. The second bar is a logo and a title — nothing else."
          [code]="code.pinned"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="width: 300px">
              <zen-shell-bar primaryTitle="Purchase Orders" [items]="pinnedItems" [profile]="profile" aria-label="Purchase Orders (pinned item)">
                <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
              </zen-shell-bar>
            </div>
            <div class="zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border">
              <zen-shell-bar primaryTitle="Northwind" aria-label="Northwind (minimal)">
                <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
              </zen-shell-bar>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Your own search control in the bar</h2>
        <zen-code-example
          title="[search]: a command palette's trigger"
          description="The slot takes any control, laid out by the bar where its search field would be. The template is told when the bar is compact (where the built-in field would shrink to an icon), so a palette button can drop its label: the second bar is 480px."
          [code]="code.slot"
        >
          <ng-template #paletteWide let-bar>
            <button
              zenButton
              variant="outline"
              color="neutral"
              size="sm"
              [shape]="bar.compact ? 'square' : undefined"
              [attr.aria-label]="bar.compact ? 'Search (Ctrl+K)' : null"
              [class]="bar.compact ? '' : 'zen-w-56 zen-justify-start zen-text-zen-muted-fg'"
              (click)="opened.set('from the wide bar')"
            >
              <svg zenIcon name="search" [size]="14"></svg>
              @if (!bar.compact) {
                <span>Search…</span>
                <kbd class="zen-ml-auto zen-font-sans zen-text-xs">Ctrl K</kbd>
              }
            </button>
          </ng-template>
          <ng-template #paletteNarrow let-bar>
            <button
              zenButton
              variant="outline"
              color="neutral"
              size="sm"
              [shape]="bar.compact ? 'square' : undefined"
              [attr.aria-label]="bar.compact ? 'Search (Ctrl+K)' : null"
              [class]="bar.compact ? '' : 'zen-w-56 zen-justify-start zen-text-zen-muted-fg'"
              (click)="opened.set('from the narrow bar')"
            >
              <svg zenIcon name="search" [size]="14"></svg>
              @if (!bar.compact) {
                <span>Search…</span>
                <kbd class="zen-ml-auto zen-font-sans zen-text-xs">Ctrl K</kbd>
              }
            </button>
          </ng-template>
          <div class="zen-flex zen-flex-col zen-gap-3">
            <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="width: 900px; max-width: 100%" data-testid="slot-wide">
              <zen-shell-bar primaryTitle="Algorisys One" [search]="paletteWide" [profile]="profile" aria-label="Algorisys One (900px)">
                <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
              </zen-shell-bar>
            </div>
            <div class="zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border" style="width: 480px" data-testid="slot-narrow">
              <zen-shell-bar primaryTitle="Algorisys One" [search]="paletteNarrow" [profile]="profile" aria-label="Algorisys One (480px)">
                <span logo class="zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-bg-zen-primary zen-text-xs zen-font-bold zen-text-zen-primary-fg">Z</span>
              </zen-shell-bar>
            </div>
            <p class="zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
              Palette: <span data-testid="palette">{{ opened() || "not opened" }}</span>
            </p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ShellBarDemo {
  protected readonly code = CODE;
  protected readonly items = ITEMS;
  protected readonly manyItems = MANY_ITEMS;
  protected readonly pinnedItems = PINNED_ITEMS;
  protected readonly products = PRODUCTS;
  protected readonly profile = PROFILE;
  protected readonly opened = signal("");
  protected noop(): void {}
}

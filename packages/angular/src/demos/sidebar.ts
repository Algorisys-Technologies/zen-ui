import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarHeaderLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarMenuSubLabel,
  SidebarProvider,
  SidebarTrigger,
} from "../components/sidebar/sidebar";
import { CodeExample } from "./demo-helpers";

/** Sidebar demo — the same sections and examples as React's demos/sidebar.tsx. */

const SIDEBAR_PARTS = [
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarHeaderLabel,
  SidebarMenuBadge,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarMenuSubLabel,
  SidebarTrigger,
];

/** Groups whose open state the APP keeps; every (openChange) is logged. */
@Component({
  selector: "zen-demo-sidebar-controlled-groups",
  // No box of its own, as React's function component has none: an inline host
  // in the flex preview sized the frame to its content and the aside stopped shrinking.
  host: { style: "display: contents" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: SIDEBAR_PARTS,
  template: `
    <div class="zen-flex zen-w-full zen-flex-col zen-gap-2" data-testid="controlled">
      <zen-sidebar-provider>
        <div class="zen-flex zen-h-80 zen-w-full zen-overflow-hidden zen-rounded-zen-lg zen-border zen-border-zen-border">
          <aside zenSidebar>
            <zen-sidebar-header>
              <button zenSidebarTrigger></button>
              <strong>ERP</strong>
            </zen-sidebar-header>
            <zen-sidebar-content>
              <ul zenSidebarMenu>
                @for (g of groups; track g.name) {
                  <li zenSidebarMenuItem>
                    <zen-sidebar-menu-sub [label]="g.name" [open]="open()[g.name] ?? false" (openChange)="setGroup(g.name, $event)">
                      <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
                      </svg>
                      @for (item of g.items; track item) {
                        <li zenSidebarMenuSubItem>
                          <a zenSidebarMenuSubButton [href]="'#' + item">{{ item }}</a>
                        </li>
                      }
                    </zen-sidebar-menu-sub>
                  </li>
                }
              </ul>
            </zen-sidebar-content>
          </aside>
          <div class="zen-flex-1 zen-p-4 zen-text-sm">Page content…</div>
        </div>
      </zen-sidebar-provider>
      <p class="zen-m-0 zen-text-sm" data-testid="controlled-log">
        onOpenChange: {{ log().length ? log().join(", ") : "none yet" }}
      </p>
    </div>
  `,
})
class ControlledGroups {
  protected readonly groups = [
    { name: "Selling", items: ["Quotations", "Sales orders"] },
    { name: "Stock", items: ["Items", "Stock entries"] },
    { name: "Buying", items: ["Suppliers", "Purchase orders"] },
  ];
  protected readonly open = signal<Record<string, boolean>>({ Stock: true });
  protected readonly log = signal<string[]>([]);
  protected setGroup(name: string, v: boolean | undefined): void {
    this.open.update((o) => ({ ...o, [name]: !!v }));
    this.log.update((l) => [...l, `${name}: ${v ? "open" : "close"}`]);
  }
}

@Component({
  selector: "zen-demo-sidebar-headed-groups",
  host: { style: "display: contents" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: SIDEBAR_PARTS,
  template: `
    <div class="zen-flex zen-w-full zen-flex-col zen-gap-2" data-testid="headed">
      <zen-sidebar-provider>
        <!-- The mark is off by default; this panel turns it on. -->
        <div
          class="zen-flex zen-h-96 zen-w-full zen-overflow-hidden zen-rounded-zen-lg zen-border zen-border-zen-border"
          style="--zen-sidebar-guide-current: var(--zen-color-primary)"
        >
          <aside zenSidebar>
            <zen-sidebar-header>
              <button zenSidebarTrigger></button>
              <strong>ERP</strong>
            </zen-sidebar-header>
            <zen-sidebar-content>
              <ul zenSidebarMenu>
                <li zenSidebarMenuItem>
                  <zen-sidebar-menu-sub label="Selling" defaultOpen>
                    <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                    @for (sec of sections; track sec.heading) {
                      <li zenSidebarMenuSubLabel>{{ sec.heading }}</li>
                      @for (item of sec.items; track item) {
                        <li zenSidebarMenuSubItem>
                          <a
                            zenSidebarMenuSubButton
                            [active]="current() === item"
                            [href]="'#' + item"
                            [attr.aria-current]="current() === item ? 'page' : null"
                            (click)="$event.preventDefault(); current.set(item)"
                            >{{ item }}</a
                          >
                        </li>
                      }
                    }
                  </zen-sidebar-menu-sub>
                </li>
              </ul>
            </zen-sidebar-content>
          </aside>
          <div class="zen-flex-1 zen-p-4 zen-text-sm" data-testid="headed-current">{{ current() }}</div>
        </div>
      </zen-sidebar-provider>
    </div>
  `,
})
class HeadedGroups {
  protected readonly sections = [
    { heading: "Transactions", items: ["Quotations", "Sales orders", "Invoices"] },
    { heading: "Pricing", items: ["Price lists", "Discount rules"] },
  ];
  protected readonly current = signal("Sales orders");
}

const CODE = {
  rail: `<zen-sidebar-provider>
  <div style="display: flex; height: 320px">
    <aside zenSidebar>
      <zen-sidebar-header>
        <button zenSidebarTrigger></button>
        <strong>Acme</strong>
      </zen-sidebar-header>
      <zen-sidebar-content>
        <zen-sidebar-group>
          <zen-sidebar-group-label>Main</zen-sidebar-group-label>
          <ul zenSidebarMenu>
            <li zenSidebarMenuItem>
              <button zenSidebarMenuButton active>
                <svg>…</svg><span>Dashboard</span>
              </button>
            </li>
            <li zenSidebarMenuItem>
              <button zenSidebarMenuButton>
                <svg>…</svg><span>Team</span>
              </button>
            </li>
          </ul>
        </zen-sidebar-group>
      </zen-sidebar-content>
      <zen-sidebar-footer>
        <button zenSidebarMenuButton><svg>…</svg><span>Settings</span></button>
      </zen-sidebar-footer>
    </aside>
    <div style="flex: 1; padding: 16px">Page content…</div>
  </div>
</zen-sidebar-provider>`,
  nested: `<ul zenSidebarMenu>
  <li zenSidebarMenuItem>
    <button zenSidebarMenuButton active>
      <svg>…</svg><span>Dashboard</span>
    </button>
  </li>
  <li zenSidebarMenuItem>
    <zen-sidebar-menu-sub label="Reports">
      <svg icon>…</svg>
      <li zenSidebarMenuSubItem>
        <a zenSidebarMenuSubButton href="#sales" active>Sales</a>
      </li>
      <li zenSidebarMenuSubItem>
        <a zenSidebarMenuSubButton href="#forecast">Forecast</a>
      </li>
    </zen-sidebar-menu-sub>
  </li>
</ul>`,
  hidden: `<zen-sidebar-provider collapseMode="hidden">
  <div style="display: flex; height: 320px">
    <aside zenSidebar>
      <zen-sidebar-header><span zenSidebarHeaderLabel>Algorisys One</span></zen-sidebar-header>
      <zen-sidebar-content>
        <ul zenSidebarMenu>
          <li zenSidebarMenuItem>
            <zen-sidebar-menu-sub label="Accounts" [badge]="29" defaultOpen>
              <li zenSidebarMenuSubItem>
                <a zenSidebarMenuSubButton href="#journal-entry">Journal Entry</a>
              </li>
              …
            </zen-sidebar-menu-sub>
          </li>
        </ul>
      </zen-sidebar-content>
    </aside>
    <main>
      <button zenSidebarTrigger></button> …
    </main>
  </div>
</zen-sidebar-provider>`,
  overlay: `<zen-sidebar-provider [overlay]="{ below: 900 }">
  <div style="display: flex; height: 320px">
    <aside zenSidebar>…</aside>
    <main><button zenSidebarTrigger></button> …</main>
  </div>
</zen-sidebar-provider>`,
  controlled: `<zen-sidebar-menu-sub label="Stock" [open]="open().Stock" (openChange)="setGroup('Stock', $event)">
  …
</zen-sidebar-menu-sub>`,
  headed: `<zen-sidebar-menu-sub label="Selling" defaultOpen>
  <li zenSidebarMenuSubLabel>Transactions</li>
  <li zenSidebarMenuSubItem>
    <a zenSidebarMenuSubButton routerLink="/orders" active>Sales orders</a>
  </li>
</zen-sidebar-menu-sub>

/* CSS */
:root {
  --zen-sidebar-guide-current: var(--zen-color-primary); /* off (transparent) by default */
  --zen-sidebar-guide: var(--zen-color-border);
  --zen-sidebar-guide-width: 1px;
}`,
  railNames: `<zen-sidebar-provider defaultCollapsed>
  …
  <button zenSidebarMenuButton tooltip="Dashboard">
    <svg>…</svg><span>Dashboard</span>
  </button>
  <zen-sidebar-menu-sub label="Reports" tooltip="Reports">
    <svg icon>…</svg>
    …
  </zen-sidebar-menu-sub>
</zen-sidebar-provider>`,
};

const FRAME = "display: flex; height: 320px; width: 100%; border: 1px solid var(--zen-color-border); border-radius: 8px; overflow: hidden";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...SIDEBAR_PARTS, CodeExample, ControlledGroups, HeadedGroups],
  // The demo's links are fragments ("#sales"). Under <base href> a fragment
  // resolves against the base, not the route, and following one would leave
  // the page; React's demo has no base. The sidebar still sees the click.
  host: { "(click)": "stayOnPage($event)" },
  template: `
    <div class="demo-page">
      <h1>Sidebar</h1>
      <p class="lede">
        Collapsible navigation shell. <code>SidebarProvider</code> holds the open/collapsed state; the parts compose
        header / scrollable content / grouped menu / footer. Collapsing shrinks the rail to an icon-only strip. Put
        <code>zenSidebarMenuButton</code> on a router <code>&lt;a routerLink&gt;</code> to make a row a link, and
        <code>active</code> to mark the current item.
      </p>

      <section class="demo-section">
        <h2>1. Collapsible rail (click the toggle)</h2>
        <zen-code-example title="SidebarProvider + Sidebar + SidebarTrigger" [code]="code.rail">
          <zen-sidebar-provider>
            <div [style]="frame">
              <aside zenSidebar>
                <zen-sidebar-header>
                  <button zenSidebarTrigger></button>
                  <strong>Acme</strong>
                </zen-sidebar-header>
                <zen-sidebar-content>
                  <zen-sidebar-group>
                    <zen-sidebar-group-label>Main</zen-sidebar-group-label>
                    <ul zenSidebarMenu>
                      <li zenSidebarMenuItem>
                        <button zenSidebarMenuButton active>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                          <span>Dashboard</span>
                        </button>
                      </li>
                      <li zenSidebarMenuItem>
                        <button zenSidebarMenuButton>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /></svg>
                          <span>Team</span>
                        </button>
                      </li>
                    </ul>
                  </zen-sidebar-group>
                </zen-sidebar-content>
                <zen-sidebar-footer>
                  <button zenSidebarMenuButton>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
                    <span>Settings</span>
                  </button>
                </zen-sidebar-footer>
              </aside>
              <div style="flex: 1; padding: 16px">Page content…</div>
            </div>
          </zen-sidebar-provider>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Nested items, and the collapsed flyout</h2>
        <p style="font-size: 0.875rem; color: var(--zen-color-muted-fg); margin: 0 0 0.75rem">
          <code>SidebarMenuSub</code> owns the nested list. Expanded, it discloses inline with a chevron. Collapse the
          rail and the same children re-host into a flyout anchored to the icon, because a 48px rail has nowhere to put
          them. Write the tree once; both modes work.
        </p>
        <zen-code-example title="SidebarMenuSub / SidebarMenuSubItem / SidebarMenuSubButton" [code]="code.nested">
          <zen-sidebar-provider>
            <div [style]="frame">
              <aside zenSidebar>
                <zen-sidebar-header>
                  <button zenSidebarTrigger></button>
                  <strong>Acme</strong>
                </zen-sidebar-header>
                <zen-sidebar-content>
                  <zen-sidebar-group>
                    <zen-sidebar-group-label>Main</zen-sidebar-group-label>
                    <ul zenSidebarMenu>
                      <li zenSidebarMenuItem>
                        <button zenSidebarMenuButton active>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                          <span>Dashboard</span>
                        </button>
                      </li>
                      <li zenSidebarMenuItem>
                        <zen-sidebar-menu-sub label="Reports">
                          <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
                          <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#sales">Sales</a></li>
                          <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#forecast">Forecast</a></li>
                        </zen-sidebar-menu-sub>
                      </li>
                      <li zenSidebarMenuItem>
                        <button zenSidebarMenuButton>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /></svg>
                          <span>Team</span>
                        </button>
                      </li>
                    </ul>
                  </zen-sidebar-group>
                </zen-sidebar-content>
              </aside>
              <div style="flex: 1; padding: 16px">Page content…</div>
            </div>
          </zen-sidebar-provider>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. A text-only menu that hides when collapsed</h2>
        <zen-code-example
          title='collapseMode="hidden", with counts on the groups'
          description="A menu with no icons has nothing to show on a rail, so collapsing hides it entirely, and a hidden sidebar is inert. Its toggle lives outside it, in the page's header. SidebarMenuSub's badge puts a count at the row's end."
          [code]="code.hidden"
        >
          <zen-sidebar-provider collapseMode="hidden">
            <div data-testid="hidden-frame" [style]="frame">
              <aside zenSidebar>
                <zen-sidebar-header>
                  <span zenSidebarHeaderLabel>Algorisys One</span>
                </zen-sidebar-header>
                <zen-sidebar-content>
                  <ul zenSidebarMenu>
                    <li zenSidebarMenuItem>
                      <zen-sidebar-menu-sub label="Accounts" [badge]="29" defaultOpen>
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#journal-entry">Journal Entry</a></li>
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#payment-entry">Payment Entry</a></li>
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#sales-invoice">Sales Invoice</a></li>
                      </zen-sidebar-menu-sub>
                    </li>
                    <li zenSidebarMenuItem>
                      <zen-sidebar-menu-sub label="Stock" [badge]="18">
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#stock-entry">Stock Entry</a></li>
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#delivery-note">Delivery Note</a></li>
                      </zen-sidebar-menu-sub>
                    </li>
                    <li zenSidebarMenuItem>
                      <zen-sidebar-menu-sub label="Buying" [badge]="12">
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#purchase-order">Purchase Order</a></li>
                        <li zenSidebarMenuSubItem><a zenSidebarMenuSubButton href="#purchase-receipt">Purchase Receipt</a></li>
                      </zen-sidebar-menu-sub>
                    </li>
                  </ul>
                </zen-sidebar-content>
              </aside>
              <div style="flex: 1; padding: 16px">
                <button zenSidebarTrigger></button>
                <p class="zen-mt-2 zen-text-sm zen-text-zen-muted-fg">Page content…</p>
              </div>
            </div>
          </zen-sidebar-provider>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. On a narrow screen, over the content</h2>
        <zen-code-example
          title="[overlay]=&quot;{ below: 900 }&quot;"
          description="This frame is 600px wide, under the 900px breakpoint, so the sidebar starts closed and opens over the page instead of beside it. It takes focus when it opens; Esc, a click outside it or following one of its links closes it. Widen past 900px and it sits beside the content again. The width is the sidebar's container's, not the window's."
          [code]="code.overlay"
        >
          <zen-sidebar-provider [overlay]="{ below: 900 }">
            <div
              data-testid="overlay-frame"
              style="display: flex; height: 320px; width: 600px; max-width: 100%; border: 1px solid var(--zen-color-border); border-radius: 8px; overflow: hidden"
            >
              <aside zenSidebar>
                <zen-sidebar-header>
                  <span zenSidebarHeaderLabel>Acme</span>
                </zen-sidebar-header>
                <zen-sidebar-content>
                  <ul zenSidebarMenu>
                    <li zenSidebarMenuItem>
                      <a zenSidebarMenuButton href="#home" active>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                        <span>Home</span>
                      </a>
                    </li>
                    <li zenSidebarMenuItem>
                      <a zenSidebarMenuButton href="#team">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /></svg>
                        <span>Team</span>
                        <span zenSidebarMenuBadge>4</span>
                      </a>
                    </li>
                  </ul>
                </zen-sidebar-content>
              </aside>
              <div style="flex: 1; padding: 16px">
                <button zenSidebarTrigger></button>
                <p class="zen-mt-2 zen-text-sm zen-text-zen-muted-fg">Page content…</p>
              </div>
            </div>
          </zen-sidebar-provider>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Groups the app controls</h2>
        <zen-code-example
          title="[open] + (openChange) on SidebarMenuSub"
          description="An ERP keeps its groups' open state, so the group the current page lives in is open. Collapse to the rail and expand again: the rail's flyout is the row's own state, so the app's groups are never closed for it — (openChange) reports only what the user did."
          [code]="code.controlled"
        >
          <zen-demo-sidebar-controlled-groups />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Headings in a group, and the current-row mark</h2>
        <zen-code-example
          title="SidebarMenuSubLabel, and the guide tokens"
          description="SidebarMenuSubLabel heads a run of rows: not focusable, and kept out of the list's item count. The guide line is --zen-sidebar-guide (colour) and --zen-sidebar-guide-width; --zen-sidebar-guide-current puts a mark on it beside the active row. The mark is transparent unless you set it — this panel sets it to the primary colour. To style the whole group that holds the current page, [data-sidebar=menu-sub]:has([data-active]) selects its list."
          [code]="code.headed"
        >
          <zen-demo-sidebar-headed-groups />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Names on the rail</h2>
        <zen-code-example
          title="tooltip on SidebarMenuButton and SidebarMenuSub"
          description="On the icon rail a row's label is faded out, so a sighted user has to guess what each icon is. Give a row a tooltip and it names itself on hover and focus, only while the sidebar is a rail. Expanded, the label is there and the tooltip is not. This sidebar starts on the rail."
          [code]="code.railNames"
        >
          <zen-sidebar-provider defaultCollapsed>
            <div [style]="frame">
              <aside zenSidebar>
                <zen-sidebar-header>
                  <button zenSidebarTrigger></button>
                  <strong>Acme</strong>
                </zen-sidebar-header>
                <zen-sidebar-content>
                  <zen-sidebar-group>
                    <zen-sidebar-group-label>Main</zen-sidebar-group-label>
                    <ul zenSidebarMenu>
                      <li zenSidebarMenuItem>
                        <button zenSidebarMenuButton active tooltip="Dashboard">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                          <span>Dashboard</span>
                        </button>
                      </li>
                      <li zenSidebarMenuItem>
                        <zen-sidebar-menu-sub label="Reports" tooltip="Reports">
                          <svg icon width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
                          </svg>
                          <li zenSidebarMenuSubItem>
                            <a zenSidebarMenuSubButton href="#sales">Sales</a>
                          </li>
                        </zen-sidebar-menu-sub>
                      </li>
                      <li zenSidebarMenuItem>
                        <button zenSidebarMenuButton tooltip="Team">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /></svg>
                          <span>Team</span>
                        </button>
                      </li>
                    </ul>
                  </zen-sidebar-group>
                </zen-sidebar-content>
              </aside>
              <div style="flex: 1; padding: 16px">Page content…</div>
            </div>
          </zen-sidebar-provider>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SidebarDemo {
  protected readonly code = CODE;
  protected readonly frame = FRAME;

  protected stayOnPage(e: MouseEvent): void {
    if ((e.target as Element).closest?.('a[href^="#"]')) e.preventDefault();
  }
}

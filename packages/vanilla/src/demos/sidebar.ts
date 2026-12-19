import {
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
  type SidebarContextValue,
  type SidebarProviderProps,
} from "../components/sidebar/sidebar";
import { DemoPage } from "./demo-helpers";

/**
 * Sidebar demo. Mirrors the React NewSidebarDemo — the collapsible rail, and the
 * nested items whose children re-host into a flyout when the rail collapses —
 * adapted to the vanilla parts, which take the collapse context explicitly as
 * `sidebar` instead of reading React context.
 */

const svg = (markup: string): SVGElement => {
  const t = document.createElement("template");
  t.innerHTML = markup;
  return t.content.firstChild as SVGElement;
};

const HomeIcon = () =>
  svg(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  );
const UsersIcon = () =>
  svg(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>`,
  );
const ChartIcon = () =>
  svg(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  );
const CogIcon = () =>
  svg(
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  );

const span = (text: string): HTMLSpanElement => {
  const s = document.createElement("span");
  s.textContent = text;
  return s;
};

const brand = (text: string): HTMLElement => {
  const s = document.createElement("strong");
  s.textContent = text;
  return s;
};

/** The bordered flex row the demo lays the rail and its page content into. */
const frame = (
  build: (ctx: SidebarContextValue) => HTMLElement,
  options: Pick<SidebarProviderProps, "defaultCollapsed"> = {},
): HTMLElement => {
  const provider = SidebarProvider({
    ...options,
    children: (ctx) => {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.height = "320px";
      row.style.width = "100%";
      row.style.border = "1px solid var(--zen-color-border)";
      row.style.borderRadius = "8px";
      row.style.overflow = "hidden";

      const page = document.createElement("div");
      page.style.flex = "1";
      page.style.padding = "16px";
      page.textContent = "Page content…";

      row.append(build(ctx), page);
      return row;
    },
  });
  return provider.el;
};

/**
 * Sections 3 and 4: the toggle lives in the page, outside the sidebar (a hidden
 * sidebar, or a closed overlay, has nothing to click on).
 */
const pageFrame = (
  testId: string,
  options: Pick<SidebarProviderProps, "collapseMode" | "overlay">,
  width: string,
  build: (ctx: SidebarContextValue) => HTMLElement,
): HTMLElement => {
  const provider = SidebarProvider({
    ...options,
    children: (ctx) => {
      const row = document.createElement("div");
      row.dataset.testid = testId;
      row.style.display = "flex";
      row.style.height = "320px";
      row.style.width = width;
      row.style.maxWidth = "100%";
      row.style.border = "1px solid var(--zen-color-border)";
      row.style.borderRadius = "8px";
      row.style.overflow = "hidden";

      const page = document.createElement("div");
      page.style.flex = "1";
      page.style.padding = "16px";
      const p = document.createElement("p");
      p.className = "zen-mt-2 zen-text-sm zen-text-zen-muted-fg";
      p.textContent = "Page content…";
      page.append(SidebarTrigger({ sidebar: ctx }).el, p);

      row.append(build(ctx), page);
      return row;
    },
  });
  return provider.el;
};

const subLink = (href: string, text: string) =>
  SidebarMenuSubItem({ children: SidebarMenuSubButton({ as: "a", href, children: text }) });

export default function SidebarDemo(): HTMLElement {
  return DemoPage({
    title: "Sidebar",
    description:
      "Collapsible navigation shell. SidebarProvider holds the open/collapsed state; the parts compose header / scrollable content / grouped menu / footer. Collapsing shrinks the rail to an icon-only strip. React reads the state from context; with no framework, SidebarProvider hands a context object to each part as `sidebar`.",
    sections: [
      {
        title: "1. Collapsible rail (click the toggle)",
        codeTitle: "SidebarProvider + Sidebar + SidebarTrigger",
        codeDescription:
          "The provider owns the collapse state and hands each part a `sidebar` context. Click the hamburger to collapse the rail to a 64px icon strip.",
        code: `const shell = SidebarProvider({
  children: (ctx) => {
    const layout = document.createElement("div");
    layout.style.display = "flex";
    layout.style.height = "320px";
    layout.append(
      Sidebar({ sidebar: ctx, children: [
        SidebarHeader({ sidebar: ctx, children: [SidebarTrigger({ sidebar: ctx }), brand("Acme")] }),
        SidebarContent({ children: SidebarGroup({ children: [
          SidebarGroupLabel({ sidebar: ctx, children: "Main" }),
          SidebarMenu({ children: [
            SidebarMenuItem({ children:
              SidebarMenuButton({ sidebar: ctx, active: true,
                children: [HomeIcon(), span("Dashboard")] }) }),
            SidebarMenuItem({ children:
              SidebarMenuButton({ sidebar: ctx,
                children: [UsersIcon(), span("Team")] }) }),
          ] }),
        ] }) }),
        SidebarFooter({ children:
          SidebarMenuButton({ sidebar: ctx,
            children: [CogIcon(), span("Settings")] }) }),
      ] }).el,
      pageContent,
    );
    return layout;
  },
});
document.body.append(shell.el);`,
        render: () =>
          frame((ctx) =>
            Sidebar({
              sidebar: ctx,
              children: [
                SidebarHeader({ sidebar: ctx, children: [SidebarTrigger({ sidebar: ctx }), brand("Acme")] }),
                SidebarContent({
                  children: SidebarGroup({
                    children: [
                      SidebarGroupLabel({ sidebar: ctx, children: "Main" }),
                      SidebarMenu({
                        children: [
                          SidebarMenuItem({
                            children: SidebarMenuButton({
                              sidebar: ctx,
                              active: true,
                              children: [HomeIcon(), span("Dashboard")],
                            }),
                          }),
                          SidebarMenuItem({
                            children: SidebarMenuButton({
                              sidebar: ctx,
                              children: [UsersIcon(), span("Team")],
                            }),
                          }),
                        ],
                      }),
                    ],
                  }),
                }),
                SidebarFooter({
                  children: SidebarMenuButton({
                    sidebar: ctx,
                    children: [CogIcon(), span("Settings")],
                  }),
                }),
              ],
            }).el,
          ),
      },
      {
        title: "2. Nested items, and the collapsed flyout",
        codeTitle: "SidebarMenuSub / SidebarMenuSubItem / SidebarMenuSubButton",
        codeDescription:
          "SidebarMenuSub owns the nested list. Expanded, it discloses inline with a chevron. Collapse the rail and the same children re-host into a flyout anchored to the icon, because a 48px rail has nowhere to put them. Write the tree once; both modes work.",
        code: `SidebarMenu({ children: [
  SidebarMenuItem({ children:
    SidebarMenuButton({ sidebar: ctx, active: true,
      children: [HomeIcon(), span("Dashboard")] }) }),
  SidebarMenuItem({ children:
    SidebarMenuSub({ sidebar: ctx, label: "Reports", icon: ChartIcon(), children: [
      SidebarMenuSubItem({ children:
        SidebarMenuSubButton({ as: "a", href: "#sales", active: true, children: "Sales" }) }),
      SidebarMenuSubItem({ children:
        SidebarMenuSubButton({ as: "a", href: "#forecast", children: "Forecast" }) }),
    ] }) }),
  SidebarMenuItem({ children:
    SidebarMenuButton({ sidebar: ctx,
      children: [UsersIcon(), span("Team")] }) }),
] })`,
        render: () =>
          frame((ctx) =>
            Sidebar({
              sidebar: ctx,
              children: [
                SidebarHeader({ sidebar: ctx, children: [SidebarTrigger({ sidebar: ctx }), brand("Acme")] }),
                SidebarContent({
                  children: SidebarGroup({
                    children: [
                      SidebarGroupLabel({ sidebar: ctx, children: "Main" }),
                      SidebarMenu({
                        children: [
                          SidebarMenuItem({
                            children: SidebarMenuButton({
                              sidebar: ctx,
                              active: true,
                              children: [HomeIcon(), span("Dashboard")],
                            }),
                          }),
                          SidebarMenuItem({
                            children: SidebarMenuSub({
                              sidebar: ctx,
                              label: "Reports",
                              icon: ChartIcon(),
                              children: [
                                SidebarMenuSubItem({
                                  children: SidebarMenuSubButton({
                                    as: "a",
                                    href: "#sales",
                                    active: true,
                                    children: "Sales",
                                  }),
                                }),
                                SidebarMenuSubItem({
                                  children: SidebarMenuSubButton({
                                    as: "a",
                                    href: "#forecast",
                                    children: "Forecast",
                                  }),
                                }),
                              ],
                            }),
                          }),
                          SidebarMenuItem({
                            children: SidebarMenuButton({
                              sidebar: ctx,
                              children: [UsersIcon(), span("Team")],
                            }),
                          }),
                        ],
                      }),
                    ],
                  }),
                }),
              ],
            }).el,
          ),
      },
      {
        title: "3. A text-only menu that hides when collapsed",
        codeTitle: 'collapseMode: "hidden", with counts on the groups',
        codeDescription:
          "A menu with no icons has nothing to show on a rail, so collapsing hides it entirely, and a hidden sidebar is inert. Its toggle lives outside it, in the page's header. SidebarMenuSub's badge puts a count at the row's end.",
        code: `SidebarProvider({
  collapseMode: "hidden",
  children: (ctx) => row(
    Sidebar({ sidebar: ctx, children: [
      SidebarHeader({ sidebar: ctx, children:
        SidebarHeaderLabel({ sidebar: ctx, children: "Algorisys One" }) }),
      SidebarContent({ children: SidebarMenu({ children: [
        SidebarMenuItem({ children:
          SidebarMenuSub({ sidebar: ctx, label: "Accounts", badge: 29, defaultOpen: true, children: [
            SidebarMenuSubItem({ children:
              SidebarMenuSubButton({ as: "a", href: "#journal-entry", children: "Journal Entry" }) }),
            …
          ] }) }),
      ] }) }),
    ] }),
    main(SidebarTrigger({ sidebar: ctx }), …),
  ),
})`,
        render: () =>
          pageFrame("hidden-frame", { collapseMode: "hidden" }, "100%", (ctx) =>
            Sidebar({
              sidebar: ctx,
              children: [
                SidebarHeader({
                  sidebar: ctx,
                  children: SidebarHeaderLabel({ sidebar: ctx, children: "Algorisys One" }),
                }),
                SidebarContent({
                  children: SidebarMenu({
                    children: [
                      SidebarMenuItem({
                        children: SidebarMenuSub({
                          sidebar: ctx,
                          label: "Accounts",
                          badge: 29,
                          defaultOpen: true,
                          children: [
                            subLink("#journal-entry", "Journal Entry"),
                            subLink("#payment-entry", "Payment Entry"),
                            subLink("#sales-invoice", "Sales Invoice"),
                          ],
                        }),
                      }),
                      SidebarMenuItem({
                        children: SidebarMenuSub({
                          sidebar: ctx,
                          label: "Stock",
                          badge: 18,
                          children: [
                            subLink("#stock-entry", "Stock Entry"),
                            subLink("#delivery-note", "Delivery Note"),
                          ],
                        }),
                      }),
                      SidebarMenuItem({
                        children: SidebarMenuSub({
                          sidebar: ctx,
                          label: "Buying",
                          badge: 12,
                          children: [
                            subLink("#purchase-order", "Purchase Order"),
                            subLink("#purchase-receipt", "Purchase Receipt"),
                          ],
                        }),
                      }),
                    ],
                  }),
                }),
              ],
            }).el,
          ),
      },
      {
        title: "4. On a narrow screen, over the content",
        codeTitle: "overlay: { below: 900 }",
        codeDescription:
          "This frame is 600px wide, under the 900px breakpoint, so the sidebar starts closed and opens over the page instead of beside it. It takes focus when it opens; Esc, a click outside it or following one of its links closes it. Widen past 900px and it sits beside the content again. The width is the sidebar's container's, not the window's.",
        code: `SidebarProvider({
  overlay: { below: 900 },
  children: (ctx) => row(
    Sidebar({ sidebar: ctx, children: … }),
    main(SidebarTrigger({ sidebar: ctx }), …),
  ),
})`,
        render: () =>
          pageFrame("overlay-frame", { overlay: { below: 900 } }, "600px", (ctx) =>
            Sidebar({
              sidebar: ctx,
              children: [
                SidebarHeader({
                  sidebar: ctx,
                  children: SidebarHeaderLabel({ sidebar: ctx, children: "Acme" }),
                }),
                SidebarContent({
                  children: SidebarMenu({
                    children: [
                      SidebarMenuItem({
                        children: SidebarMenuButton({
                          sidebar: ctx,
                          as: "a",
                          href: "#home",
                          active: true,
                          children: [HomeIcon(), span("Home")],
                        }),
                      }),
                      SidebarMenuItem({
                        children: SidebarMenuButton({
                          sidebar: ctx,
                          as: "a",
                          href: "#team",
                          children: [UsersIcon(), span("Team"), SidebarMenuBadge({ children: "4" })],
                        }),
                      }),
                    ],
                  }),
                }),
              ],
            }).el,
          ),
      },
      {
        title: "5. Groups the app controls",
        description:
          "An ERP keeps its groups' open state, so the group the current page lives in is open. Collapse to the rail and expand again: the rail's flyout is the row's own state, so the app's groups are never closed for it — onOpenChange reports only what the user did.",
        codeTitle: "open + onOpenChange on SidebarMenuSub, pushed back with update()",
        code: `const stock = SidebarMenuSub({ sidebar: ctx, label: "Stock", open: state.Stock,
  onOpenChange: (v) => { state.Stock = v; stock.update({ open: v }); },
  children: [...] });`,
        render: () => {
          const state: Record<string, boolean> = { Stock: true };
          const log: string[] = [];
          const logEl = document.createElement("p");
          logEl.className = "zen-m-0 zen-text-sm";
          logEl.dataset.testid = "controlled-log";
          const paintLog = () => (logEl.textContent = `onOpenChange: ${log.length ? log.join(", ") : "none yet"}`);
          paintLog();
          const groups = [
            { name: "Selling", items: ["Quotations", "Sales orders"] },
            { name: "Stock", items: ["Items", "Stock entries"] },
            { name: "Buying", items: ["Suppliers", "Purchase orders"] },
          ];
          const shell = frame((ctx) =>
            Sidebar({
              sidebar: ctx,
              children: [
                SidebarHeader({ sidebar: ctx, children: [SidebarTrigger({ sidebar: ctx }), brand("ERP")] }),
                SidebarContent({
                  children: SidebarMenu({
                    children: groups.map((g) => {
                      const sub = SidebarMenuSub({
                        sidebar: ctx,
                        label: g.name,
                        icon: ChartIcon(),
                        open: state[g.name] ?? false,
                        onOpenChange: (v) => {
                          state[g.name] = v;
                          log.push(`${g.name}: ${v ? "open" : "close"}`);
                          paintLog();
                          sub.update({ open: v });
                        },
                        children: g.items.map((item) =>
                          SidebarMenuSubItem({ children: SidebarMenuSubButton({ as: "a", href: `#${item}`, children: item }) }),
                        ),
                      });
                      return SidebarMenuItem({ children: sub });
                    }),
                  }),
                }),
              ],
            }).el,
          );
          const wrap = document.createElement("div");
          wrap.className = "zen-flex zen-w-full zen-flex-col zen-gap-2";
          wrap.dataset.testid = "controlled";
          wrap.append(shell, logEl);
          return wrap;
        },
      },
      {
        title: "6. Headings in a group, and the current-row mark",
        description:
          "SidebarMenuSubLabel heads a run of rows: not focusable, and kept out of the list's item count. The guide line is --zen-sidebar-guide (colour) and --zen-sidebar-guide-width; --zen-sidebar-guide-current puts a mark on it beside the active row. The mark is transparent unless you set it — this panel sets it to the primary colour. To style the whole group that holds the current page, [data-sidebar=menu-sub]:has([data-active]) selects its list.",
        codeTitle: "SidebarMenuSubLabel, and the guide tokens",
        code: `SidebarMenuSub({ sidebar: ctx, label: "Selling", defaultOpen: true, children: [
  SidebarMenuSubLabel({ children: "Transactions" }),
  SidebarMenuSubItem({ children: SidebarMenuSubButton({ as: "a", href: "/orders", active: true, children: "Sales orders" }) }),
] });

/* CSS */
:root {
  --zen-sidebar-guide-current: var(--zen-color-primary); /* off (transparent) by default */
  --zen-sidebar-guide: var(--zen-color-border);
  --zen-sidebar-guide-width: 1px;
}`,
        render: () => {
          const sections = [
            { heading: "Transactions", items: ["Quotations", "Sales orders", "Invoices"] },
            { heading: "Pricing", items: ["Price lists", "Discount rules"] },
          ];
          let current = "Sales orders";
          const buttons = new Map<string, ReturnType<typeof SidebarMenuSubButton>>();
          const currentEl = document.createElement("div");
          currentEl.dataset.testid = "headed-current";
          const pick = (item: string) => {
            current = item;
            for (const [name, b] of buttons) {
              b.update({ active: name === current, "aria-current": name === current ? "page" : undefined });
            }
            currentEl.textContent = current;
          };
          const shell = frame((ctx) =>
            Sidebar({
              sidebar: ctx,
              children: [
                SidebarHeader({ sidebar: ctx, children: [SidebarTrigger({ sidebar: ctx }), brand("ERP")] }),
                SidebarContent({
                  children: SidebarMenu({
                    children: SidebarMenuItem({
                      children: SidebarMenuSub({
                        sidebar: ctx,
                        label: "Selling",
                        icon: ChartIcon(),
                        defaultOpen: true,
                        children: sections.flatMap((sec) => [
                          SidebarMenuSubLabel({ children: sec.heading }),
                          ...sec.items.map((item) => {
                            const b = SidebarMenuSubButton({
                              as: "a",
                              href: `#${item}`,
                              children: item,
                              onClick: (e: Event) => {
                                e.preventDefault();
                                pick(item);
                              },
                            });
                            buttons.set(item, b);
                            return SidebarMenuSubItem({ children: b });
                          }),
                        ]),
                      }),
                    }),
                  }),
                }),
              ],
            }).el,
          );
          // The mark is off by default; this panel turns it on.
          shell.style.setProperty("--zen-sidebar-guide-current", "var(--zen-color-primary)");
          shell.querySelector<HTMLElement>("div[style*='height: 320px']")?.style.setProperty("height", "384px");
          pick(current);
          const page = shell.querySelector<HTMLElement>("div[style*='flex: 1']");
          page?.replaceChildren(currentEl);
          const wrap = document.createElement("div");
          wrap.className = "zen-flex zen-w-full zen-flex-col zen-gap-2";
          wrap.dataset.testid = "headed";
          wrap.append(shell);
          return wrap;
        },
      },
      {
        title: "7. Names on the rail",
        codeTitle: "tooltip on SidebarMenuButton and SidebarMenuSub",
        codeDescription:
          "On the icon rail a row's label is faded out, so a sighted user has to guess what each icon is. Give a row a tooltip and it names itself on hover and focus, only while the sidebar is a rail. Expanded, the label is there and the tooltip is not. This sidebar starts on the rail.",
        code: `SidebarProvider({ defaultCollapsed: true, children: (ctx) => … });

SidebarMenuButton({ sidebar: ctx, tooltip: "Dashboard",
  children: [HomeIcon(), span("Dashboard")] });
SidebarMenuSub({ sidebar: ctx, label: "Reports", icon: ChartIcon(), tooltip: "Reports",
  children: [/* … */] });`,
        render: () =>
          frame(
            (ctx) =>
              Sidebar({
                sidebar: ctx,
                children: [
                  SidebarHeader({ sidebar: ctx, children: [SidebarTrigger({ sidebar: ctx }), brand("Acme")] }),
                  SidebarContent({
                    children: SidebarGroup({
                      children: [
                        SidebarGroupLabel({ sidebar: ctx, children: "Main" }),
                        SidebarMenu({
                          children: [
                            SidebarMenuItem({
                              children: SidebarMenuButton({
                                sidebar: ctx,
                                active: true,
                                tooltip: "Dashboard",
                                children: [HomeIcon(), span("Dashboard")],
                              }),
                            }),
                            SidebarMenuItem({
                              children: SidebarMenuSub({
                                sidebar: ctx,
                                label: "Reports",
                                icon: ChartIcon(),
                                tooltip: "Reports",
                                children: subLink("#sales", "Sales"),
                              }),
                            }),
                            SidebarMenuItem({
                              children: SidebarMenuButton({
                                sidebar: ctx,
                                tooltip: "Team",
                                children: [UsersIcon(), span("Team")],
                              }),
                            }),
                          ],
                        }),
                      ],
                    }),
                  }),
                ],
              }).el,
            { defaultCollapsed: true },
          ),
      },
    ],
  });
}

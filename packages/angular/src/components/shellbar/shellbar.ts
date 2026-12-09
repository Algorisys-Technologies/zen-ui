import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnInit,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { Icon, type IconName } from "../icon/icon";
import { Input } from "../input/input";
import { Avatar, AvatarFallback, AvatarImage } from "../avatar/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu/dropdown-menu";
import { MENU_LAYER_HOST } from "../menu/menu";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { isListened } from "../../lib/listened";

/** Below this container width the search field collapses to an icon. */
const SEARCH_COLLAPSE_WIDTH = 640;
/** zen-gap-2 between the bar's parts. */
const GAP = 8;

export interface ShellBarMenuItem {
  id: string;
  label: string;
  icon?: IconName;
  onSelect?: () => void;
  disabled?: boolean;
  /** Renders a divider before this entry. */
  separatorBefore?: boolean;
}

export interface ShellBarItem {
  id: string;
  /** Icon-only on the bar, so this is the accessible name AND the menu label. */
  label: string;
  icon: IconName;
  onSelect?: () => void;
  disabled?: boolean;
  /** `never` pins the item to the bar; anything else collapses when needed. */
  overflow?: "never" | "auto";
}

export interface ShellBarProfile {
  /** Accessible name of the trigger, and the menu's heading. */
  name: string;
  image?: string;
  /** Falls back to initials derived from `name`. */
  initials?: string;
  menuItems?: ShellBarMenuItem[];
  /**
   * The menu's own body, in place of `menuItems`: a template of DropdownMenu
   * parts — labels, radio groups, checkbox items — for a menu that holds
   * settings as well as actions. Rendered under the name heading, inside the
   * profile menu (React's `menu: () => ReactNode`).
   */
  menu?: TemplateRef<unknown>;
  onClick?: () => void;
}

/** What the `search` template is given: `let-bar` → `bar.compact`. */
export interface ShellBarSearchContext {
  $implicit: { readonly compact: boolean };
  compact: boolean;
}

/** "Rajesh Pillai" -> "RP". Two words at most; that is what fits in an avatar. */
const initialsFrom = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/**
 * ShellBar — the Angular port of React's global application header: logo,
 * product title, search, custom action icons, notifications, profile.
 *
 *   <zen-shell-bar primaryTitle="Purchase Orders" secondaryTitle="Northwind" searchable
 *     [items]="items" [notificationCount]="3" [profile]="profile" (search)="find($event)">
 *     <app-logo logo />
 *   </zen-shell-bar>
 *
 * Two things collapse as the bar narrows, independently, as in React:
 *  - `items` overflow into a ••• menu, measured from a hidden row holding every
 *    item (measuring the visible row would be circular — see Toolbar);
 *  - the search field becomes a magnifier below 640px of container width,
 *    which expands into a full-width overlay (Escape closes it and returns
 *    focus to the magnifier). Keyed off the width alone, so it cannot feed back
 *    into the item measurement.
 *
 * Angular shape: React's `logo` is the `[logo]` slot and `children` the
 * default slot (after the titles). React's `search` (a node, or a function of
 * `{ compact }`) is a `TemplateRef` input given `{ compact }` as `$implicit`.
 * React's `onSearch` / `onNotificationsClick` / `onLogoClick` are outputs; as in
 * React, listening to `(notificationsClick)` draws the bell and listening to
 * `(logoClick)` makes the logo a button. The root is a real `<header>` (host
 * `display: contents`), so `class` and `aria-label` land on it as React's do.
 */
@Component({
  selector: "zen-shell-bar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    Button,
    Icon,
    Input,
    Avatar,
    AvatarImage,
    AvatarFallback,
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
  ],
  host: { style: "display: contents", "[attr.class]": "null", "[attr.aria-label]": "null" },
  template: `
    <ng-template #itemButton let-item>
      <button
        zenButton
        variant="ghost"
        color="neutral"
        size="sm"
        shape="square"
        [attr.aria-label]="item.label"
        [disabled]="!!item.disabled"
        (click)="item.onSelect?.()"
      >
        <svg zenIcon [name]="item.icon" [size]="16"></svg>
      </button>
    </ng-template>


    <ng-template #titles>
      <span class="zen-flex zen-min-w-0 zen-flex-col zen-items-start zen-leading-tight">
        @if (primaryTitle()) {
          <span class="zen-truncate zen-text-sm zen-font-semibold zen-text-zen-foreground">{{ primaryTitle() }}</span>
        }
        @if (secondaryTitle()) {
          <span class="zen-truncate zen-text-xs zen-text-zen-muted-fg">{{ secondaryTitle() }}</span>
        }
      </span>
    </ng-template>

    <ng-template #logoSlot><ng-content select="[logo]" /></ng-template>

    <ng-template #avatar let-p>
      <zen-avatar size="sm">
        @if (p.image) {
          <img zenAvatarImage [src]="p.image" alt="" />
        }
        <zen-avatar-fallback>{{ p.initials ?? initials(p.name) }}</zen-avatar-fallback>
      </zen-avatar>
    </ng-template>

    <header [class]="classes()" [attr.aria-label]="ariaLabel() ?? primaryTitle() ?? loc.t('shellbar.applicationHeader')">
      <div #container class="zen-relative zen-flex zen-h-14 zen-w-full zen-items-center zen-gap-2 zen-overflow-hidden">
        <!-- branding -->
        <div #branding class="zen-flex zen-min-w-0 zen-shrink-0 zen-items-center zen-gap-2">
          @if (logoIsButton()) {
            <button zenButton variant="ghost" color="neutral" size="sm" shape="square" [attr.aria-label]="loc.t('shellbar.home')" (click)="logoClick.emit()">
              <ng-container [ngTemplateOutlet]="logoSlot" />
            </button>
          } @else {
            <span class="zen-flex zen-shrink-0 zen-items-center empty:zen-hidden"><ng-container [ngTemplateOutlet]="logoSlot" /></span>
          }

          @if (menuItems()?.length) {
            <zen-dropdown-menu>
              <button zenButton zenDropdownMenuTrigger variant="ghost" color="neutral" size="sm" class="zen-min-w-0 zen-px-2">
                <ng-container [ngTemplateOutlet]="titles" />
                <svg zenIcon iconRight name="chevron-down" [size]="14"></svg>
              </button>
              <ng-template zenDropdownMenuContent align="start">
                @for (m of menuItems(); track m.id) {
                  @if (m.separatorBefore) {
                    <zen-dropdown-menu-separator />
                  }
                  <zen-dropdown-menu-item [disabled]="!!m.disabled" (select)="m.onSelect?.()">
                    @if (m.icon) {
                      <svg zenIcon [name]="m.icon" [size]="14" class="zen-mr-2"></svg>
                    }
                    {{ m.label }}
                  </zen-dropdown-menu-item>
                }
              </ng-template>
            </zen-dropdown-menu>
          } @else {
            <ng-container [ngTemplateOutlet]="titles" />
          }

          <ng-content />
        </div>

        <!-- items + fixed trailing -->
        <div class="zen-ml-auto zen-flex zen-shrink-0 zen-items-center zen-gap-2">
          <div class="zen-flex zen-items-center zen-gap-2">
            @for (item of pinned(); track item.id) {
              <ng-container [ngTemplateOutlet]="itemButton" [ngTemplateOutletContext]="{ $implicit: item }" />
            }
            @for (item of shown(); track item.id) {
              <ng-container [ngTemplateOutlet]="itemButton" [ngTemplateOutletContext]="{ $implicit: item }" />
            }
            @if (hidden().length > 0) {
              <div #overflow>
                <zen-dropdown-menu>
                  <button zenButton zenDropdownMenuTrigger variant="ghost" color="neutral" size="sm" shape="square" [attr.aria-label]="overflowText()">
                    <svg zenIcon name="more" [size]="16"></svg>
                  </button>
                  <ng-template zenDropdownMenuContent align="end">
                    @for (item of hidden(); track item.id) {
                      <zen-dropdown-menu-item [disabled]="!!item.disabled" (select)="item.onSelect?.()">
                        <svg zenIcon [name]="item.icon" [size]="14" class="zen-mr-2"></svg>
                        {{ item.label }}
                      </zen-dropdown-menu-item>
                    }
                  </ng-template>
                </zen-dropdown-menu>
              </div>
            }
          </div>

          <div #fixed class="zen-flex zen-shrink-0 zen-items-center zen-gap-2">
            @if (search(); as tpl) {
              <div class="zen-flex zen-min-w-0 zen-items-center" data-shellbar-search="">
                <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="searchContext()" />
              </div>
            } @else if (searchable()) {
              @if (searchCollapsed()) {
                <button
                  #searchTrigger
                  zenButton
                  variant="ghost"
                  color="neutral"
                  size="sm"
                  shape="square"
                  [attr.aria-label]="placeholderText()"
                  [attr.aria-expanded]="searchOpen()"
                  (click)="toggleSearch()"
                >
                  <svg zenIcon name="search" [size]="16"></svg>
                </button>
              } @else {
                <form role="search" class="zen-relative zen-flex zen-items-center" (submit)="submitSearch($event)">
                  <label [attr.for]="searchId" class="zen-sr-only">{{ placeholderText() }}</label>
                  <svg zenIcon name="search" [size]="14" class="zen-pointer-events-none zen-absolute zen-start-2 zen-text-zen-muted-fg"></svg>
                  <input
                    zenInput
                    [id]="searchId"
                    type="search"
                    [value]="searchValue()"
                    [placeholder]="placeholderText()"
                    class="zen-h-8 zen-w-48 zen-pl-7"
                    (input)="onSearchInput($event)"
                    (search)="$event.stopPropagation()"
                  />
                </form>
              }
            }

            @if (showBell()) {
              <span class="zen-relative zen-flex zen-shrink-0">
                <button zenButton variant="ghost" color="neutral" size="sm" shape="square" [attr.aria-label]="bellLabel()" (click)="notificationsClick.emit()">
                  <svg zenIcon name="bell" [size]="16"></svg>
                </button>
                @if (notificationCount()) {
                  <span
                    aria-hidden="true"
                    class="zen-pointer-events-none zen-absolute -zen-end-1 -zen-top-1 zen-flex zen-h-4 zen-min-w-4 zen-items-center zen-justify-center zen-rounded-zen-full zen-bg-zen-error zen-px-1 zen-text-xs zen-font-semibold zen-leading-none zen-text-zen-error-fg"
                    >{{ notificationCount()! > 99 ? "99+" : notificationCount() }}</span
                  >
                }
              </span>
            }

            @if (profile(); as p) {
              @if (p.menu || p.menuItems?.length) {
                <zen-dropdown-menu #profileMenu>
                  <button zenButton zenDropdownMenuTrigger variant="ghost" color="neutral" size="sm" shape="circle" [attr.aria-label]="p.name">
                    <ng-container [ngTemplateOutlet]="avatar" [ngTemplateOutletContext]="{ $implicit: p }" />
                  </button>
                  <ng-template zenDropdownMenuContent align="end">
                    <zen-dropdown-menu-label>{{ p.name }}</zen-dropdown-menu-label>
                    <zen-dropdown-menu-separator />
                    @if (p.menu) {
                      <ng-container [ngTemplateOutlet]="p.menu" [ngTemplateOutletInjector]="profileMenuInjector" />
                    } @else {
                      @for (m of p.menuItems ?? []; track m.id) {
                  @if (m.separatorBefore) {
                    <zen-dropdown-menu-separator />
                  }
                  <zen-dropdown-menu-item [disabled]="!!m.disabled" (select)="m.onSelect?.()">
                    @if (m.icon) {
                      <svg zenIcon [name]="m.icon" [size]="14" class="zen-mr-2"></svg>
                    }
                    {{ m.label }}
                  </zen-dropdown-menu-item>
                }
                    }
                  </ng-template>
                </zen-dropdown-menu>
              } @else {
                <button zenButton variant="ghost" color="neutral" size="sm" shape="circle" [attr.aria-label]="p.name" (click)="p.onClick?.()">
                  <ng-container [ngTemplateOutlet]="avatar" [ngTemplateOutletContext]="{ $implicit: p }" />
                </button>
              }
            }
          </div>
        </div>

        <!-- collapsed search, expanded over the bar -->
        @if (searchable() && !search() && searchCollapsed() && searchOpen()) {
          <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- catches Escape bubbling from the field and button inside; the container itself is not a control -->
          <div
            class="zen-absolute zen-inset-0 zen-z-10 zen-flex zen-items-center zen-gap-2 zen-bg-zen-background"
            (keydown)="overlayKeydown($event)"
          >
            <form role="search" class="zen-relative zen-flex zen-flex-1 zen-items-center" (submit)="submitSearch($event)">
              <label [attr.for]="searchId + '-collapsed'" class="zen-sr-only">{{ placeholderText() }}</label>
              <svg zenIcon name="search" [size]="14" class="zen-pointer-events-none zen-absolute zen-start-2 zen-text-zen-muted-fg"></svg>
              <input
                #collapsedInput
                zenInput
                [id]="searchId + '-collapsed'"
                type="search"
                [value]="searchValue()"
                [placeholder]="placeholderText()"
                class="zen-h-8 zen-w-full zen-pl-7"
                (input)="onSearchInput($event)"
                (search)="$event.stopPropagation()"
              />
            </form>
            <button zenButton variant="ghost" color="neutral" size="sm" shape="square" [attr.aria-label]="loc.t('shellbar.closeSearch')" (click)="closeSearch()">
              <svg zenIcon name="x" [size]="16"></svg>
            </button>
          </div>
        }

        <!-- Hidden measurement row: every item at full width, out of flow.
             visibility: hidden takes it out of the tab order; aria-hidden out of
             the accessibility tree. -->
        <div
          #measure
          aria-hidden="true"
          class="zen-pointer-events-none zen-absolute zen-left-0 zen-top-0 zen-flex zen-gap-2 zen-opacity-0"
          style="visibility: hidden"
        >
          @for (item of allItems(); track item.id) {
            <ng-container [ngTemplateOutlet]="itemButton" [ngTemplateOutletContext]="{ $implicit: item }" />
          }
        </div>
      </div>
    </header>
  `,
})
export class ShellBar implements OnInit {
  readonly primaryTitle = input<string>();
  readonly secondaryTitle = input<string>();
  /** Turns the title into a product-switcher dropdown. */
  readonly menuItems = input<ShellBarMenuItem[]>();
  readonly searchable = input(false, { transform: booleanAttribute });
  /**
   * Your own search control in the bar, in place of the built-in field (a
   * command palette's trigger, say), laid out where the field would be. The
   * template gets `{ compact }` as `$implicit`: true where the built-in field
   * would have shrunk to an icon. Replaces `searchable`'s field.
   *
   *   <ng-template #palette let-bar><app-palette-button [iconOnly]="bar.compact" /></ng-template>
   */
  readonly search = input<TemplateRef<ShellBarSearchContext>>();
  /** Placeholder AND the search field's visually-hidden label. */
  readonly searchPlaceholder = input<string>();
  readonly notificationCount = input<number>();
  readonly profile = input<ShellBarProfile>();
  /** Custom action icons; these overflow into a menu when space runs out. */
  readonly items = input<ShellBarItem[]>();
  readonly overflowLabel = input<string>();
  /** Accessible name — a banner landmark needs one. Defaults to `primaryTitle`. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });

  /**
   * React's `onSearch`: the submitted query. Named `search` as React's prop is;
   * the native `search` event of the field inside is stopped at the field, so
   * only this output reaches a `(search)` listener.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native, @angular-eslint/no-output-rename -- React's API is onSearch, and the `search` input (React's search slot) holds the member name; the native event is stopped inside (see above).
  readonly searchSubmit = output<string>({ alias: "search" });
  /** React's `onNotificationsClick`: listening draws the bell even without a count. */
  readonly notificationsClick = output<void>();
  /** React's `onLogoClick`: listening makes the logo a "Home" button. */
  readonly logoClick = output<void>();

  protected readonly loc = injectLocale();
  protected readonly searchId = uniqueId("zen-shellbar-search");
  protected readonly searchValue = signal("");
  protected readonly searchCollapsed = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly logoIsButton = signal(false);
  private readonly bellListened = signal(false);

  private readonly container = viewChild.required<ElementRef<HTMLElement>>("container");
  private readonly branding = viewChild.required<ElementRef<HTMLElement>>("branding");
  private readonly fixed = viewChild.required<ElementRef<HTMLElement>>("fixed");
  private readonly measureRow = viewChild.required<ElementRef<HTMLElement>>("measure");
  private readonly overflowBox = viewChild<ElementRef<HTMLElement>>("overflow");
  private readonly searchTrigger = viewChild("searchTrigger", { read: ElementRef<HTMLElement> });
  private readonly collapsedInput = viewChild<ElementRef<HTMLInputElement>>("collapsedInput");
  private readonly profileMenu = viewChild("profileMenu", { read: DropdownMenu });
  private readonly injector = inject(Injector);

  /** How many `auto` items fit. Starts at "all", so the first paint is the common case. */
  private readonly visibleCount = signal(Number.POSITIVE_INFINITY);

  protected readonly allItems = computed(() => this.items() ?? []);
  protected readonly pinned = computed(() => this.allItems().filter((i) => i.overflow === "never"));
  private readonly collapsible = computed(() => this.allItems().filter((i) => i.overflow !== "never"));
  protected readonly shown = computed(() => this.collapsible().slice(0, this.visibleCount()));
  protected readonly hidden = computed(() => this.collapsible().slice(this.visibleCount()));

  protected readonly placeholderText = computed(() => this.searchPlaceholder() ?? this.loc.t("shellbar.search"));
  protected readonly overflowText = computed(() => this.overflowLabel() ?? this.loc.t("shellbar.moreActions"));
  protected readonly showBell = computed(() => this.notificationCount() !== undefined || this.bellListened());
  protected readonly bellLabel = computed(() => {
    const n = this.notificationCount();
    return n ? this.loc.t("shellbar.notificationsUnread", { count: n }) : this.loc.t("shellbar.notifications");
  });
  protected readonly searchContext = computed<ShellBarSearchContext>(() => {
    const compact = this.searchCollapsed();
    return { $implicit: { compact }, compact };
  });
  protected readonly classes = computed(() =>
    cn("zen-block zen-w-full zen-border-b zen-border-zen-border zen-bg-zen-background zen-px-3", this.userClass()),
  );
  /** A profile `menu` template is declared in the caller's template, which has no menu above it. */
  protected readonly profileMenuInjector = Injector.create({
    providers: [{ provide: MENU_LAYER_HOST, useFactory: () => this.profileMenu() }],
    parent: inject(Injector),
  });

  constructor() {
    // Re-fit after the items render (the measure row holds the new set) and
    // after the search collapses (the trailing cluster changed width) — React's
    // effect deps. Resizes come from the observer.
    afterRenderEffect({
      read: () => {
        this.allItems();
        this.searchCollapsed();
        untracked(() => this.recompute());
      },
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => this.recompute());
      ro.observe(this.container().nativeElement);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.logoIsButton.set(isListened(this.logoClick));
    this.bellListened.set(isListened(this.notificationsClick));
  }

  protected initials(name: string): string {
    return initialsFrom(name);
  }

  protected onSearchInput(e: Event): void {
    this.searchValue.set((e.target as HTMLInputElement).value);
  }

  protected submitSearch(e: Event): void {
    e.preventDefault();
    this.searchSubmit.emit(this.searchValue());
  }

  protected toggleSearch(): void {
    const open = !this.searchOpen();
    this.searchOpen.set(open);
    if (open) {
      afterNextRender(() => this.collapsedInput()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  /**
   * An overlay you can only dismiss with the mouse is a trap for keyboard
   * users: Escape closes it, and focus returns to the magnifier that opened it.
   */
  protected closeSearch(): void {
    this.searchOpen.set(false);
    queueMicrotask(() => this.searchTrigger()?.nativeElement.focus());
  }

  protected overlayKeydown(e: KeyboardEvent): void {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    this.closeSearch();
  }

  private recompute(): void {
    const container = this.container().nativeElement;
    const width = container.offsetWidth;
    // Purely a function of the container width, so it cannot depend on what fits.
    const collapsed = width < SEARCH_COLLAPSE_WIDTH;
    this.searchCollapsed.set(collapsed);
    // A collapsed-open search that is then widened would leave the overlay up over a visible field.
    if (!collapsed) this.searchOpen.set(false);

    const all = this.allItems();
    const widths = Array.from(this.measureRow().nativeElement.children).map((el) => (el as HTMLElement).offsetWidth);
    const brandingWidth = this.branding().nativeElement.offsetWidth;
    const fixedWidth = this.fixed().nativeElement.offsetWidth;
    const overflowWidth = (this.overflowBox()?.nativeElement.offsetWidth ?? 32) + GAP;
    const pinnedWidth = this.pinned().reduce((sum, i) => sum + (widths[all.indexOf(i)] ?? 0) + GAP, 0);
    const collapsible = this.collapsible();

    let budget = width - brandingWidth - fixedWidth - pinnedWidth - GAP;
    let fit = 0;
    for (const item of collapsible) {
      const w = (widths[all.indexOf(item)] ?? 0) + GAP;
      // Once anything is going to overflow, the trigger needs room too.
      const needsTrigger = fit < collapsible.length - 1;
      if (budget - w < (needsTrigger ? overflowWidth : 0)) break;
      budget -= w;
      fit++;
    }
    this.visibleCount.set(fit);
  }
}

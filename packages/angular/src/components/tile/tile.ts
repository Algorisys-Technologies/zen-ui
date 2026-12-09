import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { Skeleton } from "../skeleton/skeleton";
import { injectLocale } from "../locale/locale";

/**
 * Tile and TileGrid — the Angular port of React's launchpad: the modules, apps
 * or records a person starts their work from, each a tile with a mark, a name
 * and a live line under it.
 *
 *   <zen-tile-grid aria-label="Accounts">
 *     <a zenTile avatar="SI" title="Sales Invoice" subtitle="131 records" routerLink="/sales-invoice"></a>
 *     <button zenTile title="Journal Entry" subtitle="Open" (click)="open()">
 *       <svg zenIcon icon name="book"></svg>
 *     </button>
 *     <button zenTile avatar="AS" title="Asset" locked lockedLabel="Not in your plan" (click)="explain()"></button>
 *   </zen-tile-grid>
 *
 * React picks the element from its props (`href` an `<a>`, `onClick` a
 * `<button>`, neither a `<div>`, `as` a router link). Here the caller picks it,
 * as with Button: `a[zenTile]` takes `href` or `routerLink` itself, and
 * `button[zenTile]` its own `(click)`. `<zen-tile>` is the inert one.
 *
 * TileGrid is one tab stop: the arrows move between tiles (up and down by the
 * columns as they are laid out), Home and End to the ends. Enter and Space are
 * the tile's own.
 */

const ROOT =
  "zen-group zen-flex zen-w-full zen-items-center zen-gap-3 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-p-3 zen-text-start zen-text-zen-foreground zen-no-underline";
const INTERACTIVE =
  "zen-cursor-pointer zen-transition-colors hover:zen-border-zen-primary hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2";

@Component({
  selector: "zen-tile, a[zenTile], button[zenTile]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Skeleton],
  host: {
    "data-tile": "",
    "[class]": "classes()",
    "[attr.type]": "kind === 'button' ? 'button' : null",
    "[attr.disabled]": "kind === 'button' && disabled() ? '' : null",
    // A disabled link is not a link: out of the tab order and named disabled
    // (React renders a disabled <button> there; the caller's <a> stays an <a>).
    "[attr.aria-disabled]": "kind !== 'button' && disabled() ? 'true' : null",
    "[attr.aria-busy]": "loading() ? 'true' : null",
    // `title` is an input; Angular would also write the static attribute to
    // the element, which draws a native tooltip React's Tile does not have.
    "[attr.title]": "null",
    "(click)": "onClick($event)",
  },
  template: `
    <span aria-hidden="true" [class]="markClasses()"
      ><ng-content select="[icon]">{{ initials() }}</ng-content></span
    >
    <span class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col zen-gap-0.5">
      <span [class]="titleClasses()">{{ title() }}</span>
      @if (loading()) {
        <zen-skeleton class="zen-h-3 zen-w-20" />
      } @else if (locked() || subtitle() !== undefined) {
        <span class="zen-truncate zen-text-xs zen-text-zen-muted-fg">{{
          locked() ? (lockedLabel() ?? locale.t("tile.locked")) : subtitle()
        }}</span>
      }
    </span>
    @if (locked()) {
      <svg zenIcon name="lock" [size]="14" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
    }
  `,
})
export class Tile {
  /** The tile's name. */
  readonly title = input.required<string>();
  /** A live line under the name: a count, a status, "Open". */
  readonly subtitle = input<string>();
  /** Up to two letters in the square mark ("SI"). A projected `[icon]` replaces it. */
  readonly avatar = input<string>();
  /** The subtitle is still coming: a skeleton, and the tile is marked busy. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Not available: not focusable, not activated, dimmed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Outside what this user has: muted, with a lock. Still activatable, so the app can say why. */
  readonly locked = input(false, { transform: booleanAttribute });
  /** Read with a locked tile's name, and shown under it. Default "Locked". */
  readonly lockedLabel = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /** Read once: an element cannot change its tag. */
  protected readonly kind: "link" | "button" | "static" =
    this.host.tagName === "A" ? "link" : this.host.tagName === "BUTTON" ? "button" : "static";

  protected readonly initials = computed(() => (this.avatar() ?? "").slice(0, 2).toUpperCase());
  protected readonly classes = computed(() =>
    cn(
      ROOT,
      this.kind !== "static" && !this.disabled() && INTERACTIVE,
      this.disabled() && "zen-cursor-not-allowed zen-opacity-50",
      this.locked() && "zen-border-dashed zen-bg-zen-muted",
      this.userClass(),
    ),
  );
  protected readonly markClasses = computed(() =>
    cn(
      "zen-flex zen-h-10 zen-w-10 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-md zen-text-sm zen-font-semibold",
      this.locked() ? "zen-bg-zen-muted zen-text-zen-muted-fg" : "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
    ),
  );
  protected readonly titleClasses = computed(() =>
    cn("zen-truncate zen-text-sm zen-font-medium", this.locked() && "zen-text-zen-muted-fg"),
  );

  /** A disabled link does not navigate (a disabled <button> never fires a click). */
  protected onClick(e: MouseEvent): void {
    if (this.kind === "link" && this.disabled()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
}

/**
 * Tiles in responsive columns, one tab stop for all of them: the tile last
 * focused (the first, to begin with); the arrows move it.
 */
@Component({
  selector: "zen-tile-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "group",
    // Full width: in a flex row a grid otherwise shrinks to one tile and never lays out a second column.
    "[class]": "classes()",
    "[style.grid-template-columns]": "columnsStyle()",
    "(keydown)": "onKeyDown($event)",
    "(focusin)": "onFocusIn($event)",
  },
  template: `<ng-content />`,
})
export class TileGrid {
  /** The narrowest a tile gets before the grid drops a column. Default: --zen-tile-min-width. */
  readonly minTileWidth = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly grid = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /* React spreads a caller's `style` after its own; a host [style.x] binding
     would outrank (and, going null, erase) the static attribute — so the
     caller's own value is read once and kept. */
  private readonly callerColumns = this.grid.style.gridTemplateColumns;
  private current: HTMLElement | null = null;

  protected readonly classes = computed(() => cn("zen-grid zen-w-full zen-gap-3", this.userClass()));
  protected readonly columnsStyle = computed(
    () =>
      this.callerColumns ||
      `repeat(auto-fill, minmax(min(100%, ${this.minTileWidth() ?? "var(--zen-tile-min-width)"}), 1fr))`,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.settleTabStops();
      // Tiles come and go (a list that loads, a search that filters): the one tab stop is kept.
      const mo = new MutationObserver(() => this.settleTabStops());
      mo.observe(this.grid, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "aria-disabled"] });
      destroyRef.onDestroy(() => mo.disconnect());
    });
  }

  private tiles(): HTMLElement[] {
    return [...this.grid.querySelectorAll<HTMLElement>("[data-tile]")].filter(
      (t) =>
        (t.tagName === "A" || t.tagName === "BUTTON") &&
        !(t as HTMLButtonElement).disabled &&
        t.getAttribute("aria-disabled") !== "true",
    );
  }

  private settleTabStops(): void {
    const list = this.tiles();
    if (!this.current || !list.includes(this.current)) this.current = list[0] ?? null;
    for (const t of list) {
      const want = t === this.current ? 0 : -1;
      if (t.tabIndex !== want) t.tabIndex = want;
    }
    // A disabled link leaves the tab order too.
    for (const t of this.grid.querySelectorAll<HTMLElement>("a[data-tile][aria-disabled='true']")) {
      if (t.tabIndex !== -1) t.tabIndex = -1;
    }
  }

  // Columns as laid out: the tiles sharing the first tile's row, measured at the key press.
  private columns(list: HTMLElement[]): number {
    const top = list[0]?.offsetTop;
    return Math.max(1, list.filter((t) => t.offsetTop === top).length);
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const list = this.tiles();
    const from = list.indexOf(e.target as HTMLElement);
    if (from < 0) return;
    const rtl = getComputedStyle(this.grid).direction === "rtl";
    const cols = this.columns(list);
    const step: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      ArrowDown: cols,
      ArrowUp: -cols,
    };
    let to: number | null = null;
    if (e.key in step) to = from + step[e.key];
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = list.length - 1;
    if (to === null) return;
    e.preventDefault();
    const target = list[Math.min(Math.max(to, 0), list.length - 1)];
    this.current = target;
    this.settleTabStops();
    target.focus();
  }

  // A tile focused by click or by Tab becomes the tab stop.
  protected onFocusIn(e: FocusEvent): void {
    const t = (e.target as Element).closest?.("[data-tile]") as HTMLElement | null;
    if (t && t !== this.current && this.tiles().includes(t)) {
      this.current = t;
      this.settleTabStops();
    }
  }
}

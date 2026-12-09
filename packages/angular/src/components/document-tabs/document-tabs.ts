import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

export interface DocumentTab {
  id: string;
  /** The document's name, shown on the tab. */
  label: string;
  /** A second, quieter line or prefix: the document's type. */
  description?: string;
  /** Kept at the strip's start and not closable until unpinned. */
  pinned?: boolean;
  /** Has unsaved changes: shown as a dot, announced as "unsaved changes". */
  dirty?: boolean;
}

const ICON_BUTTON = [
  "zen-inline-flex zen-h-5 zen-w-5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border-0 zen-bg-transparent",
  "zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground zen-cursor-pointer",
];

const REVEAL_ON_HOVER = "zen-opacity-0 group-hover:zen-opacity-100 group-focus-within:zen-opacity-100";

/**
 * DocumentTabs — the Angular port of React's: a workspace's open documents
 * as closable, pinnable tabs.
 *
 *   <zen-document-tabs
 *     [tabs]="tabs" [activeId]="active"
 *     (select)="open($event)" (close)="close($event)" (pinChange)="pin($event.id, $event.pinned)"
 *   />
 *
 * Unlike Tabs, the panels are the app's: this renders the strip and reports
 * intent. `tabs` is data, as in React, because the "all tabs" menu needs every
 * label.
 *
 * Keyboard (WAI-ARIA tabs, manual activation): ←/→ move focus (wrapping),
 * Home/End jump, Enter or Space opens, Delete closes and moves focus to the
 * neighbour. A middle-click closes. The close and pin buttons are out of the
 * tab order and labelled. When the tabs do not fit, the strip scrolls (the
 * active tab kept in view) and an "all tabs" menu appears at its end.
 *
 * React draws the close button only when `onClose` is passed and the pin
 * button only with `onPinChange`; here, only when `(close)` / `(pinChange)`
 * is bound. React's `onPinChange(id, pinned)` is one event, `{ id, pinned }`.
 */
@Component({
  selector: "zen-document-tabs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem],
  host: { "[class]": "classes()", "[attr.label]": "null" },
  template: `
    <div
      #scroller
      role="tablist"
      [attr.aria-label]="label() ?? loc.t('documentTabs.openDocuments')"
      aria-orientation="horizontal"
      class="zen-relative zen-flex zen-min-w-0 zen-flex-1 zen-items-stretch zen-overflow-x-auto"
      style="scrollbar-width: thin"
    >
      @for (t of tabs(); track t.id; let i = $index) {
        <div
          role="presentation"
          [attr.data-active]="t.id === activeId() ? '' : null"
          [attr.data-pinned]="t.pinned ? '' : null"
          [class]="wrapperClass(t.id === activeId())"
          (auxclick)="onAuxClick($event, t)"
          (mousedown)="onMouseDown($event)"
        >
          <button
            type="button"
            role="tab"
            [id]="'zen-doc-tab-' + t.id"
            [attr.aria-selected]="t.id === activeId() ? 'true' : 'false'"
            [attr.aria-controls]="panelId()?.(t.id) ?? null"
            [tabIndex]="t.id === focusId() ? 0 : -1"
            [title]="t.description ? t.label + ' · ' + t.description : t.label"
            class="zen-flex zen-min-w-0 zen-items-center zen-gap-1.5 zen-py-2 zen-border-0 zen-bg-transparent zen-text-inherit zen-cursor-pointer focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset zen-rounded-zen-sm"
            (click)="select.emit(t.id)"
            (keydown)="onKeyDown($event, i)"
          >
            <!-- With a pin control, its pressed state marks the tab; drawn twice it was noise. -->
            @if (t.pinned && !pinnable) {
              <svg zenIcon name="pin" [size]="12"></svg>
            }
            @if (t.description) {
              <span class="zen-shrink-0 zen-text-xs zen-text-zen-muted-fg">{{ t.description }}</span>
            }
            <span [class]="t.id === activeId() ? 'zen-truncate zen-font-medium' : 'zen-truncate'">{{ t.label }}</span>
            @if (t.dirty) {
              <span class="zen-h-1.5 zen-w-1.5 zen-shrink-0 zen-rounded-full zen-bg-zen-primary" aria-hidden="true"></span>
              <span class="zen-sr-only">{{ loc.t("documentTabs.unsaved") }}</span>
            }
          </button>
          @if (pinnable) {
            <button
              type="button"
              tabindex="-1"
              [attr.aria-label]="loc.t(t.pinned ? 'documentTabs.unpinTab' : 'documentTabs.pinTab', { label: t.label })"
              [attr.aria-pressed]="t.pinned ? 'true' : 'false'"
              [title]="loc.t(t.pinned ? 'documentTabs.unpin' : 'documentTabs.pin')"
              [class]="pinClass(!!t.pinned)"
              (click)="pinChange.emit({ id: t.id, pinned: !t.pinned })"
            >
              <svg zenIcon name="pin" [size]="12"></svg>
            </button>
          }
          @if (closable && !t.pinned) {
            <button
              type="button"
              tabindex="-1"
              [attr.aria-label]="loc.t('documentTabs.closeTab', { label: t.label })"
              [title]="closeLabel()?.(t) ?? loc.t('documentTabs.close')"
              [class]="closeClass(t.id === activeId(), !!t.dirty)"
              (click)="doClose(t)"
            >
              <svg zenIcon name="x" [size]="12"></svg>
            </button>
          }
        </div>
      }
    </div>
    @if (overflowing()) {
      <zen-dropdown-menu>
        <button
          type="button"
          zenDropdownMenuTrigger
          [attr.aria-label]="allTabsLabel() ?? loc.t('documentTabs.allOpenDocumentsCount', { count: tabs().length })"
          [title]="allTabsLabel() ?? loc.t('documentTabs.allOpenDocuments')"
          [class]="allTabsClass"
        >
          <svg zenIcon name="chevron-down" [size]="14"></svg>
        </button>
        <ng-template zenDropdownMenuContent align="end">
          @for (t of tabs(); track t.id) {
            <zen-dropdown-menu-item (select)="select.emit(t.id)">
              <span [class]="t.id === activeId() ? 'zen-truncate zen-font-medium' : 'zen-truncate'"
                >{{ t.description ? t.description + " · " : "" }}{{ t.label }}{{ t.dirty ? " •" : "" }}</span
              >
            </zen-dropdown-menu-item>
          }
        </ng-template>
      </zen-dropdown-menu>
    }
  `,
})
export class DocumentTabs implements OnInit {
  readonly tabs = input<DocumentTab[]>([]);
  readonly activeId = input<string | null | undefined>();
  /** The id of the panel a tab controls (aria-controls), when there is one. */
  readonly panelId = input<(id: string) => string>();
  /** Accessible name of the strip. Default: the locale's "Open documents". */
  readonly label = input<string>();
  readonly allTabsLabel = input<string>();
  /**
   * The close button's tooltip, per tab: say how else to close it, e.g.
   * `() => "Close (Alt+W)"`. Default "Close". Its accessible name stays
   * "Close <tab label>".
   */
  readonly closeLabel = input<(tab: DocumentTab) => string>();
  readonly userClass = input<string>("", { alias: "class" });

  /** A tab was chosen (click, Enter / Space, or the all-tabs menu). */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's (and every binding's) name: onSelect.
  readonly select = output<string>();
  /** A tab asked to close (✕, middle-click, Delete). Bind it to get close buttons. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's (and every binding's) name: onClose.
  readonly close = output<string>();
  /** A tab's pin was toggled. Bind it to get pin buttons. */
  readonly pinChange = output<{ id: string; pinned: boolean }>();

  protected readonly loc = injectLocale();
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>("scroller");
  private readonly destroyRef = inject(DestroyRef);
  protected readonly overflowing = signal(false);
  /** Settled in ngOnInit: a template's (close) / (pinChange) subscribe before it. */
  protected closable = false;
  protected pinnable = false;

  /** Which tab takes Tab-key focus: the active one, else the first. */
  protected readonly focusId = computed(() => {
    const tabs = this.tabs();
    const active = this.activeId();
    return tabs.some((t) => t.id === active) ? active : tabs[0]?.id;
  });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-w-full zen-items-stretch zen-border-b zen-border-zen-border", this.userClass()),
  );
  protected readonly allTabsClass = cn(ICON_BUTTON, "zen-h-auto zen-w-8 zen-rounded-none zen-border-l zen-border-zen-border");

  constructor() {
    // Keep the active tab in view, and re-measure, as tabs come and go.
    afterRenderEffect({
      read: () => {
        const active = this.activeId();
        this.tabs();
        untracked(() => {
          this.measure();
          this.reveal(active);
          this.observeTabs();
        });
      },
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === "undefined") return;
      // The strip (the window, the all-tabs button appearing) and every tab
      // (a font loading, a label changing): any of them moves the active tab.
      this.ro = new ResizeObserver(() => {
        this.measure();
        this.reveal(this.activeId());
      });
      this.ro.observe(this.scroller().nativeElement);
      this.observeTabs();
      this.destroyRef.onDestroy(() => this.ro?.disconnect());
    });
  }

  private ro: ResizeObserver | null = null;
  private observed = new Set<Element>();

  ngOnInit(): void {
    this.closable = isListened(this.close);
    this.pinnable = isListened(this.pinChange);
  }

  protected wrapperClass(active: boolean): string {
    return cn(
      "zen-group zen-relative zen-flex zen-shrink-0 zen-items-center zen-gap-1 zen-pl-3 zen-pr-1",
      "-zen-mb-px zen-border-b-2 zen-border-transparent zen-text-sm",
      "zen-max-w-[16rem]",
      active
        ? "zen-border-zen-primary zen-text-zen-foreground zen-bg-zen-background"
        : "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
    );
  }

  protected pinClass(pinned: boolean): string {
    return cn(ICON_BUTTON, pinned ? "zen-text-zen-primary" : REVEAL_ON_HOVER);
  }

  protected closeClass(active: boolean, dirty: boolean): string {
    return cn(ICON_BUTTON, !active && !dirty && REVEAL_ON_HOVER);
  }

  protected doClose(t: DocumentTab): void {
    if (!t.pinned) this.close.emit(t.id);
  }

  protected onAuxClick(e: MouseEvent, t: DocumentTab): void {
    if (e.button !== 1) return;
    e.preventDefault();
    this.doClose(t);
  }

  /** Stops the browser's autoscroll cursor on a middle-click. */
  protected onMouseDown(e: MouseEvent): void {
    if (e.button === 1) e.preventDefault();
  }

  protected onKeyDown(e: KeyboardEvent, i: number): void {
    const tabs = this.tabs();
    const move = (j: number) => {
      const t = tabs[(j + tabs.length) % tabs.length];
      if (t) this.tabButton(t.id)?.focus();
    };
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        move(i + 1);
        break;
      case "ArrowLeft":
        e.preventDefault();
        move(i - 1);
        break;
      case "Home":
        e.preventDefault();
        move(0);
        break;
      case "End":
        e.preventDefault();
        move(tabs.length - 1);
        break;
      case "Delete": {
        const t = tabs[i];
        if (t && !t.pinned && this.closable) {
          e.preventDefault();
          // Focus the neighbour first: the closed tab's button goes away.
          move(i + 1 < tabs.length ? i + 1 : i - 1);
          this.doClose(t);
        }
        break;
      }
    }
  }

  private tabButton(id: string): HTMLElement | null {
    return this.scroller().nativeElement.querySelector<HTMLElement>(`#${CSS.escape(`zen-doc-tab-${id}`)}`);
  }

  private measure(): void {
    const s = this.scroller().nativeElement;
    this.overflowing.set(s.scrollWidth > s.clientWidth + 1);
  }

  /** Scrolls the STRIP only: scrollIntoView would also scroll the page under the user. */
  private reveal(id: string | null | undefined): void {
    const s = this.scroller().nativeElement;
    const tab = id ? this.tabButton(id)?.parentElement : undefined;
    if (!tab) return;
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < s.scrollLeft) s.scrollLeft = left;
    else if (right > s.scrollLeft + s.clientWidth) s.scrollLeft = right - s.clientWidth;
  }

  /** Observe every tab's wrapper; a closed tab's is dropped. */
  private observeTabs(): void {
    const ro = this.ro;
    if (!ro) return;
    const now = new Set(Array.from(this.scroller().nativeElement.children));
    for (const el of this.observed) if (!now.has(el)) ro.unobserve(el);
    for (const el of now) if (!this.observed.has(el)) ro.observe(el);
    this.observed = now;
  }
}

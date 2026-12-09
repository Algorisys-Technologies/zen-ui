import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnInit,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { CdkDrag, CdkDragHandle, CdkDropList } from "@angular/cdk/drag-drop";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  DEFAULT_REORDER_ANNOUNCEMENTS,
  keyToReorderAction,
  moveItem,
  reduceReorder,
  type PickedUp,
  type ReorderAnnouncements,
  type ReorderOrientation,
} from "@algorisys/zen-ui-core/sortable";
import { injectLocale } from "../locale/locale";

export type { ReorderOrientation };

/**
 * React's dnd-kit moves the dragged item itself (at 60% opacity) and slides its
 * neighbours. CDK draws a preview that follows the pointer and leaves a
 * placeholder in the list, so the placeholder is hidden — one copy on screen,
 * as in React — and the neighbours' slide is CDK's transform, transitioned.
 */
const STYLES = `
  [data-zen-sortable-item].cdk-drag-placeholder { opacity: 0; }
  .cdk-drop-list-dragging > [data-zen-sortable-list] > [data-zen-sortable-item]:not(.cdk-drag-placeholder),
  [data-zen-sortable-item].cdk-drag-animating { transition: transform 200ms ease; }
`;

/**
 * SortableList — the Angular port of React's `<SortableList>`: a list whose
 * order the user can change, by dragging or entirely by keyboard.
 *
 *   <zen-sortable-list [items]="ids()" (reorder)="ids.set($event)">
 *     @for (id of ids(); track id) {
 *       <li zenSortableListItem [id]="id">
 *         <button zenSortableListHandle></button>
 *         {{ titles[id] }}
 *       </li>
 *     }
 *   </zen-sortable-list>
 *
 * Pointer dragging is CDK DragDrop's (React's is dnd-kit's). Keyboard
 * reordering is core's (`@algorisys/zen-ui-core/sortable`), shared with every
 * binding: Space / Enter picks up and drops, the axis's arrows move, Home / End,
 * Escape puts it back. Every pick-up, move, drop and cancel is announced in a
 * polite live region. `items` is always controlled.
 *
 * The host is `display: contents`; React's `className` lands on the `<ul>`.
 */
@Component({
  selector: "zen-sortable-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  hostDirectives: [CdkDropList],
  host: { style: "display: contents" },
  template: `
    <!-- A drag nobody announces is invisible to a screen reader. -->
    <div aria-live="polite" aria-atomic="true" class="zen-sr-only">{{ message() }}</div>
    <ul data-zen-sortable-list [class]="classes()">
      <ng-content />
    </ul>
  `,
})
export class SortableList {
  /** Ordered ids. Controlled — there is no uncontrolled mode by design. */
  readonly items = input.required<string[]>();
  readonly orientation = input<ReorderOrientation>("vertical");
  readonly disabled = input(false, { transform: booleanAttribute });
  /** `true` (the default): only the handle starts a drag. */
  readonly handle = input(true, { transform: booleanAttribute });
  /** Replace the screen-reader messages, e.g. for a localised app. */
  readonly announcements = input<Partial<ReorderAnnouncements>>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Once per committed change, with the whole new order. */
  readonly reorder = output<string[]>();
  readonly dragStart = output<string>();
  readonly dragEnd = output<string>();

  /** @internal */
  readonly dropList = inject(CdkDropList, { self: true });
  /** @internal The item picked up by keyboard, if any. */
  readonly picked = signal<PickedUp | null>(null);
  protected readonly message = signal("");
  private readonly injector = inject(Injector);
  private readonly appRef = inject(ApplicationRef);
  /** @internal Where keyboard focus goes for an item: its handle, or the item itself. */
  readonly focusTargets = new Map<string, () => HTMLElement | null>();

  private readonly say = computed(() => ({ ...DEFAULT_REORDER_ANNOUNCEMENTS, ...this.announcements() }));
  protected readonly classes = computed(() =>
    cn(
      "zen-m-0 zen-flex zen-list-none zen-p-0",
      this.orientation() === "vertical" ? "zen-flex-col zen-gap-1" : "zen-flex-row zen-gap-1",
      this.userClass(),
    ),
  );

  constructor() {
    // The items live in the <ul>, not on the host (which has no box).
    this.dropList.elementContainerSelector = ":scope > ul";
    effect(() => {
      this.dropList.orientation = this.orientation();
      this.dropList.disabled = this.disabled();
    });
    const sub = this.dropList.dropped.subscribe((e) => {
      const id = e.item.data as string;
      const items = this.items();
      const from = items.indexOf(id);
      const to = e.currentIndex;
      if (from < 0 || to < 0 || from === to) return;
      // The same moveItem the keyboard path uses, so the two cannot drift.
      this.reorder.emit(moveItem(items, from, to));
      this.message.set(this.say().onDrop(id, to));
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  /** @internal */
  onKeydown(event: KeyboardEvent, id: string): void {
    if (this.disabled()) return;
    const items = this.items();
    const picked = this.picked();
    const intent = keyToReorderAction(event.key, this.orientation(), picked !== null, items.length);
    // Not ours — let it bubble (a dialog around the list must still close on Esc).
    if (!intent) return;
    event.preventDefault();
    const index = items.indexOf(id);
    if (index < 0) return;
    const action = intent.type === "pickup" ? { type: "pickup" as const, id, index } : intent;
    const result = reduceReorder(picked, action, items.length);
    if (result.commit) {
      this.reorder.emit(moveItem(items, result.commit.from, result.commit.to));
      // The caller re-renders the list, moving DOM nodes; a moved focused node
      // loses focus, so it is put back on the item that moved.
      afterNextRender(
        () => {
          const target = this.focusTargets.get(id)?.();
          if (target && document.activeElement !== target) target.focus();
        },
        { injector: this.injector },
      );
    }
    const say = this.say();
    // Cancel is checked BEFORE the commit, because cancelling DOES commit (the
    // return trip): testing the commit first would announce a move for an undo.
    if (intent.type === "cancel") this.message.set(say.onCancel());
    else if (intent.type === "pickup" && result.picked) this.message.set(say.onPickUp(id, result.picked.index, items.length));
    else if (intent.type === "drop" && picked) this.message.set(say.onDrop(id, picked.index));
    else if (result.commit) this.message.set(say.onMove(id, result.commit.from, result.commit.to));
    this.picked.set(result.picked);
    // Render NOW, as React flushes a discrete event. A zoneless render waits a
    // task, and a key pressed inside that window was reduced against the order
    // the caller had not yet passed back (an Escape then "returned" the item
    // through a stale list), while the moved handle had already lost focus.
    // The tick renders the caller's new order and runs the refocus above.
    this.appRef.tick();
  }
}

/** One row: `<li zenSortableListItem [id]="id">`. */
@Component({
  selector: "li[zenSortableListItem]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [CdkDrag],
  host: {
    "data-zen-sortable-item": "",
    "[attr.id]": "null",
    "[class]": "classes()",
    "[attr.data-dragging]": "dragging() ? '' : null",
    "[attr.data-picked]": "isPicked() ? '' : null",
    "[attr.aria-roledescription]": "locale.t('sortableList.itemRoleDescription')",
    "[attr.tabindex]": "wholeItem() ? 0 : null",
    "[attr.role]": "wholeItem() ? 'button' : null",
    "[attr.aria-pressed]": "wholeItem() ? isPicked() : null",
    "(keydown)": "onKeydown($event)",
  },
  template: `<ng-content />`,
})
export class SortableListItem implements OnInit {
  /** The id in the list's `items` — not the element's DOM id. */
  readonly id = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly list = inject(SortableList);
  protected readonly locale = injectLocale();
  private readonly drag = inject(CdkDrag, { self: true });
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly handleChild = contentChild(forwardRef(() => SortableListHandle), { descendants: true });
  protected readonly dragging = signal(false);

  private readonly inert = computed(() => this.list.disabled() || this.disabled());
  protected readonly isPicked = computed(() => this.list.picked()?.id === this.id());
  /** Whole-item dragging only when the list has no handles. */
  protected readonly wholeItem = computed(() => !this.list.handle() && !this.inert());
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-items-center zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-2 zen-py-1.5",
      "zen-transition-shadow",
      this.dragging() && "zen-opacity-60",
      this.isPicked() && "zen-ring-2 zen-ring-zen-ring",
      this.inert() && "zen-opacity-60",
      this.userClass(),
    ),
  );

  constructor() {
    // The preview that follows the pointer is the dragged item, dimmed as React's is.
    this.drag.previewClass = "zen-opacity-60";
    effect(() => {
      this.drag.data = this.id();
      // With handles, only a handle starts a drag (and a list without one, none);
      // without, the whole item does, unless it is inert.
      this.drag.disabled = this.list.handle() ? this.list.disabled() || !this.handleChild() : this.inert();
    });
    const subs = [
      this.drag.started.subscribe(() => {
        this.dragging.set(true);
        this.list.dragStart.emit(this.id());
      }),
      this.drag.ended.subscribe(() => {
        this.dragging.set(false);
        this.list.dragEnd.emit(this.id());
      }),
    ];
    inject(DestroyRef).onDestroy(() => {
      subs.forEach((s) => s.unsubscribe());
      if (this.list.focusTargets.get(this.id()) === this.focusTarget) this.list.focusTargets.delete(this.id());
    });
  }

  protected onKeydown(e: KeyboardEvent): void {
    // A method, not "wholeItem() && …" in the host binding: a listener that
    // evaluates to false makes Angular preventDefault() every key on the row.
    if (this.wholeItem()) this.list.onKeydown(e, this.id());
  }

  private readonly focusTarget = () => (this.list.handle() ? (this.handleChild()?.element ?? null) : this.el);

  ngOnInit(): void {
    this.list.focusTargets.set(this.id(), this.focusTarget);
  }
}

/**
 * The grab handle, on a native `<button>`: reachable by Tab, operable by Space
 * or Enter, and `aria-pressed` says whether its item is picked up. Empty, it
 * draws the six-dot grip.
 */
@Component({
  selector: "button[zenSortableListHandle]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [CdkDragHandle],
  host: {
    type: "button",
    "[attr.aria-label]": "label() ?? locale.t('sortableList.reorder')",
    "[disabled]": "list.disabled()",
    "[attr.aria-pressed]": "list.picked()?.id === item.id()",
    "[class]": "classes()",
    "(keydown)": "list.onKeydown($event, item.id())",
  },
  template: `
    <ng-content>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="zen-shrink-0">
        <circle cx="9" cy="6" r="1.6" />
        <circle cx="15" cy="6" r="1.6" />
        <circle cx="9" cy="12" r="1.6" />
        <circle cx="15" cy="12" r="1.6" />
        <circle cx="9" cy="18" r="1.6" />
        <circle cx="15" cy="18" r="1.6" />
      </svg>
    </ng-content>
  `,
})
export class SortableListHandle {
  /** Accessible name. Defaults to the locale's "Reorder". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly list = inject(SortableList);
  protected readonly item = inject(SortableListItem);
  protected readonly locale = injectLocale();
  /** @internal */
  readonly element = inject(ElementRef<HTMLButtonElement>).nativeElement as HTMLButtonElement;
  protected readonly classes = computed(() =>
    cn(
      "zen-inline-flex zen-cursor-grab zen-items-center zen-rounded-zen-sm zen-p-1 zen-text-zen-muted-fg",
      "hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      // Or the page scrolls instead of the item moving.
      "zen-touch-none",
      this.userClass(),
    ),
  );
}

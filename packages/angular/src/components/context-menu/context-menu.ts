import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  ViewContainerRef,
  booleanAttribute,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import { Overlay } from "@angular/cdk/overlay";
import type { Align, Side } from "../../lib/placement";
import {
  CHECKBOX_ITEM_TEMPLATE,
  MENU_LAYER_HOST,
  MENU_RADIO_GROUP,
  MenuCheckboxItemBase,
  MenuContentBase,
  MenuGroupBase,
  MenuItemPartBase,
  MenuLabelBase,
  MenuLayer,
  MenuRadioGroupBase,
  MenuRadioItemBase,
  MenuSeparatorBase,
  MenuShortcutBase,
  MenuSubBase,
  MenuSubContentBase,
  MenuSubTriggerBase,
  RADIO_ITEM_TEMPLATE,
  SUB_TRIGGER_TEMPLATE,
  type MenuLayerHost,
  type MenuRootApi,
} from "../menu/menu";

/** Radix's long-press delay before a touch opens the menu. */
const LONG_PRESS_MS = 700;

/**
 * ContextMenu — the Angular port of React's Radix-backed ContextMenu: the
 * same rows as DropdownMenu (one engine, ../menu/menu.ts), opened by a
 * right-click — or a 700 ms long-press on touch — at the pointer.
 *
 *   <zen-context-menu>
 *     <div zenContextMenuTrigger class="…">Right-click here</div>
 *     <ng-template zenContextMenuContent panelClass="zen-w-56">
 *       <zen-context-menu-item (select)="back()">Back</zen-context-menu-item>
 *       …
 *     </ng-template>
 *   </zen-context-menu>
 *
 * What Radix gives React and this reproduces: the panel opens at the pointer
 * (side "right", 2px off it, start-aligned — fixed, as Radix fixes them),
 * flipping when there is no room; a second right-click inside the trigger
 * moves it to the new point; a click or right-click anywhere else closes it;
 * the native menu is suppressed; focus goes back to whatever had it before
 * (the trigger itself is not focusable, as in Radix). React adds, and this
 * ports: the menu key or Shift+F10 on anything focused inside the trigger
 * opens it at that element's bottom-start corner, first row active. Rows, keyboard,
 * typeahead, submenus and `modal` behave exactly as DropdownMenu's.
 *
 * Radix's ContextMenu has no controlled `open`, only `onOpenChange`; so here:
 * `(openChange)`. The trigger is a directive on your own element (React
 * renders a `<span>`). ContextMenuPortal does not exist: always portalled.
 */
@Component({
  selector: "zen-context-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
  providers: [{ provide: MENU_LAYER_HOST, useExisting: forwardRef(() => ContextMenu) }],
})
export class ContextMenu implements MenuLayerHost, MenuRootApi {
  /** Block the page behind while open (Radix's `modal`, default true). */
  readonly modal = input(true, { transform: booleanAttribute });
  /** React's `onOpenChange`. */
  readonly openChange = output<boolean>();

  /** @internal */
  readonly isOpen = signal(false);
  /** @internal */
  trigger: HTMLElement | null = null;
  /** @internal */
  usingKeyboard = false;
  /** @internal */
  readonly rtl = (): boolean =>
    this.trigger ? getComputedStyle(this.trigger).direction === "rtl" : document.dir === "rtl";

  private point = { x: 0, y: 0 };
  /** Radix's FocusScope: focus returns to what had it when the menu opened. */
  private previousFocus: HTMLElement | null = null;
  /** Closed by a pointer outside a non-modal menu: focus stays where the user put it. */
  private interactedOutside = false;

  /** @internal */
  readonly layer: MenuLayer = new MenuLayer({
    overlay: inject(Overlay),
    injector: inject(Injector),
    vcr: inject(ViewContainerRef),
    root: () => this,
    parent: null,
    origin: () => ({ ...this.point }),
    labelledBy: () => null,
    requestClose: () => this.setOpen(false),
    modal: () => this.modal(),
    onOutside: (e, viaBackdrop) => {
      if (viaBackdrop && e.type === "contextmenu") {
        // A right-click elsewhere in the trigger moves the menu there (Radix).
        const under = this.layer.elementUnderBackdrop(e.clientX, e.clientY);
        if (under && this.trigger?.contains(under) && !this.trigger.hasAttribute("data-disabled")) {
          this.openAt(e.clientX, e.clientY);
          return;
        }
      }
      if (!viaBackdrop) this.interactedOutside = true;
      this.setOpen(false);
    },
    // A right-click inside a non-modal trigger repositions (the trigger handles it).
    insideElements: () => [this.trigger],
    requestOpenIfPending: () => {
      if (this.isOpen()) this.layer.show();
    },
  });

  constructor() {
    effect(() => {
      const open = this.isOpen();
      untracked(() => (open ? this.show() : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => this.layer.hide());
  }

  /** @internal Open (or move) the menu to a viewport point. */
  openAt(x: number, y: number, byKeyboard = false): void {
    this.point = { x, y };
    // From a key, the first row takes focus; from a pointer, the panel does.
    this.usingKeyboard = byKeyboard;
    if (this.isOpen()) this.layer.reposition();
    else this.setOpen(true);
  }

  /** @internal */
  setOpen(open: boolean): void {
    if (this.isOpen() === open) return;
    this.isOpen.set(open);
    this.openChange.emit(open);
  }

  /** @internal */
  closeAll(): void {
    this.setOpen(false);
  }

  private show(): void {
    this.interactedOutside = false;
    const active = document.activeElement;
    this.previousFocus = active instanceof HTMLElement && active !== document.body ? active : null;
    this.layer.show();
  }

  private hide(): void {
    const focusInside = this.layer.containsFocusTarget(document.activeElement ?? document.body);
    this.layer.hide();
    if (!this.interactedOutside && (focusInside || document.activeElement === document.body)) {
      if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
      else (document.activeElement as HTMLElement | null)?.blur?.();
    }
    this.previousFocus = null;
    this.interactedOutside = false;
  }
}

/**
 * The area that opens the menu on right-click / long-press:
 * `<div zenContextMenuTrigger>`. `disabled` leaves the native menu alone.
 */
@Directive({
  selector: "[zenContextMenuTrigger]",
  host: {
    style: "-webkit-touch-callout: none",
    "[attr.data-state]": "menu.isOpen() ? 'open' : 'closed'",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "(contextmenu)": "onContextMenu($event)",
    "(keydown)": "onKeydown($event)",
    "(keyup)": "onKeyup()",
    "(pointerdown)": "onPointerDown($event)",
    "(pointermove)": "clearLongPress($event)",
    "(pointercancel)": "clearLongPress($event)",
    "(pointerup)": "clearLongPress($event)",
  },
})
export class ContextMenuTrigger {
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly menu = inject(ContextMenu);
  private readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private longPress: ReturnType<typeof setTimeout> | undefined;
  /** The menu key is down: the browser's own contextmenu for it is not ours. */
  private keyHeld = false;
  private fromKey = false;
  private keyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.menu.trigger = this.el;
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.longPress);
      clearTimeout(this.keyTimer);
    });
    effect(() => {
      if (this.disabled()) clearTimeout(this.longPress);
    });
  }

  /**
   * React's addition to Radix: the menu key or Shift+F10 on anything focused
   * inside the trigger opens the menu at that element's bottom-start corner,
   * first row active — a keyboard user has no pointer position to open at.
   */
  protected onKeydown(e: KeyboardEvent): void {
    if (e.defaultPrevented || this.disabled()) return;
    if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return;
    e.preventDefault();
    const active = document.activeElement;
    const target = active instanceof Element && this.el.contains(active) ? active : this.el;
    const r = target.getBoundingClientRect();
    const rtl = getComputedStyle(target).direction === "rtl";
    this.keyHeld = true;
    clearTimeout(this.keyTimer);
    this.keyTimer = setTimeout(() => (this.keyHeld = false), 1000);
    // Dispatched rather than opened directly, as React does: a caller's own
    // (contextmenu) handler — reading WHICH row the menu is for — runs for a
    // key exactly as for a right-click. The dispatch is synchronous, so the
    // flag marks exactly this event.
    this.fromKey = true;
    try {
      target.dispatchEvent(
        new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: rtl ? r.right : r.left, clientY: r.bottom }),
      );
    } finally {
      this.fromKey = false;
    }
  }

  protected onKeyup(): void {
    if (!this.keyHeld) return;
    clearTimeout(this.keyTimer);
    this.keyTimer = setTimeout(() => (this.keyHeld = false));
  }

  protected onContextMenu(e: MouseEvent): void {
    // The browser may follow the menu key with its own contextmenu (Windows,
    // on key-up). A right-click is never mistaken for it: that has button 2.
    if (e.isTrusted && this.keyHeld && e.button !== 2) {
      e.preventDefault();
      return;
    }
    if (this.disabled()) return;
    clearTimeout(this.longPress);
    e.preventDefault();
    this.menu.openAt(e.clientX, e.clientY, this.fromKey);
  }

  protected onPointerDown(e: PointerEvent): void {
    if (this.disabled() || e.pointerType === "mouse") return;
    clearTimeout(this.longPress);
    if (this.menu.isOpen()) this.menu.setOpen(false);
    const { clientX, clientY } = e;
    this.longPress = setTimeout(() => this.menu.openAt(clientX, clientY), LONG_PRESS_MS);
  }

  protected clearLongPress(e: PointerEvent): void {
    if (e.pointerType !== "mouse") clearTimeout(this.longPress);
  }
}

/** The menu's content, as a template: `<ng-template zenContextMenuContent>…</ng-template>`. */
@Directive({ selector: "ng-template[zenContextMenuContent]" })
export class ContextMenuContent extends MenuContentBase {
  // Fixed, as Radix fixes them for a context menu.
  readonly side = (): Side => "right";
  readonly align = (): Align => "start";
  readonly sideOffset = (): number => 2;
}

/** An action row. `(select)` fires on click, Enter or Space. */
@Component({
  selector: "zen-context-menu-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class ContextMenuItem extends MenuItemPartBase {}

/** A boolean toggle row: `[(checked)]`. */
@Component({
  selector: "zen-context-menu-checkbox-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: CHECKBOX_ITEM_TEMPLATE,
})
export class ContextMenuCheckboxItem extends MenuCheckboxItemBase {}

/** Mutually exclusive choices: `[(value)]`. */
@Component({
  selector: "zen-context-menu-radio-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  providers: [{ provide: MENU_RADIO_GROUP, useExisting: forwardRef(() => ContextMenuRadioGroup) }],
})
export class ContextMenuRadioGroup extends MenuRadioGroupBase {}

/** One choice of a ContextMenuRadioGroup. */
@Component({
  selector: "zen-context-menu-radio-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: RADIO_ITEM_TEMPLATE,
})
export class ContextMenuRadioItem extends MenuRadioItemBase {}

/** A non-interactive heading. */
@Component({
  selector: "zen-context-menu-label",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class ContextMenuLabel extends MenuLabelBase {}

/** A divider. */
@Component({
  selector: "zen-context-menu-separator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class ContextMenuSeparator extends MenuSeparatorBase {}

/** End-aligned hint text inside an item, e.g. "⌘B". */
@Component({
  selector: "zen-context-menu-shortcut",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class ContextMenuShortcut extends MenuShortcutBase {}

/** Groups items (role="group"). */
@Component({
  selector: "zen-context-menu-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class ContextMenuGroup extends MenuGroupBase {}

/** A submenu: wraps its SubTrigger and SubContent. `[(open)]` optional. */
@Component({
  selector: "zen-context-menu-sub",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
  providers: [{ provide: MENU_LAYER_HOST, useExisting: forwardRef(() => ContextMenuSub) }],
})
export class ContextMenuSub extends MenuSubBase {}

/** The row that opens a submenu. */
@Component({
  selector: "zen-context-menu-sub-trigger",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: SUB_TRIGGER_TEMPLATE,
})
export class ContextMenuSubTrigger extends MenuSubTriggerBase {}

/** A submenu's content, as a template: `<ng-template zenContextMenuSubContent>`. */
@Directive({ selector: "ng-template[zenContextMenuSubContent]" })
export class ContextMenuSubContent extends MenuSubContentBase {}

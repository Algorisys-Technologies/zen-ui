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
  linkedSignal,
  model,
  numberAttribute,
  untracked,
} from "@angular/core";
import { Overlay } from "@angular/cdk/overlay";
import { uniqueId } from "../../lib/id";
import type { Align, Side } from "../../lib/placement";
import {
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
  type MenuLayerHost,
  type MenuRootApi,
} from "../menu/menu";

/**
 * DropdownMenu — the Angular port of React's Radix-backed DropdownMenu. An
 * ACTION menu (kebab, user, "more" menus), not a form input — that is Select.
 *
 *   <zen-dropdown-menu>
 *     <button zenButton variant="outline" zenDropdownMenuTrigger>Open</button>
 *     <ng-template zenDropdownMenuContent>
 *       <zen-dropdown-menu-label>My account</zen-dropdown-menu-label>
 *       <zen-dropdown-menu-separator />
 *       <zen-dropdown-menu-item (select)="profile()">Profile</zen-dropdown-menu-item>
 *       <zen-dropdown-menu-checkbox-item [(checked)]="toolbar">Toolbar</zen-dropdown-menu-checkbox-item>
 *       <zen-dropdown-menu-radio-group [(value)]="position">
 *         <zen-dropdown-menu-radio-item value="top">Top</zen-dropdown-menu-radio-item>
 *       </zen-dropdown-menu-radio-group>
 *       <zen-dropdown-menu-sub>
 *         <zen-dropdown-menu-sub-trigger>Share</zen-dropdown-menu-sub-trigger>
 *         <ng-template zenDropdownMenuSubContent>…</ng-template>
 *       </zen-dropdown-menu-sub>
 *     </ng-template>
 *   </zen-dropdown-menu>
 *
 * What Radix gives React and this reproduces (machinery in ../menu/menu.ts):
 * the trigger opens on pointer-DOWN, and on Enter / Space / ArrowDown with
 * the first item focused; role="menu" / "menuitem" / "menuitemcheckbox" /
 * "menuitemradio" with aria-checked and data-state; data-highlighted on the
 * focused row; Arrow / Home / End / PageUp / PageDown and typeahead, skipping
 * disabled rows, wrapping only with `loop`; Tab held; Escape closes the whole
 * menu, submenus included, and focus returns to the trigger. `modal` (default
 * true): outside clicks land on a transparent backdrop, close the menu and
 * return focus; page scroll is blocked. Submenus open on hover after 100 ms,
 * stay open while the pointer crosses toward them (Radix's grace area), and
 * open with ArrowRight (ArrowLeft in RTL), which also closes them back.
 *
 * Content is an `<ng-template>`: nothing in a closed menu is instantiated.
 * React's `className` on the Content parts is `panelClass` (Angular drops a
 * static `class` on an `<ng-template>`). React's `onSelect` is `(select)`,
 * whose `$event.preventDefault()` keeps the menu open, as in Radix.
 * DropdownMenuPortal does not exist here: content is always portalled.
 */
@Component({
  selector: "zen-dropdown-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
  providers: [{ provide: MENU_LAYER_HOST, useExisting: forwardRef(() => DropdownMenu) }],
})
export class DropdownMenu implements MenuLayerHost, MenuRootApi {
  /** Two-way: `[(open)]`. */
  readonly open = model<boolean | undefined>(undefined);
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** Block the page behind while open (Radix's `modal`, default true). */
  readonly modal = input(true, { transform: booleanAttribute });

  /** @internal */
  readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  /** @internal */
  trigger: HTMLElement | null = null;
  /** @internal */
  usingKeyboard = false;
  /** @internal */
  readonly rtl = (): boolean =>
    this.trigger ? getComputedStyle(this.trigger).direction === "rtl" : document.dir === "rtl";

  /** Closed by a pointer outside a non-modal menu: focus stays where the user put it. */
  private interactedOutside = false;

  /** @internal */
  readonly layer: MenuLayer = new MenuLayer({
    overlay: inject(Overlay),
    injector: inject(Injector),
    vcr: inject(ViewContainerRef),
    root: () => this,
    parent: null,
    origin: () => this.trigger,
    labelledBy: () => this.trigger?.id || null,
    requestClose: () => this.setOpen(false),
    modal: () => this.modal(),
    onOutside: (e, viaBackdrop) => {
      // Radix: a modal menu hands focus back to the trigger (the click hit
      // nothing); a non-modal one, or a right click, leaves it where it went.
      if (!viaBackdrop || e.button === 2) this.interactedOutside = true;
      this.setOpen(false);
    },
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

  /** @internal */
  setOpen(open: boolean): void {
    if (this.isOpen() === open) return;
    this.isOpen.set(open);
    this.open.set(open);
  }

  /** @internal */
  closeAll(): void {
    this.setOpen(false);
  }

  private show(): void {
    this.interactedOutside = false;
    this.layer.show();
  }

  private hide(): void {
    const focusInside = this.layer.containsFocusTarget(document.activeElement ?? document.body);
    this.layer.hide();
    if (!this.interactedOutside && (focusInside || document.activeElement === document.body)) {
      this.trigger?.focus({ preventScroll: true });
    }
    this.interactedOutside = false;
  }
}

/** Opens its menu: `<button zenButton zenDropdownMenuTrigger>`. */
@Directive({
  selector: "[zenDropdownMenuTrigger]",
  host: {
    "aria-haspopup": "menu",
    "[attr.id]": "id",
    "[attr.aria-expanded]": "menu.isOpen()",
    "[attr.aria-controls]": "menu.isOpen() ? menu.layer.contentId : null",
    "[attr.data-state]": "menu.isOpen() ? 'open' : 'closed'",
    "(pointerdown)": "onPointerDown($event)",
    "(keydown)": "onKeydown($event)",
  },
})
export class DropdownMenuTrigger {
  protected readonly menu = inject(DropdownMenu);
  private readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  protected readonly id = this.el.id || uniqueId("zen-dropdown-menu-trigger");

  constructor() {
    this.menu.trigger = this.el;
  }

  private get disabled(): boolean {
    return (this.el as HTMLButtonElement).disabled === true || this.el.getAttribute("aria-disabled") === "true";
  }

  protected onPointerDown(e: PointerEvent): void {
    if (this.disabled || e.button !== 0 || e.ctrlKey) return;
    this.menu.usingKeyboard = false;
    const wasOpen = this.menu.isOpen();
    this.menu.setOpen(!wasOpen);
    // Keep focus where it is; the open menu takes it.
    if (!wasOpen) e.preventDefault();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      this.menu.usingKeyboard = true;
      this.menu.setOpen(!this.menu.isOpen());
    } else if (e.key === "ArrowDown") {
      this.menu.usingKeyboard = true;
      this.menu.setOpen(true);
    } else return;
    e.preventDefault();
  }
}

/** The menu's content, as a template: `<ng-template zenDropdownMenuContent>…</ng-template>`. */
@Directive({ selector: "ng-template[zenDropdownMenuContent]" })
export class DropdownMenuContent extends MenuContentBase {
  readonly side = input<Side>("bottom");
  readonly align = input<Align>("center");
  readonly sideOffset = input(4, { transform: numberAttribute });
}

/** An action row. `(select)` fires on click, Enter or Space. */
@Component({
  selector: "zen-dropdown-menu-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class DropdownMenuItem extends MenuItemPartBase {}

/** A boolean toggle row: `[(checked)]`. */
@Component({
  selector: "zen-dropdown-menu-checkbox-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="slotClass">
      @if (checked() !== false) {
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
      }
    </span>
    <ng-content />`,
})
export class DropdownMenuCheckboxItem extends MenuCheckboxItemBase {}

/** Mutually exclusive choices: `[(value)]`. */
@Component({
  selector: "zen-dropdown-menu-radio-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  providers: [{ provide: MENU_RADIO_GROUP, useExisting: forwardRef(() => DropdownMenuRadioGroup) }],
})
export class DropdownMenuRadioGroup extends MenuRadioGroupBase {}

/** One choice of a DropdownMenuRadioGroup. */
@Component({
  selector: "zen-dropdown-menu-radio-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="slotClass">
      @if (isChecked()) {
        <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6" /></svg>
      }
    </span>
    <ng-content />`,
})
export class DropdownMenuRadioItem extends MenuRadioItemBase {}

/** A non-interactive heading. */
@Component({
  selector: "zen-dropdown-menu-label",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class DropdownMenuLabel extends MenuLabelBase {}

/** A divider. */
@Component({
  selector: "zen-dropdown-menu-separator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class DropdownMenuSeparator extends MenuSeparatorBase {}

/** End-aligned hint text inside an item, e.g. "⌘B". */
@Component({
  selector: "zen-dropdown-menu-shortcut",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class DropdownMenuShortcut extends MenuShortcutBase {}

/** Groups items (role="group"). */
@Component({
  selector: "zen-dropdown-menu-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
export class DropdownMenuGroup extends MenuGroupBase {}

/** A submenu: wraps its SubTrigger and SubContent. `[(open)]` optional. */
@Component({
  selector: "zen-dropdown-menu-sub",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
  providers: [{ provide: MENU_LAYER_HOST, useExisting: forwardRef(() => DropdownMenuSub) }],
})
export class DropdownMenuSub extends MenuSubBase {}

/** The row that opens a submenu. */
@Component({
  selector: "zen-dropdown-menu-sub-trigger",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-ml-auto" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>`,
})
export class DropdownMenuSubTrigger extends MenuSubTriggerBase {}

/** A submenu's content, as a template: `<ng-template zenDropdownMenuSubContent>`. */
@Directive({ selector: "ng-template[zenDropdownMenuSubContent]" })
export class DropdownMenuSubContent extends MenuSubContentBase {}

import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnInit,
  type TemplateRef,
  afterEveryRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  Renderer2,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ControlValueAccessor } from "@angular/forms";
import { buttonVariants, type ButtonVariantProps } from "@algorisys/zen-ui-core/variants";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "./button";
import { Icon } from "../icon/icon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { MENU_LAYER_HOST } from "../menu/menu";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { swallowOwnClicks } from "../../lib/own-click";

/**
 * Button family — the Angular port of React's button-family.tsx: the three
 * Fiori-shaped button forms, all on the existing Button so variant / color /
 * size stay consistent and any Button change flows through.
 *
 *   ToggleButton     a button with a pressed state      <button zenToggleButton>
 *   SegmentedButton  mutually exclusive choice, joined  <zen-segmented-button>
 *   SplitButton      a default action plus a menu       <zen-split-button>
 *
 * ToggleButton and SegmentedButtonItem are SUBCLASSES of Button on the native
 * <button> (one element, as React renders): Ivy inherits Button's inputs and
 * host bindings, and each overrides `classes` for its own state. Templates are
 * not inherited, so each writes Button's out (spinner, icon slots, content).
 */

/**
 * Listen for clicks AFTER the caller's own `(click)` on the same element, so
 * its `$event.preventDefault()` can veto (React calls `onClick` first and
 * checks `defaultPrevented`). A host listener runs FIRST: Angular registers a
 * directive's host listeners when the element is created, before the parent
 * template's `(click)` (measured: the spec's veto test failed that way). Call
 * the returned function from ngOnInit, which runs after the template's
 * listeners exist.
 */
function clickAfterCaller(): (fn: (e: MouseEvent) => void) => void {
  const el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  const renderer = inject(Renderer2);
  const destroyRef = inject(DestroyRef);
  return (fn) => destroyRef.onDestroy(renderer.listen(el, "click", fn));
}

/** A pressed toggle (or a selected segment) reads as "selected", which `soft` already expresses. */
const PRESSED = "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-border-zen-primary";

/* ---------------------------- ToggleButton ----------------------------- */

/**
 * A button with a pressed state: `aria-pressed`, announced as a toggle.
 *
 *   <button zenToggleButton defaultPressed>Bold</button>
 *   <button zenToggleButton [(pressed)]="bold">Bold</button>
 *
 * React's `pressed` + `onPressedChange` is `[(pressed)]`. A caller's `(click)`
 * runs first; `$event.preventDefault()` there keeps the state (React's
 * `e.defaultPrevented` check). Default variant `outline`.
 */
@Component({
  selector: "button[zenToggleButton]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.aria-pressed]": "pressed()",
  },
  template: `
    @if (loading()) {
      <svg class="zen-animate-spin zen-h-4 zen-w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle class="zen-opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="zen-opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
    } @else {
      <ng-content select="[iconLeft]" />
    }
    <ng-content />
    @if (!loading()) {
      <ng-content select="[iconRight]" />
    }
  `,
})
export class ToggleButton extends Button implements OnInit {
  /** Two-way: `[(pressed)]` — React's pressed + onPressedChange. */
  readonly pressed = model(false);
  readonly defaultPressed = input(false, { transform: booleanAttribute });

  protected override readonly classes = computed(() =>
    cn(
      buttonVariants({
        variant: this.variant() ?? "outline",
        color: this.color(),
        size: this.size(),
        shape: this.shape(),
        multiline: this.multiline(),
      }),
      this.pressed() && PRESSED,
      this.userClass(),
    ),
  );

  private readonly listenClick = clickAfterCaller();

  ngOnInit(): void {
    if (this.defaultPressed() && !this.pressed()) seedModel(this.pressed, true);
    this.listenClick((e) => {
      if (e.defaultPrevented || this.isDisabled()) return;
      this.pressed.set(!this.pressed());
    });
  }
}

/* --------------------------- SegmentedButton --------------------------- */

/**
 * Mutually exclusive choice, rendered as one joined control: a radiogroup of
 * radio buttons. Needs an `aria-label`.
 *
 *   <zen-segmented-button aria-label="View" [(value)]="view">
 *     <button zenSegmentedButtonItem value="list">List</button>
 *     <button zenSegmentedButtonItem value="grid">Grid</button>
 *   </zen-segmented-button>
 *
 * As in React, every item is its own tab stop and arrow keys do nothing
 * (measured on React's demo: Tab walks Day → Week, ArrowRight moves nothing).
 * Items must be the group's direct children: the joined borders and corners
 * are `[&>button]` selectors, as in React. Also a form control (reactive,
 * template and signal forms).
 */
@Component({
  selector: "zen-segmented-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "radiogroup",
    "[class]": "classes()",
    "(focusout)": "onTouched()",
  },
  template: `<ng-content />`,
  providers: [provideValueAccessor(forwardRef(() => SegmentedButton))],
})
export class SegmentedButton implements OnInit, ControlValueAccessor {
  /** Two-way: `[(value)]` — React's value + onValueChange. */
  readonly value = model<string | undefined>(undefined);
  readonly defaultValue = input<string>();
  /** Cascades to every item (an item's own `size` wins). Default `sm`. */
  readonly size = input<ButtonVariantProps["size"]>("sm");
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "zen-inline-flex zen-items-stretch zen-rounded-zen-md zen-border zen-border-zen-border",
      "[&>button]:zen-rounded-none [&>button]:zen-border-0 [&>button:not(:first-child)]:zen-border-l [&>button:not(:first-child)]:zen-border-zen-border",
      "[&>button:first-child]:zen-rounded-l-zen-md [&>button:last-child]:zen-rounded-r-zen-md",
      this.userClass(),
    ),
  );

  private onChange: (v: string | undefined) => void = () => undefined;
  /** @internal */
  onTouched: () => void = () => undefined;

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value() === undefined) seedModel(this.value, d);
  }

  /** @internal */
  select(v: string): void {
    this.value.set(v);
    this.onChange(v);
  }

  writeValue(v: string | null | undefined): void {
    this.value.set(v ?? undefined);
  }
  registerOnChange(fn: (v: string | undefined) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
}

/**
 * One segment: `<button zenSegmentedButtonItem value="day">Day</button>`.
 *
 * `count` puts a muted chip in tabular figures beside the label, inverted
 * when selected, for choices that filter a list ("Paid 4"). The item is then
 * named "Paid, 4" — directly when its label is plain text (Chrome pads a
 * visually hidden separator with spaces of its own: "Paid , 4"), else through
 * a hidden ", ". A caller's `aria-label` wins.
 */
@Component({
  selector: "button[zenSegmentedButtonItem]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "radio",
    "[attr.aria-checked]": "selected()",
  },
  template: `
    @if (loading()) {
      <svg class="zen-animate-spin zen-h-4 zen-w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle class="zen-opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="zen-opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
    } @else {
      <ng-content select="[iconLeft]" />
    }
    <ng-content />
    @if (count() !== undefined) {
      <span class="zen-sr-only" data-zen-count-separator="">, </span>
      <span data-count="" [class]="countClass()">{{ count() }}</span>
    }
    @if (!loading()) {
      <ng-content select="[iconRight]" />
    }
  `,
})
export class SegmentedButtonItem extends Button implements OnInit {
  readonly itemValue = input.required<string>({ alias: "value" });
  /** A count beside the label, for choices that filter a list. */
  readonly count = input<number | string>();
  /** The accessible name; without it a counted plain-text item is named "Label, count". */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });

  private readonly group = inject(SegmentedButton);
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  protected readonly selected = computed(() => this.group.value() === this.itemValue());

  protected override readonly classes = computed(() =>
    cn(
      buttonVariants({
        variant: this.variant() ?? "ghost",
        color: this.color(),
        size: this.size() ?? this.group.size(),
        shape: this.shape(),
        multiline: this.multiline(),
      }),
      this.selected() && "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-font-semibold",
      this.userClass(),
    ),
  );

  protected readonly countClass = computed(() =>
    cn(
      "zen-ml-1.5 zen-min-w-5 zen-rounded-zen-sm zen-px-1.5 zen-text-center zen-text-xs zen-font-medium zen-tabular-nums",
      this.selected() ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-bg-zen-muted zen-text-zen-muted-fg",
    ),
  );

  constructor() {
    super();
    // The name depends on whether the PROJECTED label is plain text, which no
    // signal of this component sees change — so it is re-read after each render.
    afterEveryRender({ write: () => this.syncName() });
  }

  private syncName(): void {
    const name = this.ariaLabel() ?? this.countedName();
    if (name == null) {
      if (this.host.hasAttribute("aria-label")) this.host.removeAttribute("aria-label");
    } else if (this.host.getAttribute("aria-label") !== name) this.host.setAttribute("aria-label", name);
  }

  /** "Paid, 4" when the label is plain text and there is a count; else null. */
  private countedName(): string | null {
    const count = this.count();
    if (count === undefined) return null;
    let text = "";
    for (const node of Array.from(this.host.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) text += node.textContent ?? "";
      else if (node.nodeType === Node.COMMENT_NODE) continue;
      else if (node instanceof HTMLElement && (node.hasAttribute("data-count") || node.hasAttribute("data-zen-count-separator")))
        continue;
      else return null;
    }
    text = text.trim();
    return text ? `${text}, ${count}` : null;
  }

  private readonly listenClick = clickAfterCaller();

  ngOnInit(): void {
    this.listenClick((e) => {
      if (e.defaultPrevented || this.isDisabled()) return;
      this.group.select(this.itemValue());
    });
  }
}

/* ----------------------------- SplitButton ----------------------------- */

/**
 * A default action plus a dropdown of related actions: two real buttons, not
 * one with a nested trigger (a <button> inside a <button> is invalid HTML).
 *
 *   <zen-split-button (click)="save()" [menu]="saveMenu">Save</zen-split-button>
 *   <ng-template #saveMenu>
 *     <zen-dropdown-menu-item (select)="saveAs()">Save as…</zen-dropdown-menu-item>
 *   </ng-template>
 *
 * React's `menu` ReactNode is a template of DropdownMenu rows, rendered in a
 * DropdownMenu's content (the same overlay, keys and focus rules). The
 * template may be declared anywhere: its rows find this button's menu through
 * the outlet's injector.
 *
 * A `(click)` on the element is the DEFAULT action's: the arrow half stops its
 * own click from bubbling, so opening the menu never also runs it, and a
 * click on the element itself (what a disabled button's click becomes) is
 * swallowed.
 */
@Component({
  selector: "zen-split-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Icon, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, NgTemplateOutlet],
  host: { "[class]": "classes()" },
  template: `
    <button
      zenButton
      [type]="type()"
      [variant]="variant()"
      [color]="color()"
      [size]="size()"
      [loading]="loading()"
      [disabled]="disabled()"
      class="zen-rounded-r-none"
    >
      <ng-container ngProjectAs="[iconLeft]"><ng-content select="[iconLeft]" /></ng-container>
      <ng-content />
      <ng-container ngProjectAs="[iconRight]"><ng-content select="[iconRight]" /></ng-container>
    </button>
    <zen-dropdown-menu>
      <button
        zenButton
        zenDropdownMenuTrigger
        [variant]="variant()"
        [color]="color()"
        [size]="size()"
        [disabled]="disabled()"
        [attr.aria-label]="menuLabel() ?? loc.t('buttonFamily.moreActions')"
        class="zen-rounded-l-none zen-border-l zen-border-l-zen-border zen-px-2"
        (click)="$event.stopPropagation()"
      >
        <svg zenIcon name="chevron-down" [size]="14"></svg>
      </button>
      <ng-template zenDropdownMenuContent [align]="menuAlign()">
        <ng-container [ngTemplateOutlet]="menu() ?? null" [ngTemplateOutletInjector]="menuInjector" />
      </ng-template>
    </zen-dropdown-menu>
  `,
})
export class SplitButton {
  /** Menu contents: a template of DropdownMenu rows. */
  readonly menu = input<TemplateRef<unknown>>();
  /** Accessible name for the arrow half. Default: the locale's "More actions". */
  readonly menuLabel = input<string>();
  readonly menuAlign = input<"start" | "center" | "end">("end");
  readonly variant = input<ButtonVariantProps["variant"]>("solid");
  readonly color = input<ButtonVariantProps["color"]>("primary");
  readonly size = input<ButtonVariantProps["size"]>("md");
  /** Disables both halves. */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly type = input<"button" | "submit" | "reset">();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  constructor() {
    swallowOwnClicks();
  }

  private readonly dropdown = viewChild.required(DropdownMenu);
  protected readonly classes = computed(() => cn("zen-inline-flex zen-items-stretch", this.userClass()));
  /** The rows of a template declared outside this element find its menu here. */
  protected readonly menuInjector = Injector.create({
    providers: [{ provide: MENU_LAYER_HOST, useFactory: () => this.dropdown() }],
    parent: inject(Injector),
  });
}

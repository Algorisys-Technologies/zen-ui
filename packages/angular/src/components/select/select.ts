import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnInit,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { Overlay } from "@angular/cdk/overlay";
import { cn } from "@algorisys/zen-ui-core/cn";
import { TYPEAHEAD_RESET_MS, typeaheadIndex } from "@algorisys/zen-ui-core/menu-nav";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import type { Align, Side } from "../../lib/placement";
import { seedModel } from "../../lib/seed-model";
import { FORM_CONTROL } from "../../lib/form-control";
import { MenuLayer, type MenuContentSpec, type MenuRootApi } from "../menu/menu";

/** One choice. */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const TRIGGER = [
  "zen-flex zen-h-zen-control zen-w-full zen-items-center zen-justify-between zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-zen-control-x zen-py-2 zen-text-sm",
  "placeholder:zen-text-zen-muted-fg",
  "focus:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
  "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
  "aria-[invalid=true]:zen-border-zen-error",
  "[&>span]:zen-line-clamp-1",
];

const CONTENT = [
  "zen-relative zen-z-[var(--zen-z-overlay,50)] zen-flex zen-flex-col zen-max-h-96 zen-min-w-32 zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-shadow-md",
  "data-[side=bottom]:zen-translate-y-1 data-[side=left]:-zen-translate-x-1 data-[side=right]:zen-translate-x-1 data-[side=top]:-zen-translate-y-1",
];

const ITEM = [
  "zen-relative zen-flex zen-w-full zen-cursor-default zen-select-none zen-items-center zen-rounded-zen-sm zen-py-zen-menu-y zen-pl-8 zen-pr-2 zen-text-sm zen-outline-none",
  "data-[highlighted]:zen-bg-zen-muted",
  "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
];

/** Auto-scroll step while the pointer rests on a scroll button (Radix: 50 ms). */
const SCROLL_TICK_MS = 50;

/**
 * Select — the data-driven Select every binding shares (13.7.0's converged
 * call): `<zen-select [options] [(value)] label placeholder errorMessage>`.
 * React additionally exposes Radix's compound parts (SelectTrigger, …); those
 * are a recorded design divergence (check-parity's DIVERGENT), exactly as in
 * the Solid and vanilla bindings.
 *
 * The listbox runs on the menu engine (../menu/menu.ts) with role="listbox":
 * Radix Select's keyboard is Radix Menu's. What it reproduces, measured on
 * React's demo: a role="combobox" trigger (aria-expanded / aria-controls /
 * aria-autocomplete="none" / data-state / data-placeholder) that opens on
 * pointer-down, or Enter / Space / ArrowUp / ArrowDown; typeahead on the
 * CLOSED trigger changes the value directly; the list sits 4px under the
 * trigger, start-aligned, at least the trigger's width (+ its border), flips
 * when there is no room; the chosen option (else the first) is focused and
 * scrolled into view on open; aria-selected is "chosen AND focused", as in
 * Radix; Enter / Space / click choose and close; Escape closes; Tab is held;
 * focus always returns to the trigger; outside clicks land on a transparent
 * backdrop (Radix's Select is modal) and the page is hidden from assistive tech
 * meanwhile. A visually hidden native <select> carries `name` / `required`
 * into a plain <form>.
 *
 * Forms: ControlValueAccessor (reactive and template forms) and signal forms
 * (`[formField]`, via `value = model()`). React's `onChange(value | null)` is
 * `(change)`; `[(value)]` is the two-way form. `id` and `aria-label` land on the
 * trigger, so `<label for>` names the control.
 *
 * Options are tracked by POSITION, not value: two options may share a value
 * (PhoneInput's "+1" for the United States, Canada and 11 others), and a
 * duplicated `track` key is NG0955 in dev mode.
 */
@Component({
  selector: "zen-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Select)],
  host: {
    "[class]": "hostClasses()",
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
    "[attr.name]": "null",
  },
  template: `
    @if (label()) {
      <label [attr.for]="triggerId()" class="zen-text-sm zen-font-medium zen-text-zen-foreground zen-block zen-mb-1">{{ label() }}</label>
    }
    <button
      #trigger
      type="button"
      role="combobox"
      aria-autocomplete="none"
      [id]="triggerId()"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-controls]="isOpen() ? layer.contentId : null"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="isInvalid() ? 'true' : formControl ? 'false' : null"
      [attr.data-state]="isOpen() ? 'open' : 'closed'"
      [attr.data-placeholder]="chosen() ? null : ''"
      [attr.data-disabled]="isDisabled() ? '' : null"
      [disabled]="isDisabled()"
      [class]="triggerClasses"
      (pointerdown)="onTriggerPointerDown($event)"
      (click)="onTriggerClick()"
      (keydown)="onTriggerKeydown($event)"
      (blur)="onBlur()"
    >
      <span style="pointer-events: none">{{ chosen()?.label ?? placeholder() ?? "" }}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
    </button>
    <select
      aria-hidden="true"
      tabindex="-1"
      [attr.name]="name() || null"
      [required]="required()"
      [disabled]="isDisabled()"
      style="position: absolute; border: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap"
      (change)="onNativeChange($event)"
    >
      <option value=""></option>
      @for (o of options(); track $index) {
        <option [value]="o.value" [selected]="o.value === current()">{{ o.label }}</option>
      }
    </select>
    @if (errorMessage()) {
      <p [id]="errorId" class="zen-text-xs zen-text-zen-error zen-mt-1">{{ errorMessage() }}</p>
    }

    <ng-template #list>
      @if (canScrollUp()) {
        <div aria-hidden="true" [class]="scrollButtonClass" (pointerdown)="$event.preventDefault()" (pointermove)="autoScroll(-1)" (pointerleave)="stopAutoScroll()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15" /></svg>
        </div>
      }
      <div
        #viewport
        role="presentation"
        data-zen-select-viewport
        class="zen-p-1"
        style="position: relative; flex: 1 1 0%; overflow: hidden auto; scrollbar-width: none"
        [style.min-width.px]="triggerWidth()"
        (scroll)="measureScroll()"
      >
        @for (o of options(); track $index; let i = $index) {
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -- the panel's keydown (MenuLayer.onKeydown) turns Enter/Space on an option into this click -->
          <div
            role="option"
            [attr.aria-labelledby]="layer.contentId + '-' + i"
            [attr.aria-selected]="o.value === current() && highlighted() === o.value"
            [attr.data-state]="o.value === current() ? 'checked' : 'unchecked'"
            [attr.data-highlighted]="highlighted() === o.value ? '' : null"
            [attr.data-disabled]="o.disabled ? '' : null"
            [attr.aria-disabled]="o.disabled || null"
            [attr.data-value]="o.value"
            [attr.tabindex]="o.disabled ? null : -1"
            [class]="itemClass"
            (focus)="highlighted.set(o.value)"
            (blur)="highlighted.set(null)"
            (pointermove)="onOptionPointerMove($event, o)"
            (pointerleave)="onOptionPointerLeave($event)"
            (click)="choose(o)"
          >
            <span class="zen-absolute zen-start-2 zen-flex zen-h-3.5 zen-w-3.5 zen-items-center zen-justify-center">
              @if (o.value === current()) {
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
              }
            </span>
            <span [id]="layer.contentId + '-' + i">{{ o.label }}</span>
          </div>
        }
      </div>
      @if (canScrollDown()) {
        <div aria-hidden="true" [class]="scrollButtonClass" (pointerdown)="$event.preventDefault()" (pointermove)="autoScroll(1)" (pointerleave)="stopAutoScroll()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
        </div>
      }
    </ng-template>
  `,
})
export class Select implements OnInit, MenuRootApi, ControlValueAccessor, FormValueControl<string | null> {
  readonly options = input<SelectOption[]>([]);
  /** Two-way: `[(value)]`. null when nothing is chosen. */
  readonly value = model<string | null>(null);
  readonly defaultValue = input<string>();
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input<string>("");
  /** A label above the trigger, associated with it. */
  readonly label = input<string>();
  /** An error under the trigger; marks it invalid and describes it. */
  readonly errorMessage = input<string>();
  /** Marked invalid without a message (the form shows its own). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Open the list when the select mounts, as an inline editor does. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** Lands on the trigger, so `<label for>` names the control. */
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onChange`: the chosen value string, or null when cleared. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the hidden <select>'s own change is stopped at source.
  readonly change = output<string | null>();
  /** The list opened or closed. */
  readonly openChange = output<boolean>();

  private readonly triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>("trigger");
  private readonly list = viewChild.required<TemplateRef<unknown>>("list");
  private readonly viewport = viewChild<ElementRef<HTMLElement>>("viewport");

  /** @internal */
  readonly isOpen = signal(false);
  /** @internal */
  usingKeyboard = false;
  /** @internal */
  readonly rtl = (): boolean => getComputedStyle(this.triggerRef().nativeElement).direction === "rtl";

  protected readonly errorId = uniqueId("zen-select-error");
  private readonly autoId = uniqueId("zen-select-trigger");
  /** `zenFormControl` on <zen-select>: its id, description and state land on the trigger. */
  protected readonly formControl = inject(FORM_CONTROL, { self: true, optional: true });
  private readonly claimed = this.formControl?.claim(["id", "describedBy", "invalid"]);
  protected readonly triggerId = computed(() => this.formControl?.id() ?? this.id() ?? this.autoId);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isInvalid = computed(() => !!this.errorMessage() || this.invalid() || !!this.formControl?.invalid());
  protected readonly describedBy = computed(
    () => [this.errorMessage() ? this.errorId : null, this.formControl?.describedBy()].filter(Boolean).join(" ") || null,
  );
  /** The value shown: a value no option has shows the placeholder (React). */
  protected readonly current = computed(() => {
    const v = this.value();
    return v !== null && this.options().some((o) => o.value === v) ? v : null;
  });
  protected readonly chosen = computed(() => this.options().find((o) => o.value === this.current()) ?? null);
  protected readonly highlighted = signal<string | null>(null);
  protected readonly triggerWidth = signal(0);
  protected readonly canScrollUp = signal(false);
  protected readonly canScrollDown = signal(false);

  protected readonly hostClasses = computed(() => cn("zen-block", this.userClass()));
  protected readonly triggerClasses = cn(TRIGGER);
  protected readonly itemClass = cn(ITEM);
  protected readonly scrollButtonClass = "zen-flex zen-cursor-default zen-items-center zen-justify-center zen-py-1";

  private readonly content: MenuContentSpec = {
    template: null as unknown as TemplateRef<unknown>,
    side: (): Side => "bottom",
    align: (): Align => "start",
    sideOffset: () => 0,
    alignOffset: () => 0,
    avoidCollisions: () => true,
    loop: () => false,
    classes: () => cn(CONTENT),
  };

  /** @internal */
  readonly layer: MenuLayer = new MenuLayer({
    overlay: inject(Overlay),
    injector: inject(Injector),
    vcr: inject(ViewContainerRef),
    root: () => this,
    parent: null,
    origin: () => this.triggerRef().nativeElement,
    labelledBy: () => null, // Radix's listbox carries none; the trigger is the named control
    requestClose: () => this.setOpen(false),
    modal: () => true,
    onOutside: () => this.setOpen(false),
    insideElements: () => [this.triggerRef().nativeElement],
    panelRole: "listbox",
    itemSelector: '[role="option"]',
    initialFocus: () => {
      const panel = this.layer.panel;
      if (!panel) return null;
      const v = this.current();
      const chosen = v === null ? null : panel.querySelector<HTMLElement>(`[role="option"][data-value="${CSS.escape(v)}"]`);
      return chosen && !chosen.hasAttribute("data-disabled") ? chosen : (this.layer.items()[0] ?? null);
    },
  });

  private search = "";
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private scrollTimer: ReturnType<typeof setInterval> | undefined;
  private onChangeFn: (v: string | null) => void = () => {};
  private onTouchedFn: () => void = () => {};
  private readonly injector = inject(Injector);

  constructor() {
    effect(() => {
      const open = this.isOpen();
      untracked(() => (open ? this.show() : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => {
      this.layer.hide();
      clearTimeout(this.searchTimer);
      clearInterval(this.scrollTimer);
    });
  }

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled select once; it does not emit (React).
    const d = this.defaultValue();
    if (d !== undefined && this.value() === null) seedModel(this.value, d);
    if (this.defaultOpen()) afterNextRender(() => this.setOpen(true), { injector: this.injector });
  }

  /** Focus the trigger. */
  focus(): void {
    this.triggerRef().nativeElement.focus();
  }

  /** @internal */
  closeAll(): void {
    this.setOpen(false);
  }

  private setOpen(open: boolean): void {
    if (this.isOpen() === open || (open && this.isDisabled())) return;
    this.isOpen.set(open);
    this.openChange.emit(open);
  }

  /** Whether the list has been shown since the last hide: the effect's first run is a "hide" too. */
  private shown = false;

  private show(): void {
    this.shown = true;
    (this.content as { template: TemplateRef<unknown> }).template = this.list();
    this.layer.content = this.content;
    this.triggerWidth.set(this.triggerRef().nativeElement.getBoundingClientRect().width);
    this.layer.show();
    afterNextRender(() => this.measureScroll(), { injector: this.injector });
  }

  private hide(): void {
    // Closing a list that never opened (the effect's first run, at page load)
    // must not move focus: it put focus on the first Select of a page whose
    // focus was still on <body> (measured on PhoneInput and both pickers).
    if (!this.shown) return;
    this.shown = false;
    const hadFocus = this.layer.containsFocusTarget(document.activeElement ?? document.body);
    this.stopAutoScroll();
    this.layer.hide();
    // Radix Select always hands focus back to its trigger.
    if (hadFocus || document.activeElement === document.body) this.triggerRef().nativeElement.focus({ preventScroll: true });
  }

  protected choose(o: SelectOption): void {
    if (o.disabled) return;
    this.commit(o.value);
    this.setOpen(false);
  }

  private commit(v: string | null): void {
    if (v === this.value()) return;
    this.value.set(v);
    this.onChangeFn(v);
    this.change.emit(v);
  }

  // ---- trigger ---------------------------------------------------------------

  protected onTriggerPointerDown(e: PointerEvent): void {
    this.lastPointerWasMouse = e.pointerType === "mouse";
    if (this.isDisabled() || e.button !== 0 || e.ctrlKey || e.pointerType !== "mouse") return;
    this.usingKeyboard = false;
    // Radix: the mouse opens on press; keep the trigger from stealing focus first.
    e.preventDefault();
    this.triggerRef().nativeElement.focus({ preventScroll: true });
    this.setOpen(!this.isOpen());
  }

  /** Touch and pen open on click (Radix), so a scroll gesture does not. */
  private lastPointerWasMouse = false;
  protected onTriggerClick(): void {
    if (this.lastPointerWasMouse || this.isDisabled()) return;
    this.setOpen(true);
  }

  protected onTriggerKeydown(e: KeyboardEvent): void {
    this.lastPointerWasMouse = false;
    if (this.isDisabled()) return;
    const typing = this.search !== "";
    const modifier = e.ctrlKey || e.altKey || e.metaKey;
    if (e.key.length === 1 && !modifier && !(e.key === " " && !typing)) {
      // Typeahead on the closed trigger changes the value outright (Radix).
      this.typeahead(e.key);
      if (e.key === " ") e.preventDefault();
      return;
    }
    if ([" ", "Enter", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      this.usingKeyboard = true;
      this.setOpen(true);
    }
  }

  private typeahead(char: string): void {
    this.search += char;
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => (this.search = ""), TYPEAHEAD_RESET_MS);
    const enabled = this.options().filter((o) => !o.disabled);
    const current = enabled.findIndex((o) => o.value === this.current());
    const i = typeaheadIndex(
      enabled.map((o) => o.label),
      this.search,
      current,
    );
    if (i >= 0) this.commit(enabled[i].value);
  }

  protected onBlur(): void {
    if (this.isOpen()) return;
    this.touched.set(true);
    this.onTouchedFn();
  }

  /** Browser autofill writes the hidden <select>; take its value, and stop the DOM change reaching `(change)` listeners. */
  protected onNativeChange(e: Event): void {
    e.stopPropagation();
    const v = (e.target as HTMLSelectElement).value;
    this.commit(v === "" && !this.options().some((o) => o.value === "") ? null : v);
  }

  // ---- options ---------------------------------------------------------------

  protected onOptionPointerMove(e: PointerEvent, o: SelectOption): void {
    if (e.pointerType !== "mouse") return;
    this.usingKeyboard = false;
    const el = e.currentTarget as HTMLElement;
    if (o.disabled) this.layer.focusPanel();
    else if (document.activeElement !== el) el.focus({ preventScroll: true });
  }

  protected onOptionPointerLeave(e: PointerEvent): void {
    if (e.pointerType === "mouse") this.layer.focusPanel();
  }

  protected measureScroll(): void {
    const vp = this.viewport()?.nativeElement;
    if (!vp) return;
    this.canScrollUp.set(vp.scrollTop > 0);
    this.canScrollDown.set(Math.ceil(vp.scrollTop) < vp.scrollHeight - vp.clientHeight);
  }

  protected autoScroll(direction: 1 | -1): void {
    if (this.scrollTimer !== undefined) return;
    this.scrollTimer = setInterval(() => {
      const vp = this.viewport()?.nativeElement;
      const step = vp?.querySelector<HTMLElement>('[role="option"]')?.offsetHeight ?? 32;
      if (vp) vp.scrollTop += direction * step;
      this.measureScroll();
    }, SCROLL_TICK_MS);
  }

  protected stopAutoScroll(): void {
    clearInterval(this.scrollTimer);
    this.scrollTimer = undefined;
  }

  // ---- ControlValueAccessor --------------------------------------------------

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" ? v : null);
  }
  registerOnChange(fn: (v: string | null) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

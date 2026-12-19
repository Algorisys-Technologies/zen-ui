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
  linkedSignal,
  model,
  signal,
  viewChild,
  type OnInit,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { provideValueAccessor } from "../../lib/value-accessor";
import { uniqueId } from "../../lib/id";
import { FORM_CONTROL } from "../../lib/form-control";

export type RadioSize = "sm" | "md" | "lg";

/**
 * What a RadioGroup needs from an option: RadioGroupItem and SelectableCard
 * both are one. Not exported from the package.
 * @internal
 */
export interface RadioGroupOption {
  readonly host: HTMLElement;
  readonly value: () => string;
  readonly isDisabled: () => boolean;
  button(): HTMLButtonElement | undefined;
  focus(): void;
}

const ITEM_SIZES: Record<RadioSize, string> = {
  sm: "zen-h-3.5 zen-w-3.5",
  md: "zen-h-4 zen-w-4",
  lg: "zen-h-5 zen-w-5",
};

/** Radix's RovingFocusGroup key map. */
const FOCUS_INTENT: Record<string, "prev" | "next" | "first" | "last"> = {
  ArrowLeft: "prev",
  ArrowUp: "prev",
  ArrowRight: "next",
  ArrowDown: "next",
  PageUp: "first",
  Home: "first",
  PageDown: "last",
  End: "last",
};
const ARROW_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

/**
 * RadioGroup + RadioGroupItem — the Angular port of React's Radix-backed pair.
 *
 *   <zen-radio-group [(value)]="plan" label="Plan">
 *     <zen-radio-group-item value="free" label="Free" />
 *     <zen-radio-group-item value="pro" id="pro" /> <label for="pro">Pro</label>
 *   </zen-radio-group>
 *   <zen-radio-group [formControl]="plan">   ·   <zen-radio-group [formField]="f.plan">
 *
 * Same DOM contract as Radix: role=radiogroup with aria-required /
 * aria-orientation / data-disabled; each item a `<button role="radio">` with
 * aria-checked and `data-state="checked|unchecked"`. ONE tab stop (the last
 * focused item, else the checked one, else the first enabled); arrow keys move
 * focus AND select, wrapping unless `loop` is false, Left/Right flipped in RTL;
 * Home/End/PageUp/PageDown move focus without selecting; Space selects, Enter
 * does not (WAI-ARIA). `orientation` limits the arrows to one axis, as Radix.
 *
 * Inside a <form> each item renders Radix's "bubble input" — a visually hidden
 * `<input type="radio">` after the button — so `name` submits the checked value
 * and `required` takes part in native validation.
 */
@Component({
  selector: "zen-radio-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  providers: [provideValueAccessor(RadioGroup)],
  host: {
    role: "radiogroup",
    "[attr.aria-required]": "required()",
    "[attr.aria-orientation]": "orientation() ?? null",
    "[attr.data-orientation]": "orientation() ?? null",
    "[attr.data-disabled]": "isDisabled() ? '' : null",
    "[attr.aria-invalid]": "ariaInvalid()",
    "[attr.dir]": "dir() ?? null",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.aria-describedby]": "describedBy()",
    "[class]": "classes()",
    "(keydown)": "onKeydown($event)",
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    <ng-template #items><ng-content /></ng-template>
    @if (framed()) {
      @if (label() !== undefined) {
        <span [id]="labelId" class="zen-text-sm zen-font-medium zen-leading-none zen-text-zen-foreground">{{ label() }}</span>
      }
      <div [class]="orientation() === 'horizontal' ? 'zen-flex zen-gap-3' : 'zen-grid zen-gap-2'">
        <ng-container [ngTemplateOutlet]="items" />
      </div>
      @if (description() !== undefined) {
        <div [id]="descriptionId" class="zen-text-xs zen-text-zen-muted-fg">{{ description() }}</div>
      }
    } @else {
      <ng-container [ngTemplateOutlet]="items" />
    }
  `,
})
export class RadioGroup implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** The checked item's value; "" when none is. Two-way: `[(value)]`. */
  readonly value = model<string>("");
  /** Seeds an uncontrolled group once. */
  readonly defaultValue = input<string>();
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  /** `zenFormControl` on this element: invalid and describedby join ours, and it leaves both to us. */
  private readonly formControl = inject(FORM_CONTROL, { self: true, optional: true });
  protected readonly isInvalid = computed(() => this.invalid() || !!this.formControl?.invalid());
  /** Under zenFormControl, "false" as well as "true" — React's FormControl writes aria-invalid={!!error}. */
  protected readonly ariaInvalid = computed(() => (this.isInvalid() ? "true" : this.formControl ? "false" : null));
  private readonly claimed = this.formControl?.claim(["invalid", "describedBy"]);
  readonly touched = model(false);
  /** Unset (Radix's default): every arrow key navigates. Set, only that axis's. */
  readonly orientation = input<"horizontal" | "vertical">();
  /** Reading direction; defaults to the inherited one. RTL flips Left/Right. */
  readonly dir = input<"ltr" | "rtl">();
  /** Wrap from the last item to the first. */
  readonly loop = input(true, { transform: booleanAttribute });
  /** Names the group — the question the options answer. Wired to aria-labelledby. */
  readonly label = input<string>();
  /** Help text under the options, wired to aria-describedby. */
  readonly description = input<string>();
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal The value in force: the bound one, or what the user picked since. */
  readonly selected = linkedSignal(() => this.value());
  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly items = signal<RadioGroupOption[]>([]);
  private readonly lastFocused = signal<RadioGroupOption | null>(null);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;

  protected readonly labelId = uniqueId("zen-radio-group-label");
  protected readonly descriptionId = uniqueId("zen-radio-group-description");
  protected readonly framed = computed(() => this.label() !== undefined || this.description() !== undefined);
  protected readonly labelledBy = computed(
    () => [this.ariaLabelledby(), this.label() !== undefined ? this.labelId : undefined].filter(Boolean).join(" ") || null,
  );
  protected readonly describedBy = computed(
    () =>
      [this.ariaDescribedby(), this.description() !== undefined ? this.descriptionId : undefined, this.formControl?.describedBy()]
        .filter(Boolean)
        .join(" ") || null,
  );
  protected readonly classes = computed(() =>
    cn(this.framed() ? "zen-flex zen-flex-col zen-gap-2" : "zen-grid zen-gap-2", this.userClass()),
  );

  /** @internal Which item holds the group's single tab stop. */
  readonly tabStop = computed(() => {
    const enabled = this.ordered().filter((i) => !i.isDisabled());
    const last = this.lastFocused();
    if (last && enabled.includes(last)) return last;
    return enabled.find((i) => i.value() === this.selected()) ?? enabled[0] ?? null;
  });

  private initial = "";
  private onChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Radix: a form's reset restores the value the group mounted with.
    afterNextRender(() => {
      const form = this.host.closest("form");
      if (!form) return;
      const reset = () => this.select(this.initial, true);
      form.addEventListener("reset", reset);
      destroyRef.onDestroy(() => form.removeEventListener("reset", reset));
    });
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") this.selected.set(d);
    this.initial = this.selected();
  }

  /** @internal */
  register(item: RadioGroupOption): void {
    this.items.update((list) => [...list, item]);
  }
  /** @internal */
  unregister(item: RadioGroupOption): void {
    this.items.update((list) => list.filter((i) => i !== item));
    if (this.lastFocused() === item) this.lastFocused.set(null);
  }
  /** @internal */
  itemFocused(item: RadioGroupOption): void {
    this.lastFocused.set(item);
  }

  /** @internal Check an item. `force` lets a form reset clear the selection. */
  select(value: string, force = false): void {
    if ((this.isDisabled() && !force) || this.selected() === value) return;
    this.selected.set(value);
    this.value.set(value);
    this.onChange(value);
  }

  /** Items in document order — registration order is creation order, not DOM order. */
  private ordered(): RadioGroupOption[] {
    return [...this.items()].sort((a, b) =>
      a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
  }

  private direction(): "ltr" | "rtl" {
    return this.dir() ?? (getComputedStyle(this.host).direction === "rtl" ? "rtl" : "ltr");
  }

  protected onKeydown(e: KeyboardEvent): void {
    const enabled = this.ordered().filter((i) => !i.isDisabled());
    const current = enabled.find((i) => i.button() === e.target);
    if (!current) return;
    let key = e.key;
    if (this.direction() === "rtl") key = key === "ArrowLeft" ? "ArrowRight" : key === "ArrowRight" ? "ArrowLeft" : key;
    const orientation = this.orientation();
    if (orientation === "vertical" && (key === "ArrowLeft" || key === "ArrowRight")) return;
    if (orientation === "horizontal" && (key === "ArrowUp" || key === "ArrowDown")) return;
    const intent = FOCUS_INTENT[key];
    if (!intent || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    let candidates = enabled;
    if (intent === "last") candidates = [...enabled].reverse();
    else if (intent === "prev" || intent === "next") {
      if (intent === "prev") candidates = [...enabled].reverse();
      const at = candidates.indexOf(current);
      candidates = this.loop()
        ? candidates.map((_, i) => candidates[(at + 1 + i) % candidates.length]!)
        : candidates.slice(at + 1);
    }
    const target = candidates[0];
    if (!target || target === current) return;
    target.focus();
    // Radix: an item reached by an ARROW key is checked; Home/End only move focus.
    if (ARROW_KEYS.includes(e.key)) this.select(target.value());
  }

  /** Focus the group's tab stop (signal forms call this to focus a field). */
  focus(): void {
    this.tabStop()?.focus();
  }

  protected onFocusOut(e: FocusEvent): void {
    if (this.host.contains(e.relatedTarget as Node | null)) return;
    this.touched.set(true);
    this.onTouched();
  }

  writeValue(v: unknown): void {
    const s = typeof v === "string" ? v : "";
    this.selected.set(s);
    this.value.set(s);
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

/**
 * One option. The host is a `display: contents` wrapper so a caller's `id`,
 * `aria-label`, `aria-labelledby` and `class` land on the `<button role="radio">`
 * — a labelable element, so `<label for={id}>` names AND checks it.
 * `label` wraps the radio in a `<label>` with the text, as React does.
 */
@Component({
  selector: "zen-radio-group-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    style: "display: contents",
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
  },
  template: `
    <ng-template #radio>
      <button
        #btn
        type="button"
        role="radio"
        [attr.id]="id() ?? null"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="ariaLabelledby() ?? null"
        [attr.aria-checked]="checked()"
        [attr.data-state]="checked() ? 'checked' : 'unchecked'"
        [attr.data-disabled]="isDisabled() ? '' : null"
        [disabled]="isDisabled()"
        [attr.value]="value()"
        [attr.tabindex]="group.tabStop() === this ? 0 : -1"
        [class]="classes()"
        (click)="group.select(value())"
        (focus)="group.itemFocused(this)"
        (keydown.enter)="$event.preventDefault()"
      >
        @if (checked()) {
          <span data-state="checked" class="zen-flex zen-items-center zen-justify-center">
            <span class="zen-block zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-primary"></span>
          </span>
        }
      </button>
      @if (isFormControl()) {
        <!-- Radix's bubble input: native form submission and validation. -->
        <input
          type="radio"
          aria-hidden="true"
          tabindex="-1"
          [attr.name]="group.name() || null"
          [value]="value()"
          [checked]="checked()"
          [required]="group.required()"
          [disabled]="isDisabled()"
          [class]="bubbleClasses()"
          style="position: absolute; pointer-events: none; opacity: 0; margin: 0; transform: translateX(-100%)"
        />
      }
    </ng-template>
    @if (label() !== undefined) {
      <!-- The radio <button> (labelable) arrives through the outlet, which the rule cannot see. -->
      <!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
      <label class="zen-inline-flex zen-items-center zen-gap-2 zen-text-sm">
        <ng-container [ngTemplateOutlet]="radio" />
        <span>{{ label() }}</span>
      </label>
    } @else {
      <ng-container [ngTemplateOutlet]="radio" />
    }
  `,
})
export class RadioGroupItem implements OnInit, RadioGroupOption {
  protected readonly group = inject(RadioGroup);
  /** @internal */
  readonly host = inject(ElementRef).nativeElement as HTMLElement;
  readonly value = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly size = input<RadioSize>("md");
  /** The option's text: wraps the radio in a <label>, so the text names and checks it. */
  readonly label = input<string>();
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly btn = viewChild<ElementRef<HTMLButtonElement>>("btn");
  /** Radix renders the bubble input only inside a form. */
  protected readonly isFormControl = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.group.isDisabled() || this.disabled());
  protected readonly checked = computed(() => this.group.selected() === this.value());
  protected readonly classes = computed(() =>
    cn(
      // zen-p-0: a <button>'s default padding is 1px 6px, which left a 16px
      // radio 2px of content width and squeezed the dot into a 2×8 bar.
      "zen-aspect-square zen-p-0 zen-rounded-zen-full zen-border zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-text-zen-primary",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      "data-[state=checked]:zen-border-zen-primary",
      ITEM_SIZES[this.size()],
      this.userClass(),
    ),
  );
  protected readonly bubbleClasses = computed(() => ITEM_SIZES[this.size()]);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.group.unregister(this));
    afterNextRender(() => this.isFormControl.set(!!this.host.closest("form")));
  }

  /** Registered once its inputs are set: the group reads `value()` (NG0950 otherwise). */
  ngOnInit(): void {
    this.group.register(this);
  }

  /** @internal */
  button(): HTMLButtonElement | undefined {
    return this.btn()?.nativeElement;
  }

  /** Focus the radio. */
  focus(): void {
    this.button()?.focus();
  }
}

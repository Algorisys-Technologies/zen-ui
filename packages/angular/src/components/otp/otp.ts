import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  type OnInit,
  type TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

/**
 * InputOTP — the Angular port of React's `<InputOTP>`: one `<input>` per
 * digit, zero dependencies.
 *
 *   <zen-input-otp [(value)]="code" [maxLength]="6" (complete)="verify($event)" />
 *   <zen-input-otp [formControl]="code" />   ·   <zen-input-otp [formField]="f.code" />
 *
 * Custom layout (compound API), as React's children:
 *
 *   <zen-input-otp [maxLength]="6">
 *     <zen-input-otp-group><input zenInputOTPSlot [index]="0" /> …</zen-input-otp-group>
 *     <zen-input-otp-separator />
 *     <zen-input-otp-group>…</zen-input-otp-group>
 *   </zen-input-otp>
 *
 * Same behaviour as React's: typing a digit advances, a letter never lands,
 * Backspace clears the slot (or, when it is empty, the previous one and moves
 * back), ←/→ follow the reading direction, a paste anywhere fills the code from
 * the first slot (digits only, through `pasteTransformer`) and focuses the last
 * digit it filled, and `complete` fires when every slot holds a digit. The first
 * slot carries `autocomplete="one-time-code"` so a phone offers the SMS code.
 *
 * React's `separator` ReactNode is a `TemplateRef` here: the default layout
 * repeats it between groups, and projected content can be placed only once.
 * React's `containerClassName` / `slotClassName` are `containerClass` /
 * `slotClass`. React's deprecated `onChange` alias is not ported: an output
 * named `change` would also fire for the native `change` event that bubbles out
 * of every digit input.
 */

/** React's otp.css, verbatim: the slot border follows the theme and the two per-instance variables. */
const OTP_CSS = `
.zen-otp-slot {
  border-width: 1px;
  border-style: solid;
  border-color: var(--zen-otp-slot-border, var(--zen-color-border));
}
.zen-otp-slot:focus {
  border-width: 2px;
  border-color: var(--zen-otp-slot-focus-border, var(--zen-color-primary));
  outline: none;
}
`;

const digitsOnly = (text: string) => text.replace(/\D/g, "");

const defaultGroupSizes = (maxLength: number): number[] => {
  if (maxLength === 6) return [3, 3];
  return [maxLength];
};

/** `maxLength="4"` as an attribute, or undefined when signal forms bind no maxLength rule. */
const optionalNumber = (v: unknown): number | undefined => (v == null || v === "" ? undefined : numberAttribute(v));

@Component({
  selector: "zen-input-otp-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class InputOTPGroup {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-items-center zen-gap-2", this.userClass()));
}

@Component({
  selector: "zen-input-otp-separator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "separator", "[class]": "classes()" },
  template: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="12" x2="18" y2="12" /></svg>
  `,
})
export class InputOTPSeparator {
  readonly userClass = input<string>("", { alias: "class" });
  // React's part is a <div>; a custom element is inline until told otherwise.
  protected readonly classes = computed(() => cn("zen-block", this.userClass()));
}

/**
 * One digit: a directive on the native `<input>`, so `id`, `name`, `aria-*`
 * and focus are the platform's. It reads and writes the code through the
 * InputOTP it sits in.
 */
@Directive({
  selector: "input[zenInputOTPSlot]",
  host: {
    type: "text",
    inputmode: "numeric",
    "[attr.autocomplete]": "index() === 0 ? 'one-time-code' : 'off'",
    "[attr.aria-label]": "label()",
    "[attr.aria-invalid]": "otp.invalid() || null",
    "[disabled]": "isDisabled()",
    "[value]": "char()",
    "[class]": "classes()",
    "(input)": "onInput()",
    "(keydown)": "onKeyDown($event)",
    "(paste)": "onPaste($event)",
    "(focus)": "el.select()",
    "(blur)": "otp.markTouched()",
  },
})
export class InputOTPSlot {
  readonly index = input.required<number, unknown>({ transform: numberAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  protected readonly otp = inject(forwardRef(() => InputOTP));
  private readonly locale = injectLocale();
  protected readonly char = computed(() => this.otp.current()[this.index()] ?? "");
  protected readonly isDisabled = computed(() => this.otp.isDisabled() || this.disabled());
  protected readonly label = computed(() => this.locale.t("otp.digit", { n: this.index() + 1, count: this.otp.length() }));
  protected readonly classes = computed(() =>
    cn(
      "zen-otp-slot zen-h-11 zen-w-11 zen-rounded-zen-md zen-bg-zen-background zen-p-0",
      "zen-text-center zen-text-base zen-font-medium zen-text-zen-foreground zen-tabular-nums",
      "zen-transition-colors",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      this.otp.slotClass(),
      this.userClass(),
    ),
  );

  constructor() {
    this.otp.register(this);
    inject(DestroyRef).onDestroy(() => this.otp.unregister(this));
  }

  protected onInput(): void {
    const index = this.index();
    const value = this.otp.current();
    const max = this.otp.length();
    const digits = this.otp.sanitize(this.el.value);
    if (digits.length > 1) {
      this.otp.applyDigits(digits);
    } else if (!digits) {
      this.otp.updateValue(value.slice(0, index) + value.slice(index + 1));
    } else {
      this.otp.updateValue((value.slice(0, index) + digits + value.slice(index + 1)).slice(0, max));
      if (index < max - 1) this.otp.focusInput(index + 1);
    }
    // React re-renders a controlled input to its state even when the state did
    // not change (a letter typed into an empty slot). A signal that did not
    // change re-renders nothing, so put the field back by hand.
    const shown = this.char();
    if (this.el.value !== shown) this.el.value = shown;
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented) return;
    const index = this.index();
    const value = this.otp.current();
    if (e.key === "Backspace") {
      e.preventDefault();
      if (this.char()) {
        this.otp.updateValue(value.slice(0, index) + value.slice(index + 1));
        return;
      }
      if (index > 0) {
        const prev = index - 1;
        this.otp.updateValue(value.slice(0, prev) + value.slice(prev + 1));
        this.otp.focusInput(prev);
      }
      return;
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    // The boxes sit in a flex row, which reverses in RTL, so the PREVIOUS box
    // is to the right there. Follow the reading direction, not the key name.
    const rtl = getComputedStyle(this.el).direction === "rtl";
    const step = (e.key === "ArrowRight") !== rtl ? 1 : -1;
    if (step === -1 && index > 0) {
      e.preventDefault();
      this.otp.focusInput(index - 1);
    } else if (step === 1 && index < this.otp.length() - 1) {
      e.preventDefault();
      this.otp.focusInput(index + 1);
    }
  }

  protected onPaste(e: ClipboardEvent): void {
    if (e.defaultPrevented) return;
    const text = e.clipboardData?.getData("text");
    if (!text) return;
    e.preventDefault();
    this.otp.applyDigits(text);
  }
}

@Component({
  selector: "zen-input-otp",
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The slot border rules are plain CSS (React ships them as otp.css). Not
  // encapsulated: the slots may be the caller's projected inputs.
  encapsulation: ViewEncapsulation.None,
  styles: OTP_CSS,
  imports: [NgTemplateOutlet, InputOTPGroup, InputOTPSeparator, InputOTPSlot],
  providers: [provideValueAccessor(InputOTP)],
  host: {
    "[class]": "classes()",
    "[style.--zen-otp-slot-border]": "borderColor() ?? null",
    "[style.--zen-otp-slot-focus-border]": "focusBorderColor() ?? null",
  },
  template: `
    <ng-content />
    @if (projected().length === 0) {
      @for (group of layout(); track $index; let gi = $index) {
        @if (gi > 0) {
          @if (separator(); as sep) {
            <ng-container [ngTemplateOutlet]="sep" />
          } @else {
            <zen-input-otp-separator />
          }
        }
        <zen-input-otp-group>
          @for (i of group; track i) {
            <input zenInputOTPSlot [index]="i" />
          }
        </zen-input-otp-group>
      }
    }
  `,
})
export class InputOTP implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** Two-way: `[(value)]` — the digits typed so far. */
  readonly value = model<string>("");
  readonly defaultValue = input<string>();
  /** Number of digits. Default 6. Typed optional: signal forms bind a `maxLength` rule into it. */
  readonly maxLength = input<number | undefined, unknown>(6, { transform: optionalNumber });
  /** The default layout's group sizes. Default: 3 + 3 for six digits, one group otherwise. */
  readonly groupSizes = input<number[]>();
  /** Drawn between the default layout's groups. Default: a dash. */
  readonly separator = input<TemplateRef<unknown>>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Bound by signal forms from the field's validity; marks every slot aria-invalid. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Transform pasted text before extracting digits. */
  readonly pasteTransformer = input<(text: string) => string>();
  /** CSS color for the default slot border. Defaults to `--zen-color-border` (theme-aware). */
  readonly borderColor = input<string>();
  /** CSS color for the focused slot border. Defaults to `--zen-color-primary`. */
  readonly focusBorderColor = input<string>();
  /** Extra classes applied to every digit input. */
  readonly slotClass = input<string>("");
  readonly containerClass = input<string>("");
  readonly userClass = input<string>("", { alias: "class" });
  /** Fired with the code when every slot holds a digit. */
  readonly complete = output<string>();

  /** @internal What the slots show: the bound value, or what was typed since. */
  readonly current = linkedSignal(() => this.value());
  /** @internal */
  readonly length = computed(() => this.maxLength() ?? 6);
  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly projected = contentChildren(InputOTPSlot, { descendants: true });
  protected readonly layout = computed(() => {
    const sizes = this.groupSizes() ?? defaultGroupSizes(this.length());
    let cursor = 0;
    return sizes.map((size) => Array.from({ length: size }, () => cursor++));
  });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-items-center zen-gap-2 has-[:disabled]:zen-opacity-50", this.containerClass(), this.userClass()),
  );

  private readonly slots = new Set<InputOTPSlot>();
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // React's onPasteCapture on the container: a paste anywhere inside, taken
    // before the slot's own handler sees it.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const onPaste = (e: ClipboardEvent) => {
      if (this.isDisabled()) return;
      const text = e.clipboardData?.getData("text");
      if (!text) return;
      const sanitized = this.sanitize(text);
      if (!sanitized) return;
      e.preventDefault();
      e.stopPropagation();
      this.applyDigits(sanitized);
    };
    host.addEventListener("paste", onPaste, true);
    inject(DestroyRef).onDestroy(() => host.removeEventListener("paste", onPaste, true));
  }

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled code once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, digitsOnly(d).slice(0, this.length()));
  }

  /** @internal */
  register(slot: InputOTPSlot): void {
    this.slots.add(slot);
  }
  /** @internal */
  unregister(slot: InputOTPSlot): void {
    this.slots.delete(slot);
  }

  /** @internal Digits only, at most maxLength, after the caller's pasteTransformer. */
  sanitize(text: string): string {
    const transform = this.pasteTransformer();
    return digitsOnly(transform ? transform(text) : text).slice(0, this.length());
  }

  /** @internal */
  updateValue(next: string): void {
    const sanitized = digitsOnly(next).slice(0, this.length());
    this.current.set(sanitized);
    this.value.set(sanitized);
    this.onChange(sanitized);
    if (sanitized.length === this.length()) this.complete.emit(sanitized);
  }

  /** @internal */
  focusInput(index: number): void {
    for (const slot of this.slots) {
      if (slot.index() === index) {
        slot.el.focus();
        slot.el.select();
        return;
      }
    }
  }

  /** @internal Replace the code with these digits and focus the last one filled. */
  applyDigits(text: string): void {
    const sanitized = this.sanitize(text);
    if (!sanitized) return;
    this.updateValue(sanitized);
    this.focusInput(Math.min(sanitized.length, this.length()) - 1);
  }

  /** @internal */
  markTouched(): void {
    this.touched.set(true);
    this.onTouched();
  }

  /** Focus the first digit. */
  focus(): void {
    this.focusInput(0);
  }

  writeValue(v: unknown): void {
    const s = typeof v === "string" ? digitsOnly(v).slice(0, this.length()) : "";
    this.current.set(s);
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

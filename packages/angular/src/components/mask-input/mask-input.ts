import {
  Directive,
  ElementRef,
  HostAttributeToken,
  type OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import {
  applyMask,
  extractRaw,
  isMaskComplete,
  maskSkeleton,
  maskSlotCount,
  type MaskRules,
} from "@algorisys/zen-ui-core/mask";
import { Input } from "../input/input";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type { MaskRules };

/**
 * MaskInput — the Angular port of React's `<MaskInput>`: one input, a fixed
 * template, and characters that can only land where they are allowed.
 *
 *   <input zenMaskInput mask="99-9999" [(value)]="code" />
 *   <input zenMaskInput mask="aa-99" [formControl]="plate" />   ·   [formField]="f.plate"
 *   <input zenMaskInput [mask]="'+\\9\\1 99999 99999'" />        escaped dialling code
 *
 * Default symbols: `9` a digit, `a` a letter, `*` either; anything else is a
 * literal the user never types and never deletes. The engine is
 * `@algorisys/zen-ui-core/mask`, shared with every binding.
 *
 * A directive on the native `<input>` carrying Input's styling (Input is a host
 * directive, so a caller's `class` merges through `cn()` as on `zenInput`).
 * `value` is the MASKED string, partial ("12-3", never "12-3___"), as React's.
 * React's `onValueChange(masked, raw, complete)` is `(valueChange)` with the
 * masked string — what `[(value)]` and the forms need — plus `(maskChange)`
 * carrying all three, since an Angular output has one argument.
 */
@Directive({
  selector: "input[zenMaskInput]",
  hostDirectives: [{ directive: Input, inputs: ["class"] }],
  providers: [provideValueAccessor(MaskInput)],
  host: {
    // Not type="tel" or similar: the mask decides what is allowed, and a type
    // that fights it (number strips leading zeros) would win.
    type: "text",
    autocomplete: "off",
    "[attr.inputmode]": "inputMode()",
    "[attr.placeholder]": "placeholderText()",
    "[attr.aria-invalid]": "invalid() ? 'true' : staticInvalid",
    "[disabled]": "isDisabled()",
    "[value]": "display()",
    "(input)": "onInput()",
    "(keydown)": "onKeyDown($event)",
    "(blur)": "touched.set(true); onTouched()",
  },
})
export class MaskInput implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** The template, e.g. "99-9999". */
  readonly mask = input.required<string>();
  /** Extra or overriding symbols. Merged with the defaults, not replacing them. */
  readonly rules = input<MaskRules>();
  /** Builds the placeholder skeleton — "__-____". Default "_". */
  readonly placeholderChar = input<string>("_");
  readonly placeholder = input<string>();
  /** Two-way: `[(value)]` — the masked string. Set "" to clear. */
  readonly value = model<string>("");
  readonly defaultValue = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Bound by signal forms from the field's validity; sets aria-invalid (Input's error border). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Every change, as React's onValueChange gives it: masked, raw, and whether every slot is filled. */
  readonly maskChange = output<{ masked: string; raw: string; complete: boolean }>();

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  /** A caller's own `aria-invalid="true"` survives the binding. */
  protected readonly staticInvalid = inject(new HostAttributeToken("aria-invalid"), { optional: true });
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** What was last entered (or bound), before formatting. */
  private readonly current = linkedSignal(() => this.value());
  /**
   * A bound value can be anything; run it through the engine so the field can
   * never display something the mask would not have produced.
   */
  protected readonly display = computed(() => this.format(this.current()));
  protected readonly placeholderText = computed(
    () => this.placeholder() ?? maskSkeleton(this.mask(), this.placeholderChar(), this.rules()),
  );
  /**
   * An all-digit mask gets the numeric keypad on a phone. Anything with a letter
   * slot must not: the user could not type the letters their own mask demands.
   */
  protected readonly inputMode = computed(() =>
    maskSlotCount(this.mask(), this.rules()) > 0 && extractRaw("a".repeat(64), this.mask(), this.rules()).length === 0
      ? "numeric"
      : "text",
  );

  private onChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled field once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, this.format(d));
  }

  private format(text: string): string {
    return applyMask(extractRaw(text, this.mask(), this.rules()), this.mask(), this.rules());
  }

  private commitRaw(raw: string): void {
    const masked = applyMask(raw, this.mask(), this.rules());
    this.current.set(masked);
    this.value.set(masked);
    this.onChange(masked);
    this.maskChange.emit({ masked, raw, complete: isMaskComplete(raw, this.mask(), this.rules()) });
    // React re-renders a controlled input to its state on every change, even
    // one the mask refused (the state did not move). A signal that did not move
    // re-renders nothing, so put the field back by hand. Writing only when it
    // differs keeps the caret where the browser left it otherwise, as React's
    // value reconciliation does.
    if (this.el.value !== masked) this.el.value = masked;
  }

  /**
   * Re-formatting whatever the field ends up holding is what makes typing,
   * pasting and deleting all arrive here as one case.
   */
  protected onInput(): void {
    this.commitRaw(extractRaw(this.el.value, this.mask(), this.rules()));
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented) return;
    // Backspace deletes a DATA character, not whatever glyph sits before the
    // caret. Left to the browser it deletes the trailing literal, the mask puts
    // it straight back, and the field jams ("+91 12345 " swallowed every
    // backspace). Literals are not the user's to delete.
    if (e.key === "Backspace" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this.commitRaw(extractRaw(this.display(), this.mask(), this.rules()).slice(0, -1));
    }
  }

  writeValue(v: unknown): void {
    const s = typeof v === "string" ? v : "";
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

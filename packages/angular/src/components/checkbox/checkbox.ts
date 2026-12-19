import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  signal,
  type OnInit,
  inject,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormCheckboxControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { provideValueAccessor } from "../../lib/value-accessor";
import { FORM_CONTROL } from "../../lib/form-control";

export type CheckboxSize = "sm" | "md" | "lg";

const BOX_SIZES: Record<CheckboxSize, string> = {
  sm: "zen-h-3.5 zen-w-3.5",
  md: "zen-h-4 zen-w-4",
  lg: "zen-h-5 zen-w-5",
};

/**
 * Checkbox — the Angular port of React's Radix-backed `<Checkbox>`.
 *
 *   <button zenCheckbox [(checked)]="agreed"></button>
 *   <button zenCheckbox [formControl]="agreed"></button>       reactive forms
 *   <button zenCheckbox [formField]="form.agreed"></button>    signal forms
 *   <button zenCheckbox [checked]="some" indeterminate></button>
 *   <button zenCheckbox name="interests" value="design"></button>  native <form>
 *
 * Same DOM as Radix: a `<button role="checkbox">` with `aria-checked` and
 * `data-state`. On the native button so `<label for="id">` names AND toggles it
 * — a `<button>` is labelable; a custom element is not (the Solid binding
 * shipped that bug, see CLAUDE.md).
 *
 * DIVERGES from React on one point: React's `checked` is
 * `boolean | "indeterminate"`; here `checked` is boolean and `indeterminate` is
 * its own input, as on a native `<input type="checkbox">`. Signal forms require
 * a checkbox control's `checked` to be a `ModelSignal<boolean>`, and the mixed
 * state is presentation, not a value a form should store. Clicking an
 * indeterminate box checks it (Radix does the same).
 */
@Component({
  selector: "button[zenCheckbox]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Checkbox)],
  host: {
    type: "button",
    role: "checkbox",
    "[class]": "classes()",
    "[attr.aria-checked]": "indeterminate() ? 'mixed' : checked()",
    "[attr.data-state]": "state()",
    "[attr.disabled]": "isDisabled() ? '' : null",
    "[attr.data-disabled]": "isDisabled() ? '' : null",
    "[attr.aria-required]": "required() || null",
    "[attr.aria-invalid]": "ariaInvalid()",
    "(click)": "toggle()",
    "(blur)": "touched.set(true); onTouched()",
    // Radix: Enter does not toggle a checkbox (WAI-ARIA says Space only).
    "(keydown.enter)": "$event.preventDefault()",
  },
  template: `
    <!-- Native form participation, as Radix's bubble input: present only when
         checked, like a native checkbox. A hidden input is not interactive
         content, so it may sit inside the button. -->
    @if (name() && checked()) {
      <input type="hidden" [name]="name()" [value]="submitValue()" />
    }
    @if (state() !== "unchecked") {
      <span class="zen-flex zen-items-center zen-justify-center zen-text-current" [attr.data-state]="state()">
        @if (state() === "indeterminate") {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" width="100%" height="100%" aria-hidden="true"><line x1="6" y1="12" x2="18" y2="12" /></svg>
        } @else {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
        }
      </span>
    }
  `,
})
export class Checkbox implements OnInit, ControlValueAccessor, FormCheckboxControl {
  readonly checked = model(false);
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly size = input<CheckboxSize>("md");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  /** Bound by signal forms from the field's validity; settable directly too. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** `zenFormControl` on this element: its invalid state joins ours, and it leaves aria-invalid to us. */
  private readonly formControl = inject(FORM_CONTROL, { self: true, optional: true });
  protected readonly isInvalid = computed(() => this.invalid() || !!this.formControl?.invalid());
  /** Under zenFormControl, "false" as well as "true" — React's FormControl writes aria-invalid={!!error}. */
  protected readonly ariaInvalid = computed(() => (this.isInvalid() ? "true" : this.formControl ? "false" : null));
  private readonly claimed = this.formControl?.claim(["invalid"]);
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });
  /** Seeds `checked` once for an uncontrolled box — React's defaultChecked. */
  readonly defaultChecked = input(false, { transform: booleanAttribute });
  /** Submitted with a native <form> when checked. Typed `string`: signal forms bind the field name into it. */
  readonly name = input<string>("");
  /**
   * What a native <form> submits for this box ("on", as a native checkbox).
   * Written `value="…"`; the member is not called `value` because signal forms
   * reserve that name on a checkbox control (it must be undefined).
   */
  readonly submitValue = input<string>("on", { alias: "value" });

  /** Disabled by a reactive/template form (setDisabledState), not by the input. */
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly state = computed(() =>
    this.indeterminate() ? "indeterminate" : this.checked() ? "checked" : "unchecked",
  );
  protected readonly classes = computed(() =>
    cn(
      "zen-peer zen-shrink-0 zen-p-0 zen-cursor-pointer zen-rounded-zen-sm zen-border zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-bg-zen-background",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      "data-[state=checked]:zen-bg-zen-primary data-[state=checked]:zen-border-zen-primary data-[state=checked]:zen-text-zen-primary-fg",
      "data-[state=indeterminate]:zen-bg-zen-primary data-[state=indeterminate]:zen-border-zen-primary data-[state=indeterminate]:zen-text-zen-primary-fg",
      BOX_SIZES[this.size()],
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    if (this.defaultChecked() && !this.checked()) this.checked.set(true);
  }

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  protected toggle(): void {
    if (this.isDisabled()) return;
    const next = this.indeterminate() ? true : !this.checked();
    this.checked.set(next);
    this.onChange(next);
  }

  writeValue(value: unknown): void {
    this.checked.set(value === true);
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}

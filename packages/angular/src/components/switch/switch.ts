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

export type SwitchSize = "sm" | "md" | "lg";

const TRACK_SIZES: Record<SwitchSize, string> = {
  sm: "zen-h-4 zen-w-7",
  md: "zen-h-5 zen-w-9",
  lg: "zen-h-6 zen-w-11",
};
const THUMB_SIZES: Record<SwitchSize, string> = {
  sm: "zen-h-3 zen-w-3 data-[state=checked]:zen-translate-x-3 data-[state=unchecked]:zen-translate-x-0.5",
  md: "zen-h-4 zen-w-4 data-[state=checked]:zen-translate-x-4 data-[state=unchecked]:zen-translate-x-0.5",
  lg: "zen-h-5 zen-w-5 data-[state=checked]:zen-translate-x-5 data-[state=unchecked]:zen-translate-x-0.5",
};

/**
 * Switch — the Angular port of React's Radix-backed `<Switch>`.
 *
 *   <button zenSwitch [(checked)]="enabled"></button>
 *   <button zenSwitch [formControl]="enabled"></button>      reactive forms
 *   <button zenSwitch [formField]="form.enabled"></button>   signal forms
 *   <button zenSwitch name="notifications" defaultChecked></button>  native <form>
 *
 * Same DOM as Radix: a `<button role="switch">` with `aria-checked`,
 * `data-state` and `value`, holding a thumb `<span>` that carries the same
 * `data-state` (its translate keys off it). On the native button, so Space AND
 * Enter toggle it (both click a button; Radix's Switch does the same — unlike
 * Checkbox, which swallows Enter), and `<label for="id">` names and toggles it.
 *
 * `checked` is a `model()` (React's `checked` + `onCheckedChange` →
 * `[(checked)]` / `(checkedChange)`); the submitted value is `submitValue`
 * aliased to `value`, because signal forms reserve `value` on a checkbox-like
 * control — see Checkbox.
 */
@Component({
  selector: "button[zenSwitch]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Switch)],
  host: {
    type: "button",
    role: "switch",
    "[class]": "classes()",
    "[attr.aria-checked]": "checked()",
    "[attr.data-state]": "state()",
    "[attr.value]": "submitValue()",
    "[attr.disabled]": "isDisabled() ? '' : null",
    "[attr.data-disabled]": "isDisabled() ? '' : null",
    "[attr.aria-required]": "required() || null",
    "[attr.aria-invalid]": "ariaInvalid()",
    "(click)": "toggle()",
    "(blur)": "touched.set(true); onTouched()",
  },
  template: `
    <!-- Native form participation, as Radix's bubble input: present only when
         checked, like a native checkbox. A hidden input is not interactive
         content, so it may sit inside the button. -->
    @if (name() && checked()) {
      <input type="hidden" [name]="name()" [value]="submitValue()" />
    }
    <span [class]="thumbClasses()" [attr.data-state]="state()"></span>
  `,
})
export class Switch implements OnInit, ControlValueAccessor, FormCheckboxControl {
  readonly checked = model(false);
  readonly size = input<SwitchSize>("md");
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
  /** Seeds `checked` once for an uncontrolled switch — React's defaultChecked. */
  readonly defaultChecked = input(false, { transform: booleanAttribute });
  /** Submitted with a native <form> when checked. Typed `string`: signal forms bind the field name into it. */
  readonly name = input<string>("");
  /**
   * What a native <form> submits while checked ("on", as Radix). Written
   * `value="…"`; the member is not called `value` because signal forms reserve
   * that name on a checkbox-like control (it must be undefined).
   */
  readonly submitValue = input<string>("on", { alias: "value" });

  /** Disabled by a reactive/template form (setDisabledState), not by the input. */
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly state = computed(() => (this.checked() ? "checked" : "unchecked"));
  protected readonly classes = computed(() =>
    cn(
      "zen-peer zen-inline-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-rounded-zen-full",
      // A native button brings its own border and padding; Radix's is reset by
      // the app's preflight, which a library cannot assume (React gets the same
      // from the consumer's reset). Without these the thumb sits off-centre.
      "zen-border-0 zen-p-0",
      "zen-transition-colors",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      "data-[state=checked]:zen-bg-zen-primary data-[state=unchecked]:zen-bg-[color:var(--zen-color-control-border,var(--zen-color-muted))]",
      TRACK_SIZES[this.size()],
      this.userClass(),
    ),
  );
  protected readonly thumbClasses = computed(() =>
    cn(
      "zen-block zen-rounded-zen-full zen-bg-zen-background zen-shadow-md zen-ring-0",
      "zen-transition-transform",
      THUMB_SIZES[this.size()],
    ),
  );

  ngOnInit(): void {
    if (this.defaultChecked() && !this.checked()) this.checked.set(true);
  }

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  protected toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.checked();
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

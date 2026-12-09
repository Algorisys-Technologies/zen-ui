import { Directive, ElementRef, afterNextRender, computed, inject, input, type OnInit } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";
import { FORM_FIELD } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";

/** Inline so it needs no network request and no icon dependency. */
const CHEVRON_URL =
  "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'/%3e%3c/svg%3e\")";

/**
 * NativeSelect — the Angular port of React's `<NativeSelect>`: a styled
 * native `<select>`.
 *
 *   <select zenNativeSelect name="dept_id" defaultValue="eng">
 *     <option value="">Choose a department</option>
 *     @for (d of departments; track d.id) { <option [value]="d.id">{{ d.name }}</option> }
 *   </select>
 *   <select zenNativeSelect [formControl]="dept">…</select>   ·   [(ngModel)]   ·   [formField]
 *
 * NOT a lesser Select: it is the platform control. It submits inside a plain
 * `<form>` with no hidden input, opens as the OS picker on a phone, and costs
 * nothing in a long list.
 *
 * ONE element, as in React: the chevron is a background image, not an
 * overlaid icon in a wrapper, so a caller's `class` lands on the control and it
 * sizes like the platform's (to its widest option — no `w-full`; pass
 * `class="zen-w-full"` when you want it). A directive on the native element,
 * like `input[zenInput]`: Angular's SelectControlValueAccessor (with
 * `[value]`/`[ngValue]` options) and signal forms' native-control support do
 * the binding.
 *
 * The chevron is host style bindings, which Angular ranks ABOVE the caller's
 * static `style` attribute — so each one defaults to the caller's own value
 * when the attribute sets it, as React's `{ ...style }` spread lets a caller
 * win. A caller's `[style.x]` binding outranks host bindings anyway.
 *
 * `defaultValue` is React's uncontrolled seed. It marks the matching option
 * `defaultSelected` (so a form reset returns to it), once in ngOnInit and again
 * after the first render, because options from an `@for` do not exist yet when
 * the directive initialises. Skipped when a form owns the value.
 */
@Directive({
  selector: "select[zenNativeSelect]",
  host: {
    "[class]": "classes()",
    "[style.background-image]": "chevron.image",
    "[style.background-repeat]": "chevron.repeat",
    "[style.background-position]": "chevron.position",
    "[style.background-size]": "chevron.size",
  },
})
export class NativeSelect implements OnInit {
  readonly userClass = input<string>("", { alias: "class" });
  /** Selects the option with this value once, for an uncontrolled select. */
  readonly defaultValue = input<string>();

  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  /** Read once: static attributes are on the element before its directives exist. */
  protected readonly chevron = ((own: CSSStyleDeclaration) => ({
    image: own.backgroundImage || CHEVRON_URL,
    repeat: own.backgroundRepeat || "no-repeat",
    position: own.backgroundPosition || "right 0.75rem center",
    size: own.backgroundSize || "1rem",
  }))(this.el.nativeElement.style);
  // Tokens, not the directive classes: importing FormField itself put signal
  // forms' runtime in every consumer's bundle (+5 kB gzip, measured).
  private readonly ownedByForm =
    !!inject(NG_VALUE_ACCESSOR, { self: true, optional: true }) || !!inject(FORM_FIELD, { self: true, optional: true });

  protected readonly classes = computed(() =>
    cn(
      // Everything Input has except the width.
      "zen-h-zen-control zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-zen-control-x zen-py-2 zen-text-sm",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      // The platform arrow is drawn in the OS's colours and ignores the
      // theme, so it is suppressed and redrawn as the background chevron.
      "zen-appearance-none zen-pe-9",
      this.userClass(),
    ),
  );

  constructor() {
    afterNextRender(() => this.seed());
  }

  ngOnInit(): void {
    this.seed();
  }

  private seeded = false;
  private seed(): void {
    const d = this.defaultValue();
    if (this.seeded || d === undefined || this.ownedByForm) return;
    const select = this.el.nativeElement;
    const option = Array.from(select.options).find((o) => o.value === d);
    if (!option) return;
    option.defaultSelected = true;
    select.value = d;
    this.seeded = true;
  }
}

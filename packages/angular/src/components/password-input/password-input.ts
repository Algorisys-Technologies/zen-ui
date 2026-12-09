import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  effect,
  input,
  linkedSignal,
  model,
  numberAttribute,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

/** A numeric attribute that may be absent: `minLength="8"` → 8, unset → undefined. */
const optionalNumber = (v: unknown): number | undefined => (v === undefined || v === null || v === "" ? undefined : numberAttribute(v));

/**
 * PasswordInput — the Angular port of React's `<PasswordInput>`: a native
 * password <input> with a show/hide toggle.
 *
 *   <zen-password-input placeholder="Password" autocomplete="current-password" />
 *   <zen-password-input [(value)]="pw" />   ·   [formControl]   ·   [formField]
 *
 * The toggle is a real `<button type="button">` — keyboard reachable,
 * labelled from the locale (`passwordInput.show` / `.hide`) and `aria-pressed`
 * reflecting whether the value is visible. `type` is owned: it flips between
 * "password" and "text".
 *
 * The host is React's wrapper <div>, so the attributes that belong to the
 * field are inputs forwarded to the <input> and stripped from the host: `id`
 * (so `<label for>` names and focuses the field), `name`, `placeholder`,
 * `autocomplete`, `required`, `readOnly`, `minLength` / `maxLength`,
 * `aria-label` / `-labelledby` / `-describedby`. A caller's `class` lands on
 * the <input>, as React's `className` does; the host's static copy is
 * replaced, so it styles nothing twice.
 */
@Component({
  selector: "zen-password-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(PasswordInput)],
  host: {
    "[attr.class]": "hostClasses",
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.autocomplete]": "null",
    "[attr.required]": "null",
    "[attr.readonly]": "null",
    "[attr.minlength]": "null",
    "[attr.maxlength]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <input
      #field
      [type]="visible() ? 'text' : 'password'"
      [attr.id]="id() ?? null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() ?? null"
      [attr.autocomplete]="autocomplete() ?? null"
      [required]="required()"
      [readOnly]="readOnly()"
      [attr.minlength]="minLength() ?? null"
      [attr.maxlength]="maxLength() ?? null"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="ariaDescribedby() ?? null"
      [attr.aria-invalid]="invalid() || null"
      [value]="current()"
      [disabled]="isDisabled()"
      [class]="fieldClasses()"
      (input)="setValue($any($event.target).value)"
      (blur)="touched.set(true); onTouched()"
    />
    <button
      type="button"
      [disabled]="isDisabled()"
      [attr.aria-label]="toggleLabel()"
      [attr.aria-pressed]="visible()"
      [class]="toggleClasses"
      (click)="visible.set(!visible())"
    >
      @if (visible()) {
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
          <line x1="2" x2="22" y1="2" y2="22" />
        </svg>
      } @else {
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      }
    </button>
  `,
})
export class PasswordInput implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** Two-way: `[(value)]` (React's `value` + `onChange`). */
  readonly value = model<string>("");
  /** Seeds an uncontrolled field once, without emitting. */
  readonly defaultValue = input<string>();
  /** Label for the reveal toggle, announced with its pressed state. Defaults to the locale's. */
  readonly showLabel = input<string>();
  readonly hideLabel = input<string>();
  /**
   * Re-mask the password this many milliseconds after it is revealed, so it
   * cannot be left on screen in plain text. Unset (or 0) keeps it until toggled.
   */
  readonly autoHideMs = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly id = input<string>();
  readonly placeholder = input<string>();
  /** React's `autoComplete`; written `autocomplete` as on a native input. */
  readonly autocomplete = input<string>();
  readonly minLength = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly maxLength = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  protected readonly visible = signal(false);
  /** What the field shows: the bound value, or what the user typed since. */
  protected readonly current = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly toggleLabel = computed(() =>
    this.visible()
      ? (this.hideLabel() ?? this.locale.t("passwordInput.hide"))
      : (this.showLabel() ?? this.locale.t("passwordInput.show")),
  );
  protected readonly hostClasses = "zen-relative zen-block zen-w-full";
  protected readonly fieldClasses = computed(() =>
    cn(
      "zen-flex zen-h-zen-control zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-ps-zen-control-x zen-pe-10 zen-py-2 zen-text-sm",
      "placeholder:zen-text-zen-muted-fg",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      this.userClass(),
    ),
  );
  protected readonly toggleClasses = cn(
    "zen-absolute zen-top-1/2 -zen-translate-y-1/2 zen-end-2",
    // A native button's own border and background; React's are reset by the
    // app's preflight, which a library cannot assume. Padding stays the
    // platform's, as React's does under preflight (measured: 1px 6px in both).
    "zen-border-0 zen-bg-transparent zen-cursor-pointer",
    "zen-inline-flex zen-items-center zen-justify-center zen-h-6 zen-w-6 zen-rounded-zen-sm",
    "zen-text-zen-muted-fg hover:zen-text-zen-foreground",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
    "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
  );

  constructor() {
    // Each reveal starts its own countdown; hiding (or destroying) clears it.
    effect((onCleanup) => {
      const ms = this.autoHideMs();
      if (!this.visible() || !ms || ms <= 0) return;
      const t = setTimeout(() => this.visible.set(false), ms);
      onCleanup(() => clearTimeout(t));
    });
  }

  private onChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled field once; it does not emit, as in React.
    const d = this.defaultValue();
    // Seeds the model itself, silently: clearing back to "" must still emit.
    if (d !== undefined && this.value() === "") seedModel(this.value, d);
  }

  protected setValue(next: string): void {
    this.current.set(next);
    this.value.set(next);
    this.onChange(next);
  }

  /** Focus the field. */
  focus(): void {
    this.field().nativeElement.focus();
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

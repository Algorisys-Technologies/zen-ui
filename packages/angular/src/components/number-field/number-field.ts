import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { roundTo } from "@algorisys/zen-ui-core/number-format";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

/** Decimal places a number is written with: 0.1 → 1, 2.25 → 2, 5 → 0. */
function places(n: number): number {
  const s = String(n);
  const e = /e-(\d+)$/.exec(s);
  if (e) return Number(e[1]) + (s.split("e")[0]!.split(".")[1]?.length ?? 0);
  return s.split(".")[1]?.length ?? 0;
}

/**
 * NumberField — the Angular port of React's `<NumberField>`: a native
 * `type="number"` input between −/+ stepper buttons.
 *
 *   <zen-number-field [(value)]="qty" [min]="0" [max]="100" [step]="1" />
 *   <zen-number-field [formControl]="qty" />   ·   <zen-number-field [formField]="f.qty" />
 *
 * Same DOM as React: wrapper, `<button>−</button>`, `<input type="number"
 * inputmode="decimal">` (role spinbutton — the platform's ArrowUp/ArrowDown
 * step it, nothing else is handled), `<button>+</button>`. The steppers clamp
 * to min/max and disable at them; their labels come from the locale
 * (`numberField.decrement` / `.increment`).
 *
 * Typing does NOT clamp per keystroke: with min 70, the "1" of "18" would
 * become 70 before the "8" arrived. While typing, only an in-range value is
 * reported; an out-of-range one stays on screen as typed and is clamped on
 * blur or Enter — Enter commits before a caller's own `(keydown)` runs, so a
 * save-on-Enter reads the clamped value. Clearing the field reports `null`.
 *
 * One deliberate difference from React: a stepper result is rounded to the
 * decimals of the value and the step, so 0.1 + 0.2 is 0.3, not
 * 0.30000000000000004 (React and Solid add the floats as they are).
 *
 * The host is the wrapper (React's `className` lands there); `id`, `name`,
 * `placeholder`, `required`, `readOnly` and `aria-label` / `-labelledby` are
 * forwarded to the <input> and stripped from the host.
 */
@Component({
  selector: "zen-number-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(NumberField)],
  host: {
    "[class]": "hostClasses()",
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
    "[attr.required]": "null",
    "[attr.readonly]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
  },
  template: `
    <button
      type="button"
      [attr.aria-label]="locale.t('numberField.decrement')"
      [disabled]="isDisabled() || atMin()"
      [class]="buttonClasses"
      (click)="stepBy(-1)"
    >−</button>
    <input
      #field
      type="number"
      inputmode="decimal"
      [attr.id]="id() ?? null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() ?? null"
      [required]="required()"
      [readOnly]="readOnly()"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-invalid]="invalid() || null"
      [attr.min]="min() ?? null"
      [attr.max]="max() ?? null"
      [attr.step]="step()"
      [value]="shown()"
      [disabled]="isDisabled()"
      [class]="fieldClasses"
      (input)="onInput($any($event.target).value)"
      (blur)="commit(); touched.set(true); onTouched()"
      (keydown.enter)="commit()"
    />
    <button
      type="button"
      [attr.aria-label]="locale.t('numberField.increment')"
      [disabled]="isDisabled() || atMax()"
      [class]="buttonClasses"
      (click)="stepBy(1)"
    >+</button>
  `,
})
export class NumberField implements OnInit, ControlValueAccessor, FormValueControl<number | null> {
  /** Two-way: `[(value)]` — React's `value` + `onValueChange`. `null` when the field is cleared. */
  readonly value = model<number | null>(null);
  /** Seeds an uncontrolled field once, without emitting. */
  readonly defaultValue = input<number>();
  readonly min = input<number | undefined>();
  readonly max = input<number | undefined>();
  readonly step = input<number>(1);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly id = input<string>();
  readonly placeholder = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  protected readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  protected readonly current = linkedSignal(() => this.value());
  /** The text being typed, until blur / Enter commits it. null: show `current`. */
  private readonly draft = signal<string | null>(null);
  protected readonly shown = computed(() => this.draft() ?? (this.current() === null ? "" : String(this.current())));
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly atMin = computed(() => {
    const min = this.min();
    const c = this.current();
    return typeof min === "number" && c !== null && c <= min;
  });
  protected readonly atMax = computed(() => {
    const max = this.max();
    const c = this.current();
    return typeof max === "number" && c !== null && c >= max;
  });
  protected readonly hostClasses = computed(() =>
    cn(
      "zen-inline-flex zen-h-zen-control zen-items-stretch zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-overflow-hidden",
      this.isDisabled() && "zen-opacity-50 zen-cursor-not-allowed",
      this.userClass(),
    ),
  );
  protected readonly buttonClasses = cn(
    "zen-px-3 zen-text-base zen-text-zen-foreground zen-bg-transparent",
    // A native button's own border; React's is reset by the app's preflight,
    // which a library cannot assume. Padding stays the platform's, as React's
    // does under preflight (measured: 1px top/bottom in both).
    "zen-border-0 zen-cursor-pointer",
    "hover:zen-bg-zen-muted disabled:zen-opacity-50 disabled:zen-cursor-not-allowed",
    "focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted",
  );
  protected readonly fieldClasses = cn(
    "zen-min-w-0 zen-flex-1 zen-text-center zen-text-sm zen-bg-transparent",
    "zen-border-x zen-border-zen-border",
    "focus:zen-outline-none focus-visible:zen-bg-zen-primary-soft",
    "disabled:zen-cursor-not-allowed",
    // hide native spinners
    "zen-[appearance:textfield] [&::-webkit-inner-spin-button]:zen-appearance-none [&::-webkit-outer-spin-button]:zen-appearance-none",
  );

  private onChange: (v: number | null) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    // Seeds the model itself, silently: clearing back to null must still emit.
    if (d !== undefined && this.value() === null) seedModel(this.value, d);
  }

  private update(next: number | null): void {
    this.current.set(next);
    this.value.set(next);
    this.onChange(next);
  }

  private clamp(n: number): number {
    const min = this.min();
    const max = this.max();
    if (typeof min === "number" && n < min) return min;
    if (typeof max === "number" && n > max) return max;
    return n;
  }

  private inRange(n: number): boolean {
    const min = this.min();
    const max = this.max();
    return (typeof min !== "number" || n >= min) && (typeof max !== "number" || n <= max);
  }

  protected onInput(v: string): void {
    this.draft.set(v);
    if (v === "") {
      this.update(null);
      return;
    }
    const n = Number(v);
    if (Number.isFinite(n) && this.inRange(n)) this.update(n);
  }

  /** Read the draft: clamp it and report it if it moved. */
  protected commit(): void {
    const draft = this.draft();
    if (draft === null) return;
    this.draft.set(null);
    if (draft === "") return;
    const n = Number(draft);
    if (!Number.isFinite(n)) return;
    const next = this.clamp(n);
    if (next !== this.current()) this.update(next);
  }

  protected stepBy(direction: 1 | -1): void {
    const base = this.current() ?? this.min() ?? 0;
    const step = this.step();
    this.update(this.clamp(roundTo(base + direction * step, Math.max(places(base), places(step)))));
  }

  /** Focus the field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  writeValue(v: unknown): void {
    const n = typeof v === "number" && Number.isFinite(v) ? v : null;
    this.draft.set(null);
    this.current.set(n);
    this.value.set(n);
  }
  registerOnChange(fn: (v: number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

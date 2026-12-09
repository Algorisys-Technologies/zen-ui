import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { type ColorOption, colorLabel, contrastingInk, normalizeHex, toColorOption } from "@algorisys/zen-ui-core/color";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { arrowStep, focusRadio } from "../survey/radio-keys";

export type ColorPaletteSize = "sm" | "md" | "lg";

const SIZES: Record<ColorPaletteSize, string> = { sm: "zen-h-6 zen-w-6", md: "zen-h-8 zen-w-8", lg: "zen-h-10 zen-w-10" };

const SWATCH = [
  "zen-inline-flex zen-items-center zen-justify-center zen-rounded-zen-sm",
  "zen-cursor-pointer zen-border zen-border-zen-border zen-p-0 zen-transition-transform",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
];

/**
 * ColorPalette — the Angular port of React's `<ColorPalette>`: a grid of
 * predefined swatches that is semantically a radiogroup, like Rating and
 * Likert — "pick one of these" whatever the options look like.
 *
 *   <zen-color-palette [colors]="['#3b82f6', '#ef4444']" [(value)]="brand" label="Accent colour" />
 *   <zen-color-palette [colors]="[{ value: '#3b82f6', label: 'Ocean' }]" [formControl]="accent" />
 *
 * The host is the radiogroup (React's <div>). Each swatch is a
 * `<button role="radio">` named by its label, else its (normalised) hex, with
 * the colour as an inline background (a class per hex is a class Uno never
 * generates) and, when chosen, a tick in black or white — whichever reads on
 * that swatch (core's `contrastingInk`). One tab stop: the chosen swatch, else
 * the first. Horizontal arrows follow reading direction, vertical ones never
 * do; Home / End jump; the ends clamp. Values are normalised, so "#FFF" and
 * "#ffffff" are one colour.
 *
 * One deliberate difference: an arrow key moves FOCUS with the choice, as
 * WAI-ARIA's radio group asks and as this binding's Rating / NPS / Likert do;
 * React leaves focus on the previous swatch, now tabindex=-1 (measured).
 */
@Component({
  selector: "zen-color-palette",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(ColorPalette)],
  host: {
    role: "radiogroup",
    "[class]": "hostClasses()",
    "[attr.aria-label]": "label() ?? null",
    "[attr.aria-disabled]": "isDisabled() || null",
    "(keydown)": "onKeydown($event)",
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    @for (o of options(); track $index; let i = $index) {
      <button
        type="button"
        role="radio"
        [attr.aria-checked]="o.hex === current()"
        [attr.aria-label]="o.name"
        [attr.title]="o.name"
        [disabled]="isDisabled()"
        [tabIndex]="o.hex === current() || (index() < 0 && i === 0) ? 0 : -1"
        [class]="swatchClass()"
        [style.background-color]="o.hex"
        (click)="choose(o.value)"
      >
        @if (o.hex === current()) {
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" [attr.stroke]="ink(o.hex)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
        }
      </button>
    }
  `,
})
export class ColorPalette implements OnInit, ControlValueAccessor, FormValueControl<string> {
  readonly colors = input<(string | ColorOption)[]>([]);
  /** Two-way: `[(value)]`. "" when nothing is chosen. */
  readonly value = model<string>("");
  readonly defaultValue = input<string>();
  /** The radiogroup's accessible name. */
  readonly label = input<string>();
  /** Swatch size. Default "md". */
  readonly size = input<ColorPaletteSize>("md");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly options = computed(() =>
    this.colors().map((c) => {
      const o = toColorOption(c);
      return { value: o.value, hex: normalizeHex(o.value) ?? o.value, name: colorLabel(o) };
    }),
  );
  /** Normalised before comparing, or "#FFF" and "#ffffff" select two swatches. */
  protected readonly current = computed(() => normalizeHex(this.value()) ?? "");
  protected readonly index = computed(() => this.options().findIndex((o) => o.hex === this.current()));
  protected readonly hostClasses = computed(() =>
    cn("zen-flex zen-flex-wrap zen-gap-1.5", this.isDisabled() && "zen-opacity-50", this.userClass()),
  );
  protected readonly swatchClass = computed(() => cn(SWATCH, this.isDisabled() && "zen-cursor-not-allowed", SIZES[this.size()]));
  protected readonly ink = contrastingInk;

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled palette once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, normalizeHex(d) ?? "");
  }

  protected choose(hex: string): void {
    if (this.isDisabled()) return;
    const next = normalizeHex(hex) ?? hex;
    this.value.set(next);
    this.onChange(next);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const options = this.options();
    const last = options.length - 1;
    const index = this.index();
    const go = (i: number): void => {
      e.preventDefault();
      const to = Math.max(0, Math.min(last, i));
      this.choose(options[to].value);
      focusRadio(this.host, to);
    };
    const step = arrowStep(e.key, this.host);
    if (step === 1 || e.key === "ArrowDown") go(index < 0 ? 0 : index + 1);
    else if (step === -1 || e.key === "ArrowUp") go(index < 0 ? 0 : index - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(last);
  }

  protected onFocusOut(e: FocusEvent): void {
    if (this.host.contains(e.relatedTarget as Node | null)) return;
    this.touched.set(true);
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" ? v : "");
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

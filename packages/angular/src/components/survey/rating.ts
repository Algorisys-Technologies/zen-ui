import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { arrowStep, focusRadio } from "./radio-keys";

type RatingSize = "sm" | "md" | "lg";

const SIZES: Record<RatingSize, number> = { sm: 16, md: 24, lg: 32 };
const GAPS: Record<RatingSize, string> = { sm: "zen-gap-0.5", md: "zen-gap-1", lg: "zen-gap-1.5" };

/** `max="3"` as an attribute, or undefined when signal forms bind no max rule. */
const optionalNumber = (v: unknown): number | undefined => (v == null || v === "" ? undefined : numberAttribute(v));

interface Step {
  value: number;
  half?: "left" | "right";
}

/**
 * Rating — the Angular port of React's `<Rating>`: a 5-star (or N-star) rating
 * input for feedback collection.
 *
 *   <zen-rating [(value)]="stars" label="Rate the support agent" />
 *   <zen-rating [formControl]="stars" />   ·   <zen-rating [formField]="f.stars" />
 *
 * A radiogroup (WAI-ARIA "Rating"): one radio per star, "1 star" … "5 stars",
 * ONE tab stop, arrows step the value. Hover previews without committing;
 * clicking the chosen star clears it unless `allowClear` is false. `allowHalf`
 * gives each star a left and a right option and steps by 0.5 — the stars stay
 * whole, the lit copy is clipped over the unlit one.
 *
 * DIVERGES from React on two points, both fixes that change nothing in LTR:
 * focus follows the checked radio on an arrow key (React leaves focus on the
 * radio it started from), and the half-star hit targets are logical
 * (`zen-start-0` / `zen-end-0`, like the fill) rather than physical, so in RTL
 * the half you click is the half that lights. React's gap classes are also
 * unprefixed (`gap-1`, which generates no CSS); here they are `zen-gap-*`, as
 * in vanilla.
 */
@Component({
  selector: "zen-rating",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Rating)],
  host: {
    role: "radiogroup",
    "[attr.aria-label]": "label() ?? null",
    "[attr.aria-disabled]": "isDisabled() || null",
    "[attr.aria-readonly]": "readOnly() || null",
    "[attr.aria-invalid]": "invalid() || null",
    "[class]": "classes()",
    "(keydown)": "onKeydown($event)",
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    @for (star of stars(); track star.n) {
      <!-- The star is drawn once and the options sit over it: two clipped halves
           side by side seam visibly down the middle of every star. -->
      <span class="zen-relative zen-inline-flex zen-p-0.5">
        <span data-star class="zen-relative zen-inline-block zen-shrink-0 zen-text-zen-border" [style.width.px]="px()" [style.height.px]="px()">
          <svg [attr.width]="px()" [attr.height]="px()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
          @if (fillOf(star.n) > 0) {
            <span data-fill class="zen-absolute zen-inset-y-0 zen-start-0 zen-overflow-hidden zen-text-zen-warning" [style.width]="fillOf(star.n) * 100 + '%'">
              <svg [attr.width]="px()" [attr.height]="px()" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
            </span>
          }
        </span>
        @for (step of star.steps; track step.value) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="current() === step.value"
            [attr.aria-label]="stepLabel(step.value)"
            [disabled]="isDisabled()"
            [tabIndex]="current() === step.value || (current() === 0 && step.value === stepSize()) ? 0 : -1"
            [class]="stepClass(step.half)"
            (click)="onClick(step.value)"
            (mouseenter)="preview(step.value)"
            (mouseleave)="preview(0)"
            (focus)="preview(0)"
          ></button>
        }
      </span>
    }
    @if (showValue()) {
      <span aria-hidden="true" [class]="valueClass()">{{ current() > 0 ? current() + " / " + count() : "—" }}</span>
    }
    @if (name()) {
      <input type="hidden" [name]="name()" [value]="current()" />
    }
  `,
})
export class Rating implements OnInit, ControlValueAccessor, FormValueControl<number> {
  /** Two-way: `[(value)]`. 0 is "not rated". */
  readonly value = model(0);
  readonly defaultValue = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Number of stars. Default 5. Typed optional: signal forms bind a `max` rule into it. */
  readonly max = input<number | undefined, unknown>(5, { transform: optionalNumber });
  /** Half-star values (0.5, 1, 1.5 …): each star becomes two options. */
  readonly allowHalf = input(false, { transform: booleanAttribute });
  /** Accessible name for the radiogroup. */
  readonly label = input<string>();
  /** A "n / max" caption beside the stars. */
  readonly showValue = input(false, { transform: booleanAttribute });
  readonly size = input<RatingSize>("md");
  /** Clicking the chosen star clears it. Default true. */
  readonly allowClear = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Display only: no clicks, keys or hover; full opacity. */
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Bound by signal forms from the field's validity; settable directly too. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Submitted with a native <form>. Typed `string`: signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly userClass = input<string>("", { alias: "class" });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly formDisabled = signal(false);
  private readonly hover = signal(0);
  /** What is shown: the bound value, or what was seeded or picked since. */
  protected readonly current = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly interactive = computed(() => !this.isDisabled() && !this.readOnly());
  protected readonly count = computed(() => this.max() ?? 5);
  protected readonly stepSize = computed(() => (this.allowHalf() ? 0.5 : 1));
  protected readonly px = computed(() => SIZES[this.size()]);
  protected readonly stars = computed(() =>
    Array.from({ length: this.count() }, (_, i): { n: number; steps: Step[] } => ({
      n: i + 1,
      steps: this.allowHalf()
        ? [
            { value: i + 0.5, half: "left" },
            { value: i + 1, half: "right" },
          ]
        : [{ value: i + 1 }],
    })),
  );
  private readonly display = computed(() => this.hover() || this.current());
  protected readonly classes = computed(() =>
    cn("zen-inline-flex zen-items-center", GAPS[this.size()], this.isDisabled() && "zen-opacity-50 zen-cursor-not-allowed", this.userClass()),
  );
  protected readonly valueClass = computed(() =>
    cn("zen-ml-1 zen-text-sm zen-font-medium zen-tabular-nums", this.current() > 0 ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg"),
  );

  private onChange: (v: number) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled rating once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.current() === 0) seedModel(this.value, d);
  }

  /** 0, 0.5 or 1 — how much of star `n` is lit. */
  protected fillOf(n: number): number {
    return Math.max(0, Math.min(1, this.display() - (n - 1)));
  }

  protected stepLabel(s: number): string {
    return `${s} ${s === 1 ? "star" : "stars"}`;
  }

  protected stepClass(half: Step["half"]): string {
    return cn(
      "zen-absolute zen-inset-y-0 zen-cursor-pointer zen-border-0 zen-bg-transparent zen-p-0",
      "zen-rounded-zen-sm",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      (this.isDisabled() || this.readOnly()) && "zen-cursor-default",
      half === "left" && "zen-start-0 zen-w-1/2",
      half === "right" && "zen-end-0 zen-w-1/2",
      !half && "zen-inset-x-0",
    );
  }

  protected preview(s: number): void {
    if (this.interactive()) this.hover.set(s);
  }

  protected onClick(s: number): void {
    if (!this.interactive()) return;
    this.update(this.allowClear() && this.current() === s ? 0 : s);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (!this.interactive()) return;
    const step = this.stepSize();
    const max = this.count();
    // Horizontal arrows follow reading direction; vertical ones never do.
    const dir = arrowStep(e.key, this.host);
    let next: number;
    if (dir === 1 || e.key === "ArrowUp") next = Math.min(max, this.current() + step);
    else if (dir === -1 || e.key === "ArrowDown") next = Math.max(0, this.current() - step);
    else if (e.key === "Home") next = step;
    else if (e.key === "End") next = max;
    else return;
    e.preventDefault();
    this.update(next);
    focusRadio(this.host, Math.max(0, Math.round(this.current() / step) - 1));
  }

  protected onFocusOut(e: FocusEvent): void {
    if (this.host.contains(e.relatedTarget as Node | null)) return;
    this.touched.set(true);
    this.onTouched();
  }

  private update(next: number): void {
    const clamped = Math.max(0, Math.min(this.count(), next));
    this.current.set(clamped);
    this.value.set(clamped);
    this.onChange(clamped);
  }

  /** Focus the radio holding the tab stop. */
  focus(): void {
    this.host.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
  }

  writeValue(v: unknown): void {
    const n = typeof v === "number" ? v : 0;
    this.current.set(n);
    this.value.set(n);
  }
  registerOnChange(fn: (v: number) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

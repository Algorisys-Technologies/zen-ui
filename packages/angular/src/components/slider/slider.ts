import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  viewChildren,
  type OnInit,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { provideValueAccessor } from "../../lib/value-accessor";

export interface SliderMark {
  value: number;
  /** Rendered under the tick. A tick with no label is just a tick. */
  label?: string;
}

type Edge = "left" | "right" | "top" | "bottom";

const PAGE_KEYS = ["PageUp", "PageDown"];
const ARROW_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
/** Radix's keys that step DOWN, per sliding direction. */
const BACK_KEYS: Record<"from-left" | "from-right" | "from-bottom" | "from-top", string[]> = {
  "from-left": ["Home", "PageDown", "ArrowDown", "ArrowLeft"],
  "from-right": ["Home", "PageDown", "ArrowDown", "ArrowRight"],
  "from-bottom": ["Home", "PageDown", "ArrowDown", "ArrowLeft"],
  "from-top": ["Home", "PageDown", "ArrowUp", "ArrowLeft"],
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const decimalCount = (v: number): number => {
  if (!Number.isFinite(v)) return 0;
  const str = v.toString();
  if (str.includes("e")) {
    const [coefficient, exponent] = str.split("e");
    return Math.max(0, (coefficient!.split(".")[1] ?? "").length - Number(exponent));
  }
  return (str.split(".")[1] ?? "").length;
};
const roundTo = (v: number, decimals: number) => {
  const r = Math.pow(10, decimals);
  return Math.round(v * r) / r;
};
const percentOf = (v: number, min: number, max: number) => (max === min ? 0 : clamp(((v - min) / (max - min)) * 100, 0, 100));

/**
 * Slider — the Angular port of React's Radix-backed `<Slider>`: one thumb or a
 * range (one thumb per value), with Radix's behaviour written out.
 *
 *   <zen-slider [(value)]="volume" [max]="100" [step]="1" aria-label="Volume" />
 *   <zen-slider [defaultValue]="[20, 80]" [step]="5" />           range
 *   <zen-slider [formControl]="price" />   ·   <zen-slider [formField]="f.price" />
 *
 * Value is always an array (`[n]`, `[lo, hi]`), as Radix: its length decides the
 * number of thumbs. Each thumb is `role="slider"` with aria-valuemin/max/now and
 * aria-orientation. Arrows ±step (Shift ×10), PageUp/PageDown ±10 steps,
 * Home moves the FIRST thumb to min and End the LAST to max (Radix does exactly
 * this); Left/Right follow reading direction, `inverted` flips the axis. Drag
 * anywhere on the track: the nearest thumb jumps there and follows the pointer.
 * `valueChange` fires live; `valueCommit` once per drag or key, with the final
 * value. Thumbs that pass each other swap, keeping the value sorted, unless
 * `minStepsBetweenThumbs` holds them apart.
 *
 * `min` and `max` are the inputs; the class members are `minValue`/`maxValue`
 * because signal forms reserve `min`/`max` for a value-typed bound (here it
 * would have to be a `number[]`).
 */
@Component({
  selector: "zen-slider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Slider)],
  host: {
    "[attr.aria-disabled]": "isDisabled()",
    "[attr.data-disabled]": "isDisabled() ? '' : null",
    "[attr.data-orientation]": "orientation()",
    "[attr.dir]": "dir() ?? null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[class]": "classes()",
    "(keydown)": "onKeydown($event)",
    "(pointerdown)": "onPointerDown($event)",
    "(pointermove)": "onPointerMove($event)",
    "(pointerup)": "onPointerUp($event)",
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    <span [class]="trackClasses" [attr.data-orientation]="orientation()" [attr.data-disabled]="isDisabled() ? '' : null">
      <span
        [class]="rangeClasses"
        [attr.data-orientation]="orientation()"
        [attr.data-disabled]="isDisabled() ? '' : null"
        [style]="rangeStyle()"
      ></span>
    </span>
    @for (v of values(); track $index) {
      <span [style]="thumbStyle(v)">
        <span
          #thumb
          role="slider"
          [attr.aria-label]="ariaLabel() || thumbLabel($index)"
          [attr.aria-labelledby]="ariaLabelledby() ?? null"
          [attr.aria-valuemin]="minValue()"
          [attr.aria-valuenow]="v"
          [attr.aria-valuetext]="valueText(v, $index)"
          [attr.aria-valuemax]="maxValue()"
          [attr.aria-orientation]="orientation()"
          [attr.data-orientation]="orientation()"
          [attr.data-disabled]="isDisabled() ? '' : null"
          [attr.tabindex]="isDisabled() ? null : 0"
          [class]="thumbClasses"
          (focus)="indexToChange = $index"
        ></span>
      </span>
      @if (isFormControl()) {
        <!-- Radix's bubble input: one per thumb, \`name[]\` for a range. -->
        <input style="display: none" [attr.name]="inputName()" [value]="v" />
      }
    }
    @if (showMarks()) {
      <!-- Outside the track on purpose: the track is overflow-hidden, so ticks at
           the ends would be sliced in half by their own container.
           pointer-events-none so a tick never eats a click meant for the track. -->
      <span aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-top-full zen-mt-1">
        @for (m of marks(); track m.value) {
          <span class="zen-absolute zen-flex zen-flex-col zen-items-center zen-gap-1" [style]="markStyle(m.value)">
            <span class="zen-h-1.5 zen-w-px zen-bg-zen-border"></span>
            @if (m.label !== undefined) {
              <span class="zen-whitespace-nowrap zen-text-xs zen-text-zen-muted-fg">{{ m.label }}</span>
            }
          </span>
        }
      </span>
    }
  `,
})
export class Slider implements OnInit, ControlValueAccessor, FormValueControl<number[]> {
  /** One number per thumb. Two-way: `[(value)]`. */
  readonly value = model<number[]>([]);
  /** Seeds an uncontrolled slider once; defaults to `[min]`. */
  readonly defaultValue = input<number[]>();
  readonly minValue = input(0, { alias: "min", transform: numberAttribute });
  readonly maxValue = input(100, { alias: "max", transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  /** Minimum distance between thumbs, in steps. */
  readonly minStepsBetweenThumbs = input(0, { transform: numberAttribute });
  readonly orientation = input<"horizontal" | "vertical">("horizontal");
  /** Fill from the far end: right-to-left (horizontal) or top-down (vertical). */
  readonly inverted = input(false, { transform: booleanAttribute });
  /** Reading direction; defaults to the inherited one. RTL fills from the right. */
  readonly dir = input<"ltr" | "rtl">();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Submitted with a native <form>: `name`, or `name[]` per thumb for a range. */
  readonly name = input<string>("");
  /**
   * Tick marks along the track, with optional labels. Decoration over the
   * scale, not the scale: `step` still decides which values are reachable.
   * Horizontal only — ignored when orientation="vertical", as in React.
   */
  readonly marks = input<SliderMark[]>();
  /**
   * What a screen reader says for a thumb's value. Without it the number is
   * read as is; a slider over labelled steps reads "3" where it means
   * "Sometimes". Becomes each thumb's `aria-valuetext`.
   */
  readonly getAriaValueText = input<(value: number, index: number) => string>();
  /** Names each THUMB (the role=slider element), not the container. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly userClass = input<string>("", { alias: "class" });
  /** Once per drag or key press, with the final value. */
  readonly valueCommit = output<number[]>();

  protected valueText(value: number, index: number): string | null {
    return this.getAriaValueText()?.(value, index) ?? null;
  }

  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private readonly thumbs = viewChildren<ElementRef<HTMLElement>>("thumb");
  /** The value in force: the bound one, or what the user set since. */
  protected readonly current = linkedSignal(() => this.value());
  protected readonly values = computed(() => this.current());
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isFormControl = signal(false);
  private readonly inheritedDir = signal<"ltr" | "rtl">("ltr");
  private readonly thumbSize = signal<{ width: number; height: number } | null>(null);

  private readonly horizontal = computed(() => this.orientation() !== "vertical");
  /** Radix's sliding direction: which edge the minimum sits on. */
  private readonly startEdge = computed<Edge>(() => {
    if (!this.horizontal()) return this.inverted() ? "top" : "bottom";
    const ltr = (this.dir() ?? this.inheritedDir()) === "ltr";
    return ltr !== this.inverted() ? "left" : "right";
  });
  private readonly endEdge = computed<Edge>(
    () => (({ left: "right", right: "left", top: "bottom", bottom: "top" }) as const)[this.startEdge()],
  );

  protected readonly inputName = computed(() =>
    this.name() ? this.name() + (this.values().length > 1 ? "[]" : "") : null,
  );
  protected readonly showMarks = computed(() => Boolean(this.marks()?.length) && this.horizontal());
  private readonly hasLabels = computed(() => Boolean(this.marks()?.some((m) => m.label !== undefined)));
  protected readonly classes = computed(() =>
    cn(
      "zen-relative zen-flex zen-w-full zen-touch-none zen-select-none zen-items-center",
      "data-[orientation=vertical]:zen-h-full data-[orientation=vertical]:zen-w-2 data-[orientation=vertical]:zen-flex-col",
      // The marks layer is absolutely positioned, so it reserves no height of
      // its own. Without this the labels sit on top of whatever follows.
      this.showMarks() && (this.hasLabels() ? "zen-mb-7" : "zen-mb-3"),
      this.userClass(),
    ),
  );
  protected readonly trackClasses = cn(
    "zen-relative zen-h-2 zen-w-full zen-grow zen-overflow-hidden zen-rounded-zen-full zen-bg-zen-muted",
    "data-[orientation=vertical]:zen-h-full data-[orientation=vertical]:zen-w-2",
  );
  protected readonly rangeClasses = cn("zen-absolute zen-h-full zen-bg-zen-primary", "data-[orientation=vertical]:zen-w-full");
  protected readonly thumbClasses = cn(
    "zen-block zen-h-5 zen-w-5 zen-rounded-zen-full zen-border-2 zen-border-zen-primary zen-bg-zen-background",
    "zen-transition-colors",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
    // data-[disabled], not React's `disabled:` — a <span> never matches :disabled.
    "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
  );

  protected readonly rangeStyle = computed(() => {
    const p = this.values().map((v) => percentOf(v, this.minValue(), this.maxValue()));
    const start = p.length > 1 ? Math.min(...p) : 0;
    const end = 100 - (p.length ? Math.max(...p) : 0);
    return { [this.startEdge()]: `${start}%`, [this.endEdge()]: `${end}%` };
  });

  /** @internal Which thumb the keyboard moves — the one focused last. */
  indexToChange = 0;
  private valuesAtSlideStart: number[] = [];
  private initialValues: number[] = [];
  private keyboard = false;
  private rect: DOMRect | undefined;
  private onChange: (v: number[]) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.isFormControl.set(!!this.host.closest("form"));
      if (getComputedStyle(this.host).direction === "rtl") this.inheritedDir.set("rtl");
      // Radix: a form's reset restores the value the slider mounted with.
      const form = this.host.closest("form");
      if (form) {
        const reset = () => this.update(this.initialValues);
        form.addEventListener("reset", reset);
        destroyRef.onDestroy(() => form.removeEventListener("reset", reset));
      }
    });
    // Radix keeps a thumb inside the track by its own size (useSize).
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver((entries) => {
        const box = entries[0]?.borderBoxSize?.[0];
        if (box) this.thumbSize.set({ width: box.inlineSize, height: box.blockSize });
      });
      effect(() => {
        ro.disconnect();
        const first = this.thumbs()[0];
        if (first) ro.observe(first.nativeElement);
      });
      destroyRef.onDestroy(() => ro.disconnect());
    }
  }

  ngOnInit(): void {
    if (this.value().length === 0) this.current.set(this.defaultValue() ?? [this.minValue()]);
    this.initialValues = this.current();
  }

  /** Radix's default thumb names: none for one, Minimum/Maximum for two, "Value i of n" beyond. */
  protected thumbLabel(index: number): string | null {
    const n = this.values().length;
    // Radix's own English defaults, which React ships unlocalised too; aria-label overrides them.
    if (n > 2) return `Value ${index + 1} of ${n}`; // i18n-ignore (Radix's default thumb name, as React)
    if (n === 2) return ["Minimum", "Maximum"][index] ?? null; // i18n-ignore (Radix's default thumb names, as React)
    return null;
  }

  protected thumbStyle(v: number): Record<string, string> {
    const percent = percentOf(v, this.minValue(), this.maxValue());
    const size = this.thumbSize()?.[this.horizontal() ? "width" : "height"];
    const direction = this.startEdge() === "left" || this.startEdge() === "bottom" ? 1 : -1;
    // Radix's getThumbInBoundsOffset: at 0% the thumb sits half its size in, at
    // 100% half its size back, so it never overhangs the track.
    const half = (size ?? 0) / 2;
    const offset = size ? (half - (percent / 50) * half * direction) * direction : 0;
    return {
      transform: this.horizontal() ? "translateX(-50%)" : "translateY(50%)",
      position: "absolute",
      [this.startEdge()]: `calc(${percent}% + ${offset}px)`,
    };
  }

  protected markStyle(v: number): Record<string, string> {
    // Along the same edge as the thumbs, so marks line up in RTL and inverted too.
    const edge = this.startEdge();
    return {
      [edge]: `${percentOf(v, this.minValue(), this.maxValue())}%`,
      transform: edge === "left" ? "translateX(-50%)" : "translateX(50%)",
    };
  }

  /** Snap to the step grid, clamp, and set thumb `at` — Radix's updateValues. */
  private updateValues(raw: number, at: number, commit = false): void {
    const min = this.minValue();
    const max = this.maxValue();
    const step = this.step();
    const snapped = roundTo(Math.round((raw - min) / step) * step + min, decimalCount(step));
    const next = clamp(snapped, min, max);
    const prev = this.values();
    const nextValues = [...prev];
    nextValues[at] = next;
    nextValues.sort((a, b) => a - b);
    const minGap = this.minStepsBetweenThumbs() * step;
    if (minGap > 0 && nextValues.length > 1) {
      const gaps = nextValues.slice(0, -1).map((v, i) => nextValues[i + 1]! - v);
      if (Math.min(...gaps) < minGap) return;
    }
    this.indexToChange = nextValues.indexOf(next);
    if (String(nextValues) === String(prev)) return;
    this.update(nextValues);
    // Radix moves focus to the thumb now holding the changed value (they swap when they cross).
    const thumb = this.thumbs()[this.indexToChange]?.nativeElement;
    thumb?.focus({ preventScroll: true, focusVisible: this.keyboard } as FocusOptions);
    this.keyboard = false;
    if (commit) this.valueCommit.emit(nextValues);
  }

  private update(next: number[]): void {
    this.current.set(next);
    this.value.set(next);
    this.onChange(next);
  }

  private valueFromPointer(e: PointerEvent): number {
    const rect = (this.rect ??= this.host.getBoundingClientRect());
    const min = this.minValue();
    const max = this.maxValue();
    let ratio: number;
    switch (this.startEdge()) {
      case "left":
        ratio = rect.width ? (e.clientX - rect.left) / rect.width : 0;
        break;
      case "right":
        ratio = rect.width ? (rect.right - e.clientX) / rect.width : 0;
        break;
      case "bottom":
        ratio = rect.height ? (rect.bottom - e.clientY) / rect.height : 0;
        break;
      case "top":
        ratio = rect.height ? (e.clientY - rect.top) / rect.height : 0;
        break;
    }
    return min + ratio * (max - min);
  }

  protected onPointerDown(e: PointerEvent): void {
    const target = e.target as HTMLElement;
    if (!this.isDisabled()) {
      this.valuesAtSlideStart = this.values();
      this.keyboard = false;
    }
    target.setPointerCapture?.(e.pointerId);
    // Focus is moved to a thumb by hand, so the browser's own is not wanted.
    e.preventDefault();
    if (this.thumbs().some((t) => t.nativeElement === target)) {
      target.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    } else if (!this.isDisabled()) {
      const v = this.valueFromPointer(e);
      const values = this.values();
      const distances = values.map((x) => Math.abs(x - v));
      const closest = values.length === 1 ? 0 : distances.indexOf(Math.min(...distances));
      this.updateValues(v, closest);
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    const target = e.target as HTMLElement;
    if (this.isDisabled() || !target.hasPointerCapture?.(e.pointerId)) return;
    this.updateValues(this.valueFromPointer(e), this.indexToChange);
  }

  protected onPointerUp(e: PointerEvent): void {
    const target = e.target as HTMLElement;
    if (!target.hasPointerCapture?.(e.pointerId)) return;
    target.releasePointerCapture(e.pointerId);
    this.rect = undefined;
    if (this.isDisabled()) return;
    const values = this.values();
    if (values[this.indexToChange] !== this.valuesAtSlideStart[this.indexToChange]) this.valueCommit.emit(values);
  }

  protected onKeydown(e: KeyboardEvent): void {
    const isStep = PAGE_KEYS.includes(e.key) || ARROW_KEYS.includes(e.key);
    if (e.key !== "Home" && e.key !== "End" && !isStep) return;
    e.preventDefault();
    if (this.isDisabled()) return;
    this.keyboard = true;
    const values = this.values();
    if (e.key === "Home") return this.updateValues(this.minValue(), 0, true);
    if (e.key === "End") return this.updateValues(this.maxValue(), values.length - 1, true);
    const sliding = { left: "from-left", right: "from-right", bottom: "from-bottom", top: "from-top" } as const;
    const back = BACK_KEYS[sliding[this.startEdge()]].includes(e.key);
    const multiplier = PAGE_KEYS.includes(e.key) || (e.shiftKey && ARROW_KEYS.includes(e.key)) ? 10 : 1;
    const at = this.indexToChange;
    const value = values[at] ?? this.minValue();
    // Radix's getNextStepValue: an off-grid value snaps to the grid first.
    const min = this.minValue();
    const step = this.step();
    const decimals = decimalCount(step);
    const fromMin = (value - min) / step;
    const nearest = Math.round(fromMin);
    const aligned = roundTo(nearest * step + min, decimals) === roundTo(value, decimals);
    const direction = back ? -1 : 1;
    const steps = aligned ? nearest + multiplier * direction : direction > 0 ? Math.ceil(fromMin) : Math.floor(fromMin);
    this.updateValues(roundTo(steps * step + min, decimals), at, true);
  }

  protected onFocusOut(e: FocusEvent): void {
    if (this.host.contains(e.relatedTarget as Node | null)) return;
    this.touched.set(true);
    this.onTouched();
  }

  /** Focus the first thumb (signal forms call this to focus a field). */
  focus(): void {
    this.thumbs()[0]?.nativeElement.focus();
  }

  writeValue(v: unknown): void {
    const next = Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : [];
    this.current.set(next.length ? next : [this.minValue()]);
    this.value.set(this.current());
  }
  registerOnChange(fn: (v: number[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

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
import { injectLocale, type MessageKey } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { arrowStep, focusRadio } from "./radio-keys";

type Bucket = "detractor" | "passive" | "promoter";

const bucketOf = (n: number): Bucket => (n <= 6 ? "detractor" : n <= 8 ? "passive" : "promoter");

const BUCKET_LABEL: Record<Bucket, MessageKey> = {
  detractor: "nps.detractor",
  passive: "nps.passive",
  promoter: "nps.promoter",
};

const SCORES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const optionalNumber = (v: unknown): number | undefined => (v == null || v === "" ? undefined : numberAttribute(v));

/**
 * NPS — the Angular port of React's `<NPS>`: the Net Promoter Score question
 * ("How likely are you to recommend us?") as a 0–10 strip.
 *
 *   <zen-nps [(value)]="score" />
 *   <zen-nps [formControl]="score" />   ·   <zen-nps [formField]="f.score" />
 *
 * Buckets follow the standard definition — 0–6 detractors, 7–8 passives,
 * 9–10 promoters — tinted soft, and the selected score takes its bucket's
 * saturated fill. `lowLabel` / `highLabel` anchor the ends; a caption names
 * the bucket of the answer (`showBucket`). A radiogroup: one tab stop, arrows
 * and Home/End. Every word comes from the locale.
 *
 * DIVERGES from React on two points. Unanswered is `null`, not React's
 * `undefined` — 0 is an answer, so there is no numeric default, and signal
 * forms reject a field whose value can be undefined (`null` is also what an
 * Angular `FormControl` resets to). And focus follows the checked radio on an
 * arrow key (see radio-keys.ts).
 */
@Component({
  selector: "zen-nps",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(NPS)],
  host: {
    role: "radiogroup",
    "[attr.aria-label]": "labelText()",
    "[attr.aria-disabled]": "isDisabled() || null",
    "[attr.aria-readonly]": "readOnly() || null",
    "[attr.aria-invalid]": "invalid() || null",
    "[class]": "classes()",
    "(keydown)": "onKeydown($event)",
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    <div class="zen-flex zen-items-center zen-gap-1 zen-overflow-x-auto">
      @for (n of scores; track n) {
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="current() === n"
          [attr.aria-label]="scoreLabel(n)"
          [disabled]="isDisabled()"
          [tabIndex]="current() === n || (current() === null && n === 0) ? 0 : -1"
          [class]="scoreClass(n)"
          (click)="pick(n)"
        >{{ n }}</button>
      }
    </div>
    <div class="zen-flex zen-justify-between zen-text-xs zen-text-zen-muted-fg zen-px-1">
      <span>{{ lowText() }}</span>
      <span>{{ highText() }}</span>
    </div>
    @if (showBucket() && current() !== null) {
      <p aria-live="polite" [class]="bucketClass()">{{ current() }} · {{ bucketText() }}</p>
    }
    @if (name() && current() !== null) {
      <input type="hidden" [name]="name()" [value]="current()" />
    }
  `,
})
export class NPS implements OnInit, ControlValueAccessor, FormValueControl<number | null> {
  /** Two-way: `[(value)]`. Null until answered (React's undefined: see the class note). */
  readonly value = model<number | null>(null);
  readonly defaultValue = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Accessible name for the radiogroup. Defaults to the locale's question. */
  readonly label = input<string>();
  /** Anchor under 0. Defaults to the locale's "Not at all likely". */
  readonly lowLabel = input<string>();
  /** Anchor under 10. Defaults to the locale's "Extremely likely". */
  readonly highLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** The "9 · Promoter" caption under the answer. Default true. */
  readonly showBucket = input(true, { transform: booleanAttribute });
  /** Bound by signal forms from the field's validity; settable directly too. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Submitted with a native <form> once answered. Typed `string`: signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly scores = SCORES;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  /** What is shown: the bound value, or what was seeded or picked since. */
  protected readonly current = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly interactive = computed(() => !this.isDisabled() && !this.readOnly());
  protected readonly labelText = computed(() => this.label() ?? this.locale.t("nps.howLikelyAreYouTo"));
  protected readonly lowText = computed(() => this.lowLabel() ?? this.locale.t("nps.notAtAllLikely"));
  protected readonly highText = computed(() => this.highLabel() ?? this.locale.t("nps.extremelyLikely"));
  protected readonly bucketText = computed(() => {
    const v = this.current();
    return v === null ? "" : this.locale.t(BUCKET_LABEL[bucketOf(v)]);
  });
  protected readonly classes = computed(() =>
    // flex (not inline-flex) + max-w-full so it fits its container; the 0–10
    // strip scrolls horizontally on narrow widths instead of clipping.
    cn("zen-flex zen-flex-col zen-gap-2 zen-max-w-full", this.isDisabled() && "zen-opacity-50", this.userClass()),
  );
  protected readonly bucketClass = computed(() => {
    const v = this.current();
    const b = v === null ? undefined : bucketOf(v);
    return cn(
      "zen-text-xs zen-mt-1 zen-m-0 zen-font-medium",
      b === "detractor" && "zen-text-zen-error",
      b === "passive" && "zen-text-zen-warning-soft-fg",
      b === "promoter" && "zen-text-zen-success",
    );
  });

  private onChange: (v: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled strip once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.current() === null) seedModel(this.value, d);
  }

  /** "0 — Not at all likely", "5", "10 — Extremely likely": the ends carry their anchors. */
  protected scoreLabel(n: number): string {
    return n === 0 ? `${n} — ${this.lowText()}` : n === 10 ? `${n} — ${this.highText()}` : String(n);
  }

  protected scoreClass(n: number): string {
    const selected = this.current() === n;
    const bucket = bucketOf(n);
    return cn(
      "zen-h-9 zen-min-w-9 zen-px-2",
      "zen-inline-flex zen-items-center zen-justify-center",
      "zen-text-sm zen-font-medium zen-tabular-nums",
      "zen-rounded-zen-sm zen-border zen-cursor-pointer zen-transition-colors",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      // unselected — soft bucket tint
      !selected && [
        "zen-bg-zen-background",
        bucket === "detractor" && "zen-border-zen-error-soft zen-text-zen-error-soft-fg hover:zen-bg-zen-error-soft",
        bucket === "passive" && "zen-border-zen-warning-soft zen-text-zen-warning-soft-fg hover:zen-bg-zen-warning-soft",
        bucket === "promoter" && "zen-border-zen-success-soft zen-text-zen-success-soft-fg hover:zen-bg-zen-success-soft",
      ],
      // selected — saturated bucket fill
      selected && [
        bucket === "detractor" && "zen-bg-zen-error zen-text-zen-error-fg zen-border-zen-error",
        bucket === "passive" && "zen-bg-zen-warning zen-text-zen-warning-fg zen-border-zen-warning",
        bucket === "promoter" && "zen-bg-zen-success zen-text-zen-success-fg zen-border-zen-success",
      ],
      (this.isDisabled() || this.readOnly()) && "zen-cursor-default",
      this.isDisabled() && "hover:!zen-bg-zen-background",
    );
  }

  protected pick(n: number): void {
    if (this.interactive()) this.update(n);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (!this.interactive()) return;
    const v = this.current();
    if (v === null) return;
    const step = arrowStep(e.key, this.host);
    let next: number;
    if (step) next = Math.max(0, Math.min(10, v + step));
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 10;
    else return;
    e.preventDefault();
    this.update(next);
    focusRadio(this.host, next);
  }

  protected onFocusOut(e: FocusEvent): void {
    if (this.host.contains(e.relatedTarget as Node | null)) return;
    this.touched.set(true);
    this.onTouched();
  }

  private update(next: number): void {
    this.current.set(next);
    this.value.set(next);
    this.onChange(next);
  }

  /** Focus the radio holding the tab stop. */
  focus(): void {
    this.host.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
  }

  writeValue(v: unknown): void {
    const n = typeof v === "number" ? v : null;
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

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  TemplateRef,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale, type MessageKey } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { arrowStep, focusRadio } from "./radio-keys";

export interface LikertOption {
  value: string;
  label: string;
  /** Short label used by the segmented layout below md. Falls back to label. */
  shortLabel?: string;
  /**
   * Custom mark for the option — an emoji, a number, or an `<ng-template>`
   * (an icon). Replaces the option's visible text in any layout. A thunk, as
   * in React, so it is evaluated where it renders.
   *
   * The output is aria-hidden and `label` stays the accessible name: a screen
   * reader announcing "slightly smiling face" instead of "Neutral" is not the
   * answer the respondent gave.
   */
  renderOption?: () => string | number | TemplateRef<unknown>;
}

type LikertLayout = "segmented" | "stacked" | "scale";

// The five-point agreement scale. Its words come from the catalogue
// (likert.<value> and likert.<value>Short), resolved where a locale is in scope.
const DEFAULT_SCALE: readonly (readonly [string, MessageKey, MessageKey])[] = [
  ["strongly_disagree", "likert.stronglyDisagree", "likert.stronglyDisagreeShort"],
  ["disagree", "likert.disagree", "likert.disagreeShort"],
  ["neutral", "likert.neutral", "likert.neutralShort"],
  ["agree", "likert.agree", "likert.agreeShort"],
  ["strongly_agree", "likert.stronglyAgree", "likert.stronglyAgreeShort"],
];

/**
 * Likert — the Angular port of React's `<Likert>`: an n-point agree/disagree
 * scale, the third leg of the survey triplet (Rating · NPS · Likert).
 *
 *   <zen-likert [(value)]="answer" question="The onboarding was easy to follow." />
 *   <zen-likert [formControl]="answer" />   ·   <zen-likert [formField]="f.answer" />
 *
 * Defaults to the standard 5-point Strongly disagree → Strongly agree scale,
 * from the locale; pass `options` for any other (frequency, importance, a
 * 3- or 7-point scale). The scale length is `options`, never markup.
 *
 * Three layouts, as React: "segmented" (default — a connected pill strip,
 * short labels below md), "stacked" (vertical radios with full labels; Up/Down
 * move) and "scale" (the mark above a radio dot, `minLabel` / `maxLabel`
 * anchoring the ends). A radiogroup named by `question`, one tab stop.
 *
 * DIVERGES from React on three points. Unanswered is `null`, not `undefined`
 * (signal forms reject a field that can be undefined; `null` is also what a
 * FormControl resets to). `renderOption` returns text or a TemplateRef rather
 * than a ReactNode. And focus follows the checked radio on an arrow key (see
 * radio-keys.ts).
 */
@Component({
  selector: "zen-likert",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Likert)],
  imports: [NgTemplateOutlet],
  host: {
    "[class]": "classes()",
    "(focusout)": "onFocusOut($event)",
    // On the host rather than the radiogroup div: the radios are its only
    // focusable content, and arrows from anywhere else in it have no meaning.
    "(keydown)": "onKeydown($event)",
    // id and aria-labelledby belong to the radiogroup (as in React); left on
    // the host too they would duplicate the id and name a role-less element.
    "[attr.id]": "null",
    "[attr.aria-labelledby]": "null",
  },
  template: `
    @if (question()) {
      <p class="zen-text-sm zen-font-medium zen-text-zen-foreground zen-m-0">{{ question() }}</p>
    }
    <div
      role="radiogroup"
      [attr.id]="id() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-label]="ariaLabelledby() ? null : question() || null"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.aria-readonly]="readOnly() || null"
      [attr.aria-invalid]="invalid() || null"
      [class]="groupClass()"
    >
      @for (opt of opts(); track opt.value; let i = $index, first = $first, last = $last) {
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="current() === opt.value"
          [attr.aria-label]="opt.label"
          [attr.title]="titleOf(opt)"
          [disabled]="isDisabled()"
          [tabIndex]="current() === opt.value || (index() < 0 && i === 0) ? 0 : -1"
          [class]="optionClass(opt.value === current(), first, last)"
          (click)="pick(opt.value)"
        >
          @switch (layout()) {
            @case ("scale") {
              <span aria-hidden="true" [class]="opt.value === current() ? markOn : markOff">
                <ng-container *ngTemplateOutlet="mark; context: { $implicit: opt }" />
              </span>
              <ng-container *ngTemplateOutlet="dot; context: { $implicit: opt.value === current() }" />
            }
            @case ("stacked") {
              <ng-container *ngTemplateOutlet="dot; context: { $implicit: opt.value === current() }" />
              @if (opt.renderOption) {
                <span aria-hidden="true"><ng-container *ngTemplateOutlet="mark; context: { $implicit: opt }" /></span>
              } @else {
                <span>{{ opt.label }}</span>
              }
            }
            @default {
              @if (opt.renderOption) {
                <span aria-hidden="true"><ng-container *ngTemplateOutlet="mark; context: { $implicit: opt }" /></span>
              } @else {
                <span class="zen-hidden md:zen-inline">{{ opt.label }}</span>
                <span class="md:zen-hidden">{{ opt.shortLabel ?? opt.label }}</span>
              }
            }
          }
        </button>
      }
    </div>
    @if (layout() === "scale" && (minLabel() || maxLabel())) {
      <!-- Captions, not controls: they name the ends of the scale and are not
           themselves answerable. -->
      <div class="zen-flex zen-items-start zen-justify-between zen-gap-4 zen-text-xs zen-text-zen-muted-fg">
        <span>{{ minLabel() }}</span>
        <span class="zen-text-end">{{ maxLabel() }}</span>
      </div>
    }
    @if (name() && current() !== null) {
      <input type="hidden" [name]="name()" [value]="current()" />
    }

    <ng-template #mark let-opt>
      @if (opt.renderOption) {
        @if (asTemplate(opt.renderOption()); as tpl) {
          <ng-container *ngTemplateOutlet="tpl" />
        } @else {
          {{ opt.renderOption() }}
        }
      } @else {
        {{ opt.label }}
      }
    </ng-template>
    <ng-template #dot let-on>
      <span aria-hidden="true" [class]="on ? dotOn : dotOff">
        @if (on) {
          <span class="zen-h-1.5 zen-w-1.5 zen-rounded-zen-full zen-bg-zen-primary-fg"></span>
        }
      </span>
    </ng-template>
  `,
})
export class Likert implements OnInit, ControlValueAccessor, FormValueControl<string | null> {
  /** Two-way: `[(value)]`. Null until answered. */
  readonly value = model<string | null>(null);
  readonly defaultValue = input<string>();
  /** Renders above the scale and names the radiogroup. */
  readonly question = input<string>();
  /** Lands on the radiogroup. */
  readonly id = input<string>();
  /** Names the radiogroup from elsewhere on the page, in place of `question`
   *  (leave `question` out and nothing is printed above the scale). */
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  /** The option set. Defaults to the locale's 5-point agreement scale. */
  readonly options = input<LikertOption[]>();
  readonly layout = input<LikertLayout>("segmented");
  /** Caption anchoring the low end. layout="scale" only; not the accessible name. */
  readonly minLabel = input<string>();
  /** Caption anchoring the high end. layout="scale" only. */
  readonly maxLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Bound by signal forms from the field's validity; settable directly too. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Submitted with a native <form> once answered. Typed `string`: signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly userClass = input<string>("", { alias: "class" });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  /** What is shown: the bound value, or what was seeded or picked since. */
  protected readonly current = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly interactive = computed(() => !this.isDisabled() && !this.readOnly());
  protected readonly opts = computed<LikertOption[]>(
    () =>
      this.options() ??
      DEFAULT_SCALE.map(([value, label, short]) => ({ value, label: this.locale.t(label), shortLabel: this.locale.t(short) })),
  );
  protected readonly index = computed(() => this.opts().findIndex((o) => o.value === this.current()));
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-2 zen-max-w-full", this.userClass()));
  protected readonly groupClass = computed(() => {
    const layout = this.layout();
    return cn(
      layout === "segmented" &&
        // scroll the scale horizontally on narrow widths (keep corner clip vertically)
        "zen-flex zen-max-w-full zen-items-stretch zen-rounded-zen-md zen-border zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-overflow-x-auto zen-overflow-y-hidden zen-bg-zen-background",
      layout === "stacked" && "zen-flex zen-flex-col zen-gap-1",
      // No border or fill: the marks are the affordance, and the ends are
      // named by the captions underneath rather than by a frame.
      layout === "scale" && "zen-flex zen-max-w-full zen-items-end zen-justify-between zen-gap-1 zen-overflow-x-auto",
      this.isDisabled() && "zen-opacity-50",
    );
  });
  protected readonly markOn = "zen-text-base zen-leading-none zen-text-zen-foreground zen-font-semibold";
  protected readonly markOff = "zen-text-base zen-leading-none zen-text-zen-muted-fg";
  protected readonly dotOn = cn(
    "zen-inline-flex zen-items-center zen-justify-center zen-h-4 zen-w-4 zen-rounded-zen-full zen-border",
    "zen-border-zen-primary zen-bg-zen-primary",
  );
  protected readonly dotOff = cn(
    "zen-inline-flex zen-items-center zen-justify-center zen-h-4 zen-w-4 zen-rounded-zen-full zen-border",
    "zen-border-[color:var(--zen-color-control-border,var(--zen-color-border))] zen-bg-zen-background",
  );

  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled scale once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.current() === null) seedModel(this.value, d);
  }

  /** The tooltip: the full label where the visible text may be short or a mark. */
  protected titleOf(opt: LikertOption): string | null {
    return this.layout() === "stacked" ? null : opt.label;
  }

  protected asTemplate(x: unknown): TemplateRef<unknown> | null {
    return x instanceof TemplateRef ? x : null;
  }

  protected optionClass(selected: boolean, isFirst: boolean, isLast: boolean): string {
    const inert = this.isDisabled() || this.readOnly();
    const interactive = !inert;
    switch (this.layout()) {
      case "scale":
        return cn(
          "zen-flex zen-flex-1 zen-flex-col zen-items-center zen-gap-1.5",
          "zen-min-w-[2.5rem] zen-px-1 zen-py-1.5 zen-rounded-zen-sm",
          "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-transition-colors",
          interactive && "hover:zen-bg-zen-muted",
          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
          inert && "zen-cursor-default",
        );
      case "stacked":
        return cn(
          "zen-flex zen-items-center zen-gap-2 zen-px-2 zen-py-1.5 zen-rounded-zen-sm",
          "zen-bg-transparent zen-border-0 zen-text-start zen-text-sm zen-cursor-pointer",
          "zen-transition-colors",
          interactive && "hover:zen-bg-zen-muted",
          selected && "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
          inert && "zen-cursor-default",
        );
      default:
        return cn(
          "zen-flex-1 zen-min-w-[3.5rem] zen-px-3 zen-py-2",
          "zen-inline-flex zen-items-center zen-justify-center",
          "zen-text-xs zen-font-medium",
          "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-transition-colors",
          !isFirst && "zen-border-l zen-border-zen-border",
          "zen-text-zen-muted-fg",
          interactive && "hover:zen-bg-zen-muted hover:zen-text-zen-foreground",
          selected && "zen-bg-zen-primary zen-text-zen-primary-fg hover:zen-bg-zen-primary hover:zen-text-zen-primary-fg",
          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
          inert && "zen-cursor-default",
          isFirst && "zen-rounded-l-zen-md",
          isLast && "zen-rounded-r-zen-md",
        );
    }
  }

  protected pick(v: string): void {
    if (this.interactive()) this.update(v);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (!this.interactive()) return;
    const i = this.index();
    if (i < 0) return;
    const opts = this.opts();
    // Stacked lays out vertically: up/down, and vertical never flips. Inline
    // lays out in a flex row, which reverses in RTL — so the horizontal keys
    // go through arrowStep rather than being compared to "ArrowRight".
    const step =
      this.layout() === "stacked" ? (e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0) : arrowStep(e.key, this.host);
    let next: number;
    if (step) next = Math.max(0, Math.min(opts.length - 1, i + step));
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = opts.length - 1;
    else return;
    e.preventDefault();
    this.update(opts[next]!.value);
    focusRadio(this.host, next);
  }

  protected onFocusOut(e: FocusEvent): void {
    if (this.host.contains(e.relatedTarget as Node | null)) return;
    this.touched.set(true);
    this.onTouched();
  }

  private update(next: string): void {
    this.current.set(next);
    this.value.set(next);
    this.onChange(next);
  }

  /** Focus the radio holding the tab stop. */
  focus(): void {
    this.host.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
  }

  writeValue(v: unknown): void {
    const s = typeof v === "string" ? v : null;
    this.current.set(s);
    this.value.set(s);
  }
  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

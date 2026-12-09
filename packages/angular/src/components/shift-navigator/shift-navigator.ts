import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { nextShift, previousShift, shiftAt, shiftWindow, type ShiftDef, type ShiftRef } from "@algorisys/zen-ui-core/shifts";
import { injectLocale } from "../locale/locale";
import { Icon } from "../icon/icon";
import { injectClock } from "../../lib/clock";
import { seedModel } from "../../lib/seed-model";
import { provideValueAccessor } from "../../lib/value-accessor";

/**
 * ShiftNavigator — the Angular port of React's step through a plant's shifts:
 * previous, next, back to now.
 *
 *   <zen-shift-navigator [shifts]="shifts" timeZone="Asia/Kolkata"
 *                        [(value)]="shift" (change)="load($event.window)" />
 *
 * Times are the plant's (`timeZone`). A night shift belongs to the day it
 * starts. With no value it shows the current shift (or the next one, in a gap).
 * "Next" stops at the current shift unless `allowFuture` is set.
 *
 * A value control: `[(value)]`, `formControlName` / `[(ngModel)]` (a CVA) and
 * signal forms' `[formField]`. React's "no value" `undefined` is `null` here.
 * React's `onChange(ref, window)` is `(change)`, emitting `{ ref, window }`
 * (an output carries one value); `(valueChange)` carries the ref alone.
 */

const STEP = [
  "zen-inline-flex zen-h-zen-control zen-aspect-square zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-cursor-pointer",
  "hover:zen-bg-zen-muted disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
];

@Component({
  selector: "zen-shift-navigator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  providers: [provideValueAccessor(ShiftNavigator)],
  host: {
    role: "group",
    "[attr.aria-label]": "groupLabel()",
    "[class]": "classes()",
    // `value` is an input; Angular would also write a static value="…" onto the host.
    "[attr.value]": "null",
  },
  template: `
    <button type="button" [class]="step" [attr.aria-label]="previousLabel()" [disabled]="isDisabled()" (click)="go(previousRef())">
      <svg zenIcon name="chevron-left" [size]="18" class="rtl:zen-rotate-180"></svg>
    </button>
    <div class="zen-flex zen-min-w-0 zen-flex-col zen-px-1" aria-live="polite">
      <span class="zen-flex zen-items-center zen-gap-2 zen-text-base zen-font-semibold zen-text-zen-foreground"
        >{{ title() }}@if (isCurrent()) {
          <span class="zen-rounded-zen-full zen-bg-zen-success-soft zen-px-2 zen-py-px zen-text-xs zen-font-medium zen-text-zen-success-soft-fg">{{
            nowWord()
          }}</span>
        }
      </span>
      <span class="zen-text-sm zen-tabular-nums zen-text-zen-muted-fg">{{ timeText() }}</span>
    </div>
    <button
      type="button"
      [class]="step"
      [attr.aria-label]="nextLabel()"
      [disabled]="nextBlocked() || isDisabled()"
      (click)="go(nextRef())"
    >
      <svg zenIcon name="chevron-right" [size]="18" class="rtl:zen-rotate-180"></svg>
    </button>
    @if (!isCurrent()) {
      <button type="button" [class]="currentStep" [disabled]="isDisabled()" (click)="go(current())">{{ currentWord() }}</button>
    }
  `,
})
export class ShiftNavigator implements OnInit, ControlValueAccessor, FormValueControl<ShiftRef | null> {
  readonly shifts = input.required<ShiftDef[]>();
  /** IANA zone the shifts are worked in. Defaults to the browser's. */
  readonly timeZone = input<string>();
  /** The shown shift; null (the default) follows the current one. */
  readonly value = model<ShiftRef | null>(null);
  /** Seeds `value` once, without emitting (React's uncontrolled start). */
  readonly defaultValue = input<ShiftRef>();
  /** React's `onChange(ref, window)`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the component renders no form control whose own change could bubble.
  readonly change = output<{ ref: ShiftRef; window: { start: number; end: number } }>();
  /** Let "next" go past the current shift. Default false. */
  readonly allowFuture = input(false, { transform: booleanAttribute });
  /** Pins the clock, for tests and screenshots. */
  readonly now = input<Date | number>();
  /** Signal forms' reserved shape; also set by a reactive form's disable(). */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly clock = injectClock(60_000);
  private readonly nowMs = computed(() => +(this.now() ?? this.clock()));
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly step = cn(STEP);
  protected readonly currentStep = cn(STEP, "zen-aspect-auto zen-px-zen-control-x zen-text-sm zen-font-medium");

  protected readonly current = computed(() => shiftAt(this.nowMs(), this.shifts(), this.timeZone(), { orNext: true }));
  private readonly shown = computed(() => this.value() ?? this.current());
  private readonly span = computed(() => {
    const v = this.shown();
    return v ? shiftWindow(v, this.shifts(), this.timeZone()) : null;
  });
  protected readonly isCurrent = computed(() => {
    const v = this.shown();
    const c = this.current();
    return !!v && !!c && v.id === c.id && v.day === c.day;
  });
  protected readonly previousRef = computed(() => {
    const v = this.shown();
    return v ? previousShift(v, this.shifts()) : null;
  });
  protected readonly nextRef = computed(() => {
    const v = this.shown();
    return v ? nextShift(v, this.shifts()) : null;
  });
  protected readonly nextBlocked = computed(() => {
    if (this.allowFuture()) return false;
    const n = this.nextRef();
    const w = n ? shiftWindow(n, this.shifts(), this.timeZone()) : null;
    return !w || w.start > this.nowMs();
  });

  protected readonly groupLabel = computed(() => this.locale.t("shifts.label"));
  protected readonly previousLabel = computed(() => this.locale.t("shifts.previous"));
  protected readonly nextLabel = computed(() => this.locale.t("shifts.next"));
  protected readonly nowWord = computed(() => this.locale.t("shifts.now"));
  protected readonly currentWord = computed(() => this.locale.t("shifts.current"));
  protected readonly title = computed(() => {
    const v = this.shown();
    const def = this.shifts().find((s) => s.id === v?.id);
    const name = def?.label ?? this.locale.t("shifts.named", { name: v?.id ?? "" });
    const span = this.span();
    const day = span
      ? new Intl.DateTimeFormat(this.locale.locale(), { weekday: "short", day: "numeric", month: "short", timeZone: this.timeZone() }).format(
          span.start,
        )
      : "";
    return `${name} · ${day}`;
  });
  protected readonly timeText = computed(() => {
    const span = this.span();
    if (!span) return "";
    const f = new Intl.DateTimeFormat(this.locale.locale(), { hour: "2-digit", minute: "2-digit", timeZone: this.timeZone() });
    return `${f.format(span.start)}–${f.format(span.end)}`;
  });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-wrap zen-items-center zen-gap-2", this.userClass()));

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
  }

  protected go(r: ShiftRef | null): void {
    if (!r) return;
    const w = shiftWindow(r, this.shifts(), this.timeZone());
    if (!w) return;
    this.value.set(r);
    this.onChangeFn(r);
    this.onTouchedFn();
    this.change.emit({ ref: r, window: w });
  }

  // ControlValueAccessor
  private onChangeFn: (v: ShiftRef | null) => void = () => {};
  private onTouchedFn: () => void = () => {};
  writeValue(v: ShiftRef | null): void {
    this.value.set(v ?? null);
  }
  registerOnChange(fn: (v: ShiftRef | null) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}

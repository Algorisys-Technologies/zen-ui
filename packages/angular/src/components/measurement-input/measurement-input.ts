import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { parseNumber } from "@algorisys/zen-ui-core/number-format";
import {
  judgeMeasurement,
  measurementScale,
  type MeasurementJudgement,
  type MeasurementSpec,
} from "@algorisys/zen-ui-core/measurement";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

const VERDICT_KEY: Record<string, MessageKey> = {
  pass: "measurement.pass",
  "warn-low": "measurement.warnLow",
  "warn-high": "measurement.warnHigh",
  "fail-low": "measurement.failLow",
  "fail-high": "measurement.failHigh",
};

const decimalsOf = (spec: MeasurementSpec) =>
  Math.max(
    0,
    ...[spec.nominal, spec.lower, spec.upper, spec.warnLower, spec.warnUpper]
      .filter((n): n is number => typeof n === "number")
      .map((n) => (String(n).split(".")[1] ?? "").length),
  );

const pct = (f: number | null) => (f === null ? null : `${f * 100}%`);

/**
 * MeasurementInput — the Angular port of React's `<MeasurementInput>`: an
 * inspection reading checked against its limits as it is typed.
 *
 *   <zen-measurement-input label="Bore diameter" unit="mm"
 *     [spec]="{ nominal: 10, lower: 9.9, upper: 10.1, warnLower: 9.95, warnUpper: 10.05 }"
 *     [(value)]="bore" (change)="record($event.value, $event.judgement.verdict)" />
 *   <zen-measurement-input … [formControl]="bore" />   ·   [formField]
 *
 * The verdict is in words with an icon, and a scale under the field shows the
 * tolerance band, the warning band inside it, the nominal and the reading
 * (core's `judgeMeasurement` / `measurementScale`, shared by every binding).
 * Input is read in the locale (`<zen-locale-provider locale="de-DE">` reads
 * "10,05"); a screen reader hears the verdict when the reading is committed
 * (Enter, or leaving a field whose text changed), not on every keystroke.
 *
 * `value` is the number (`null` when empty), two-way and the form value.
 * React's `onChange(value, judgement)` is `(change)` emitting
 * `{ value, judgement }` on every valid edit; the inner input's own native
 * `change` event is stopped at source so it never reaches that binding.
 */
@Component({
  selector: "zen-measurement-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  providers: [provideValueAccessor(MeasurementInput)],
  host: { "[class]": "hostClasses()" },
  template: `
    <label [attr.for]="fieldId" class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ label() }}</label>
    <div class="zen-flex zen-items-center zen-gap-2">
      <input
        [id]="fieldId"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        [disabled]="isDisabled()"
        [value]="text()"
        [attr.aria-invalid]="tone() === 'fail' ? 'true' : null"
        [attr.aria-describedby]="specId + ' ' + verdictId"
        [class]="fieldClasses()"
        (input)="onInput($any($event.target).value)"
        (change)="$event.stopPropagation()"
        (focus)="textAtFocus = $any($event.target).value"
        (blur)="onBlur($any($event.target).value)"
        (keydown.enter)="onEnter($any($event.target).value)"
      />
      @if (unit()) {
        <span class="zen-text-base zen-text-zen-foreground">{{ unit() }}</span>
      }
      <span [id]="verdictId" [class]="verdictClasses()">
        @if (tone()) {
          <svg zenIcon [name]="tone() === 'pass' ? 'check-circle' : tone() === 'warn' ? 'warn' : 'x-circle'" [size]="18"></svg>
        }{{ verdictText() }}@if (scale().offScale && !textInvalid()) {<span class="zen-font-normal zen-text-zen-muted-fg">&ngsp;({{ locale.t("measurement.offScale") }})</span>}
      </span>
    </div>
    <span [id]="specId" class="zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ specText() }}</span>

    @if (scale().max > scale().min) {
      <div class="zen-relative zen-mt-1 zen-h-3 zen-w-full zen-max-w-md zen-overflow-visible zen-rounded-zen-sm zen-bg-zen-error-soft" aria-hidden="true">
        <span class="zen-absolute zen-inset-y-0 zen-bg-zen-warning-soft" [style.inset-inline-start]="band().tol.start" [style.width]="band().tol.width"></span>
        <span class="zen-absolute zen-inset-y-0 zen-bg-zen-success-soft" [style.inset-inline-start]="band().warn.start" [style.width]="band().warn.width"></span>
        @if (scale().nominal !== null) {
          <span class="zen-absolute zen-inset-y-0 zen-w-px zen-bg-zen-muted-fg" [style.inset-inline-start]="at(scale().nominal)"></span>
        }
        @if (scale().value !== null) {
          <span
            data-part="marker"
            [attr.data-off-scale]="scale().offScale ? '' : null"
            [class]="markerClasses()"
            [style.inset-inline-start]="at(scale().value)"
          ></span>
        }
      </div>
    }
    <span class="zen-sr-only" aria-live="polite">{{ announced() }}</span>
  `,
})
export class MeasurementInput implements OnInit, ControlValueAccessor, FormValueControl<number | null> {
  readonly spec = input.required<MeasurementSpec>();
  readonly label = input.required<string>();
  /** Shown after the field and the limits ("mm", "Nm"). */
  readonly unit = input<string>();
  /** Decimals for the limits shown. Defaults to what the spec needs. */
  readonly precision = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === "" ? undefined : numberAttribute(v)),
  });
  /** The reading; `null` when the field is empty or not a number. Two-way: `[(value)]`. */
  readonly value = model<number | null>(null);
  /** Seeds an uncontrolled field once; does not emit. */
  readonly defaultValue = input<number | null>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });
  /** Every valid edit, with its judgement. React's `onChange(value, judgement)`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the inner <input>'s own change event is stopped at source.
  readonly change = output<{ value: number | null; judgement: MeasurementJudgement }>();

  protected readonly locale = injectLocale();
  protected readonly fieldId = uniqueId("zen-measurement");
  protected readonly specId = `${this.fieldId}-spec`;
  protected readonly verdictId = `${this.fieldId}-verdict`;
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected textAtFocus = "";

  private readonly digits = computed(() => this.precision() ?? decimalsOf(this.spec()));
  private fmt(n: number, d = this.digits()): string {
    return new Intl.NumberFormat(this.locale.locale(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
  }
  /** A READING is never rounded to the spec's precision: at least its decimals, never fewer than its own. */
  private fmtReading(n: number): string {
    return new Intl.NumberFormat(this.locale.locale(), {
      minimumFractionDigits: this.digits(),
      maximumFractionDigits: 12,
      useGrouping: false,
    }).format(n);
  }
  private parse(text: string): number | null | "invalid" {
    return parseNumber(text, { locale: this.locale.locale() });
  }

  /**
   * What the field shows. A value from outside rewrites it — unless it is the
   * number already typed, so "10,0" being typed is not reformatted under the
   * cursor to "10,00".
   */
  protected readonly text = linkedSignal<number | null, string>({
    source: this.value,
    computation: (v, prev) => {
      if (prev && this.parse(prev.value) === v) return prev.value;
      return v === null ? "" : this.fmtReading(v);
    },
  });
  private readonly parsed = computed(() => this.parse(this.text()));
  protected readonly textInvalid = computed(() => this.parsed() === "invalid");
  private readonly reading = computed(() => {
    const p = this.parsed();
    return typeof p === "number" ? p : null;
  });
  private readonly judgement = computed(() => judgeMeasurement(this.reading(), this.spec()));
  protected readonly scale = computed(() => measurementScale(this.spec(), this.reading()));
  protected readonly announced = signal("");

  protected readonly tone = computed(() => (this.textInvalid() ? "fail" : this.judgement().verdict));
  protected readonly verdictText = computed(() => {
    if (this.textInvalid()) return this.locale.t("measurement.invalid");
    const j = this.judgement();
    if (!j.verdict) return "";
    return this.locale.t(VERDICT_KEY[j.verdict === "pass" ? "pass" : `${j.verdict}-${j.side}`]!);
  });
  private withUnit(s: string): string {
    const u = this.unit();
    return u ? `${s} ${u}` : s;
  }
  protected readonly specText = computed(() => {
    const { nominal, lower, upper } = this.spec();
    if (nominal !== undefined && lower !== undefined && upper !== undefined && Math.abs(nominal - lower - (upper - nominal)) < 1e-9) {
      return this.withUnit(this.locale.t("measurement.specTolerance", { nominal: this.fmt(nominal), tolerance: this.fmt(upper - nominal) }));
    }
    if (lower !== undefined && upper !== undefined) return this.withUnit(this.locale.t("measurement.specRange", { lower: this.fmt(lower), upper: this.fmt(upper) }));
    if (lower !== undefined) return this.withUnit(this.locale.t("measurement.specMin", { lower: this.fmt(lower) }));
    if (upper !== undefined) return this.withUnit(this.locale.t("measurement.specMax", { upper: this.fmt(upper) }));
    return "";
  });

  protected readonly at = pct;
  protected readonly band = computed(() => {
    const s = this.scale();
    const span = (from: number | null, to: number | null) => ({ start: pct(from ?? 0), width: `${((to ?? 1) - (from ?? 0)) * 100}%` });
    return { tol: span(s.lower, s.upper), warn: span(s.warnLower ?? s.lower, s.warnUpper ?? s.upper) };
  });

  protected readonly hostClasses = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-1.5", this.userClass()));
  protected readonly fieldClasses = computed(() => {
    const tone = this.tone();
    return cn(
      "zen-h-12 zen-w-40 zen-rounded-zen-md zen-border-2 zen-border-solid zen-bg-zen-background zen-px-3 zen-text-end zen-font-mono zen-text-lg zen-tabular-nums",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      tone === "fail" ? "zen-border-zen-error" : tone === "warn" ? "zen-border-zen-warning-soft-fg" : tone === "pass" ? "zen-border-zen-success" : "zen-border-zen-border",
    );
  });
  protected readonly verdictClasses = computed(() => {
    const tone = this.tone();
    return cn(
      "zen-ms-2 zen-inline-flex zen-items-center zen-gap-1.5 zen-text-sm zen-font-semibold",
      tone === "fail" ? "zen-text-zen-error" : tone === "warn" ? "zen-text-zen-warning-soft-fg" : "zen-text-zen-success-soft-fg",
    );
  });
  protected readonly markerClasses = computed(() =>
    cn(
      "zen-absolute -zen-inset-y-1 zen-w-1 -zen-translate-x-1/2 zen-rounded-zen-full rtl:zen-translate-x-1/2",
      // Error red, else foreground: a yellow marker on the yellow warning band
      // would be the one reading nobody can see.
      this.tone() === "fail" ? "zen-bg-zen-error" : "zen-bg-zen-foreground",
    ),
  );

  private onChange: (v: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && d !== null && this.value() === null) seedModel(this.value, d);
  }

  protected onInput(next: string): void {
    this.text.set(next);
    const v = this.parse(next);
    if (v === "invalid") return;
    this.value.set(v);
    this.onChange(v);
    this.change.emit({ value: v, judgement: judgeMeasurement(v, this.spec()) });
  }

  protected onEnter(current: string): void {
    this.textAtFocus = current;
    this.commit();
  }

  protected onBlur(current: string): void {
    this.touched.set(true);
    this.onTouched();
    // The commit-on-leave fires only when the text changed since focus, as the DOM `change` event would.
    if (current !== this.textAtFocus) this.commit();
  }

  private commit(): void {
    const reading = this.reading();
    const label = this.label();
    this.announced.set(
      reading === null
        ? this.textInvalid()
          ? `${label}: ${this.locale.t("measurement.invalid")}`
          : ""
        : this.locale.t("measurement.announce", { label, value: this.withUnit(this.fmtReading(reading)), verdict: this.verdictText() }),
    );
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "number" && Number.isFinite(v) ? v : null);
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

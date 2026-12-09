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
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

type Format = "24h" | "12h";
type Period = "AM" | "PM";
type SegmentKey = "h" | "m" | "s" | "p";
type NumberKey = Exclude<SegmentKey, "p">;

interface Parts {
  h: number | null; // 0–23 always; the display converts for 12h
  m: number | null;
  s: number | null;
}

const EMPTY: Parts = { h: null, m: null, s: null };
const pad = (n: number) => n.toString().padStart(2, "0");

function partsFromString(v: string | null | undefined, showSeconds: boolean): Parts {
  if (!v) return EMPTY;
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(v.trim());
  if (!m) return EMPTY;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  const s = m[3] !== undefined ? Number(m[3]) : 0;
  if (h < 0 || h > 23 || mm < 0 || mm > 59 || s < 0 || s > 59) return EMPTY;
  return { h, m: mm, s: showSeconds ? s : 0 };
}

function stringFromParts(p: Parts, showSeconds: boolean): string | null {
  if (p.h === null || p.m === null) return null;
  if (showSeconds && p.s === null) return null;
  return showSeconds ? `${pad(p.h)}:${pad(p.m)}:${pad(p.s ?? 0)}` : `${pad(p.h)}:${pad(p.m)}`;
}

const periodFromHour = (h: number | null): Period => (h === null || h < 12 ? "AM" : "PM");
const to12h = (h: number | null): number | null => (h === null ? null : h % 12 === 0 ? 12 : h % 12);
const to24h = (h12: number, period: Period): number => (period === "PM" ? (h12 % 12) + 12 : h12 % 12);

/**
 * TimePicker — the Angular port of React's `<TimePicker>`: a segmented
 * numeric time input.
 *
 *   <zen-time-picker [(value)]="time" />          <!-- "HH:MM", 24h -->
 *   <zen-time-picker format="12h" showSeconds [formControl]="at" />
 *
 * Segments behave like Apple / Google date-time inputs: type two digits and
 * focus moves on (one digit that cannot start a two-digit value — 7 for hours
 * — moves on at once); ArrowUp / ArrowDown step with wrap (`minuteStep` on the
 * minutes); Backspace / Delete clear a segment; ArrowLeft / ArrowRight move
 * between them. The AM/PM segment toggles on the arrows, Space and Enter, and
 * takes A / P.
 *
 * The value is ALWAYS 24-hour `HH:MM` (or `HH:MM:SS` with `showSeconds`),
 * whatever the display format, and `null` until hours and minutes are both
 * set (React's `undefined`). A hidden `<input name>` posts it with a native form.
 *
 * The host is React's `<div role="group">`, so `class` and `id` land on it.
 * Forms: `[(value)]` / `[defaultValue]`, a ControlValueAccessor and a
 * signal-forms control.
 *
 * One difference from React: a half-filled time (hours, no minutes) is kept on
 * screen while the value stays `null`; React's controlled form re-reads the
 * parent's `undefined` and can blank the other segment.
 */
@Component({
  selector: "zen-time-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(TimePicker)],
  host: {
    role: "group",
    "[attr.id]": "id() ?? null",
    "[attr.aria-label]": "ariaLabel() ?? locale.t('timePicker.label')",
    "[attr.aria-labelledby]": "ariaLabelledby() ?? null",
    "[attr.aria-disabled]": "isDisabled() || null",
    "[attr.aria-readonly]": "readOnly() || null",
    "[attr.name]": "null",
    "[attr.disabled]": "null",
    "[attr.readonly]": "null",
    "[attr.format]": "null",
    "[class]": "hostClasses()",
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-text-zen-muted-fg" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 16 14" />
    </svg>
    <!-- dir="ltr" deliberately, and NOT flipped for RTL: clock notation is
         hours-first left to right in every locale, and ArrowRight stays "next segment". -->
    <div dir="ltr" class="zen-ml-2 zen-flex zen-items-center zen-gap-0.5 zen-text-zen-foreground">
      <div
        #h
        role="spinbutton"
        [attr.tabindex]="isDisabled() ? -1 : 0"
        [attr.aria-label]="locale.t('timePicker.hours')"
        [attr.aria-valuemin]="segMin('h')"
        [attr.aria-valuemax]="segMax('h')"
        [attr.aria-valuenow]="displayHour() ?? null"
        [attr.aria-valuetext]="parts().h === null ? locale.t('timePicker.empty') : pad(displayHour() ?? 0)"
        [class]="segmentClass(displayHour() === null)"
        (keydown)="onSegmentKeydown($event, 'h')"
        (focus)="resetBuffer('h')"
      >{{ show(displayHour()) }}</div>
      <span aria-hidden="true" class="zen-text-zen-muted-fg">:</span>
      <div
        #m
        role="spinbutton"
        [attr.tabindex]="isDisabled() ? -1 : 0"
        [attr.aria-label]="locale.t('timePicker.minutes')"
        aria-valuemin="0"
        aria-valuemax="59"
        [attr.aria-valuenow]="parts().m ?? null"
        [attr.aria-valuetext]="parts().m === null ? locale.t('timePicker.empty') : pad(parts().m ?? 0)"
        [class]="segmentClass(parts().m === null)"
        (keydown)="onSegmentKeydown($event, 'm')"
        (focus)="resetBuffer('m')"
      >{{ show(parts().m) }}</div>
      @if (showSeconds()) {
        <span aria-hidden="true" class="zen-text-zen-muted-fg">:</span>
        <div
          #s
          role="spinbutton"
          [attr.tabindex]="isDisabled() ? -1 : 0"
          [attr.aria-label]="locale.t('timePicker.seconds')"
          aria-valuemin="0"
          aria-valuemax="59"
          [attr.aria-valuenow]="parts().s ?? null"
          [attr.aria-valuetext]="parts().s === null ? locale.t('timePicker.empty') : pad(parts().s ?? 0)"
          [class]="segmentClass(parts().s === null)"
          (keydown)="onSegmentKeydown($event, 's')"
          (focus)="resetBuffer('s')"
        >{{ show(parts().s) }}</div>
      }
      @if (format() === "12h") {
        <div
          #p
          role="spinbutton"
          [attr.tabindex]="isDisabled() ? -1 : 0"
          [attr.aria-label]="locale.t('timePicker.period')"
          [attr.aria-valuetext]="periodText()"
          [class]="periodClass()"
          (keydown)="onPeriodKeydown($event)"
          (focus)="resetBuffer('p')"
        >{{ periodText() }}</div>
      }
    </div>
    @if (name()) {
      <input type="hidden" [attr.name]="name()" [value]="current() ?? ''" />
    }
  `,
})
export class TimePicker implements OnInit, ControlValueAccessor, FormValueControl<string | null> {
  /** Two-way: `[(value)]` — 24-hour "HH:MM" / "HH:MM:SS", or null while incomplete. */
  readonly value = model<string | null>(null);
  /** The time an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<string>();
  /** "24h" (default) or "12h" — what the user sees, not the emitted value. */
  readonly format = input<Format>("24h");
  /** Render a seconds segment; the value becomes "HH:MM:SS". */
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /** Step in minutes for ArrowUp / ArrowDown on the minutes segment. Default 1. */
  readonly minuteStep = input(1, { transform: numberAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Name of the hidden input, so the value submits with a native form. */
  readonly name = input<string>("");
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly formDisabled = signal(false);
  private readonly segH = viewChild<ElementRef<HTMLElement>>("h");
  private readonly segM = viewChild<ElementRef<HTMLElement>>("m");
  private readonly segS = viewChild<ElementRef<HTMLElement>>("s");
  private readonly segP = viewChild<ElementRef<HTMLElement>>("p");

  /**
   * The segments on screen. Re-read from the value only when the value says
   * something they do not: a half-filled time (value still null) survives, and
   * clearing one segment of a full time does not blank the others.
   */
  protected readonly parts = linkedSignal<{ v: string | null; s: boolean }, Parts>({
    source: () => ({ v: this.value(), s: this.showSeconds() }),
    computation: (src, prev) =>
      prev && stringFromParts(prev.value, src.s) === src.v ? prev.value : partsFromString(src.v, src.s),
  });
  protected readonly current = computed(() => stringFromParts(this.parts(), this.showSeconds()));
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly displayHour = computed(() => (this.format() === "12h" ? to12h(this.parts().h) : this.parts().h));
  protected readonly period = computed(() => periodFromHour(this.parts().h));
  protected readonly periodText = computed(() =>
    this.period() === "AM" ? this.locale.t("timePicker.am") : this.locale.t("timePicker.pm"),
  );
  protected readonly hostClasses = computed(() =>
    cn(
      "zen-inline-flex zen-h-10 zen-items-center zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-3 zen-text-sm",
      "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-border-zen-primary",
      this.isDisabled() && "zen-opacity-50 zen-cursor-not-allowed zen-pointer-events-none",
      this.readOnly() && "zen-bg-zen-muted",
      this.userClass(),
    ),
  );
  protected readonly periodClass = computed(() =>
    cn(this.segmentClass(this.parts().h === null && this.parts().m === null), "zen-ml-1 zen-uppercase"),
  );

  /** The digits typed into one segment so far; reset on focus and on a segment change. */
  private buffer: { key: NumberKey | null; chars: string } = { key: null, chars: "" };
  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly pad = pad;
  protected show(v: number | null): string {
    return v === null ? "––" : pad(v);
  }

  protected segmentClass(empty: boolean): string {
    return cn(
      "zen-px-1 zen-tabular-nums zen-rounded-zen-sm zen-select-none",
      "focus:zen-outline-none focus-visible:zen-bg-zen-primary-soft focus-visible:zen-text-zen-primary",
      empty && "zen-text-zen-muted-fg",
    );
  }

  protected segMax(k: NumberKey): number {
    return k === "h" ? (this.format() === "12h" ? 12 : 23) : 59;
  }
  protected segMin(k: NumberKey): number {
    return k === "h" && this.format() === "12h" ? 1 : 0;
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value() === null) {
      // Seeds the model itself, silently: clearing back to null must still emit.
      seedModel(this.value, stringFromParts(partsFromString(d, this.showSeconds()), this.showSeconds()));
    }
  }

  private commit(next: Parts): void {
    this.parts.set(next);
    const v = stringFromParts(next, this.showSeconds());
    this.value.set(v);
    this.onChange(v);
  }

  private focusSegment(k: SegmentKey): void {
    const ref = { h: this.segH, m: this.segM, s: this.segS, p: this.segP }[k]();
    ref?.nativeElement.focus();
  }

  private advance(k: NumberKey): void {
    const twelve = this.format() === "12h";
    if (k === "h") this.focusSegment("m");
    else if (k === "m") this.focusSegment(this.showSeconds() ? "s" : twelve ? "p" : "m");
    else this.focusSegment(twelve ? "p" : "s");
  }

  private setPeriod(p: Period): void {
    const parts = this.parts();
    if (parts.h === null) {
      this.commit({ ...parts, h: p === "AM" ? 0 : 12 });
      return;
    }
    this.commit({ ...parts, h: to24h(to12h(parts.h) ?? 12, p) });
  }

  protected resetBuffer(k: SegmentKey): void {
    this.buffer = { key: k === "p" ? null : k, chars: "" };
  }

  protected onSegmentKeydown(e: KeyboardEvent, k: NumberKey): void {
    if (this.isDisabled() || this.readOnly()) return;
    const max = this.segMax(k);
    const min = this.segMin(k);
    const step = k === "m" ? this.minuteStep() : 1;
    const parts = this.parts();
    const current = k === "h" ? this.displayHour() : parts[k];

    const setFromDisplay = (raw: number) => {
      const clamped = Math.min(Math.max(raw, min), max);
      if (k === "h" && this.format() === "12h") {
        // The display hour back to 24h, in the current period.
        this.commit({ ...parts, h: to24h(clamped === 0 ? 12 : clamped, periodFromHour(parts.h)) });
      } else {
        this.commit({ ...parts, [k]: clamped });
      }
    };

    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      this.buffer = { key: k, chars: "" };
      const dir = e.key === "ArrowUp" ? 1 : -1;
      if (current === null) setFromDisplay(dir > 0 ? min : max);
      else {
        const range = max - min + 1;
        setFromDisplay(((((current - min + dir * step) % range) + range) % range) + min);
      }
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      this.buffer = { key: null, chars: "" };
      this.advance(k);
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      this.buffer = { key: null, chars: "" };
      if (k === "m") this.focusSegment("h");
      else if (k === "s") this.focusSegment("m");
      return;
    }
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      this.buffer = { key: k, chars: "" };
      this.commit({ ...parts, [k]: null });
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      const buf = this.buffer.key === k ? this.buffer.chars + e.key : e.key;
      const trimmed = buf.length > 2 ? buf.slice(-2) : buf;
      const num = Number(trimmed);
      if (Number.isFinite(num)) setFromDisplay(num);
      this.buffer = { key: k, chars: trimmed };
      // Advance after two digits, or when the first digit cannot be a tens digit.
      if (trimmed.length === 2 || (trimmed.length === 1 && num * 10 > max)) {
        this.buffer = { key: null, chars: "" };
        this.advance(k);
      }
    }
  }

  protected onPeriodKeydown(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readOnly()) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      this.setPeriod(this.period() === "AM" ? "PM" : "AM");
    } else if (e.key === "a" || e.key === "A") {
      e.preventDefault();
      this.setPeriod("AM");
    } else if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      this.setPeriod("PM");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      this.focusSegment(this.showSeconds() ? "s" : "m");
    }
  }

  protected onFocusOut(e: FocusEvent): void {
    if (e.relatedTarget instanceof Node && this.host.contains(e.relatedTarget)) return;
    this.touched.set(true);
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" && v ? v : null);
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

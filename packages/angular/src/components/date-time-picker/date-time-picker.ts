import { ChangeDetectionStrategy, Component, type OnInit, booleanAttribute, computed, input, model, numberAttribute, signal } from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { Calendar, type Matcher } from "../calendar/calendar";
import { toDisabled } from "../date-picker/date-picker";
import { injectLocale } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { TimePicker } from "../time-picker/time-picker";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

type Format = "24h" | "12h";

const pad = (n: number) => n.toString().padStart(2, "0");

function dateToTimeString(d: Date | null, showSeconds: boolean): string | null {
  if (!d) return null;
  const base = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return showSeconds ? `${base}:${pad(d.getSeconds())}` : base;
}

function applyTimeString(date: Date, time: string | null): Date {
  const d = new Date(date);
  if (!time) {
    d.setHours(0, 0, 0, 0);
    return d;
  }
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(time);
  if (!m) return date;
  d.setHours(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : 0, 0);
  return d;
}

const defaultFormatDate = (d: Date) => d.toLocaleDateString();
const defaultFormatTime = (d: Date, format: Format) =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: format === "12h" });

/**
 * DateTimePicker — the Angular port of React's `<DateTimePicker>`: an outline
 * button that opens a Popover with a Calendar above a TimePicker.
 *
 *   <zen-date-time-picker [(value)]="when" />
 *   <zen-date-time-picker format="12h" [minuteStep]="15" [formControl]="at" />
 *
 * The label is the formatted date and time. Picking a day keeps the current
 * time of day (an empty value starts at midnight); the popover stays open so
 * the time can be set next. A time on an empty value lands on today. The value
 * is a real `Date`, or `null` (React's `undefined`). `format` changes only what
 * is displayed.
 *
 * `disabled` is React's union, as on DatePicker: `true` (or the bare
 * attribute) locks the button and the time field; a Matcher disables those
 * days in the calendar instead.
 *
 * The host is `display: contents`; `class` lands on the button.
 */
@Component({
  selector: "zen-date-time-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, Calendar, TimePicker],
  providers: [provideValueAccessor(DateTimePicker)],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <zen-popover>
      <button zenButton zenPopoverTrigger variant="outline" color="neutral" [disabled]="locked()" [class]="triggerClass()">
        <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        {{ label() }}
      </button>
      <ng-template zenPopoverContent panelClass="zen-w-auto zen-p-0" align="start" (closeAutoFocus)="onTouched()">
        <zen-calendar mode="single" [selected]="value() ?? undefined" [disabled]="dayRules()" [captionLayout]="captionLayout()" [startMonth]="startMonth()" [endMonth]="endMonth()" (selectedChange)="onDaySelect($event)" />
        <div class="zen-flex zen-items-center zen-justify-between zen-gap-3 zen-border-t zen-border-zen-border zen-px-3 zen-py-2.5">
          <!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -- React's caption; the time group names itself ("Time") -->
          <label class="zen-text-xs zen-text-zen-muted-fg">{{ loc.t("dateTimePicker.time") }}</label>
          <zen-time-picker
            [value]="timeString()"
            [format]="format()"
            [showSeconds]="showSeconds()"
            [minuteStep]="minuteStep()"
            [disabled]="locked()"
            (valueChange)="onTimeChange($event)"
          />
        </div>
      </ng-template>
    </zen-popover>
  `,
})
export class DateTimePicker implements OnInit, ControlValueAccessor {
  /** Two-way: `[(value)]` — the chosen moment, or null. */
  readonly value = model<Date | null>(null);
  /** The moment an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<Date | null>();
  /** Shown while nothing is chosen. Default: the catalogue's "Pick date & time". */
  readonly placeholder = input<string>();
  /** `true` locks the button; a Matcher disables those days in the calendar. */
  readonly disabled = input<boolean | Matcher | Matcher[], unknown>(false, { transform: toDisabled });
  /** "24h" (default) or "12h" — the displayed time format only. */
  readonly format = input<Format>("24h");
  /** Show the seconds segment. */
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /** Minute step for ArrowUp / ArrowDown on the minutes segment. Default 1. */
  readonly minuteStep = input(1, { transform: numberAttribute });
  /** The date part of the label. Default: `toLocaleDateString()`. */
  readonly formatDate = input<(date: Date) => string>(defaultFormatDate);
  /** The time part of the label. Default: `toLocaleTimeString` with 2-digit hour and minute. */
  readonly formatTime = input<(date: Date, format: Format) => string>(defaultFormatTime);
  /** As Calendar's: "dropdown" puts a month and a year select in the header. */
  readonly captionLayout = input<"label" | "dropdown">("label");
  /** As Calendar's: the earliest month the user can reach. */
  readonly startMonth = input<Date>();
  /** As Calendar's: the latest month the user can reach. */
  readonly endMonth = input<Date>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly loc = injectLocale();
  private readonly formDisabled = signal(false);
  protected readonly locked = computed(() => this.disabled() === true || this.formDisabled());
  protected readonly dayRules = computed(() => {
    const d = this.disabled();
    return typeof d === "boolean" ? undefined : d;
  });
  protected readonly timeString = computed(() => dateToTimeString(this.value(), this.showSeconds()));
  protected readonly label = computed(() => {
    const d = this.value();
    if (!d) return this.placeholder() ?? this.loc.t("dateTimePicker.placeholder");
    return `${this.formatDate()(d)} ${this.formatTime()(d, this.format())}`;
  });
  protected readonly triggerClass = computed(() =>
    cn("zen-w-72 zen-justify-between zen-font-normal", !this.value() && "zen-text-zen-muted-fg", this.userClass()),
  );

  private onChange: (v: Date | null) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
  }

  private update(d: Date | null): void {
    this.value.set(d);
    this.onChange(d);
  }

  protected onDaySelect(picked: unknown): void {
    if (!(picked instanceof Date)) {
      this.update(null);
      return;
    }
    const current = this.value();
    const next = new Date(picked);
    if (!current) next.setHours(0, 0, 0, 0); // no prior value: midnight on the picked day
    else next.setHours(current.getHours(), current.getMinutes(), current.getSeconds(), current.getMilliseconds());
    this.update(next);
  }

  protected onTimeChange(t: string | null): void {
    this.update(applyTimeString(this.value() ?? new Date(), t));
  }

  writeValue(v: unknown): void {
    this.value.set(v instanceof Date ? v : null);
  }
  registerOnChange(fn: (v: Date | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

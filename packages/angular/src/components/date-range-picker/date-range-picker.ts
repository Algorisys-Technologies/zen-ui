import { ChangeDetectionStrategy, Component, type OnInit, computed, input, model, numberAttribute, signal } from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { Calendar, type DateRange, type Matcher } from "../calendar/calendar";
import { toDisabled } from "../date-picker/date-picker";
import { injectLocale } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type { DateRange };

const complete = (r: DateRange | null | undefined) => !!r?.from && !!r.to;

/**
 * DateRangePicker — the Angular port of React's `<DateRangePicker>`: a
 * button showing "From – To" that opens a range Calendar (two months side by
 * side by default) in a Popover.
 *
 *   <zen-date-range-picker [(value)]="stay" />
 *   <zen-date-range-picker [numberOfMonths]="1" [disabled]="{ dayOfWeek: [0, 6] }" />
 *
 * The popover stays open while the range is picked. Done applies it and
 * closes (it is disabled until both ends are chosen); Cancel, Escape or a
 * click outside discard the draft. React's `undefined` is `null` here; a
 * ControlValueAccessor serves `[formControl]` / `[(ngModel)]` / signal forms.
 * `disabled` is React's union: `true` locks the button, a Matcher disables days.
 * The host is `display: contents`; `class` lands on the button.
 */
@Component({
  selector: "zen-date-range-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, Calendar],
  providers: [provideValueAccessor(DateRangePicker)],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <zen-popover [open]="open()" (openChange)="onOpenChange(!!$event)">
      <button
        zenButton
        zenPopoverTrigger
        variant="outline"
        color="neutral"
        [disabled]="locked()"
        [class]="triggerClass()"
      >
        <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        {{ label() }}
      </button>
      <ng-template zenPopoverContent panelClass="zen-w-auto zen-p-0" align="start" (closeAutoFocus)="onTouched()">
        <zen-calendar
          mode="range"
          [selected]="draft()"
          [numberOfMonths]="numberOfMonths()"
          [defaultMonth]="draft()?.from ?? value()?.from"
          [disabled]="dayRules()"
          [captionLayout]="captionLayout()" [startMonth]="startMonth()" [endMonth]="endMonth()"
          (selectedChange)="onSelect($event)"
        />
        <div class="zen-flex zen-justify-end zen-gap-2 zen-border-t zen-border-zen-border zen-px-3 zen-py-2">
          <button zenButton type="button" variant="ghost" color="neutral" size="sm" (click)="cancel()">{{ cancelText() }}</button>
          <button zenButton type="button" variant="solid" color="primary" size="sm" [disabled]="!complete(draft())" (click)="done()">
            {{ doneText() }}
          </button>
        </div>
      </ng-template>
    </zen-popover>
  `,
})
export class DateRangePicker implements OnInit, ControlValueAccessor {
  /** Two-way: `[(value)]` — the applied range, or null. */
  readonly value = model<DateRange | null>(null);
  /** The range an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<DateRange | null>();
  /** Shown while no range is applied. Default: the catalogue's "Pick a date range". */
  readonly placeholder = input<string>();
  /** `true` locks the button; a Matcher disables those days in the calendar. */
  readonly disabled = input<boolean | Matcher | Matcher[], unknown>(false, { transform: toDisabled });
  /** How many months to show side by side. Default 2. */
  readonly numberOfMonths = input(2, { transform: numberAttribute });
  /** Format of each side on the button. Default: `toLocaleDateString()`. */
  readonly formatDate = input<(date: Date) => string>();
  /** Label of the footer's cancel action. Default: the catalogue's "Cancel". */
  readonly cancelLabel = input<string>();
  /** Label of the footer's apply action. Default: the catalogue's "Done". */
  readonly doneLabel = input<string>();
  /** As Calendar's: "dropdown" puts a month and a year select in the header. */
  readonly captionLayout = input<"label" | "dropdown">("label");
  /** As Calendar's: the earliest month the user can reach. */
  readonly startMonth = input<Date>();
  /** As Calendar's: the latest month the user can reach. */
  readonly endMonth = input<Date>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly loc = injectLocale();
  protected readonly complete = complete;
  protected readonly open = signal(false);
  /** The range being picked; applied by Done. */
  protected readonly draft = signal<DateRange | undefined>(undefined);
  private atOpen: DateRange | undefined;
  private readonly formDisabled = signal(false);
  protected readonly locked = computed(() => this.disabled() === true || this.formDisabled());
  protected readonly dayRules = computed(() => {
    const d = this.disabled();
    return typeof d === "boolean" ? undefined : d;
  });
  protected readonly cancelText = computed(() => this.cancelLabel() ?? this.loc.t("common.cancel"));
  protected readonly doneText = computed(() => this.doneLabel() ?? this.loc.t("common.done"));
  protected readonly label = computed(() => {
    const r = this.value();
    const fmt = this.formatDate() ?? ((x: Date) => x.toLocaleDateString());
    if (!r?.from) return this.placeholder() ?? this.loc.t("dateRangePicker.placeholder");
    return r.to ? `${fmt(r.from)} – ${fmt(r.to)}` : fmt(r.from);
  });
  protected readonly triggerClass = computed(() =>
    cn("zen-min-w-[16rem] zen-justify-between zen-font-normal", !this.value()?.from && "zen-text-zen-muted-fg", this.userClass()),
  );

  private onChange: (v: DateRange | null) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
  }

  protected onOpenChange(open: boolean): void {
    if (open) {
      this.atOpen = this.value() ?? undefined;
      this.draft.set(this.atOpen);
    } else {
      this.draft.set(this.atOpen);
    }
    this.open.set(open);
  }

  protected onSelect(r: unknown): void {
    this.draft.set((r as DateRange | undefined) ?? undefined);
  }

  protected done(): void {
    const r = this.draft();
    if (!r || !complete(r)) return;
    this.value.set(r);
    this.onChange(r);
    this.open.set(false);
  }

  protected cancel(): void {
    this.draft.set(this.atOpen);
    this.open.set(false);
  }

  writeValue(v: unknown): void {
    this.value.set(v && typeof v === "object" && "from" in v ? (v as DateRange) : null);
  }
  registerOnChange(fn: (v: DateRange | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

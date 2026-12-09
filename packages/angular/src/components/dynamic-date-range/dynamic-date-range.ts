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
import { cn } from "@algorisys/zen-ui-core/cn";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import {
  DATE_RANGE_OPERATORS,
  formatDateRangeValue,
  operatorMeta,
  parseISODate,
  resolveDateRange,
  toISODate,
  type DateRangeOperator,
  type DateRangeTranslate,
  type DateRangeValue,
  type OperatorMeta,
  type ResolvedRange,
} from "@algorisys/zen-ui-core/date-range";
import { Button } from "../button/button";
import { Calendar, type DateRange } from "../calendar/calendar";
import { Icon } from "../icon/icon";
import { Input } from "../input/input";
import { injectLocale } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

/** Group ids, shown through `dateRange.group.<id>`. */
const GROUP_ORDER = ["Day", "Week", "Month", "Quarter", "Year", "Rolling", "Fixed"] as const; // i18n-ignore (group ids: shown through dateRange.group.<id>)

/** "1 Jul – 7 Jul", "from 1 Jul", "until 7 Jul". */
function describe(r: ResolvedRange, formatDate: (d: Date) => string, say: DateRangeTranslate): string {
  if (r.from && r.to) return say("dateRange.span", { from: formatDate(r.from), to: formatDate(r.to) });
  if (r.from) return say("dateRange.from", { date: formatDate(r.from) });
  if (r.to) return say("dateRange.until", { date: formatDate(r.to) });
  return "—";
}

const metaOf = (op: DateRangeOperator | undefined): OperatorMeta | undefined => (op ? operatorMeta(op) : undefined);

/**
 * DynamicDateRange — the Angular port of React's `<DynamicDateRange>`: a date
 * range you describe rather than point at.
 *
 *   <zen-dynamic-date-range [(value)]="period" (resolvedChange)="query($event)" />
 *
 * The difference from DateRangePicker is the value. DateRangePicker stores two
 * dates; this stores the period — `{ operator: "LAST_DAYS", count: 7 }` — so a
 * saved filter still means the last seven days next month. React's
 * `onValueChange(value, resolved)` is two outputs here: `(valueChange)` (via
 * `[(value)]`) with the value to STORE, and `(resolvedChange)` with the dates
 * to QUERY with, emitted together on Apply. React's `undefined` is `null`.
 *
 * All the date maths is core's date-range module, so no binding can disagree
 * about when a quarter starts. The popover edits a draft (seeded each time it
 * opens) and commits on Apply; Cancel throws it away. It previews the dates
 * the draft resolves to, and the trigger shows the dates the value means now.
 * The clock is pinned per open, so the preview does not move while read.
 *
 * The host is `display: contents`; `class` lands on the button.
 */
@Component({
  selector: "zen-dynamic-date-range",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, Calendar, Icon, Input],
  providers: [provideValueAccessor(DynamicDateRange)],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <zen-popover [open]="open()" (openChange)="setOpen(!!$event)">
      <button zenButton zenPopoverTrigger variant="outline" color="neutral" [disabled]="isDisabled()" [class]="triggerClass()">
        <svg zenIcon name="calendar" [size]="16" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
        <span [class]="value() ? '' : 'zen-text-zen-muted-fg'">{{ label() }}</span>
        @if (resolvedNow(); as r) {
          <!-- The trigger says "Last 7 days"; this says which 7. -->
          <span class="zen-text-xs zen-text-zen-muted-fg">({{ r }})</span>
        }
      </button>

      <ng-template zenPopoverContent panelClass="zen-w-auto zen-p-0" align="start" (closeAutoFocus)="onTouched()">
        <div class="zen-flex zen-max-w-[34rem] zen-flex-col zen-gap-0 sm:zen-flex-row">
          <div
            role="listbox"
            [attr.aria-label]="loc.t('dynamicDateRange.period')"
            class="zen-max-h-72 zen-w-48 zen-shrink-0 zen-overflow-y-auto zen-border-b zen-border-zen-border zen-p-1 sm:zen-border-b-0 sm:zen-border-r"
          >
            @for (g of groups(); track g.group) {
              <div>
                <div class="zen-px-2 zen-pb-1 zen-pt-2 zen-text-xs zen-font-medium zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">
                  {{ t("dateRange.group." + g.group) }}
                </div>
                @for (o of g.items; track o.operator) {
                  <button
                    type="button"
                    role="option"
                    [attr.aria-selected]="draft()?.operator === o.operator"
                    [class]="optionClass(draft()?.operator === o.operator)"
                    (click)="pick(o.operator)"
                  >{{ t("dateRange.op." + o.operator) }}</button>
                }
              </div>
            }
          </div>

          <div class="zen-flex zen-min-w-[16rem] zen-flex-col zen-gap-3 zen-p-3">
            @if (!draft()) {
              <p class="zen-m-0 zen-py-8 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{ loc.t("dynamicDateRange.pickAPeriodOnThe") }}</p>
            }

            @if (countDraft(); as d) {
              <div class="zen-flex zen-flex-col zen-gap-2">
                <label class="zen-flex zen-items-center zen-gap-2 zen-text-sm">
                  <span class="zen-text-zen-muted-fg">{{ d.operator.startsWith("LAST") ? loc.t("dynamicDateRange.last") : loc.t("dynamicDateRange.next") }}</span>
                  <input
                    zenInput
                    type="number"
                    min="0"
                    class="zen-h-8 zen-w-20"
                    [value]="d.count"
                    [attr.aria-label]="countLabel()"
                    (input)="setCount($any($event.target).value)"
                  />
                  <span class="zen-text-zen-muted-fg">{{ t("dynamicDateRange.units." + unit()) }}</span>
                </label>
                <label class="zen-flex zen-cursor-pointer zen-items-center zen-gap-2 zen-text-sm zen-text-zen-muted-fg">
                  <input type="checkbox" [checked]="!!d.includeCurrent" (change)="setIncludeCurrent($any($event.target).checked)" />
                  <!-- Named for what it does to the dates: the whole hazard is that the difference is invisible. -->
                  {{ t("dynamicDateRange.includeCurrent." + unit()) }}
                </label>
              </div>
            }

            @if (dateDraft(); as d) {
              <zen-calendar mode="single" [selected]="parse(d.date)" (selectedChange)="setDate($event)" />
            }

            @if (rangeDraft(); as d) {
              <zen-calendar mode="range" [selected]="{ from: parse(d.from), to: parse(d.to) }" (selectedChange)="setRange($event)" />
            }

            @if (draft()) {
              <div aria-live="polite" class="zen-rounded-zen-md zen-bg-zen-muted zen-px-3 zen-py-2 zen-text-xs zen-text-zen-muted-fg">
                {{ previewValid() ? previewText() : "—" }}
              </div>
            }

            <div class="zen-flex zen-justify-end zen-gap-2">
              <button zenButton type="button" variant="ghost" color="neutral" size="sm" (click)="setOpen(false)">{{ loc.t("dynamicDateRange.cancel") }}</button>
              <button zenButton type="button" size="sm" [disabled]="!draft() || !previewValid()" (click)="commit(draft())">{{ loc.t("dynamicDateRange.apply") }}</button>
            </div>
          </div>
        </div>
      </ng-template>
    </zen-popover>
  `,
})
export class DynamicDateRange implements OnInit, ControlValueAccessor {
  /** Two-way: `[(value)]` — the period to STORE, or null. */
  readonly value = model<DateRangeValue | null>(null);
  /** The period an uncontrolled picker starts with (does not emit). */
  readonly defaultValue = input<DateRangeValue | null>();
  /** Restrict the operator list. Defaults to all of them. */
  readonly operators = input<DateRangeOperator[]>();
  /** 0 = Sunday, matching the calendar. */
  readonly weekStartsOn = input(0);
  /** Override "now". For tests and stories — resolution is otherwise live. */
  readonly now = input<Date>();
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Formats dates in the trigger and the preview. Default: `toLocaleDateString()`. */
  readonly formatDate = input<(date: Date) => string>((d) => d.toLocaleDateString());
  readonly userClass = input<string>("", { alias: "class" });
  /** The dates the committed value resolves to (React's second `onValueChange` argument). */
  readonly resolvedChange = output<ResolvedRange>();

  protected readonly loc = injectLocale();
  protected readonly open = signal(false);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** Core builds its phrases by catalogue key through this, so a translation reaches them too. */
  protected readonly t: DateRangeTranslate = (key, values) => this.loc.t(key as MessageKey, values);

  /** Pinned per open: re-read each time the popover opens, steady while it is. */
  private readonly clock = computed(() => {
    this.open();
    return this.now() ?? new Date();
  });

  protected readonly groups = computed(() => {
    const ops = this.operators();
    const list = ops ? DATE_RANGE_OPERATORS.filter((o) => ops.includes(o.operator)) : DATE_RANGE_OPERATORS;
    return GROUP_ORDER.map((group) => ({ group, items: list.filter((o) => o.group === group) })).filter((g) => g.items.length > 0);
  });

  /** The popover edits this and commits on Apply. A half-built "Between" is a state, not a value. */
  protected readonly draft = signal<DateRangeValue | null>(null);
  private readonly meta = computed(() => metaOf(this.draft()?.operator));
  protected readonly unit = computed(() => this.meta()?.unit ?? "day");
  protected readonly countLabel = computed(() => this.t(`dynamicDateRange.numberOf.${this.unit()}`));
  protected readonly countDraft = computed(() => {
    const d = this.draft();
    return this.meta()?.arity === "count" && d && "count" in d ? d : null;
  });
  protected readonly dateDraft = computed(() => {
    const d = this.draft();
    return this.meta()?.arity === "date" && d && "date" in d ? d : null;
  });
  protected readonly rangeDraft = computed(() => {
    const d = this.draft();
    return this.meta()?.arity === "range" && d && "from" in d ? d : null;
  });
  private readonly preview = computed(() =>
    resolveDateRange(this.draft() ?? undefined, this.clock(), { weekStartsOn: this.weekStartsOn() }),
  );
  protected readonly previewValid = computed(() => !!(this.preview().from || this.preview().to));
  protected readonly previewText = computed(() => describe(this.preview(), this.formatDate(), this.t));

  protected readonly label = computed(() => {
    const v = this.value();
    return v ? formatDateRangeValue(v, this.formatDate(), this.t) : (this.placeholder() ?? this.loc.t("dynamicDateRange.selectAPeriod"));
  });
  protected readonly resolvedNow = computed(() => {
    const v = this.value();
    if (!v) return null;
    const r = resolveDateRange(v, this.clock(), { weekStartsOn: this.weekStartsOn() });
    return r.from || r.to ? describe(r, this.formatDate(), this.t) : null;
  });
  protected readonly triggerClass = computed(() => cn("zen-justify-start zen-gap-2 zen-font-normal", this.userClass()));

  private onChange: (v: DateRangeValue | null) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d && this.value() === null) seedModel(this.value, d);
  }

  protected setOpen(next: boolean): void {
    // Seeded on open only: re-seeding while open would overwrite what is being typed.
    if (next) this.draft.set(this.value());
    this.open.set(next);
  }

  protected optionClass(selected: boolean): string {
    return cn(
      "zen-flex zen-w-full zen-cursor-pointer zen-items-center zen-rounded-zen-sm zen-border-0 zen-px-2 zen-py-1.5",
      "zen-text-start zen-text-sm zen-transition-colors",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      selected ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-bg-transparent zen-text-zen-foreground hover:zen-bg-zen-muted",
    );
  }

  protected parse(iso: string): Date | undefined {
    return parseISODate(iso) ?? undefined;
  }

  protected pick(op: DateRangeOperator): void {
    const m = metaOf(op);
    if (!m) return;
    const draft = this.draft();
    // Carry the count across a change of unit: 7 days then weeks meant 7 weeks.
    const keptCount = draft && "count" in draft ? draft.count : 1;
    const keptIncl = draft && "includeCurrent" in draft ? draft.includeCurrent : false;
    const today = toISODate(this.clock());
    if (m.arity === "count") this.draft.set({ operator: op as never, count: keptCount, includeCurrent: keptIncl });
    else if (m.arity === "date") this.draft.set({ operator: op as never, date: draft && "date" in draft ? draft.date : today });
    else if (m.arity === "range")
      this.draft.set({
        operator: "BETWEEN",
        from: draft && "from" in draft ? draft.from : today,
        to: draft && "to" in draft ? draft.to : today,
      });
    else this.draft.set({ operator: op as never });
  }

  protected setCount(raw: string): void {
    const d = this.countDraft();
    if (!d) return;
    const n = Number(raw);
    this.draft.set({ ...d, count: Number.isFinite(n) ? n : 0 });
  }

  protected setIncludeCurrent(on: boolean): void {
    const d = this.countDraft();
    if (d) this.draft.set({ ...d, includeCurrent: on });
  }

  protected setDate(picked: unknown): void {
    const d = this.dateDraft();
    if (d && picked instanceof Date) this.draft.set({ ...d, date: toISODate(picked) });
  }

  protected setRange(picked: unknown): void {
    const d = this.rangeDraft();
    if (!d) return;
    const r = picked as DateRange | undefined;
    this.draft.set({
      operator: "BETWEEN",
      from: r?.from ? toISODate(r.from) : d.from,
      to: r?.to ? toISODate(r.to) : r?.from ? toISODate(r.from) : d.to,
    });
  }

  protected commit(next: DateRangeValue | null): void {
    this.value.set(next);
    this.onChange(next);
    this.resolvedChange.emit(resolveDateRange(next ?? undefined, this.now() ?? new Date(), { weekStartsOn: this.weekStartsOn() }));
    this.setOpen(false);
  }

  writeValue(v: unknown): void {
    this.value.set(v && typeof v === "object" && "operator" in v ? (v as DateRangeValue) : null);
  }
  registerOnChange(fn: (v: DateRangeValue | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

import { ChangeDetectionStrategy, Component, computed, input, signal } from "@angular/core";
import { resolveDateRange, toISODate, type DateRangeOperator, type DateRangeValue } from "@algorisys/zen-ui-core/date-range";
import { DynamicDateRange } from "../components/dynamic-date-range/dynamic-date-range";
import { CodeExample } from "./demo-helpers";

/** A value and what it currently resolves to (React's demo `Readout`). */
@Component({
  selector: "zen-demo-date-range-readout",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="zen-flex zen-flex-col zen-gap-1 zen-text-xs">
      <div>stored → <code>{{ stored() }}</code></div>
      <div class="zen-text-zen-muted-fg">resolves → <code>{{ from() }}</code> … <code>{{ to() }}</code></div>
    </div>
  `,
})
class Readout {
  readonly value = input<DateRangeValue | null>(null);
  readonly now = input<Date>();
  private readonly r = computed(() => resolveDateRange(this.value() ?? undefined, this.now()));
  protected readonly stored = computed(() => (this.value() ? JSON.stringify(this.value()) : "undefined"));
  protected readonly from = computed(() => (this.r().from ? toISODate(this.r().from!) : "—"));
  protected readonly to = computed(() => (this.r().to ? toISODate(this.r().to!) : "—"));
}

const COL = "display: flex; flex-direction: column; gap: 10px; align-items: flex-start";

const CODE = {
  picker: `value = signal<DateRangeValue | null>({ operator: "LAST_DAYS", count: 7 });

<zen-dynamic-date-range
  [(value)]="value"
  (resolvedChange)="query({ from: $event.from, to: $event.to })"
/>
<!-- store value(); query with the resolved dates -->`,
  why: `const saved = { operator: "LAST_DAYS", count: 7 };

resolveDateRange(saved, new Date(2026, 6, 15))  // 2026-07-08 … 2026-07-14
resolveDateRange(saved, new Date(2027, 0, 3))   // 2026-12-27 … 2027-01-02`,
  last: `{ operator: "LAST_DAYS", count: 7 }                        // ends yesterday
{ operator: "LAST_DAYS", count: 7, includeCurrent: true }  // ends today

// or say it outright:
{ operator: "MONTH_TO_DATE" }   // 1st of the month → now`,
  narrow: `<zen-dynamic-date-range
  [operators]="['THIS_QUARTER', 'LAST_QUARTER', 'QUARTER_TO_DATE', 'THIS_YEAR', 'LAST_YEAR', 'BETWEEN']"
/>`,
  engine: `import { resolveDateRange, formatDateRangeValue } from "@algorisys/zen-ui-angular";

resolveDateRange({ operator: "THIS_QUARTER" }, new Date(2026, 6, 15));
// { from: 2026-07-01 00:00:00.000, to: 2026-09-30 23:59:59.999 }

formatDateRangeValue({ operator: "LAST_DAYS", count: 7 });  // "Last 7 days"`,
};

/** DynamicDateRange demo — the same sections and examples as React's demos/dynamic-date-range.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DynamicDateRange, CodeExample, Readout],
  template: `
    <div class="demo-page">
      <h1>DynamicDateRange</h1>
      <p class="lede">
        A date range you <em>describe</em> rather than point at. The difference from <code>DateRangePicker</code> is the
        value, not the popover: DateRangePicker answers "which two dates?" and stores two dates. This answers "which
        period?" and stores the period. All the date maths lives in <code>@algorisys/zen-ui-core/date-range</code>,
        shared by every binding, and is pinned by a 99-check contract against a fixed clock.
      </p>

      <section class="demo-section">
        <h2>1. The picker</h2>
        <zen-code-example
          title="The value is the question; the dates are the answer"
          description="(valueChange) and (resolvedChange) hand back both, because callers need both: the semantic value to store, and the resolved dates to query with. The trigger shows the name AND the dates it currently means — a filter that will not tell you what it resolves to is one people stop trusting."
          [code]="code.picker"
        >
          <div [style]="col">
            <zen-dynamic-date-range [(value)]="value" />
            <zen-demo-date-range-readout [value]="value()" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Why this exists</h2>
        <zen-code-example
          title="One saved value, three different days"
          description="Nothing below changes except the clock. Store {operator:'LAST_DAYS',count:7} in a saved filter and it still means the last seven days next year. Store two dates — which is all DateRangePicker can give you — and it means the same frozen week forever. Every one of these is the same value, passed the now input."
          [code]="code.why"
        >
          <div class="zen-flex zen-flex-col zen-gap-3">
            @for (d of days; track d.getTime()) {
              <div class="zen-flex zen-flex-col zen-gap-1">
                <div class="zen-text-xs zen-font-medium">as of {{ iso(d) }}</div>
                <zen-dynamic-date-range [value]="saved" [now]="d" disabled />
              </div>
            }
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">Note the last one crosses a year boundary without being asked to.</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. "Last 7 days" — ending when, exactly?</h2>
        <zen-code-example
          title="LAST_* means completed periods, so today is excluded"
          description="Last week means the previous whole week, not a week ending today — so Last 7 days ends yesterday, by the same rule. That is consistent, but it is not what every dashboard wants, and a filter that is quietly off by a day is the kind of bug nobody notices for a quarter. So it is a visible flag rather than a decision made for you, and the trigger says which one you picked. Open either and tick 'Include the current day'."
          [code]="code.last"
        >
          <div [style]="col">
            <zen-dynamic-date-range [(value)]="rolling" [operators]="rollingOps" />
            <zen-demo-date-range-readout [value]="rolling()" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Narrowing the list</h2>
        <zen-code-example
          title="operators — 32 is a lot to scroll for a quarterly report"
          description="Pass the operators that make sense for the screen. A finance filter that offers 'Tomorrow' is offering a question nobody asked. The list groups itself; the groups you do not use disappear."
          [code]="code.narrow"
        >
          <div [style]="col">
            <zen-dynamic-date-range [(value)]="scoped" [operators]="scopedOps" />
            <zen-demo-date-range-readout [value]="scoped()" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. The engine on its own</h2>
        <zen-code-example
          title="resolveDateRange — no component required"
          description="The maths is exported. now is always injected rather than read from the clock inside, which is what makes it pure and what lets the contract assert 'This Quarter' against a fixed date instead of against whenever the check happened to run. Ranges end at 23:59:59.999, not midnight — the difference between a filter that includes its last day and one that silently drops it."
          [code]="code.engine"
        >
          <div class="zen-flex zen-flex-col zen-gap-1 zen-text-xs">
            @for (v of engine; track v.operator) {
              <zen-demo-date-range-readout [value]="v" [now]="fixed" />
            }
            <p class="zen-m-0 zen-mt-1 zen-text-zen-muted-fg">…all as of 2026-07-15.</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DynamicDateRangeDemo {
  protected readonly code = CODE;
  protected readonly col = COL;
  protected readonly value = signal<DateRangeValue | null>({ operator: "LAST_DAYS", count: 7 });
  protected readonly scoped = signal<DateRangeValue | null>({ operator: "THIS_QUARTER" });
  protected readonly rolling = signal<DateRangeValue | null>({ operator: "LAST_DAYS", count: 30 });
  // The same value, resolved on three different days: nothing changes but the clock.
  protected readonly saved: DateRangeValue = { operator: "LAST_DAYS", count: 7 };
  protected readonly days = [new Date(2026, 6, 15), new Date(2026, 7, 20), new Date(2027, 0, 3)];
  protected readonly rollingOps: DateRangeOperator[] = ["LAST_DAYS", "LAST_WEEKS", "LAST_MONTHS", "MONTH_TO_DATE", "YEAR_TO_DATE"];
  protected readonly scopedOps: DateRangeOperator[] = ["THIS_QUARTER", "LAST_QUARTER", "QUARTER_TO_DATE", "THIS_YEAR", "LAST_YEAR", "BETWEEN"];
  protected readonly engine: DateRangeValue[] = [{ operator: "THIS_QUARTER" }, { operator: "YEAR_TO_DATE" }, { operator: "LAST_MONTH" }];
  protected readonly fixed = new Date(2026, 6, 15);
  protected readonly iso = toISODate;
}

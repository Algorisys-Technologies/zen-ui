import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { DateRangePicker, type DateRange } from "../components/date-range-picker/date-range-picker";
import { CodeExample } from "./demo-helpers";

const CODE = {
  uncontrolled: `<zen-date-range-picker [defaultValue]="{ from, to }" />`,
  controlled: `stay = signal<DateRange | null>(…);
<zen-date-range-picker [(value)]="stay" />`,
  single: `<zen-date-range-picker [numberOfMonths]="1" />`,
  disabled: `<!-- Whole trigger disabled -->
<zen-date-range-picker disabled />

<!-- Disable weekends -->
<zen-date-range-picker [disabled]="{ dayOfWeek: [0, 6] }" />`,
  plain: `<zen-date-range-picker [(value)]="range" />`,
  dropdown: `<zen-date-range-picker
  captionLayout="dropdown"
  [startMonth]="jan2015"
  [endMonth]="decThisYear"
/>`,
};

const isoDay = (d: Date | undefined) => d?.toISOString().slice(0, 10);

/** DateRangePicker demo — the same sections and examples as React's demos/date-range-picker.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DateRangePicker, CodeExample],
  template: `
    <div class="demo-page">
      <h1>DateRangePicker</h1>
      <p class="lede">
        Two-month side-by-side calendar in a Popover for picking a \`{{ "{" }}from, to{{ "}" }}\` date pair. Built on
        the Calendar's <code>mode="range"</code>, so range anchoring and re-anchoring (click outside the active range to
        start over) work out of the box, by react-day-picker's rule. Returns the same <code>DateRange</code> shape
        react-day-picker exports.
      </p>

      <section class="demo-section">
        <h2>1. Uncontrolled</h2>
        <zen-code-example title="defaultValue + internal state" [code]="code.uncontrolled">
          <zen-date-range-picker [defaultValue]="seeded" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled — booking-style stay</h2>
        <zen-code-example
          title="value + onValueChange for external state"
          description="Default stay seeded to 'today through 3 days from now'; pick a different range and the label updates immediately."
          [code]="code.controlled"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-date-range-picker [(value)]="stay" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              @if (stay()?.from && stay()?.to) {
                Selected stay: <code>{{ iso(stay()!.from) }}</code> → <code>{{ iso(stay()!.to) }}</code> ({{ nights() }}
                nights)
              } @else {
                <em>Pick a range</em>
              }
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Single-month variant</h2>
        <zen-code-example
          title='numberOfMonths={1} for narrow layouts'
          description="Default is 2 months — the conventional Airbnb / Booking layout. Drop to 1 when the popover doesn't have room (mobile, narrow side panels)."
          [code]="code.single"
        >
          <zen-date-range-picker [numberOfMonths]="1" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example
          title="Disable the whole trigger or specific days"
          description="Pass disabled to lock the trigger; pass a matcher (a Date, an array of Dates, a range, a function) and the calendar disables those specific days while keeping the popover open."
          [code]="code.disabled"
        >
          <div style="display: flex; gap: 12px; flex-wrap: wrap">
            <zen-date-range-picker disabled placeholder="Locked" />
            <zen-date-range-picker [defaultValue]="{ from: today }" [disabled]="{ dayOfWeek: [0, 6] }" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Plain capture</h2>
        <zen-code-example title="Empty start — picks anchor first, then end" [code]="code.plain">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-date-range-picker [(value)]="range" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0" style="white-space: pre">{{ plain() }}</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Jumping to a month and year</h2>
        <zen-code-example
          title='captionLayout="dropdown"'
          description="A month and a year select in each month's header, for a range far from today. startMonth and endMonth bound the selects, the arrows and the keyboard; with two months shown, the second never passes endMonth."
          [code]="code.dropdown"
        >
          <div data-testid="caption-dropdown">
            <zen-date-range-picker captionLayout="dropdown" [startMonth]="jan2015" [endMonth]="decThisYear" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DateRangePickerDemo {
  protected readonly code = CODE;
  protected readonly iso = isoDay;
  protected readonly today = new Date();
  protected readonly jan2015 = new Date(2015, 0, 1);
  protected readonly decThisYear = new Date(new Date().getFullYear(), 11, 1);
  protected readonly seeded: DateRange = { from: new Date(2026, 0, 12), to: new Date(2026, 0, 19) };
  protected readonly range = signal<DateRange | null>(null);
  protected readonly stay = signal<DateRange | null>(
    (() => {
      const today = new Date();
      const checkout = new Date(today);
      checkout.setDate(today.getDate() + 3);
      return { from: today, to: checkout };
    })(),
  );

  protected nights(): number {
    const s = this.stay();
    return s?.from && s.to ? Math.round((s.to.getTime() - s.from.getTime()) / 86_400_000) : 0;
  }

  protected plain(): string {
    const r = this.range();
    return r ? JSON.stringify({ from: isoDay(r.from), to: isoDay(r.to) }, null, 2) : "(no range yet)";
  }
}

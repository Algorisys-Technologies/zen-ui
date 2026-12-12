import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Calendar, type DateRange } from "../components/calendar/calendar";
import { DatePicker } from "../components/date-picker/date-picker";
import { CodeExample } from "./demo-helpers";

const CODE = {
  trigger: `<zen-date-picker [(value)]="date" />

date = signal<Date | null>(null);`,
  format: `<zen-date-picker
  [(value)]="date"
  [formatDate]="long"
/>

long = (d: Date) => d.toLocaleDateString("en-US", { dateStyle: "long" });`,
  disabled: `<zen-date-picker
  [(value)]="date"
  [disabled]="{ before: today }"  <!-- disable past dates -->
/>`,
  single: `<zen-calendar mode="single" [(selected)]="date" />`,
  range: `range = signal<DateRange | undefined>(undefined);

<zen-calendar mode="range" [(selected)]="range" [numberOfMonths]="2" />`,
  initialFocus: `<zen-date-picker initialFocus="selected" [(value)]="date" />`,
  dropdown: `<!-- date of birth: 1926 to this year -->
<zen-date-picker captionLayout="dropdown" [(value)]="dob" />

<!-- a booking window: this month to the end of next year -->
<zen-calendar
  mode="single"
  captionLayout="dropdown"
  [startMonth]="today"
  [endMonth]="endOfNextYear"
/>`,
};

/** DatePicker + Calendar demo — the same sections and examples as React's demos/date-picker.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePicker, Calendar, CodeExample],
  template: `
    <div class="demo-page">
      <h1>DatePicker + Calendar (new)</h1>
      <p class="lede">
        The <code>Calendar</code> inside a <code>Popover</code> for the trigger version; bare <code>Calendar</code> for
        inline use. The calendar handles month navigation, keyboard nav, RTL, and a11y, with react-day-picker's grid,
        keys and stylesheet. Themed via the day-picker accent CSS variables, wired to <code>--zen-*</code>.
      </p>

      <section class="demo-section">
        <h2>1. DatePicker (popover trigger)</h2>
        <zen-code-example title="Compact trigger that opens a calendar" [code]="code.trigger">
          <zen-date-picker [(value)]="date" />
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            value: {{ date() ? date()!.toLocaleDateString() : "(none)" }}
          </span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Custom format</h2>
        <zen-code-example title="formatDate prop" [code]="code.format">
          <zen-date-picker [(value)]="date" [formatDate]="long" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Disabled dates</h2>
        <zen-code-example title="Pass disabled to disable individual days (forwarded to the calendar)" [code]="code.disabled">
          <zen-date-picker [(value)]="date" [disabled]="{ before: today }" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Inline Calendar (single)</h2>
        <zen-code-example title="Use Calendar directly when you don't want a popover" [code]="code.single">
          <div style="border: 1px solid var(--zen-color-border); border-radius: 8px">
            <zen-calendar mode="single" [selected]="date() ?? undefined" (selectedChange)="date.set(asDate($event))" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Inline Calendar (range)</h2>
        <zen-code-example title='mode="range" for date-range selection' [code]="code.range">
          <div style="border: 1px solid var(--zen-color-border); border-radius: 8px">
            <zen-calendar mode="range" [selected]="range()" (selectedChange)="range.set(asRange($event))" [numberOfMonths]="2" />
          </div>
          <div style="margin-top: 8px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            range: {{ range()?.from?.toLocaleDateString() || "—" }} → {{ range()?.to?.toLocaleDateString() || "—" }}
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Opening on the chosen day</h2>
        <zen-code-example
          title='initialFocus="selected"'
          description='By default the calendar opens with focus on its first control, Previous month (as it always has). With initialFocus="selected" it opens on the chosen day, or today, so the arrow keys move between days at once. It becomes the default in the next major version.'
          [code]="code.initialFocus"
        >
          <div data-testid="initial-focus">
            <zen-date-picker initialFocus="selected" [defaultValue]="chosen" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Jumping to a month and year</h2>
        <zen-code-example
          title='captionLayout="dropdown"'
          description="For a date far from today, such as a date of birth, the header gets a month and a year select. The years run from 100 years ago to this year unless you pass startMonth and endMonth, which also stop the arrows and the keyboard at those months."
          [code]="code.dropdown"
        >
          <div data-testid="caption-dropdown" class="zen-flex zen-flex-wrap zen-items-start zen-gap-6">
            <zen-date-picker captionLayout="dropdown" placeholder="Date of birth" />
            <zen-calendar mode="single" captionLayout="dropdown" [startMonth]="today" [endMonth]="endOfNextYear" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DatePickerDemo {
  protected readonly code = CODE;
  protected readonly date = signal<Date | null>(null);
  protected readonly range = signal<DateRange | undefined>(undefined);
  protected readonly chosen = new Date(2026, 2, 15);
  protected readonly today = new Date();
  protected readonly endOfNextYear = new Date(new Date().getFullYear() + 1, 11, 1);
  protected readonly long = (d: Date) => d.toLocaleDateString("en-US", { dateStyle: "long" });
  protected readonly asDate = (v: unknown) => (v instanceof Date ? v : null);
  protected readonly asRange = (v: unknown) => v as DateRange | undefined;
}

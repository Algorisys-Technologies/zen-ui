import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { DateTimePicker } from "../components/date-time-picker/date-time-picker";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-date-time-picker />`,
  controlled: `when = signal<Date | null>(null);

<zen-date-time-picker [(value)]="when" />`,
  twelve: `<zen-date-time-picker
  format="12h"
  [defaultValue]="new Date(2026, 4, 18, 14, 45)"
/>`,
  seconds: `<zen-date-time-picker showSeconds [defaultValue]="new Date(2026, 4, 18, 8, 15, 30)" />`,
  step: `<zen-date-time-picker [minuteStep]="15" format="12h" />`,
  past: `<zen-date-time-picker
  [disabled]="{ before: today }"
  format="12h"
/>`,
  locked: `<zen-date-time-picker disabled [defaultValue]="today" />`,
  dropdown: `<zen-date-time-picker captionLayout="dropdown" />`,
};

/** DateTimePicker demo — the same sections and examples as React's demos/date-time-picker.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DateTimePicker, CodeExample, RouterLink],
  template: `
    <div class="demo-page">
      <h1>DateTimePicker</h1>
      <p class="lede">
        Compound picker for "when" questions — a Calendar above the <a routerLink="/time-picker">TimePicker</a>, both in
        one Popover. Picking a day preserves the current time-of-day; picking a time on an empty value defaults the date
        to today. The emitted value is a real <code>Date</code>, so it round-trips with ISO serialization, date-fns, and
        form libraries.
      </p>

      <section class="demo-section">
        <h2>1. Default — 24-hour</h2>
        <zen-code-example title="Uncontrolled, starts empty" [code]="code.basic">
          <zen-date-time-picker />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled</h2>
        <zen-code-example title="[(value)]" [code]="code.controlled">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-date-time-picker [(value)]="when" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              ISO: <code>{{ when()?.toISOString() ?? "(none)" }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. 12-hour display</h2>
        <zen-code-example
          title='format="12h" — time portion displays AM/PM'
          description="Display only — the value is still a normal Date object."
          [code]="code.twelve"
        >
          <zen-date-time-picker format="12h" [defaultValue]="afternoon" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With seconds</h2>
        <zen-code-example title="showSeconds — granular timestamping" [code]="code.seconds">
          <zen-date-time-picker showSeconds [defaultValue]="morning" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Quantized minutes — appointment slots</h2>
        <zen-code-example
          title='[minuteStep]="15"'
          description="ArrowUp/Down on the minutes segment jumps in 15-minute steps — useful for booking calendars."
          [code]="code.step"
        >
          <zen-date-time-picker [minuteStep]="15" format="12h" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled past dates</h2>
        <zen-code-example
          title="Pass the calendar's disabled matcher"
          description="Anything Calendar's disabled input accepts works here — past dates, weekends, blocked-out ranges."
          [code]="code.past"
        >
          <zen-date-time-picker [disabled]="{ before: today }" format="12h" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Fully disabled</h2>
        <zen-code-example title="disabled" [code]="code.locked">
          <zen-date-time-picker disabled [defaultValue]="today" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Jumping to a month and year</h2>
        <zen-code-example
          title='captionLayout="dropdown"'
          description="A month and a year select in the calendar header. The years run from 100 years ago to this year unless you pass startMonth and endMonth."
          [code]="code.dropdown"
        >
          <div data-testid="caption-dropdown">
            <zen-date-time-picker captionLayout="dropdown" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DateTimePickerDemo {
  protected readonly code = CODE;
  protected readonly when = signal<Date | null>(null);
  protected readonly today = new Date();
  protected readonly afternoon = new Date(2026, 4, 18, 14, 45);
  protected readonly morning = new Date(2026, 4, 18, 8, 15, 30);
}

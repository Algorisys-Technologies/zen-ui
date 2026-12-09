import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-core/event-calendar";
import { EventCalendar, type CalendarEvent } from "../components/event-calendar/event-calendar";
import { RecurrencePicker } from "../components/recurrence-picker/recurrence-picker";
import { CodeExample } from "./demo-helpers";

/* 2026-07-21 is a Tuesday, the third of its month. */
const START = new Date(2026, 6, 21, 9, 0);
const END = new Date(2026, 6, 21, 9, 30);

const CODE = {
  basic: `rule = signal<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");

<zen-recurrence-picker [start]="event.start" [(value)]="rule" />`,
  custom: `<zen-recurrence-picker [start]="start" defaultValue="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />`,
  calendar: `<zen-recurrence-picker [start]="start" [(value)]="rule" />
<zen-event-calendar [events]="expandRecurrence({ start, end }, rule(), range)…" />`,
  disabled: `<zen-recurrence-picker [start]="start" value="FREQ=DAILY;COUNT=5" disabled />`,
};

/** RecurrencePicker demo — the same sections and examples as React's demos/recurrence-picker.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RecurrencePicker, EventCalendar, CodeExample],
  template: `
    <div class="demo-page">
      <h1>RecurrencePicker</h1>
      <p class="lede">
        Edit how an event repeats. The value is an iCalendar RRULE, the same string expandRecurrence reads, and the form
        under it never rewrites a rule it cannot show.
      </p>
      <section class="demo-section">
        <h2>1. A rule, and its summary</h2>
        <zen-code-example
          title="value is an RRULE; null is 'does not repeat'"
          description="Weekly, monthly and yearly are measured from start: the weekday buttons begin with its weekday, monthly offers 'day 21' or 'the third Tuesday' because the 21st is one, and yearly falls on 21 July. A weekly rule keeps at least one day. The summary under the form is announced as it changes."
          [code]="code.basic"
        >
          <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-3" data-testid="rec-basic">
            <zen-recurrence-picker [start]="start" [(value)]="rule" />
            <code class="zen-text-xs" data-testid="rec-value">{{ rule() ?? "null" }}</code>
          </div>
        </zen-code-example>
      </section>
      <section class="demo-section">
        <h2>2. A rule it cannot show</h2>
        <zen-code-example
          title="Kept, not rewritten"
          description="This rule (the last weekday of every month) was set somewhere else. The form cannot represent it, so the picker says 'Custom rule' and leaves it exactly as it was. Choosing a repeat replaces it; nothing else does."
          [code]="code.custom"
        >
          <div class="zen-w-full zen-max-w-md" data-testid="rec-custom">
            <zen-recurrence-picker [start]="start" defaultValue="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />
          </div>
        </zen-code-example>
      </section>
      <section class="demo-section">
        <h2>3. With the calendar</h2>
        <zen-code-example
          title="expandRecurrence draws it"
          description="The picker writes the rule; expandRecurrence turns it into the occurrences on screen. Change the rule and the month follows."
          [code]="code.calendar"
        >
          <div class="zen-grid zen-w-full zen-gap-4 md:zen-grid-cols-[18rem_1fr]">
            <zen-recurrence-picker [start]="start" [(value)]="monthlyRule" />
            <zen-event-calendar
              [events]="occurrences()"
              [now]="start"
              [defaultDate]="start"
              defaultView="month"
              [views]="['month']"
              (dateChange)="$event && range.set(monthRange($event))"
            />
          </div>
        </zen-code-example>
      </section>
      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example
          title="disabled"
          description="Every control in the form is disabled; the summary still says what the rule is."
          [code]="code.disabled"
        >
          <div class="zen-w-full zen-max-w-md">
            <zen-recurrence-picker [start]="start" defaultValue="FREQ=DAILY;COUNT=5" disabled />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class RecurrencePickerDemo {
  protected readonly code = CODE;
  protected readonly start = START;
  protected readonly rule = signal<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");
  protected readonly monthlyRule = signal<string | null>("FREQ=MONTHLY;BYDAY=3TU");
  protected readonly range = signal(eventCalendarRange("month", START));
  protected readonly monthRange = (d: Date) => eventCalendarRange("month", d);
  protected readonly occurrences = computed<CalendarEvent[]>(() => {
    const rule = this.monthlyRule();
    return rule
      ? expandRecurrence({ start: START, end: END }, rule, this.range()).map((o, i) => ({
          id: `o${i}`,
          title: "Planning",
          start: o.start,
          end: o.end,
          recurring: true,
        }))
      : [{ id: "one", title: "Planning", start: START, end: END }];
  });
}

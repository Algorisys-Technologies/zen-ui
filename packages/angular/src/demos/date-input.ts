import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { DateInput } from "../components/date-input/date-input";
import { Label } from "../components/label/label";
import { CodeExample } from "./demo-helpers";

const fmt = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "empty";

const CODE = {
  typing: `<label zenLabel for="due">Due date</label>
<zen-date-input id="due" locale="en-IN" [(value)]="due" (invalidInput)="rejected.set($event)" />`,
  us: `<zen-date-input locale="en-US" [(value)]="d" aria-label="Ship date" />`,
  limits: `<zen-date-input
  [min]="monthStart" [max]="monthEnd"
  [isDateDisabled]="noSundays"
  [(value)]="posting"
  aria-label="Posting date"
/>

noSundays = (d: Date) => d.getDay() === 0;`,
  disabled: `<zen-date-input disabled [defaultValue]="created" aria-label="Created" />`,
};

/** DateInput demo — the same sections and examples as React's demos/date-input.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DateInput, Label, CodeExample],
  template: `
    <div class="demo-page">
      <h1>DateInput</h1>
      <p class="lede">
        A date you type, read in the locale's order, with the calendar as a second way in. Built for data entry: 150326
        is 15 March 2026, t is today, +7 is a week ahead. A date that does not exist (31/02) is kept as typed and marked,
        never rolled over into March.
      </p>

      <section class="demo-section">
        <h2>1. Typing a date</h2>
        <zen-code-example
          title="Day first (en-IN)"
          description="Try 150326, 15-3, 1503, 15, 2026-03-15, t, y, +7, -1, +2w, +1m. Enter or Tab reads it; ↑ and ↓ move a day (Shift: a month); Alt+↓ opens the calendar; Esc undoes what you typed. Try 31/02/2026: it stays, marked invalid."
          [code]="code.typing"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <label zenLabel for="due">Due date</label>
            <zen-date-input id="due" locale="en-IN" [value]="due()" (valueChange)="due.set($event); rejected.set('')" (invalidInput)="rejected.set($event)" />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
              Value: <span data-testid="due-value">{{ fmt(due()) }}</span>
              @if (rejected()) {
                · not a date: <span data-testid="due-rejected">{{ rejected() }}</span>
              }
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Month first</h2>
        <zen-code-example
          title="en-US reads 03/15/26 as 15 March"
          description='The order comes from the locale (or order="mdy" directly). ISO 2026-03-15 is read in every locale.'
          [code]="code.us"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <zen-date-input locale="en-US" [(value)]="us" aria-label="Ship date" />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
              Value: <span data-testid="us-value">{{ fmt(us()) }}</span>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Limits</h2>
        <zen-code-example
          title="Only this month, no Sundays"
          description="min, max and isDateDisabled apply to typed dates and the calendar alike. A date outside them is kept and marked, so the clerk sees what they typed."
          [code]="code.limits"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <zen-date-input
              locale="en-IN"
              [min]="monthStart"
              [max]="monthEnd"
              [isDateDisabled]="noSundays"
              [(value)]="posting"
              aria-label="Posting date"
            />
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
              Value: <span data-testid="posting-value">{{ fmt(posting()) }}</span>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="Disabled" [code]="code.disabled">
          <zen-date-input locale="en-IN" disabled [defaultValue]="created" aria-label="Created" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DateInputDemo {
  protected readonly code = CODE;
  protected readonly fmt = fmt;
  protected readonly due = signal<Date | null>(new Date(2026, 2, 15));
  protected readonly rejected = signal("");
  protected readonly us = signal<Date | null>(null);
  protected readonly posting = signal<Date | null>(null);
  protected readonly monthStart: Date;
  protected readonly monthEnd: Date;
  protected readonly created = new Date(2026, 0, 1);
  protected readonly noSundays = (d: Date) => d.getDay() === 0;

  constructor() {
    const today = new Date();
    this.monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    this.monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  }
}

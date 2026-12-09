import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { ReminderPicker } from "../components/reminder-picker/reminder-picker";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `reminders = signal([10, 1440]);

<zen-reminder-picker [(value)]="reminders" />`,
  max: `<zen-reminder-picker [defaultValue]="[0, 15]" [max]="2" />`,
  disabled: `<zen-reminder-picker [defaultValue]="[30]" disabled />`,
};

/** ReminderPicker demo — the same sections and examples as React's demos/reminder-picker.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReminderPicker, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ReminderPicker</h1>
      <p class="lede">
        Edit an event's reminders as minutes before the start, the list EventCalendar's reminders takes. It edits them;
        it does not send them.
      </p>
      <section class="demo-section">
        <h2>1. Minutes before the start</h2>
        <zen-code-example
          title="value is number[]"
          description="Pick a preset or 'Custom…' for any amount of minutes, hours, days or weeks. The list comes back sorted and de-duplicated, and a preset already chosen is not offered again. Removing one moves focus to the next reminder."
          [code]="code.basic"
        >
          <div class="zen-flex zen-w-full zen-max-w-lg zen-flex-col zen-gap-3" data-testid="rem-basic">
            <zen-reminder-picker [(value)]="reminders" />
            <code class="zen-text-xs" data-testid="rem-value">{{ json(reminders()) }}</code>
          </div>
        </zen-code-example>
      </section>
      <section class="demo-section">
        <h2>2. A limit</h2>
        <zen-code-example title="max" description="At the limit the Add control goes away rather than refusing the next choice." [code]="code.max">
          <div class="zen-w-full zen-max-w-lg" data-testid="rem-max">
            <zen-reminder-picker [defaultValue]="[0, 15]" [max]="2" />
          </div>
        </zen-code-example>
      </section>
      <section class="demo-section">
        <h2>3. Disabled</h2>
        <zen-code-example title="disabled" [code]="code.disabled">
          <div class="zen-w-full zen-max-w-lg">
            <zen-reminder-picker [defaultValue]="[30]" disabled />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ReminderPickerDemo {
  protected readonly code = CODE;
  protected readonly reminders = signal<number[]>([10, 1440]);
  protected readonly json = (v: unknown) => JSON.stringify(v);
}

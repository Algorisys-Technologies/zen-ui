import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { TimePicker } from "../components/time-picker/time-picker";
import { CodeExample } from "./demo-helpers";

const CODE = {
  uncontrolled: `<zen-time-picker defaultValue="09:30" />`,
  controlled: `time = signal<string | null>(null);

<zen-time-picker [(value)]="time" />`,
  twelve: `<zen-time-picker format="12h" defaultValue="14:45" />`,
  seconds: `<zen-time-picker showSeconds defaultValue="08:15:30" />`,
  step: `<zen-time-picker [minuteStep]="15" defaultValue="10:00" />`,
  locked: `<zen-time-picker value="07:00" readOnly />
<zen-time-picker value="07:00" disabled />`,
  form: `<form (submit)="$event.preventDefault(); show($event)">
  <zen-time-picker name="meeting_time" defaultValue="13:30" />
  <button type="submit">Submit</button>
</form>

show(e: Event) {
  const fd = new FormData(e.target as HTMLFormElement);
  alert(fd.get("meeting_time"));
}`,
};

/** TimePicker demo — the same sections and examples as React's demos/time-picker.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TimePicker, CodeExample],
  template: `
    <div class="demo-page">
      <h1>TimePicker</h1>
      <p class="lede">
        Segmented numeric time input — hour / minute / optional seconds, with an optional AM/PM toggle. Type two digits
        and the focus auto-advances; arrow keys step values with wrap. The emitted value is always 24-hour
        <code>HH:MM</code> (or <code>HH:MM:SS</code>) regardless of display format, so it round-trips cleanly with a
        validator or a backend that expects ISO time strings.
      </p>

      <section class="demo-section">
        <h2>1. Default — 24-hour, HH:MM</h2>
        <zen-code-example title="Uncontrolled" [code]="code.uncontrolled">
          <zen-time-picker defaultValue="09:30" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled</h2>
        <zen-code-example title="[(value)]" [code]="code.controlled">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-time-picker [(value)]="time" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              Value: <code>{{ time() ?? "(empty)" }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. 12-hour with AM/PM</h2>
        <zen-code-example
          title='format="12h" — display only; emitted value is still 24h'
          description="Press A or P (or arrow keys / space) on the AM/PM segment to toggle."
          [code]="code.twelve"
        >
          <zen-time-picker format="12h" defaultValue="14:45" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With seconds</h2>
        <zen-code-example title="showSeconds — HH:MM:SS" [code]="code.seconds">
          <zen-time-picker showSeconds defaultValue="08:15:30" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Minute stepping</h2>
        <zen-code-example
          title='[minuteStep]="15" — ArrowUp/Down jumps by 15'
          description="Useful for appointment booking where slots are quantized."
          [code]="code.step"
        >
          <zen-time-picker [minuteStep]="15" defaultValue="10:00" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Read-only / disabled</h2>
        <zen-code-example title="Display existing values or lock the control" [code]="code.locked">
          <div style="display: flex; gap: 14px">
            <zen-time-picker value="07:00" readOnly />
            <zen-time-picker value="07:00" disabled />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Native form submission</h2>
        <zen-code-example title='name="meeting_time" — value posts as a hidden input' [code]="code.form">
          <form style="display: flex; gap: 8px; align-items: center" (submit)="submit($event)">
            <zen-time-picker name="meeting_time" defaultValue="13:30" />
            <button
              type="submit"
              style="padding: 0.375rem 0.75rem; background: var(--zen-color-primary); color: white; border: 0; border-radius: 6px; cursor: pointer"
            >
              Submit
            </button>
          </form>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TimePickerDemo {
  protected readonly code = CODE;
  protected readonly time = signal<string | null>(null);

  protected submit(e: Event): void {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    alert(`meeting_time = ${fd.get("meeting_time") || "(empty)"}`);
  }
}

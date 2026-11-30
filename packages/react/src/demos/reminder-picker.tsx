import * as React from "react";
import { ReminderPicker } from "../components/reminder-picker/reminder-picker";
import { CodeExample } from "./demo-helpers";

const Basic = () => {
  const [reminders, setReminders] = React.useState<number[]>([10, 1440]);
  return (
    <div className="zen-flex zen-w-full zen-max-w-lg zen-flex-col zen-gap-3" data-testid="rem-basic">
      <ReminderPicker value={reminders} onChange={setReminders} />
      <code className="zen-text-xs" data-testid="rem-value">{JSON.stringify(reminders)}</code>
    </div>
  );
};

const NewReminderPickerDemo = () => (
  <div className="demo-page">
    <h1>ReminderPicker</h1>
    <p className="lede">
      Edit an event's reminders as minutes before the start, the list EventCalendar's reminders takes. It edits them;
      it does not send them.
    </p>
    <section className="demo-section">
      <h2>1. Minutes before the start</h2>
      <CodeExample
        title="value is number[]"
        description="Pick a preset or 'Custom…' for any amount of minutes, hours, days or weeks. The list comes back sorted and de-duplicated, and a preset already chosen is not offered again. Removing one moves focus to the next reminder."
        code={`const [reminders, setReminders] = useState([10, 1440]);

<ReminderPicker value={reminders} onChange={setReminders} />`}
      >
        <Basic />
      </CodeExample>
    </section>
    <section className="demo-section">
      <h2>2. A limit</h2>
      <CodeExample
        title="max"
        description="At the limit the Add control goes away rather than refusing the next choice."
        code={`<ReminderPicker defaultValue={[0, 15]} max={2} />`}
      >
        <div className="zen-w-full zen-max-w-lg" data-testid="rem-max">
          <ReminderPicker defaultValue={[0, 15]} max={2} />
        </div>
      </CodeExample>
    </section>
    <section className="demo-section">
      <h2>3. Disabled</h2>
      <CodeExample title="disabled" code={`<ReminderPicker defaultValue={[30]} disabled />`}>
        <div className="zen-w-full zen-max-w-lg">
          <ReminderPicker defaultValue={[30]} disabled />
        </div>
      </CodeExample>
    </section>
  </div>
);

export default NewReminderPickerDemo;

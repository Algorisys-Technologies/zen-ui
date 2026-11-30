import { createSignal } from "solid-js";
import { ReminderPicker } from "../components/reminder-picker/reminder-picker";
import { DemoPage, DemoSection } from "./demo-helpers";

const Basic = () => {
  const [reminders, setReminders] = createSignal<number[]>([10, 1440]);
  return (
    <div class="zen-flex zen-w-full zen-max-w-lg zen-flex-col zen-gap-3" data-testid="rem-basic">
      <ReminderPicker value={reminders()} onChange={setReminders} />
      <code class="zen-text-xs" data-testid="rem-value">{JSON.stringify(reminders())}</code>
    </div>
  );
};

const NewReminderPickerDemo = () => (
  <DemoPage
    title="ReminderPicker"
    description={
      <>
        Edit an event's reminders as minutes before the start, the list EventCalendar's
        reminders takes. It edits them; it does not send them.
      </>
    }
  >
    <DemoSection
      title="1. Minutes before the start"
      codeTitle="value is number[]"
      codeDescription="Pick a preset or 'Custom…' for any amount of minutes, hours, days or weeks. The list comes back sorted and de-duplicated, and a preset already chosen is not offered again. Removing one moves focus to the next reminder."
      code={`const [reminders, setReminders] = createSignal([10, 1440]);

<ReminderPicker value={reminders()} onChange={setReminders} />`}
    >
      <Basic />
    </DemoSection>

    <DemoSection
      title="2. A limit"
      codeTitle="max"
      codeDescription="At the limit the Add control goes away rather than refusing the next choice."
      code={`<ReminderPicker defaultValue={[0, 15]} max={2} />`}
    >
      <div class="zen-w-full zen-max-w-lg" data-testid="rem-max">
        <ReminderPicker defaultValue={[0, 15]} max={2} />
      </div>
    </DemoSection>

    <DemoSection
      title="3. Disabled"
      codeTitle="disabled"
      code={`<ReminderPicker defaultValue={[30]} disabled />`}
    >
      <div class="zen-w-full zen-max-w-lg">
        <ReminderPicker defaultValue={[30]} disabled />
      </div>
    </DemoSection>
  </DemoPage>
);

export default NewReminderPickerDemo;

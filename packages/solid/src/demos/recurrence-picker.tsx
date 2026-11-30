import { createMemo, createSignal } from "solid-js";
import { RecurrencePicker } from "../components/recurrence-picker/recurrence-picker";
import { EventCalendar } from "../components/event-calendar/event-calendar";
import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-core/event-calendar";
import { DemoPage, DemoSection } from "./demo-helpers";

/* 2026-07-21 is a Tuesday, the third of its month. */
const START = new Date(2026, 6, 21, 9, 0);
const END = new Date(2026, 6, 21, 9, 30);

const Basic = () => {
  const [rule, setRule] = createSignal<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");
  return (
    <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-3" data-testid="rec-basic">
      <RecurrencePicker start={START} value={rule()} onChange={setRule} />
      <code class="zen-text-xs" data-testid="rec-value">{rule() ?? "null"}</code>
    </div>
  );
};

const WithCalendar = () => {
  const [rule, setRule] = createSignal<string | null>("FREQ=MONTHLY;BYDAY=3TU");
  const [range, setRange] = createSignal(eventCalendarRange("month", START));
  const events = createMemo(() =>
    rule()
      ? expandRecurrence({ start: START, end: END }, rule()!, range()).map((o, i) => ({
          id: `o${i}`,
          title: "Planning",
          start: o.start,
          end: o.end,
          recurring: true,
        }))
      : [{ id: "one", title: "Planning", start: START, end: END }],
  );
  return (
    <div class="zen-grid zen-w-full zen-gap-4 md:zen-grid-cols-[18rem_1fr]">
      <RecurrencePicker start={START} value={rule()} onChange={setRule} />
      <EventCalendar
        events={events()}
        now={START}
        defaultDate={START}
        defaultView="month"
        views={["month"]}
        onDateChange={(d) => setRange(eventCalendarRange("month", d))}
      />
    </div>
  );
};

const NewRecurrencePickerDemo = () => (
  <DemoPage
    title="RecurrencePicker"
    description={
      <>
        Edit how an event repeats. The value is an iCalendar RRULE, the same string
        expandRecurrence reads, and the form under it never rewrites a rule it cannot show.
      </>
    }
  >
    <DemoSection
      title="1. A rule, and its summary"
      codeTitle="value is an RRULE; null is 'does not repeat'"
      codeDescription="Weekly, monthly and yearly are measured from start: the weekday buttons begin with its weekday, monthly offers 'day 21' or 'the third Tuesday' because the 21st is one, and yearly falls on 21 July. A weekly rule keeps at least one day. The summary under the form is announced as it changes."
      code={`const [rule, setRule] = createSignal<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");

<RecurrencePicker start={event.start} value={rule()} onChange={setRule} />`}
    >
      <Basic />
    </DemoSection>

    <DemoSection
      title="2. A rule it cannot show"
      codeTitle="Kept, not rewritten"
      codeDescription="This rule (the last weekday of every month) was set somewhere else. The form cannot represent it, so the picker says 'Custom rule' and leaves it exactly as it was. Choosing a repeat replaces it; nothing else does."
      code={`<RecurrencePicker start={start} defaultValue="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />`}
    >
      <div class="zen-w-full zen-max-w-md" data-testid="rec-custom">
        <RecurrencePicker start={START} defaultValue="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />
      </div>
    </DemoSection>

    <DemoSection
      title="3. With the calendar"
      codeTitle="expandRecurrence draws it"
      codeDescription="The picker writes the rule; expandRecurrence turns it into the occurrences on screen. Change the rule and the month follows."
      code={`<RecurrencePicker start={start} value={rule()} onChange={setRule} />
<EventCalendar events={expandRecurrence({ start, end }, rule(), range())…} />`}
    >
      <WithCalendar />
    </DemoSection>

    <DemoSection
      title="4. Disabled"
      codeTitle="disabled"
      codeDescription="Every control in the form is disabled; the summary still says what the rule is."
      code={`<RecurrencePicker start={start} value="FREQ=DAILY;COUNT=5" disabled />`}
    >
      <div class="zen-w-full zen-max-w-md">
        <RecurrencePicker start={START} defaultValue="FREQ=DAILY;COUNT=5" disabled />
      </div>
    </DemoSection>
  </DemoPage>
);

export default NewRecurrencePickerDemo;

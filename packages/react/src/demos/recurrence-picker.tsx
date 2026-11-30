import * as React from "react";
import { RecurrencePicker } from "../components/recurrence-picker/recurrence-picker";
import { EventCalendar } from "../components/event-calendar/event-calendar";
import { eventCalendarRange, expandRecurrence } from "@algorisys/zen-ui-core/event-calendar";
import { CodeExample } from "./demo-helpers";

/* 2026-07-21 is a Tuesday, the third of its month. */
const START = new Date(2026, 6, 21, 9, 0);
const END = new Date(2026, 6, 21, 9, 30);

const Basic = () => {
  const [rule, setRule] = React.useState<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");
  return (
    <div className="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-3" data-testid="rec-basic">
      <RecurrencePicker start={START} value={rule} onChange={setRule} />
      <code className="zen-text-xs" data-testid="rec-value">{rule ?? "null"}</code>
    </div>
  );
};

const WithCalendar = () => {
  const [rule, setRule] = React.useState<string | null>("FREQ=MONTHLY;BYDAY=3TU");
  const [range, setRange] = React.useState(() => eventCalendarRange("month", START));
  const events = React.useMemo(
    () =>
      rule
        ? expandRecurrence({ start: START, end: END }, rule, range).map((o, i) => ({
            id: `o${i}`,
            title: "Planning",
            start: o.start,
            end: o.end,
            recurring: true,
          }))
        : [{ id: "one", title: "Planning", start: START, end: END }],
    [rule, range],
  );
  return (
    <div className="zen-grid zen-w-full zen-gap-4 md:zen-grid-cols-[18rem_1fr]">
      <RecurrencePicker start={START} value={rule} onChange={setRule} />
      <EventCalendar
        events={events}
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
  <div className="demo-page">
    <h1>RecurrencePicker</h1>
    <p className="lede">
      Edit how an event repeats. The value is an iCalendar RRULE, the same string expandRecurrence reads, and the
      form under it never rewrites a rule it cannot show.
    </p>
    <section className="demo-section">
      <h2>1. A rule, and its summary</h2>
      <CodeExample
        title="value is an RRULE; null is 'does not repeat'"
        description="Weekly, monthly and yearly are measured from start: the weekday buttons begin with its weekday, monthly offers 'day 21' or 'the third Tuesday' because the 21st is one, and yearly falls on 21 July. A weekly rule keeps at least one day. The summary under the form is announced as it changes."
        code={`const [rule, setRule] = useState<string | null>("FREQ=WEEKLY;BYDAY=TU,TH");

<RecurrencePicker start={event.start} value={rule} onChange={setRule} />`}
      >
        <Basic />
      </CodeExample>
    </section>
    <section className="demo-section">
      <h2>2. A rule it cannot show</h2>
      <CodeExample
        title="Kept, not rewritten"
        description="This rule (the last weekday of every month) was set somewhere else. The form cannot represent it, so the picker says 'Custom rule' and leaves it exactly as it was. Choosing a repeat replaces it; nothing else does."
        code={`<RecurrencePicker start={start} defaultValue="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />`}
      >
        <div className="zen-w-full zen-max-w-md" data-testid="rec-custom">
          <RecurrencePicker start={START} defaultValue="FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU,WE,TH,FR" />
        </div>
      </CodeExample>
    </section>
    <section className="demo-section">
      <h2>3. With the calendar</h2>
      <CodeExample
        title="expandRecurrence draws it"
        description="The picker writes the rule; expandRecurrence turns it into the occurrences on screen. Change the rule and the month follows."
        code={`<RecurrencePicker start={start} value={rule} onChange={setRule} />
<EventCalendar events={expandRecurrence({ start, end }, rule, range)…} />`}
      >
        <WithCalendar />
      </CodeExample>
    </section>
    <section className="demo-section">
      <h2>4. Disabled</h2>
      <CodeExample
        title="disabled"
        description="Every control in the form is disabled; the summary still says what the rule is."
        code={`<RecurrencePicker start={start} value="FREQ=DAILY;COUNT=5" disabled />`}
      >
        <div className="zen-w-full zen-max-w-md">
          <RecurrencePicker start={START} defaultValue="FREQ=DAILY;COUNT=5" disabled />
        </div>
      </CodeExample>
    </section>
  </div>
);

export default NewRecurrencePickerDemo;

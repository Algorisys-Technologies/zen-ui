import { RecurrencePicker, type RecurrencePickerProps } from "@algorisys/zen-ui-vanilla";
import { defineZenElement } from "../lib/define";

/**
 * <zen-recurrence-picker start="2026-07-21T09:00" value="FREQ=WEEKLY;BYDAY=TU">
 *
 * `value` is the RRULE string, so it works as an attribute; `start` is a date,
 * so the attribute takes an ISO string and the property takes a Date. A change
 * fires `zen-change` with the new rule (or null for "does not repeat").
 */

const asDate = (value: string | Date): Date => (value instanceof Date ? value : new Date(value));

defineZenElement<RecurrencePickerProps>({
  tag: "zen-recurrence-picker",
  factory: (props) =>
    RecurrencePicker({
      ...props,
      // Without a start there is nothing to measure weekly or monthly from;
      // today is the honest default for a picker opened on a new event.
      start: props.start ? asDate(props.start as unknown as string | Date) : new Date(),
    }),
  attrs: {
    start: "string",
    value: "string",
    "default-value": "string",
    label: "string",
    disabled: "boolean",
    "week-starts-on": "number",
  },
  props: ["start", "value", "defaultValue"],
  events: { onChange: "zen-change" },
  childrenProp: false,
});

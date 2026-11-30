import { ReminderPicker, type ReminderPickerProps } from "@algorisys/zen-ui-vanilla";
import { defineZenElement } from "../lib/define";

/**
 * <zen-reminder-picker value="[10, 1440]" max="5">
 *
 * `value` is a list of minutes before the start: a JSON attribute or a
 * property. A change fires `zen-change` with the new list, sorted and
 * de-duplicated.
 */
defineZenElement<ReminderPickerProps>({
  tag: "zen-reminder-picker",
  factory: (props) => ReminderPicker(props),
  attrs: {
    value: "json",
    "default-value": "json",
    presets: "json",
    max: "number",
    label: "string",
    disabled: "boolean",
  },
  props: ["value", "defaultValue", "presets"],
  events: { onChange: "zen-change" },
  childrenProp: false,
});

import { Combobox, type ComboboxProps } from "@algorisys/zen-ui-vanilla";
import { ARIA_DESCRIBED_ATTRS, withAria, type AriaLabelProps } from "../lib/aria";
import { defineZenElement } from "../lib/define";

// Searchable single-select. `options` is the primary data collection (json attr
// + prop). `onSearch`/`onCreate` are functions that RETURN data to the component
// (a Promise of options, a new option), so they are JS properties, not events —
// an event wrapper would discard their return value.
defineZenElement<ComboboxProps & AriaLabelProps>({
  tag: "zen-combobox",
  factory: (props) => {
    const inner = Combobox(withAria(props) as ComboboxProps);
    return {
      el: inner.el,
      update: (next) => inner.update(withAria(next) as Partial<ComboboxProps>),
      destroy: () => inner.destroy(),
    };
  },
  attrs: {
    // Forwarded to the trigger, the control that takes focus.
    ...ARIA_DESCRIBED_ATTRS,
    value: "string",
    "default-value": "string",
    placeholder: "string",
    "search-placeholder": "string",
    "empty-message": "string",
    "debounce-ms": "number",
    creatable: "boolean",
    "create-label": "string",
    width: "string",
    disabled: "boolean",
    invalid: "boolean",
    options: "json",
  },
  props: ["options", "onSearch", "onCreate"],
  events: { onValueChange: "zen-value-change" },
  childrenProp: false,
});

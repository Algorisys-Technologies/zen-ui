import { Likert, type LikertProps } from "@algorisys/zen-ui-vanilla";
import { withAria, type AriaLabelProps } from "../lib/aria";
import { defineZenElement } from "../lib/define";

// Agree/disagree scale. `options` is the primary collection (json attr + JS prop);
// an option may carry a `renderOption` fn that json cannot express, so callers set
// the JS prop when marks are custom nodes. `value` is a controlled string.
// `aria-labelledby` names the scale from a heading already on the page, in place
// of `question`; it is forwarded to the radiogroup, not left on the host.
defineZenElement<LikertProps & AriaLabelProps>({
  tag: "zen-likert",
  factory: (props) => {
    const inner = Likert(withAria(props) as LikertProps);
    return {
      el: inner.el,
      update: (next) => inner.update(withAria(next) as Partial<LikertProps>),
      destroy: () => inner.destroy(),
    };
  },
  attrs: {
    value: "string",
    "default-value": "string",
    question: "string",
    options: "json",
    layout: "string",
    "min-label": "string",
    "max-label": "string",
    disabled: "boolean",
    "read-only": "boolean",
    name: "string",
    "aria-labelledby": "string",
  },
  props: ["options"],
  events: { onValueChange: "zen-value-change" },
  childrenProp: false,
});

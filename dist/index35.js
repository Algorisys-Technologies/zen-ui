import { jsx as o } from "react/jsx-runtime";
import * as d from "react";
import { Root as s, Anchor as c, Trigger as m, Portal as p, Content as e } from "./index218.js";
import { cn as i } from "./index204.js";
const b = s, h = m, P = c, f = d.forwardRef(({ className: n, align: r = "center", sideOffset: t = 4, ...a }, z) => /* @__PURE__ */ o(p, { children: /* @__PURE__ */ o(
  e,
  {
    ref: z,
    align: r,
    sideOffset: t,
    className: i(
      "zen-z-[var(--zen-z-overlay,50)] zen-w-72 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-4 zen-text-zen-foreground zen-shadow-md zen-outline-none",
      n
    ),
    ...a
  }
) }));
f.displayName = e.displayName;
export {
  b as Popover,
  P as PopoverAnchor,
  f as PopoverContent,
  h as PopoverTrigger
};
//# sourceMappingURL=index35.js.map

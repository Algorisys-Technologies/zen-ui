import type { Routes } from "@angular/router";
// Static imports, one per demo: check:nav reads `import X from "./demos/…"` and
// `{ path: "…", component: X }` to prove each nav.ts `source` is the file the
// route really renders. Keep both on one line each.
import Welcome from "./demos/welcome";
import ButtonDemo from "./demos/button";
import LinkDemo from "./demos/link";
import SeparatorDemo from "./demos/separator";
import CheckboxDemo from "./demos/checkbox";
import BadgeDemo from "./demos/badge";
import SearchDemo from "./demos/search";
import DialogDemo from "./demos/dialog";
import PopoverDemo from "./demos/popover";
import TooltipDemo from "./demos/tooltip";
import TabsDemo from "./demos/tabs";
import IconDemo from "./demos/icon";

export const routes: Routes = [
  { path: "", component: Welcome, pathMatch: "full" },
  { path: "button", component: ButtonDemo },
  { path: "link", component: LinkDemo },
  { path: "separator", component: SeparatorDemo },
  { path: "checkbox", component: CheckboxDemo },
  { path: "badge", component: BadgeDemo },
  { path: "search", component: SearchDemo },
  { path: "dialog", component: DialogDemo },
  { path: "popover", component: PopoverDemo },
  { path: "tooltip", component: TooltipDemo },
  { path: "tabs", component: TabsDemo },
  { path: "icon", component: IconDemo },
  { path: "**", redirectTo: "" },
];

import { jsx as t } from "react/jsx-runtime";
import { cn as n } from "./index204.js";
const i = (e) => n(
  "zen-z-[var(--zen-z-overlay,50)] zen-min-w-32 zen-overflow-hidden zen-rounded-zen-md zen-border zen-bg-zen-background zen-p-1 zen-text-zen-foreground zen-shadow-md",
  e
), d = (e, z) => n(
  "zen-flex zen-cursor-default zen-items-center zen-gap-2 zen-select-none zen-rounded-zen-sm zen-px-2 zen-py-zen-menu-y zen-text-sm zen-outline-none",
  "data-[state=open]:zen-bg-zen-muted data-[highlighted]:zen-bg-zen-muted",
  e && "zen-pl-8",
  z
), l = (e, z, o) => n(
  // An `asChild` link would otherwise take the page's link colour and underline.
  "zen-text-inherit zen-no-underline",
  "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-gap-2 zen-rounded-zen-sm zen-px-2 zen-py-zen-menu-y zen-text-sm zen-outline-none",
  "data-[highlighted]:zen-bg-zen-muted",
  "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
  e === "destructive" && "zen-text-zen-error data-[highlighted]:zen-bg-zen-error-soft data-[highlighted]:zen-text-zen-error-soft-fg",
  z && "zen-pl-8",
  o
), a = (e) => n(
  "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-rounded-zen-sm zen-py-zen-menu-y zen-pl-8 zen-pr-2 zen-text-sm zen-outline-none",
  "data-[highlighted]:zen-bg-zen-muted",
  "data-[disabled]:zen-pointer-events-none data-[disabled]:zen-opacity-50",
  e
), c = "zen-absolute zen-start-2 zen-flex zen-h-3.5 zen-w-3.5 zen-items-center zen-justify-center", u = (e, z) => n(
  "zen-px-2 zen-py-1.5 zen-text-xs zen-font-semibold zen-text-zen-muted-fg",
  e && "zen-pl-8",
  z
), m = (e) => n("-zen-mx-1 zen-my-1 zen-h-px zen-bg-zen-border", e), h = (e) => n("zen-ml-auto zen-text-xs zen-tracking-widest zen-text-zen-muted-fg", e), g = () => /* @__PURE__ */ t("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ t("polyline", { points: "20 6 9 17 4 12" }) }), p = () => /* @__PURE__ */ t("svg", { width: "8", height: "8", viewBox: "0 0 24 24", fill: "currentColor", children: /* @__PURE__ */ t("circle", { cx: "12", cy: "12", r: "6" }) }), x = () => /* @__PURE__ */ t("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "zen-ml-auto", children: /* @__PURE__ */ t("polyline", { points: "9 18 15 12 9 6" }) });
export {
  g as CheckIcon,
  x as ChevronRightIcon,
  p as DotIcon,
  i as menuContentClass,
  a as menuIndicatorItemClass,
  c as menuIndicatorSlotClass,
  l as menuItemClass,
  u as menuLabelClass,
  m as menuSeparatorClass,
  h as menuShortcutClass,
  d as menuSubTriggerClass
};
//# sourceMappingURL=index239.js.map

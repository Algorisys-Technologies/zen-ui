const r = {
  default: "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-border-zen-primary",
  info: "zen-bg-zen-info-soft zen-text-zen-info-soft-fg zen-border-zen-info",
  success: "zen-bg-zen-success-soft zen-text-zen-success-soft-fg zen-border-zen-success",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg zen-border-zen-warning",
  error: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-border-zen-error"
}, o = {
  default: "zen-bg-zen-primary",
  info: "zen-bg-zen-info",
  success: "zen-bg-zen-success",
  warning: "zen-bg-zen-warning",
  error: "zen-bg-zen-error"
};
function t(e, n) {
  if (e && !(n === "chip" || n === "row"))
    return {
      backgroundColor: `color-mix(in srgb, ${e} 18%, var(--zen-color-background))`,
      borderColor: e,
      color: "var(--zen-color-foreground)"
    };
}
const z = (e) => !!e && getComputedStyle(e).direction === "rtl", s = (e, n) => e.getFullYear() === n.getFullYear() && e.getMonth() === n.getMonth() && e.getDate() === n.getDate(), g = [];
export {
  o as DOT_CLASS,
  g as NO_EVENTS,
  r as STATE_CLASS,
  t as customColorStyle,
  z as isRtl,
  s as sameDay
};
//# sourceMappingURL=index316.js.map

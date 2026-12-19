import * as t from "react";
const r = typeof window < "u" ? t.useLayoutEffect : t.useEffect, o = t.version.startsWith("18.");
function n(e) {
  return e ? { inert: o ? "" : !0 } : {};
}
export {
  n as inertProps,
  r as useIsomorphicLayoutEffect
};
//# sourceMappingURL=index207.js.map

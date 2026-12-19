import { differenceInCalendarDays as a } from "./index430.js";
import { startOfYear as e } from "./index457.js";
import { toDate as o } from "./index489.js";
function s(t, f) {
  const r = o(t, f?.in);
  return a(r, e(r)) + 1;
}
export {
  s as getDayOfYear
};
//# sourceMappingURL=index499.js.map

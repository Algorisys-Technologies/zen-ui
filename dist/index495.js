import { differenceInCalendarDays as a } from "./index428.js";
import { startOfYear as e } from "./index455.js";
import { toDate as o } from "./index485.js";
function s(t, f) {
  const r = o(t, f?.in);
  return a(r, e(r)) + 1;
}
export {
  s as getDayOfYear
};
//# sourceMappingURL=index495.js.map

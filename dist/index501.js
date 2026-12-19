import { constructFrom as f } from "./index488.js";
import { getISOWeekYear as s } from "./index502.js";
import { startOfISOWeek as a } from "./index454.js";
function O(t, e) {
  const o = s(t, e), r = f(t, 0);
  return r.setFullYear(o, 0, 4), r.setHours(0, 0, 0, 0), a(r);
}
export {
  O as startOfISOWeekYear
};
//# sourceMappingURL=index501.js.map

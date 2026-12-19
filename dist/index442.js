import { millisecondsInWeek as f } from "./index490.js";
import { startOfWeek as m } from "./index456.js";
import { startOfWeekYear as i } from "./index503.js";
import { toDate as n } from "./index489.js";
function s(r, t) {
  const e = n(r, t?.in), o = +m(e, t) - +i(e, t);
  return Math.round(o / f) + 1;
}
export {
  s as getWeek
};
//# sourceMappingURL=index442.js.map

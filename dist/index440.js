import { millisecondsInWeek as f } from "./index486.js";
import { startOfWeek as m } from "./index454.js";
import { startOfWeekYear as i } from "./index499.js";
import { toDate as n } from "./index485.js";
function s(r, t) {
  const e = n(r, t?.in), o = +m(e, t) - +i(e, t);
  return Math.round(o / f) + 1;
}
export {
  s as getWeek
};
//# sourceMappingURL=index440.js.map

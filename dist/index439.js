import { millisecondsInWeek as f } from "./index490.js";
import { startOfISOWeek as i } from "./index454.js";
import { startOfISOWeekYear as m } from "./index501.js";
import { toDate as n } from "./index489.js";
function c(e, o) {
  const t = n(e, o?.in), r = +i(t) - +m(t);
  return Math.round(r / f) + 1;
}
export {
  c as getISOWeek
};
//# sourceMappingURL=index439.js.map

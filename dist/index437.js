import { millisecondsInWeek as f } from "./index486.js";
import { startOfISOWeek as i } from "./index452.js";
import { startOfISOWeekYear as m } from "./index497.js";
import { toDate as n } from "./index485.js";
function c(e, o) {
  const t = n(e, o?.in), r = +i(t) - +m(t);
  return Math.round(r / f) + 1;
}
export {
  c as getISOWeek
};
//# sourceMappingURL=index437.js.map

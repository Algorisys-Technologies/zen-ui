import { normalizeDates as m } from "./index488.js";
import { startOfDay as t } from "./index451.js";
function s(r, a, e) {
  const [o, i] = m(
    e?.in,
    r,
    a
  );
  return +t(o) == +t(i);
}
export {
  s as isSameDay
};
//# sourceMappingURL=index444.js.map

import { normalizeDates as m } from "./index488.js";
import { startOfDay as t } from "./index454.js";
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
//# sourceMappingURL=index447.js.map

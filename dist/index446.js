import { normalizeDates as m } from "./index492.js";
import { startOfDay as t } from "./index453.js";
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
//# sourceMappingURL=index446.js.map

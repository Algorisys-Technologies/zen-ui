import { normalizeDates as o } from "./index488.js";
function i(r, a, n) {
  const [e, t] = o(
    n?.in,
    r,
    a
  );
  return e.getFullYear() === t.getFullYear() && e.getMonth() === t.getMonth();
}
export {
  i as isSameMonth
};
//# sourceMappingURL=index448.js.map

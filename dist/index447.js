import { normalizeDates as o } from "./index492.js";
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
//# sourceMappingURL=index447.js.map

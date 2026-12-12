import { useMulti as i } from "./index476.js";
import { useRange as o } from "./index477.js";
import { useSingle as s } from "./index478.js";
function f(e, n) {
  const t = s(e, n), r = i(e, n), u = o(e, n);
  switch (e.mode) {
    case "single":
      return t;
    case "multiple":
      return r;
    case "range":
      return u;
    default:
      return;
  }
}
export {
  f as useSelection
};
//# sourceMappingURL=index381.js.map

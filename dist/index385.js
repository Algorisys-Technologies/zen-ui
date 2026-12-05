import { useMulti as i } from "./index469.js";
import { useRange as o } from "./index470.js";
import { useSingle as s } from "./index471.js";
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
//# sourceMappingURL=index385.js.map

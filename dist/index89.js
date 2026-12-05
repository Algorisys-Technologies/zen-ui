import { jsx as c } from "react/jsx-runtime";
import * as o from "react";
import { DirectionProvider as n } from "./index243.js";
import "./index204.js";
import { readDocumentDirection as t, observeDocumentDirection as p } from "./index212.js";
import "./index213.js";
import "./index28.js";
import "./index112.js";
import "./index115.js";
const x = ({ dir: i, children: e }) => {
  const [m, r] = o.useState(t);
  return o.useEffect(() => (r(t()), p(r)), []), /* @__PURE__ */ c(n, { dir: i ?? m, children: e });
};
export {
  x as DirectionProvider
};
//# sourceMappingURL=index89.js.map

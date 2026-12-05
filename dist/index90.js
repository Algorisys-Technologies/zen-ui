import { jsx as v } from "react/jsx-runtime";
import * as r from "react";
import { formatMessage as f } from "./index244.js";
import { defaultMessage as m } from "./index245.js";
const c = r.createContext(void 0), M = ({ locale: t, currency: e, messages: u, children: l }) => {
  const o = r.useContext(c), d = r.useMemo(() => {
    const i = t ?? o?.locale;
    return {
      locale: i,
      currency: e ?? o?.currency,
      t: (n, s) => {
        const a = u?.[n];
        return a === void 0 && o ? o.t(n, s) : f(a ?? m(n), s, i);
      }
    };
  }, [t, e, u, o]);
  return /* @__PURE__ */ v(c.Provider, { value: d, children: l });
}, x = {
  locale: void 0,
  currency: void 0,
  t: (t, e) => f(m(t), e)
};
function N() {
  return r.useContext(c) ?? x;
}
export {
  M as LocaleProvider,
  N as useLocale
};
//# sourceMappingURL=index90.js.map

import * as r from "react";
function s(u, c) {
  const n = r.useRef(null);
  return {
    onOpenAutoFocus: (t) => {
      const e = document.activeElement;
      n.current = e instanceof HTMLElement && e !== document.body ? e : null, u?.(t);
    },
    onCloseAutoFocus: (t) => {
      c?.(t);
      const e = n.current;
      if (n.current = null, t.defaultPrevented || !e || !e.isConnected) return;
      const o = document.activeElement;
      o && o !== document.body || (t.preventDefault(), e.focus());
    }
  };
}
export {
  s as useRestoreFocus
};
//# sourceMappingURL=index244.js.map

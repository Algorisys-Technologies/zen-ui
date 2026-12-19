import { jsx as x, jsxs as xe, Fragment as lt } from "react/jsx-runtime";
import * as a from "react";
import { useSortable as Dt } from "./index256.js";
import { CSS as Lt } from "./index257.js";
import { useVirtualizer as zt } from "./index254.js";
import { cellKeyTarget as Tt, ownsArrowKeys as Mt, rowKeyTarget as At } from "./index171.js";
import { clampRange as rt, rangeRect as Nt, inRect as it, pastePlan as Ft, parseTsv as Bt, toTsv as Ht } from "./index487.js";
import { useIsomorphicLayoutEffect as Se } from "./index207.js";
import { columnCellClass as st } from "./index260.js";
import { TableBody as Kt, TableRow as Re, TableCell as Ce, Table as Pt } from "./index104.js";
import { EditableCell as Vt } from "./index262.js";
import { useLocale as qt } from "./index90.js";
import { defaultRangeExtractor as Ot, measureElement as $t } from "./index313.js";
import { cn as Ve } from "./index204.js";
const Gt = a.createContext(null), ct = (f, k) => `${f}\0${k}`, oe = { row: 0, col: 0 };
function ln(f) {
  const k = qt(), {
    table: R,
    loading: Q,
    emptyMessage: K,
    colSpan: P,
    sepCellClass: re,
    pinStyle: j,
    editingCell: M,
    startEdit: ie,
    commitEdit: se,
    cancelEdit: Ie,
    rowClassName: ke,
    renderCell: H,
    expansionEnabled: W,
    renderSubRow: N,
    rowOrderingActive: ce,
    keyboard: D,
    selectable: J,
    onRowActivate: m,
    rowLabel: w,
    cellNav: y,
    virtualize: S,
    rowDrag: z,
    menuTargets: Y
  } = f, qe = R.getRowModel(), at = R.getState().rowPinning, C = a.useMemo(
    () => f.rowPinning ? [...R.getTopRows(), ...R.getCenterRows(), ...R.getBottomRows()] : qe.rows,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getTopRows / getCenterRows / getBottomRows are TanStack memos over exactly these two
    [f.rowPinning, qe, at]
  ), F = a.useRef(null), [B, ut] = a.useState(null), dt = a.useCallback((e) => {
    F.current = e, ut(e);
  }, []), De = a.useMemo(() => new Map(C.map((e, t) => [e.id, t])), [C]), ft = R.getAllLeafColumns().length, le = a.useMemo(() => {
    if (!S) return [];
    const e = [];
    for (const t of C)
      e.push({ kind: "row", row: t }), W && N && t.getIsExpanded() && !t.getIsGrouped() && e.push({ kind: "sub", row: t });
    return e;
  }, [S, C, W, N]), X = a.useMemo(() => {
    const e = /* @__PURE__ */ new Map();
    return le.forEach((t, n) => t.kind === "row" && e.set(t.row.id, n)), e;
  }, [le]), Z = a.useRef(null), [mt, Le] = a.useState(0), ze = Math.min(mt, Math.max(C.length - 1, 0)), ee = a.useRef(/* @__PURE__ */ new Map()), Te = a.useRef(null), gt = (e) => {
    const t = F.current, n = ee.current.get(e), i = t?.parentElement;
    if (!n || !i || document.activeElement !== n) return;
    const u = t?.tHead?.getBoundingClientRect().bottom ?? i.getBoundingClientRect().top, l = i.getBoundingClientRect().top + i.clientHeight, d = n.getBoundingClientRect();
    d.top < u ? i.scrollTop -= u - d.top : d.bottom > l && (i.scrollTop += d.bottom - l);
  }, ae = a.useRef(X);
  ae.current = X;
  const Me = (e) => {
    const t = Z.current;
    if (!t) {
      ee.current.get(e)?.focus();
      return;
    }
    const n = ae.current.get(e);
    n !== void 0 && t.scrollToItem(n);
    const i = ee.current.get(e);
    i ? i.focus({ preventScroll: !0 }) : Te.current = e, requestAnimationFrame(() => requestAnimationFrame(() => gt(e)));
  }, pt = (e, t, n) => {
    if (e.altKey || Mt(e.target) || e.target.closest?.('[data-drag-handle][aria-pressed="true"]')) return;
    const i = e.target === e.currentTarget, u = At(e.key, n, C.length);
    if (u !== null) {
      e.preventDefault();
      const l = C[u];
      if (!l) return;
      Le(u), Me(l.id);
      return;
    }
    i && (e.key === "Enter" && m ? (e.preventDefault(), m(t, e)) : e.key === " " && J && t.getCanSelect() ? (e.preventDefault(), t.toggleSelected()) : (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && J && (e.preventDefault(), R.toggleAllPageRowsSelected(!R.getIsAllPageRowsSelected())));
  }, Oe = R.getVisibleLeafColumns(), _ = a.useMemo(
    () => y ? Oe.filter((e) => !e.id.startsWith("__")) : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the visible columns, by identity of their ids
    [y, Oe.map((e) => e.id).join("\0")]
  ), Ae = a.useMemo(() => new Map(_.map((e, t) => [e.id, t])), [_]), [$e, vt] = a.useState(oe), [Ge, ht] = a.useState({ anchor: oe, focus: oe }), je = a.useRef($e), Ne = a.useRef(Ge), We = (e) => {
    je.current = e, vt(e);
  }, V = (e) => {
    Ne.current = e, ht(e);
  }, Je = (e, t, n) => rt({ anchor: e, focus: e }, t, n)?.anchor ?? oe, Ye = (e, t, n) => {
    const i = rt(e, t, n);
    return i ? Nt(i) : null;
  }, ue = Je($e, C.length, _.length), q = Ye(Ge, C.length, _.length), wt = !!q && (q.top !== q.bottom || q.left !== q.right), de = a.useRef(/* @__PURE__ */ new Map()), Fe = a.useRef(null), Be = (e) => {
    const t = F.current, n = de.current.get(e), i = t?.parentElement;
    if (!n || !i || document.activeElement !== n) return;
    const u = i.getBoundingClientRect(), l = n.getBoundingClientRect();
    if (i.scrollHeight > i.clientHeight) {
      const d = t?.tHead?.getBoundingClientRect().bottom ?? u.top, p = u.top + i.clientHeight;
      l.top < d ? i.scrollTop -= d - l.top : l.bottom > p && (i.scrollTop += l.bottom - p);
    } else (l.top < 0 || l.bottom > window.innerHeight) && n.scrollIntoView({ block: "nearest" });
    if (i.scrollWidth > i.clientWidth && getComputedStyle(n).position !== "sticky") {
      let d = u.left, p = u.left + i.clientWidth;
      for (const T of Array.from(n.parentElement?.children ?? [])) {
        if (T === n || getComputedStyle(T).position !== "sticky") continue;
        const L = T.getBoundingClientRect();
        L.right <= l.left + 1 ? d = Math.max(d, L.right) : L.left >= l.right - 1 && (p = Math.min(p, L.left));
      }
      l.left < d ? i.scrollLeft -= d - l.left : l.right > p && (i.scrollLeft += l.right - p);
    }
  }, fe = a.useRef({ rows: C, navCols: _, navColIndex: Ae, rowIndex: De, editingCell: M, props: f });
  fe.current = { rows: C, navCols: _, navColIndex: Ae, rowIndex: De, editingCell: M, props: f };
  const me = (e, t) => {
    if (e.getIsGrouped()) return !1;
    const n = t.columnDef.meta;
    return typeof n?.editable == "function" ? n.editable(e.original) : !!n?.editable;
  }, I = a.useRef(null);
  {
    const e = () => fe.current, t = () => e().rows.length, n = () => e().navCols.length, i = () => Je(je.current, t(), n()), u = () => Ye(Ne.current, t(), n()), l = (o) => {
      const r = o?.closest?.("td[data-col]");
      if (!r || !F.current?.contains(r)) return null;
      const s = e().rowIndex.get(r.dataset.row ?? "") ?? -1, c = e().navColIndex.get(r.dataset.col ?? "");
      return s < 0 || c === void 0 ? null : { td: r, at: { row: s, col: c } };
    }, d = (o) => {
      const r = e().rows[o.row], s = e().navCols[o.col];
      if (!r || !s) return;
      const c = ct(r.id, s.id), g = Z.current;
      if (g) {
        const h = ae.current.get(r.id);
        h !== void 0 && g.scrollToItem(h);
      }
      const v = de.current.get(c);
      v ? v.focus({ preventScroll: !0 }) : Fe.current = c, Be(c), requestAnimationFrame(() => requestAnimationFrame(() => Be(c)));
    }, p = (o) => {
      We(o), V({ anchor: o, focus: o }), d(o);
    }, T = (o) => {
      V({ anchor: i(), focus: o });
      const r = e().rows[o.row], s = Z.current;
      if (s && r) {
        const c = ae.current.get(r.id);
        c !== void 0 && s.scrollToItem(c);
      }
    }, L = (o, r) => {
      const s = o.getValue(r.id);
      return s == null ? "" : s instanceof Date ? s.toISOString() : typeof s == "object" ? JSON.stringify(s) : String(s);
    }, A = (o, r, s) => {
      if (!me(o, r)) return null;
      const c = r.columnDef.meta;
      if (c?.editVariant === "number") {
        const g = s.trim();
        if (g === "") return { value: null };
        const v = Number(g.replace(/[,\s]/g, ""));
        return Number.isFinite(v) ? { value: v } : null;
      }
      if (c?.editVariant === "select") {
        const g = c.editOptions ?? [], v = g.find((h) => h.value === s) ?? g.find((h) => h.label.toLowerCase() === s.trim().toLowerCase());
        return v ? { value: v.value } : null;
      }
      return { value: s };
    }, O = (o, r) => {
      const s = [];
      for (let c = o.top; c <= o.bottom; c++) {
        const g = e().rows[c];
        if (g)
          for (let v = o.left; v <= o.right; v++) {
            const h = e().navCols[v];
            if (!h) continue;
            const b = A(g, h, r(c, v));
            b && s.push({ rowId: g.id, columnId: h.id, value: b.value });
          }
      }
      return s;
    }, U = (o) => setTimeout(() => p(o)), he = (o) => {
      const r = l(o.target);
      if (!r) return;
      const { td: s, at: c } = r;
      if (o.target !== s) {
        if (!e().editingCell) return;
        o.key === "Escape" ? U(c) : o.key === "Enter" && !o.shiftKey ? U({ row: Math.min(c.row + 1, t() - 1), col: c.col }) : o.key === "Tab" && (o.preventDefault(), p({ row: c.row, col: Math.min(Math.max(c.col + (o.shiftKey ? -1 : 1), 0), n() - 1) }));
        return;
      }
      if (o.altKey) return;
      const g = o.ctrlKey || o.metaKey, v = getComputedStyle(s).direction === "rtl", h = v && o.key === "ArrowLeft" ? "ArrowRight" : v && o.key === "ArrowRight" ? "ArrowLeft" : o.key, b = Tt(h, o.shiftKey ? Ne.current.focus : c, t(), n(), g);
      if (b) {
        o.preventDefault(), o.shiftKey ? T(b) : p(b);
        return;
      }
      const $ = e().rows[c.row], ne = e().navCols[c.col];
      if (!$ || !ne) return;
      const G = u(), kt = !!G && (G.top !== G.bottom || G.left !== G.right);
      g && h.toLowerCase() === "a" ? (o.preventDefault(), V({ anchor: oe, focus: { row: t() - 1, col: n() - 1 } })) : h === "Escape" && kt ? (o.preventDefault(), V({ anchor: c, focus: c })) : (h === "Enter" || h === "F2") && me($, ne) ? (o.preventDefault(), e().props.startEdit($.id, ne.id)) : (h === "Delete" || h === "Backspace") && G ? (o.preventDefault(), e().props.editCells?.(O(G, () => ""))) : h.length === 1 && !g && me($, ne) && (o.preventDefault(), e().props.startEdit($.id, ne.id, h));
    }, we = (o) => {
      const r = l(o.target);
      if (!r || e().editingCell) return;
      const s = e().rows[r.at.row], c = e().navCols[r.at.col];
      s && c && me(s, c) && e().props.startEdit(s.id, c.id);
    }, be = (o) => {
      if (o.button !== 0) return;
      const r = l(o.target);
      if (!r || e().editingCell && r.td.contains(document.activeElement) && document.activeElement !== r.td) return;
      if (o.shiftKey) {
        o.preventDefault(), T(r.at);
        return;
      }
      We(r.at), V({ anchor: r.at, focus: r.at }), I.current?.stop?.();
      const s = F.current;
      if (!s) return;
      const c = s.style.userSelect, g = (h) => {
        const b = l(h.target);
        b && (s.style.userSelect = "none", V({ anchor: i(), focus: b.at }));
      }, v = () => {
        s.removeEventListener("pointerover", g), window.removeEventListener("pointerup", v), window.removeEventListener("pointercancel", v), s.style.userSelect = c, I.current && (I.current.stop = void 0);
      };
      s.addEventListener("pointerover", g), window.addEventListener("pointerup", v), window.addEventListener("pointercancel", v), I.current && (I.current.stop = v);
    }, ye = (o) => {
      if (e().editingCell || !l(document.activeElement)) return;
      const r = u();
      if (!r || !o.clipboardData) return;
      const s = [];
      for (let c = r.top; c <= r.bottom; c++) {
        const g = e().rows[c];
        if (!g) continue;
        const v = [];
        for (let h = r.left; h <= r.right; h++) {
          const b = e().navCols[h];
          v.push(b ? L(g, b) : "");
        }
        s.push(v);
      }
      o.clipboardData.setData("text/plain", Ht(s)), o.preventDefault();
    }, Ee = (o) => {
      if (e().editingCell || !l(document.activeElement)) return;
      const r = o.clipboardData?.getData("text/plain"), s = u();
      if (!r || !s) return;
      o.preventDefault();
      const c = Ft(Bt(r), s, t(), n());
      if (c.length === 0) return;
      const g = new Map(c.map((b) => [`${b.row}:${b.col}`, b.value])), v = Math.max(...c.map((b) => b.row)), h = Math.max(...c.map((b) => b.col));
      e().props.editCells?.(O({ top: s.top, left: s.left, bottom: v, right: h }, (b, $) => g.get(`${b}:${$}`) ?? "")), V({ anchor: { row: s.top, col: s.left }, focus: { row: v, col: h } });
    }, E = (o) => {
      const r = o.target?.closest?.("tr[data-row-id]");
      if (!r || !F.current?.contains(r)) return;
      const s = r.dataset.rowId ?? "", c = e().rowIndex.get(s) ?? -1;
      if (!(c < 0))
        if (e().props.cellNav) {
          const g = l(o.target), v = u();
          g && !(v && it(v, g.at.row, g.at.col)) && p(g.at);
        } else e().props.keyboard && (Le(c), Me(s));
    };
    I.current = { keydown: he, dblclick: we, pointerdown: be, copy: ye, paste: Ee, focusCell: d, contextmenu: E, stop: I.current?.stop };
  }
  a.useEffect(() => {
    const e = F.current;
    if (!y || !e) return;
    const t = (d) => I.current?.keydown(d), n = (d) => I.current?.dblclick(d), i = (d) => I.current?.pointerdown(d), u = (d) => I.current?.copy(d), l = (d) => I.current?.paste(d);
    return e.addEventListener("keydown", t, !0), e.addEventListener("dblclick", n), e.addEventListener("pointerdown", i), e.addEventListener("copy", u), e.addEventListener("paste", l), () => {
      e.removeEventListener("keydown", t, !0), e.removeEventListener("dblclick", n), e.removeEventListener("pointerdown", i), e.removeEventListener("copy", u), e.removeEventListener("paste", l), I.current?.stop?.();
    };
  }, [y]), a.useEffect(() => {
    const e = B;
    if (!Y || !e) return;
    const t = (n) => I.current?.contextmenu(n);
    return e.addEventListener("contextmenu", t), () => e.removeEventListener("contextmenu", t);
  }, [Y, B]);
  const te = a.useRef(!1), _e = a.useRef(() => {
  });
  _e.current = () => {
    if (y) I.current?.focusCell(ue);
    else {
      const e = C[ze];
      e && Me(e.id);
    }
  }, a.useEffect(() => {
    const e = F.current;
    if (!(D || y) || !e) return;
    const t = () => te.current = !0, n = (i) => {
      const u = i.relatedTarget;
      if (u) {
        e.contains(u) || (te.current = !1);
        return;
      }
      const l = i.target;
      setTimeout(() => {
        const d = document.activeElement;
        l.isConnected && (!d || d === document.body) && (te.current = !1);
      });
    };
    return e.addEventListener("focusin", t), e.addEventListener("focusout", n), () => {
      e.removeEventListener("focusin", t), e.removeEventListener("focusout", n);
    };
  }, [D, y]), a.useEffect(() => {
    if (!te.current) return;
    const e = setTimeout(() => {
      const t = document.activeElement;
      !te.current || t && t !== document.body || _e.current();
    });
    return () => clearTimeout(e);
  }, [C]);
  const [ge, Ue] = a.useState(null), [He, bt] = a.useState(null), Qe = a.useRef(null), pe = a.useRef(void 0);
  a.useEffect(() => () => pe.current?.(), []);
  const Xe = (e, t) => {
    const n = F.current, i = n?.parentElement, u = Z.current;
    if (t.button !== 0 || !u || !i) return;
    t.preventDefault(), pe.current?.();
    const l = (E) => {
      Qe.current = E, bt(E);
    };
    let d = t.clientY, p = 0;
    const T = () => {
      const E = i.getBoundingClientRect(), o = n?.tHead?.getBoundingClientRect().bottom ?? E.top;
      return { rect: E, top: o, bottom: E.top + i.clientHeight };
    }, L = () => {
      const { rect: E, top: o, bottom: r } = T(), s = Math.min(Math.max(d, o), r - 1), c = i.scrollTop + (s - E.top), g = u.itemAt(c);
      g && l(c > (g.start + g.end) / 2 ? g.index + 1 : g.index);
    }, A = 40, O = () => {
      const { top: E, bottom: o } = T(), r = d < E + A ? d - (E + A) : d > o - A ? d - (o - A) : 0;
      r && (i.scrollTop += Math.max(-200, Math.min(200, Math.round(r / 3) || Math.sign(r))), L()), p = requestAnimationFrame(O);
    }, U = (E) => {
      const o = fe.current.rowIndex.get(e), r = Qe.current;
      if (Ee(), !E || o === void 0 || r === null) return;
      const s = r > o ? r - 1 : r;
      s !== o && fe.current.props.onRowMove?.(o, s);
    }, he = (E) => {
      d = E.clientY, L();
    }, we = () => U(!0), be = () => U(!1), ye = (E) => {
      E.key === "Escape" && (E.preventDefault(), E.stopPropagation(), U(!1));
    }, Ee = () => {
      cancelAnimationFrame(p), window.removeEventListener("pointermove", he), window.removeEventListener("pointerup", we), window.removeEventListener("pointercancel", be), window.removeEventListener("keydown", ye, !0), Ue(null), l(null), pe.current = void 0;
    };
    window.addEventListener("pointermove", he), window.addEventListener("pointerup", we), window.addEventListener("pointercancel", be), window.addEventListener("keydown", ye, !0), pe.current = Ee, Ue(e), L(), p = requestAnimationFrame(O);
  }, Ze = (e) => {
    if (He !== null)
      return He === e ? "before" : He === C.length && e === C.length - 1 ? "after" : void 0;
  }, yt = (e) => {
    const t = Ze(e);
    return t ? { boxShadow: `inset 0 ${t === "before" ? 2 : -2}px 0 0 var(--zen-color-primary)` } : void 0;
  }, et = a.useRef(Xe);
  et.current = Xe;
  const Et = a.useMemo(
    () => ({ active: !!z, start: (e, t) => et.current(e, t) }),
    [z]
  ), ve = [];
  if (S) {
    const e = C[y ? ue.row : ze];
    (D || y) && e && ve.push(X.get(e.id) ?? -1), M && ve.push(X.get(M.rowId) ?? -1), ge !== null && ve.push(X.get(ge) ?? -1);
  }
  const Rt = ve.filter((e) => e >= 0).join(","), Ct = (e) => (t) => {
    if (!t) {
      de.current.delete(e);
      return;
    }
    de.current.set(e, t), Fe.current === e && (Fe.current = null, queueMicrotask(() => {
      t.focus({ preventScroll: !0 }), Be(e);
    }));
  }, St = (e, t) => e.getVisibleCells().map((n) => {
    const i = j(n.column), u = M?.rowId === e.id && M?.columnId === n.column.id, l = !n.getIsGrouped() && !n.getIsAggregated() && !n.getIsPlaceholder(), d = H(n), p = y ? Ae.get(n.column.id) : void 0, T = p !== void 0 && t === ue.row && p === ue.col, L = p !== void 0 && !!q && wt && it(q, t, p);
    let A = z ? { ...i, ...yt(t) } : i;
    return i && L && (A = { ...A, background: "var(--zen-color-primary-soft)" }), /* @__PURE__ */ x(
      Ce,
      {
        ref: p !== void 0 ? Ct(ct(e.id, n.column.id)) : void 0,
        className: p === void 0 ? Ve(re, st(n.column.columnDef.meta, e)) : Ve(
          re,
          st(n.column.columnDef.meta, e),
          "focus:zen-outline focus:zen-outline-2 focus:-zen-outline-offset-2 focus:zen-outline-zen-ring",
          L && "zen-bg-zen-primary-soft"
        ),
        style: A,
        role: y ? "gridcell" : void 0,
        tabIndex: p === void 0 ? void 0 : T ? 0 : -1,
        "aria-selected": p !== void 0 ? L || T ? "true" : "false" : void 0,
        "data-row": p !== void 0 ? e.id : void 0,
        "data-col": p !== void 0 ? n.column.id : void 0,
        "data-column": Y ? n.column.id : void 0,
        children: l ? /* @__PURE__ */ x(
          Vt,
          {
            cell: n,
            editing: u,
            onStartEdit: () => ie(e.id, n.column.id),
            onCommit: (O) => se(e.id, n.column.id, O),
            onCancel: Ie,
            navigable: p !== void 0,
            seed: u ? M?.seed : void 0,
            children: d
          }
        ) : d
      },
      n.id
    );
  }), [Ke, xt] = a.useState({
    head: 0,
    foot: 0,
    rows: {}
  }), It = f.rowPinning ? [...R.getTopRows(), ...R.getBottomRows()].map((e) => e.id).join("\0") : "";
  Se(() => {
    if (!f.rowPinning || !B || typeof ResizeObserver > "u") return;
    const e = () => {
      const n = B.querySelector("thead")?.getBoundingClientRect().height ?? 0, i = B.querySelector("tfoot")?.getBoundingClientRect().height ?? 0, u = {};
      B.querySelectorAll("tr[data-pinned-row]").forEach((l) => {
        u[l.dataset.pinnedRow] = l.getBoundingClientRect().height;
      }), xt(
        (l) => l.head === n && l.foot === i && JSON.stringify(l.rows) === JSON.stringify(u) ? l : { head: n, foot: i, rows: u }
      );
    }, t = new ResizeObserver(e);
    return B.querySelectorAll("thead, tfoot, tr[data-pinned-row]").forEach((n) => t.observe(n)), e(), () => t.disconnect();
  }, [f.rowPinning, B, It]);
  const tt = (e) => {
    if (!f.rowPinning || !f.stickyHeaderActive) return;
    const t = e.getIsPinned();
    if (!t) return;
    const n = t === "top" ? R.getTopRows() : R.getBottomRows(), i = n.findIndex((p) => p.id === e.id), u = t === "top" ? n.slice(0, i) : n.slice(i + 1);
    let l = 0;
    for (const p of u) l += Ke.rows[p.id] ?? 0;
    const d = l + (t === "top" ? Ke.head : f.footerSticky ? Ke.foot : 0);
    return {
      position: "sticky",
      ...t === "top" ? { top: `${d}px` } : { bottom: `${d}px` },
      zIndex: 5,
      background: "var(--zen-color-background)"
    };
  }, Pe = (e, t, n, i) => /* @__PURE__ */ x(
    Re,
    {
      ref: D || n || i ? (u) => {
        if (i?.setNodeRef(u), n?.measure(u), !!D) {
          if (!u) {
            ee.current.delete(e.id);
            return;
          }
          ee.current.set(e.id, u), Te.current === e.id && (Te.current = null, queueMicrotask(() => u.focus({ preventScroll: !0 })));
        }
      } : void 0,
      "data-index": n?.index,
      "data-pinned-row": f.rowPinning && e.getIsPinned() ? e.id : void 0,
      style: i ? Jt(i, tt(e)) : tt(e),
      "aria-rowindex": n ? (f.headerRowCount ?? 1) + n.index + 1 : void 0,
      "data-dragging": z && ge === e.id ? "true" : void 0,
      "data-row-id": Y ? e.id : void 0,
      "data-drop": z ? Ze(t) : void 0,
      tabIndex: D ? t === ze ? 0 : -1 : void 0,
      "aria-label": D ? w?.(e) : void 0,
      "aria-selected": D && J ? e.getIsSelected() ? "true" : "false" : void 0,
      onKeyDown: D ? (u) => pt(u, e, t) : void 0,
      onFocus: D ? () => Le(t) : void 0,
      "data-state": e.getIsSelected() ? "selected" : void 0,
      "data-grouped": e.getIsGrouped() ? "true" : void 0,
      className: Ve(
        e.getIsGrouped() && "zen-bg-zen-muted zen-font-medium",
        z && ge === e.id && "zen-opacity-50",
        D && "focus-visible:zen-outline focus-visible:zen-outline-2 focus-visible:-zen-outline-offset-2 focus-visible:zen-outline-zen-ring",
        ke?.(e)
      ),
      children: St(e, t)
    },
    n ? `row:${e.id}` : void 0
  ), nt = (e, t) => /* @__PURE__ */ x(
    Re,
    {
      ref: t?.measure,
      "data-expanded-of": e.id,
      "data-index": t?.index,
      "aria-rowindex": t ? (f.headerRowCount ?? 1) + t.index + 1 : void 0,
      children: /* @__PURE__ */ x(Ce, { colSpan: e.getVisibleCells().length, className: "zen-p-0 zen-bg-zen-muted", children: N(e) })
    },
    t ? `sub:${e.id}` : void 0
  ), ot = /* @__PURE__ */ x(Kt, { children: Q ? /* @__PURE__ */ x(Re, { children: /* @__PURE__ */ x(Ce, { colSpan: P, className: "zen-text-center zen-text-zen-muted-fg zen-py-6", children: k.t("dataTable.loading") }) }) : C.length === 0 ? /* @__PURE__ */ x(Re, { children: /* @__PURE__ */ x(Ce, { colSpan: P, className: "zen-text-center zen-text-zen-muted-fg zen-py-6", children: K }) }) : S ? /* @__PURE__ */ x(
    jt,
    {
      items: le,
      tableEl: B,
      estimatedRowHeight: f.estimatedRowHeight,
      colCount: ft,
      keepKey: Rt,
      onReady: (e) => Z.current = e,
      children: (e, t) => e.kind === "row" ? Pe(e.row, De.get(e.row.id) ?? 0, t) : nt(e.row, t)
    }
  ) : C.map(
    (e, t) => ce ? /* @__PURE__ */ x(Wt, { id: e.id, children: (n) => Pe(e, t, void 0, n) }, e.id) : /* @__PURE__ */ xe(a.Fragment, { children: [
      Pe(e, t),
      W && e.getIsExpanded() && !e.getIsGrouped() && N ? nt(e) : null
    ] }, e.id)
  ) });
  return /* @__PURE__ */ xe(
    Pt,
    {
      ref: dt,
      containerClassName: f.containerClassName,
      containerStyle: S ? (
        // The spacer rows change height as the window moves, and the
        // browser's scroll anchoring "corrects" the scroll for that on its
        // own: a jump to a row far off landed at the top instead.
        { ...f.containerStyle, overflowAnchor: "none" }
      ) : f.containerStyle,
      className: S ? "zen-table-fixed" : void 0,
      "aria-rowcount": S ? (f.headerRowCount ?? 1) + le.length : void 0,
      role: y ? "grid" : void 0,
      "aria-multiselectable": y ? "true" : void 0,
      children: [
        f.header,
        z ? /* @__PURE__ */ x(Gt.Provider, { value: Et, children: ot }) : ot,
        f.footer
      ]
    }
  );
}
function jt({
  items: f,
  tableEl: k,
  estimatedRowHeight: R,
  colCount: Q,
  keepKey: K,
  onReady: P,
  children: re
}) {
  const [j, M] = a.useState(0);
  Se(() => {
    const m = k?.tHead;
    if (!m) return;
    M(m.offsetHeight);
    const w = new ResizeObserver(() => M(m.offsetHeight));
    return w.observe(m), () => w.disconnect();
  }, [k]);
  const ie = a.useRef(R ?? 40), se = a.useRef(R !== void 0), Ie = a.useCallback(
    (m) => {
      const w = f[m];
      return w ? `${w.kind}:${w.row.id}` : m;
    },
    [f]
  ), ke = a.useCallback(
    (m) => {
      const w = Ot(m), y = K ? K.split(",").map(Number) : [], S = [...new Set(y)].filter((z) => z < m.count && !w.includes(z));
      return S.length ? [...w, ...S].sort((z, Y) => z - Y) : w;
    },
    [K]
  ), H = zt({
    count: f.length,
    getScrollElement: () => k?.parentElement ?? null,
    estimateSize: () => ie.current,
    measureElement: (m, w, y) => {
      const S = $t(m, w, y);
      return !se.current && w && S > 0 && (se.current = !0, queueMicrotask(() => {
        ie.current = S, y.measure();
      })), S;
    },
    getItemKey: Ie,
    rangeExtractor: ke,
    scrollMargin: j,
    scrollPaddingStart: j,
    overscan: 8,
    // Rows are measured from their ref, during React's commit: a synchronous
    // re-render from there is what flushSync warns about.
    useFlushSync: !1
  });
  Se(() => {
    P({
      scrollToItem: (m) => H.scrollToIndex(m, { align: "auto" }),
      itemAt: (m) => {
        const w = H.getVirtualItemForOffset(m);
        return w && { index: w.index, start: w.start, end: w.end };
      }
    });
  }, [H, P]);
  const W = a.useRef(null);
  if (typeof document < "u") {
    const m = document.activeElement, w = k?.tBodies[0];
    W.current = w && m instanceof HTMLElement && w.contains(m) ? m : null;
  }
  Se(() => {
    const m = W.current;
    !m || !m.isConnected || document.activeElement === m || document.activeElement && document.activeElement !== document.body || m.focus({ preventScroll: !0 });
  });
  const N = H.getVirtualItems(), ce = (m, w) => /* @__PURE__ */ x("tr", { "aria-hidden": "true", "data-virtual-spacer": "", children: /* @__PURE__ */ x("td", { colSpan: Q, style: { height: m, padding: 0, border: 0 } }) }, w), D = N[N.length - 1], J = D ? H.getTotalSize() - (D.end - j) : 0;
  return /* @__PURE__ */ xe(lt, { children: [
    N.map((m, w) => {
      const y = m.start - (w === 0 ? j : N[w - 1].end), S = f[m.index];
      return /* @__PURE__ */ xe(a.Fragment, { children: [
        y > 0 ? ce(y, "gap") : null,
        S ? re(S, { index: m.index, measure: H.measureElement }) : null
      ] }, m.key);
    }),
    J > 0 ? ce(J, "bottom") : null
  ] });
}
function Wt({ id: f, children: k }) {
  const { setNodeRef: R, transform: Q, transition: K, isDragging: P } = Dt({ id: f });
  return /* @__PURE__ */ x(lt, { children: k({ setNodeRef: R, transform: Q, transition: K, isDragging: P }) });
}
function Jt(f, k) {
  return {
    ...k,
    transform: Lt.Transform.toString(f.transform),
    transition: f.transition,
    opacity: f.isDragging ? 0.6 : 1,
    position: f.isDragging ? "relative" : k?.position,
    zIndex: f.isDragging ? 1 : k?.zIndex
  };
}
export {
  ln as BodyTable,
  Gt as RowDragContext
};
//# sourceMappingURL=index263.js.map

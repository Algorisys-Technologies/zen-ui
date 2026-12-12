import { jsx as x, jsxs as Se, Fragment as ct } from "react/jsx-runtime";
import * as l from "react";
import { useSortable as kt } from "./index253.js";
import { CSS as Lt } from "./index254.js";
import { useVirtualizer as Dt } from "./index251.js";
import { cellKeyTarget as zt, ownsArrowKeys as Tt, rowKeyTarget as Mt } from "./index171.js";
import { clampRange as ot, rangeRect as At, inRect as rt, pastePlan as Nt, parseTsv as Ft, toTsv as Bt } from "./index501.js";
import { columnCellClass as it } from "./index257.js";
import { TableBody as Ht, TableRow as Re, TableCell as Ce, Table as Kt } from "./index104.js";
import { EditableCell as Pt } from "./index259.js";
import { useLocale as Vt } from "./index90.js";
import { defaultRangeExtractor as qt, measureElement as Ot } from "./index314.js";
import { cn as Pe } from "./index204.js";
const $t = l.createContext(null), st = (f, k) => `${f}\0${k}`, oe = { row: 0, col: 0 };
function sn(f) {
  const k = Vt(), {
    table: R,
    loading: Q,
    emptyMessage: K,
    colSpan: P,
    sepCellClass: re,
    pinStyle: j,
    editingCell: M,
    startEdit: ie,
    commitEdit: se,
    cancelEdit: xe,
    rowClassName: Ie,
    renderCell: H,
    expansionEnabled: W,
    renderSubRow: N,
    rowOrderingActive: ce,
    keyboard: L,
    selectable: J,
    onRowActivate: m,
    rowLabel: h,
    cellNav: y,
    virtualize: S,
    rowDrag: z,
    menuTargets: Y
  } = f, Ve = R.getRowModel(), lt = R.getState().rowPinning, C = l.useMemo(
    () => f.rowPinning ? [...R.getTopRows(), ...R.getCenterRows(), ...R.getBottomRows()] : Ve.rows,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getTopRows / getCenterRows / getBottomRows are TanStack memos over exactly these two
    [f.rowPinning, Ve, lt]
  ), F = l.useRef(null), [B, at] = l.useState(null), ut = l.useCallback((e) => {
    F.current = e, at(e);
  }, []), ke = l.useMemo(() => new Map(C.map((e, t) => [e.id, t])), [C]), dt = R.getAllLeafColumns().length, le = l.useMemo(() => {
    if (!S) return [];
    const e = [];
    for (const t of C)
      e.push({ kind: "row", row: t }), W && N && t.getIsExpanded() && !t.getIsGrouped() && e.push({ kind: "sub", row: t });
    return e;
  }, [S, C, W, N]), X = l.useMemo(() => {
    const e = /* @__PURE__ */ new Map();
    return le.forEach((t, n) => t.kind === "row" && e.set(t.row.id, n)), e;
  }, [le]), Z = l.useRef(null), [ft, Le] = l.useState(0), De = Math.min(ft, Math.max(C.length - 1, 0)), ee = l.useRef(/* @__PURE__ */ new Map()), ze = l.useRef(null), mt = (e) => {
    const t = F.current, n = ee.current.get(e), i = t?.parentElement;
    if (!n || !i || document.activeElement !== n) return;
    const u = t?.tHead?.getBoundingClientRect().bottom ?? i.getBoundingClientRect().top, a = i.getBoundingClientRect().top + i.clientHeight, d = n.getBoundingClientRect();
    d.top < u ? i.scrollTop -= u - d.top : d.bottom > a && (i.scrollTop += d.bottom - a);
  }, ae = l.useRef(X);
  ae.current = X;
  const Te = (e) => {
    const t = Z.current;
    if (!t) {
      ee.current.get(e)?.focus();
      return;
    }
    const n = ae.current.get(e);
    n !== void 0 && t.scrollToItem(n);
    const i = ee.current.get(e);
    i ? i.focus({ preventScroll: !0 }) : ze.current = e, requestAnimationFrame(() => requestAnimationFrame(() => mt(e)));
  }, gt = (e, t, n) => {
    if (e.altKey || Tt(e.target) || e.target.closest?.('[data-drag-handle][aria-pressed="true"]')) return;
    const i = e.target === e.currentTarget, u = Mt(e.key, n, C.length);
    if (u !== null) {
      e.preventDefault();
      const a = C[u];
      if (!a) return;
      Le(u), Te(a.id);
      return;
    }
    i && (e.key === "Enter" && m ? (e.preventDefault(), m(t, e)) : e.key === " " && J && t.getCanSelect() ? (e.preventDefault(), t.toggleSelected()) : (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && J && (e.preventDefault(), R.toggleAllPageRowsSelected(!R.getIsAllPageRowsSelected())));
  }, qe = R.getVisibleLeafColumns(), _ = l.useMemo(
    () => y ? qe.filter((e) => !e.id.startsWith("__")) : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the visible columns, by identity of their ids
    [y, qe.map((e) => e.id).join("\0")]
  ), Me = l.useMemo(() => new Map(_.map((e, t) => [e.id, t])), [_]), [Oe, pt] = l.useState(oe), [$e, vt] = l.useState({ anchor: oe, focus: oe }), Ge = l.useRef(Oe), Ae = l.useRef($e), je = (e) => {
    Ge.current = e, pt(e);
  }, V = (e) => {
    Ae.current = e, vt(e);
  }, We = (e, t, n) => ot({ anchor: e, focus: e }, t, n)?.anchor ?? oe, Je = (e, t, n) => {
    const i = ot(e, t, n);
    return i ? At(i) : null;
  }, ue = We(Oe, C.length, _.length), q = Je($e, C.length, _.length), wt = !!q && (q.top !== q.bottom || q.left !== q.right), de = l.useRef(/* @__PURE__ */ new Map()), Ne = l.useRef(null), Fe = (e) => {
    const t = F.current, n = de.current.get(e), i = t?.parentElement;
    if (!n || !i || document.activeElement !== n) return;
    const u = i.getBoundingClientRect(), a = n.getBoundingClientRect();
    if (i.scrollHeight > i.clientHeight) {
      const d = t?.tHead?.getBoundingClientRect().bottom ?? u.top, p = u.top + i.clientHeight;
      a.top < d ? i.scrollTop -= d - a.top : a.bottom > p && (i.scrollTop += a.bottom - p);
    } else (a.top < 0 || a.bottom > window.innerHeight) && n.scrollIntoView({ block: "nearest" });
    if (i.scrollWidth > i.clientWidth && getComputedStyle(n).position !== "sticky") {
      let d = u.left, p = u.left + i.clientWidth;
      for (const T of Array.from(n.parentElement?.children ?? [])) {
        if (T === n || getComputedStyle(T).position !== "sticky") continue;
        const D = T.getBoundingClientRect();
        D.right <= a.left + 1 ? d = Math.max(d, D.right) : D.left >= a.right - 1 && (p = Math.min(p, D.left));
      }
      a.left < d ? i.scrollLeft -= d - a.left : a.right > p && (i.scrollLeft += a.right - p);
    }
  }, fe = l.useRef({ rows: C, navCols: _, navColIndex: Me, rowIndex: ke, editingCell: M, props: f });
  fe.current = { rows: C, navCols: _, navColIndex: Me, rowIndex: ke, editingCell: M, props: f };
  const me = (e, t) => {
    if (e.getIsGrouped()) return !1;
    const n = t.columnDef.meta;
    return typeof n?.editable == "function" ? n.editable(e.original) : !!n?.editable;
  }, I = l.useRef(null);
  {
    const e = () => fe.current, t = () => e().rows.length, n = () => e().navCols.length, i = () => We(Ge.current, t(), n()), u = () => Je(Ae.current, t(), n()), a = (o) => {
      const r = o?.closest?.("td[data-col]");
      if (!r || !F.current?.contains(r)) return null;
      const s = e().rowIndex.get(r.dataset.row ?? "") ?? -1, c = e().navColIndex.get(r.dataset.col ?? "");
      return s < 0 || c === void 0 ? null : { td: r, at: { row: s, col: c } };
    }, d = (o) => {
      const r = e().rows[o.row], s = e().navCols[o.col];
      if (!r || !s) return;
      const c = st(r.id, s.id), g = Z.current;
      if (g) {
        const w = ae.current.get(r.id);
        w !== void 0 && g.scrollToItem(w);
      }
      const v = de.current.get(c);
      v ? v.focus({ preventScroll: !0 }) : Ne.current = c, Fe(c), requestAnimationFrame(() => requestAnimationFrame(() => Fe(c)));
    }, p = (o) => {
      je(o), V({ anchor: o, focus: o }), d(o);
    }, T = (o) => {
      V({ anchor: i(), focus: o });
      const r = e().rows[o.row], s = Z.current;
      if (s && r) {
        const c = ae.current.get(r.id);
        c !== void 0 && s.scrollToItem(c);
      }
    }, D = (o, r) => {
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
        const g = c.editOptions ?? [], v = g.find((w) => w.value === s) ?? g.find((w) => w.label.toLowerCase() === s.trim().toLowerCase());
        return v ? { value: v.value } : null;
      }
      return { value: s };
    }, O = (o, r) => {
      const s = [];
      for (let c = o.top; c <= o.bottom; c++) {
        const g = e().rows[c];
        if (g)
          for (let v = o.left; v <= o.right; v++) {
            const w = e().navCols[v];
            if (!w) continue;
            const b = A(g, w, r(c, v));
            b && s.push({ rowId: g.id, columnId: w.id, value: b.value });
          }
      }
      return s;
    }, U = (o) => setTimeout(() => p(o)), we = (o) => {
      const r = a(o.target);
      if (!r) return;
      const { td: s, at: c } = r;
      if (o.target !== s) {
        if (!e().editingCell) return;
        o.key === "Escape" ? U(c) : o.key === "Enter" && !o.shiftKey ? U({ row: Math.min(c.row + 1, t() - 1), col: c.col }) : o.key === "Tab" && (o.preventDefault(), p({ row: c.row, col: Math.min(Math.max(c.col + (o.shiftKey ? -1 : 1), 0), n() - 1) }));
        return;
      }
      if (o.altKey) return;
      const g = o.ctrlKey || o.metaKey, v = getComputedStyle(s).direction === "rtl", w = v && o.key === "ArrowLeft" ? "ArrowRight" : v && o.key === "ArrowRight" ? "ArrowLeft" : o.key, b = zt(w, o.shiftKey ? Ae.current.focus : c, t(), n(), g);
      if (b) {
        o.preventDefault(), o.shiftKey ? T(b) : p(b);
        return;
      }
      const $ = e().rows[c.row], ne = e().navCols[c.col];
      if (!$ || !ne) return;
      const G = u(), It = !!G && (G.top !== G.bottom || G.left !== G.right);
      g && w.toLowerCase() === "a" ? (o.preventDefault(), V({ anchor: oe, focus: { row: t() - 1, col: n() - 1 } })) : w === "Escape" && It ? (o.preventDefault(), V({ anchor: c, focus: c })) : (w === "Enter" || w === "F2") && me($, ne) ? (o.preventDefault(), e().props.startEdit($.id, ne.id)) : (w === "Delete" || w === "Backspace") && G ? (o.preventDefault(), e().props.editCells?.(O(G, () => ""))) : w.length === 1 && !g && me($, ne) && (o.preventDefault(), e().props.startEdit($.id, ne.id, w));
    }, he = (o) => {
      const r = a(o.target);
      if (!r || e().editingCell) return;
      const s = e().rows[r.at.row], c = e().navCols[r.at.col];
      s && c && me(s, c) && e().props.startEdit(s.id, c.id);
    }, be = (o) => {
      if (o.button !== 0) return;
      const r = a(o.target);
      if (!r || e().editingCell && r.td.contains(document.activeElement) && document.activeElement !== r.td) return;
      if (o.shiftKey) {
        o.preventDefault(), T(r.at);
        return;
      }
      je(r.at), V({ anchor: r.at, focus: r.at }), I.current?.stop?.();
      const s = F.current;
      if (!s) return;
      const c = s.style.userSelect, g = (w) => {
        const b = a(w.target);
        b && (s.style.userSelect = "none", V({ anchor: i(), focus: b.at }));
      }, v = () => {
        s.removeEventListener("pointerover", g), window.removeEventListener("pointerup", v), window.removeEventListener("pointercancel", v), s.style.userSelect = c, I.current && (I.current.stop = void 0);
      };
      s.addEventListener("pointerover", g), window.addEventListener("pointerup", v), window.addEventListener("pointercancel", v), I.current && (I.current.stop = v);
    }, ye = (o) => {
      if (e().editingCell || !a(document.activeElement)) return;
      const r = u();
      if (!r || !o.clipboardData) return;
      const s = [];
      for (let c = r.top; c <= r.bottom; c++) {
        const g = e().rows[c];
        if (!g) continue;
        const v = [];
        for (let w = r.left; w <= r.right; w++) {
          const b = e().navCols[w];
          v.push(b ? D(g, b) : "");
        }
        s.push(v);
      }
      o.clipboardData.setData("text/plain", Bt(s)), o.preventDefault();
    }, Ee = (o) => {
      if (e().editingCell || !a(document.activeElement)) return;
      const r = o.clipboardData?.getData("text/plain"), s = u();
      if (!r || !s) return;
      o.preventDefault();
      const c = Nt(Ft(r), s, t(), n());
      if (c.length === 0) return;
      const g = new Map(c.map((b) => [`${b.row}:${b.col}`, b.value])), v = Math.max(...c.map((b) => b.row)), w = Math.max(...c.map((b) => b.col));
      e().props.editCells?.(O({ top: s.top, left: s.left, bottom: v, right: w }, (b, $) => g.get(`${b}:${$}`) ?? "")), V({ anchor: { row: s.top, col: s.left }, focus: { row: v, col: w } });
    }, E = (o) => {
      const r = o.target?.closest?.("tr[data-row-id]");
      if (!r || !F.current?.contains(r)) return;
      const s = r.dataset.rowId ?? "", c = e().rowIndex.get(s) ?? -1;
      if (!(c < 0))
        if (e().props.cellNav) {
          const g = a(o.target), v = u();
          g && !(v && rt(v, g.at.row, g.at.col)) && p(g.at);
        } else e().props.keyboard && (Le(c), Te(s));
    };
    I.current = { keydown: we, dblclick: he, pointerdown: be, copy: ye, paste: Ee, focusCell: d, contextmenu: E, stop: I.current?.stop };
  }
  l.useEffect(() => {
    const e = F.current;
    if (!y || !e) return;
    const t = (d) => I.current?.keydown(d), n = (d) => I.current?.dblclick(d), i = (d) => I.current?.pointerdown(d), u = (d) => I.current?.copy(d), a = (d) => I.current?.paste(d);
    return e.addEventListener("keydown", t, !0), e.addEventListener("dblclick", n), e.addEventListener("pointerdown", i), e.addEventListener("copy", u), e.addEventListener("paste", a), () => {
      e.removeEventListener("keydown", t, !0), e.removeEventListener("dblclick", n), e.removeEventListener("pointerdown", i), e.removeEventListener("copy", u), e.removeEventListener("paste", a), I.current?.stop?.();
    };
  }, [y]), l.useEffect(() => {
    const e = B;
    if (!Y || !e) return;
    const t = (n) => I.current?.contextmenu(n);
    return e.addEventListener("contextmenu", t), () => e.removeEventListener("contextmenu", t);
  }, [Y, B]);
  const te = l.useRef(!1), Ye = l.useRef(() => {
  });
  Ye.current = () => {
    if (y) I.current?.focusCell(ue);
    else {
      const e = C[De];
      e && Te(e.id);
    }
  }, l.useEffect(() => {
    const e = F.current;
    if (!(L || y) || !e) return;
    const t = () => te.current = !0, n = (i) => {
      const u = i.relatedTarget;
      if (u) {
        e.contains(u) || (te.current = !1);
        return;
      }
      const a = i.target;
      setTimeout(() => {
        const d = document.activeElement;
        a.isConnected && (!d || d === document.body) && (te.current = !1);
      });
    };
    return e.addEventListener("focusin", t), e.addEventListener("focusout", n), () => {
      e.removeEventListener("focusin", t), e.removeEventListener("focusout", n);
    };
  }, [L, y]), l.useEffect(() => {
    if (!te.current) return;
    const e = setTimeout(() => {
      const t = document.activeElement;
      !te.current || t && t !== document.body || Ye.current();
    });
    return () => clearTimeout(e);
  }, [C]);
  const [ge, _e] = l.useState(null), [Be, ht] = l.useState(null), Ue = l.useRef(null), pe = l.useRef(void 0);
  l.useEffect(() => () => pe.current?.(), []);
  const Qe = (e, t) => {
    const n = F.current, i = n?.parentElement, u = Z.current;
    if (t.button !== 0 || !u || !i) return;
    t.preventDefault(), pe.current?.();
    const a = (E) => {
      Ue.current = E, ht(E);
    };
    let d = t.clientY, p = 0;
    const T = () => {
      const E = i.getBoundingClientRect(), o = n?.tHead?.getBoundingClientRect().bottom ?? E.top;
      return { rect: E, top: o, bottom: E.top + i.clientHeight };
    }, D = () => {
      const { rect: E, top: o, bottom: r } = T(), s = Math.min(Math.max(d, o), r - 1), c = i.scrollTop + (s - E.top), g = u.itemAt(c);
      g && a(c > (g.start + g.end) / 2 ? g.index + 1 : g.index);
    }, A = 40, O = () => {
      const { top: E, bottom: o } = T(), r = d < E + A ? d - (E + A) : d > o - A ? d - (o - A) : 0;
      r && (i.scrollTop += Math.max(-200, Math.min(200, Math.round(r / 3) || Math.sign(r))), D()), p = requestAnimationFrame(O);
    }, U = (E) => {
      const o = fe.current.rowIndex.get(e), r = Ue.current;
      if (Ee(), !E || o === void 0 || r === null) return;
      const s = r > o ? r - 1 : r;
      s !== o && fe.current.props.onRowMove?.(o, s);
    }, we = (E) => {
      d = E.clientY, D();
    }, he = () => U(!0), be = () => U(!1), ye = (E) => {
      E.key === "Escape" && (E.preventDefault(), E.stopPropagation(), U(!1));
    }, Ee = () => {
      cancelAnimationFrame(p), window.removeEventListener("pointermove", we), window.removeEventListener("pointerup", he), window.removeEventListener("pointercancel", be), window.removeEventListener("keydown", ye, !0), _e(null), a(null), pe.current = void 0;
    };
    window.addEventListener("pointermove", we), window.addEventListener("pointerup", he), window.addEventListener("pointercancel", be), window.addEventListener("keydown", ye, !0), pe.current = Ee, _e(e), D(), p = requestAnimationFrame(O);
  }, Xe = (e) => {
    if (Be !== null)
      return Be === e ? "before" : Be === C.length && e === C.length - 1 ? "after" : void 0;
  }, bt = (e) => {
    const t = Xe(e);
    return t ? { boxShadow: `inset 0 ${t === "before" ? 2 : -2}px 0 0 var(--zen-color-primary)` } : void 0;
  }, Ze = l.useRef(Qe);
  Ze.current = Qe;
  const yt = l.useMemo(
    () => ({ active: !!z, start: (e, t) => Ze.current(e, t) }),
    [z]
  ), ve = [];
  if (S) {
    const e = C[y ? ue.row : De];
    (L || y) && e && ve.push(X.get(e.id) ?? -1), M && ve.push(X.get(M.rowId) ?? -1), ge !== null && ve.push(X.get(ge) ?? -1);
  }
  const Et = ve.filter((e) => e >= 0).join(","), Rt = (e) => (t) => {
    if (!t) {
      de.current.delete(e);
      return;
    }
    de.current.set(e, t), Ne.current === e && (Ne.current = null, queueMicrotask(() => {
      t.focus({ preventScroll: !0 }), Fe(e);
    }));
  }, Ct = (e, t) => e.getVisibleCells().map((n) => {
    const i = j(n.column), u = M?.rowId === e.id && M?.columnId === n.column.id, a = !n.getIsGrouped() && !n.getIsAggregated() && !n.getIsPlaceholder(), d = H(n), p = y ? Me.get(n.column.id) : void 0, T = p !== void 0 && t === ue.row && p === ue.col, D = p !== void 0 && !!q && wt && rt(q, t, p);
    let A = z ? { ...i, ...bt(t) } : i;
    return i && D && (A = { ...A, background: "var(--zen-color-primary-soft)" }), /* @__PURE__ */ x(
      Ce,
      {
        ref: p !== void 0 ? Rt(st(e.id, n.column.id)) : void 0,
        className: p === void 0 ? Pe(re, it(n.column.columnDef.meta, e)) : Pe(
          re,
          it(n.column.columnDef.meta, e),
          "focus:zen-outline focus:zen-outline-2 focus:-zen-outline-offset-2 focus:zen-outline-zen-ring",
          D && "zen-bg-zen-primary-soft"
        ),
        style: A,
        role: y ? "gridcell" : void 0,
        tabIndex: p === void 0 ? void 0 : T ? 0 : -1,
        "aria-selected": p !== void 0 ? D || T ? "true" : "false" : void 0,
        "data-row": p !== void 0 ? e.id : void 0,
        "data-col": p !== void 0 ? n.column.id : void 0,
        "data-column": Y ? n.column.id : void 0,
        children: a ? /* @__PURE__ */ x(
          Pt,
          {
            cell: n,
            editing: u,
            onStartEdit: () => ie(e.id, n.column.id),
            onCommit: (O) => se(e.id, n.column.id, O),
            onCancel: xe,
            navigable: p !== void 0,
            seed: u ? M?.seed : void 0,
            children: d
          }
        ) : d
      },
      n.id
    );
  }), [He, St] = l.useState({
    head: 0,
    foot: 0,
    rows: {}
  }), xt = f.rowPinning ? [...R.getTopRows(), ...R.getBottomRows()].map((e) => e.id).join("\0") : "";
  l.useLayoutEffect(() => {
    if (!f.rowPinning || !B || typeof ResizeObserver > "u") return;
    const e = () => {
      const n = B.querySelector("thead")?.getBoundingClientRect().height ?? 0, i = B.querySelector("tfoot")?.getBoundingClientRect().height ?? 0, u = {};
      B.querySelectorAll("tr[data-pinned-row]").forEach((a) => {
        u[a.dataset.pinnedRow] = a.getBoundingClientRect().height;
      }), St(
        (a) => a.head === n && a.foot === i && JSON.stringify(a.rows) === JSON.stringify(u) ? a : { head: n, foot: i, rows: u }
      );
    }, t = new ResizeObserver(e);
    return B.querySelectorAll("thead, tfoot, tr[data-pinned-row]").forEach((n) => t.observe(n)), e(), () => t.disconnect();
  }, [f.rowPinning, B, xt]);
  const et = (e) => {
    if (!f.rowPinning || !f.stickyHeaderActive) return;
    const t = e.getIsPinned();
    if (!t) return;
    const n = t === "top" ? R.getTopRows() : R.getBottomRows(), i = n.findIndex((p) => p.id === e.id), u = t === "top" ? n.slice(0, i) : n.slice(i + 1);
    let a = 0;
    for (const p of u) a += He.rows[p.id] ?? 0;
    const d = a + (t === "top" ? He.head : f.footerSticky ? He.foot : 0);
    return {
      position: "sticky",
      ...t === "top" ? { top: `${d}px` } : { bottom: `${d}px` },
      zIndex: 5,
      background: "var(--zen-color-background)"
    };
  }, Ke = (e, t, n, i) => /* @__PURE__ */ x(
    Re,
    {
      ref: L || n || i ? (u) => {
        if (i?.setNodeRef(u), n?.measure(u), !!L) {
          if (!u) {
            ee.current.delete(e.id);
            return;
          }
          ee.current.set(e.id, u), ze.current === e.id && (ze.current = null, queueMicrotask(() => u.focus({ preventScroll: !0 })));
        }
      } : void 0,
      "data-index": n?.index,
      "data-pinned-row": f.rowPinning && e.getIsPinned() ? e.id : void 0,
      style: i ? Wt(i, et(e)) : et(e),
      "aria-rowindex": n ? (f.headerRowCount ?? 1) + n.index + 1 : void 0,
      "data-dragging": z && ge === e.id ? "true" : void 0,
      "data-row-id": Y ? e.id : void 0,
      "data-drop": z ? Xe(t) : void 0,
      tabIndex: L ? t === De ? 0 : -1 : void 0,
      "aria-label": L ? h?.(e) : void 0,
      "aria-selected": L && J ? e.getIsSelected() ? "true" : "false" : void 0,
      onKeyDown: L ? (u) => gt(u, e, t) : void 0,
      onFocus: L ? () => Le(t) : void 0,
      "data-state": e.getIsSelected() ? "selected" : void 0,
      "data-grouped": e.getIsGrouped() ? "true" : void 0,
      className: Pe(
        e.getIsGrouped() && "zen-bg-zen-muted zen-font-medium",
        z && ge === e.id && "zen-opacity-50",
        L && "focus-visible:zen-outline focus-visible:zen-outline-2 focus-visible:-zen-outline-offset-2 focus-visible:zen-outline-zen-ring",
        Ie?.(e)
      ),
      children: Ct(e, t)
    },
    n ? `row:${e.id}` : void 0
  ), tt = (e, t) => /* @__PURE__ */ x(
    Re,
    {
      ref: t?.measure,
      "data-expanded-of": e.id,
      "data-index": t?.index,
      "aria-rowindex": t ? (f.headerRowCount ?? 1) + t.index + 1 : void 0,
      children: /* @__PURE__ */ x(Ce, { colSpan: e.getVisibleCells().length, className: "zen-p-0 zen-bg-zen-muted", children: N(e) })
    },
    t ? `sub:${e.id}` : void 0
  ), nt = /* @__PURE__ */ x(Ht, { children: Q ? /* @__PURE__ */ x(Re, { children: /* @__PURE__ */ x(Ce, { colSpan: P, className: "zen-text-center zen-text-zen-muted-fg zen-py-6", children: k.t("dataTable.loading") }) }) : C.length === 0 ? /* @__PURE__ */ x(Re, { children: /* @__PURE__ */ x(Ce, { colSpan: P, className: "zen-text-center zen-text-zen-muted-fg zen-py-6", children: K }) }) : S ? /* @__PURE__ */ x(
    Gt,
    {
      items: le,
      tableEl: B,
      estimatedRowHeight: f.estimatedRowHeight,
      colCount: dt,
      keepKey: Et,
      onReady: (e) => Z.current = e,
      children: (e, t) => e.kind === "row" ? Ke(e.row, ke.get(e.row.id) ?? 0, t) : tt(e.row, t)
    }
  ) : C.map(
    (e, t) => ce ? /* @__PURE__ */ x(jt, { id: e.id, children: (n) => Ke(e, t, void 0, n) }, e.id) : /* @__PURE__ */ Se(l.Fragment, { children: [
      Ke(e, t),
      W && e.getIsExpanded() && !e.getIsGrouped() && N ? tt(e) : null
    ] }, e.id)
  ) });
  return /* @__PURE__ */ Se(
    Kt,
    {
      ref: ut,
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
        z ? /* @__PURE__ */ x($t.Provider, { value: yt, children: nt }) : nt,
        f.footer
      ]
    }
  );
}
function Gt({
  items: f,
  tableEl: k,
  estimatedRowHeight: R,
  colCount: Q,
  keepKey: K,
  onReady: P,
  children: re
}) {
  const [j, M] = l.useState(0);
  l.useLayoutEffect(() => {
    const m = k?.tHead;
    if (!m) return;
    M(m.offsetHeight);
    const h = new ResizeObserver(() => M(m.offsetHeight));
    return h.observe(m), () => h.disconnect();
  }, [k]);
  const ie = l.useRef(R ?? 40), se = l.useRef(R !== void 0), xe = l.useCallback(
    (m) => {
      const h = f[m];
      return h ? `${h.kind}:${h.row.id}` : m;
    },
    [f]
  ), Ie = l.useCallback(
    (m) => {
      const h = qt(m), y = K ? K.split(",").map(Number) : [], S = [...new Set(y)].filter((z) => z < m.count && !h.includes(z));
      return S.length ? [...h, ...S].sort((z, Y) => z - Y) : h;
    },
    [K]
  ), H = Dt({
    count: f.length,
    getScrollElement: () => k?.parentElement ?? null,
    estimateSize: () => ie.current,
    measureElement: (m, h, y) => {
      const S = Ot(m, h, y);
      return !se.current && h && S > 0 && (se.current = !0, queueMicrotask(() => {
        ie.current = S, y.measure();
      })), S;
    },
    getItemKey: xe,
    rangeExtractor: Ie,
    scrollMargin: j,
    scrollPaddingStart: j,
    overscan: 8,
    // Rows are measured from their ref, during React's commit: a synchronous
    // re-render from there is what flushSync warns about.
    useFlushSync: !1
  });
  l.useLayoutEffect(() => {
    P({
      scrollToItem: (m) => H.scrollToIndex(m, { align: "auto" }),
      itemAt: (m) => {
        const h = H.getVirtualItemForOffset(m);
        return h && { index: h.index, start: h.start, end: h.end };
      }
    });
  }, [H, P]);
  const W = l.useRef(null);
  if (typeof document < "u") {
    const m = document.activeElement, h = k?.tBodies[0];
    W.current = h && m instanceof HTMLElement && h.contains(m) ? m : null;
  }
  l.useLayoutEffect(() => {
    const m = W.current;
    !m || !m.isConnected || document.activeElement === m || document.activeElement && document.activeElement !== document.body || m.focus({ preventScroll: !0 });
  });
  const N = H.getVirtualItems(), ce = (m, h) => /* @__PURE__ */ x("tr", { "aria-hidden": "true", "data-virtual-spacer": "", children: /* @__PURE__ */ x("td", { colSpan: Q, style: { height: m, padding: 0, border: 0 } }) }, h), L = N[N.length - 1], J = L ? H.getTotalSize() - (L.end - j) : 0;
  return /* @__PURE__ */ Se(ct, { children: [
    N.map((m, h) => {
      const y = m.start - (h === 0 ? j : N[h - 1].end), S = f[m.index];
      return /* @__PURE__ */ Se(l.Fragment, { children: [
        y > 0 ? ce(y, "gap") : null,
        S ? re(S, { index: m.index, measure: H.measureElement }) : null
      ] }, m.key);
    }),
    J > 0 ? ce(J, "bottom") : null
  ] });
}
function jt({ id: f, children: k }) {
  const { setNodeRef: R, transform: Q, transition: K, isDragging: P } = kt({ id: f });
  return /* @__PURE__ */ x(ct, { children: k({ setNodeRef: R, transform: Q, transition: K, isDragging: P }) });
}
function Wt(f, k) {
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
  sn as BodyTable,
  $t as RowDragContext
};
//# sourceMappingURL=index260.js.map

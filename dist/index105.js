import { jsxs as b, jsx as e, Fragment as ae } from "react/jsx-runtime";
import * as m from "react";
import { flushSync as ao } from "react-dom";
import { useReactTable as co, flexRender as G } from "./index253.js";
import { useVirtualizer as uo } from "./index254.js";
import { useSensors as go, useSensor as Wn, DndContext as Ue, closestCenter as qe, KeyboardSensor as zo, PointerSensor as fo } from "./index255.js";
import { SortableContext as Je, horizontalListSortingStrategy as Xn, arrayMove as $e, sortableKeyboardCoordinates as mo, verticalListSortingStrategy as po, useSortable as Qe } from "./index256.js";
import { CSS as Yn } from "./index257.js";
import { Button as _ } from "./index71.js";
import { Checkbox as Kn } from "./index36.js";
import { DropdownMenu as be, DropdownMenuTrigger as xe, DropdownMenuContent as ve, DropdownMenuLabel as ye, DropdownMenuItem as pe, DropdownMenuSeparator as Y, DropdownMenuCheckboxItem as he, DropdownMenuSub as ho, DropdownMenuSubTrigger as bo, DropdownMenuSubContent as xo, DropdownMenuRadioGroup as vo, DropdownMenuRadioItem as We } from "./index73.js";
import { Input as yo } from "./index4.js";
import { Select as wo, SelectTrigger as So, SelectValue as Co, SelectContent as ko, SelectItem as Io } from "./index39.js";
import { TableHeader as To, TableRow as Ke, TableHead as Xe, TableFooter as Ro, TableCell as Do } from "./index104.js";
import { Table as Jr, TableBody as Xr } from "./index104.js";
import { filterFnByVariant as No, FilterCell as Qn, textFilterFn as Mo } from "./index258.js";
import { useLocale as F } from "./index90.js";
import { totalPrecision as Fo, aggregate as Eo } from "./index259.js";
import { withUtilityPins as Un, columnCellClass as Zn, withoutUtilityPins as Lo, columnLabel as we, columnHeaderClass as Ze, columnMinWidth as Ao, columnResizeDelta as Vo, clampColumnSize as Po, respectsColumnSizes as Go, moveColumn as Bo } from "./index260.js";
import { formatNumber as Ho, validLocale as jo } from "./index206.js";
import { buildExportRequest as Oo, EXPORT_FILE as _o } from "./index261.js";
import { EditableCell as $o } from "./index262.js";
import { BodyTable as Wo, RowDragContext as Ko } from "./index263.js";
import { ContextMenu as Uo, ContextMenuTrigger as qo, ContextMenuContent as Jo } from "./index75.js";
import { cn as I } from "./index204.js";
import { getGroupedRowModel as Xo, getExpandedRowModel as Yo, getPaginationRowModel as Qo, getFilteredRowModel as Zo, getSortedRowModel as er, getCoreRowModel as nr } from "./index264.js";
function Kr({
  data: n,
  columns: s,
  enableSorting: c = !1,
  enableMultiSort: a = !1,
  enablePagination: i = !1,
  enableColumnFilters: l = !1,
  enableRowSelection: g = !1,
  enableKeyboardNavigation: u = !1,
  onRowActivate: o,
  rowLabel: d,
  enableColumnVisibility: f = !1,
  toolbarPlacement: x = "top",
  enableVirtualization: p = !1,
  enableRowVirtualization: y = !1,
  enableColumnSeparators: D = !1,
  enableRowOrdering: N = !1,
  onRowOrderChange: U,
  getRowId: B,
  persistKey: v,
  rowClassName: R,
  renderBulkActions: E,
  renderSubRow: T,
  expanded: H,
  onExpandedChange: A,
  enableGrouping: Q = !1,
  grouping: Z,
  initialGrouping: Se,
  onGroupingChange: q,
  enableColumnOrdering: $ = !1,
  onColumnOrderChange: w,
  enableColumnResizing: h = !1,
  enablePerColumnFilters: C = !1,
  enableFilterOperators: ee = !0,
  enableExport: Ce = !1,
  exportFilename: ke = "data-table",
  exportOnlySelected: at = !1,
  onExport: Ie,
  exportFormats: ct,
  exportContext: dt,
  exportTitle: ut,
  stickyHeader: gt = !1,
  stickyFooter: zt = !1,
  enableRowPinning: en = !1,
  rowPinning: nn,
  initialRowPinning: ft,
  onRowPinningChange: mt,
  fillHeight: ne = !1,
  totalsOver: tn,
  enableColumnPinning: P = !1,
  respectColumnSizes: pt,
  columnPinning: on,
  initialColumnPinning: rn,
  onColumnPinningChange: ht,
  onCellEdit: Te,
  onCellsEdit: sn,
  enableCellNavigation: ln = !1,
  contextMenu: Re,
  headerVariant: te = "plain",
  pageSize: De = 10,
  pageSizeOptions: bt = [10, 20, 50, 100],
  maxBodyHeight: an = 480,
  rowEstimatedHeight: cn,
  globalFilterPlaceholder: xt,
  emptyMessage: vt,
  loading: Ne = !1,
  className: yt,
  style: wt,
  manualPagination: M,
  manualSorting: dn = !1,
  manualFiltering: un = !1,
  sorting: gn,
  onSortingChange: St,
  columnFilters: zn,
  onColumnFiltersChange: Ct,
  rowSelection: fn,
  onRowSelectionChange: kt,
  columnVisibility: mn,
  onColumnVisibilityChange: It,
  globalFilter: Me,
  onGlobalFilterChange: pn
}) {
  const ce = m.useMemo(
    () => dr(v),
    [v]
  ), [Tt, Rt] = m.useState([]), [Dt, Nt] = m.useState([]), [Mt, Ft] = m.useState({}), [Et, Lt] = m.useState(
    () => ce?.columnVisibility ?? {}
  ), [At, hn] = m.useState(""), [bn, Fe] = m.useState({
    pageIndex: 0,
    pageSize: De
  }), [oe, xn] = m.useState(
    () => ce?.columnOrder ?? []
  ), [de, Vt] = m.useState(
    () => ce?.columnSizing ?? {}
  ), [Pt, Gt] = m.useState(
    () => ce?.columnPinning ?? rn ?? { left: [], right: [] }
  ), J = on ?? Pt, [Bt, Ht] = m.useState(
    () => ft ?? { top: [], bottom: [] }
  ), vn = nn ?? Bt, [jt, Ot] = m.useState({}), yn = H ?? jt, [_t, $t] = m.useState(
    () => Se ?? []
  ), Ee = Z ?? _t, [wn, Le] = m.useState(null), Sn = m.useCallback(
    (t, r, z) => Le(
      (S) => S && S.rowId === t && S.columnId === r && S.seed === z ? S : z === void 0 ? { rowId: t, columnId: r } : { rowId: t, columnId: r, seed: z }
    ),
    []
  ), Wt = (t) => {
    if (t.length !== 0)
      if (sn) sn(t);
      else for (const r of t) Te?.(r);
  }, Cn = m.useCallback(
    (t, r, z) => {
      Le(null), Te?.({ rowId: t, columnId: r, value: z });
    },
    [Te]
  ), kn = m.useCallback(() => Le(null), []), Ae = gn ?? Tt, Ve = zn ?? Dt, In = fn ?? Mt, re = mn ?? Et, ue = Me ?? At, ie = y, j = p && !ie, W = N && !j, Pe = W && ie, ge = Q && !j, ze = !!T && !j || ge;
  m.useEffect(() => {
  }, [j, N, T, Q]);
  const Tn = m.useRef(null), V = F(), Kt = xt ?? V.t("dataTable.search"), Rn = vt ?? V.t("dataTable.noResults"), X = m.useMemo(() => {
    const t = [];
    W && t.push({
      id: "__drag__",
      header: () => /* @__PURE__ */ e("span", { className: "zen-sr-only", children: V.t("dataTable.reorder") }),
      cell: ({ row: z }) => /* @__PURE__ */ e(gr, { id: z.id }),
      enableSorting: !1,
      enableHiding: !1,
      size: 32
    }), ze && t.push({
      id: "__expand__",
      header: () => /* @__PURE__ */ e("span", { className: "zen-sr-only", children: V.t("dataTable.expand") }),
      cell: ({ row: z }) => /* @__PURE__ */ e(
        "button",
        {
          type: "button",
          onClick: () => z.toggleExpanded(),
          "aria-expanded": z.getIsExpanded(),
          "aria-label": V.t(z.getIsExpanded() ? "dataTable.collapseRow" : "dataTable.expandRow"),
          className: I(
            "zen-inline-flex zen-items-center zen-justify-center zen-h-6 zen-w-6",
            "zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer",
            "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
            "zen-transition-transform",
            z.getIsExpanded() && "zen-rotate-90"
          ),
          children: /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: /* @__PURE__ */ e("polyline", { points: "9 6 15 12 9 18" }) })
        }
      ),
      enableSorting: !1,
      enableHiding: !1,
      size: 32
    }), g && t.push({
      id: "__select__",
      header: ({ table: z }) => /* @__PURE__ */ e(
        Kn,
        {
          checked: z.getIsAllRowsSelected() ? !0 : z.getIsSomeRowsSelected() ? "indeterminate" : !1,
          onCheckedChange: (S) => z.toggleAllRowsSelected(S === !0),
          "aria-label": V.t("dataTable.selectAll")
        }
      ),
      cell: ({ row: z }) => /* @__PURE__ */ e(
        Kn,
        {
          checked: z.getIsSelected(),
          onCheckedChange: (S) => z.toggleSelected(S === !0),
          "aria-label": V.t("dataTable.selectRow", { n: z.index + 1 })
        }
      ),
      enableSorting: !1,
      enableHiding: !1,
      size: 36
    });
    const r = s.map((z) => {
      const S = z.meta;
      if (S?.filterVariant && !z.filterFn)
        return {
          ...z,
          // The variant filterFns are data-shape-agnostic — they read via
          // row.getValue(columnId) and compare against the filter value —
          // so widening to FilterFn<TData> is safe.
          filterFn: No[S.filterVariant]
        };
      if (!S?.filterVariant && !z.filterFn) {
        const L = z.id ?? z.accessorKey;
        if (L) return { ...z, filterFn: or(String(L), Tn) };
      }
      return z;
    });
    return [...t, ...tr(r, V, tn)];
  }, [s, g, W, ze, V, tn]), k = co({
    data: n,
    columns: X,
    state: {
      sorting: Ae,
      columnFilters: Ve,
      rowSelection: In,
      columnVisibility: re,
      globalFilter: ue,
      columnOrder: oe,
      columnSizing: de,
      // What the table renders: the select / drag / expand columns stick with
      // anything pinned left, so a row's checkbox does not scroll away from it.
      columnPinning: P ? Un(J, X.map((t) => t.id ?? "")) : J,
      rowPinning: vn,
      expanded: yn,
      grouping: Ee,
      ...M ? {
        pagination: {
          pageIndex: M.pageIndex,
          pageSize: M.pageSize ?? De
        }
      } : i ? { pagination: bn } : {}
    },
    enableSorting: c,
    enableMultiSort: a,
    enableRowSelection: g,
    enableColumnFilters: l || C,
    enableColumnResizing: h,
    columnResizeMode: "onChange",
    enableColumnPinning: P,
    enableRowPinning: en,
    onRowPinningChange: (t) => {
      const r = typeof t == "function" ? t(vn) : t;
      nn === void 0 && Ht(r), mt?.(r);
    },
    enableGrouping: ge,
    getRowId: B,
    manualPagination: !!M,
    // TanStack's defaults go back to page 1 and close every open group and
    // detail panel on ANY change to `data`, and an edit is one: an edit on
    // page 2 threw the user to page 1, one inside a group closed it. Off; the
    // effects below the table do the part of it that was wanted.
    autoResetPageIndex: !1,
    autoResetExpanded: !1,
    manualSorting: dn,
    manualFiltering: un,
    pageCount: M?.pageCount,
    onColumnOrderChange: (t) => {
      const r = typeof t == "function" ? t(oe) : t;
      xn(r), w?.(r);
    },
    onColumnSizingChange: Vt,
    onColumnPinningChange: (t) => {
      const r = P ? Un(J, X.map((S) => S.id ?? "")) : J, z = Lo(
        typeof t == "function" ? t(r) : t
      );
      on === void 0 && Gt(z), ht?.(z);
    },
    onExpandedChange: (t) => {
      const r = typeof t == "function" ? t(yn) : t;
      H === void 0 && Ot(r), A?.(r);
    },
    onGroupingChange: (t) => {
      const r = typeof t == "function" ? t(Ee) : t;
      Z === void 0 && $t(r), q?.(r);
    },
    onSortingChange: (t) => {
      const r = typeof t == "function" ? t(Ae) : t;
      gn === void 0 && Rt(r), St?.(r);
    },
    onColumnFiltersChange: (t) => {
      const r = typeof t == "function" ? t(Ve) : t;
      zn === void 0 && Nt(r), Ct?.(r);
    },
    onRowSelectionChange: (t) => {
      const r = typeof t == "function" ? t(In) : t;
      fn === void 0 && Ft(r), kt?.(r);
    },
    onColumnVisibilityChange: (t) => {
      const r = typeof t == "function" ? t(re) : t;
      mn === void 0 && Lt(r), It?.(r);
    },
    onGlobalFilterChange: (t) => {
      Me === void 0 && hn(t), pn?.(t);
    },
    onPaginationChange: M ? (t) => {
      const r = typeof t == "function" ? t({
        pageIndex: M.pageIndex,
        pageSize: M.pageSize ?? De
      }) : t;
      M.onPageChange(r.pageIndex);
    } : (t) => {
      const r = typeof t == "function" ? t(bn) : t;
      Fe(r);
    },
    getCoreRowModel: nr(),
    /* Skip the row-model functions when their corresponding manual flag
     * is set — TanStack will then trust the source data array as-is. */
    getSortedRowModel: c && !dn ? er() : void 0,
    getFilteredRowModel: (l || C) && !un ? Zo() : void 0,
    getPaginationRowModel: i && !M ? Qo() : void 0,
    getExpandedRowModel: ze ? Yo() : void 0,
    /* groupingActive (not enableGrouping) — gated off when virtualized
     * so getGroupedRowModel doesn't produce group rows that the virt
     * body would render as misleading data rows. */
    getGroupedRowModel: ge ? Xo() : void 0
  });
  Tn.current = k;
  const Dn = k.getRowModel().rows, fe = JSON.stringify([Ae, Ve, ue, Ee]), Nn = m.useRef(fe);
  m.useEffect(() => {
    Nn.current !== fe && (Nn.current = fe, Fe((t) => t.pageIndex === 0 ? t : { ...t, pageIndex: 0 }));
  }, [fe]);
  const Ge = Math.max(0, k.getPageCount() - 1);
  m.useEffect(() => {
    M || !i || Fe((t) => t.pageIndex > Ge ? { ...t, pageIndex: Ge } : t);
  }, [Ge, M, i]);
  const Ut = m.useCallback(
    (t) => {
      if (t.getIsGrouped()) {
        const r = t.row;
        return /* @__PURE__ */ b("div", { className: "zen-inline-flex zen-items-center zen-gap-1.5", children: [
          /* @__PURE__ */ e(
            "button",
            {
              type: "button",
              onClick: r.getToggleExpandedHandler(),
              "aria-expanded": r.getIsExpanded(),
              "aria-label": V.t(r.getIsExpanded() ? "dataTable.collapseGroup" : "dataTable.expandGroup"),
              className: I(
                "zen-inline-flex zen-items-center zen-justify-center zen-h-5 zen-w-5 zen-rounded-zen-sm",
                "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-transition-transform",
                "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
                "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                r.getIsExpanded() && "zen-rotate-90"
              ),
              children: /* @__PURE__ */ e(
                "svg",
                {
                  width: "10",
                  height: "10",
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: "2.5",
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                  "aria-hidden": !0,
                  children: /* @__PURE__ */ e("polyline", { points: "9 6 15 12 9 18" })
                }
              )
            }
          ),
          /* @__PURE__ */ e("span", { className: "zen-font-medium", children: G(t.column.columnDef.cell, t.getContext()) }),
          /* @__PURE__ */ b("span", { className: "zen-text-xs zen-text-zen-muted-fg", children: [
            "(",
            r.subRows.length,
            ")"
          ] })
        ] });
      }
      return t.getIsAggregated() ? G(
        t.column.columnDef.aggregatedCell ?? t.column.columnDef.cell,
        t.getContext()
      ) : t.getIsPlaceholder() ? null : G(t.column.columnDef.cell, t.getContext());
    },
    [V]
  ), qt = () => {
    k.setColumnOrder([]), k.setColumnSizing({}), k.setColumnVisibility({}), k.setColumnPinning(rn ?? { left: [], right: [] });
  }, Mn = x === "pagination" && (i || !!M), Fn = {
    table: k,
    enableColumnVisibility: f,
    enableColumnPinning: P,
    enableColumnOrdering: $,
    onResetColumns: qt,
    enableGrouping: ge,
    enableExport: Ce || !!Ie,
    exportFilename: ke,
    exportOnlySelected: at,
    serverExport: Ie ? {
      onExport: Ie,
      formats: ct ?? ["xlsx", "pdf", "csv"],
      context: dt,
      title: ut,
      search: ue
    } : void 0
  };
  m.useEffect(() => {
    ur(v, {
      columnOrder: oe,
      columnSizing: de,
      columnVisibility: re,
      columnPinning: J
    });
  }, [v, oe, de, re, J]);
  const Be = go(
    Wn(fo, { activationConstraint: { distance: 5 } }),
    Wn(zo, { coordinateGetter: mo })
  ), se = m.useMemo(() => Dn.map((t) => t.id), [Dn]), Jt = (t, r) => {
    U?.($e(se, t, r));
  }, Xt = (t) => {
    const { active: r, over: z } = t;
    if (!z || r.id === z.id) return;
    const S = se.indexOf(String(r.id)), L = se.indexOf(String(z.id));
    if (S < 0 || L < 0) return;
    const K = $e(se, S, L);
    U?.(K);
  }, Yt = D ? "zen-border-r zen-border-zen-border last:zen-border-r-0" : "", En = D ? "[&>th]:zen-border-r [&>th]:zen-border-zen-border [&>th:last-child]:zen-border-r-0" : "", He = m.useCallback(
    (t) => {
      if (!P) return;
      const r = t.getIsPinned();
      if (!r) return;
      const z = r === "left" && t.getIsLastColumn("left"), S = r === "right" && t.getIsFirstColumn("right");
      return {
        position: "sticky",
        // Logical sides: "left" is the START edge, the right edge in an RTL page.
        insetInlineStart: r === "left" ? `${t.getStart("left")}px` : void 0,
        insetInlineEnd: r === "right" ? `${t.getAfter("right")}px` : void 0,
        background: "var(--zen-color-background)",
        // Body cells: z=1 so they sit above non-pinned cells while scrolling.
        // Sticky-header cells override to z=11 below.
        zIndex: 1,
        boxShadow: z ? "inset calc(-1px * var(--zen-pin-dir, 1)) 0 0 var(--zen-color-border), calc(4px * var(--zen-pin-dir, 1)) 0 6px -4px rgba(0,0,0,0.12)" : S ? "inset calc(1px * var(--zen-pin-dir, 1)) 0 0 var(--zen-color-border), calc(-4px * var(--zen-pin-dir, 1)) 0 6px -4px rgba(0,0,0,0.12)" : void 0
      };
    },
    [P]
  ), O = (gt || ne || ie) && !j, le = m.useMemo(
    () => k.getVisibleLeafColumns().map((t) => t.id),
    // re-derive when column order or visibility changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [k, oe, re]
  ), Ln = (t) => {
    const { active: r, over: z } = t;
    if (!z || r.id === z.id) return;
    const S = le.indexOf(String(r.id)), L = le.indexOf(String(z.id));
    if (S < 0 || L < 0) return;
    const K = $e(le, S, L);
    xn(K), w?.(K);
  }, An = te === "branded" ? "zen-bg-zen-primary-soft [&>th]:zen-text-zen-primary-soft-fg [&>th]:zen-font-semibold" : "", Qt = te === "underline" ? "[&_tr:last-child]:zen-border-b-2 [&_tr:last-child]:zen-border-zen-primary" : "", je = te === "branded" ? "var(--zen-color-primary-soft)" : "var(--zen-color-background)", Vn = O ? te === "branded" ? "zen-sticky zen-top-0 zen-z-10" : "zen-sticky zen-top-0 zen-z-10 zen-bg-zen-background" : "", Pn = (t) => {
    const r = He(t);
    if (r)
      return { ...r, background: je };
  }, Gn = Go({ respectColumnSizes: pt, enableColumnPinning: P, enableColumnResizing: h }) && !j, Zt = (t) => t.columns.length ? void 0 : Ao(Gn, {
    size: t.getSize(),
    explicitSize: t.columnDef.size,
    resized: de[t.id] !== void 0,
    pinned: P && !!t.getIsPinned()
  }), eo = m.useMemo(
    () => X.some((t) => t.footer !== void 0),
    [X]
  ), Bn = (t) => !!t.columnDef.meta?.aggregate, Oe = k.getAllLeafColumns().some(Bn), Hn = /* @__PURE__ */ b(To, { className: Qt, children: [
    k.getHeaderGroups().map((t) => /* @__PURE__ */ e(
      Ke,
      {
        className: I(En, Vn, An),
        children: t.headers.map((r) => /* @__PURE__ */ e(
          mr,
          {
            header: r,
            enableColumnResizing: h,
            enableColumnOrdering: $,
            pinStyle: Pn(r.column),
            minWidth: Zt(r.column),
            stickyHeader: O,
            stickyBg: je
          },
          r.id
        ))
      },
      t.id
    )),
    C && k.getHeaderGroups().map((t) => /* @__PURE__ */ e(
      Ke,
      {
        className: I(En, Vn, An),
        style: O ? { top: "var(--zen-dt-header-h, 40px)" } : void 0,
        children: t.headers.map((r) => {
          const z = Pn(r.column);
          return /* @__PURE__ */ e(
            Xe,
            {
              className: "zen-px-2 zen-py-1",
              style: z ? { ...z, zIndex: O ? 11 : 1 } : O ? { background: je } : void 0,
              children: r.column.getCanFilter() && !r.id.startsWith("__") ? /* @__PURE__ */ e(Qn, { column: r.column, operators: ee }) : null
            },
            `${r.id}-filter`
          );
        })
      },
      `${t.id}-filter`
    ))
  ] }), no = O && !ne ? { maxHeight: an } : void 0, me = O && (Oe || zt), to = (t) => {
    const r = He(t);
    if (r)
      return {
        ...r,
        background: me ? "var(--zen-color-muted)" : "color-mix(in srgb, var(--zen-color-muted) 50%, var(--zen-color-background))",
        zIndex: me ? 2 : 1
      };
  }, oo = eo ? /* @__PURE__ */ e(Ro, { "data-totals": Oe ? "" : void 0, children: k.getFooterGroups().map((t) => /* @__PURE__ */ e(Ke, { children: t.headers.map((r) => /* @__PURE__ */ e(
    Do,
    {
      colSpan: r.colSpan,
      className: I(
        Oe && Bn(r.column) && "zen-text-end zen-tabular-nums",
        me && "zen-sticky zen-bottom-0 zen-z-[1] zen-bg-zen-muted",
        Zn(r.column.columnDef.meta)
      ) || void 0,
      style: to(r.column),
      children: r.isPlaceholder ? null : G(r.column.columnDef.footer, r.getContext())
    },
    r.id
  )) }, t.id)) }) : null, jn = W && !Pe, On = /* @__PURE__ */ e(
    Wo,
    {
      table: k,
      header: $ ? /* @__PURE__ */ e(Ue, { sensors: Be, collisionDetection: qe, onDragEnd: Ln, children: /* @__PURE__ */ e(Je, { items: le, strategy: Xn, children: Hn }) }) : Hn,
      footer: oo,
      loading: Ne,
      emptyMessage: Rn,
      colSpan: X.length,
      containerClassName: ne ? "zen-min-h-0 zen-flex-1" : void 0,
      containerStyle: no,
      sepCellClass: Yt,
      pinStyle: He,
      editingCell: wn,
      startEdit: Sn,
      commitEdit: Cn,
      cancelEdit: kn,
      rowClassName: R,
      renderCell: Ut,
      expansionEnabled: W ? !1 : ze,
      renderSubRow: W ? void 0 : T,
      rowOrderingActive: W && !Pe,
      keyboard: u && !ln,
      cellNav: ln,
      virtualize: ie,
      rowPinning: en && !ie && !jn,
      stickyHeaderActive: O,
      footerSticky: me,
      estimatedRowHeight: cn,
      headerRowCount: k.getHeaderGroups().length * (C ? 2 : 1),
      rowDrag: Pe,
      onRowMove: Jt,
      editCells: Wt,
      selectable: g,
      onRowActivate: o,
      rowLabel: d,
      menuTargets: !!Re
    }
  ), ro = (t) => {
    const r = t, z = r?.closest?.("tr[data-row-id], tr[data-expanded-of]"), S = z?.dataset.rowId ?? z?.dataset.expandedOf;
    if (!S) return null;
    let L;
    try {
      L = k.getRow(S);
    } catch {
      return null;
    }
    const K = r?.closest?.("td[data-column]")?.dataset.column, so = K ? k.getColumn(K) : void 0, lo = L.getIsSelected() ? k.getSelectedRowModel().rows : [L];
    return { row: L, column: so, selection: lo };
  }, [_e, io] = m.useState(null), _n = (t) => {
    const r = ro(t);
    ao(() => io(r));
  }, $n = j ? /* @__PURE__ */ e(
    hr,
    {
      table: k,
      maxHeight: an,
      estimatedRowHeight: cn ?? 44,
      emptyMessage: Rn,
      loading: Ne,
      enableColumnPinning: P,
      enableColumnResizing: h,
      enableColumnOrdering: $,
      enablePerColumnFilters: C,
      visibleColumnIds: le,
      onColumnDragEnd: Ln,
      sensors: Be,
      editingCell: wn,
      onStartEdit: Sn,
      onCommitEdit: Cn,
      onCancelEdit: kn,
      rowClassName: R,
      headerVariant: te
    }
  ) : jn ? /* @__PURE__ */ e(
    Ue,
    {
      sensors: Be,
      collisionDetection: qe,
      onDragEnd: Xt,
      children: /* @__PURE__ */ e(Je, { items: se, strategy: po, children: On })
    }
  ) : On;
  return /* @__PURE__ */ b(
    "div",
    {
      className: I(
        "zen-space-y-3",
        // Wider than its container, the table scrolls inside it; without this
        // a flex parent grows the whole DataTable to the table's width instead.
        Gn && "zen-min-w-0",
        ne && "zen-flex zen-h-full zen-min-h-0 zen-flex-col [&>*]:zen-shrink-0",
        P && "rtl:zen-[--zen-pin-dir:-1]",
        yt
      ),
      style: wt,
      children: [
        /* @__PURE__ */ e(
          rr,
          {
            ...Fn,
            enableColumnFilters: l,
            menusInPager: Mn,
            globalFilter: ue,
            globalFilterPlaceholder: Kt,
            onGlobalFilterChange: (t) => {
              Me === void 0 && hn(t), pn?.(t);
            }
          }
        ),
        /* @__PURE__ */ e(sr, { table: k, renderBulkActions: E }),
        /* @__PURE__ */ e(lr, { table: k }),
        /* @__PURE__ */ e(
          "div",
          {
            className: I(
              "zen-rounded-zen-md zen-border zen-border-zen-border",
              ne && "!zen-shrink zen-flex zen-min-h-0 zen-flex-1 zen-flex-col"
            ),
            "aria-busy": Ne || void 0,
            children: Re ? /* @__PURE__ */ b(Uo, { children: [
              /* @__PURE__ */ e(
                qo,
                {
                  className: "zen-contents",
                  disabled: !_e,
                  onContextMenuCapture: (t) => _n(t.target),
                  onKeyDownCapture: (t) => {
                    (t.key === "ContextMenu" || t.shiftKey && t.key === "F10") && _n(document.activeElement);
                  },
                  children: $n
                }
              ),
              /* @__PURE__ */ e(Jo, { className: "zen-min-w-48", children: _e && Re(_e) })
            ] }) : $n
          }
        ),
        (i || M) && /* @__PURE__ */ e(
          vr,
          {
            table: k,
            enableRowSelection: g,
            pageSizeOptions: bt,
            manual: !!M,
            menus: Mn ? /* @__PURE__ */ e(et, { ...Fn }) : void 0
          }
        )
      ]
    }
  );
}
function tr(n, s, c) {
  const a = (o) => o.meta;
  if (!n.some((o) => a(o)?.aggregate)) return n;
  const i = (o) => o.id ?? o.accessorKey ?? "", l = (o, d, f) => typeof o.aggregate == "function" ? o.aggregate(d, f) : Eo(d, o.aggregate), g = (o, d, f) => {
    if (o.formatTotal) return o.formatTotal(d);
    if (d == null) return "";
    const x = typeof o.aggregate == "string" ? o.aggregate : "sum";
    return typeof d == "number" ? Ho(d, { locale: s.locale, precision: Fo(f, x) }) : d instanceof Date ? d.toLocaleDateString(jo(s.locale)) : String(d);
  }, u = new Set(
    n.filter((o) => !a(o)?.aggregate && o.footer === void 0).map(i)
  );
  return n.map((o) => {
    const d = a(o);
    if (!d?.aggregate)
      return u.has(i(o)) ? {
        ...o,
        footer: (p) => p.table.getVisibleLeafColumns().find((y) => u.has(y.id))?.id === p.column.id ? s.t("dataTable.total") : ""
      } : o;
    const f = i(o), x = { ...o };
    return o.footer === void 0 && (x.footer = (p) => {
      const y = c === "page" ? p.table.getRowModel().rows.filter((N) => !N.getIsGrouped()) : p.table.getFilteredRowModel().rows, D = y.map((N) => N.getValue(f));
      return g(d, l(d, D, y), D);
    }), o.aggregationFn || (x.aggregationFn = (p, y) => l(d, y.map((D) => D.getValue(p)), y)), o.aggregatedCell || (x.aggregatedCell = (p) => g(d, p.getValue(), p.row.getLeafRows().map((y) => y.getValue(p.column.id)))), x;
  });
}
function or(n, s) {
  const c = () => s.current?.getColumn(n)?.getAutoFilterFn(), a = (l) => !!l && typeof l == "object" && "op" in l, i = (l, g, u, o) => {
    if (a(u)) return Mo(l, g, u);
    const d = c();
    return d ? d(l, g, u, o) : !0;
  };
  return i.autoRemove = (l, g) => a(l) ? String(l.value ?? "").trim() === "" : c()?.autoRemove?.(l, g) ?? !1, i.resolveFilterValue = (l) => a(l) ? l : c()?.resolveFilterValue?.(l) ?? l, i;
}
function rr({
  enableColumnFilters: n,
  menusInPager: s,
  globalFilter: c,
  globalFilterPlaceholder: a,
  onGlobalFilterChange: i,
  ...l
}) {
  const g = !s && (l.enableColumnVisibility || l.enableGrouping || l.enableExport);
  return !n && !g ? null : /* @__PURE__ */ b("div", { className: "zen-flex zen-items-center zen-gap-2", children: [
    n && /* @__PURE__ */ e(
      yo,
      {
        value: c,
        onChange: (u) => i(u.target.value),
        placeholder: a,
        className: "zen-max-w-xs"
      }
    ),
    g && /* @__PURE__ */ e(et, { ...l, className: "zen-ml-auto" })
  ] });
}
function et({
  table: n,
  enableColumnVisibility: s,
  enableColumnPinning: c,
  enableColumnOrdering: a,
  onResetColumns: i,
  enableGrouping: l,
  enableExport: g,
  exportFilename: u,
  exportOnlySelected: o,
  serverExport: d,
  className: f
}) {
  return /* @__PURE__ */ b("div", { className: I("zen-flex zen-items-center zen-gap-2", f), children: [
    g && d ? /* @__PURE__ */ e(cr, { table: n, filename: u, config: d }) : g && /* @__PURE__ */ e(
      ar,
      {
        table: n,
        filename: u,
        onlySelected: o
      }
    ),
    l && /* @__PURE__ */ e(ir, { table: n }),
    s && /* @__PURE__ */ e(
      fr,
      {
        table: n,
        enableColumnPinning: c,
        enableColumnOrdering: a,
        onReset: i
      }
    )
  ] });
}
function ir({ table: n }) {
  const s = F(), c = n.getAllColumns().filter((i) => i.getCanGroup());
  if (c.length === 0) return null;
  const a = n.getState().grouping.length;
  return /* @__PURE__ */ b(be, { children: [
    /* @__PURE__ */ e(xe, { asChild: !0, children: /* @__PURE__ */ e(_, { variant: "outline", color: "neutral", size: "sm", children: a ? s.t("dataTable.groupByCount", { count: a }) : s.t("dataTable.groupBy") }) }),
    /* @__PURE__ */ b(ve, { align: "end", className: "zen-min-w-44", children: [
      /* @__PURE__ */ e(ye, { children: s.t("dataTable.groupRowsBy") }),
      /* @__PURE__ */ e(Y, {}),
      c.map((i) => {
        const l = typeof i.columnDef.header == "string" && i.columnDef.header || i.id;
        return /* @__PURE__ */ e(
          he,
          {
            checked: i.getIsGrouped(),
            onCheckedChange: () => i.toggleGrouping(),
            children: l
          },
          i.id
        );
      })
    ] })
  ] });
}
function sr({
  table: n,
  renderBulkActions: s
}) {
  const c = F(), a = n.getSelectedRowModel().rows, i = a.length;
  if (i === 0 || !s) return null;
  const l = n.getFilteredRowModel().rows, g = l.length, u = i === g, o = n.getIsAllPageRowsSelected(), d = g > i, f = o && !u && d, x = () => n.resetRowSelection(), p = () => {
    const y = {};
    l.forEach((D) => {
      y[D.id] = !0;
    }), n.setRowSelection(y);
  };
  return /* @__PURE__ */ b(
    "div",
    {
      className: I(
        "zen-flex zen-items-center zen-gap-3 zen-px-3 zen-py-2",
        "zen-rounded-zen-md zen-bg-zen-primary-soft zen-border zen-border-zen-primary-soft",
        "zen-text-zen-primary-soft-fg"
      ),
      role: "toolbar",
      "aria-label": c.t("dataTable.bulkActions"),
      children: [
        /* @__PURE__ */ e(
          "span",
          {
            className: "zen-text-sm zen-font-medium",
            "aria-live": "polite",
            "aria-atomic": "true",
            children: c.t("dataTable.nSelected", { count: i })
          }
        ),
        f ? /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            onClick: p,
            className: I(
              "zen-text-xs zen-underline zen-underline-offset-2",
              "zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-inherit",
              "hover:zen-opacity-80",
              "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2"
            ),
            children: c.t("dataTable.selectAllMatching", { count: g })
          }
        ) : null,
        /* @__PURE__ */ b("div", { className: "zen-ml-auto zen-flex zen-items-center zen-gap-2", children: [
          s({ table: n, rows: a, clear: x }),
          /* @__PURE__ */ e(
            "button",
            {
              type: "button",
              onClick: x,
              "aria-label": c.t("dataTable.clearSelection"),
              className: I(
                "zen-inline-flex zen-items-center zen-justify-center zen-h-6 zen-w-6",
                "zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer",
                "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
                "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring"
              ),
              children: /* @__PURE__ */ b("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: [
                /* @__PURE__ */ e("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
                /* @__PURE__ */ e("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
              ] })
            }
          )
        ] })
      ]
    }
  );
}
function lr({
  table: n
}) {
  const s = F(), c = n.getState().columnFilters, a = n.getState().globalFilter, i = typeof a == "string" && a.length > 0;
  if (c.length === 0 && !i) return null;
  const l = (u) => {
    const d = n.getColumn(u)?.columnDef.header;
    return typeof d == "string" ? d : u;
  }, g = (u) => {
    if (u == null || u === "") return "";
    if (Array.isArray(u)) {
      const [o, d] = u;
      return o == null && d == null ? "" : o == null ? `≤ ${d}` : d == null ? `≥ ${o}` : `${o} – ${d}`;
    }
    if (typeof u == "object") {
      const o = u;
      return o.op && o.value !== void 0 && o.value !== null && o.value !== "" ? `${{
        contains: "≈",
        equals: "=",
        starts: "a…",
        ends: "…a",
        eq: "=",
        ne: "≠",
        gt: ">",
        lt: "<",
        gte: "≥",
        lte: "≤"
      }[o.op] ?? o.op} ${o.value}` : "";
    }
    return typeof u == "boolean" ? u ? s.t("dataTable.yes") : s.t("dataTable.no") : String(u);
  };
  return /* @__PURE__ */ b(
    "div",
    {
      className: "zen-flex zen-flex-wrap zen-items-center zen-gap-2",
      role: "group",
      "aria-label": s.t("dataTable.activeFilters"),
      children: [
        /* @__PURE__ */ e("span", { className: "zen-text-xs zen-text-zen-muted-fg", children: s.t("dataTable.filtersLabel") }),
        i ? /* @__PURE__ */ e(
          qn,
          {
            label: s.t("dataTable.searchChip", { value: a }),
            onRemove: () => n.setGlobalFilter("")
          }
        ) : null,
        c.map((u) => {
          const o = g(u.value);
          return o ? /* @__PURE__ */ e(
            qn,
            {
              label: s.t("dataTable.filterChip", { column: l(u.id), value: o }),
              onRemove: () => n.getColumn(u.id)?.setFilterValue(void 0)
            },
            u.id
          ) : null;
        }),
        /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            onClick: () => {
              n.resetColumnFilters(), n.setGlobalFilter("");
            },
            className: I(
              "zen-ml-1 zen-inline-flex zen-items-center zen-text-xs zen-px-2 zen-py-0.5 zen-rounded-zen-sm",
              "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
              "zen-bg-transparent zen-border-0 zen-cursor-pointer",
              "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
            ),
            children: s.t("dataTable.clearAll")
          }
        )
      ]
    }
  );
}
function qn({
  label: n,
  onRemove: s
}) {
  const c = F();
  return /* @__PURE__ */ b(
    "span",
    {
      className: I(
        "zen-inline-flex zen-items-center zen-gap-1 zen-px-2 zen-py-0.5",
        "zen-text-xs zen-font-medium",
        "zen-rounded-zen-full zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
        "zen-border zen-border-zen-primary-soft"
      ),
      children: [
        /* @__PURE__ */ e("span", { children: n }),
        /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            onClick: s,
            "aria-label": c.t("dataTable.removeChip", { label: n }),
            className: I(
              "zen-inline-flex zen-items-center zen-justify-center",
              "zen-h-4 zen-w-4 zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer",
              "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
              "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring"
            ),
            children: /* @__PURE__ */ b("svg", { width: "10", height: "10", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: [
              /* @__PURE__ */ e("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
              /* @__PURE__ */ e("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
            ] })
          }
        )
      ]
    }
  );
}
function ar({
  table: n,
  filename: s,
  onlySelected: c
}) {
  const a = F(), i = m.useCallback(() => {
    const o = c ? n.getSelectedRowModel().rows : n.getFilteredRowModel().rows;
    return c && o.length === 0 ? n.getFilteredRowModel().rows : o;
  }, [n, c]), l = () => n.getVisibleLeafColumns().filter((o) => !o.id.startsWith("__")), g = () => {
    const o = l(), f = i().map((x) => {
      const p = {};
      return o.forEach((y) => {
        p[y.id] = x.getValue(y.id);
      }), p;
    });
    Ye(
      new Blob([JSON.stringify(f, null, 2)], { type: "application/json" }),
      `${s}.json`
    );
  }, u = () => {
    const o = l(), d = i(), f = o.map((p) => Jn(nt(p))).join(","), x = d.map(
      (p) => o.map((y) => Jn(p.getValue(y.id))).join(",")
    ).join(`
`);
    Ye(
      new Blob([`${f}
${x}`], { type: "text/csv;charset=utf-8" }),
      `${s}.csv`
    );
  };
  return /* @__PURE__ */ b(be, { children: [
    /* @__PURE__ */ e(xe, { asChild: !0, children: /* @__PURE__ */ e(_, { variant: "outline", color: "neutral", size: "sm", children: a.t("dataTable.export") }) }),
    /* @__PURE__ */ b(ve, { align: "end", className: "zen-min-w-44", children: [
      /* @__PURE__ */ e(ye, { children: c ? a.t("dataTable.exportSelectedRows") : a.t("dataTable.exportVisibleRows") }),
      /* @__PURE__ */ e(Y, {}),
      /* @__PURE__ */ e(pe, { onSelect: u, children: a.t("dataTable.exportCsv") }),
      /* @__PURE__ */ e(pe, { onSelect: g, children: a.t("dataTable.exportJson") })
    ] })
  ] });
}
function cr({
  table: n,
  filename: s,
  config: c
}) {
  const a = F(), [i, l] = m.useState(null), [g, u] = m.useState(""), [o, d] = m.useState(""), [f, x] = m.useState(!1), p = n.getState().rowSelection ?? {}, y = Object.keys(p).filter((v) => p[v]), D = () => n.getVisibleLeafColumns().filter((v) => !v.id.startsWith("__")).map((v) => {
    const R = v.columnDef.meta ?? {}, E = R.exportFormat ?? (R.aggregate || R.filterVariant === "number" || R.filterVariant === "numberRange" ? { kind: "number" } : { kind: "text" }), T = E.kind !== "text" && E.kind !== "date" && E.kind !== "datetime" && E.kind !== "boolean";
    return {
      id: v.id,
      header: nt(v),
      width: Math.round(v.getSize()),
      align: T ? "end" : "start",
      format: E,
      ...R.aggregate ? { total: typeof R.aggregate == "string" ? R.aggregate : "custom" } : {}
    };
  }), N = m.useRef(!1), U = async (v) => {
    if (N.current) return;
    N.current = !0, u(""), d(a.t("dataTable.exportPreparing")), l(v);
    const R = n.getState(), E = Oo({
      format: v,
      filename: s,
      title: c.title,
      locale: a.locale ?? (typeof navigator < "u" ? navigator.language : void 0),
      selectedIds: f ? y : null,
      columns: D(),
      sort: R.sorting,
      search: c.search,
      columnFilters: R.columnFilters,
      grouping: R.grouping,
      context: c.context
    });
    try {
      const T = await c.onExport(v, E), H = `${s}.${_o[v].extension}`;
      if (T instanceof Blob) Ye(T, H);
      else if (T && typeof T == "object" && "url" in T) {
        const A = document.createElement("a");
        A.href = T.url, A.download = T.filename ?? H, document.body.appendChild(A), A.click(), A.remove();
      }
      d(a.t("dataTable.exportReady"));
    } catch (T) {
      u(a.t("dataTable.exportFailed", { error: String(T?.message ?? T) })), d("");
    } finally {
      N.current = !1, l(null);
    }
  }, B = (v) => a.t(v === "xlsx" ? "dataTable.exportExcel" : v === "pdf" ? "dataTable.exportPdf" : "dataTable.exportCsv");
  return /* @__PURE__ */ b("div", { className: "zen-flex zen-items-center zen-gap-2", children: [
    g ? /* @__PURE__ */ e("span", { role: "alert", className: "zen-text-sm zen-text-zen-error", "data-export-error": "", children: g }) : null,
    /* @__PURE__ */ e("span", { className: "zen-sr-only", role: "status", children: o }),
    /* @__PURE__ */ b(be, { children: [
      /* @__PURE__ */ e(xe, { asChild: !0, disabled: !!i, children: /* @__PURE__ */ e(_, { variant: "outline", color: "neutral", size: "sm", loading: !!i, children: i ? a.t("dataTable.exportPreparing") : a.t("dataTable.export") }) }),
      /* @__PURE__ */ b(ve, { align: "end", className: "zen-min-w-52", children: [
        /* @__PURE__ */ e(ye, { children: a.t("dataTable.exportTo") }),
        c.formats.map((v) => /* @__PURE__ */ e(pe, { onSelect: () => {
          U(v);
        }, children: B(v) }, v)),
        y.length > 0 ? /* @__PURE__ */ b(ae, { children: [
          /* @__PURE__ */ e(Y, {}),
          /* @__PURE__ */ e(
            he,
            {
              checked: f,
              onCheckedChange: (v) => x(v === !0),
              onSelect: (v) => v.preventDefault(),
              children: a.t("dataTable.exportOnlySelected", { count: y.length })
            }
          )
        ] }) : null
      ] })
    ] })
  ] });
}
const nt = we, Jn = (n) => {
  if (n == null) return "";
  const s = String(n);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}, Ye = (n, s) => {
  if (typeof window > "u") return;
  const c = URL.createObjectURL(n), a = document.createElement("a");
  a.href = c, a.download = s, a.style.display = "none", document.body.appendChild(a), a.click(), document.body.removeChild(a), URL.revokeObjectURL(c);
}, tt = "zen-dt:";
function dr(n) {
  if (!n || typeof window > "u") return null;
  try {
    const s = window.localStorage.getItem(tt + n);
    if (!s) return null;
    const c = JSON.parse(s);
    return c && c.v === 1 ? c : null;
  } catch {
    return null;
  }
}
function ur(n, s) {
  if (!(!n || typeof window > "u"))
    try {
      window.localStorage.setItem(
        tt + n,
        JSON.stringify({ v: 1, ...s })
      );
    } catch {
    }
}
const ot = I(
  "zen-cursor-grab active:zen-cursor-grabbing zen-inline-flex zen-items-center zen-justify-center",
  "zen-h-6 zen-w-6 zen-rounded-zen-sm zen-bg-transparent zen-border-0",
  "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
), rt = () => /* @__PURE__ */ b("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": !0, children: [
  /* @__PURE__ */ e("circle", { cx: "9", cy: "6", r: "1.6" }),
  /* @__PURE__ */ e("circle", { cx: "15", cy: "6", r: "1.6" }),
  /* @__PURE__ */ e("circle", { cx: "9", cy: "12", r: "1.6" }),
  /* @__PURE__ */ e("circle", { cx: "15", cy: "12", r: "1.6" }),
  /* @__PURE__ */ e("circle", { cx: "9", cy: "18", r: "1.6" }),
  /* @__PURE__ */ e("circle", { cx: "15", cy: "18", r: "1.6" })
] });
function gr({ id: n }) {
  const s = F(), c = m.useContext(Ko);
  return c?.active ? /* @__PURE__ */ e(
    "button",
    {
      type: "button",
      "aria-label": s.t("dataTable.dragRow"),
      className: I(ot, "zen-touch-none"),
      onPointerDown: (a) => c.start(n, a),
      children: /* @__PURE__ */ e(rt, {})
    }
  ) : /* @__PURE__ */ e(zr, { id: n });
}
function zr({ id: n }) {
  const s = F(), { attributes: c, listeners: a, setActivatorNodeRef: i } = Qe({ id: n });
  return /* @__PURE__ */ e(
    "button",
    {
      type: "button",
      ref: i,
      ...c,
      ...a,
      "data-drag-handle": !0,
      "aria-label": s.t("dataTable.dragRow"),
      className: ot,
      children: /* @__PURE__ */ e(rt, {})
    }
  );
}
function fr({
  table: n,
  enableColumnPinning: s,
  enableColumnOrdering: c,
  onReset: a
}) {
  const i = F(), l = m.useRef(null), g = n.getAllLeafColumns().filter((o) => o.getCanHide());
  if (g.length === 0) return null;
  const u = (o, d) => {
    if (!c || !o.altKey || o.ctrlKey || o.metaKey) return;
    const f = o.key === "ArrowUp" ? "earlier" : o.key === "ArrowDown" ? "later" : null;
    if (!f) return;
    o.preventDefault(), o.stopPropagation();
    const x = Bo(
      n.getAllLeafColumns().map((p) => p.id),
      d,
      f,
      g.map((p) => p.id)
    );
    x && (n.setColumnOrder(x), requestAnimationFrame(
      () => l.current?.querySelector(`[data-column-id="${window.CSS.escape(d)}"]`)?.focus()
    ));
  };
  return /* @__PURE__ */ b(be, { children: [
    /* @__PURE__ */ e(xe, { asChild: !0, children: /* @__PURE__ */ e(_, { variant: "outline", color: "neutral", size: "sm", children: i.t("dataTable.columns") }) }),
    /* @__PURE__ */ b(ve, { ref: l, align: "end", className: "zen-min-w-56", children: [
      /* @__PURE__ */ e(ye, { children: s ? i.t("dataTable.manageColumns") : i.t("dataTable.toggleColumns") }),
      /* @__PURE__ */ e(Y, {}),
      g.map((o) => {
        const d = we(o);
        return s ? /* @__PURE__ */ b(ho, { children: [
          /* @__PURE__ */ e(bo, { "data-column-id": o.id, children: /* @__PURE__ */ e("span", { className: "zen-flex-1 zen-truncate", children: d }) }),
          /* @__PURE__ */ b(xo, { children: [
            /* @__PURE__ */ e(
              he,
              {
                checked: o.getIsVisible(),
                onCheckedChange: (f) => o.toggleVisibility(f === !0),
                onSelect: (f) => f.preventDefault(),
                children: i.t("dataTable.showColumn")
              }
            ),
            /* @__PURE__ */ e(Y, {}),
            /* @__PURE__ */ b(
              vo,
              {
                value: o.getIsPinned() || "none",
                onValueChange: (f) => o.pin(f === "left" || f === "right" ? f : !1),
                children: [
                  /* @__PURE__ */ e(We, { value: "none", closeOnSelect: !1, children: i.t("dataTable.pinNone") }),
                  /* @__PURE__ */ e(We, { value: "left", closeOnSelect: !1, children: i.t("dataTable.pinTo", { side: i.t("dataTable.sideLeft") }) }),
                  /* @__PURE__ */ e(We, { value: "right", closeOnSelect: !1, children: i.t("dataTable.pinTo", { side: i.t("dataTable.sideRight") }) })
                ]
              }
            )
          ] })
        ] }, o.id) : /* @__PURE__ */ e(
          he,
          {
            "data-column-id": o.id,
            "aria-keyshortcuts": c ? "Alt+ArrowUp Alt+ArrowDown" : void 0,
            checked: o.getIsVisible(),
            onCheckedChange: (f) => o.toggleVisibility(f === !0),
            onSelect: (f) => f.preventDefault(),
            onKeyDown: (f) => u(f, o.id),
            children: d
          },
          o.id
        );
      }),
      /* @__PURE__ */ e(Y, {}),
      /* @__PURE__ */ e(pe, { onSelect: () => a(), children: i.t("dataTable.resetColumns") }),
      c && !s ? /* @__PURE__ */ e("p", { className: "zen-m-0 zen-px-2 zen-pb-1 zen-pt-1.5 zen-text-xs zen-text-zen-muted-fg", "aria-hidden": "true", children: i.t("dataTable.moveColumnHint") }) : null
    ] })
  ] });
}
function it({
  header: n,
  resizing: s,
  stopPointerDown: c
}) {
  const a = F(), i = n.column, l = i.columnDef.maxSize;
  return /* @__PURE__ */ e(
    "div",
    {
      role: "separator",
      tabIndex: 0,
      "aria-orientation": "vertical",
      "aria-label": a.t("dataTable.resize", { column: we(i) }),
      "aria-valuenow": Math.round(i.getSize()),
      "aria-valuemin": i.columnDef.minSize ?? 20,
      "aria-valuemax": l !== void 0 && l < Number.MAX_SAFE_INTEGER ? l : void 0,
      onMouseDown: n.getResizeHandler(),
      onTouchStart: n.getResizeHandler(),
      onClick: (g) => g.stopPropagation(),
      onPointerDown: c ? (g) => g.stopPropagation() : void 0,
      onKeyDown: (g) => {
        const u = getComputedStyle(g.currentTarget).direction === "rtl", o = Vo(g.key, { shift: g.shiftKey, rtl: u });
        if (o === null) return;
        g.preventDefault(), g.stopPropagation();
        const d = Po(i.getSize(), o, i.columnDef.minSize, i.columnDef.maxSize);
        n.getContext().table.setColumnSizing((f) => ({ ...f, [i.id]: d }));
      },
      className: I(
        "zen-absolute zen-right-0 zen-top-0 zen-h-full zen-w-1.5 zen-cursor-col-resize zen-select-none zen-touch-none",
        "zen-bg-transparent zen-border-0 zen-p-0",
        "hover:zen-bg-zen-primary focus-visible:zen-bg-zen-primary focus-visible:zen-outline-none",
        s && "zen-bg-zen-primary"
      )
    }
  );
}
function mr({
  header: n,
  enableColumnResizing: s,
  enableColumnOrdering: c,
  pinStyle: a,
  minWidth: i,
  stickyHeader: l,
  stickyBg: g
}) {
  const u = F();
  if (n.isPlaceholder) return /* @__PURE__ */ e(Xe, {});
  const o = n.column.getCanSort(), d = n.column.getIsSorted(), f = d === "asc" ? u.t("dataTable.sortAscending") : d === "desc" ? u.t("dataTable.sortDescending") : u.t("dataTable.sortNone"), x = n.getContext().table.getState().sorting.length > 1 && n.column.getSortIndex() >= 0 ? n.column.getSortIndex() + 1 : null, p = n.column.getIsResizing(), y = /* @__PURE__ */ b(ae, { children: [
    o ? /* @__PURE__ */ b(
      "button",
      {
        type: "button",
        onClick: n.column.getToggleSortingHandler(),
        "aria-label": u.t("dataTable.sortBy", {
          column: we(n.column),
          state: f
        }),
        className: I(
          "zen-w-full zen-h-full zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2",
          // A <button> resets text-transform and letter-spacing in the UA
          // stylesheet, so without these the header's head tokens (uppercase,
          // tracking) stopped at the label.
          "zen-inline-flex zen-items-center zen-gap-1 zen-text-start zen-font-inherit zen-text-inherit zen-[text-transform:inherit] zen-[letter-spacing:inherit]",
          "zen-bg-transparent zen-border-0 zen-cursor-pointer",
          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset"
        ),
        children: [
          G(n.column.columnDef.header, n.getContext()),
          /* @__PURE__ */ e(st, { state: d }),
          x !== null ? /* @__PURE__ */ e(
            "span",
            {
              "aria-hidden": !0,
              className: "zen-font-semibold zen-text-zen-muted-fg zen-ml-0.5",
              title: u.t("dataTable.sortPriority", { n: x }),
              children: x
            }
          ) : null
        ]
      }
    ) : /* @__PURE__ */ e("span", { className: "zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2 zen-inline-flex zen-items-center zen-gap-1", children: G(n.column.columnDef.header, n.getContext()) }),
    s && n.column.getCanResize() ? /* @__PURE__ */ e(it, { header: n, resizing: p }) : null
  ] }), D = {
    width: n.column.getSize(),
    ...i !== void 0 ? { minWidth: i } : {},
    ...a ?? {},
    ...a ? { zIndex: l ? 11 : 1 } : {},
    ...l && !a ? { background: g ?? "var(--zen-color-background)" } : {}
  }, N = /* @__PURE__ */ e(
    Xe,
    {
      "data-active": d ? "true" : void 0,
      "aria-sort": d === "asc" ? "ascending" : d === "desc" ? "descending" : void 0,
      className: I(
        "zen-p-0 zen-transition-colors zen-relative",
        o && "hover:zen-bg-zen-muted",
        "data-[active=true]:zen-bg-zen-primary-soft data-[active=true]:zen-text-zen-primary-soft-fg",
        Ze(n.column.columnDef.meta)
      ),
      style: D,
      children: y
    }
  );
  return c ? /* @__PURE__ */ e(pr, { id: n.column.id, children: N }) : N;
}
function pr({
  id: n,
  children: s
}) {
  const {
    setNodeRef: c,
    attributes: a,
    listeners: i,
    transform: l,
    transition: g,
    isDragging: u
  } = Qe({ id: n }), o = s;
  return m.cloneElement(o, {
    ref: c,
    ...a,
    ...i,
    style: {
      ...o.props.style ?? {},
      transform: Yn.Transform.toString(l),
      transition: g,
      opacity: u ? 0.6 : 1,
      cursor: "grab",
      position: "relative"
    }
  });
}
const st = ({ state: n }) => n === "asc" ? /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: /* @__PURE__ */ e("polyline", { points: "18 15 12 9 6 15" }) }) : n === "desc" ? /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": !0, children: /* @__PURE__ */ e("polyline", { points: "6 9 12 15 18 9" }) }) : /* @__PURE__ */ b("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "zen-opacity-60", "aria-hidden": !0, children: [
  /* @__PURE__ */ e("polyline", { points: "8 9 12 5 16 9" }),
  /* @__PURE__ */ e("polyline", { points: "16 15 12 19 8 15" })
] });
function hr({
  table: n,
  maxHeight: s,
  estimatedRowHeight: c,
  emptyMessage: a,
  loading: i,
  enableColumnPinning: l,
  enableColumnResizing: g,
  enableColumnOrdering: u,
  enablePerColumnFilters: o,
  visibleColumnIds: d,
  onColumnDragEnd: f,
  sensors: x,
  editingCell: p,
  onStartEdit: y,
  onCommitEdit: D,
  onCancelEdit: N,
  rowClassName: U,
  headerVariant: B
}) {
  const v = F(), R = B === "branded" ? "var(--zen-color-primary-soft)" : "var(--zen-color-background)", E = m.useCallback(
    (w) => {
      if (!l) return;
      const h = w.getIsPinned();
      if (!h) return;
      const C = h === "left" && w.getIsLastColumn("left"), ee = h === "right" && w.getIsFirstColumn("right");
      return {
        position: "sticky",
        // Logical sides: "left" is the START edge, the right edge in an RTL page.
        insetInlineStart: h === "left" ? `${w.getStart("left")}px` : void 0,
        insetInlineEnd: h === "right" ? `${w.getAfter("right")}px` : void 0,
        background: "var(--zen-color-background)",
        zIndex: 1,
        boxShadow: C ? "inset calc(-1px * var(--zen-pin-dir, 1)) 0 0 var(--zen-color-border), calc(4px * var(--zen-pin-dir, 1)) 0 6px -4px rgba(0,0,0,0.12)" : ee ? "inset calc(1px * var(--zen-pin-dir, 1)) 0 0 var(--zen-color-border), calc(-4px * var(--zen-pin-dir, 1)) 0 6px -4px rgba(0,0,0,0.12)" : void 0
      };
    },
    [l]
  ), T = m.useCallback(
    (w) => {
      const h = E(w);
      if (h)
        return { ...h, background: R };
    },
    [E, R]
  ), H = m.useRef(null), A = n.getRowModel().rows, Q = uo({
    count: A.length,
    getScrollElement: () => H.current,
    estimateSize: () => c,
    overscan: 8
  }), Z = n.getVisibleLeafColumns(), Se = n.getState().columnSizing, q = Z.map((w) => {
    const h = Se[w.id];
    if (h !== void 0) return `${h}px`;
    const C = w.columnDef.size;
    return C !== void 0 && C !== 150 ? `${C}px` : "minmax(0, 1fr)";
  }).join(" "), $ = Z.length;
  return /* @__PURE__ */ b(
    "div",
    {
      ref: H,
      style: { maxHeight: s, overflow: "auto" },
      role: "table",
      "aria-rowcount": A.length + 1,
      "aria-colcount": $,
      children: [
        /* @__PURE__ */ b(
          "div",
          {
            style: {
              position: "sticky",
              top: 0,
              zIndex: 1,
              background: R,
              borderBottom: B === "underline" ? "2px solid var(--zen-color-primary)" : "1px solid var(--zen-color-border)"
            },
            children: [
              u ? /* @__PURE__ */ e(
                Ue,
                {
                  sensors: x,
                  collisionDetection: qe,
                  onDragEnd: f,
                  children: /* @__PURE__ */ e(
                    Je,
                    {
                      items: d,
                      strategy: Xn,
                      children: n.getHeaderGroups().map((w) => /* @__PURE__ */ e(
                        "div",
                        {
                          role: "row",
                          style: { display: "grid", gridTemplateColumns: q },
                          children: w.headers.map((h) => /* @__PURE__ */ e(
                            xr,
                            {
                              header: h,
                              pinStyle: T(h.column),
                              enableColumnResizing: g,
                              branded: B === "branded"
                            },
                            h.id
                          ))
                        },
                        w.id
                      ))
                    }
                  )
                }
              ) : n.getHeaderGroups().map((w) => /* @__PURE__ */ e(
                "div",
                {
                  role: "row",
                  style: { display: "grid", gridTemplateColumns: q },
                  children: w.headers.map((h) => /* @__PURE__ */ e(
                    br,
                    {
                      header: h,
                      pinStyle: T(h.column),
                      enableColumnResizing: g,
                      branded: B === "branded"
                    },
                    h.id
                  ))
                },
                w.id
              )),
              o && n.getHeaderGroups().map((w) => /* @__PURE__ */ e(
                "div",
                {
                  role: "row",
                  style: {
                    display: "grid",
                    gridTemplateColumns: q,
                    borderTop: "1px solid var(--zen-color-border)"
                  },
                  children: w.headers.map((h) => {
                    const C = T(h.column);
                    return /* @__PURE__ */ e(
                      "div",
                      {
                        style: {
                          padding: "var(--zen-space-1)",
                          minWidth: 0,
                          background: R,
                          ...C ?? {},
                          ...C ? { zIndex: 2 } : {}
                        },
                        children: h.column.getCanFilter() && !h.id.startsWith("__") ? /* @__PURE__ */ e(Qn, { column: h.column }) : null
                      },
                      `${h.id}-filter`
                    );
                  })
                },
                `${w.id}-filter`
              ))
            ]
          }
        ),
        /* @__PURE__ */ e("div", { style: { height: Q.getTotalSize(), position: "relative" }, children: i ? /* @__PURE__ */ e(
          "div",
          {
            role: "row",
            style: {
              textAlign: "center",
              padding: "var(--zen-space-4)",
              color: "var(--zen-color-muted-fg)"
            },
            children: v.t("dataTable.loading")
          }
        ) : A.length === 0 ? /* @__PURE__ */ e(
          "div",
          {
            role: "row",
            style: {
              textAlign: "center",
              padding: "var(--zen-space-4)",
              color: "var(--zen-color-muted-fg)"
            },
            children: a
          }
        ) : Q.getVirtualItems().map((w) => {
          const h = A[w.index];
          return /* @__PURE__ */ e(
            "div",
            {
              role: "row",
              "data-state": h.getIsSelected() ? "selected" : void 0,
              style: {
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${w.start}px)`,
                height: w.size,
                display: "grid",
                gridTemplateColumns: q
              },
              className: I(
                "zen-border-b zen-border-zen-border zen-transition-[background-color,box-shadow,outline-color] zen-duration-100",
                "hover:zen-bg-zen-muted hover:zen-shadow-zen-sm",
                // selected — bg + sm shadow + 1px primary inside outline (Zen theme spec)
                h.getIsSelected() && "zen-bg-zen-primary-soft zen-shadow-zen-sm zen-outline zen-outline-1 -zen-outline-offset-1 zen-outline-zen-primary",
                U?.(h)
              ),
              children: h.getVisibleCells().map((C) => {
                const ee = E(C.column), Ce = p?.rowId === h.id && p?.columnId === C.column.id;
                return /* @__PURE__ */ e(
                  "div",
                  {
                    role: "cell",
                    className: Zn(C.column.columnDef.meta, h),
                    style: {
                      padding: "var(--zen-space-2) var(--zen-space-1)",
                      display: "flex",
                      alignItems: "center",
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      ...ee ?? {}
                    },
                    children: /* @__PURE__ */ e(
                      $o,
                      {
                        cell: C,
                        editing: Ce,
                        onStartEdit: () => y(h.id, C.column.id),
                        onCommit: (ke) => D(h.id, C.column.id, ke),
                        onCancel: N,
                        children: G(C.column.columnDef.cell, C.getContext())
                      }
                    )
                  },
                  C.id
                );
              })
            },
            h.id
          );
        }) }),
        /* @__PURE__ */ b("span", { hidden: !0, "aria-hidden": !0, children: [
          $,
          " columns"
        ] })
      ]
    }
  );
}
function lt({
  header: n,
  enableColumnResizing: s
}) {
  const c = n.column.getCanSort(), a = n.column.getIsSorted(), i = n.column.getIsResizing();
  return /* @__PURE__ */ b(ae, { children: [
    n.isPlaceholder ? null : c ? /* @__PURE__ */ b(
      "button",
      {
        type: "button",
        onClick: n.column.getToggleSortingHandler(),
        className: "zen-w-full zen-h-full zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2 zen-inline-flex zen-items-center zen-gap-1 zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-inherit zen-font-inherit zen-[text-transform:inherit] zen-[letter-spacing:inherit] focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
        children: [
          G(n.column.columnDef.header, n.getContext()),
          /* @__PURE__ */ e(st, { state: a })
        ]
      }
    ) : /* @__PURE__ */ e("span", { className: "zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2 zen-inline-flex zen-items-center zen-gap-1", children: G(n.column.columnDef.header, n.getContext()) }),
    s && n.column.getCanResize() ? /* @__PURE__ */ e(it, { header: n, resizing: i, stopPointerDown: !0 }) : null
  ] });
}
function br({
  header: n,
  pinStyle: s,
  enableColumnResizing: c,
  branded: a
}) {
  const i = n.column.getCanSort(), l = n.column.getIsSorted();
  return /* @__PURE__ */ e(
    "div",
    {
      role: "columnheader",
      "data-active": l ? "true" : void 0,
      "aria-sort": l === "asc" ? "ascending" : l === "desc" ? "descending" : void 0,
      className: I(
        "zen-text-sm zen-flex zen-items-center zen-transition-colors zen-relative",
        a ? "zen-font-semibold zen-text-zen-primary-soft-fg" : "zen-font-medium zen-text-zen-muted-fg",
        i && "hover:zen-bg-zen-muted",
        "data-[active=true]:zen-bg-zen-primary-soft data-[active=true]:zen-text-zen-primary-soft-fg",
        Ze(n.column.columnDef.meta)
      ),
      style: {
        minWidth: 0,
        ...s ?? {},
        ...s ? { zIndex: 2 } : {}
      },
      children: /* @__PURE__ */ e(
        lt,
        {
          header: n,
          enableColumnResizing: c
        }
      )
    }
  );
}
function xr({
  header: n,
  pinStyle: s,
  enableColumnResizing: c,
  branded: a
}) {
  const {
    setNodeRef: i,
    attributes: l,
    listeners: g,
    transform: u,
    transition: o,
    isDragging: d
  } = Qe({ id: n.column.id }), f = n.column.getCanSort(), x = n.column.getIsSorted();
  return /* @__PURE__ */ e(
    "div",
    {
      ref: i,
      ...l,
      ...g,
      role: "columnheader",
      "data-active": x ? "true" : void 0,
      "aria-sort": x === "asc" ? "ascending" : x === "desc" ? "descending" : void 0,
      className: I(
        "zen-text-sm zen-flex zen-items-center zen-transition-colors zen-relative",
        a ? "zen-font-semibold zen-text-zen-primary-soft-fg" : "zen-font-medium zen-text-zen-muted-fg",
        f && "hover:zen-bg-zen-muted",
        "data-[active=true]:zen-bg-zen-primary-soft data-[active=true]:zen-text-zen-primary-soft-fg",
        Ze(n.column.columnDef.meta)
      ),
      style: {
        minWidth: 0,
        transform: Yn.Transform.toString(u),
        transition: o,
        opacity: d ? 0.6 : 1,
        cursor: "grab",
        ...s ?? {},
        ...s ? { zIndex: 2 } : {}
      },
      children: /* @__PURE__ */ e(
        lt,
        {
          header: n,
          enableColumnResizing: c
        }
      )
    }
  );
}
function vr({
  table: n,
  enableRowSelection: s,
  pageSizeOptions: c,
  manual: a,
  menus: i
}) {
  const l = F(), { pageIndex: g, pageSize: u } = n.getState().pagination, o = n.getPageCount(), d = n.getSelectedRowModel().rows.length, f = n.getFilteredRowModel().rows.length, x = m.useId();
  return /* @__PURE__ */ b("div", { className: "zen-flex zen-items-center zen-justify-between zen-gap-3 zen-text-sm", children: [
    /* @__PURE__ */ e("div", { className: "zen-text-zen-muted-fg", children: s ? /* @__PURE__ */ e(ae, { children: l.t("dataTable.selectedOf", { selected: d, total: f }) }) : /* @__PURE__ */ e(ae, { children: l.t("dataTable.pageOf", { page: g + 1, pages: Math.max(o, 1) }) }) }),
    /* @__PURE__ */ b("div", { className: "zen-flex zen-items-center zen-gap-3", children: [
      i,
      !a && /* @__PURE__ */ b("div", { className: "zen-flex zen-items-center zen-gap-2", children: [
        /* @__PURE__ */ e("span", { id: x, className: "zen-text-zen-muted-fg", children: l.t("dataTable.rowsPerPage") }),
        /* @__PURE__ */ e("div", { style: { width: 88 }, children: /* @__PURE__ */ b(
          wo,
          {
            value: String(u),
            onValueChange: (p) => n.setPageSize(Number(p)),
            children: [
              /* @__PURE__ */ e(So, { "aria-labelledby": x, children: /* @__PURE__ */ e(Co, {}) }),
              /* @__PURE__ */ e(ko, { children: c.map((p) => /* @__PURE__ */ e(Io, { value: String(p), children: p }, p)) })
            ]
          }
        ) })
      ] }),
      /* @__PURE__ */ b("div", { className: "zen-flex zen-items-center zen-gap-1", children: [
        /* @__PURE__ */ e(
          _,
          {
            variant: "outline",
            color: "neutral",
            size: "sm",
            disabled: !n.getCanPreviousPage(),
            onClick: () => n.setPageIndex(0),
            "aria-label": l.t("dataTable.firstPage"),
            children: "«"
          }
        ),
        /* @__PURE__ */ e(
          _,
          {
            variant: "outline",
            color: "neutral",
            size: "sm",
            disabled: !n.getCanPreviousPage(),
            onClick: () => n.previousPage(),
            "aria-label": l.t("dataTable.previousPage"),
            children: "‹"
          }
        ),
        /* @__PURE__ */ e(
          _,
          {
            variant: "outline",
            color: "neutral",
            size: "sm",
            disabled: !n.getCanNextPage(),
            onClick: () => n.nextPage(),
            "aria-label": l.t("dataTable.nextPage"),
            children: "›"
          }
        ),
        /* @__PURE__ */ e(
          _,
          {
            variant: "outline",
            color: "neutral",
            size: "sm",
            disabled: !n.getCanNextPage(),
            onClick: () => n.setPageIndex(n.getPageCount() - 1),
            "aria-label": l.t("dataTable.lastPage"),
            children: "»"
          }
        )
      ] })
    ] })
  ] });
}
export {
  Kr as DataTable,
  Jr as Table,
  Xr as TableBody,
  Do as TableCell,
  Xe as TableHead,
  To as TableHeader,
  Ke as TableRow
};
//# sourceMappingURL=index105.js.map

import { parseNumber as L } from "./index206.js";
import { makeDate as b, orderForLocale as S } from "./index211.js";
function D(o) {
  const c = new Set(o), s = /* @__PURE__ */ new Set();
  return o.map((t) => {
    if (!s.has(t))
      return s.add(t), t;
    let e = 2;
    for (; c.has(`${t}#${e}`) || s.has(`${t}#${e}`); ) e++;
    const n = `${t}#${e}`;
    return s.add(n), n;
  });
}
const E = "new:";
function R(o) {
  return E + o;
}
function q(o) {
  return o.startsWith(E);
}
const v = [",", ";", "	", "|"];
function T(o, c = {}) {
  const s = o.replace(/^﻿/, ""), t = c.delimiter ?? F(s), e = [];
  let n = [], i = "", l = !1, r = 0;
  const u = () => {
    n.push(i), i = "", n.length === 1 && n[0] === "" || e.push(n), n = [];
  };
  for (; r < s.length; ) {
    const a = s[r];
    if (l) {
      if (a === '"') {
        if (s[r + 1] === '"') {
          i += '"', r += 2;
          continue;
        }
        l = !1;
      } else i += a;
      r++;
      continue;
    }
    a === '"' && i === "" ? l = !0 : a === t ? (n.push(i), i = "") : a === "\r" ? (u(), s[r + 1] === `
` && r++) : a === `
` ? u() : i += a, r++;
  }
  return (i !== "" || n.length) && u(), e;
}
function F(o) {
  const c = o.replace(/^﻿/, "").split(/\r?\n/).filter((e) => e.trim()).slice(0, 10);
  let s = ",", t = 1;
  for (const e of v) {
    const n = c.map((l) => N(l, e));
    n.length > 0 && n.every((l) => l === n[0]) && n[0] > t && (s = e, t = n[0]);
  }
  return s;
}
function N(o, c) {
  let s = 1, t = !1;
  for (const e of o)
    e === '"' ? t = !t : e === c && !t && s++;
  return s;
}
const $ = (o) => o.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
function C(o, c) {
  const s = /* @__PURE__ */ new Set(), t = {}, e = D(o);
  for (const [n, i] of o.entries()) {
    const l = $(i);
    if (!l) continue;
    const r = c.find(
      (u) => !s.has(u.id) && [u.id, u.label, ...u.aliases ?? []].some((a) => $(a) === l)
    );
    r && (t[e[n]] = r.id, s.add(r.id));
  }
  return t;
}
function x(o, c) {
  const s = o.trim(), t = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(s);
  if (t) return b(+t[1], +t[2], +t[3]);
  const e = s.split(/[/.\-]/);
  if (e.length !== 3 || e.some((u) => !/^\d{1,4}$/.test(u))) return null;
  const n = S(c), [i, l, r] = n === "ymd" ? e : n === "mdy" ? [e[2], e[0], e[1]] : [e[2], e[1], e[0]];
  return i.length !== 4 ? null : b(+i, +l, +r);
}
function z(o, c, s, t = {}) {
  const [e = [], ...n] = s, i = D(e), l = Object.values(o).filter((d) => !q(d)), r = c.filter((d) => d.required && !l.includes(d.id)).map((d) => d.id), u = [...new Set(l.filter((d, m) => l.indexOf(d) !== m))], a = [], g = /* @__PURE__ */ new Set();
  return n.forEach((d, m) => {
    i.forEach((w, y) => {
      const f = c.find((k) => k.id === o[w]);
      if (!f) return;
      const h = (d[y] ?? "").trim();
      let p = null;
      h === "" ? p = f.required ? "required" : null : f.type === "number" && typeof L(h, { locale: t.locale }) != "number" ? p = "number" : f.type === "date" && !x(h, t.locale) && (p = "date"), p && (a.push({ row: m + 1, column: w, index: y, field: f.id, kind: p, value: h }), g.add(m));
    });
  }), {
    missing: r,
    duplicates: u,
    cellErrors: a,
    validRows: n.length - g.size,
    totalRows: n.length,
    ok: r.length === 0 && u.length === 0 && a.length === 0
  };
}
export {
  C as autoMap,
  D as columnKeys,
  F as detectDelimiter,
  q as isNewFieldTarget,
  R as newFieldTarget,
  T as parseDelimited,
  x as parseImportDate,
  z as validateMapping
};
//# sourceMappingURL=index153.js.map

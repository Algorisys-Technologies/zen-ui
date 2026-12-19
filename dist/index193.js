import { jsxs as g, jsx as l } from "react/jsx-runtime";
import * as s from "react";
import * as A from "react-dom";
import { useLocale as H } from "./index90.js";
import { cn as U } from "./index204.js";
const _ = async (e) => {
  let n;
  try {
    n = await import("katex");
  } catch {
    return e;
  }
  const i = (a, r) => {
    try {
      return (n.default ?? n).renderToString(a, {
        displayMode: r,
        throwOnError: !1
      });
    } catch {
      return r ? `$$${a}$$` : `$${a}$`;
    }
  };
  return e.replace(/\$\$([^$]+)\$\$/g, (a, r) => i(r, !0)).replace(/\$([^$\n]+)\$/g, (a, r) => i(r, !1));
}, w = (e, n) => ({
  success: !n,
  time: "",
  data: {
    files: e,
    isImages: e.map(() => !0),
    baseurl: "",
    messages: n ? [n] : []
  }
}), B = ({
  value: e = "",
  onChange: n,
  placeholder: i,
  config: a,
  onImageUpload: r,
  math: p,
  className: E
}) => {
  const b = H(), [u, m] = s.useState("loading"), x = s.useRef(null), h = s.useRef(null), z = s.useRef(null), d = s.useRef({ value: e, onChange: n, onImageUpload: r, placeholder: i, config: a });
  d.current = { value: e, onChange: n, onImageUpload: r, placeholder: i, config: a };
  const y = !!r;
  s.useEffect(() => {
    let t = !1;
    return (async () => {
      let o;
      try {
        o = await import("jodit"), await import("jodit/esm/plugins/all.js");
      } catch {
        t || m("fallback");
        return;
      }
      if (t) return;
      const $ = o?.Jodit ?? o?.default?.Jodit, R = x.current;
      if (!R || typeof $?.make != "function") {
        m("fallback");
        return;
      }
      const { placeholder: M, config: N } = d.current, S = {
        readonly: !1,
        placeholder: M ?? "",
        /*
         * Jodit inlines a dropped or pasted image as base64 unless told
         * otherwise. That silently multiplies the stored HTML by the size of
         * every image, and the bill arrives later as a slow list page. With a
         * handler, the file goes wherever the caller sends it and only the URL
         * is embedded.
         *
         * `customUploadFunction` is Jodit's hook for replacing the transport:
         * it is handed the FormData Jodit built and answers in Jodit's
         * upload-response shape, so Jodit's own success handler inserts the
         * `<img>`. `url` must be non-empty or Jodit never binds drop/paste to
         * the uploader; it is never requested, because the custom function
         * replaces the request. Same as the Solid binding.
         */
        uploader: y ? {
          insertImageAsBase64URI: !1,
          url: "onImageUpload",
          customUploadFunction: async (I) => {
            const L = Array.from(I.values()).filter(
              (c) => typeof File < "u" && c instanceof File
            ), v = [];
            try {
              for (const c of L) {
                const k = await d.current.onImageUpload?.(c);
                k && v.push(k);
              }
            } catch (c) {
              return w([], c instanceof Error ? c.message : String(c));
            }
            return w(v);
          }
        } : { insertImageAsBase64URI: !0 },
        // Jodit's beforeInitHook fetches `<basePath>config.js` when
        // loadExternalConfig is on (its default): a guaranteed 404 per mount
        // for a file zen-ui does not ship. A caller who DOES host one can turn
        // it back on through `config`, since theirs is spread after this.
        loadExternalConfig: !1,
        ...N
      };
      A.flushSync(() => m("jodit"));
      let f;
      try {
        f = $.make(R, S);
      } catch {
        m("fallback");
        return;
      }
      z.current = f, f.value = d.current.value, f.events.on("blur", () => d.current.onChange?.(f.value));
    })(), () => {
      t = !0, z.current?.destruct?.(), z.current = null;
    };
  }, [y]), s.useEffect(() => {
    const t = z.current;
    t && t.value !== e && (t.value = e);
    const o = h.current;
    o && o.innerHTML !== e && (o.innerHTML = e);
  }, [e, u]);
  const [T, j] = s.useState("");
  return s.useEffect(() => {
    if (!p) return;
    let t = !1;
    return _(e).then((o) => {
      t || j(o);
    }), () => {
      t = !0;
    };
  }, [p, e]), /* @__PURE__ */ g("div", { className: E, children: [
    u === "fallback" ? /* @__PURE__ */ g(
      "div",
      {
        className: "zen-mb-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-px-3 zen-py-2 zen-text-xs zen-text-zen-muted-fg",
        role: "status",
        children: [
          "Rich-text toolbar unavailable — run ",
          /* @__PURE__ */ l("code", { children: "npm install jodit" }),
          " and import",
          " ",
          /* @__PURE__ */ l("code", { children: "jodit/es2021/jodit.min.css" }),
          ". Editing still works below as plain text."
        ]
      }
    ) : null,
    u === "loading" ? /* @__PURE__ */ l("div", { className: "zen-text-sm zen-text-zen-muted-fg", children: b.t("richText.loadingEditor") }) : null,
    /* @__PURE__ */ l("div", { style: { display: u === "jodit" ? void 0 : "none" }, children: /* @__PURE__ */ l("div", { ref: x }) }),
    u === "fallback" ? /* @__PURE__ */ l(
      "div",
      {
        ref: h,
        contentEditable: !0,
        suppressContentEditableWarning: !0,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": i,
        "data-placeholder": i,
        className: U(
          "zen-min-h-32 zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-3 zen-text-sm zen-text-zen-foreground",
          "focus:zen-outline-none focus:zen-ring-2 focus:zen-ring-zen-ring focus:zen-ring-offset-2",
          "empty:before:zen-text-zen-muted-fg empty:before:zen-content-[attr(data-placeholder)]"
        ),
        onBlur: (t) => n?.(t.currentTarget.innerHTML)
      }
    ) : null,
    p ? /* @__PURE__ */ g("figure", { className: "zen-mt-2 zen-m-0 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-p-3", children: [
      /* @__PURE__ */ l("figcaption", { className: "zen-mb-1 zen-text-xs zen-font-medium zen-text-zen-muted-fg", children: b.t("richText.preview") }),
      /* @__PURE__ */ l(
        "div",
        {
          className: "zen-text-sm zen-text-zen-foreground",
          dangerouslySetInnerHTML: { __html: T }
        }
      )
    ] }) : null
  ] });
};
B.displayName = "RichText";
export {
  B as RichText,
  _ as renderMath
};
//# sourceMappingURL=index193.js.map

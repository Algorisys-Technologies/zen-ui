/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react";
import * as ReactDOM from "react-dom";
import { cn } from "../../lib/cn";
import { useLocale } from "../locale/locale";

/**
 * RichText — WYSIWYG editor wrapping `jodit` (an OPTIONAL peer dependency,
 * MIT). Lazy-loaded so it never weighs on consumers who don't edit rich text.
 * Install `jodit` to use it, and import its CSS once in your app:
 * `import "jodit/es2021/jodit.min.css"`.
 *
 *   <RichText value={html} onChange={setHtml} placeholder="Write…" />
 *
 * `onChange` fires on blur (Jodit's recommended commit point — its
 * per-keystroke event is noisy and can fight controlled state).
 *
 * Jodit is plain JS, so this drives it directly from a ref, as the Solid and
 * vanilla bindings do; there is no wrapper package. (Until 14.0.0 this wrapped
 * `jodit-pro-react`, Jodit's commercial edition.) If Jodit is absent, the
 * import failure is caught and this degrades to a plain contentEditable
 * surface — same props, no toolbar — with a hint naming the package to install.
 */

export interface RichTextProps {
  value?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  /** raw Jodit config, merged over the defaults */
  config?: Record<string, any>;
  /**
   * Handle an inserted image and return the URL to embed.
   *
   * Without it, Jodit inlines the file as a base64 data URI — which works,
   * and quietly puts a two-megabyte string inside the HTML you then store in a
   * database and send back on every read. Supply this and the editor embeds a
   * URL instead; uploading is yours, for the same reason UploadCollection does
   * not own its transport.
   */
  onImageUpload?: (file: File) => Promise<string>;
  /**
   * Render `$…$` and `$$…$$` as maths, using KaTeX.
   *
   * `katex` is an OPTIONAL peer dependency, loaded only when this is on, so an
   * app with no equations never downloads it. Rendering happens on the OUTPUT
   * (see `renderMath`) rather than inside the editor: the author writes and
   * edits the TeX source, which is the only form that survives a round trip
   * through storage. Import KaTeX's stylesheet once in your app
   * (`import "katex/dist/katex.min.css"`) or the rendered maths is unstyled.
   */
  math?: boolean;
  className?: string;
}

/**
 * Render `$…$` and `$$…$$` in an HTML string as maths.
 *
 * Separate from the editor and exported, because the same string has to render
 * the same way in the three places it appears: the editor's preview, the
 * candidate's question, and the printed report. A component that rendered maths
 * only inside itself would leave the other two showing raw TeX.
 *
 * Returns the input unchanged if `katex` is not installed — an equation that
 * shows as `$x^2$` is legible; a thrown error is not.
 */
export const renderMath = async (html: string): Promise<string> => {
  let katex: any;
  try {
    katex = await import("katex");
  } catch {
    return html;
  }
  const render = (tex: string, display: boolean) => {
    try {
      return (katex.default ?? katex).renderToString(tex, {
        displayMode: display,
        throwOnError: false,
      });
    } catch {
      /* A malformed equation renders as its source rather than taking the
         surrounding document with it. */
      return display ? `$$${tex}$$` : `$${tex}$`;
    }
  };
  return html
    .replace(/\$\$([^$]+)\$\$/g, (_m, tex: string) => render(tex, true))
    .replace(/\$([^$\n]+)\$/g, (_m, tex: string) => render(tex, false));
};

/** Jodit's upload-response shape, which its own success handler consumes. */
const uploadAnswer = (urls: string[], error?: string) => ({
  success: !error,
  time: "",
  data: {
    files: urls,
    isImages: urls.map(() => true),
    baseurl: "",
    messages: error ? [error] : [],
  },
});

export const RichText = ({
  value = "",
  onChange,
  placeholder,
  config,
  onImageUpload,
  math,
  className,
}: RichTextProps) => {
  const loc = useLocale();
  const [status, setStatus] = React.useState<"loading" | "jodit" | "fallback">("loading");
  const mountRef = React.useRef<HTMLDivElement>(null);
  const fallbackRef = React.useRef<HTMLDivElement>(null);
  const editorRef = React.useRef<any>(null);

  /* Read through refs at fire time, so a parent passing inline handlers never
     rebuilds the editor (Jodit reads its config once, at construction). */
  const latest = React.useRef({ value, onChange, onImageUpload, placeholder, config });
  latest.current = { value, onChange, onImageUpload, placeholder, config };
  /* Only WHETHER there is a handler shapes the config. */
  const hasUpload = !!onImageUpload;

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      let mod: any;
      try {
        mod = await import("jodit");
        /* The bare entry registers only 22 of Jodit's 68 plugins: no paste,
           clipboard, source, fullsize, justify, indent, search… Without
           `paste`, a pasted image never reaches onImageUpload and falls
           through to the browser's own base64 insert. Same as Solid. */
        await import("jodit/esm/plugins/all.js");
      } catch {
        // Optional dep missing — degrade instead of throwing past the caller.
        if (!cancelled) setStatus("fallback");
        return;
      }
      if (cancelled) return;
      const Jodit = mod?.Jodit ?? mod?.default?.Jodit;
      const mount = mountRef.current;
      if (!mount || typeof Jodit?.make !== "function") {
        setStatus("fallback");
        return;
      }
      const { placeholder: ph, config: cfg } = latest.current;
      const editorConfig = {
        readonly: false,
        placeholder: ph ?? "",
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
        uploader: hasUpload
          ? {
              insertImageAsBase64URI: false,
              url: "onImageUpload",
              customUploadFunction: async (request: FormData) => {
                const files = Array.from(request.values()).filter(
                  (v): v is File => typeof File !== "undefined" && v instanceof File,
                );
                const urls: string[] = [];
                try {
                  for (const file of files) {
                    // Read at call time, so a replaced handler is the one used.
                    const url = await latest.current.onImageUpload?.(file);
                    if (url) urls.push(url);
                  }
                } catch (e) {
                  /* Jodit shows `messages` through its own error toast; a
                     rejected promise here would surface as an unhandled
                     rejection instead. */
                  return uploadAnswer([], e instanceof Error ? e.message : String(e));
                }
                return uploadAnswer(urls);
              },
            }
          : { insertImageAsBase64URI: true },
        // Jodit's beforeInitHook fetches `<basePath>config.js` when
        // loadExternalConfig is on (its default): a guaranteed 404 per mount
        // for a file zen-ui does not ship. A caller who DOES host one can turn
        // it back on through `config`, since theirs is spread after this.
        loadExternalConfig: false,
        ...cfg,
      };
      /* Reveal the mount BEFORE Jodit.make. Jodit sizes its toolbar from the
         container's width when it is made: made while hidden, it measures 0px,
         builds its narrow-screen button set and never rebuilds it (measured in
         Solid). flushSync commits the reveal before make() reads the width. */
      ReactDOM.flushSync(() => setStatus("jodit"));
      let editor: any;
      try {
        editor = Jodit.make(mount, editorConfig);
      } catch {
        setStatus("fallback");
        return;
      }
      editorRef.current = editor;
      editor.value = latest.current.value;
      editor.events.on("blur", () => latest.current.onChange?.(editor.value));
    })();
    return () => {
      cancelled = true;
      editorRef.current?.destruct?.();
      editorRef.current = null;
    };
    // Jodit reads config at construction; rebuilding on every change would
    // blow away the editor's state. Only gaining or losing an upload handler
    // rebuilds it, since that changes how drop and paste are bound.
  }, [hasUpload]);

  // Controlled-value sync. Only push when the value genuinely differs, or every
  // change round-trips through the editor and the caret jumps to the end.
  React.useEffect(() => {
    const editor = editorRef.current;
    if (editor && editor.value !== value) editor.value = value;
    const fallback = fallbackRef.current;
    if (fallback && fallback.innerHTML !== value) fallback.innerHTML = value;
  }, [value, status]);

  /*
   * The editor holds TeX SOURCE — `$x^2$` — because that is the only form that
   * survives a round trip through storage and back into an editor. The rendered
   * form goes in a preview beneath it, so an author can see what they wrote
   * without the editor mangling KaTeX's markup on the next keystroke.
   */
  const [preview, setPreview] = React.useState("");
  React.useEffect(() => {
    if (!math) return;
    let cancelled = false;
    void renderMath(value).then((html) => {
      if (!cancelled) setPreview(html);
    });
    return () => {
      cancelled = true;
    };
  }, [math, value]);

  return (
    <div className={className}>
      {status === "fallback" ? (
        <div
          className="zen-mb-2 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-px-3 zen-py-2 zen-text-xs zen-text-zen-muted-fg"
          role="status"
        >
          {/* i18n-ignore-next-line (a developer notice: install instructions) */}
          Rich-text toolbar unavailable — run <code>npm install jodit</code> and import{" "}
          <code>jodit/es2021/jodit.min.css</code>. Editing still works below as plain text.
        </div>
      ) : null}

      {status === "loading" ? (
        <div className="zen-text-sm zen-text-zen-muted-fg">{loc.t("richText.loadingEditor")}</div>
      ) : null}

      {/*
        Two nodes on purpose. Jodit takes ownership of the inner div and
        replaces what is inside it; React must never reconcile that subtree, so
        the inner div has no children and visibility is toggled on the outer
        wrapper. The inner node must exist when the mount effect runs.
      */}
      <div style={{ display: status === "jodit" ? undefined : "none" }}>
        <div ref={mountRef} />
      </div>

      {status === "fallback" ? (
        <div
          ref={fallbackRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={placeholder}
          data-placeholder={placeholder}
          className={cn(
            "zen-min-h-32 zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-3 zen-text-sm zen-text-zen-foreground",
            "focus:zen-outline-none focus:zen-ring-2 focus:zen-ring-zen-ring focus:zen-ring-offset-2",
            "empty:before:zen-text-zen-muted-fg empty:before:zen-content-[attr(data-placeholder)]",
          )}
          onBlur={(e) => onChange?.(e.currentTarget.innerHTML)}
        />
      ) : null}

      {math ? (
        <figure className="zen-mt-2 zen-m-0 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-p-3">
          <figcaption className="zen-mb-1 zen-text-xs zen-font-medium zen-text-zen-muted-fg">
            {loc.t("richText.preview")}
          </figcaption>
          {/* The HTML is the author's own, already in the editor above; KaTeX
              output is markup by definition. Sanitise upstream if the author is
              not trusted. */}
          <div
            className="zen-text-sm zen-text-zen-foreground"
            dangerouslySetInnerHTML={{ __html: preview }}
          />
        </figure>
      ) : null}
    </div>
  );
};
RichText.displayName = "RichText";

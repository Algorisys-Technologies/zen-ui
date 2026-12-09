/**
 * An allow-list HTML sanitiser for rich text — what goes into and comes out of
 * an editor, and what a pasted clipboard is cut down to.
 *
 *   sanitizeHtml('<p onclick="x()">Hi <script>evil()</script></p>')  // '<p>Hi </p>'
 *   sanitizeHtml(clipboardHtml, { paste: true })                    // Word / Docs cruft removed
 *
 * Pure string work, no DOM: it runs in a check script, in a server render and
 * in a worker alike. It does not try to be a browser's parser. It tokenises
 * tags, attributes and text, keeps the elements and attributes on its list,
 * re-escapes every text run and attribute value it emits, balances what it
 * opens, and drops everything else. Output only ever contains elements from
 * the list with double-quoted, escaped attributes, and no comments, raw-text
 * elements or processing instructions — so there is nothing for a browser to
 * re-parse into a different tree (the mutation-XSS family).
 *
 * Elements not on the list are UNWRAPPED (their text kept: a `<span>` or a
 * `<font>` from a paste loses its styling, not its words), except the ones
 * whose content is not text a reader meant (`<script>`, `<style>`, `<svg>`, …),
 * which go with their content.
 *
 * Written for zen-ui's RichText; no third-party code.
 */

export interface SanitizeOptions {
  /**
   * Clean a clipboard: Word's `<o:p>` and `<![if !supportLists]>` bullets,
   * Google Docs' `<b style="font-weight:normal">` wrapper, and inline styles
   * that mean bold / italic / underline / strike / super / sub turned into the
   * elements that say so. `<b>` / `<i>` / `<strike>` become `<strong>` / `<em>`
   * / `<s>`, which is what the editor itself writes.
   */
  paste?: boolean;
}

/** Elements kept, with the attributes each may carry (besides the global ones). */
const ALLOWED: Record<string, readonly string[]> = {
  p: [], div: [], br: [], hr: [],
  h1: [], h2: [], h3: [], h4: [], h5: [], h6: [],
  blockquote: [], pre: [],
  ul: [], ol: ["start", "type"], li: [],
  strong: [], b: [], em: [], i: [], u: [], s: [], strike: [], del: [], ins: [],
  sub: [], sup: [], code: [], mark: [], small: [], kbd: [],
  a: ["href", "title", "target", "rel"],
  img: ["src", "alt", "title", "width", "height"],
  table: [], thead: [], tbody: [], tfoot: [], tr: [], caption: [],
  th: ["colspan", "rowspan", "scope"], td: ["colspan", "rowspan"],
  figure: [], figcaption: [],
};

/** Attributes any kept element may carry. `style` is filtered to text-align. */
const GLOBAL_ATTRS: readonly string[] = ["dir", "style"];

const VOID: Record<string, true> = { br: true, hr: true, img: true, wbr: true, col: true, area: true, base: true, input: true, link: true, meta: true, source: true, track: true, embed: true, param: true };

/** Dropped WITH their content: what is inside is not text a reader wrote. */
const DROP_CONTENT: Record<string, true> = {
  script: true, style: true, template: true, iframe: true, object: true, embed: true, noscript: true,
  noembed: true, noframes: true, textarea: true, select: true, title: true, head: true, svg: true,
  math: true, xmp: true, plaintext: true, frameset: true, frame: true, applet: true, button: true,
};

/** Elements whose content the HTML parser reads as raw text, up to the matching end tag. */
const RAW_TEXT: Record<string, true> = {
  script: true, style: true, textarea: true, title: true, xmp: true, iframe: true, noembed: true,
  noframes: true, noscript: true, plaintext: true,
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", colon: ":", tab: "\t", newline: "\n",
};

type Token =
  | { kind: "text"; text: string }
  | { kind: "start"; name: string; attrs: [string, string][]; selfClosing: boolean }
  | { kind: "end"; name: string };

/** Decode character references (numeric, and the few named ones an attack or a URL needs). */
export function decodeEntities(s: string): string {
  return s.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);?/g, (m, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return "�";
      return String.fromCodePoint(code);
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named !== undefined && (m.endsWith(";") || body.length <= 4) ? named : m;
  });
}

const escapeAttr = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Text keeps the character references it already has; a bare `&`, `<` or `>` is escaped. */
const escapeText = (s: string): string =>
  s
    .replace(/&(?!(?:#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/** Split HTML into tags and text. Comments, doctypes, CDATA and `<?…?>` are dropped. */
function tokenize(html: string, paste: boolean): Token[] {
  const out: Token[] = [];
  let i = 0;
  let text = "";
  const flush = () => {
    if (text) out.push({ kind: "text", text });
    text = "";
  };
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      text += html.slice(i);
      break;
    }
    text += html.slice(i, lt);
    i = lt;
    // Word's downlevel-revealed conditional: <![if !supportLists]>·<![endif]> is a
    // hand-drawn bullet, not text.
    if (paste && /^<!\[if\s+!supportLists\]>/i.test(html.slice(i, i + 30))) {
      const end = html.indexOf("<![endif]>", i);
      i = end === -1 ? n : end + "<![endif]>".length;
      continue;
    }
    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end === -1 ? n : end + 3;
      continue;
    }
    if (html.startsWith("<![CDATA[", i)) {
      const end = html.indexOf("]]>", i);
      i = end === -1 ? n : end + 3;
      continue;
    }
    if (html[i + 1] === "!" || html[i + 1] === "?") {
      const end = html.indexOf(">", i);
      i = end === -1 ? n : end + 1;
      continue;
    }
    const isEnd = html[i + 1] === "/";
    const nameMatch = /^[a-zA-Z][a-zA-Z0-9:_-]*/.exec(html.slice(i + (isEnd ? 2 : 1), i + (isEnd ? 2 : 1) + 64));
    if (!nameMatch) {
      // "a < b" is text, as a browser reads it.
      text += "<";
      i++;
      continue;
    }
    const name = nameMatch[0].toLowerCase();
    let j = i + (isEnd ? 2 : 1) + nameMatch[0].length;
    const attrs: [string, string][] = [];
    let selfClosing = false;
    // Attributes, as the HTML tokenizer reads them.
    while (j < n) {
      while (j < n && /[\s/]/.test(html[j]!)) {
        if (html[j] === "/" && html[j + 1] === ">") selfClosing = true;
        j++;
      }
      if (j >= n || html[j] === ">") break;
      const an = /^[^\s/>=]+/.exec(html.slice(j));
      if (!an) {
        j++;
        continue;
      }
      j += an[0].length;
      let value = "";
      let k = j;
      while (k < n && /\s/.test(html[k]!)) k++;
      if (html[k] === "=") {
        k++;
        while (k < n && /\s/.test(html[k]!)) k++;
        const q = html[k];
        if (q === '"' || q === "'") {
          const close = html.indexOf(q, k + 1);
          value = html.slice(k + 1, close === -1 ? n : close);
          j = close === -1 ? n : close + 1;
        } else {
          const raw = /^[^\s>]*/.exec(html.slice(k))![0];
          value = raw;
          j = k + raw.length;
        }
      }
      attrs.push([an[0].toLowerCase(), decodeEntities(value)]);
    }
    i = j < n ? j + 1 : n;
    flush();
    if (isEnd) {
      out.push({ kind: "end", name });
      continue;
    }
    out.push({ kind: "start", name, attrs, selfClosing });
    if (RAW_TEXT[name]) {
      // Skip to the matching end tag: the content is not markup.
      const close = html.toLowerCase().indexOf(`</${name}`, i);
      const contentEnd = close === -1 ? n : close;
      if (!DROP_CONTENT[name]) text += html.slice(i, contentEnd);
      i = contentEnd;
    }
  }
  flush();
  return out;
}

/** The URL schemes a link may use. No scheme at all (relative, `#frag`) is fine. */
const HREF_SCHEMES: Record<string, true> = { http: true, https: true, mailto: true, tel: true };
const SRC_SCHEMES: Record<string, true> = { http: true, https: true, blob: true };

/**
 * Whether a URL may be written into `href` (`kind: "href"`) or an image's `src`.
 * Browsers ignore tabs, newlines and leading control characters inside a scheme
 * (`java\tscript:`), so those are stripped before it is read. Images may also be
 * inline raster `data:` URIs (what an editor writes with no upload handler);
 * never `data:image/svg+xml`, which can carry script.
 */
export function isSafeUrl(url: string, kind: "href" | "src"): boolean {
  const u = decodeEntities(url).replace(/[\u0000- \u007f-\u009f]/g, "").toLowerCase();
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(u);
  if (!scheme) return true;
  if (kind === "href") return !!HREF_SCHEMES[scheme[1]!];
  if (SRC_SCHEMES[scheme[1]!]) return true;
  return /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp);base64,[a-z0-9+/=\s]*$/.test(u);
}

const ALIGN = /^(?:left|right|center|justify|start|end)$/;

/** Keep only `text-align` from a style attribute: alignment is content, colours are not. */
function filterStyle(style: string): string {
  for (const decl of style.split(";")) {
    const [prop, ...rest] = decl.split(":");
    const value = rest.join(":").trim().toLowerCase();
    if (prop?.trim().toLowerCase() === "text-align" && ALIGN.test(value)) return `text-align: ${value}`;
  }
  return "";
}

/** What a pasted inline style MEANS, as the elements that say it. */
function styleMarks(style: string): string[] {
  const s = style.toLowerCase().replace(/\s+/g, "");
  const marks: string[] = [];
  const weight = /font-weight:(\w+)/.exec(s)?.[1];
  if (weight && (weight === "bold" || weight === "bolder" || Number(weight) >= 600)) marks.push("strong");
  if (/font-style:italic|font-style:oblique/.test(s)) marks.push("em");
  if (/text-decoration(?:-line)?:[^;]*underline/.test(s)) marks.push("u");
  if (/text-decoration(?:-line)?:[^;]*line-through/.test(s)) marks.push("s");
  const va = /vertical-align:(\w+)/.exec(s)?.[1];
  if (va === "super") marks.push("sup");
  else if (va === "sub") marks.push("sub");
  return marks;
}

const PASTE_RENAME: Record<string, string> = { b: "strong", i: "em", strike: "s" };

/**
 * Sanitise an HTML fragment against the rich-text allow-list. Always returns
 * well-formed HTML: every element it opens it closes, in order.
 */
export function sanitizeHtml(html: string, options: SanitizeOptions = {}): string {
  const paste = !!options.paste;
  let source = html ?? "";
  if (paste) {
    // The clipboard's HTML is a whole document around the copied fragment.
    const start = source.indexOf("<!--StartFragment-->");
    const end = source.indexOf("<!--EndFragment-->");
    if (start !== -1 && end > start) source = source.slice(start + "<!--StartFragment-->".length, end);
    else {
      const body = /<body[^>]*>([\s\S]*?)(?:<\/body>|$)/i.exec(source);
      if (body) source = body[1]!;
    }
  }
  const tokens = tokenize(source, paste);
  let out = "";
  /** Open elements: the name written, or "" for a start tag that was unwrapped. */
  const stack: { name: string; emitted: string[] }[] = [];
  let dropDepth = 0;
  let dropName = "";

  const closeTop = () => {
    const top = stack.pop()!;
    for (let k = top.emitted.length - 1; k >= 0; k--) out += `</${top.emitted[k]}>`;
  };

  for (const tok of tokens) {
    if (dropDepth > 0) {
      if (tok.kind === "start" && tok.name === dropName && !tok.selfClosing) dropDepth++;
      else if (tok.kind === "end" && tok.name === dropName) dropDepth--;
      continue;
    }
    if (tok.kind === "text") {
      out += escapeText(tok.text);
      continue;
    }
    if (tok.kind === "end") {
      const name = paste ? PASTE_RENAME[tok.name] ?? tok.name : tok.name;
      // Close up to the matching open element; an end tag with no match is dropped.
      let at = -1;
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k]!.name === tok.name || stack[k]!.name === name) {
          at = k;
          break;
        }
      }
      if (at === -1) continue;
      while (stack.length > at) closeTop();
      continue;
    }
    // A start tag.
    if (DROP_CONTENT[tok.name]) {
      if (!VOID[tok.name] && !tok.selfClosing && !RAW_TEXT[tok.name]) {
        dropDepth = 1;
        dropName = tok.name;
      }
      continue;
    }
    const attrs = new Map(tok.attrs);
    const emitted: string[] = [];
    let name: string | null = ALLOWED[tok.name] ? tok.name : null;
    const style = attrs.get("style") ?? "";
    if (paste) {
      // Google Docs wraps the whole copy in <b style="font-weight:normal">.
      if (tok.name === "b" && /font-weight\s*:\s*(normal|400)/i.test(style)) name = null;
      else if (name && PASTE_RENAME[name]) name = PASTE_RENAME[name]!;
    }
    let open = "";
    if (name) {
      let attrText = "";
      const allowed = ALLOWED[name] ?? ALLOWED[tok.name]!;
      for (const [an, av] of tok.attrs) {
        if (!allowed.includes(an) && !GLOBAL_ATTRS.includes(an)) continue;
        let v = av;
        if (an === "href" && !isSafeUrl(v, "href")) continue;
        if (an === "src" && !isSafeUrl(v, "src")) continue;
        if (an === "style") {
          v = filterStyle(v);
          if (!v) continue;
        }
        if (an === "dir" && !/^(?:ltr|rtl|auto)$/i.test(v)) continue;
        if ((an === "colspan" || an === "rowspan" || an === "start" || an === "width" || an === "height") && !/^\d{1,4}$/.test(v.trim())) continue;
        if (an === "target") {
          if (v !== "_blank") continue;
          attrText += ` target="_blank" rel="noopener noreferrer"`;
          continue;
        }
        if (an === "rel") continue; // written with target, and only then
        attrText += ` ${an}="${escapeAttr(v)}"`;
      }
      if (name === "img" && !/ src="/.test(attrText)) name = null;
      else {
        open += `<${name}${attrText}>`;
        if (!VOID[name]) emitted.push(name);
      }
    }
    // Inline styles that carry meaning, kept as elements (paste only).
    if (paste && style && name !== "strong" && tok.name !== "b") {
      for (const mark of styleMarks(style)) {
        if (mark === name) continue;
        open += `<${mark}>`;
        emitted.push(mark);
      }
    }
    out += open;
    if (VOID[tok.name] || tok.selfClosing && !ALLOWED[tok.name]) {
      // A void element, or a self-closed unknown (<o:p/>): nothing to close.
      for (let k = emitted.length - 1; k >= 0; k--) out += `</${emitted[k]}>`;
      continue;
    }
    if (tok.selfClosing && name && !VOID[name]) {
      // <p/> in HTML is just <p>; but an explicitly self-closed kept element is closed at once.
      for (let k = emitted.length - 1; k >= 0; k--) out += `</${emitted[k]}>`;
      continue;
    }
    stack.push({ name: tok.name, emitted });
  }
  while (stack.length) closeTop();
  return out;
}

/** Clean a clipboard's HTML for the editor — `sanitizeHtml(html, { paste: true })`. */
export function cleanPastedHtml(html: string): string {
  return sanitizeHtml(html, { paste: true });
}

/**
 * Plain text (a `text/plain` paste) as paragraphs: a blank line starts a new
 * paragraph, a single newline is a `<br>`.
 */
export function textToHtml(text: string): string {
  const paras = text.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  return paras
    .map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`)
    .join("");
}

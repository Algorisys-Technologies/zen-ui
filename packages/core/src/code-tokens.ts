/**
 * Syntax tokenizers for CodeEditor — one small scanner per language zen-ui
 * names (CODE_LANGUAGES), no grammar engine and no third-party code.
 *
 *   tokenizeCode('def f():\n    return "x"', "python")
 *   // [{ type: "keyword", text: "def" }, { type: "plain", text: " f" }, …]
 *
 * The contract (scripts/check-code-tokens.ts): the tokens' texts concatenate
 * back to the input EXACTLY, for every language and any input — unterminated
 * strings, stray quotes, binary noise. The editor draws the tokens under a
 * textarea holding the same text, so a token that drops or doubles one
 * character puts every caret after it in the wrong place.
 *
 * Deliberately lexical: keywords, strings, comments, numbers, brackets (with
 * their nesting depth, for bracket-pair colours), and the few constructs that
 * change how the rest reads (HTML tags, CSS properties, JSON keys, YAML keys,
 * Markdown blocks). What a token is coloured is the theme's business. The
 * keyword lists are each language's reserved words (plus Python's built-ins,
 * which editors colour the same way), written from the language references.
 */

/** The languages zen-ui names (React's CODE_LANGUAGES), each with a tokenizer here. */
export const CODE_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "java",
  "csharp",
  "go",
  "rust",
  "elixir",
  "ruby",
  "php",
  "sql",
  "html",
  "css",
  "json",
  "yaml",
  "markdown",
  "shell",
  "plaintext",
] as const;

export type CodeTokenType =
  | "plain"
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "bracket"
  | "delimiter"
  | "tag"
  | "attribute"
  | "property"
  | "variable"
  | "meta"
  | "heading"
  | "emphasis"
  | "link";

export interface CodeToken {
  type: CodeTokenType;
  text: string;
  /** Brackets only: nesting depth, 0 for the outermost pair. */
  depth?: number;
}

interface Spec {
  /** Space-separated reserved words. */
  keywords: string;
  /** More of them, appended (TypeScript's on top of JavaScript's). A separate field rather than `a + b`, so the table stays literal. */
  moreKeywords?: string;
  caseInsensitive?: boolean;
  line?: readonly string[];
  block?: readonly (readonly [string, string])[];
  /** String delimiters, longest first. `raw`: no backslash escapes. `multi`: may span lines. */
  strings: readonly { open: string; close: string; multi?: boolean; raw?: boolean }[];
  /** Identifier-adjacent string prefixes (Python's f"…", C#'s @"…" / $"…"). */
  prefixes?: string;
  /** `$name` (PHP, shell) or `@name` (Ruby) is a variable. */
  sigils?: string;
  /** `@name` is a decorator / annotation / module attribute. */
  decorators?: boolean;
  /** `:atom` (Ruby, Elixir). */
  atoms?: boolean;
  /** `#…` at the start of a line is a preprocessor directive (C#). */
  preprocessor?: boolean;
  /** `'a` lifetimes (Rust): `'` is a char literal only when it closes. */
  lifetimes?: boolean;
}

const JS_KEYWORDS =
  "break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static async await of from as get set undefined NaN Infinity";
const TS_EXTRA =
  " type interface enum implements private protected public readonly abstract declare namespace module keyof infer is unique never unknown any string number boolean symbol bigint object satisfies override accessor asserts out";


/**
 * Every language's scanner settings. Literals only: nothing here runs at import.
 * That includes `a + b` and `...spread`, which a consumer's optimiser keeps
 * (measured with esbuild: both survive tree-shaking) — and with them this whole
 * module, in every app that imports anything from the Angular binding.
 */
const SPECS: Record<string, Spec> = {
  javascript: { keywords: JS_KEYWORDS, line: ["//"], block: [["/*", "*/"]], strings: [{ open: "`", close: "`", multi: true }, { open: '"', close: '"' }, { open: "'", close: "'" }] },
  typescript: { keywords: JS_KEYWORDS, moreKeywords: TS_EXTRA, line: ["//"], block: [["/*", "*/"]], strings: [{ open: "`", close: "`", multi: true }, { open: '"', close: '"' }, { open: "'", close: "'" }], decorators: true },
  python: {
    keywords:
      "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case self cls print len range enumerate zip map filter sorted reversed sum min max abs all any bool int float str list dict set tuple frozenset bytes bytearray object type isinstance issubclass hasattr getattr setattr delattr open input iter next super property staticmethod classmethod repr round divmod pow hash id format chr ord vars dir callable exec eval compile globals locals slice memoryview complex bin hex oct help __name__ __init__ __main__",
    line: ["#"],
    strings: [
      { open: '"""', close: '"""', multi: true },
      { open: "'''", close: "'''", multi: true },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
    ],
    prefixes: "r b f u rb br fr rf R B F U Rb bR RB BR Fr fR FR RF",
    decorators: true,
  },
  java: {
    keywords:
      "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null var record sealed permits yield non-sealed",
    line: ["//"], block: [["/*", "*/"]],
    strings: [{ open: '"""', close: '"""', multi: true }, { open: '"', close: '"' }, { open: "'", close: "'" }],
    decorators: true,
  },
  csharp: {
    keywords:
      "abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while var async await dynamic get set value yield partial where record init nameof when and or not with required global",
    line: ["//"], block: [["/*", "*/"]],
    strings: [{ open: '"""', close: '"""', multi: true }, { open: '"', close: '"' }, { open: "'", close: "'" }],
    prefixes: "@ $ $@ @$",
    preprocessor: true,
  },
  go: {
    keywords:
      "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var true false nil iota bool byte complex64 complex128 error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64 uintptr any append cap close copy delete len make new panic print println recover",
    line: ["//"], block: [["/*", "*/"]],
    strings: [{ open: "`", close: "`", multi: true, raw: true }, { open: '"', close: '"' }, { open: "'", close: "'" }],
  },
  rust: {
    keywords:
      "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while union macro_rules i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Some None Result Ok Err Box",
    line: ["//"], block: [["/*", "*/"]],
    strings: [{ open: '"', close: '"', multi: true }],
    lifetimes: true,
  },
  elixir: {
    keywords:
      "def defp defmodule defmacro defmacrop defstruct defprotocol defimpl defguard defdelegate defexception do end fn case cond if unless else when with for receive try catch rescue after raise quote unquote import alias require use true false nil and or not in",
    line: ["#"],
    strings: [{ open: '"""', close: '"""', multi: true }, { open: "'''", close: "'''", multi: true }, { open: '"', close: '"' }, { open: "'", close: "'" }],
    atoms: true,
    decorators: true,
  },
  ruby: {
    keywords:
      "BEGIN END alias and begin break case class def defined? do else elsif end ensure false for if in module next nil not or redo rescue retry return self super then true undef unless until when while yield require require_relative include extend attr_accessor attr_reader attr_writer private protected public puts lambda proc raise",
    line: ["#"],
    block: [["=begin", "=end"]],
    strings: [{ open: '"', close: '"', multi: true }, { open: "'", close: "'", multi: true }, { open: "`", close: "`" }],
    sigils: "@$",
    atoms: true,
  },
  php: {
    keywords:
      "abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield true false null self parent",
    line: ["//", "#"],
    block: [["/*", "*/"]],
    strings: [{ open: '"', close: '"', multi: true }, { open: "'", close: "'", multi: true }],
    sigils: "$",
  },
  sql: {
    keywords:
      "select from where and or not insert into values update set delete create table drop alter add column index view join inner left right outer full cross on as distinct group by order having limit offset union all exists in between like is null primary key foreign references default unique check constraint case when then else end asc desc with recursive returning true false count sum avg min max coalesce cast int integer varchar text date timestamp boolean begin commit rollback transaction grant revoke truncate",
    caseInsensitive: true,
    line: ["--"],
    block: [["/*", "*/"]],
    strings: [{ open: "'", close: "'", multi: true }, { open: '"', close: '"' }],
  },
  shell: {
    keywords:
      "if then else elif fi case esac for while until do done in function select time return exit break continue local export readonly declare unset source alias echo printf read cd pwd set shift trap eval exec test true false",
    line: ["#"],
    strings: [{ open: '"', close: '"', multi: true }, { open: "'", close: "'", multi: true, raw: true }],
    sigils: "$",
  },
};

const ALIASES: Record<string, string> = {
  js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript",
  ts: "typescript", tsx: "typescript",
  py: "python", python3: "python",
  cs: "csharp", "c#": "csharp",
  golang: "go", rs: "rust", ex: "elixir", exs: "elixir", rb: "ruby",
  sh: "shell", bash: "shell", zsh: "shell", console: "shell",
  htm: "html", xml: "html", svg: "html", vue: "html",
  scss: "css", less: "css",
  yml: "yaml", md: "markdown", text: "plaintext", txt: "plaintext",
  postgres: "sql", mysql: "sql", sqlite: "sql", jsonc: "json",
};

/** A language name as CodeEditor reads it: lower-cased, aliases resolved, unknown → "plaintext". */
export function normalizeLanguage(language: string | undefined): string {
  const l = (language ?? "plaintext").toLowerCase();
  const name = ALIASES[l] ?? l;
  return SPECS[name] || name === "html" || name === "css" || name === "json" || name === "yaml" || name === "markdown" ? name : "plaintext";
}

let keywordCache: Record<string, Set<string>> | undefined;
function keywordsOf(lang: string, spec: Spec): Set<string> {
  keywordCache ??= {};
  return (keywordCache[lang] ??= new Set((spec.keywords + (spec.moreKeywords ?? "")).split(" ").map((k) => (spec.caseInsensitive ? k.toLowerCase() : k))));
}

const OPEN = "([{";
const CLOSE = ")]}";
const IDENT_START = /[A-Za-z_À-￿]/;
const IDENT = /[A-Za-z0-9_À-￿]/;
const NUMBER = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)[a-zA-Z]*/;

class Out {
  readonly tokens: CodeToken[] = [];
  private depth = 0;
  push(type: CodeTokenType, text: string): void {
    if (!text) return;
    const last = this.tokens[this.tokens.length - 1];
    if (last && last.type === type && type !== "bracket") last.text += text;
    else this.tokens.push({ type, text });
  }
  bracket(ch: string): void {
    if (OPEN.includes(ch)) this.tokens.push({ type: "bracket", text: ch, depth: this.depth++ });
    else {
      this.depth = Math.max(0, this.depth - 1);
      this.tokens.push({ type: "bracket", text: ch, depth: this.depth });
    }
  }
}

/** Scan a quoted string starting at `i` (at the opening delimiter). Returns the end index. */
function scanString(code: string, i: number, s: { open: string; close: string; multi?: boolean; raw?: boolean }): number {
  let j = i + s.open.length;
  while (j < code.length) {
    if (code.startsWith(s.close, j)) return j + s.close.length;
    const ch = code[j]!;
    if (ch === "\n" && !s.multi) return j;
    j += ch === "\\" && !s.raw ? 2 : 1;
  }
  return code.length;
}

/** The shared C-family / scripting scanner. */
function scanGeneric(code: string, lang: string, spec: Spec, out: Out, from = 0, to = code.length): void {
  const kw = keywordsOf(lang, spec);
  let i = from;
  const lineStart = (k: number) => k === 0 || code[k - 1] === "\n";
  while (i < to) {
    const ch = code[i]!;
    // Whitespace.
    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < to && /\s/.test(code[j]!)) j++;
      out.push("plain", code.slice(i, j));
      i = j;
      continue;
    }
    // Comments.
    const lc = spec.line?.find((l) => code.startsWith(l, i));
    if (lc && !(lang === "shell" && i > 0 && !/[\s;|&(]/.test(code[i - 1]!))) {
      let j = code.indexOf("\n", i);
      if (j === -1 || j > to) j = to;
      out.push("comment", code.slice(i, j));
      i = j;
      continue;
    }
    const bc = spec.block?.find(([o]) => code.startsWith(o, i) && (o !== "=begin" || lineStart(i)));
    if (bc) {
      const end = code.indexOf(bc[1], i + bc[0].length);
      const j = end === -1 || end + bc[1].length > to ? to : end + bc[1].length;
      out.push("comment", code.slice(i, j));
      i = j;
      continue;
    }
    if (spec.preprocessor && ch === "#" && /^\s*$/.test(code.slice(code.lastIndexOf("\n", i - 1) + 1, i))) {
      let j = code.indexOf("\n", i);
      if (j === -1 || j > to) j = to;
      out.push("meta", code.slice(i, j));
      i = j;
      continue;
    }
    // Rust: 'a is a lifetime unless a quote closes it as a char.
    if (spec.lifetimes && ch === "'") {
      const charLit = /^'(?:\\(?:x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]+\}|.)|[^\\'\n])'/.exec(code.slice(i, Math.min(to, i + 14)));
      if (charLit) {
        out.push("string", charLit[0]);
        i += charLit[0].length;
        continue;
      }
      const life = /^'[A-Za-z_]\w*/.exec(code.slice(i, to));
      if (life) {
        out.push("keyword", life[0]);
        i += life[0].length;
        continue;
      }
    }
    // Strings.
    const st = spec.strings.find((s) => code.startsWith(s.open, i));
    if (st) {
      const j = Math.min(scanString(code, i, st), to);
      out.push("string", code.slice(i, j));
      i = j;
      continue;
    }
    // Numbers.
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(code[i + 1] ?? ""))) {
      const m = NUMBER.exec(code.slice(i, Math.min(to, i + 64)));
      const len = m?.[0].length || 1;
      out.push("number", code.slice(i, i + len));
      i += len;
      continue;
    }
    // Sigils: $var, @ivar, ${…}.
    if (spec.sigils?.includes(ch) && i + 1 < to && /[A-Za-z_0-9{@#?*!$-]/.test(code[i + 1]!)) {
      let j = i + 1;
      if (ch === "@" && code[j] === "@") j++;
      if (code[j] === "{") {
        const end = code.indexOf("}", j);
        j = end === -1 || end >= to ? to : end + 1;
      } else if (/[0-9@#?*!$-]/.test(code[j]!) && lang === "shell") j++;
      else while (j < to && IDENT.test(code[j]!)) j++;
      out.push("variable", code.slice(i, j));
      i = j;
      continue;
    }
    // @decorators, @annotations, Elixir @attributes.
    if (spec.decorators && ch === "@" && IDENT_START.test(code[i + 1] ?? "")) {
      let j = i + 1;
      while (j < to && (IDENT.test(code[j]!) || code[j] === ".")) j++;
      out.push("meta", code.slice(i, j));
      i = j;
      continue;
    }
    // :atoms (not ::, not a ternary's ": x").
    if (spec.atoms && ch === ":" && code[i + 1] !== ":" && (i === 0 || code[i - 1] !== ":") && IDENT_START.test(code[i + 1] ?? "")) {
      let j = i + 1;
      while (j < to && (IDENT.test(code[j]!) || code[j] === "?" || code[j] === "!")) j++;
      out.push("variable", code.slice(i, j));
      i = j;
      continue;
    }
    // Identifiers and keywords (and string prefixes).
    if (IDENT_START.test(ch) || (spec.prefixes && "@$".includes(ch))) {
      let j = i;
      while (j < to && IDENT.test(code[j]!)) j++;
      if (lang === "ruby" && (code[j] === "?" || code[j] === "!")) j++;
      if (spec.prefixes && "@$".includes(ch)) {
        while (j < to && "@$".includes(code[j]!)) j++;
      }
      const word = code.slice(i, j);
      if (spec.prefixes && spec.prefixes.split(" ").includes(word)) {
        const st2 = spec.strings.find((s) => code.startsWith(s.open, j));
        if (st2) {
          const end = Math.min(scanString(code, j, { ...st2, raw: st2.raw || /[rR@]/.test(word) }), to);
          out.push("string", code.slice(i, end));
          i = end;
          continue;
        }
      }
      if (j === i) {
        out.push("delimiter", ch);
        i++;
        continue;
      }
      const key = spec.caseInsensitive ? word.toLowerCase() : word;
      out.push(kw.has(key) ? "keyword" : "plain", word);
      i = j;
      continue;
    }
    if (OPEN.includes(ch) || CLOSE.includes(ch)) {
      out.bracket(ch);
      i++;
      continue;
    }
    out.push("delimiter", ch);
    i++;
  }
}

function scanHtml(code: string, out: Out): void {
  let i = 0;
  const n = code.length;
  while (i < n) {
    if (code.startsWith("<!--", i)) {
      const end = code.indexOf("-->", i + 4);
      const j = end === -1 ? n : end + 3;
      out.push("comment", code.slice(i, j));
      i = j;
      continue;
    }
    if (code[i] === "<" && /[A-Za-z/!?]/.test(code[i + 1] ?? "")) {
      const close = code[i + 1] === "/";
      out.push("delimiter", close ? "</" : "<");
      i += close ? 2 : 1;
      const name = /^[!?]?[A-Za-z][\w:.-]*/.exec(code.slice(i))?.[0] ?? "";
      out.push(name.startsWith("!") || name.startsWith("?") ? "meta" : "tag", name);
      i += name.length;
      // Attributes up to > or />.
      while (i < n && code[i] !== ">" && !code.startsWith("/>", i)) {
        const c = code[i]!;
        if (/\s/.test(c)) {
          let j = i + 1;
          while (j < n && /\s/.test(code[j]!)) j++;
          out.push("plain", code.slice(i, j));
          i = j;
        } else if (c === '"' || c === "'") {
          const end = code.indexOf(c, i + 1);
          const j = end === -1 ? n : end + 1;
          out.push("string", code.slice(i, j));
          i = j;
        } else if (c === "=") {
          out.push("delimiter", "=");
          i++;
        } else if (c === "<") {
          break; // a broken tag: let the outer loop read the next one
        } else {
          let j = i;
          while (j < n && !/[\s=>"'<]/.test(code[j]!) && !code.startsWith("/>", j)) j++;
          out.push("attribute", code.slice(i, j));
          i = j;
        }
      }
      if (code.startsWith("/>", i)) {
        out.push("delimiter", "/>");
        i += 2;
      } else if (code[i] === ">") {
        out.push("delimiter", ">");
        i++;
        // Embedded languages: <script> and <style> bodies.
        const lower = name.toLowerCase();
        if (!close && (lower === "script" || lower === "style")) {
          const end = code.toLowerCase().indexOf(`</${lower}`, i);
          const j = end === -1 ? n : end;
          const inner = code.slice(i, j);
          for (const t of tokenizeCode(inner, lower === "script" ? "javascript" : "css")) {
            if (t.type === "bracket") out.tokens.push({ ...t });
            else out.push(t.type, t.text);
          }
          i = j;
        }
      }
      continue;
    }
    if (code[i] === "&") {
      const ent = /^&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z]\w*);/.exec(code.slice(i, i + 40));
      if (ent) {
        out.push("variable", ent[0]);
        i += ent[0].length;
        continue;
      }
    }
    let j = i + 1;
    while (j < n && code[j] !== "<" && code[j] !== "&") j++;
    out.push("plain", code.slice(i, j));
    i = j;
  }
}

function scanCss(code: string, out: Out): void {
  let i = 0;
  const n = code.length;
  let depth = 0;
  /** Inside a declaration's value (after `prop:` up to `;` or `}`). */
  let inValue = false;
  while (i < n) {
    const c = code[i]!;
    if (code.startsWith("/*", i)) {
      const end = code.indexOf("*/", i + 2);
      const j = end === -1 ? n : end + 2;
      out.push("comment", code.slice(i, j));
      i = j;
      continue;
    }
    if (/\s/.test(c)) {
      let j = i + 1;
      while (j < n && /\s/.test(code[j]!)) j++;
      out.push("plain", code.slice(i, j));
      i = j;
      continue;
    }
    if (c === '"' || c === "'") {
      const j = scanString(code, i, { open: c, close: c });
      out.push("string", code.slice(i, j));
      i = j;
      continue;
    }
    if (c === "{" || c === "}" || c === "(" || c === ")" || c === "[" || c === "]") {
      if (c === "{") depth++;
      if (c === "}") {
        depth = Math.max(0, depth - 1);
        inValue = false;
      }
      out.bracket(c);
      i++;
      continue;
    }
    if (c === "@") {
      let j = i + 1;
      while (j < n && /[\w-]/.test(code[j]!)) j++;
      out.push("keyword", code.slice(i, j));
      i = j;
      continue;
    }
    if (c === ";") {
      inValue = false;
      out.push("delimiter", c);
      i++;
      continue;
    }
    if (inValue) {
      if (c === "#" && /[0-9a-fA-F]/.test(code[i + 1] ?? "")) {
        let j = i + 1;
        while (j < n && /[0-9a-fA-F]/.test(code[j]!)) j++;
        out.push("number", code.slice(i, j));
        i = j;
        continue;
      }
      if (/[0-9]/.test(c) || ((c === "." || c === "-") && /[0-9]/.test(code[i + 1] ?? ""))) {
        const m = /^-?(?:\d+\.?\d*|\.\d+)(?:%|[a-zA-Z]+)?/.exec(code.slice(i, i + 40));
        const len = m?.[0].length || 1;
        out.push("number", code.slice(i, i + len));
        i += len;
        continue;
      }
      if (code.startsWith("!important", i)) {
        out.push("keyword", "!important");
        i += 10;
        continue;
      }
    }
    if (/[A-Za-z_-]/.test(c)) {
      let j = i;
      while (j < n && /[\w-]/.test(code[j]!)) j++;
      const word = code.slice(i, j);
      if (depth > 0 && !inValue) {
        // A property if a colon follows; a nested selector otherwise.
        let k = j;
        while (k < n && /[ \t]/.test(code[k]!)) k++;
        if (code[k] === ":") {
          out.push("property", word);
          i = j;
          continue;
        }
      }
      out.push(inValue ? "plain" : "tag", word);
      i = j;
      continue;
    }
    if (c === ":" && depth > 0 && !inValue) {
      // `prop: value` starts a value; `a:hover` in a nested rule is a selector.
      let k = out.tokens.length - 1;
      while (k >= 0 && out.tokens[k]!.type === "plain" && !out.tokens[k]!.text.trim()) k--;
      if (out.tokens[k]?.type === "property") inValue = true;
    }
    if ((c === "." || c === "#") && !inValue && /[\w-]/.test(code[i + 1] ?? "")) {
      let j = i + 1;
      while (j < n && /[\w-]/.test(code[j]!)) j++;
      out.push("attribute", code.slice(i, j));
      i = j;
      continue;
    }
    out.push("delimiter", c);
    i++;
  }
}

function scanJson(code: string, out: Out): void {
  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i]!;
    if (/\s/.test(c)) {
      let j = i + 1;
      while (j < n && /\s/.test(code[j]!)) j++;
      out.push("plain", code.slice(i, j));
      i = j;
      continue;
    }
    if (code.startsWith("//", i)) {
      let j = code.indexOf("\n", i);
      if (j === -1) j = n;
      out.push("comment", code.slice(i, j));
      i = j;
      continue;
    }
    if (code.startsWith("/*", i)) {
      const end = code.indexOf("*/", i + 2);
      const j = end === -1 ? n : end + 2;
      out.push("comment", code.slice(i, j));
      i = j;
      continue;
    }
    if (c === '"') {
      const j = scanString(code, i, { open: '"', close: '"' });
      let k = j;
      while (k < n && /\s/.test(code[k]!)) k++;
      out.push(code[k] === ":" ? "property" : "string", code.slice(i, j));
      i = j;
      continue;
    }
    if (/[-0-9]/.test(c)) {
      const m = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(code.slice(i, i + 64));
      const len = m?.[0].length || 1;
      out.push(m ? "number" : "delimiter", code.slice(i, i + len));
      i += len;
      continue;
    }
    const word = /^(?:true|false|null)\b/.exec(code.slice(i, i + 6));
    if (word) {
      out.push("keyword", word[0]);
      i += word[0].length;
      continue;
    }
    if (OPEN.includes(c) || CLOSE.includes(c)) {
      out.bracket(c);
      i++;
      continue;
    }
    let j = i + 1;
    if (/[A-Za-z_]/.test(c)) while (j < n && /\w/.test(code[j]!)) j++;
    out.push(c === "," || c === ":" ? "delimiter" : "plain", code.slice(i, j));
    i = j;
  }
}

/** YAML, line by line: keys, comments, scalars, block markers. */
function scanYaml(code: string, out: Out): void {
  const lines = code.split("\n");
  lines.forEach((line, li) => {
    if (li > 0) out.push("plain", "\n");
    let rest = line;
    const lead = /^\s*/.exec(rest)![0];
    out.push("plain", lead);
    rest = rest.slice(lead.length);
    if (/^(?:---|\.\.\.)\s*$/.test(rest)) {
      out.push("meta", rest);
      return;
    }
    if (rest.startsWith("#")) {
      out.push("comment", rest);
      return;
    }
    const dash = /^-(?=\s|$)\s*/.exec(rest);
    if (dash) {
      out.push("delimiter", dash[0]);
      rest = rest.slice(dash[0].length);
    }
    const key = /^((?:"[^"]*"|'[^']*'|[^\s#:"'][^:#]*?))(\s*:)(?=\s|$)/.exec(rest);
    if (key) {
      out.push("property", key[1]!);
      out.push("delimiter", key[2]!);
      rest = rest.slice(key[0].length);
    }
    // The value: a comment after whitespace, else a scalar.
    const hash = rest.search(/(^|\s)#/);
    const value = hash === -1 ? rest : rest.slice(0, hash);
    const comment = hash === -1 ? "" : rest.slice(hash);
    const vlead = /^\s*/.exec(value)![0];
    out.push("plain", vlead);
    const v = value.slice(vlead.length);
    const trail = /\s*$/.exec(v)![0];
    const core = v.slice(0, v.length - trail.length);
    if (/^(?:"|')/.test(core)) out.push("string", core);
    else if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(core)) out.push("number", core);
    else if (/^(?:true|false|yes|no|on|off|null|~)$/i.test(core)) out.push("keyword", core);
    else if (/^[|>][-+]?$/.test(core) || /^[&*][\w-]+$/.test(core)) out.push("meta", core);
    else out.push(key ? "string" : "plain", core);
    out.push("plain", trail);
    out.push("comment", comment);
  });
}

/** Markdown: block constructs by line, a few inline ones within. */
function scanMarkdown(code: string, out: Out): void {
  const lines = code.split("\n");
  let fence: string | null = null;
  lines.forEach((line, li) => {
    if (li > 0) out.push("plain", "\n");
    if (fence !== null) {
      out.push("string", line);
      if (line.trim().startsWith(fence)) fence = null;
      return;
    }
    const f = /^\s*(```+|~~~+)/.exec(line);
    if (f) {
      fence = f[1]!;
      out.push("string", line);
      return;
    }
    if (/^\s{0,3}#{1,6}(\s|$)/.test(line)) {
      out.push("heading", line);
      return;
    }
    if (/^\s{0,3}(?:[-*_]\s*){3,}$/.test(line)) {
      out.push("meta", line);
      return;
    }
    const quote = /^\s{0,3}>\s?/.exec(line);
    let rest = line;
    if (quote) {
      out.push("comment", quote[0]);
      rest = rest.slice(quote[0].length);
    }
    const list = /^\s*(?:[-*+]|\d+[.)])\s+/.exec(rest);
    if (list) {
      out.push("keyword", list[0]);
      rest = rest.slice(list[0].length);
    }
    // Inline: `code`, **strong**, *em* / _em_, [text](url).
    const re = /(`+)[^`]*?\1|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\s][^*\n]*\*|_[^_\s][^_\n]*_|!?\[[^\]\n]*\]\([^)\n]*\)/g;
    let at = 0;
    for (const m of rest.matchAll(re)) {
      out.push("plain", rest.slice(at, m.index));
      const t = m[0];
      out.push(t.startsWith("`") ? "string" : t.startsWith("[") || t.startsWith("![") ? "link" : "emphasis", t);
      at = m.index! + t.length;
    }
    out.push("plain", rest.slice(at));
  });
}

/**
 * Tokenize `code` as `language` (a CODE_LANGUAGES name or a common alias; an
 * unknown one reads as plain text). The tokens' texts concatenate to `code`.
 */
export function tokenizeCode(code: string, language?: string): CodeToken[] {
  const lang = normalizeLanguage(language);
  const out = new Out();
  if (!code) return out.tokens;
  if (lang === "plaintext") out.push("plain", code);
  else if (lang === "html") scanHtml(code, out);
  else if (lang === "css") scanCss(code, out);
  else if (lang === "json") scanJson(code, out);
  else if (lang === "yaml") scanYaml(code, out);
  else if (lang === "markdown") scanMarkdown(code, out);
  else if (lang === "php") {
    // Outside <?php … ?> a PHP file is HTML.
    let i = 0;
    while (i < code.length) {
      const open = code.indexOf("<?", i);
      const htmlEnd = open === -1 ? code.length : open;
      if (htmlEnd > i) scanHtmlInto(code.slice(i, htmlEnd), out);
      if (open === -1) break;
      const tag = /^<\?(?:php|=)?/.exec(code.slice(open))![0];
      out.push("meta", tag);
      const close = code.indexOf("?>", open + tag.length);
      const end = close === -1 ? code.length : close;
      scanGeneric(code, "php", SPECS["php"]!, out, open + tag.length, end);
      if (close !== -1) out.push("meta", "?>");
      i = close === -1 ? code.length : close + 2;
    }
  } else scanGeneric(code, lang, SPECS[lang]!, out);
  return out.tokens;
}

function scanHtmlInto(html: string, out: Out): void {
  for (const t of tokenizeCode(html, "html")) {
    if (t.type === "bracket") out.tokens.push({ ...t });
    else out.push(t.type, t.text);
  }
}

/** Where comments and strings are, as [start, end) offsets — what editing rules must not treat as code. */
export function codeRanges(tokens: readonly CodeToken[], types: readonly CodeTokenType[] = ["string", "comment"]): [number, number][] {
  const ranges: [number, number][] = [];
  let at = 0;
  for (const t of tokens) {
    if (types.includes(t.type)) ranges.push([at, at + t.text.length]);
    at += t.text.length;
  }
  return ranges;
}

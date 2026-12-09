/**
 * The editing rules behind CodeEditor's keys — pure functions from one
 * (text, selection) state to the next, so the same keystrokes give the same
 * text in every binding and in a check script.
 *
 *   indentSelection({ text: "a\nb", start: 0, end: 3 }, 4)   // Tab over two lines
 *   newline({ text: "if x:", start: 5, end: 5 }, 4, "python") // "if x:\n    "
 *
 * The behaviour is measured from Monaco as React's CodeEditor configures it
 * (scripts/check-code-edit.ts says which keystroke gave which text there):
 * Tab inserts spaces to the next tab stop, or indents every line a multi-line
 * selection touches; Shift+Tab removes to the previous stop; Enter keeps the
 * line's indentation and adds a level after an opening bracket (or a Python
 * block header), splitting `{|}` onto three lines; brackets and quotes close
 * themselves where Monaco's do and are typed over; Backspace in leading
 * whitespace goes back one stop; Ctrl+/ toggles line comments; typing typed
 * words, a space and an Enter are separate undo steps.
 *
 * Written for zen-ui; no third-party code.
 */
import { normalizeLanguage } from "./code-tokens";

export interface EditState {
  text: string;
  /** Selection start and end (start <= end), as offsets into `text`. */
  start: number;
  end: number;
  /**
   * Offsets of closing characters the editor inserted itself (auto-closed),
   * which typing the same character steps over and Backspace removes with its
   * opener. Any other edit forgets them.
   */
  autoClosed?: number[];
}

export interface EditOptions {
  /** Spaces per indentation level. */
  tabSize: number;
  /** Insert a tab character instead of spaces. */
  insertTabs?: boolean;
  /** Close brackets and quotes as they are typed. Default true. */
  autoClose?: boolean;
}

const lineStartOf = (text: string, at: number) => text.lastIndexOf("\n", at - 1) + 1;
const lineEndOf = (text: string, at: number) => {
  const e = text.indexOf("\n", at);
  return e === -1 ? text.length : e;
};
const indentOf = (line: string) => /^[ \t]*/.exec(line)![0];
const columnOf = (text: string, at: number) => at - lineStartOf(text, at);

/** The language's line-comment token, or a block pair for languages without one. */
export function commentTokens(language: string | undefined): { line?: string; block?: [string, string] } {
  switch (normalizeLanguage(language)) {
    case "python": case "ruby": case "elixir": case "shell": case "yaml":
      return { line: "#" };
    case "sql":
      return { line: "--" };
    case "html": case "markdown":
      return { block: ["<!--", "-->"] };
    case "css":
      return { block: ["/*", "*/"] };
    case "plaintext": case "json":
      return {};
    default:
      return { line: "//" };
  }
}

/** Bracket pairs a language closes automatically, and its quotes. */
function pairsFor(language: string): { brackets: string; quotes: string } {
  switch (language) {
    case "plaintext":
      return { brackets: "", quotes: "" };
    case "markdown":
      return { brackets: "([{", quotes: "" };
    case "javascript": case "typescript": case "go":
      return { brackets: "([{", quotes: "\"'`" };
    case "python": case "rust": case "java": case "csharp": case "elixir": case "ruby": case "php":
    case "sql": case "shell": case "html": case "css": case "json": case "yaml":
      return { brackets: "([{", quotes: language === "rust" ? '"' : "\"'" };
    default:
      return { brackets: "([{", quotes: "\"'" };
  }
}

const CLOSER: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
const OPENER: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
/** Monaco's autoCloseBefore: a pair closes only in front of these (or a line end). */
const CLOSE_BEFORE = ";:.,=}])> \n\t";

/** Languages whose blocks are braces, so a typed `}` re-indents to its opener. */
const BRACE_LANGUAGES: Record<string, true> = {
  javascript: true, typescript: true, java: true, csharp: true, go: true, rust: true, php: true, css: true, json: true,
};

const unitText = (o: EditOptions) => (o.insertTabs ? "\t" : " ".repeat(o.tabSize));

/** Replace [from, to) with `insert` and put the caret (collapsed) at `caret`. */
function splice(s: EditState, from: number, to: number, insert: string, caret: number): EditState {
  return { text: s.text.slice(0, from) + insert + s.text.slice(to), start: caret, end: caret };
}

/** The lines a selection touches, as [first line start, last line end]. A selection ending at column 0 leaves that line out. */
function touchedLines(s: EditState): { from: number; to: number } {
  const from = lineStartOf(s.text, s.start);
  let endAt = s.end;
  if (s.end > s.start && columnOf(s.text, s.end) === 0) endAt = s.end - 1;
  return { from, to: lineEndOf(s.text, endAt) };
}

/** Tab. */
export function indentSelection(s: EditState, o: EditOptions): EditState {
  const multi = s.text.slice(s.start, s.end).includes("\n");
  if (!multi) {
    const col = columnOf(s.text, s.start);
    const ins = o.insertTabs ? "\t" : " ".repeat(o.tabSize - (col % o.tabSize));
    return splice(s, s.start, s.end, ins, s.start + ins.length);
  }
  const { from, to } = touchedLines(s);
  const unit = unitText(o);
  const lines = s.text.slice(from, to).split("\n");
  let start = s.start;
  let end = s.end;
  let at = from;
  const next = lines.map((line) => {
    // Monaco leaves blank lines alone inside a block indent.
    const add = line.length === 0 ? "" : unit;
    if (add) {
      if (at < s.start || (at === s.start && columnOf(s.text, s.start) !== 0)) start += add.length;
      if (at < s.end) end += add.length;
    }
    at += line.length + 1;
    return add + line;
  });
  return { text: s.text.slice(0, from) + next.join("\n") + s.text.slice(to), start, end };
}

/** Shift+Tab: every touched line loses up to one level (to the previous tab stop). */
export function outdentSelection(s: EditState, o: EditOptions): EditState {
  const { from, to } = touchedLines(s);
  const lines = s.text.slice(from, to).split("\n");
  let start = s.start;
  let end = s.end;
  let at = from;
  const next = lines.map((line) => {
    const lead = indentOf(line);
    let remove = 0;
    if (lead.startsWith("\t")) remove = 1;
    else if (lead.length > 0) remove = Math.min(lead.length, lead.length % o.tabSize || o.tabSize);
    const cut = (pos: number) => (pos <= at ? 0 : Math.min(remove, pos - at));
    start -= cut(s.start);
    end -= cut(s.end);
    at += line.length + 1;
    return line.slice(remove);
  });
  return { text: s.text.slice(0, from) + next.join("\n") + s.text.slice(to), start, end };
}

const PY_BLOCK = /^\s*(?:def|class|for|if|elif|else|while|try|with|finally|except|async|match|case)\b.*:\s*$/;

/** Enter. */
export function newline(s: EditState, o: EditOptions, language?: string): EditState {
  const lang = normalizeLanguage(language);
  const ls = lineStartOf(s.text, s.start);
  const before = s.text.slice(ls, s.start);
  const afterAll = s.text.slice(s.end, lineEndOf(s.text, s.end));
  const base = indentOf(s.text.slice(ls, lineEndOf(s.text, ls)));
  const baseHere = before.length < base.length ? before : base;
  const unit = unitText(o);
  const lastCh = before.replace(/\s+$/, "").slice(-1);
  const opens = lastCh in CLOSER && "([{".includes(lastCh) && lang !== "plaintext";
  const firstAfter = afterAll.replace(/^\s+/, "")[0] ?? "";

  // JSDoc: `/** …` and ` * …` continue the comment.
  if (!["python", "ruby", "elixir", "shell", "yaml", "sql", "plaintext", "markdown", "html"].includes(lang)) {
    if (/^\s*\/\*\*(?!\/)(?:[^*]|\*(?!\/))*$/.test(before)) {
      if (/^\s*\*\/$/.test(afterAll)) {
        const ins = `\n${baseHere} * \n${baseHere} `;
        return splice(s, s.start, s.end, ins, s.start + baseHere.length + 4);
      }
      const ins = `\n${baseHere} * `;
      return splice(s, s.start, s.end, ins, s.start + ins.length);
    }
    if (/^\s*\*(?!\/)(?:[^*]|\*(?!\/))*$/.test(before) && /^\s*\*/.test(before) && !/^\s*\*\//.test(before) && insideBlockComment(s.text, ls)) {
      const ins = `\n${baseHere}* `;
      return splice(s, s.start, s.end, ins, s.start + ins.length);
    }
  }

  let indent = baseHere;
  if (opens || (lang === "python" && PY_BLOCK.test(before))) indent += unit;
  if (opens && OPENER[firstAfter] === lastCh) {
    // {|} → three lines, the closer back at the base indentation.
    const ins = `\n${indent}\n${baseHere}`;
    const rest = afterAll.length - afterAll.replace(/^\s+/, "").length;
    return splice(s, s.start, s.end + rest, ins, s.start + 1 + indent.length);
  }
  const ins = `\n${indent}`;
  return splice(s, s.start, s.end, ins, s.start + ins.length);
}

function insideBlockComment(text: string, lineStart: number): boolean {
  const open = text.lastIndexOf("/*", lineStart);
  if (open === -1) return false;
  const close = text.indexOf("*/", open + 2);
  return close === -1 || close >= lineStart;
}

/**
 * A printable character typed with the selection `s`. Returns the new state,
 * or null for "nothing special — let the platform insert it". `inCode(at)`
 * says whether an offset is code rather than a string or comment (quotes do
 * not close themselves inside strings, as Monaco's `notIn`).
 */
export function typeCharacter(
  s: EditState,
  ch: string,
  o: EditOptions,
  language?: string,
  inCode: (at: number) => boolean = () => true,
): EditState | null {
  const lang = normalizeLanguage(language);
  const pairs = pairsFor(lang);
  const auto = s.autoClosed ?? [];
  const next = s.text[s.end] ?? "";
  const collapsed = s.start === s.end;

  // Step over a closer the editor inserted.
  if (collapsed && next === ch && auto.includes(s.start) && (ch in OPENER || pairs.quotes.includes(ch))) {
    return { text: s.text, start: s.start + 1, end: s.start + 1, autoClosed: auto.filter((a) => a !== s.start) };
  }

  // A closing bracket typed on a whitespace-only line re-indents to its opener's line.
  if (collapsed && ch in OPENER && BRACE_LANGUAGES[lang]) {
    const ls = lineStartOf(s.text, s.start);
    if (/^[ \t]*$/.test(s.text.slice(ls, s.start))) {
      const opener = matchingOpen(s.text, ls, ch);
      if (opener !== -1) {
        const target = indentOf(s.text.slice(lineStartOf(s.text, opener)));
        const out = splice(s, ls, s.start, target + ch, ls + target.length + 1);
        return { ...out, autoClosed: shift(auto, s.start, target.length + 1 - (s.start - ls)) };
      }
    }
  }

  if (o.autoClose === false) return null;
  const isBracket = pairs.brackets.includes(ch);
  const isQuote = pairs.quotes.includes(ch);
  if (!isBracket && !isQuote) return null;

  // Wrap a selection in the pair.
  if (!collapsed) {
    const inner = s.text.slice(s.start, s.end);
    const close = CLOSER[ch]!;
    return { text: s.text.slice(0, s.start) + ch + inner + close + s.text.slice(s.end), start: s.start + 1, end: s.end + 1 };
  }
  if (next !== "" && !CLOSE_BEFORE.includes(next)) return null;
  if (isQuote) {
    const prev = s.text[s.start - 1] ?? "";
    if (/[\w\u00c0-\uffff]/.test(prev) || prev === ch) return null;
    if (!inCode(s.start)) return null;
  }
  const close = CLOSER[ch]!;
  const out = splice(s, s.start, s.end, ch + close, s.start + 1);
  return { ...out, autoClosed: [...shift(auto, s.start, 2), s.start + 1] };
}

/** Backspace. Null: let the platform delete one character. */
export function backspace(s: EditState, o: EditOptions): EditState | null {
  if (s.start !== s.end || s.start === 0) return null;
  const auto = s.autoClosed ?? [];
  const prev = s.text[s.start - 1]!;
  // An auto-closed pair goes together.
  if (auto.includes(s.start) && CLOSER[prev] === s.text[s.start]) {
    const out = splice(s, s.start - 1, s.start + 1, "", s.start - 1);
    return { ...out, autoClosed: shift(auto.filter((a) => a !== s.start), s.start, -2) };
  }
  // In leading whitespace: back to the previous tab stop.
  const ls = lineStartOf(s.text, s.start);
  const before = s.text.slice(ls, s.start);
  if (!o.insertTabs && before.length > 0 && /^ +$/.test(before)) {
    const col = before.length;
    const remove = col % o.tabSize || o.tabSize;
    return splice(s, s.start - remove, s.start, "", s.start - remove);
  }
  return null;
}

/** Ctrl+/ — toggle the language's line comment on every touched line (block comment where there is none). */
export function toggleComment(s: EditState, language?: string): EditState {
  const tokens = commentTokens(language);
  const { from, to } = touchedLines(s);
  const lines = s.text.slice(from, to).split("\n");
  if (!tokens.line) {
    if (!tokens.block) return s;
    const [open, close] = tokens.block;
    const body = s.text.slice(from, to);
    const m = new RegExp(`^(\\s*)${esc(open)} ?([\\s\\S]*?) ?${esc(close)}(\\s*)$`).exec(body);
    if (m) {
      const inner = m[1]! + m[2]! + m[3]!;
      const shiftBy = body.length - inner.length;
      return { text: s.text.slice(0, from) + inner + s.text.slice(to), start: Math.max(from, s.start - (open.length + 1)), end: Math.max(from, s.end - shiftBy) };
    }
    const lead = indentOf(body);
    const wrapped = `${lead}${open} ${body.slice(lead.length)} ${close}`;
    return { text: s.text.slice(0, from) + wrapped + s.text.slice(to), start: s.start + open.length + 1, end: s.end + open.length + 1 };
  }
  const tok = tokens.line;
  const nonBlank = lines.filter((l) => l.trim().length > 0);
  const commented = nonBlank.length > 0 && nonBlank.every((l) => l.trimStart().startsWith(tok));
  const minIndent = Math.min(...nonBlank.map((l) => indentOf(l).length), Number.POSITIVE_INFINITY);
  let start = s.start;
  let end = s.end;
  let at = from;
  const next = lines.map((line) => {
    let out = line;
    if (line.trim().length > 0) {
      if (commented) {
        const lead = indentOf(line).length;
        const len = tok.length + (line[lead + tok.length] === " " ? 1 : 0);
        out = line.slice(0, lead) + line.slice(lead + len);
        const col = (pos: number) => Math.max(0, Math.min(len, pos - (at + lead)));
        start -= col(s.start);
        end -= col(s.end);
      } else {
        const ins = `${tok} `;
        out = line.slice(0, minIndent) + ins + line.slice(minIndent);
        if (s.start >= at + minIndent) start += ins.length;
        if (s.end >= at + minIndent) end += ins.length;
      }
    }
    at += line.length + 1;
    return out;
  });
  return { text: s.text.slice(0, from) + next.join("\n") + s.text.slice(to), start, end };
}

/** Home: to the first non-blank character, or to column 0 when already there. */
export function smartHome(text: string, at: number): number {
  const ls = lineStartOf(text, at);
  const first = ls + indentOf(text.slice(ls, lineEndOf(text, ls))).length;
  return at === first ? ls : first;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const shift = (offsets: number[], from: number, by: number) => offsets.map((a) => (a >= from ? a + by : a));

/** The opener `closer` would match if typed at `at` (scanning back, skipping nested pairs), or -1. */
function matchingOpen(text: string, at: number, closer: string, skip: (i: number) => boolean = () => false): number {
  const open = OPENER[closer]!;
  let depth = 0;
  for (let i = at - 1; i >= 0; i--) {
    if (skip(i)) continue;
    const c = text[i]!;
    if (c === closer) depth++;
    else if (c === open) {
      if (depth === 0) return i;
      depth--;
    }
  }
  return -1;
}

/**
 * The bracket next to the caret and its partner, as offsets — what Monaco
 * boxes. The bracket after the caret wins over the one before, as there.
 * `skip(i)` marks offsets inside strings and comments.
 */
export function matchBracket(text: string, caret: number, skip: (i: number) => boolean = () => false): [number, number] | null {
  for (const at of [caret, caret - 1]) {
    if (at < 0 || at >= text.length || skip(at)) continue;
    const c = text[at]!;
    if (c in OPENER) {
      const o = matchingOpen(text, at, c, skip);
      if (o !== -1) return [o, at];
    } else if (c === "(" || c === "[" || c === "{") {
      const close = CLOSER[c]!;
      let depth = 0;
      for (let i = at + 1; i < text.length; i++) {
        if (skip(i)) continue;
        const d = text[i]!;
        if (d === c) depth++;
        else if (d === close) {
          if (depth === 0) return [at, i];
          depth--;
        }
      }
    }
  }
  return null;
}

/**
 * The indentation a text already uses, in spaces — Monaco's
 * `detectIndentation`, simplified: the most common step between consecutive
 * space-indented lines; `fallback` when there is no evidence. `tabs` when
 * more lines start with a tab than with spaces.
 */
export function detectIndentation(text: string, fallback: number): { tabSize: number; insertTabs: boolean } {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  let tabs = 0;
  let spaces = 0;
  const steps: Record<number, number> = {};
  let prev = 0;
  for (const line of lines) {
    if (line.startsWith("\t")) {
      tabs++;
      continue;
    }
    const n = indentOf(line).length;
    if (n > 0) spaces++;
    const d = Math.abs(n - prev);
    if (d >= 2 && d <= 8) steps[d] = (steps[d] ?? 0) + 1;
    prev = n;
  }
  if (tabs > spaces) return { tabSize: fallback, insertTabs: true };
  let best = 0;
  let bestCount = 0;
  for (const [d, c] of Object.entries(steps)) {
    if (c > bestCount || (c === bestCount && Number(d) < best)) {
      best = Number(d);
      bestCount = c;
    }
  }
  return { tabSize: best || fallback, insertTabs: false };
}

/** One undo step: the state before and after an edit. */
interface Step {
  before: EditState;
  after: EditState;
  kind: string;
}

/**
 * Undo / redo over EditStates. Consecutive typing coalesces into one step,
 * broken where Monaco breaks it: at the first whitespace typed after a word
 * (so "ab cd" undoes " cd" then "ab"), and at any other kind of edit.
 */
export class EditHistory {
  private undoStack: Step[] = [];
  private redoStack: Step[] = [];
  private readonly limit: number;
  constructor(limit = 500) {
    this.limit = limit;
  }

  /** Record an edit. `kind`: "type" for a typed character (pass `typed`), anything else stands alone. */
  record(before: EditState, after: EditState, kind: string, typed = ""): void {
    if (before.text === after.text) return;
    this.redoStack = [];
    const last = this.undoStack[this.undoStack.length - 1];
    // Whitespace typed straight after a non-blank starts a new step.
    const breaks = /^\s+$/.test(typed) && !/\s/.test(before.text[before.start - 1] ?? "");
    if (last && kind === "type" && last.kind === "type" && last.after.text === before.text && last.after.end === before.start && !breaks) {
      last.after = after;
      return;
    }
    this.undoStack.push({ before, after, kind });
    if (this.undoStack.length > this.limit) this.undoStack.shift();
  }

  undo(): EditState | null {
    const step = this.undoStack.pop();
    if (!step) return null;
    this.redoStack.push(step);
    return step.before;
  }

  redo(): EditState | null {
    const step = this.redoStack.pop();
    if (!step) return null;
    this.undoStack.push(step);
    return step.after;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }
  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }
}

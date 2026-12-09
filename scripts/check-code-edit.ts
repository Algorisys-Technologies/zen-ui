/**
 * The CodeEditor editing-rules contract.
 *
 *   bun run check:code-edit
 *
 * Every expectation marked MONACO was measured by driving React's demo
 * (/code-editor, Monaco as React configures it: tabSize 2 with indentation
 * detected from the content — 4 in the Python sample) with real keys and
 * reading the model back: same starting text, same keystrokes, same text and
 * caret here. A state is written "text|" with `|` for a caret and `[…]` for a
 * selection.
 */
import {
  EditHistory,
  backspace,
  detectIndentation,
  indentSelection,
  matchBracket,
  newline,
  outdentSelection,
  smartHome,
  toggleComment,
  typeCharacter,
  type EditOptions,
  type EditState,
} from "../packages/core/src/code-edit";
import { codeRanges, tokenizeCode } from "../packages/core/src/code-tokens";

let failed = 0;
let checked = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  checked++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(58)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};

/** "ab|c" or "a[bc]" → a state. */
const st = (marked: string): EditState => {
  const sel = /\[([\s\S]*?)\]/.exec(marked);
  if (sel) {
    const text = marked.replace(/\[|\]/g, "");
    return { text, start: sel.index, end: sel.index + sel[1]!.length };
  }
  const at = marked.includes("|") ? marked.indexOf("|") : marked.length;
  return { text: marked.replace("|", ""), start: at, end: at };
};
/** A state → "ab|c" / "a[bc]". */
const show = (s: EditState) =>
  s.start === s.end ? s.text.slice(0, s.start) + "|" + s.text.slice(s.start) : s.text.slice(0, s.start) + "[" + s.text.slice(s.start, s.end) + "]" + s.text.slice(s.end);

const PY: EditOptions = { tabSize: 4 };
const TS: EditOptions = { tabSize: 2 };

/** Type a string the way the editor does: each character through typeCharacter, else a plain insert. */
function typeString(s: EditState, text: string, o: EditOptions, lang: string, history?: EditHistory): EditState {
  for (const ch of text) {
    const before = s;
    if (ch === "\n") s = newline(s, o, lang);
    else {
      const ranges = codeRanges(tokenizeCode(s.text, lang));
      const inCode = (at: number) => !ranges.some(([a, b]) => at > a && at < b);
      s =
        typeCharacter(s, ch, o, lang, inCode) ?? {
          text: s.text.slice(0, s.start) + ch + s.text.slice(s.end),
          start: s.start + 1,
          end: s.start + 1,
          autoClosed: (s.autoClosed ?? []).map((a) => (a >= s.start ? a + 1 : a)),
        };
    }
    history?.record(before, s, "type", ch);
  }
  return s;
}

console.log("\ntyping — auto-close, overtype (MONACO)");
eq("B: x = (1, [2, {3 closes all three", show(typeString(st(""), "x = (1, [2, {3", PY, "python")), "x = (1, [2, {3|}])");
eq('I: "hi" types over the auto-closed quote', show(typeString(st(""), '"hi"', PY, "python")), '"hi"|');
eq("I2: f(x) types over the auto-closed paren", show(typeString(st(""), "f(x)", PY, "python")), "f(x)|");
eq("H: a quote after a word does not close", show(typeString(st("abc"), "'", PY, "python")), "abc'|");
eq("S: a bracket before a word does not close", show(typeString(st("|abc"), "(", PY, "python")), "(|abc");
eq("T5: a backtick closes in TypeScript", show(typeString(st(""), "`", TS, "typescript")), "`|`");
eq("T6: a quote closes in TypeScript", show(typeString(st(""), "'", TS, "typescript")), "'|'");
eq("T11: < does not close", show(typeString(st(""), "a<", TS, "typescript")), "a<|");
eq("A: def f(): then Enter then a body", show(typeString(st(""), "def f():\nreturn 1", PY, "python")), "def f():\n    return 1|");
eq("a typed ) with nothing auto-closed is inserted", show(typeString(st("f(|)"), ")", PY, "python")), "f()|)");
eq("a quote inside a string does not close", show(typeString(st('"ab|"'), "'", PY, "python")), "\"ab'|\"");
eq("plaintext closes nothing", show(typeString(st(""), "(", PY, "plaintext")), "(|");
eq("a selection is wrapped by a bracket", show(typeCharacter(st("a[bc]d"), "(", TS, "typescript")!), "a([bc])d");
eq("autoClose: false", typeCharacter(st(""), "(", { ...TS, autoClose: false }, "typescript"), null);

console.log("\nEnter (MONACO)");
eq("C: keeps the line's indentation", show(newline(st("if x:\n    y"), PY, "python")), "if x:\n    y\n    |");
eq("N: indents after a Python block header", show(newline(st("def f():  "), PY, "python")), "def f():  \n    |");
eq("A': a colon alone is not a block header", show(newline(st("de f():"), PY, "python")), "de f():\n|");
eq("G: splits {|} onto three lines", show(newline(st("x = {|}"), PY, "python")), "x = {\n    |\n}");
eq("G2: splits (|) in Python too", show(newline(st("f(|)"), PY, "python")), "f(\n    |\n)");
eq("O: mid-line", show(newline(st("ab|cd"), PY, "python")), "ab\n|cd");
eq("T1: after { in TypeScript", show(newline(st("function f() {"), TS, "typescript")), "function f() {\n  |");
eq("T3: after if (x) — no brace, no indent", show(newline(st("if (x)"), TS, "typescript")), "if (x)\n|");
eq("T7: nested {|}", show(newline(st("  if (a) {|}"), TS, "typescript")), "  if (a) {\n    |\n  }");
eq("T8: after [", show(newline(st("const a = ["), TS, "typescript")), "const a = [\n  |");
eq("T10: continues a /** comment", show(newline(st("/** doc|"), TS, "typescript")), "/** doc\n * |");
eq("inside a /** */ pair", show(newline(st("/**|*/"), TS, "typescript")), "/**\n * |\n */");
eq("continues a * line inside a block comment", show(newline(st("/**\n * a|"), TS, "typescript")), "/**\n * a\n * |");
eq("plaintext only keeps indentation", show(newline(st("  a {"), TS, "plaintext")), "  a {\n  |");
eq("a caret inside the indentation does not over-indent", show(newline(st("  |  x"), TS, "typescript")), "  \n  |  x");

console.log("\nTab / Shift+Tab (MONACO)");
eq("F: at line start inserts a level", show(indentSelection(st("|foo"), PY)), "    |foo");
eq("F2: mid-word inserts to the next tab stop", show(indentSelection(st("fo|o"), PY)), "fo  |o");
eq("R: a selection inside a line is replaced", show(indentSelection(st("a[b]c"), PY)), "a   |c");
eq("D: a multi-line selection indents every line", show(indentSelection(st("[a\nb\nc]"), PY)), "[    a\n    b\n    c]");
eq("E: Shift+Tab over uneven indentation", show(outdentSelection(st("[    a\n  b\nc]"), PY)), "[a\nb\nc]");
eq("M: Shift+Tab on one line", show(outdentSelection(st("    x|"), PY)), "x|");
eq("Shift+Tab goes back to the previous stop", show(outdentSelection(st("      x|"), PY)), "    x|");
eq("a selection ending at column 0 leaves that line alone", show(indentSelection(st("[a\n]b"), TS)), "[  a\n]b");
eq("blank lines are not indented", show(indentSelection(st("[a\n\nb]"), TS)), "[  a\n\n  b]");
eq("insertTabs", show(indentSelection(st("|a"), { tabSize: 4, insertTabs: true })), "\t|a");
eq("Shift+Tab removes one tab", show(outdentSelection(st("\t\tx|"), { tabSize: 4, insertTabs: true })), "\tx|");

console.log("\nBackspace (MONACO)");
eq("J: removes an auto-closed pair", show(backspace(typeString(st(""), "(", PY, "python"), PY)!), "|");
eq("K: an auto-indented blank line goes back one level", show(backspace(newline(st("if x:\n    y"), PY, "python"), PY)!), "if x:\n    y\n|");
eq("K2: six spaces back to four", show(backspace(st("      |x"), PY)!), "    |x");
eq("ordinary character: left to the platform", backspace(st("ab|"), PY), null);
eq("a pair the user typed is not removed together", backspace(st("(|)"), PY), null);

console.log("\nelectric closers");
eq("T2: } on a blank line re-indents to its opener (MONACO)", show(typeString(st("function f() {\n  x\n  "), "}", TS, "typescript")), "function f() {\n  x\n}|");
eq("Q: Python does not re-indent ] (MONACO)", show(typeString(st("if x:\n    y = [\n        1\n        "), "]", PY, "python")), "if x:\n    y = [\n        1\n        ]|");
eq("nested opener", show(typeString(st("a {\n  b {\n      "), "}", TS, "typescript")), "a {\n  b {\n  }|");

console.log("\nCtrl+/ (MONACO)");
eq("L: comments a Python line", show(toggleComment(st("x = 1|"), "python")), "# x = 1|");
eq("L2: uncomments it", show(toggleComment(st("# x = 1|"), "python")), "x = 1|");
eq("T4: comments every selected line", show(toggleComment(st("[a\nb]"), "typescript")), "// [a\n// b]");
eq("uncomment keeps indentation", show(toggleComment(st("  // a|"), "typescript")), "  a|");
eq("comments at the shallowest indentation", show(toggleComment(st("[  a\n    b]"), "typescript")), "[  // a\n  //   b]");
eq("mixed: comments all", show(toggleComment(st("[// a\nb]"), "typescript")), "// [// a\n// b]");
eq("css wraps in a block comment", show(toggleComment(st("a { }|"), "css")), "/* a { }| */");
eq("and unwraps it", toggleComment(st("/* a { } */|"), "css").text, "a { }");
eq("sql uses --", toggleComment(st("select 1|"), "sql").text, "-- select 1");

console.log("\nundo grouping (MONACO)");
{
  const h = new EditHistory();
  const s = typeString(st(""), "ab cd\nef", PY, "python", h);
  eq("the typed text", s.text, "ab cd\nef");
  const u1 = h.undo()!;
  eq("P: first undo removes the Enter and what followed", show(u1), "ab cd|");
  eq("P2: second undo removes ' cd'", show(h.undo()!), "ab|");
  eq("third undo empties it", show(h.undo()!), "|");
  eq("nothing more to undo", h.undo(), null);
  eq("P3: redo", show(h.redo()!), "ab|");
  h.record(st("x"), st("xy"), "paste");
  eq("an edit clears redo", h.redo(), null);
}

console.log("\nbracket matching");
eq("the bracket after the caret", matchBracket("f(a)", 1), [1, 3]);
eq("the bracket before the caret", matchBracket("f(a)", 4), [1, 3]);
eq("nested", matchBracket("{a[b]c}", 0), [0, 6]);
eq("none", matchBracket("abc", 1), null);
eq("unbalanced", matchBracket("(a", 0), null);
{
  const text = 'f("(", x)';
  const ranges = codeRanges(tokenizeCode(text, "javascript"));
  const skip = (i: number) => ranges.some(([a, b]) => i >= a && i < b);
  eq("brackets inside strings are skipped", matchBracket(text, 1, skip), [1, 8]);
}

console.log("\nindentation detection and Home");
eq("4 spaces (the demo's Python)", detectIndentation("def f():\n    if x:\n        y\n    z", 2), { tabSize: 4, insertTabs: false });
eq("2 spaces", detectIndentation("a {\n  b\n}", 4), { tabSize: 2, insertTabs: false });
eq("no evidence: the fallback", detectIndentation("a\nb", 2), { tabSize: 2, insertTabs: false });
eq("tabs", detectIndentation("a\n\tb\n\tc", 4), { tabSize: 4, insertTabs: true });
eq("Home goes to the first non-blank", smartHome("  ab", 4), 2);
eq("and then to column 0", smartHome("  ab", 2), 0);
eq("on a later line", smartHome("x\n    y", 7), 6);

console.log(`\n${checked - failed}/${checked} passed`);
if (failed) process.exit(1);

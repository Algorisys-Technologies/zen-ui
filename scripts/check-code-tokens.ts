/**
 * The CodeEditor tokenizer contract.
 *
 *   bun run check:code-tokens
 *
 * The editor paints these tokens in a <pre> under a transparent <textarea>
 * holding the same text. If the tokens' texts do not concatenate back to the
 * input exactly, every character after the first mistake is drawn one place
 * away from where the caret says it is — so that property is checked for every
 * language over a corpus, over each sample cut at every offset (half-typed
 * code is what an editor mostly shows), and over seeded random noise.
 */
import { CODE_LANGUAGES, codeRanges, normalizeLanguage, tokenizeCode, type CodeToken } from "../packages/core/src/code-tokens";

let failed = 0;
let checked = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  checked++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(56)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
/** The tokens of one type, as texts. */
const of = (code: string, lang: string, type: CodeToken["type"]) =>
  tokenizeCode(code, lang).filter((t) => t.type === type).map((t) => t.text.trim());

const SAMPLES: Record<string, string> = {
  javascript: "// c\nconst x = `a ${b}` + 'q' + \"r\"; /* b */ function f(a) { return a?.b ?? 0x1F + 1.5e3; }",
  typescript: "@Component()\nexport interface P { a: string }\nconst f = <T,>(x: T): T => x; // done",
  python: 'def two_sum(nums, target):\n    seen = {}  # map\n    s = f"{x}" + r\'\\d\' + """doc\n"""\n    return [seen[n], 1.5]',
  java: "@Override\npublic static void main(String[] args) { System.out.println(\"hi\" + 'c'); }",
  csharp: "#region R\nvar s = @\"C:\\x\" + $\"{a}\"; // c\npublic async Task<int> F() => await G();",
  go: "package main\nfunc main() { s := `raw\nline`; r := 'x'; fmt.Println(s, r, 0o17) }",
  rust: "fn longest<'a>(x: &'a str) -> &'a str { let c = 'x'; let s = \"s\"; x }",
  elixir: '@doc "hi"\ndefmodule M do\n  def f(:ok), do: :done # c\nend',
  ruby: "=begin\nblock\n=end\ndef f?(x) @a = :sym; $g = 'q' # c\nend",
  php: "<p>Hi</p><?php $x = 'a'; // c\necho \"$x\"; ?><b>",
  sql: "SELECT id, name FROM users WHERE x = 'a''b' -- c\n/* b */ order by 1;",
  html: '<!-- c --><div class="a" hidden>&amp; x<script>let a = "<";</script><style>p { color: red }</style></div>',
  css: "/* c */ @media (min-width: 10px) { .a:hover, #b > p { color: #fff; margin: -1.5em !important; } }",
  json: '{ "a": [1, -2.5e3, true, null], "b": "s" }',
  yaml: "---\n# c\nkey: value # trailing\nlist:\n  - 1\n  - \"two\"\nflag: true\nblock: |\n",
  markdown: "# Title\n\nSome *em* and **strong**, `code`, [a](b).\n\n```ts\nconst x = 1;\n```\n> quote\n- item\n1. one",
  shell: "#!/bin/sh\nfor f in *.txt; do echo \"$f\" ${HOME} $1; done # c\na#b",
  plaintext: "just text ( [ {",
};

console.log("\nround trip — the tokens ARE the text, for every language");
for (const lang of CODE_LANGUAGES) {
  const sample = SAMPLES[lang] ?? "x";
  let bad = 0;
  for (let cut = 0; cut <= sample.length; cut++) {
    const part = sample.slice(0, cut);
    if (tokenizeCode(part, lang).map((t) => t.text).join("") !== part) bad++;
  }
  // Seeded noise: quotes, brackets, comment openers, newlines, multibyte.
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed / 0x7fffffff);
  const ALPHABET = ["'", '"', "`", "/", "*", "#", "-", "<", ">", "!", "{", "}", "(", ")", "[", "]", "\n", " ", "a", "1", "$", "@", ":", "\\", "é", "😀", "=", "?", ";", "&"];
  for (let k = 0; k < 300; k++) {
    let s = "";
    const len = Math.floor(rand() * 40);
    for (let c = 0; c < len; c++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
    if (tokenizeCode(s, lang).map((t) => t.text).join("") !== s) bad++;
  }
  eq(`${lang}: every prefix and 300 noise strings`, bad, 0);
}
eq("languages covered", CODE_LANGUAGES.length, 18);
eq("no empty tokens", tokenizeCode(SAMPLES.python!, "python").some((t) => t.text === ""), false);

console.log("\nlanguage names");
eq("aliases", ["ts", "py", "c#", "sh", "yml", "md", "htm"].map(normalizeLanguage), ["typescript", "python", "csharp", "shell", "yaml", "markdown", "html"]);
eq("unknown is plaintext", normalizeLanguage("cobol"), "plaintext");
eq("case-insensitive", normalizeLanguage("Python"), "python");
eq("undefined is plaintext", normalizeLanguage(undefined), "plaintext");

console.log("\nwhat each language marks");
eq("python keywords (incl. built-ins)", of("def f(n):\n    for i in enumerate(n): return None", "python", "keyword"), ["def", "for", "in", "enumerate", "return", "None"]);
eq("python comment", of("x = 1  # one", "python", "comment"), ["# one"]);
eq("python f/r/triple strings", of('a = f"{x}" + r"\\d" + """m\nl"""', "python", "string"), ['f"{x}"', 'r"\\d"', '"""m\nl"""']);
eq("python decorator", of("@cache\ndef f(): pass", "python", "meta"), ["@cache"]);
eq("python identifiers stay plain", of("two_sum(nums)", "python", "plain"), ["two_sum", "nums"]);
eq("js template literal is one string", of("`a ${b} c`", "javascript", "string"), ["`a ${b} c`"]);
eq("js comments", of("a // x\n/* y */", "javascript", "comment"), ["// x", "/* y */"]);
eq("js numbers", of("0x1F 1.5e3 .5 10n", "javascript", "number"), ["0x1F", "1.5e3", ".5", "10n"]);
eq("ts keywords", of("export interface P { a: string }", "typescript", "keyword"), ["export", "interface", "string"]);
eq("unterminated string stops at the line end", tokenizeCode('a = "open\nb', "javascript").map((t) => t.type + ":" + t.text), ["plain:a ", "delimiter:=", "plain: ", 'string:"open', "plain:\nb"]);
eq("escaped quote stays inside", of('"a\\"b"', "javascript", "string"), ['"a\\"b"']);
eq("rust lifetimes vs chars", [of("&'a str", "rust", "keyword"), of("'x' '\\n'", "rust", "string")], [["'a", "str"], ["'x'", "'\\n'"]]);
eq("go raw string spans lines", of("`a\nb`", "go", "string"), ["`a\nb`"]);
eq("csharp verbatim and interpolated", of('@"C:\\x" + $"{a}"', "csharp", "string"), ['@"C:\\x"', '$"{a}"']);
eq("csharp preprocessor", of("#region R\nx", "csharp", "meta"), ["#region R"]);
eq("ruby =begin block, symbols, ivars", [of("=begin\nx\n=end", "ruby", "comment"), of("@a = :sym", "ruby", "variable")], [["=begin\nx\n=end"], ["@a", ":sym"]]);
eq("elixir atoms and module attributes", [of("def f(:ok)", "elixir", "variable"), of('@doc "x"', "elixir", "meta")], [[":ok"], ["@doc"]]);
eq("php variables and the HTML around it", [of("<?php $x = 1; ?>", "php", "variable"), of("<b><?php ?>", "php", "tag")], [["$x"], ["b"]]);
eq("sql keywords any case, '' inside a string", [of("SELECT a from b", "sql", "keyword"), of("'a''b'", "sql", "string")], [["SELECT", "from"], ["'a''b'"]]);
eq("shell vars and comments", [of('echo "$f" ${HOME} $1', "shell", "variable"), of("ls # c", "shell", "comment"), of("a#b", "shell", "comment")], [["${HOME}", "$1"], ["# c"], []]);
eq("html tags, attributes, values, entities", [of('<a href="x" hidden>&amp;</a>', "html", "tag"), of('<a href="x" hidden>', "html", "attribute"), of('<a href="x">', "html", "string"), of("&amp;", "html", "variable")], [["a", "a"], ["href", "hidden"], ['"x"'], ["&amp;"]]);
eq("html embeds js and css", [of('<script>let a = "<";</script>', "html", "keyword"), of("<style>p { color: red }</style>", "html", "property")], [["let"], ["color"]]);
eq("html comment", of("<!-- c -->x", "html", "comment"), ["<!-- c -->"]);
eq("css properties, selectors, numbers", [of(".a:hover { color: #fff; margin: -1.5em }", "css", "property"), of(".a:hover { color: #fff; margin: -1.5em }", "css", "number"), of("@media x {}", "css", "keyword")], [["color", "margin"], ["#fff", "-1.5em"], ["@media"]]);
eq("json keys vs values", [of('{"a": "b"}', "json", "property"), of('{"a": "b"}', "json", "string"), of("[true, null, -1.5]", "json", "keyword"), of("[true, null, -1.5]", "json", "number")], [['"a"'], ['"b"'], ["true", "null"], ["-1.5"]]);
eq("yaml keys, comments, scalars", [of("key: value # t\nn: 1\nb: true", "yaml", "property"), of("key: value # t", "yaml", "comment"), of("n: 1", "yaml", "number"), of("b: true", "yaml", "keyword")], [["key", "n", "b"], ["# t"], ["1"], ["true"]]);
eq("markdown blocks and inline", [of("# T\ntext", "markdown", "heading"), of("*e* **s** _u_", "markdown", "emphasis"), of("`c` [a](b)", "markdown", "string"), of("[a](b)", "markdown", "link")], [["# T"], ["*e*", "**s**", "_u_"], ["`c`"], ["[a](b)"]]);
eq("markdown fence is one block", of("```\na # b\n```\nafter", "markdown", "string"), ["```", "a # b", "```"]);
eq("plaintext is one token", tokenizeCode("a ( b", "plaintext").length, 1);

console.log("\nbracket depth — for pair colours");
eq("depths nest and unwind", tokenizeCode("([{}])()", "javascript").map((t) => t.depth), [0, 1, 2, 2, 1, 0, 0, 0]);
eq("an unmatched closer does not go negative", tokenizeCode(")(", "javascript").map((t) => t.depth), [0, 0]);
eq("brackets inside strings are not brackets", tokenizeCode('"(" + (x)', "javascript").filter((t) => t.type === "bracket").length, 2);

console.log("\ncodeRanges");
eq("string and comment offsets", codeRanges(tokenizeCode('a "b" // c', "javascript")), [[2, 5], [6, 10]]);

console.log(`\n${checked - failed}/${checked} passed`);
if (failed) process.exit(1);

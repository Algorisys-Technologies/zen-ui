/**
 * The TeX → MathML contract.
 *
 *   bun run check:tex-mathml
 *
 * core/tex-mathml.ts renders RichText's `math` preview and renderMath() in the
 * Angular binding, where React loads KaTeX. The structure is pinned rather
 * than the pixels: the browser draws MathML, and what it is handed decides
 * whether the fraction bar is a fraction bar. The demo's own equation (the
 * quadratic formula) is checked in full.
 */
import { renderMathInHtml, texToMathML } from "../packages/core/src/tex-mathml";

let failed = 0;
let checked = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  checked++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(52)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
/** The body only: what is inside <semantics><mrow>…</mrow><annotation>. */
const body = (tex: string, display = false) => /<semantics><mrow>([\s\S]*)<\/mrow><annotation/.exec(texToMathML(tex, display))![1];
/** Balanced tags (every element closed, in order). */
const balanced = (xml: string) => {
  const stack: string[] = [];
  for (const m of xml.matchAll(/<(\/?)([a-z]+)[^>]*?>/g)) {
    if (m[1]) {
      if (stack.pop() !== m[2]) return false;
    } else stack.push(m[2]!);
  }
  return stack.length === 0;
};

console.log("\natoms");
eq("identifiers, numbers, operators", body("ax + 12.5 = 0"), "<mi>a</mi><mi>x</mi><mo>+</mo><mn>12.5</mn><mo>=</mo><mn>0</mn>");
eq("minus is U+2212", body("-b"), "<mo>−</mo><mi>b</mi>");
eq("greek", body("\\alpha\\Omega"), '<mi>α</mi><mi mathvariant="normal">Ω</mi>');
eq("relations and arrows", body("\\leq\\neq\\to\\pm"), "<mo>≤</mo><mo>≠</mo><mo>→</mo><mo>±</mo>");
eq("infinity is an identifier", body("\\infty"), "<mi>∞</mi>");
eq("function names upright", body("\\sin x"), "<mi>sin</mi><mi>x</mi>");
eq("< and & are escaped", body("a<b"), "<mi>a</mi><mo>&lt;</mo><mi>b</mi>");

console.log("\nstructure");
eq("superscript", body("x^2"), "<msup><mi>x</mi><mn>2</mn></msup>");
eq("grouped superscript", body("e^{i\\pi}"), "<msup><mi>e</mi><mrow><mi>i</mi><mi>π</mi></mrow></msup>");
eq("sub and sup together", body("x_i^2"), "<msubsup><mi>x</mi><mi>i</mi><mn>2</mn></msubsup>");
eq("fraction", body("\\frac{1}{2}"), "<mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac>");
eq("square root", body("\\sqrt{x}"), "<msqrt><mrow><mi>x</mi></mrow></msqrt>");
eq("nth root", body("\\sqrt[3]{x}"), "<mroot><mrow><mi>x</mi></mrow><mrow><mn>3</mn></mrow></mroot>");
eq("left/right fences", body("\\left( x \\right)"), '<mrow><mo fence="true">(</mo><mi>x</mi><mo fence="true">)</mo></mrow>');
eq("text keeps its spaces", body("\\text{if } x"), "<mtext>if </mtext><mi>x</mi>");
eq("sum limits: inline as scripts", body("\\sum_{i=1}^n"), '<msubsup><mo largeop="true">∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></msubsup>');
eq("sum limits: display under and over", body("\\sum_{i=1}^n", true), '<munderover><mo largeop="true" movablelimits="false">∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover>');
eq("prime", body("f'"), "<msup><mi>f</mi><mo>′</mo></msup>");
eq("accent", body("\\vec{v}"), '<mover accent="true"><mrow><mi>v</mi></mrow><mo>→</mo></mover>');
eq("spacing", body("a\\quad b"), '<mi>a</mi><mspace width="1em"></mspace><mi>b</mi>');

console.log("\nthe demo's equations");
const quad = body("x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", true);
eq(
  "quadratic formula",
  quad,
  "<mi>x</mi><mo>=</mo><mfrac><mrow><mo>−</mo><mi>b</mi><mo>±</mo><msqrt><mrow><msup><mi>b</mi><mn>2</mn></msup><mo>−</mo><mn>4</mn><mi>a</mi><mi>c</mi></mrow></msqrt></mrow><mrow><mn>2</mn><mi>a</mi></mrow></mfrac>",
);
eq("display mode sets display=block", texToMathML("x", true).includes('display="block"'), true);
eq("inline has no display attribute", texToMathML("x").includes("display="), false);
eq("the TeX source rides along as an annotation", texToMathML("a<b").includes('<annotation encoding="application/x-tex">a&lt;b</annotation>'), true);

console.log("\nerrors stay local");
eq("unknown command shows its source", body("\\foo x"), "<merror><mtext>\\foo</mtext></merror><mi>x</mi>");
eq("stray } is shown, not swallowed", body("a}b"), "<mi>a</mi><merror><mtext>}</mtext></merror><mi>b</mi>");
eq("unclosed group still balances", balanced(texToMathML("\\frac{a")), true);
eq("lone ^ still balances", balanced(texToMathML("^")), true);
let allBalanced = true;
for (const t of ["\\sqrt[", "\\left(", "x^{", "\\frac", "{{{", "}}}", "\\text{", "_", "\\\\", "a & b"]) allBalanced &&= balanced(texToMathML(t, true));
eq("ten malformed inputs all balance", allBalanced, true);

console.log("\nrenderMathInHtml — the same patterns as React's renderMath");
eq("inline and display", renderMathInHtml("<p>$x$ and</p><p>$$y$$</p>").match(/<math[^>]*>/g), [
  '<math xmlns="http://www.w3.org/1998/Math/MathML">',
  '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">',
]);
eq("entities are decoded before parsing", renderMathInHtml("$a &lt; b$").includes("<mo>&lt;</mo>"), true);
eq("no maths, unchanged", renderMathInHtml("<p>5 dollars</p>"), "<p>5 dollars</p>");
eq("inline maths does not cross lines", renderMathInHtml("$a\nb$"), "$a\nb$");
eq("text around is kept", renderMathInHtml("<p>The roots of $ax^2$ are</p>").startsWith("<p>The roots of <math"), true);

console.log(`\n${checked - failed}/${checked} passed`);
if (failed) process.exit(1);

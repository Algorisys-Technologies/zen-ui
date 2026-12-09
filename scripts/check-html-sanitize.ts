/**
 * The rich-text sanitiser contract.
 *
 *   bun run check:html-sanitize
 *
 * core/html-sanitize.ts is what stands between stored HTML and `innerHTML` in
 * the Angular RichText (value in, value out, and every paste). An allow-list
 * that lets one vector through is worse than none, because the caller stops
 * worrying, so the vectors are pinned here one by one — and so is the
 * harmless markup that must SURVIVE, because a sanitiser that eats a user's
 * bold is a bug report too.
 */
import { cleanPastedHtml, decodeEntities, isSafeUrl, sanitizeHtml, textToHtml } from "../packages/core/src/html-sanitize";

let failed = 0;
let checked = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  checked++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(58)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const s = (html: string) => sanitizeHtml(html);
/** No executable surface left anywhere in the output. */
const inert = (name: string, html: string) => {
  const out = s(html);
  checked++;
  const bad = /<script|<style|<iframe|<svg|<math|<object|<embed|\son\w+\s*=|javascript:|vbscript:|data:text|<!--|srcdoc|formaction|<form|<base|<meta|<link/i.exec(out);
  if (bad) failed++;
  console.log(`  ${bad ? "FAIL" : "ok  "} inert: ${name.padEnd(51)} ${bad ? `-> ${out}` : ""}`);
};

console.log("\nkept — what the editor writes survives a round trip unchanged");
for (const html of [
  "<p>Hello from <strong>zen-ui</strong> 👋</p>",
  "<p>abc</p><p>def<strong>g</strong>h<br>i</p>",
  "<h1>T</h1><h2>a</h2><h3>b</h3><h4>c</h4><blockquote>q</blockquote><pre>code</pre>",
  "<ul><li>a</li><li>b<ul><li>c</li></ul></li></ul><ol><li>x</li></ol>",
  "<p><em>i</em><u>u</u><s>s</s><sub>2</sub><sup>3</sup><code>c</code></p>",
  '<p><a href="https://example.com/a?b=1&amp;c=2">link</a></p>',
  '<p><a href="/relative">r</a><a href="#frag">f</a><a href="mailto:a@b.c">m</a><a href="tel:+911">t</a></p>',
  '<p><img src="https://cdn.example.com/x.png" alt="x"></p>',
  '<p style="text-align: center">c</p>',
  "<hr><p>&nbsp;</p><p>a &lt; b &amp;&amp; c &gt; d</p>",
  '<p dir="rtl">مرحبا</p>',
  "<p><br></p>",
  "<p>The roots of $ax^2 + bx + c = 0$ are</p><p>$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$</p>",
]) {
  eq(html.slice(0, 50), s(html), html);
}

console.log("\nremoved — scripts, handlers, dangerous URLs, unknown elements");
eq("script with content", s("<p>a<script>alert(1)</script>b</p>"), "<p>ab</p>");
eq("style with content", s("<style>p{color:red}</style><p>x</p>"), "<p>x</p>");
eq("event handler attribute", s('<p onclick="alert(1)" onmouseover=x>t</p>'), "<p>t</p>");
eq("javascript: href", s('<a href="javascript:alert(1)">x</a>'), "<a>x</a>");
eq("entity-encoded javascript:", s('<a href="jav&#x61;script&colon;alert(1)">x</a>'), "<a>x</a>");
eq("tab inside the scheme", s('<a href="java\tscript:alert(1)">x</a>'), "<a>x</a>");
eq("leading control characters", s('<a href="\x01\x02javascript:alert(1)">x</a>'), "<a>x</a>");
eq("upper-case scheme", s('<a href="JAVASCRIPT:alert(1)">x</a>'), "<a>x</a>");
eq("vbscript:", s('<a href="vbscript:msgbox">x</a>'), "<a>x</a>");
eq("data: link", s('<a href="data:text/html,<script>alert(1)</script>">x</a>'), "<a>x</a>");
eq("img without a safe src is dropped", s('<img src="javascript:alert(1)">'), "");
eq("svg data URI image is dropped", s('<img src="data:image/svg+xml;base64,PHN2Zz4=">'), "");
eq("raster data URI image is kept", s('<img src="data:image/png;base64,iVBORw0KGgo=">'), '<img src="data:image/png;base64,iVBORw0KGgo=">');
eq("blob: image is kept", s('<img src="blob:http://x/1">'), '<img src="blob:http://x/1">');
eq("img onerror", s('<img src="x.png" onerror="alert(1)">'), '<img src="x.png">');
eq("iframe and its content", s("<iframe src=x>inner</iframe><p>k</p>"), "<p>k</p>");
eq("svg with onload", s('<svg onload="alert(1)"><circle/></svg>ok'), "ok");
eq("math element", s("<math><mi>x</mi></math>y"), "y");
eq("form controls", s('<form action="x"><input value=a><button formaction="javascript:x">b</button></form>t'), "t");
eq("unknown element unwrapped, text kept", s("<font color=red>red</font> <span class=x>s</span>"), "red s");
eq("style keeps only text-align", s('<p style="color:red; text-align:right; background:url(javascript:x)">p</p>'), '<p style="text-align: right">p</p>');
eq("style with nothing kept is dropped", s('<p style="expression(alert(1))">p</p>'), "<p>p</p>");
eq("class and id are dropped", s('<p class="x" id="y">p</p>'), "<p>p</p>");
eq("target=_blank gets rel", s('<a href="/x" target="_blank" rel="opener">x</a>'), '<a href="/x" target="_blank" rel="noopener noreferrer">x</a>');
eq("other targets are dropped", s('<a href="/x" target="top">x</a>'), '<a href="/x">x</a>');
eq("comments are dropped", s("<p>a<!-- <script>x</script> -->b</p>"), "<p>ab</p>");
eq("unterminated comment eats the rest", s("<p>a<!-- b"), "<p>a</p>");
eq("CDATA and processing instructions", s("<![CDATA[x]]><?xml y?>t"), "t");
eq("doctype", s("<!DOCTYPE html><p>t</p>"), "<p>t</p>");
// A browser with scripting on ends <noscript> at the first "</noscript" — inside
// the attribute — and reads the rest as markup. So does this; what follows is
// then sanitised like anything else.
eq("noscript ends where a browser ends it", s("<noscript><p title=\"</noscript><img src=x onerror=alert(1)>\"></p></noscript>"), '<img src="x">"&gt;');
eq("textarea raw text", s("<textarea><script>x</script></textarea>t"), "t");
eq("nested svg drop counts depth", s("<svg><svg></svg><p>in</p></svg><p>out</p>"), "<p>out</p>");
eq("colspan must be a number", s('<table><tr><td colspan="2" rowspan="x">c</td></tr></table>'), '<table><tr><td colspan="2">c</td></tr></table>');
eq("bad dir is dropped", s('<p dir="evil">x</p>'), "<p>x</p>");

console.log("\ninert — classic vectors leave nothing executable");
for (const [name, html] of [
  ["img onerror unquoted", "<img src=x onerror=alert(1)//>"],
  ["svg animate", "<svg><animate onbegin=alert(1) attributeName=x>"],
  ["details ontoggle", "<details open ontoggle=alert(1)>"],
  ["body onload", "<body onload=alert(1)>"],
  ["meta refresh", '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">'],
  ["base href", '<base href="javascript:/">'],
  ["iframe srcdoc", '<iframe srcdoc="<script>alert(1)</script>">'],
  ["object data", '<object data="javascript:alert(1)">'],
  ["link import", '<link rel=import href="x">'],
  ["style expression", '<div style="width:expression(alert(1))">x</div>'],
  ["a with newline scheme", '<a href="java\nscript:alert(1)">x</a>'],
  ["a with &Tab;", '<a href="jav&Tab;ascript:alert(1)">x</a>'],
  ["slash attribute separator", "<img/src=x/onerror=alert(1)>"],
  ["comment breakout", "<!--><img src=x onerror=alert(1)>-->"],
  ["mixed-case script", "<ScRiPt>alert(1)</sCrIpT>"],
  ["script inside attribute", '<p title="<script>alert(1)</script>">x</p>'],
  ["unterminated tag", '<img src=x onerror="alert(1)"'],
  ["form action", '<form action="javascript:alert(1)"><button>x</button></form>'],
  ["math href", '<math><a xlink:href="javascript:alert(1)">x</a></math>'],
  ["data text link", '<a href="data:text/html;base64,PHNjcmlwdD4=">x</a>'],
] as const) inert(name, html);

console.log("\nescaped — text and attributes cannot break out");
eq("bare < and & in text", s("a < b & c"), "a &lt; b &amp; c");
eq("< not followed by a tag name is text", s("<p>1 <2 and 3> 2</p>"), "<p>1 &lt;2 and 3&gt; 2</p>");
eq("quote inside an attribute", s('<a title=\'say "hi"\' href="/x">x</a>'), '<a title="say &quot;hi&quot;" href="/x">x</a>');
eq("angle brackets inside an attribute", s('<img alt="<script>" src="/x.png">'), '<img alt="&lt;script&gt;" src="/x.png">');
eq("unquoted attribute value", s("<a href=/x title=t>x</a>"), '<a href="/x" title="t">x</a>');
eq("existing entities are kept as written", s("<p>&copy; &#169; &#xA9;</p>"), "<p>&copy; &#169; &#xA9;</p>");

console.log("\nbalanced — always well-formed");
eq("unclosed elements are closed", s("<p><strong>a<em>b"), "<p><strong>a<em>b</em></strong></p>");
eq("stray end tags are dropped", s("</p>a</strong>"), "a");
eq("misnested end closes up to its match", s("<p><strong>a</p>b"), "<p><strong>a</strong></p>b");
eq("self-closed void", s("a<br/>b<hr />"), "a<br>b<hr>");
eq("upper-case tags", s("<P><B>x</B></P>"), "<p><b>x</b></p>");

console.log("\npaste — Word and Google Docs come out as plain semantic HTML");
const word = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style>p.MsoNormal{margin:0}</style></head><body lang=EN-US>
<!--StartFragment--><p class=MsoNormal><b>Bold</b> and <i>italic</i><o:p></o:p></p>
<p class=MsoListParagraph style='text-indent:-.25in;mso-list:l0 level1 lfo1'><![if !supportLists]><span style='font-family:Symbol'>·<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp; </span></span><![endif]>Item<o:p></o:p></p><!--EndFragment--></body></html>`;
eq("Word: fragment, b/i renamed, o:p and bullets gone", cleanPastedHtml(word), "<p><strong>Bold</strong> and <em>italic</em></p>\n<p>Item</p>");
const docs = `<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1"><p dir="ltr"><span style="font-weight:700;">Heavy</span><span style="font-style:italic;"> slanted</span><span style="text-decoration:underline;"> under</span><span style="vertical-align:super;">2</span></p></b>`;
eq("Docs: wrapper gone, styles become elements", cleanPastedHtml(docs), '<p dir="ltr"><strong>Heavy</strong><em> slanted</em><u> under</u><sup>2</sup></p>');
eq("paste: line-through span", cleanPastedHtml('<span style="text-decoration-line: line-through">x</span>'), "<s>x</s>");
eq("paste: font-weight 400 is not bold", cleanPastedHtml('<span style="font-weight:400">x</span>'), "x");
eq("paste: whole document without markers", cleanPastedHtml("<html><body><p>x</p></body></html>"), "<p>x</p>");
eq("paste: still sanitised", cleanPastedHtml('<p onclick="x">a<script>b</script></p>'), "<p>a</p>");
eq("paste: strike becomes s", cleanPastedHtml("<strike>x</strike>"), "<s>x</s>");
eq("not paste: b stays b", s("<b>x</b>"), "<b>x</b>");

console.log("\nURLs and entities");
eq("isSafeUrl https", isSafeUrl("https://x", "href"), true);
eq("isSafeUrl relative", isSafeUrl("../x", "href"), true);
eq("isSafeUrl javascript", isSafeUrl(" javascript:x", "href"), false);
eq("isSafeUrl data png as href", isSafeUrl("data:image/png;base64,AA==", "href"), false);
eq("isSafeUrl blob as href", isSafeUrl("blob:http://x/1", "href"), false);
eq("decodeEntities", decodeEntities("&lt;&#65;&#x42;&amp;&bogus;"), "<AB&&bogus;");

console.log("\ntextToHtml — a plain-text paste as paragraphs");
eq("paragraphs and line breaks", textToHtml("a\nb\n\nc <d> & e"), "<p>a<br>b</p><p>c &lt;d&gt; &amp; e</p>");
eq("CRLF", textToHtml("a\r\n\r\nb"), "<p>a</p><p>b</p>");

console.log(`\n${checked - failed}/${checked} passed`);
if (failed) process.exit(1);

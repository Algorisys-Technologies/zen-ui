/**
 * A small TeX → MathML converter, for RichText's `math` preview and
 * `renderMath()` — the subset of TeX a question paper uses, rendered by the
 * browser's own MathML (Chrome 109+, Firefox, Safari), so no maths library
 * is downloaded at all.
 *
 *   texToMathML("x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", true)
 *   renderMathInHtml("<p>$a^2$</p>")   // "<p><math …>…</math></p>"
 *
 * Covers: superscripts and subscripts, `\frac` / `\dfrac` / `\tfrac`,
 * `\sqrt` and `\sqrt[n]`, `\left…\right`, `\text` / `\mathrm` / `\mathbf` /
 * `\mathit`, Greek letters, the common relations, operators and arrows, big
 * operators (`\sum`, `\int`, `\prod`, `\lim`, with limits under and over in
 * display mode), function names (`\sin`, `\log`, …), spacing commands and
 * `\overline` / `\hat` / `\vec`. An unknown command renders as its own source
 * in an `<merror>`, so a typo shows where it is rather than taking the
 * equation with it — KaTeX's `throwOnError: false`, which React passes.
 *
 * Not covered (shown as source): matrices and `\begin{…}` environments,
 * `\color`, macros. Written for zen-ui; no third-party code.
 */
/** TeX source → a `<math>` element. `display`: block layout, limits under big operators. */
export declare function texToMathML(tex: string, display?: boolean): string;
/**
 * Render `$…$` (inline) and `$$…$$` (display) in an HTML string as MathML —
 * the same two patterns React's renderMath replaces. The TeX inside is read
 * after HTML entities are decoded, since an editor stores `<` as `&lt;`.
 */
export declare function renderMathInHtml(html: string): string;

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
/** Decode character references (numeric, and the few named ones an attack or a URL needs). */
export declare function decodeEntities(s: string): string;
/**
 * Whether a URL may be written into `href` (`kind: "href"`) or an image's `src`.
 * Browsers ignore tabs, newlines and leading control characters inside a scheme
 * (`java\tscript:`), so those are stripped before it is read. Images may also be
 * inline raster `data:` URIs (what an editor writes with no upload handler);
 * never `data:image/svg+xml`, which can carry script.
 */
export declare function isSafeUrl(url: string, kind: "href" | "src"): boolean;
/**
 * Sanitise an HTML fragment against the rich-text allow-list. Always returns
 * well-formed HTML: every element it opens it closes, in order.
 */
export declare function sanitizeHtml(html: string, options?: SanitizeOptions): string;
/** Clean a clipboard's HTML for the editor — `sanitizeHtml(html, { paste: true })`. */
export declare function cleanPastedHtml(html: string): string;
/**
 * Plain text (a `text/plain` paste) as paragraphs: a blank line starts a new
 * paragraph, a single newline is a `<br>`.
 */
export declare function textToHtml(text: string): string;

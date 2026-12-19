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
export declare const CODE_LANGUAGES: readonly ["javascript", "typescript", "python", "java", "csharp", "go", "rust", "elixir", "ruby", "php", "sql", "html", "css", "json", "yaml", "markdown", "shell", "plaintext"];
export type CodeTokenType = "plain" | "keyword" | "string" | "comment" | "number" | "bracket" | "delimiter" | "tag" | "attribute" | "property" | "variable" | "meta" | "heading" | "emphasis" | "link";
export interface CodeToken {
    type: CodeTokenType;
    text: string;
    /** Brackets only: nesting depth, 0 for the outermost pair. */
    depth?: number;
}
/** A language name as CodeEditor reads it: lower-cased, aliases resolved, unknown → "plaintext". */
export declare function normalizeLanguage(language: string | undefined): string;
/**
 * Tokenize `code` as `language` (a CODE_LANGUAGES name or a common alias; an
 * unknown one reads as plain text). The tokens' texts concatenate to `code`.
 */
export declare function tokenizeCode(code: string, language?: string): CodeToken[];
/** Where comments and strings are, as [start, end) offsets — what editing rules must not treat as code. */
export declare function codeRanges(tokens: readonly CodeToken[], types?: readonly CodeTokenType[]): [number, number][];

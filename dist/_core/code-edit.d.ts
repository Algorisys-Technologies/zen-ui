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
/** The language's line-comment token, or a block pair for languages without one. */
export declare function commentTokens(language: string | undefined): {
    line?: string;
    block?: [string, string];
};
/** Tab. */
export declare function indentSelection(s: EditState, o: EditOptions): EditState;
/** Shift+Tab: every touched line loses up to one level (to the previous tab stop). */
export declare function outdentSelection(s: EditState, o: EditOptions): EditState;
/** Enter. */
export declare function newline(s: EditState, o: EditOptions, language?: string): EditState;
/**
 * A printable character typed with the selection `s`. Returns the new state,
 * or null for "nothing special — let the platform insert it". `inCode(at)`
 * says whether an offset is code rather than a string or comment (quotes do
 * not close themselves inside strings, as Monaco's `notIn`).
 */
export declare function typeCharacter(s: EditState, ch: string, o: EditOptions, language?: string, inCode?: (at: number) => boolean): EditState | null;
/** Backspace. Null: let the platform delete one character. */
export declare function backspace(s: EditState, o: EditOptions): EditState | null;
/** Ctrl+/ — toggle the language's line comment on every touched line (block comment where there is none). */
export declare function toggleComment(s: EditState, language?: string): EditState;
/** Home: to the first non-blank character, or to column 0 when already there. */
export declare function smartHome(text: string, at: number): number;
/**
 * The bracket next to the caret and its partner, as offsets — what Monaco
 * boxes. The bracket after the caret wins over the one before, as there.
 * `skip(i)` marks offsets inside strings and comments.
 */
export declare function matchBracket(text: string, caret: number, skip?: (i: number) => boolean): [number, number] | null;
/**
 * The indentation a text already uses, in spaces — Monaco's
 * `detectIndentation`, simplified: the most common step between consecutive
 * space-indented lines; `fallback` when there is no evidence. `tabs` when
 * more lines start with a tab than with spaces.
 */
export declare function detectIndentation(text: string, fallback: number): {
    tabSize: number;
    insertTabs: boolean;
};
/**
 * Undo / redo over EditStates. Consecutive typing coalesces into one step,
 * broken where Monaco breaks it: at the first whitespace typed after a word
 * (so "ab cd" undoes " cd" then "ab"), and at any other kind of edit.
 */
export declare class EditHistory {
    private undoStack;
    private redoStack;
    private readonly limit;
    constructor(limit?: number);
    /** Record an edit. `kind`: "type" for a typed character (pass `typed`), anything else stands alone. */
    record(before: EditState, after: EditState, kind: string, typed?: string): void;
    undo(): EditState | null;
    redo(): EditState | null;
    clear(): void;
    get canUndo(): boolean;
    get canRedo(): boolean;
}

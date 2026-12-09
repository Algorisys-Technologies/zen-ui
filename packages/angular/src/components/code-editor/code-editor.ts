import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { CODE_LANGUAGES, codeRanges, normalizeLanguage, tokenizeCode, type CodeToken } from "@algorisys/zen-ui-core/code-tokens";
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
} from "@algorisys/zen-ui-core/code-edit";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { EDITOR_MESSAGES } from "@algorisys/zen-ui-core/messages-editor";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";

export { CODE_LANGUAGES };

/** A CODE_LANGUAGES name, or any other string (read as plain text when unknown). */
export type CodeLanguage = (typeof CODE_LANGUAGES)[number] | (string & {});

/**
 * The options CodeEditor reads from `options` — Monaco's names for the same
 * settings, so an options object written for React's editor means the same
 * thing here. Anything else in the object is ignored (there is no Monaco to
 * hand it to).
 */
export interface CodeEditorOptions {
  /** Spaces per level. Default 2, unless `detectIndentation` finds another in the value. */
  tabSize?: number;
  /** false: Tab inserts a tab character. Default true. */
  insertSpaces?: boolean;
  /** Guess the indentation from the first value. Default true (Monaco's default). */
  detectIndentation?: boolean;
  /** "never" turns off closing brackets and quotes as they are typed. */
  autoClosingBrackets?: "always" | "languageDefined" | "never";
  /** "none" turns off the current-line box. */
  renderLineHighlight?: "line" | "all" | "none";
  /** "never" turns off the matching-bracket boxes. */
  matchBrackets?: "always" | "near" | "never";
  /** `{ enabled: false }` paints every bracket in the text colour. */
  bracketPairColorization?: { enabled?: boolean };
  /** Line height in px. Default round(fontSize × 1.35), Monaco's. */
  lineHeight?: number;
  fontFamily?: string;
  [key: string]: unknown;
}

/** What `(mount)` hands a caller that needs the editor itself — React's `onMount(editor, monaco)`. */
export interface CodeEditorHandle {
  /** The <textarea> that holds the text and the caret. */
  readonly textarea: HTMLTextAreaElement;
  getValue(): string;
  /** Replace the text, as one undoable edit. */
  setValue(value: string): void;
  focus(): void;
  getSelection(): { start: number; end: number };
  setSelection(start: number, end?: number): void;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Token class → the CSS class painting it. */
const TOKEN_CLASS: Record<CodeToken["type"], string> = {
  plain: "",
  keyword: "ce-k",
  string: "ce-s",
  comment: "ce-c",
  number: "ce-n",
  bracket: "",
  delimiter: "ce-d",
  tag: "ce-t",
  attribute: "ce-a",
  property: "ce-p",
  variable: "ce-v",
  meta: "ce-m",
  heading: "ce-h",
  emphasis: "ce-e",
  link: "ce-l",
};

/**
 * The colours of Monaco's built-in `vs` and `vs-dark` themes, which React's
 * CodeEditor uses — measured from its demo's rendered tokens, so the same code
 * is the same colours in both bindings. Colour values only; no Monaco source.
 */
const STYLES = `
zen-code-editor .ce-surface, zen-ide-window .ce-surface {
  --ce-bg: #fffffe; --ce-fg: #000000; --ce-k: #0000ff; --ce-s: #a31515; --ce-c: #008000; --ce-n: #098658;
  --ce-d: #000000; --ce-t: #800000; --ce-a: #e50000; --ce-p: #0451a5; --ce-v: #001080; --ce-m: #808080;
  --ce-h: #800000; --ce-l: #0451a5; --ce-b0: #0431fa; --ce-b1: #319331; --ce-b2: #7b3814;
  --ce-gutter: #237893; --ce-gutter-active: #0b216f; --ce-line: #eeeeee; --ce-sel: rgba(173, 214, 255, 0.7);
  --ce-caret: #000000; --ce-match: rgba(0, 100, 0, 0.1); --ce-match-border: #b9b9b9; --ce-mm-slider: rgba(100, 100, 100, 0.2);
}
zen-code-editor .ce-surface[data-theme-mode="dark"], zen-ide-window .ce-surface[data-theme-mode="dark"] {
  --ce-bg: #1e1e1e; --ce-fg: #d4d4d4; --ce-k: #569cd6; --ce-s: #ce9178; --ce-c: #6a9955; --ce-n: #b5cea8;
  --ce-d: #dcdcdc; --ce-t: #569cd6; --ce-a: #9cdcfe; --ce-p: #9cdcfe; --ce-v: #9cdcfe; --ce-m: #dcdcaa;
  --ce-h: #569cd6; --ce-l: #3794ff; --ce-b0: #ffd700; --ce-b1: #da70d6; --ce-b2: #179fff;
  --ce-gutter: #858585; --ce-gutter-active: #c6c6c6; --ce-line: #282828; --ce-sel: rgba(38, 79, 120, 0.75);
  --ce-caret: #aeafad; --ce-match: rgba(0, 100, 0, 0.1); --ce-match-border: #888888; --ce-mm-slider: rgba(121, 121, 121, 0.2);
}
.ce-surface { background: var(--ce-bg); color: var(--ce-fg); }
.ce-code, .ce-input, .ce-gutter {
  font-family: var(--ce-font); font-size: var(--ce-size); line-height: var(--ce-lh);
  font-variant-ligatures: none; tab-size: var(--ce-tab); -moz-tab-size: var(--ce-tab);
}
.ce-code, .ce-input {
  margin: 0; padding: 0; border: 0; white-space: pre; overflow-wrap: normal; word-break: normal; letter-spacing: 0;
}
.ce-code { min-width: 100%; width: max-content; color: var(--ce-fg); pointer-events: none; }
.ce-input {
  position: absolute; inset: 0; width: 100%; height: 100%; resize: none; overflow: hidden; outline: none;
  background: transparent; color: transparent; caret-color: var(--ce-caret);
  -webkit-text-fill-color: transparent;
}
.ce-input::selection { background: var(--ce-sel); }
.ce-k { color: var(--ce-k); } .ce-s { color: var(--ce-s); } .ce-c { color: var(--ce-c); } .ce-n { color: var(--ce-n); }
.ce-d { color: var(--ce-d); } .ce-t { color: var(--ce-t); } .ce-a { color: var(--ce-a); } .ce-p { color: var(--ce-p); }
.ce-v { color: var(--ce-v); } .ce-m { color: var(--ce-m); } .ce-h { color: var(--ce-h); font-weight: bold; }
.ce-e { font-style: italic; } .ce-l { color: var(--ce-l); text-decoration: underline; }
.ce-b0 { color: var(--ce-b0); } .ce-b1 { color: var(--ce-b1); } .ce-b2 { color: var(--ce-b2); }
.ce-match { background: var(--ce-match); box-shadow: inset 0 0 0 1px var(--ce-match-border); }
.ce-gutter { color: var(--ce-gutter); background: var(--ce-bg); }
.ce-gutter > .ce-active { color: var(--ce-gutter-active); }
.ce-current { box-shadow: inset 0 0 0 2px var(--ce-line); }
.ce-minimap-slider { background: var(--ce-mm-slider); }
`;

let measureCanvas: HTMLCanvasElement | undefined;

/**
 * CodeEditor — the Angular port of React's, without Monaco: a transparent
 * <textarea> over a <pre> painted from core's tokenizers, zen-ui's own
 * (packages/core/src/code-tokens.ts) — no third-party code.
 *
 *   <zen-code-editor language="python" [(value)]="code" (run)="runOnServer($event)" />
 *   <zen-code-editor [formControl]="code" />   ·   <zen-code-editor [formField]="f.code" />
 *
 * The textarea is the editor: it holds the text, the caret, the selection, IME
 * composition, spellcheck-off typing and the platform's copy / cut / paste, so
 * a screen reader reads a real multi-line text field. The <pre> under it only
 * paints. The keys Monaco gives an editor are core's rules (core/code-edit.ts,
 * measured against React's Monaco): Tab / Shift+Tab, auto-indent on Enter,
 * closing brackets and quotes, Backspace to the previous tab stop, Ctrl+/ to
 * comment, undo grouped by word, a matching-bracket box, bracket-pair colours,
 * the current line, line numbers, a minimap. Ctrl/Cmd+Enter runs `(run)`.
 *
 * Tab indents; Ctrl+M (Monaco's chord) or Escape then Tab lets Tab move focus
 * instead, so the editor is never a keyboard trap. Read-only lets Tab go.
 *
 * Code is laid out left to right whatever the page's direction, as Monaco does.
 */
@Component({
  selector: "zen-code-editor",
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  providers: [provideValueAccessor(CodeEditor)],
  host: {
    "[class]": "classes()",
    "[attr.name]": "null",
    "[attr.aria-label]": "null",
    "[attr.language]": "null",
    "[attr.height]": "null",
    "[attr.id]": "null",
    "[attr.readOnly]": "null",
    "[attr.theme]": "null",
    "[attr.minimap]": "null",
    "[attr.disabled]": "null",
  },
  template: `
    <div
      class="ce-surface zen-flex"
      dir="ltr"
      [attr.data-theme-mode]="mode()"
      [style.height]="height()"
      [style.--ce-font]="fontFamily()"
      [style.--ce-size.px]="fontSize()"
      [style.--ce-lh.px]="lineHeight()"
      [style.--ce-tab]="indent().tabSize"
      [style.opacity]="isDisabled() ? 0.6 : null"
    >
      <div #scroller class="zen-relative zen-min-w-0 zen-flex-1 zen-overflow-auto" (scroll)="onScroll()">
        <div class="zen-flex zen-min-h-full zen-w-max zen-min-w-full">
          @if (lineNumbers()) {
            <div
              aria-hidden="true"
              class="ce-gutter zen-sticky zen-left-0 zen-z-10 zen-shrink-0 zen-select-none zen-text-right"
              [style.width.px]="gutterWidth()"
              [style.padding-right.px]="26"
            >
              @for (n of lineNos(); track n) {
                <div [class.ce-active]="n === activeLine()">{{ n }}</div>
              }
            </div>
          }
          <div class="zen-relative zen-flex-1">
            @if (showLineHighlight()) {
              <div
                aria-hidden="true"
                class="ce-current zen-pointer-events-none zen-absolute zen-left-0 zen-right-0"
                [style.top.px]="(activeLine() - 1) * lineHeight()"
                [style.height.px]="lineHeight()"
              ></div>
            }
            <pre #code class="ce-code zen-relative" aria-hidden="true"></pre>
            <textarea
              #input
              class="ce-input"
              spellcheck="false"
              autocapitalize="off"
              autocomplete="off"
              wrap="off"
              [attr.autocorrect]="'off'"
              [attr.id]="id() ?? null"
              [attr.name]="name() || null"
              [attr.aria-label]="ariaLabel() ?? locale.t('codeEditor.editor')"
              [attr.aria-invalid]="invalid() || null"
              [attr.aria-readonly]="isReadOnly() || null"
              [attr.data-language]="lang()"
              [readOnly]="isReadOnly()"
              [disabled]="isDisabled()"
              (keydown)="onKeydown($event)"
              (beforeinput)="onBeforeInput($event)"
              (input)="onInput($event)"
              (change)="$event.stopPropagation()"
              (select)="syncCaret()"
              (keyup)="syncCaret()"
              (mouseup)="syncCaret()"
              (focus)="syncCaret()"
              (blur)="onBlur()"
            ></textarea>
          </div>
        </div>
      </div>
      @if (minimap()) {
        <canvas
          #map
          aria-hidden="true"
          class="zen-block zen-shrink-0 zen-cursor-default"
          [style.width.px]="minimapWidth"
          [style.height]="'100%'"
          (pointerdown)="onMinimapPointer($event)"
          (pointermove)="onMinimapPointer($event)"
        ></canvas>
      }
    </div>
  `,
})
export class CodeEditor implements ControlValueAccessor, FormValueControl<string> {
  /** Two-way: `[(value)]`. Emits on every edit, as Monaco's onChange does. */
  readonly value = model<string>("");
  /** Monaco language id. Defaults to `plaintext` so an unset one is never a guess. */
  readonly language = input<CodeLanguage | undefined>("plaintext");
  /** Follows the zen theme when omitted. */
  readonly theme = input<"light" | "dark">();
  /** px. Default 14. */
  readonly fontSize = input(14, { transform: numberAttribute });
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** CSS height for the editor box. Default `"24rem"`. */
  readonly height = input<string>("24rem");
  /** Off by default — it costs horizontal room and helps only in long files. */
  readonly minimap = input(false, { transform: booleanAttribute });
  readonly lineNumbers = input(true, { transform: booleanAttribute });
  /** Monaco's option names for the settings this editor has (see CodeEditorOptions). */
  readonly options = input<CodeEditorOptions>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });

  /** React's `onChange(value)`: every edit. `[(value)]` is the same stream. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the textarea's own native change is stopped at source.
  readonly change = output<string>();
  /** Ctrl/Cmd+Enter, with the current text. */
  readonly run = output<string>();
  /** React's `onMount(editor, monaco)`: the editor, once rendered. There is no `monaco`. */
  readonly mount = output<{ editor: CodeEditorHandle; monaco: null }>();

  protected readonly locale = injectLocale();
  private readonly destroyRef = inject(DestroyRef);
  private readonly inputRef = viewChild.required<ElementRef<HTMLTextAreaElement>>("input");
  private readonly codeRef = viewChild.required<ElementRef<HTMLPreElement>>("code");
  private readonly scrollerRef = viewChild.required<ElementRef<HTMLElement>>("scroller");
  private readonly mapRef = viewChild<ElementRef<HTMLCanvasElement>>("map");

  /** The text as the textarea holds it. */
  protected readonly text = linkedSignal(() => this.value());
  private readonly caret = signal({ start: 0, end: 0 });
  private readonly formDisabled = signal(false);
  private readonly docTheme = signal<"light" | "dark">("light");
  private readonly scroll = signal({ top: 0, height: 0, client: 0 });
  private readonly history = new EditHistory();
  private autoClosed: number[] = [];
  /** The state as `beforeinput` saw it — the selection the platform's edit replaced. */
  private pendingBefore: EditState | null = null;
  /** Ctrl+M / Escape: Tab moves focus instead of indenting. */
  private tabMovesFocus = false;
  private escapeArmed = false;
  /** Indentation detected once, from the first value (Monaco's detectIndentation). */
  private detected: { tabSize: number; insertTabs: boolean } | null = null;

  protected readonly minimapWidth = 80;
  protected readonly lang = computed(() => normalizeLanguage(this.language()));
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isReadOnly = computed(() => this.readOnly());
  protected readonly mode = computed(() => this.theme() ?? this.docTheme());
  protected readonly lineHeight = computed(() => {
    const lh = this.options()?.lineHeight;
    return typeof lh === "number" && lh > 0 ? lh : Math.round(this.fontSize() * 1.35);
  });
  protected readonly fontFamily = computed(() => {
    const f = this.options()?.fontFamily;
    return typeof f === "string" && f ? f : 'Consolas, "Droid Sans Mono", Menlo, Monaco, "Courier New", monospace';
  });
  protected readonly indent = computed<{ tabSize: number; insertTabs: boolean }>(() => {
    const o = this.options() ?? {};
    const tab = typeof o.tabSize === "number" && o.tabSize > 0 ? o.tabSize : 2;
    const insertTabs = o.insertSpaces === false;
    if (o.detectIndentation === false || o.tabSize !== undefined) return { tabSize: tab, insertTabs };
    this.detected ??= detectIndentation(untracked(this.text), tab);
    return this.detected;
  });
  private readonly editOptions = computed<EditOptions>(() => ({
    tabSize: this.indent().tabSize,
    insertTabs: this.indent().insertTabs,
    autoClose: this.options()?.autoClosingBrackets !== "never",
  }));
  protected readonly lineCount = computed(() => this.text().split("\n").length);
  protected readonly lineNos = computed(() => Array.from({ length: this.lineCount() }, (_, i) => i + 1));
  protected readonly activeLine = computed(() => this.text().slice(0, this.caret().end).split("\n").length);
  protected readonly gutterWidth = computed(() => Math.ceil(Math.max(5, String(this.lineCount()).length) * this.charWidth()));
  protected readonly showLineHighlight = computed(() => this.options()?.renderLineHighlight !== "none");
  private readonly tokens = computed(() => tokenizeCode(this.text(), this.lang()));
  private readonly charWidth = signal(8.43);

  protected readonly classes = computed(() =>
    cn("zen-block zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border", this.userClass()),
  );

  /** The two brackets Monaco boxes, when the caret is next to one. */
  private readonly match = computed(() => {
    if (this.options()?.matchBrackets === "never") return null;
    const c = this.caret();
    if (c.start !== c.end) return null;
    const ranges = codeRanges(this.tokens());
    return matchBracket(this.text(), c.start, (i) => ranges.some(([a, b]) => i >= a && i < b));
  });

  /** The painted text: tokens as spans, escaped. Built here, so it never holds caller markup. */
  private readonly painted = computed(() => {
    const colours = this.options()?.bracketPairColorization?.enabled !== false;
    const match = this.match();
    let at = 0;
    let html = "";
    for (const t of this.tokens()) {
      let cls = TOKEN_CLASS[t.type];
      if (t.type === "bracket" && colours) cls = `ce-b${(t.depth ?? 0) % 3}`;
      if (match && t.type === "bracket" && (at === match[0] || at === match[1])) cls = `${cls} ce-match`.trim(); // i18n-ignore (a class name, not text)
      const text = escapeHtml(t.text);
      html += cls ? `<span class="${cls}">${text}</span>` : text; // i18n-ignore (escaped token markup, not text)
      at += t.text.length;
    }
    // A trailing newline is a line the textarea shows; give the <pre> one too.
    return html + (this.text().endsWith("\n") || this.text() === "" ? " " : "");
  });

  private onChangeFn: (v: string) => void = () => {};
  private onTouchedFn: () => void = () => {};

  constructor() {
    registerMessages(EDITOR_MESSAGES);
    afterRenderEffect({
      write: () => {
        // Safe: painted() is escaped token text in spans whose classes are ours.
        this.codeRef().nativeElement.innerHTML = this.painted();
      },
    });
    // Push a value that came from outside (the model, a form) into the textarea.
    afterRenderEffect({
      write: () => {
        const v = this.text();
        const el = this.inputRef().nativeElement;
        if (el.value !== v) {
          const { selectionStart, selectionEnd } = el;
          el.value = v;
          if (document.activeElement === el) el.setSelectionRange(Math.min(selectionStart, v.length), Math.min(selectionEnd, v.length));
        }
      },
    });
    afterRenderEffect({
      read: () => {
        if (!this.minimap()) return;
        this.painted();
        this.mode();
        this.scroll();
        untracked(() => this.drawMinimap());
      },
    });
    afterNextRender(() => {
      this.measureChar();
      if (typeof MutationObserver !== "undefined") {
        const readTheme = () => this.docTheme.set(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
        readTheme();
        const mo = new MutationObserver(readTheme);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        this.destroyRef.onDestroy(() => mo.disconnect());
      }
      const onSel = () => {
        if (document.activeElement === this.inputRef().nativeElement) this.syncCaret();
      };
      document.addEventListener("selectionchange", onSel);
      this.destroyRef.onDestroy(() => document.removeEventListener("selectionchange", onSel));
      this.onScroll();
      this.mount.emit({ editor: this.handle(), monaco: null });
    });
  }

  /** The editor, as `(mount)` gives it. */
  handle(): CodeEditorHandle {
    const el = this.inputRef().nativeElement;
    return {
      textarea: el,
      getValue: () => this.text(),
      setValue: (v: string) => this.apply({ text: v, start: v.length, end: v.length }, "external"),
      focus: () => el.focus(),
      getSelection: () => ({ start: el.selectionStart, end: el.selectionEnd }),
      setSelection: (start: number, end = start) => {
        el.setSelectionRange(start, end);
        this.syncCaret();
      },
    };
  }

  /** Focus the editor. */
  focus(): void {
    this.inputRef().nativeElement.focus();
  }

  private state(): EditState {
    const el = this.inputRef().nativeElement;
    return { text: el.value, start: el.selectionStart, end: el.selectionEnd, autoClosed: this.autoClosed };
  }

  /** Commit a state the editor computed: textarea, caret, history, value. */
  private apply(next: EditState, kind: string, typed = ""): void {
    const before = { ...this.state(), autoClosed: undefined };
    const el = this.inputRef().nativeElement;
    el.value = next.text;
    el.setSelectionRange(next.start, next.end);
    this.autoClosed = next.autoClosed ?? [];
    this.history.record(before, { ...next, autoClosed: undefined }, kind, typed);
    this.commit(next.text);
    this.syncCaret();
    this.revealCaret();
  }

  private commit(text: string): void {
    if (text === untracked(this.text)) return;
    this.text.set(text);
    this.value.set(text);
    this.change.emit(text);
    this.onChangeFn(text);
  }

  protected syncCaret(): void {
    const el = this.inputRef().nativeElement;
    const c = this.caret();
    if (c.start !== el.selectionStart || c.end !== el.selectionEnd) this.caret.set({ start: el.selectionStart, end: el.selectionEnd });
  }

  private editable(): boolean {
    return !this.isReadOnly() && !this.isDisabled();
  }

  protected onKeydown(e: KeyboardEvent): void {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key === "Enter") {
      e.preventDefault();
      this.run.emit(this.text());
      return;
    }
    if (e.key === "Escape") {
      this.escapeArmed = true;
      return;
    }
    if (mod && !e.shiftKey && (e.key === "m" || e.key === "M")) {
      e.preventDefault();
      this.tabMovesFocus = !this.tabMovesFocus;
      return;
    }
    const armed = this.escapeArmed;
    this.escapeArmed = false;
    if (e.key === "Home" && !mod && !e.altKey) {
      const s = this.state();
      const to = smartHome(s.text, s.end);
      e.preventDefault();
      const el = this.inputRef().nativeElement;
      if (e.shiftKey) el.setSelectionRange(Math.min(s.start, to), Math.max(s.start === s.end ? s.end : s.start, to), to < s.start ? "backward" : "forward");
      else el.setSelectionRange(to, to);
      this.syncCaret();
      this.revealCaret();
      return;
    }
    if (mod && !e.altKey && (e.key === "z" || e.key === "Z" || e.key === "y")) {
      e.preventDefault();
      if (this.editable()) this.undoRedo(e.key === "y" || e.shiftKey ? "redo" : "undo");
      return;
    }
    if (!this.editable()) return;
    if (e.key === "Tab" && !mod && !e.altKey) {
      if (this.tabMovesFocus || armed) return;
      e.preventDefault();
      const s = this.state();
      this.apply(e.shiftKey ? outdentSelection(s, this.editOptions()) : indentSelection(s, this.editOptions()), "indent");
      return;
    }
    if (mod && (e.key === "/" || e.code === "Slash")) {
      e.preventDefault();
      this.apply(toggleComment(this.state(), this.lang()), "comment");
      return;
    }
    if (e.key === "Enter" && !mod && !e.altKey && !e.isComposing) {
      e.preventDefault();
      this.apply(newline(this.state(), this.editOptions(), this.lang()), "type", "\n");
      return;
    }
    if (e.key === "Backspace" && !mod && !e.altKey) {
      const next = backspace(this.state(), this.editOptions());
      if (next) {
        e.preventDefault();
        this.apply(next, "delete");
      }
    }
  }

  protected onBeforeInput(e: InputEvent): void {
    this.pendingBefore = this.state();
    if (e.inputType === "historyUndo" || e.inputType === "historyRedo") {
      e.preventDefault();
      if (this.editable()) this.undoRedo(e.inputType === "historyUndo" ? "undo" : "redo");
      return;
    }
    if (e.inputType !== "insertText" || !e.data || [...e.data].length !== 1 || e.isComposing || !this.editable()) return;
    const ranges = codeRanges(this.tokens());
    const inCode = (at: number) => !ranges.some(([a, b]) => at > a && at < b);
    const next = typeCharacter(this.state(), e.data, this.editOptions(), this.lang(), inCode);
    if (next) {
      e.preventDefault();
      this.apply(next, "type", e.data);
    }
  }

  /** An edit the platform made (typing, delete, paste, cut, drop, IME). */
  protected onInput(e: Event): void {
    const el = this.inputRef().nativeElement;
    const ie = e as InputEvent;
    const before: EditState = this.pendingBefore ?? { text: untracked(this.text), start: this.caret().start, end: this.caret().end };
    this.pendingBefore = null;
    const typed = ie.inputType === "insertText" ? ie.data ?? "" : "";
    // Plain typing in front of auto-inserted closers moves them; anything else forgets them.
    const delta = el.value.length - before.text.length;
    this.autoClosed = typed && delta > 0 ? this.autoClosed.map((a) => (a >= before.start ? a + delta : a)) : [];
    this.history.record({ ...before, autoClosed: undefined }, { text: el.value, start: el.selectionStart, end: el.selectionEnd }, typed ? "type" : ie.inputType || "edit", typed);
    this.commit(el.value);
    this.syncCaret();
    this.revealCaret();
  }

  private undoRedo(which: "undo" | "redo"): void {
    const s = which === "undo" ? this.history.undo() : this.history.redo();
    if (!s) return;
    const el = this.inputRef().nativeElement;
    el.value = s.text;
    el.setSelectionRange(s.start, s.end);
    this.autoClosed = [];
    this.commit(s.text);
    this.syncCaret();
    this.revealCaret();
  }

  protected onBlur(): void {
    this.touched.set(true);
    this.onTouchedFn();
  }

  protected onScroll(): void {
    const el = this.scrollerRef().nativeElement;
    this.scroll.set({ top: el.scrollTop, height: el.scrollHeight, client: el.clientHeight });
  }

  private measureChar(): void {
    measureCanvas ??= document.createElement("canvas");
    const ctx = measureCanvas.getContext("2d");
    if (!ctx) return;
    const cs = getComputedStyle(this.codeRef().nativeElement);
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
    const w = ctx.measureText("MMMMMMMMMM").width / 10;
    if (w > 0) this.charWidth.set(w);
  }

  /** Keep the caret inside the scroller after an edit the editor made itself. */
  private revealCaret(): void {
    const sc = this.scrollerRef()?.nativeElement;
    if (!sc) return;
    const el = this.inputRef().nativeElement;
    const before = el.value.slice(0, el.selectionEnd);
    const line = before.split("\n").length - 1;
    const col = before.length - before.lastIndexOf("\n") - 1;
    const lh = this.lineHeight();
    const top = line * lh;
    if (top < sc.scrollTop) sc.scrollTop = top;
    else if (top + lh > sc.scrollTop + sc.clientHeight) sc.scrollTop = top + lh - sc.clientHeight;
    const gutter = this.lineNumbers() ? this.gutterWidth() + 26 : 0;
    const x = col * this.charWidth();
    const visible = sc.clientWidth - gutter;
    if (x < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - 20);
    else if (x > sc.scrollLeft + visible - 20) sc.scrollLeft = x - visible + 40;
  }

  /** The minimap: each line 2px high, each character 1px wide, in its token colour; the slider marks the view. */
  private drawMinimap(): void {
    const canvas = this.mapRef()?.nativeElement;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = this.minimapWidth;
    const h = canvas.clientHeight;
    if (h === 0) return;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const cs = getComputedStyle(canvas.parentElement!);
    const colourOf = (t: CodeToken) => {
      const v = t.type === "bracket" ? `--ce-b${(t.depth ?? 0) % 3}` : TOKEN_CLASS[t.type] ? `--${TOKEN_CLASS[t.type]}` : "--ce-fg";
      return cs.getPropertyValue(v).trim() || cs.color;
    };
    ctx.fillStyle = cs.getPropertyValue("--ce-bg").trim() || "#fff";
    ctx.fillRect(0, 0, w, h);
    const lines = this.lineCount();
    const { top, height, client } = this.scroll();
    const lh = this.lineHeight();
    const total = lines * 2;
    const offset = total > h && height > client ? ((top / (height - client)) * (total - h)) : 0;
    ctx.globalAlpha = 0.6;
    let line = 0;
    let col = 0;
    for (const t of this.tokens()) {
      const parts = t.text.split("\n");
      parts.forEach((part, k) => {
        if (k > 0) {
          line++;
          col = 0;
        }
        const y = line * 2 - offset;
        if (y < -2 || y > h) {
          col += part.length;
          return;
        }
        ctx.fillStyle = colourOf(t);
        for (const run of part.matchAll(/\S+/g)) ctx.fillRect(4 + col + run.index!, y, run[0].length, 2);
        col += part.length;
      });
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = cs.getPropertyValue("--ce-mm-slider").trim() || "rgba(100,100,100,0.2)";
    ctx.fillRect(0, (top / lh) * 2 - offset, w, Math.max(4, (client / lh) * 2));
  }

  protected onMinimapPointer(e: PointerEvent): void {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    const canvas = e.currentTarget as HTMLCanvasElement;
    const sc = this.scrollerRef().nativeElement;
    const { top, height, client } = this.scroll();
    const total = this.lineCount() * 2;
    const h = canvas.clientHeight;
    const offset = total > h && height > client ? ((top / (height - client)) * (total - h)) : 0;
    const y = e.clientY - canvas.getBoundingClientRect().top + offset;
    sc.scrollTop = Math.max(0, (y / 2) * this.lineHeight() - client / 2);
    this.onScroll();
  }

  writeValue(v: unknown): void {
    const s = typeof v === "string" ? v : "";
    this.text.set(s);
    this.value.set(s);
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}

export interface CodeFile {
  /** Unique; also the display name. Use a path for a tree, e.g. `src/app.ts`. */
  path: string;
  content: string;
  language?: CodeLanguage;
  /** Shows an "RO" badge and locks the editor on this file. */
  readOnly?: boolean;
}

/**
 * IDEWindow — a file list beside a CodeEditor, the Angular port of React's.
 *
 *   <zen-ide-window [files]="files" (fileChange)="update($event.path, $event.content)">
 *     <button zenButton size="sm" toolbar>Run tests</button>
 *   </zen-ide-window>
 *
 * A flat list rather than a folder tree, as in React. Switching files
 * remounts the editor, so Ctrl+Z in one file cannot undo an edit in another.
 * The editor settings (`theme`, `fontSize`, `height`, `minimap`,
 * `lineNumbers`, `options`) pass through; `(run)` and `(mount)` come back out.
 */
@Component({
  selector: "zen-ide-window",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CodeEditor],
  host: { "[class]": "classes()", "[attr.height]": "null", "[attr.theme]": "null", "[attr.minimap]": "null" },
  template: `
    <nav
      [attr.aria-label]="locale.t('codeEditor.files')"
      class="zen-w-48 zen-shrink-0 zen-overflow-y-auto zen-border-e zen-border-zen-border zen-bg-zen-muted"
      [style.height]="height()"
    >
      <ul class="zen-m-0 zen-list-none zen-p-1">
        @for (f of files(); track f.path) {
          <li>
            <button
              type="button"
              [attr.aria-current]="f.path === current() ? 'true' : null"
              (click)="select(f.path)"
              [class]="itemClasses(f.path === current())"
            >
              <span class="zen-min-w-0 zen-flex-1 zen-truncate">{{ f.path }}</span>
              @if (f.readOnly) {
                <span
                  class="zen-shrink-0 zen-rounded-zen-sm zen-bg-zen-muted zen-px-1 zen-text-[0.625rem] zen-text-zen-muted-fg"
                  [attr.title]="locale.t('codeEditor.readOnly')"
                  >{{ locale.t("codeEditor.readOnlyBadge") }}</span
                >
              }
            </button>
          </li>
        }
      </ul>
    </nav>

    <div class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col">
      <div class="zen-flex zen-items-center zen-gap-2 zen-border-b zen-border-zen-border zen-px-2 zen-py-1 empty:zen-hidden"><ng-content select="[toolbar]" /></div>
      @for (f of active(); track f.path) {
        <zen-code-editor
          [value]="f.content"
          [language]="f.language"
          [readOnly]="!!f.readOnly"
          [theme]="theme()"
          [fontSize]="fontSize()"
          [height]="height()"
          [minimap]="minimap()"
          [lineNumbers]="lineNumbers()"
          [options]="options()"
          (change)="fileChange.emit({ path: f.path, content: $event })"
          (run)="run.emit($event)"
          (mount)="mount.emit($event)"
          class="zen-rounded-none zen-border-0"
        />
      }
    </div>
  `,
})
export class IDEWindow {
  readonly files = input.required<CodeFile[]>();
  /** Two-way `[(activePath)]`: React's controlled `activePath` with `onActivePathChange`. */
  readonly activePath = model<string | undefined>(undefined);
  readonly defaultActivePath = input<string>();
  readonly theme = input<"light" | "dark">();
  readonly fontSize = input(14, { transform: numberAttribute });
  readonly height = input<string>("24rem");
  readonly minimap = input(false, { transform: booleanAttribute });
  readonly lineNumbers = input(true, { transform: booleanAttribute });
  readonly options = input<CodeEditorOptions>();
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onFileChange(path, content)`, as one object. */
  readonly fileChange = output<{ path: string; content: string }>();
  readonly run = output<string>();
  readonly mount = output<{ editor: CodeEditorHandle; monaco: null }>();

  protected readonly locale = injectLocale();

  protected readonly current = computed(() => this.activePath() ?? this.defaultActivePath() ?? this.files()[0]?.path ?? "");
  /** The file on show, as a one-item list so a switch remounts the editor (React's `key={file.path}`). */
  protected readonly active = computed(() => {
    const files = this.files();
    const file = files.find((f) => f.path === this.current()) ?? files[0];
    return file ? [file] : [];
  });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border", this.userClass()),
  );

  protected itemClasses(active: boolean): string {
    return cn(
      "zen-flex zen-w-full zen-items-center zen-gap-1 zen-rounded-zen-sm zen-px-2 zen-py-1 zen-text-start zen-text-xs",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      active ? "zen-bg-zen-background zen-font-medium zen-text-zen-foreground" : "zen-text-zen-muted-fg hover:zen-text-zen-foreground",
    );
  }

  protected select(path: string): void {
    this.activePath.set(path);
  }
}

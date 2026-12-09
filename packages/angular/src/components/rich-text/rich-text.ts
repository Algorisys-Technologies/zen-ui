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
  model,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { cleanPastedHtml, isSafeUrl, sanitizeHtml, textToHtml } from "@algorisys/zen-ui-core/html-sanitize";
import { renderMathInHtml } from "@algorisys/zen-ui-core/tex-mathml";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { EDITOR_MESSAGES } from "@algorisys/zen-ui-core/messages-editor";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { rovingFocus } from "../../lib/roving-focus";
import { uniqueId } from "../../lib/id";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import {
  alignAt,
  applyLink,
  blockAt,
  clearFormatting,
  ensureBlocks,
  indentItems,
  insertFragment,
  insertLineBreak,
  insertRule,
  insertWithMarks,
  linkAt,
  markActive,
  outdentItems,
  placeCaret,
  rangeIn,
  removeLink,
  restoreSelection,
  saveSelection,
  select,
  serialize,
  setAlign,
  setBlock,
  splitBlock,
  toggleList,
  toggleMark,
  type Align,
  type BlockTag,
  type MarkTag,
  type SelectionPath,
} from "./rich-text-dom";

/**
 * The editor settings RichText reads from `config` — Jodit's own option names,
 * so a config written for React's RichText means the same here. Anything else
 * in the object is ignored (there is no Jodit to hand it to).
 */
export interface RichTextConfig {
  /** Not editable; the toolbar is disabled. */
  readonly?: boolean;
  /** false hides the toolbar. */
  toolbar?: boolean;
  /** Which buttons, in order (Jodit's names: "bold", "ul", "paragraph", "link", …). */
  buttons?: readonly RichTextButton[] | string;
  /** px, or a CSS length. Default 100 (Jodit's). */
  minHeight?: number | string;
  /** px, or a CSS length: a fixed height that scrolls. */
  height?: number | string;
  /** Jodit's `direction`: the editing surface's direction ("" follows the page). */
  direction?: "" | "ltr" | "rtl";
  /** Jodit's placeholder (the `placeholder` input wins). */
  placeholder?: string;
  [key: string]: unknown;
}

export type RichTextButton =
  | "bold" | "italic" | "underline" | "strikethrough" | "eraser" | "ul" | "ol" | "paragraph" | "superscript"
  | "subscript" | "image" | "hr" | "link" | "indent" | "outdent" | "left" | "undo" | "redo" | "source" | "fullsize" | "|";

/** Jodit's default order, cut to the buttons this editor has. */
const DEFAULT_BUTTONS: readonly RichTextButton[] = [
  "bold", "italic", "underline", "strikethrough", "eraser", "|", "ul", "ol", "|", "paragraph", "superscript", "subscript", "|",
  "image", "hr", "link", "|", "indent", "outdent", "left", "|", "undo", "redo", "|", "source", "fullsize",
];

const MARKS: Partial<Record<RichTextButton, MarkTag>> = {
  bold: "strong", italic: "em", underline: "u", strikethrough: "s", superscript: "sup", subscript: "sub",
};

/** Content styles: what the editor's (and the preview's) blocks look like. Only inside .rt-content. */
const STYLES = `
.rt-content { outline: none; overflow-wrap: anywhere; }
.rt-content > :first-child { margin-top: 0; }
.rt-content > :last-child { margin-bottom: 0; }
.rt-content p { margin: 0 0 0.75em; }
.rt-content h1 { font-size: 2em; font-weight: 700; line-height: 1.2; margin: 0.67em 0; }
.rt-content h2 { font-size: 1.5em; font-weight: 700; line-height: 1.25; margin: 0.75em 0; }
.rt-content h3 { font-size: 1.17em; font-weight: 700; margin: 0.83em 0; }
.rt-content h4 { font-size: 1em; font-weight: 700; margin: 1em 0; }
.rt-content ul { list-style: disc; padding-inline-start: 1.75em; margin: 0 0 0.75em; }
.rt-content ol { list-style: decimal; padding-inline-start: 1.75em; margin: 0 0 0.75em; }
.rt-content li > ul, .rt-content li > ol { margin: 0; }
.rt-content ul ul { list-style: circle; }
.rt-content blockquote { margin: 0 0 0.75em; padding-inline-start: 0.75em; border-inline-start: 3px solid var(--zen-color-border); color: var(--zen-color-muted-fg); }
.rt-content pre { margin: 0 0 0.75em; padding: 0.5em 0.75em; border-radius: var(--zen-radius-sm, 4px); background: var(--zen-color-muted); font-family: var(--zen-font-mono); font-size: 0.875em; white-space: pre-wrap; }
.rt-content code { font-family: var(--zen-font-mono); font-size: 0.875em; }
.rt-content a { color: var(--zen-color-primary); text-decoration: underline; }
.rt-content img { max-width: 100%; height: auto; }
.rt-content hr { border: 0; border-top: 1px solid var(--zen-color-border); margin: 1em 0; }
.rt-content strong, .rt-content b { font-weight: 700; }
.rt-content em, .rt-content i { font-style: italic; }
.rt-content sub, .rt-content sup { font-size: 0.75em; line-height: 0; }
.rt-content math[display="block"] { margin: 0.5em 0; }
`;

const BUTTON_CLASS = [
  "zen-inline-flex zen-h-8 zen-min-w-8 zen-shrink-0 zen-items-center zen-justify-center zen-gap-0.5 zen-rounded-zen-sm zen-px-1.5",
  "zen-border-0 zen-bg-transparent zen-text-sm zen-text-zen-foreground zen-cursor-pointer",
  "hover:zen-bg-zen-muted data-[state=on]:zen-bg-zen-primary-soft data-[state=on]:zen-text-zen-primary-soft-fg",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  "disabled:zen-cursor-not-allowed disabled:zen-opacity-40",
];

interface Snapshot {
  html: string;
  sel: SelectionPath | null;
}

/**
 * RichText — the Angular port of React's, written without Jodit: a
 * `contenteditable` surface and a toolbar, every command a Selection / Range
 * operation (./rich-text-dom.ts), HTML in and out through core's allow-list
 * sanitiser. No third-party code, no `document.execCommand`.
 *
 *   <zen-rich-text [(value)]="html" placeholder="Write something…" />
 *   <zen-rich-text [formControl]="body" />  ·  <zen-rich-text [formField]="f.body" />
 *
 * As React's: `(change)` / the value fire on BLUR (Jodit's commit point), not
 * per keystroke; `[onImageUpload]` turns an inserted, pasted or dropped image
 * into a URL instead of a base64 data URI; `math` shows the `$…$` / `$$…$$` in
 * the value rendered beneath the editor (as MathML, core/tex-mathml.ts, where
 * React loads KaTeX); `config` takes Jodit's names for what exists here.
 *
 * What this adds: the toolbar is a real role="toolbar" with one tab stop and
 * arrow keys (RTL-aware), each toggle says aria-pressed; paste is cleaned of
 * Word / Google Docs markup; the value is sanitised both ways; undo / redo
 * cover the toolbar's commands as well as typing.
 */
@Component({
  selector: "zen-rich-text",
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  imports: [DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, Popover, PopoverTrigger, PopoverContent],
  providers: [provideValueAccessor(RichText)],
  host: {
    "[class]": "classes()",
    "[attr.placeholder]": "null",
    "[attr.aria-label]": "null",
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.math]": "null",
    "[attr.disabled]": "null",
  },
  template: `
    <div
      #frame
      [class]="frameClasses()"
      [attr.data-fullsize]="fullsize() || null"
      (focusout)="onFocusOut($event)"
    >
      @if (showToolbar()) {
        <div
          #toolbar
          role="toolbar"
          aria-orientation="horizontal"
          [attr.aria-label]="locale.t('richText.toolbar')"
          [attr.aria-controls]="editorId"
          class="zen-flex zen-flex-wrap zen-items-center zen-gap-0.5 zen-border-b zen-border-zen-border zen-bg-zen-muted/40 zen-p-1"
        >
          @for (b of buttons(); track $index) {
            @switch (b) {
              @case ("|") {
                <span aria-hidden="true" class="zen-mx-0.5 zen-h-5 zen-w-px zen-shrink-0 zen-bg-zen-border"></span>
              }
              @case ("paragraph") {
                <zen-dropdown-menu (openChange)="onMenuOpen($event)">
                  <button
                    type="button"
                    zenDropdownMenuTrigger
                    data-rt-item
                    [class]="buttonClass"
                    [disabled]="locked()"
                    [attr.aria-label]="locale.t('richText.paragraph')"
                    (mousedown)="$event.preventDefault()"
                  >
                    <span aria-hidden="true" class="zen-text-xs zen-font-medium">{{ formatLabel() }}</span>
                    <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="m4 6 4 4 4-4" /></svg>
                  </button>
                  <ng-template zenDropdownMenuContent align="start">
                    <zen-dropdown-menu-item (select)="formatBlock('p')">{{ locale.t("richText.formatNormal") }}</zen-dropdown-menu-item>
                    @for (level of headingLevels; track level) {
                      <zen-dropdown-menu-item (select)="formatBlock($any('h' + level))">{{ locale.t("richText.formatHeading", { level: level }) }}</zen-dropdown-menu-item>
                    }
                    <zen-dropdown-menu-item (select)="formatBlock('blockquote')">{{ locale.t("richText.formatQuote") }}</zen-dropdown-menu-item>
                    <zen-dropdown-menu-item (select)="formatBlock('pre')">{{ locale.t("richText.formatCode") }}</zen-dropdown-menu-item>
                  </ng-template>
                </zen-dropdown-menu>
              }
              @case ("left") {
                <zen-dropdown-menu (openChange)="onMenuOpen($event)">
                  <button
                    type="button"
                    zenDropdownMenuTrigger
                    data-rt-item
                    [class]="buttonClass"
                    [disabled]="locked()"
                    [attr.aria-label]="alignLabel()"
                    (mousedown)="$event.preventDefault()"
                  >
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                      @switch (align()) {
                        @case ("center") { <path d="M2 3.5h12M4 6.5h8M2 9.5h12M4 12.5h8" /> }
                        @case ("right") { <path d="M2 3.5h12M6 6.5h8M2 9.5h12M6 12.5h8" /> }
                        @case ("justify") { <path d="M2 3.5h12M2 6.5h12M2 9.5h12M2 12.5h12" /> }
                        @default { <path d="M2 3.5h12M2 6.5h8M2 9.5h12M2 12.5h8" /> }
                      }
                    </svg>
                    <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="m4 6 4 4 4-4" /></svg>
                  </button>
                  <ng-template zenDropdownMenuContent align="start">
                    <zen-dropdown-menu-item (select)="alignBlocks('left')">{{ locale.t("richText.alignLeft") }}</zen-dropdown-menu-item>
                    <zen-dropdown-menu-item (select)="alignBlocks('center')">{{ locale.t("richText.alignCenter") }}</zen-dropdown-menu-item>
                    <zen-dropdown-menu-item (select)="alignBlocks('right')">{{ locale.t("richText.alignRight") }}</zen-dropdown-menu-item>
                    <zen-dropdown-menu-item (select)="alignBlocks('justify')">{{ locale.t("richText.alignJustify") }}</zen-dropdown-menu-item>
                  </ng-template>
                </zen-dropdown-menu>
              }
              @case ("link") {
                <zen-popover [(open)]="linkOpen">
                  <button
                    type="button"
                    zenPopoverTrigger
                    data-rt-item
                    [class]="buttonClass"
                    [disabled]="locked()"
                    [attr.aria-label]="locale.t('richText.link')"
                    [attr.data-state]="inLink() ? 'on' : 'off'"
                    (mousedown)="$event.preventDefault()"
                    (click)="prepareLink()"
                  >
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6.5 9.5a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.8.8" /><path d="M9.5 6.5a3 3 0 0 0-4.2 0L3.2 8.6a3 3 0 0 0 4.2 4.2l.8-.8" /></svg>
                  </button>
                  <ng-template zenPopoverContent align="start" panelClass="zen-w-72 zen-p-3" (closeAutoFocus)="onLinkClosed($event)">
                    <form class="zen-flex zen-flex-col zen-gap-2" (submit)="$event.preventDefault(); submitLink()">
                      <label class="zen-flex zen-flex-col zen-gap-1 zen-text-xs zen-font-medium">
                        {{ locale.t("richText.linkUrl") }}
                        <input
                          #linkInput
                          type="url"
                          class="zen-h-8 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-2 zen-text-sm zen-font-normal"
                          [value]="linkUrl()"
                          (input)="linkUrl.set($any($event.target).value)"
                          (change)="$event.stopPropagation()"
                        />
                      </label>
                      <label class="zen-flex zen-items-center zen-gap-2 zen-text-xs">
                        <input type="checkbox" [checked]="linkNewTab()" (change)="$event.stopPropagation(); linkNewTab.set($any($event.target).checked)" />
                        {{ locale.t("richText.linkNewTab") }}
                      </label>
                      <div class="zen-flex zen-justify-end zen-gap-2">
                        @if (inLink()) {
                          <button type="button" class="zen-h-8 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-3 zen-text-sm" (click)="unlink()">{{ locale.t("richText.unlink") }}</button>
                        }
                        <button type="submit" class="zen-h-8 zen-rounded-zen-sm zen-border-0 zen-bg-zen-primary zen-px-3 zen-text-sm zen-text-zen-primary-fg">{{ locale.t("richText.linkApply") }}</button>
                      </div>
                    </form>
                  </ng-template>
                </zen-popover>
              }
              @default {
                <button
                  type="button"
                  data-rt-item
                  [attr.data-rt-cmd]="b"
                  [class]="buttonClass"
                  [disabled]="disabledFor(b)"
                  [attr.aria-label]="labelFor(b)"
                  [attr.aria-pressed]="isToggle(b) ? pressed(b) : null"
                  [attr.data-state]="pressed(b) ? 'on' : 'off'"
                  (mousedown)="$event.preventDefault()"
                  (click)="run(b)"
                >
                  @switch (b) {
                    @case ("bold") { <span aria-hidden="true" class="zen-font-bold">B</span> }
                    @case ("italic") { <span aria-hidden="true" class="zen-font-serif zen-italic">I</span> }
                    @case ("underline") { <span aria-hidden="true" class="zen-underline">U</span> }
                    @case ("strikethrough") { <span aria-hidden="true" class="zen-line-through">S</span> }
                    @case ("superscript") { <span aria-hidden="true" class="zen-text-xs">x<sup>2</sup></span> }
                    @case ("subscript") { <span aria-hidden="true" class="zen-text-xs">x<sub>2</sub></span> }
                    @case ("eraser") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2.5 10.5 8.5 4.5l4 4-4 4h-3z" /><path d="M6.5 14.5h7" /></svg>
                    }
                    @case ("ul") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 4h8M6 8h8M6 12h8" /><circle cx="2.5" cy="4" r="1" fill="currentColor" stroke="none" /><circle cx="2.5" cy="8" r="1" fill="currentColor" stroke="none" /><circle cx="2.5" cy="12" r="1" fill="currentColor" stroke="none" /></svg>
                    }
                    @case ("ol") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 4h8M6 8h8M6 12h8M2 2.5h1v3M1.8 9.5c.4-.6 1.7-.6 1.7.2 0 .7-1.7 1.3-1.7 2.3h1.8" /></svg>
                    }
                    @case ("image") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10" rx="1" /><circle cx="5.5" cy="6.5" r="1" /><path d="m14 11-3.5-3.5L4 13" /></svg>
                    }
                    @case ("hr") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 8h12" /></svg>
                    }
                    @case ("indent") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h7M7 8h7M7 12h7M2 6l2 2-2 2" /></svg>
                    }
                    @case ("outdent") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h7M7 8h7M7 12h7M4 6 2 8l2 2" /></svg>
                    }
                    @case ("undo") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5 2 6.5l3 3" /><path d="M2 6.5h7.5a3.5 3.5 0 0 1 0 7H7" /></svg>
                    }
                    @case ("redo") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m11 3.5 3 3-3 3" /><path d="M14 6.5H6.5a3.5 3.5 0 0 0 0 7H9" /></svg>
                    }
                    @case ("source") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4 1.5 8 5 12M11 4l3.5 4-3.5 4M9.5 2.5l-3 11" /></svg>
                    }
                    @case ("fullsize") {
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" /></svg>
                    }
                  }
                </button>
              }
            }
          }
          <input
            #fileInput
            type="file"
            accept="image/*"
            hidden
            (change)="$event.stopPropagation(); onFilePicked($event)"
          />
        </div>
      }
      <div class="zen-relative">
        @if (sourceMode()) {
          <textarea
            #source
            class="zen-block zen-w-full zen-resize-y zen-border-0 zen-bg-zen-background zen-p-2 zen-font-mono zen-text-sm zen-text-zen-foreground focus:zen-outline-none"
            [attr.aria-label]="locale.t('richText.sourceLabel')"
            [style.min-height]="minHeight()"
            [value]="sourceText()"
            (input)="sourceText.set($any($event.target).value)"
            (change)="$event.stopPropagation()"
          ></textarea>
        }
        <div
          #editable
          class="rt-content zen-block zen-w-full zen-overflow-auto zen-p-2 zen-text-base zen-text-zen-foreground"
          [class.zen-hidden]="sourceMode()"
          [attr.id]="editorId"
          role="textbox"
          aria-multiline="true"
          [attr.aria-label]="ariaLabel() ?? placeholderText() ?? locale.t('richText.editor')"
          [attr.aria-placeholder]="placeholderText() ?? null"
          [attr.aria-readonly]="readOnly() || null"
          [attr.aria-invalid]="invalid() || null"
          [attr.aria-disabled]="isDisabled() || null"
          [attr.contenteditable]="readOnly() || isDisabled() ? 'false' : 'true'"
          [attr.dir]="config()?.direction || null"
          spellcheck="true"
          tabindex="0"
          [style.min-height]="minHeight()"
          [style.height]="fixedHeight()"
          (beforeinput)="onBeforeInput($event)"
          (input)="onInput($event)"
          (keydown)="onKeydown($event)"
          (paste)="onPaste($event)"
          (drop)="onDrop($event)"
        ></div>
        @if (empty() && !sourceMode() && placeholderText()) {
          <span
            aria-hidden="true"
            class="zen-pointer-events-none zen-absolute zen-start-2 zen-top-2 zen-select-none zen-text-base zen-text-zen-muted-fg"
            >{{ placeholderText() }}</span
          >
        }
      </div>
    </div>

    @if (math()) {
      <figure class="zen-mt-2 zen-m-0 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-p-3">
        <figcaption class="zen-mb-1 zen-text-xs zen-font-medium zen-text-zen-muted-fg">{{ locale.t("richText.preview") }}</figcaption>
        <div #preview class="rt-content zen-text-sm zen-text-zen-foreground"></div>
      </figure>
    }
  `,
})
export class RichText implements ControlValueAccessor, FormValueControl<string> {
  /** Two-way: `[(value)]`. Written on blur, as React's onChange. */
  readonly value = model<string>("");
  readonly placeholder = input<string>();
  /** Jodit's option names for what this editor has (see RichTextConfig). */
  readonly config = input<RichTextConfig>();
  /**
   * Handle an inserted, pasted or dropped image and return the URL to embed.
   * Without it the image is inlined as a base64 data URI. An input (not an
   * output) because its RETURN VALUE is the point, as React's prop.
   */
  readonly onImageUpload = input<(file: File) => Promise<string>>();
  /** Render `$…$` / `$$…$$` beneath the editor, as MathML. */
  readonly math = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });

  /** React's `onChange(html)`: fires on blur, with the sanitised HTML. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the native change of the inputs inside is stopped at source.
  readonly change = output<string>();

  protected readonly locale = injectLocale();
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly editableRef = viewChild.required<ElementRef<HTMLElement>>("editable");
  private readonly toolbarRef = viewChild<ElementRef<HTMLElement>>("toolbar");
  private readonly previewRef = viewChild<ElementRef<HTMLElement>>("preview");
  private readonly sourceRef = viewChild<ElementRef<HTMLTextAreaElement>>("source");
  private readonly fileRef = viewChild<ElementRef<HTMLInputElement>>("fileInput");
  private readonly linkInputRef = viewChild<ElementRef<HTMLInputElement>>("linkInput");

  protected readonly editorId = uniqueId("zen-rich-text");
  protected readonly buttonClass = cn(BUTTON_CLASS);
  protected readonly headingLevels = [1, 2, 3, 4];
  protected readonly empty = signal(true);
  protected readonly sourceMode = signal(false);
  protected readonly sourceText = signal("");
  protected readonly fullsize = signal(false);
  protected readonly linkOpen = signal(false);
  protected readonly linkUrl = signal("");
  protected readonly linkNewTab = signal(false);
  /** Selection-derived toolbar state, refreshed on selectionchange. */
  private readonly active = signal<{ marks: Partial<Record<MarkTag, boolean>>; block: string; align: Align; link: boolean; list: string }>({
    marks: {},
    block: "p",
    align: "left",
    link: false,
    list: "",
  });
  protected readonly inLink = computed(() => this.active().link);
  protected readonly align = computed(() => this.active().align);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly readOnly = computed(() => !!this.config()?.readonly);
  protected readonly locked = computed(() => this.readOnly() || this.isDisabled() || this.sourceMode());
  protected readonly placeholderText = computed(() => this.placeholder() ?? this.config()?.placeholder);
  protected readonly showToolbar = computed(() => this.config()?.toolbar !== false);
  protected readonly buttons = computed<RichTextButton[]>(() => {
    const b = this.config()?.buttons;
    if (!b) return [...DEFAULT_BUTTONS];
    return (typeof b === "string" ? b.split(",").map((s) => s.trim()) : [...b]).filter((x): x is RichTextButton =>
      (DEFAULT_BUTTONS as readonly string[]).includes(x),
    );
  });
  protected readonly minHeight = computed(() => css(this.config()?.minHeight ?? 100));
  protected readonly fixedHeight = computed(() => (this.config()?.height === undefined ? null : css(this.config()!.height!)));
  protected readonly formatLabel = computed(() => {
    const b = this.active().block;
    if (/^h[1-6]$/.test(b)) return `H${b.slice(1)}`;
    return b === "blockquote" ? "❝" : b === "pre" ? "</>" : "¶";
  });
  protected readonly alignLabel = computed(() => {
    const a = this.align();
    return this.locale.t(a === "center" ? "richText.alignCenter" : a === "right" ? "richText.alignRight" : a === "justify" ? "richText.alignJustify" : "richText.alignLeft");
  });
  protected readonly classes = computed(() => cn("zen-block", this.userClass()));
  protected readonly frameClasses = computed(() =>
    cn(
      "zen-flex zen-flex-col zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background",
      "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
      this.invalid() && "zen-border-zen-error",
      this.fullsize() && "zen-fixed zen-inset-0 zen-z-50 zen-rounded-none",
    ),
  );

  /** The HTML the value was last written from or read as, to tell an echo from a real change. */
  private lastHtml: string | null = null;
  private undoStack: Snapshot[] = [];
  private redoStack: Snapshot[] = [];
  private typingRun = false;
  /** Marks switched on / off at a bare caret (Ctrl+B with nothing selected), applied to the next typed text. */
  private armed: { add: MarkTag[]; remove: MarkTag[] } = { add: [], remove: [] };
  /** The selection as last seen inside the editor: what a toolbar command acts on after focus moved. */
  private savedRange: Range | null = null;
  private onChangeFn: (v: string) => void = () => {};
  private onTouchedFn: () => void = () => {};

  constructor() {
    registerMessages(EDITOR_MESSAGES);
    // Value in: write it when it differs from what the editor last produced.
    afterRenderEffect({
      write: () => {
        const v = this.value();
        untracked(() => this.load(v));
      },
    });
    afterRenderEffect({
      write: () => {
        const el = this.previewRef()?.nativeElement;
        if (!el) return;
        // Safe: sanitised HTML, then MathML built (escaped) by core.
        el.innerHTML = renderMathInHtml(sanitizeHtml(this.value()));
      },
    });
    afterNextRender(() => {
      const root = this.editableRef().nativeElement;
      const onSel = () => {
        const r = rangeIn(root);
        if (!r) return;
        this.savedRange = r.cloneRange();
        if (this.armed.add.length || this.armed.remove.length) {
          if (!this.armedAt || this.armedAt.node !== r.startContainer || this.armedAt.offset !== r.startOffset) this.armed = { add: [], remove: [] };
        }
        this.refreshState(r);
      };
      document.addEventListener("selectionchange", onSel);
      this.destroyRef.onDestroy(() => document.removeEventListener("selectionchange", onSel));
      const toolbar = this.toolbarRef()?.nativeElement;
      if (toolbar) {
        const items = () => Array.from(toolbar.querySelectorAll<HTMLElement>("[data-rt-item]")).filter((b) => !(b as HTMLButtonElement).disabled);
        const roving = rovingFocus(toolbar, {
          items,
          orientation: () => "horizontal",
          dir: () => (getComputedStyle(this.host).direction === "rtl" ? "rtl" : "ltr"),
          loop: () => true,
        });
        roving.sync(null);
        this.destroyRef.onDestroy(roving.cleanup);
        // Disabled buttons drop out of the tab order; keep exactly one stop.
        const mo = new MutationObserver(() => {
          const list = items();
          if (!list.some((b) => b.tabIndex === 0)) roving.sync(list[0] ?? null);
          for (const b of Array.from(toolbar.querySelectorAll<HTMLElement>("[data-rt-item]"))) if (!list.includes(b)) b.tabIndex = -1;
        });
        mo.observe(toolbar, { subtree: true, attributes: true, attributeFilter: ["disabled"], childList: true });
        this.destroyRef.onDestroy(() => mo.disconnect());
      }
    });
  }

  private armedAt: { node: Node; offset: number } | null = null;

  /** Put `html` into the editor (sanitised) unless the editor already holds it. */
  private load(html: string): void {
    const root = this.editableRef().nativeElement;
    if (html === this.lastHtml) return;
    const clean = sanitizeHtml(html ?? "");
    root.innerHTML = clean || "<p><br></p>";
    this.lastHtml = html;
    this.undoStack = [];
    this.redoStack = [];
    this.snapshotBaseline = { html: root.innerHTML, sel: null };
    this.updateEmpty();
  }

  private snapshotBaseline: Snapshot | null = null;

  private root(): HTMLElement {
    return this.editableRef().nativeElement;
  }

  /** The range a command acts on: the live selection, or the one saved before focus left. */
  private range(): Range | null {
    const root = this.root();
    const live = rangeIn(root);
    if (live) return live;
    if (this.savedRange && root.contains(this.savedRange.startContainer)) {
      root.focus({ preventScroll: true });
      select(root, this.savedRange);
      return rangeIn(root);
    }
    root.focus({ preventScroll: true });
    placeCaret(root, root.lastElementChild ?? root, "end");
    return rangeIn(root);
  }

  private updateEmpty(): void {
    const root = this.root();
    this.empty.set(!root.textContent && !root.querySelector("img,hr,li,table"));
  }

  private refreshState(r: Range): void {
    const root = this.root();
    const marks: Partial<Record<MarkTag, boolean>> = {};
    for (const tag of ["strong", "em", "u", "s", "sub", "sup"] as MarkTag[]) {
      const on = markActive(root, r, tag);
      marks[tag] = this.armed.add.includes(tag) ? true : this.armed.remove.includes(tag) ? false : on;
    }
    const block = blockAt(root, r);
    const list = block === "li" ? r.startContainer.parentElement?.closest("ul,ol")?.tagName.toLowerCase() ?? "" : "";
    this.active.set({ marks, block: block === "li" ? "p" : block, align: alignAt(root, r), link: !!linkAt(root, r), list });
  }

  protected isToggle(b: RichTextButton): boolean {
    return !!MARKS[b] || b === "ul" || b === "ol" || b === "source" || b === "fullsize";
  }

  protected pressed(b: RichTextButton): boolean {
    const m = MARKS[b];
    if (m) return !!this.active().marks[m];
    if (b === "ul" || b === "ol") return this.active().list === b;
    if (b === "source") return this.sourceMode();
    if (b === "fullsize") return this.fullsize();
    return false;
  }

  protected disabledFor(b: RichTextButton): boolean {
    if (b === "source") return this.readOnly() || this.isDisabled();
    if (b === "fullsize") return false;
    return this.locked();
  }

  protected labelFor(b: RichTextButton): string {
    const t = this.locale.t;
    switch (b) {
      case "bold": return t("richText.bold");
      case "italic": return t("richText.italic");
      case "underline": return t("richText.underline");
      case "strikethrough": return t("richText.strikethrough");
      case "superscript": return t("richText.superscript");
      case "subscript": return t("richText.subscript");
      case "eraser": return t("richText.eraser");
      case "ul": return t("richText.ul");
      case "ol": return t("richText.ol");
      case "image": return t("richText.image");
      case "hr": return t("richText.hr");
      case "indent": return t("richText.indent");
      case "outdent": return t("richText.outdent");
      case "undo": return t("richText.undo");
      case "redo": return t("richText.redo");
      case "source": return t("richText.source");
      case "fullsize": return t("richText.fullsize");
      default: return b;
    }
  }

  /** A toolbar button. */
  protected run(b: RichTextButton): void {
    const mark = MARKS[b];
    if (mark) return this.toggleMarkCommand(mark);
    switch (b) {
      case "eraser": return this.command((root, r) => {
        if (r.collapsed) this.armed = { add: [], remove: [] };
        else clearFormatting(root, r);
      });
      case "ul":
      case "ol": return this.command((root, r) => toggleList(root, r, b));
      case "indent": return this.command((root, r) => void indentItems(root, r));
      case "outdent": return this.command((root, r) => void outdentItems(root, r));
      case "hr": return this.command((root, r) => insertRule(root, r));
      case "image": return this.fileRef()?.nativeElement.click();
      case "undo": return this.undoRedo("undo");
      case "redo": return this.undoRedo("redo");
      case "source": return this.toggleSource();
      case "fullsize": return this.fullsize.update((v) => !v);
      default:
    }
  }

  /** Run an editing command with undo, then tidy and refresh. */
  private command(fn: (root: HTMLElement, range: Range) => void): void {
    if (this.locked()) return;
    const root = this.root();
    const r = this.range();
    if (!r) return;
    const before = this.snapshot();
    fn(root, r);
    ensureBlocks(root);
    this.pushUndo(before);
    this.typingRun = false;
    this.afterEdit();
  }

  private toggleMarkCommand(tag: MarkTag): void {
    if (this.locked()) return;
    const r = this.range();
    if (!r) return;
    if (r.collapsed) {
      // Armed for the next typed text, as every editor does.
      const on = this.active().marks[tag] ?? false;
      const add = this.armed.add.filter((t) => t !== tag);
      const remove = this.armed.remove.filter((t) => t !== tag);
      const inDom = markActive(this.root(), r, tag);
      if (!on) {
        if (inDom) {
          /* pending removal being cancelled */
        } else add.push(tag);
      } else if (inDom) remove.push(tag);
      this.armed = { add, remove };
      this.armedAt = { node: r.startContainer, offset: r.startOffset };
      this.refreshState(r);
      return;
    }
    this.command((root, range) => toggleMark(root, range, tag));
  }

  protected formatBlock(tag: BlockTag): void {
    const current = this.active().block;
    this.restoreFocusAfterMenu(() => this.command((root, r) => setBlock(root, r, current === tag && tag !== "p" ? "p" : tag)));
  }

  protected alignBlocks(a: Align): void {
    this.restoreFocusAfterMenu(() => this.command((root, r) => setAlign(root, r, a)));
  }

  /** The menu hands focus back to its trigger as it closes; the command and the caret go back to the editor after that. */
  private restoreFocusAfterMenu(fn: () => void): void {
    setTimeout(() => {
      const root = this.root();
      root.focus({ preventScroll: true });
      if (this.savedRange) select(root, this.savedRange);
      fn();
    });
  }

  protected onMenuOpen(open: boolean | undefined): void {
    if (open) {
      const r = rangeIn(this.root());
      if (r) this.savedRange = r.cloneRange();
    }
  }

  protected prepareLink(): void {
    const root = this.root();
    const r = rangeIn(root) ?? this.savedRange;
    if (r) this.savedRange = r.cloneRange();
    const a = r ? linkAt(root, r) : null;
    this.linkUrl.set(a?.getAttribute("href") ?? "");
    this.linkNewTab.set(a?.getAttribute("target") === "_blank");
    setTimeout(() => this.linkInputRef()?.nativeElement.focus());
  }

  protected submitLink(): void {
    const url = this.linkUrl().trim();
    this.linkOpen.set(false);
    setTimeout(() => {
      const root = this.root();
      root.focus({ preventScroll: true });
      if (this.savedRange) select(root, this.savedRange);
      if (!url) return this.command((rt, r) => removeLink(rt, r));
      if (!isSafeUrl(url, "href")) return;
      this.command((rt, r) => applyLink(rt, r, url, this.linkNewTab()));
    });
  }

  protected unlink(): void {
    this.linkOpen.set(false);
    setTimeout(() => {
      const root = this.root();
      root.focus({ preventScroll: true });
      if (this.savedRange) select(root, this.savedRange);
      this.command((rt, r) => removeLink(rt, r));
    });
  }

  protected onLinkClosed(e: Event): void {
    // Back to the text, not to the toolbar button.
    e.preventDefault();
    const root = this.root();
    root.focus({ preventScroll: true });
    if (this.savedRange) select(root, this.savedRange);
  }

  private toggleSource(): void {
    const root = this.root();
    if (!this.sourceMode()) {
      this.sourceText.set(sanitizeHtml(serialize(root)));
      this.sourceMode.set(true);
      setTimeout(() => this.sourceRef()?.nativeElement.focus());
    } else {
      const before = this.snapshot();
      root.innerHTML = sanitizeHtml(this.sourceText()) || "<p><br></p>";
      this.sourceMode.set(false);
      this.pushUndo(before);
      this.afterEdit();
      setTimeout(() => root.focus({ preventScroll: true }));
    }
  }

  protected async onFilePicked(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = "";
    await this.insertImages(files, this.savedRange);
  }

  /** Upload (or inline) image files and insert them at `at`. */
  private async insertImages(files: File[], at: Range | null): Promise<void> {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    const upload = this.onImageUpload();
    // Each URL with ITS file: a failed upload is skipped, so indexes would drift.
    const urls: { url: string; name: string }[] = [];
    for (const f of images) {
      try {
        urls.push({ url: upload ? await upload(f) : await dataUri(f), name: f.name });
      } catch (err) {
        console.error(this.locale.t("richText.imageUploadFailed", { error: err instanceof Error ? err.message : String(err) }));
      }
    }
    const html = urls
      .filter((u) => isSafeUrl(u.url, "src"))
      .map((u) => `<img src="${u.url.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" alt="${u.name.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}">`) // i18n-ignore (an <img> tag; the alt is the file name)
      .join("");
    if (!html) return;
    const root = this.root();
    root.focus({ preventScroll: true });
    if (at && root.contains(at.startContainer)) select(root, at);
    this.command((rt, r) => insertFragment(rt, r, html));
    // An image inserted while the editor has no focus is a value change the blur will not see.
    if (!this.host.contains(document.activeElement)) this.commitValue();
  }

  protected onKeydown(e: KeyboardEvent): void {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "b" || k === "i" || k === "u") {
        e.preventDefault();
        this.toggleMarkCommand(k === "b" ? "strong" : k === "i" ? "em" : "u");
        return;
      }
      if (k === "z" || k === "y") {
        e.preventDefault();
        this.undoRedo(k === "y" || e.shiftKey ? "redo" : "undo");
        return;
      }
      if (k === "k") {
        e.preventDefault();
        this.toolbarRef()?.nativeElement.querySelector<HTMLElement>("[zenPopoverTrigger]")?.click();
        return;
      }
    }
    if (e.key === "Tab" && !mod && !e.altKey) {
      // In a list Tab nests the item (and Shift+Tab lifts it); elsewhere Tab leaves the editor.
      const r = rangeIn(this.root());
      if (r && this.active().list) {
        e.preventDefault();
        this.command((root, range) => void (e.shiftKey ? outdentItems(root, range) : indentItems(root, range)));
      }
    }
  }

  protected onBeforeInput(e: InputEvent): void {
    if (this.locked()) return;
    const root = this.root();
    switch (e.inputType) {
      case "historyUndo":
      case "historyRedo":
        e.preventDefault();
        this.undoRedo(e.inputType === "historyUndo" ? "undo" : "redo");
        return;
      case "formatBold":
      case "formatItalic":
      case "formatUnderline":
        e.preventDefault();
        this.toggleMarkCommand(e.inputType === "formatBold" ? "strong" : e.inputType === "formatItalic" ? "em" : "u");
        return;
      case "insertParagraph":
        e.preventDefault();
        this.command((rt, r) => splitBlock(rt, r));
        return;
      case "insertLineBreak":
        e.preventDefault();
        this.command((rt, r) => insertLineBreak(rt, r));
        return;
      case "insertText": {
        const r = rangeIn(root);
        if (!r || !e.data) return;
        // Typing straight into the root (an emptied editor): give it a paragraph first.
        if (r.startContainer === root) {
          ensureBlocks(root);
          placeCaret(root, root.firstElementChild ?? root, "start");
        }
        if (this.armed.add.length || this.armed.remove.length) {
          e.preventDefault();
          const before = this.snapshot();
          const live = rangeIn(root)!;
          if (!live.collapsed) live.deleteContents();
          insertWithMarks(root, live, e.data, this.armed.add, this.armed.remove);
          this.armed = { add: [], remove: [] };
          this.pushUndo(before);
          this.typingRun = true;
          this.lastInputType = e.inputType;
          this.lastData = e.data;
          this.afterEdit();
          return;
        }
        break;
      }
      default:
    }
    // Native typing and deleting: one undo step per run of the same kind.
    if (e.inputType.startsWith("insert") || e.inputType.startsWith("delete")) {
      const startsRun = !this.typingRun || this.lastInputType !== e.inputType || (e.data === " " && this.lastData !== " ");
      if (startsRun) this.pushUndo(this.snapshot());
      this.typingRun = true;
      this.lastInputType = e.inputType;
      this.lastData = e.data;
    }
  }

  private lastInputType = "";
  private lastData: string | null = null;

  protected onInput(e: Event): void {
    const root = this.root();
    // Deleting styled text leaves Chrome a "typing style" for the next character,
    // which it inserts natively as <b> / <i> / <span style> — outside this
    // editor's marks (measured: select all, Ctrl+B, Delete, type "x" gave
    // <p><b>x</b></p>; Jodit, React's, gives <p>x</p>). Marks at a bare caret
    // are this editor's to track (`armed`), and setting the selection again
    // clears Chrome's.
    if ((e as InputEvent).inputType?.startsWith("delete")) {
      const sel = getSelection();
      const r = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      if (sel && r && root.contains(r.startContainer)) {
        const keep = r.cloneRange();
        sel.removeAllRanges();
        sel.addRange(keep);
      }
    }
    if (!root.firstChild || (root.childNodes.length === 1 && root.firstChild.nodeName === "BR")) {
      root.innerHTML = "<p><br></p>";
      placeCaret(root, root.firstChild!, "start");
    } else if (Array.from(root.childNodes).some((n) => n.nodeType === 3 || (n.nodeType === 1 && !/^(P|DIV|H[1-6]|BLOCKQUOTE|PRE|UL|OL|TABLE|FIGURE|HR)$/.test((n as Element).tagName)))) {
      ensureBlocks(root);
    }
    this.updateEmpty();
  }

  protected onPaste(e: ClipboardEvent): void {
    if (this.locked()) return;
    const data = e.clipboardData;
    if (!data) return;
    e.preventDefault();
    const files = Array.from(data.files ?? []);
    if (files.some((f) => f.type.startsWith("image/"))) {
      void this.insertImages(files, rangeIn(this.root())?.cloneRange() ?? null);
      return;
    }
    const html = data.getData("text/html");
    const text = data.getData("text/plain");
    const clean = html ? cleanPastedHtml(html) : text.includes("\n") ? textToHtml(text) : text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    this.command((root, r) => insertFragment(root, r, clean));
  }

  protected onDrop(e: DragEvent): void {
    if (this.locked()) return;
    const data = e.dataTransfer;
    if (!data) return;
    e.preventDefault();
    const doc = this.root().ownerDocument;
    const at = (doc as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(e.clientX, e.clientY) ?? null;
    const files = Array.from(data.files ?? []);
    if (files.length) {
      void this.insertImages(files, at);
      return;
    }
    const html = data.getData("text/html");
    const text = data.getData("text/plain");
    const clean = html ? cleanPastedHtml(html) : textToHtml(text);
    const root = this.root();
    root.focus({ preventScroll: true });
    if (at && root.contains(at.startContainer)) select(root, at);
    this.command((rt, r) => insertFragment(rt, r, clean));
  }

  /** Focus left the whole editor (toolbar and menus included): commit, as Jodit does on blur. */
  protected onFocusOut(e: FocusEvent): void {
    const next = e.relatedTarget as Node | null;
    if (next && this.host.contains(next)) return;
    // A menu or the link panel portalled to the body still belongs to the editor.
    if (next instanceof Element && next.closest(".cdk-overlay-container")) return;
    this.commitValue();
    this.touched.set(true);
    this.onTouchedFn();
  }

  private commitValue(): void {
    // In source mode the HTML being typed is the value, as Jodit syncs it.
    const html = sanitizeHtml(this.sourceMode() ? this.sourceText() : serialize(this.root()));
    this.lastHtml = html;
    if (html !== untracked(this.value)) {
      this.value.set(html);
      this.onChangeFn(html);
    }
    this.change.emit(html);
  }

  private snapshot(): Snapshot {
    const root = this.root();
    return { html: root.innerHTML, sel: saveSelection(root) };
  }

  private pushUndo(before: Snapshot): void {
    const top = this.undoStack[this.undoStack.length - 1];
    if (top && top.html === before.html) return;
    this.undoStack.push(before);
    if (this.undoStack.length > 200) this.undoStack.shift();
    this.redoStack = [];
  }

  private undoRedo(which: "undo" | "redo"): void {
    if (this.locked()) return;
    const root = this.root();
    const from = which === "undo" ? this.undoStack : this.redoStack;
    const to = which === "undo" ? this.redoStack : this.undoStack;
    let s = from.pop();
    // Skip steps that would change nothing (a run recorded before a no-op).
    while (s && s.html === root.innerHTML) s = from.pop();
    if (!s) return;
    to.push(this.snapshot());
    root.innerHTML = s.html;
    root.focus({ preventScroll: true });
    restoreSelection(root, s.sel);
    this.typingRun = false;
    this.afterEdit();
  }

  private afterEdit(): void {
    this.updateEmpty();
    const r = rangeIn(this.root());
    if (r) {
      this.savedRange = r.cloneRange();
      this.refreshState(r);
    }
  }

  /** Focus the editing surface. */
  focus(): void {
    this.root().focus();
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" ? v : "");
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



const css = (v: number | string) => (typeof v === "number" ? `${v}px` : v);

function dataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

/**
 * Render `$…$` and `$$…$$` in an HTML string as maths — React's renderMath,
 * with the same signature. React loads KaTeX for it; this binding writes
 * MathML (core/tex-mathml.ts), which the browser draws itself, so there is
 * nothing to install and nothing to fall back from.
 */
export const renderMath = async (html: string): Promise<string> => renderMathInHtml(html);

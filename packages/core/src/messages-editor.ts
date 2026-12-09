/**
 * The words of the editors that zen-ui draws itself — RichText's toolbar and
 * link form, CodeEditor's labels — in the Angular binding, where neither Jodit
 * nor Monaco supplies them. The toolbar names are Jodit's own English labels,
 * so a screen-reader user hears the same button names in either binding.
 *
 * Kept out of the base catalogue so a component that is not an editor does
 * not carry these words; registered (message-registry.ts) by the components
 * that read them, in their constructors.
 */
export const EDITOR_MESSAGES = {
  "richText.toolbar": "Formatting",
  "richText.editor": "Rich text editor",
  "richText.bold": "Bold",
  "richText.italic": "Italic",
  "richText.underline": "Underline",
  "richText.strikethrough": "Strike through",
  "richText.superscript": "Superscript",
  "richText.subscript": "Subscript",
  "richText.eraser": "Clear Formatting",
  "richText.ul": "Insert Unordered List",
  "richText.ol": "Insert Ordered List",
  "richText.indent": "Increase Indent",
  "richText.outdent": "Decrease Indent",
  "richText.paragraph": "Insert format block",
  "richText.formatNormal": "Normal",
  "richText.formatHeading": "Heading {level}",
  "richText.formatQuote": "Quote",
  "richText.formatCode": "Code",
  "richText.alignLeft": "Align Left",
  "richText.alignCenter": "Align Center",
  "richText.alignRight": "Align Right",
  "richText.alignJustify": "Align Justify",
  "richText.link": "Insert link",
  "richText.linkUrl": "URL",
  "richText.linkNewTab": "Open in new tab",
  "richText.linkApply": "Apply",
  "richText.unlink": "Unlink",
  "richText.image": "Insert Image",
  "richText.imageUploadFailed": "The image could not be uploaded: {error}",
  "richText.hr": "Insert Horizontal Line",
  "richText.undo": "Undo",
  "richText.redo": "Redo",
  "richText.source": "Change mode",
  "richText.sourceLabel": "HTML source",
  "richText.fullsize": "Open in fullsize",
  "codeEditor.editor": "Code editor",
  "codeEditor.lineNumbers": "Line numbers",
  "codeEditor.minimap": "Minimap",
} as const satisfies Record<string, string>;

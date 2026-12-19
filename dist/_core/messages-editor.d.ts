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
export declare const EDITOR_MESSAGES: {
    readonly "richText.toolbar": "Formatting";
    readonly "richText.editor": "Rich text editor";
    readonly "richText.bold": "Bold";
    readonly "richText.italic": "Italic";
    readonly "richText.underline": "Underline";
    readonly "richText.strikethrough": "Strike through";
    readonly "richText.superscript": "Superscript";
    readonly "richText.subscript": "Subscript";
    readonly "richText.eraser": "Clear Formatting";
    readonly "richText.ul": "Insert Unordered List";
    readonly "richText.ol": "Insert Ordered List";
    readonly "richText.indent": "Increase Indent";
    readonly "richText.outdent": "Decrease Indent";
    readonly "richText.paragraph": "Insert format block";
    readonly "richText.formatNormal": "Normal";
    readonly "richText.formatHeading": "Heading {level}";
    readonly "richText.formatQuote": "Quote";
    readonly "richText.formatCode": "Code";
    readonly "richText.alignLeft": "Align Left";
    readonly "richText.alignCenter": "Align Center";
    readonly "richText.alignRight": "Align Right";
    readonly "richText.alignJustify": "Align Justify";
    readonly "richText.link": "Insert link";
    readonly "richText.linkUrl": "URL";
    readonly "richText.linkNewTab": "Open in new tab";
    readonly "richText.linkApply": "Apply";
    readonly "richText.unlink": "Unlink";
    readonly "richText.image": "Insert Image";
    readonly "richText.imageUploadFailed": "The image could not be uploaded: {error}";
    readonly "richText.hr": "Insert Horizontal Line";
    readonly "richText.undo": "Undo";
    readonly "richText.redo": "Redo";
    readonly "richText.source": "Change mode";
    readonly "richText.sourceLabel": "HTML source";
    readonly "richText.fullsize": "Open in fullsize";
    readonly "codeEditor.editor": "Code editor";
    readonly "codeEditor.lineNumbers": "Line numbers";
    readonly "codeEditor.minimap": "Minimap";
};

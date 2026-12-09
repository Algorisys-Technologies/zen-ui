import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { DocumentViewer } from "../components/document-viewer/document-viewer";
import { CodeExample } from "./demo-helpers";
import { SAMPLE_PDF, sampleImage } from "./document-viewer-samples";

const CODE = {
  image: `<zen-document-viewer [src]="signedUrl" name="grn-2026-0431.png" />`,
  pdf: `<zen-document-viewer [src]="pdfUrl" name="invoice-8842.pdf" />`,
  controlled: `<zen-document-viewer
  [src]="pdfUrl"
  [(zoom)]="zoom"
  [minZoom]="0.25"
  [maxZoom]="4"
  (pageChange)="page = $event"
/>`,
  download: `<zen-document-viewer [src]="src" (download)="save($event.src, $event.name)" />
<zen-document-viewer [src]="src" [toolbar]="false" height="12rem" />`,
  unknown: `<zen-document-viewer src="/exports/ledger.zip" name="ledger.zip" (download)="save($event.src, $event.name)" />`,
};

/** DocumentViewer demo — the same sections and examples as React's demos/document-viewer.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DocumentViewer, CodeExample],
  template: `
    <div class="demo-page">
      <h1>DocumentViewer</h1>
      <p class="lede">
        Show a scanned document — the other half of FileUpload and Camera. Images render directly; PDFs open in the
        browser's own PDF viewer, driven by the toolbar, with no PDF library to install.
      </p>

      <section class="demo-section">
        <h2>1. An image</h2>
        <zen-code-example
          title="\`src\`, and nothing else required"
          description="A URL you already have the right to read, or a Blob you already hold. It does not fetch an image: no method, no headers, no retry policy, for the same reason UploadCollection has none. A signed URL works untouched, because its query string is stripped before the extension is read — skipping that step is what renders every document in an app as a broken image."
          [code]="code.image"
        >
          <zen-document-viewer [src]="image" name="grn-2026-0431.svg" height="26rem" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. A PDF, with pages</h2>
        <zen-code-example
          title="The browser's own viewer, driven by the toolbar"
          description="React renders pages with pdf.js; this binding carries no third-party code, so the PDF opens in the browser's built-in viewer inside a frame. The viewer reads the file once to count its pages and size its first one, so the toolbar works the same: zoom (the same percentage means the same size as React's), Fit, rotate, and the page buttons, which jump the frame to that page. Scrolling inside the frame moves through the pages too, but the browser does not report that back, so the counter follows the buttons only."
          [code]="code.pdf"
        >
          <zen-document-viewer [src]="pdf" name="invoice-8842.pdf" height="26rem" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Controlled zoom, page and rotation</h2>
        <zen-code-example
          title="Controlled-or-uncontrolled, per knob"
          description="Leave them alone and the component owns them. Bind [(zoom)] and you do — which is what lets a window-level +/-/0 shortcut drive the viewer, a normal expectation of a document viewer and impossible against a purely uncontrolled one. minZoom, maxZoom and zoomStep set the range, and the buttons disable at the bounds rather than going quietly dead."
          [code]="code.controlled"
        >
          <div style="display: flex; flex-direction: column; gap: 8px; width: 100%">
            <p style="margin: 0; font-size: 13px; color: var(--zen-color-muted-fg)">
              zoom <strong>{{ percent() }}</strong> · page <strong>{{ page() }}</strong>
            </p>
            <zen-document-viewer
              [src]="pdf"
              name="invoice-8842.pdf"
              height="22rem"
              [(zoom)]="zoom"
              [minZoom]="0.25"
              [maxZoom]="4"
              (pageChange)="page.set($event ?? 1)"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Download, and no toolbar</h2>
        <zen-code-example
          title="Presence-gated, like UploadCollection's delete button"
          description="No (download) listener, no download button. A disabled-looking control that does nothing is worse than an absent one, because the user spends a click finding out. [toolbar]=&quot;false&quot; drops the bar entirely, for a thumbnail-sized preview where the controls would outweigh the document."
          [code]="code.download"
        >
          <div style="display: flex; flex-direction: column; gap: 16px; width: 100%">
            <zen-document-viewer [src]="image" name="grn-2026-0431.svg" height="16rem" (download)="save($event.src, $event.name)" />
            <zen-document-viewer [src]="image" [toolbar]="false" height="12rem" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Something it cannot draw</h2>
        <zen-code-example
          title="\`unknown\` is a state, not a crash"
          description="A type neither branch can render falls through to a plain card with the download escape hatch, rather than an empty box or a broken image element. The kind is worked out from an explicit type first, then the URL extension — and only the LAST extension counts, so archive.pdf.zip is a zip."
          [code]="code.unknown"
        >
          <zen-document-viewer src="/exports/ledger.zip" name="ledger.zip" height="14rem" (download)="ignore()" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DocumentViewerDemo {
  protected readonly code = CODE;
  protected readonly image = sampleImage();
  protected readonly pdf = SAMPLE_PDF;
  protected readonly zoom = signal<number | undefined>(0.75);
  protected readonly page = signal(1);
  protected readonly percent = () => `${Math.round((this.zoom() ?? 1) * 100)}%`;

  protected save(src: string, name?: string): void {
    const a = document.createElement("a");
    a.href = src;
    a.download = name ?? "document";
    a.click();
  }
  protected ignore(): void {
    // The demo's download is a no-op, as React's is.
  }
}

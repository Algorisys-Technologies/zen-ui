import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { QRScanner, type QRScannerScan } from "../components/qr-scanner/qr-scanner";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `last = signal<QRScannerScan | null>(null);
<zen-qr-scanner (scan)="last.set($event)" />`,
  paused: `<zen-qr-scanner [paused]="paused()" (scan)="…" />`,
  facing: `<zen-qr-scanner [facingMode]="facing()" (scan)="…" />`,
  formats: `<zen-qr-scanner
  [formats]="['qr_code', 'ean_13', 'code_128']"
  (scan)="log($event.format, $event.rawValue)"
/>`,
  decode: `// Your own decoder, for browsers without BarcodeDetector. zen-ui ships none.
decode = async (video: HTMLVideoElement): Promise<QRScannerScan | null> => {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(video, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const text = myDecoder(img.data, img.width, img.height);
  return text ? { rawValue: text, format: "qr_code" } : null;
};

<zen-qr-scanner [decode]="decode" (scan)="…" />`,
  history: `<zen-qr-scanner [cooldownMs]="1500" (scan)="append($event.rawValue)" />`,
};

/** QRScanner demo — the same sections and examples as React's demos/qr-scanner.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QRScanner, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>QRScanner</h1>
      <p class="lede">
        Camera-based barcode / QR scanner backed by the native <code>BarcodeDetector</code> API (Chromium, Safari
        17+). Firefox and other browsers without the API can plug in their own decoder via the <code>decode</code>
        input — zen-ui deliberately bundles none. Common use cases: KYC document handoff, payment QRs, device
        pairing, lobby check-in.
      </p>

      <p style="padding: 0.5rem 0.75rem; background: var(--zen-color-warning-soft); color: var(--zen-color-warning-fg); border-radius: 6px; font-size: 0.8125rem">
        Note: camera access requires a secure context (HTTPS, or <code>localhost</code>) and explicit permission.
        If the surface below shows a fallback, that's expected.
      </p>

      <section class="demo-section">
        <h2>1. Basic — scan QR codes</h2>
        <zen-code-example title="<zen-qr-scanner (scan)=&quot;…&quot; />" [code]="code.basic">
          <div style="display: flex; flex-direction: column; gap: 12px; max-width: 360px">
            <zen-qr-scanner (scan)="handleScan($event)" />
            <div style="font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
              Last scan:&ngsp;@if (last(); as l) {<code>{{ l.rawValue }}</code>} @else {<em>(waiting…)</em>}
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Pause / resume</h2>
        <zen-code-example
          title="paused — stops camera tracks; resume by flipping false"
          description="Useful when the parent modal closes, the tab is hidden, or after a confirmed scan."
          [code]="code.paused"
        >
          <div style="display: flex; flex-direction: column; gap: 12px; max-width: 360px">
            <zen-qr-scanner [paused]="paused()" (scan)="handleScan($event)" />
            <button zenButton (click)="paused.set(!paused())">{{ paused() ? "Resume" : "Pause" }} camera</button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Switch camera</h2>
        <zen-code-example title='facingMode — "environment" (back) vs "user" (selfie)' [code]="code.facing">
          <div style="display: flex; flex-direction: column; gap: 12px; max-width: 360px">
            <zen-qr-scanner [facingMode]="facing()" (scan)="handleScan($event)" />
            <button zenButton variant="outline" (click)="facing.set(facing() === 'environment' ? 'user' : 'environment')">
              Switch to {{ facing() === "environment" ? "front" : "back" }} camera
            </button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Multiple formats — 1D barcodes too</h2>
        <zen-code-example
          title="[formats]=&quot;['qr_code', 'ean_13', 'code_128']&quot;"
          description="Native BarcodeDetector supports a range of formats — check getSupportedFormats() in your target browser."
          [code]="code.formats"
        >
          <div style="max-width: 360px">
            <zen-qr-scanner [formats]="formats" (scan)="handleScan($event)" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Custom polyfill — your own decoder</h2>
        <zen-code-example
          title="decode input — for browsers without BarcodeDetector"
          description="When the native API isn't available, pass an async decoder that takes the live video element and returns a scan (or null). It is called once per animation frame."
          [code]="code.decode"
          [noPreview]="true"
        />
      </section>

      <section class="demo-section">
        <h2>6. Scan history</h2>
        <zen-code-example
          title="Cooldown dedupes — same QR within 1.5 s only fires once"
          description="Repeated identical scans inside cooldownMs are suppressed so (scan) doesn't spam the parent."
          [code]="code.history"
        >
          <div style="display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap">
            <div style="width: 280px">
              <zen-qr-scanner (scan)="handleScan($event)" />
            </div>
            <div style="flex: 1; min-width: 240px">
              <h3 style="margin: 0 0 0.5rem 0; font-size: 0.875rem">Recent</h3>
              @if (history().length === 0) {
                <p style="font-size: 0.8125rem; color: var(--zen-color-muted-fg)">No scans yet.</p>
              } @else {
                <ul style="list-style: none; padding: 0; margin: 0; font-size: 0.8125rem">
                  @for (v of history(); track $index) {
                    <li style="padding: 0.3125rem 0; border-bottom: 1px solid var(--zen-color-border)"><code>{{ v }}</code></li>
                  }
                </ul>
              }
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class QRScannerDemo {
  protected readonly code = CODE;
  protected readonly formats = ["qr_code", "ean_13", "code_128"];
  protected readonly last = signal<QRScannerScan | null>(null);
  protected readonly history = signal<string[]>([]);
  protected readonly paused = signal(false);
  protected readonly facing = signal<"environment" | "user">("environment");

  protected handleScan(scan: QRScannerScan): void {
    this.last.set(scan);
    this.history.update((prev) => [scan.rawValue, ...prev].slice(0, 8));
  }
}

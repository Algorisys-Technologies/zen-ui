import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

export interface QRScannerScan {
  rawValue: string;
  format?: string;
  cornerPoints?: { x: number; y: number }[];
}

type DetectedBarcode = { rawValue: string; format: string; cornerPoints: { x: number; y: number }[] };
type BarcodeDetectorInstance = { detect(image: CanvasImageSource): Promise<DetectedBarcode[]> };
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

type Status = "idle" | "starting" | "scanning" | "blocked" | "no-camera" | "no-decoder";

/**
 * QRScanner — the Angular port of React's camera-based barcode / QR scanner.
 *
 *   <zen-qr-scanner (scan)="onScan($event.rawValue)" />
 *
 * Uses the browser's native `BarcodeDetector` (Chromium, Safari 17+). Where it
 * is missing (Firefox today) the scanner degrades exactly as React's does: it
 * says so, unless the caller passes a `decode` function, which is called once
 * per animation frame with the live `<video>`. zen-ui bundles no decoder —
 * React's binding does not either, and this one takes no third-party code.
 *
 * Requests `getUserMedia({ video: { facingMode } })` on creation and whenever
 * `paused` turns false; stops every track on destroy or `paused`. Changing
 * `facingMode`, `cooldownMs` or `formats` restarts it, as React's effect does.
 * Identical scans inside `cooldownMs` are suppressed. React's `onScan` /
 * `onError` are `(scan)` / `(error)`; `fallback` is a content slot.
 */
@Component({
  selector: "zen-qr-scanner",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class]": "classes()",
    "[style.aspect-ratio]": "aspectRatio() + ' / 1'",
    // React's aria-label lands on the <video>, not the root.
    "[attr.aria-label]": "null",
  },
  template: `
    <video
      #video
      [attr.aria-label]="ariaLabel() ?? locale.t('qrScanner.cameraView')"
      playsinline
      [muted]="true"
      [class]="showSurface() ? videoClass : videoClass + ' zen-invisible'"
    ></video>

    @if (!hideViewfinder() && showSurface()) {
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        class="zen-pointer-events-none zen-absolute zen-inset-0 zen-h-full zen-w-full"
        aria-hidden="true"
      >
        <g stroke="white" stroke-width="2" stroke-linecap="round" fill="none" style="filter: drop-shadow(0 1px 3px rgba(0,0,0,.45))">
          <path d="M 20 26 L 20 20 L 26 20" />
          <path d="M 74 20 L 80 20 L 80 26" />
          <path d="M 80 74 L 80 80 L 74 80" />
          <path d="M 26 80 L 20 80 L 20 74" />
        </g>
      </svg>
    }

    <!-- Out of the DOM while the camera shows, as React's. A zen-hidden toggle lost to zen-flex in source order (measured). -->
    @if (!showSurface()) {
    <div class="zen-absolute zen-inset-0 zen-flex zen-items-center zen-justify-center zen-p-4 zen-text-center zen-text-sm zen-text-zen-muted-fg">
      <ng-content select="[fallback]">
        @switch (status()) {
          @case ("blocked") {
            <span>{{ locale.t("qrScanner.cameraBlocked") }}</span>
          }
          @case ("no-camera") {
            <span>{{ locale.t("qrScanner.noCameraWasFoundOn") }}</span>
          }
          @case ("no-decoder") {
            <!-- i18n-ignore-start (a developer notice: how to supply a decoder, as React's) -->
            <span>This browser does not support the BarcodeDetector API. Pass a&ngsp;<code>decode</code> prop (e.g. powered by jsQR) to enable scanning here.</span>
            <!-- i18n-ignore-end -->
          }
          @default {
            <span>{{ locale.t("qrScanner.scannerIdle") }}</span>
          }
        }
      </ng-content>
    </div>
    }

    @if (status() === "starting") {
      <div class="zen-absolute zen-inset-x-0 zen-bottom-2 zen-text-center zen-text-xs zen-text-white/80">{{ locale.t("qrScanner.startingCamera") }}</div>
    }
  `,
})
export class QRScanner {
  protected readonly locale = injectLocale();

  /** Formats to look for. Defaults to QR only. Ignored by a custom `decode`. */
  readonly formats = input<string[]>(["qr_code"]);
  /** Front (selfie) or back (environment, default for scanning). */
  readonly facingMode = input<"user" | "environment">("environment");
  /** Stop the camera. */
  readonly paused = input(false, { transform: booleanAttribute });
  /** Suppress duplicate scans inside this window (ms). Default 1500. */
  readonly cooldownMs = input(1500, { transform: numberAttribute });
  /** Custom decoder for browsers without native BarcodeDetector. */
  readonly decode = input<(video: HTMLVideoElement) => Promise<QRScannerScan | null>>();
  /** Width/height ratio of the viewport. Default 1 (square). */
  readonly aspectRatio = input(1, { transform: numberAttribute });
  /** Hide the white corner-bracket viewfinder. */
  readonly hideViewfinder = input(false, { transform: booleanAttribute });
  /** The camera surface's name. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onScan`: every detected code, cooldown-deduped. */
  readonly scan = output<QRScannerScan>();
  /** React's `onError`: permission denial, no camera, decoder errors. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name (onError); nothing in the template fires a bubbling `error` event.
  readonly error = output<Error>();

  protected readonly videoClass = "zen-absolute zen-inset-0 zen-h-full zen-w-full zen-object-cover";
  protected readonly classes = computed(() =>
    cn("zen-block zen-relative zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted", this.userClass()),
  );
  protected readonly status = signal<Status>("idle");
  protected readonly showSurface = computed(() => this.status() === "scanning" || this.status() === "starting");

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>("video");
  private stream: MediaStream | null = null;
  private raf: number | null = null;
  /** The live run; stop() marks it dead, so a getUserMedia or detect that resolves later is dropped. */
  private run = { dead: true };
  private lastScan = { value: "", at: 0 };

  constructor() {
    effect((onCleanup) => {
      if (this.paused()) return;
      const opts = { facingMode: this.facingMode(), cooldownMs: this.cooldownMs(), formats: this.formats() };
      untracked(() => void this.start(opts));
      onCleanup(() => this.stop());
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private stop(): void {
    this.run.dead = true;
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    const v = this.video().nativeElement;
    v.srcObject = null;
  }

  private async start(opts: { facingMode: string; cooldownMs: number; formats: string[] }): Promise<void> {
    const live = { dead: false };
    this.run = live;
    const run = { cancelled: () => live.dead };
    this.status.set("starting");

    // 1. Pick a detector.
    let detector: BarcodeDetectorInstance | null = null;
    const Native = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (Native) {
      try {
        detector = new Native({ formats: opts.formats });
      } catch (e) {
        this.error.emit(e as Error);
      }
    }
    if (!detector && !this.decode()) {
      this.status.set("no-decoder");
      return;
    }

    // 2. Open the camera.
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: opts.facingMode }, audio: false });
    } catch (e) {
      if (run.cancelled()) return;
      const err = e as DOMException;
      const denied = err.name === "NotAllowedError" || err.name === "SecurityError" || err.name === "PermissionDeniedError";
      this.status.set(denied ? "blocked" : "no-camera");
      this.error.emit(err);
      return;
    }
    if (run.cancelled()) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    this.stream = stream;
    const video = this.video().nativeElement;
    video.srcObject = stream;
    try {
      await video.play();
    } catch (e) {
      // Autoplay can be refused before the user has interacted; the caller can offer a tap-to-start.
      if (!run.cancelled()) this.error.emit(e as Error);
    }
    if (run.cancelled()) return;
    this.status.set("scanning");

    // 3. Detection loop.
    const emit = (s: QRScannerScan) => {
      const now = Date.now();
      if (s.rawValue === this.lastScan.value && now - this.lastScan.at < opts.cooldownMs) return;
      this.lastScan = { value: s.rawValue, at: now };
      this.scan.emit(s);
    };
    const tick = async () => {
      if (run.cancelled()) return;
      const v = this.video().nativeElement;
      if (v.readyState >= 2 && !v.paused) {
        try {
          if (detector) {
            const results = await detector.detect(v);
            if (results.length && !run.cancelled()) {
              emit({ rawValue: results[0].rawValue, format: results[0].format, cornerPoints: results[0].cornerPoints });
            }
          } else {
            const result = await this.decode()?.(v);
            if (result && !run.cancelled()) emit(result);
          }
        } catch (e) {
          if (!run.cancelled()) this.error.emit(e as Error);
        }
      }
      if (!run.cancelled()) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}

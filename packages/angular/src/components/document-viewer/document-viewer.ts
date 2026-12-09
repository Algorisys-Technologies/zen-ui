import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { DomSanitizer, type SafeResourceUrl } from "@angular/platform-browser";
import {
  inferDocumentKind,
  normalizeRotation,
  fitScale,
  DOCUMENT_ZOOM_MIN,
  DOCUMENT_ZOOM_MAX,
  type DocumentFit,
  type DocumentKind,
} from "@algorisys/zen-ui-core/document";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";
import { seedModel } from "../../lib/seed-model";
import { dataUrlBytes, isPdf, readPdfInfo } from "./pdf-info";

export type { DocumentKind, DocumentFit };

/**
 * The browser's PDF viewer counts 100% as 96 CSS pixels to the inch, where a
 * PDF point is 1/72 inch: its 100% is 4/3 the size of React's pdf.js canvas at
 * zoom 1 (one point, one pixel). Sending 75% of the zoom draws the page at the
 * size React's does, so the toolbar's percentage means the same in both.
 */
const NATIVE_ZOOM_PER_POINT = 75;

/**
 * DocumentViewer — the Angular port of React's `<DocumentViewer>`: show a
 * scanned document, the other half of FileUpload.
 *
 *   <zen-document-viewer [src]="signedUrl" name="invoice-8842.pdf" />
 *
 * Images render directly, exactly as React's. PDFs are where the bindings
 * differ, by the owner's decision (no third-party code): React renders pages
 * to a canvas with pdf.js; this one hands the PDF to the BROWSER's own viewer
 * in an `<iframe>`, and drives it with the standard open parameters
 * (`#page=…&zoom=…`). It reads the page count and page size from the file's
 * bytes itself (pdf-info.ts), so React's chrome — zoom within
 * DOCUMENT_ZOOM_MIN/MAX, Fit, rotate, page buttons with "n / total",
 * download — works the same. What the native viewer cannot give back: it does
 * not say which page the user scrolled to inside it, and rotation turns the
 * whole frame.
 *
 * It fetches only what React's pdf.js would: a PDF `src` that is a URL is read
 * once (as pdf.js reads it), the frame is then given those bytes as a blob, so
 * the document is downloaded once. A URL that cannot be read from script (no
 * CORS) is framed as it is, with no page count. Images and other kinds are
 * never fetched.
 *
 * Zoom, page and rotation are `model()`s (controlled with `[(zoom)]`,
 * uncontrolled with `defaultZoom`), as React's controlled-or-uncontrolled
 * knobs. React's `onDownload(src, name)` is `(download)` with `{ src, name }`;
 * as in React, the download button exists only when something listens.
 * `workerSrc` is React's pdf.js worker and has no counterpart here.
 */
@Component({
  selector: "zen-document-viewer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Icon],
  host: { style: "display: contents", "[attr.class]": "null", "[attr.name]": "null", "[attr.type]": "null", "[attr.height]": "null" },
  template: `
    <div [class]="rootClass()">
      @if (toolbar()) {
        <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-1 zen-border-b zen-border-zen-border zen-bg-zen-muted zen-px-2 zen-py-1.5">
          @if (name()) {
            <span class="zen-me-2 zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground">{{ name() }}</span>
          }
          <button zenButton variant="ghost" size="sm" [attr.aria-label]="locale.t('documentViewer.zoomOut')" [disabled]="zoomNow() <= minZoom()" (click)="stepZoom(-1)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12" /></svg>
          </button>
          <span aria-live="polite" class="zen-min-w-12 zen-text-center zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ percent() }}</span>
          <button zenButton variant="ghost" size="sm" [attr.aria-label]="locale.t('documentViewer.zoomIn')" [disabled]="zoomNow() >= maxZoom()" (click)="stepZoom(1)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          </button>
          <button zenButton variant="ghost" size="sm" (click)="fitNow()">{{ locale.t("documentViewer.fit") }}</button>
          <button zenButton variant="ghost" size="sm" [attr.aria-label]="locale.t('documentViewer.rotate')" (click)="rotate()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="21 4 21 10 15 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L21 10" /></svg>
          </button>

          @if (kind() === "pdf" && pageCount() > 1) {
            <span class="zen-mx-1 zen-h-4 zen-w-px zen-bg-zen-border" aria-hidden="true"></span>
            <button zenButton variant="ghost" size="sm" [attr.aria-label]="locale.t('documentViewer.previousPage')" [disabled]="pageNow() <= 1" (click)="setPageTo(pageNow() - 1)">
              <svg zenIcon name="chevron-left" [size]="16" class="rtl:zen-rotate-180"></svg>
            </button>
            <span class="zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ pageNow() }} / {{ pageCount() }}</span>
            <button zenButton variant="ghost" size="sm" [attr.aria-label]="locale.t('documentViewer.nextPage')" [disabled]="pageNow() >= pageCount()" (click)="setPageTo(pageNow() + 1)">
              <svg zenIcon name="chevron-right" [size]="16" class="rtl:zen-rotate-180"></svg>
            </button>
          }

          @if (canDownload()) {
            <span class="zen-ms-auto"></span>
            <button zenButton variant="ghost" size="sm" [attr.aria-label]="locale.t('documentViewer.download')" (click)="emitDownload()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            </button>
          }
        </div>
      }

      <div #scroller [style.height]="height()" class="zen-flex zen-w-full zen-justify-center zen-overflow-auto zen-bg-zen-muted zen-p-4">
        @if (kind() === "image") {
          <img
            [src]="url()"
            [alt]="name() ?? locale.t('documentViewer.document')"
            [style.width]="natural() ? natural()!.width * zoomNow() + 'px' : 'auto'"
            style="height: auto; max-width: none; align-self: flex-start"
            [style.transform]="'rotate(' + rotationNow() + 'deg)'"
            (load)="onImageLoad($event)"
            (error)="onImageError()"
          />
        }

        @if (kind() === "pdf" && frameSrc(); as f) {
          <div #frameBox data-pdf-frame class="zen-relative zen-min-h-0 zen-w-full zen-self-stretch">
            @for (u of [f.key]; track u) {
              <iframe
                [src]="f.safe"
                [title]="name() ?? locale.t('documentViewer.document')"
                class="zen-absolute zen-left-1/2 zen-top-1/2 zen-border-0 zen-bg-zen-background zen-shadow-zen-sm"
                [style.width.px]="f.turned ? box().height : box().width"
                [style.height.px]="f.turned ? box().width : box().height"
                [style.transform]="'translate(-50%, -50%) rotate(' + rotationNow() + 'deg)'"
              ></iframe>
            }
          </div>
        }

        @if (kind() === "unknown") {
          <div class="zen-m-auto zen-flex zen-flex-col zen-items-center zen-gap-2 zen-text-center">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="zen-text-zen-muted-fg"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ unsupportedMessage() ?? locale.t("documentViewer.noPreviewForThisFile") }}</p>
            @if (canDownload()) {
              <button zenButton variant="outline" size="sm" (click)="emitDownload()">{{ locale.t("documentViewer.download") }}</button>
            }
          </div>
        }

        @if (status() === "error" && error()) {
          <p class="zen-m-auto zen-text-sm zen-text-zen-error">{{ error() }}</p>
        }
      </div>
    </div>
  `,
})
export class DocumentViewer implements OnInit {
  readonly src = input.required<string | Blob>();
  /** MIME type. Inferred from a Blob's `.type` or the URL's extension when omitted. */
  readonly type = input<string>();
  /** Shown in the toolbar and used as the download filename. */
  readonly name = input<string>();
  /** Zoom, 1 = 100%. Two-way: `[(zoom)]`. */
  readonly zoom = model<number | undefined>(undefined);
  readonly defaultZoom = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly minZoom = input(DOCUMENT_ZOOM_MIN, { transform: numberAttribute });
  readonly maxZoom = input(DOCUMENT_ZOOM_MAX, { transform: numberAttribute });
  /** A multiplier per press, not an addend. Default 1.25. */
  readonly zoomStep = input(1.25, { transform: numberAttribute });
  /** The page, 1-based. Ignored for images. Two-way: `[(page)]`. */
  readonly page = model<number | undefined>(undefined);
  readonly defaultPage = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Quarter turns, in degrees. Two-way: `[(rotation)]`. */
  readonly rotation = model<number | undefined>(undefined);
  readonly defaultRotation = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Reset zoom, page and rotation when `src` changes. Default `true`. */
  readonly resetOnSrcChange = input(true, { transform: booleanAttribute });
  /** What the fit button computes. Default `"contain"`. */
  readonly fit = input<DocumentFit>("contain");
  readonly toolbar = input(true, { transform: booleanAttribute });
  /** CSS height for the scroller. Default `"32rem"`. */
  readonly height = input<string>("32rem");
  /** Shown for a type it cannot draw. */
  readonly unsupportedMessage = input<string>();
  /** Presence adds the download button — an absent control beats a dead one. */
  readonly download = output<{ src: string; name?: string }>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly sanitizer = inject(DomSanitizer);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>("scroller");
  private readonly frameBox = viewChild<ElementRef<HTMLElement>>("frameBox");

  protected readonly canDownload = signal(false);
  private controlled = { zoom: false, page: false, rotation: false };

  private bound(z: number): number {
    return Number.isNaN(z) ? 1 : Math.min(this.maxZoom(), Math.max(this.minZoom(), z));
  }
  protected readonly zoomNow = computed(() => this.bound(this.zoom() ?? 1));
  protected readonly pageNow = computed(() => Math.max(1, Math.floor(this.page() ?? 1)));
  protected readonly rotationNow = computed(() => normalizeRotation(this.rotation() ?? 0));
  protected readonly percent = computed(() => `${Math.round(this.zoomNow() * 100)}%`);

  /** A Blob becomes an object URL, revoked when the Blob changes or the viewer goes. */
  private readonly objectUrl = computed(() => {
    const s = this.src();
    return s instanceof Blob ? URL.createObjectURL(s) : "";
  });
  protected readonly url = computed(() => {
    const s = this.src();
    return s instanceof Blob ? this.objectUrl() : s;
  });
  private readonly mime = computed(() => {
    const s = this.src();
    return this.type() ?? (s instanceof Blob ? s.type : undefined);
  });
  protected readonly kind = computed<DocumentKind>(() => inferDocumentKind(this.url(), this.mime()));

  protected readonly status = signal<"idle" | "loading" | "ready" | "error">("idle");
  protected readonly error = signal("");
  protected readonly natural = signal<{ width: number; height: number } | undefined>(undefined);
  protected readonly pageCount = signal(1);
  /** What the frame shows: the PDF's bytes as a blob URL, or the caller's URL when they could not be read. */
  private readonly frameBase = signal("");
  /** The frame box's size, for the rotated frame (a quarter turn swaps its sides). */
  protected readonly box = signal({ width: 0, height: 0 });

  protected readonly frameSrc = computed(() => {
    const base = this.frameBase();
    if (!base) return null;
    const params = `page=${this.pageNow()}&zoom=${Math.round(this.zoomNow() * NATIVE_ZOOM_PER_POINT * 100) / 100}&toolbar=0&navpanes=0`;
    const key = `${base.split("#")[0]}#${params}`;
    return { key, safe: this.sanitizer.bypassSecurityTrustResourceUrl(key) as SafeResourceUrl, turned: this.rotationNow() % 180 !== 0 };
  });

  protected readonly rootClass = computed(() =>
    cn(
      "zen-flex zen-w-full zen-flex-col zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background",
      this.userClass(),
    ),
  );

  /** Bumped on every load and compared before anything is written: a slow first document must not paint over a fast second one. */
  private token = 0;
  private frameObjectUrl = "";

  constructor() {
    const destroy = inject(DestroyRef);

    let lastObjectUrl = "";
    effect(() => {
      const u = this.objectUrl();
      if (lastObjectUrl && lastObjectUrl !== u) URL.revokeObjectURL(lastObjectUrl);
      lastObjectUrl = u;
    });

    // A new document: reset the knobs nobody controls, then load what the kind needs.
    let first = true;
    effect(() => {
      const url = this.url();
      const kind = this.kind();
      const src = this.src();
      untracked(() => this.load(url, kind, src, first));
      first = false;
    });

    afterNextRender(() => {
      const ro = new ResizeObserver(() => this.measureBox());
      const watch = () => {
        const el = this.frameBox()?.nativeElement;
        if (el) ro.observe(el);
      };
      watch();
      // The frame box appears only once a PDF is ready; observe it when it does.
      const mo = new MutationObserver(() => watch());
      const root = this.scroller()?.nativeElement;
      if (root) mo.observe(root, { childList: true });
      destroy.onDestroy(() => {
        ro.disconnect();
        mo.disconnect();
      });
    });

    destroy.onDestroy(() => {
      this.token++;
      if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
      if (this.frameObjectUrl) URL.revokeObjectURL(this.frameObjectUrl);
    });
  }

  ngOnInit(): void {
    this.canDownload.set(isListened(this.download));
    this.controlled = { zoom: this.zoom() !== undefined, page: this.page() !== undefined, rotation: this.rotation() !== undefined };
    if (!this.controlled.zoom) seedModel(this.zoom, this.defaultZoom() ?? 1);
    if (!this.controlled.page) seedModel(this.page, Math.max(1, Math.floor(this.defaultPage() ?? 1)));
    if (!this.controlled.rotation) seedModel(this.rotation, this.defaultRotation() ?? 0);
  }

  private measureBox(): void {
    const el = this.frameBox()?.nativeElement;
    if (el) this.box.set({ width: el.clientWidth, height: el.clientHeight });
  }

  private load(url: string, kind: DocumentKind, src: string | Blob, first: boolean): void {
    this.natural.set(undefined);
    if (!first && this.resetOnSrcChange()) {
      if (!this.controlled.zoom) seedModel(this.zoom, this.defaultZoom() ?? 1);
      if (!this.controlled.page) seedModel(this.page, 1);
      if (!this.controlled.rotation) seedModel(this.rotation, this.defaultRotation() ?? 0);
    }
    if (this.frameObjectUrl) URL.revokeObjectURL(this.frameObjectUrl);
    this.frameObjectUrl = "";
    this.frameBase.set("");
    const mine = ++this.token;
    if (!url) return;

    if (kind !== "pdf") {
      this.pageCount.set(1);
      this.status.set(kind === "image" ? "loading" : "error");
      this.error.set("");
      return;
    }

    this.status.set("loading");
    this.error.set("");
    void this.readBytes(url, src).then(
      async (bytes) => {
        if (mine !== this.token) return;
        if (!bytes) {
          // Not readable from script (a cross-origin URL without CORS): the browser can still show it.
          this.pageCount.set(1);
          this.frameBase.set(url);
          this.status.set("ready");
          return;
        }
        if (!isPdf(bytes)) {
          this.status.set("error");
          this.error.set(this.locale.t("documentViewer.pdfFailed"));
          return;
        }
        const info = await readPdfInfo(bytes);
        if (mine !== this.token) return;
        this.pageCount.set(info.pages ?? 1);
        if (info.size) this.natural.set(info.size);
        if (this.pageNow() > (info.pages ?? 1)) this.setPageTo(1);
        this.frameObjectUrl = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
        this.frameBase.set(this.frameObjectUrl);
        this.status.set("ready");
        queueMicrotask(() => this.measureBox());
      },
      () => {
        if (mine !== this.token) return;
        this.status.set("error");
        this.error.set(this.locale.t("documentViewer.pdfFailed"));
      },
    );
  }

  /** The PDF's bytes: a Blob's own, a data: URL's, or one read of the URL (as pdf.js would). Null when unreadable. */
  private async readBytes(url: string, src: string | Blob): Promise<Uint8Array | null> {
    if (src instanceof Blob) return new Uint8Array(await src.arrayBuffer());
    if (url.startsWith("data:")) return dataUrlBytes(url);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      return new Uint8Array(await res.arrayBuffer());
    } catch (e) {
      // A CORS refusal is a TypeError and leaves the URL framable; an HTTP error is a failed load.
      if (e instanceof TypeError) return null;
      throw e;
    }
  }

  private setZoomTo(next: number): void {
    this.zoom.set(this.bound(next));
  }
  protected stepZoom(dir: number): void {
    const z = this.zoomNow();
    this.setZoomTo(Math.round((dir >= 0 ? z * this.zoomStep() : z / this.zoomStep()) * 1e4) / 1e4);
  }
  protected setPageTo(next: number): void {
    this.page.set(Math.min(this.pageCount(), Math.max(1, next)));
  }
  protected rotate(): void {
    this.rotation.set(normalizeRotation(this.rotationNow() + 90));
  }

  protected fitNow(): void {
    const box = this.scroller()?.nativeElement;
    const natural = this.natural();
    if (!box || !natural) return;
    this.setZoomTo(fitScale(natural, { width: box.clientWidth - 32, height: box.clientHeight - 32 }, this.fit(), this.rotationNow()));
  }

  protected onImageLoad(e: Event): void {
    const img = e.target as HTMLImageElement;
    this.natural.set({ width: img.naturalWidth, height: img.naturalHeight });
    this.status.set("ready");
  }
  protected onImageError(): void {
    this.status.set("error");
    this.error.set(this.locale.t("documentViewer.imageFailed"));
  }

  protected emitDownload(): void {
    this.download.emit({ src: this.url(), name: this.name() });
  }
}

function optionalNumber(v: unknown): number | undefined {
  return v === undefined || v === null || v === "" ? undefined : numberAttribute(v);
}

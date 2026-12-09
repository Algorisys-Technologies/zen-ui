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

/**
 * Camera — the Angular port of React's webcam capture, with no dependency.
 *
 *   <zen-camera (capture)="save($event)" facingMode="user" />
 *
 * React wraps `react-webcam` (an optional peer); this binding has no
 * third-party code, so it talks to `navigator.mediaDevices.getUserMedia`
 * directly, as the Solid and vanilla bindings do. `(capture)` is React's
 * `onCapture`: a data-URL screenshot, drawn the way react-webcam draws it (the
 * displayed width, the stream's aspect ratio, mirrored when the preview is).
 *
 * Until the stream plays, a box of the video's size says "Loading camera…"
 * (React's Suspense fallback). Permission denial and missing hardware are
 * said in the same box, as `role="alert"`, rather than leaving a black video.
 * Changing `facingMode`, `width` or `height` restarts the stream; destroying
 * the component stops every track. `muted` is bound as a PROPERTY: the static
 * attribute only sets `defaultMuted` on a script-created element, and an
 * unmuted video can be refused autoplay. Requires a secure context (https or
 * localhost).
 */
@Component({
  selector: "zen-camera",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `
    <video
      #video
      autoplay
      [muted]="true"
      playsinline
      [width]="width()"
      [height]="height()"
      class="zen-rounded-zen-md zen-border zen-border-zen-border"
      [style.transform]="mirrored() ? 'scaleX(-1)' : null"
      [style.display]="status() ? 'none' : null"
    ></video>
    @if (status(); as s) {
      <div
        class="zen-flex zen-items-center zen-justify-center zen-text-center zen-text-sm"
        [class.zen-text-zen-muted-fg]="!failed()"
        [class.zen-text-zen-error]="failed()"
        [attr.role]="failed() ? 'alert' : null"
        [style.width.px]="width()"
        [style.height.px]="height()"
      >{{ s }}</div>
    }
    <button
      type="button"
      class="zen-inline-flex zen-h-9 zen-items-center zen-justify-center zen-rounded-zen-md zen-bg-zen-primary zen-px-4 zen-text-sm zen-font-medium zen-text-zen-primary-fg zen-transition-colors hover:zen-opacity-90 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2"
      (click)="shoot()"
    >
      <ng-content select="[captureLabel]">{{ locale.t("camera.capture") }}</ng-content>
    </button>
  `,
})
export class Camera {
  protected readonly locale = injectLocale();

  readonly width = input(480, { transform: numberAttribute });
  readonly height = input(360, { transform: numberAttribute });
  readonly facingMode = input<"user" | "environment">("user");
  readonly screenshotFormat = input<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");
  readonly mirrored = input(true, { transform: booleanAttribute });
  /** React's `onCapture`: the screenshot as a data URL. */
  readonly capture = output<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-items-center zen-gap-3", this.userClass()));
  /** The words in the video's place: loading, or why there is no picture. Null once it plays. */
  protected readonly status = signal<string | null>(null);
  protected readonly failed = signal(false);

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>("video");
  private stream: MediaStream | null = null;
  /** Bumped per start, so a getUserMedia that resolves after a restart or destroy is dropped. */
  private generation = 0;

  constructor() {
    effect(() => {
      const constraints = { facingMode: this.facingMode(), width: this.width(), height: this.height() };
      untracked(() => void this.start(constraints));
    });
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
      this.stop();
    });
  }

  private stop(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  private async start(video: MediaTrackConstraints): Promise<void> {
    const gen = ++this.generation;
    this.stop();
    this.failed.set(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      this.fail(this.locale.t("camera.unavailable"));
      return;
    }
    this.status.set(this.locale.t("camera.loading"));
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video });
    } catch (err) {
      if (gen !== this.generation) return;
      const name = (err as DOMException)?.name;
      this.fail(
        name === "NotAllowedError" || name === "SecurityError"
          ? this.locale.t("camera.permissionDenied")
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? this.locale.t("camera.notFound")
            : this.locale.t("camera.failed"),
      );
      return;
    }
    if (gen !== this.generation) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    this.stream = stream;
    const el = this.video().nativeElement;
    el.srcObject = stream;
    this.status.set(null);
    await el.play().catch(() => {
      /* autoplay rejection is not fatal — the stream still paints once played */
    });
  }

  private fail(message: string): void {
    this.failed.set(true);
    this.status.set(message);
  }

  /** Draws the current frame; does nothing before the stream has one (react-webcam's getScreenshot returns null). */
  protected shoot(): void {
    const v = this.video().nativeElement;
    if (!this.stream || !v.videoWidth || !v.videoHeight) return;
    const width = v.clientWidth || this.width();
    const height = width / (v.videoWidth / v.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (this.mirrored()) {
      // Match what the user sees: a mirrored preview yields a mirrored shot.
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0, width, height);
    this.capture.emit(canvas.toDataURL(this.screenshotFormat(), 0.92));
  }
}

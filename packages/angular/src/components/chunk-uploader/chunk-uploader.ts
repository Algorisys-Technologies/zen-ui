import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  DEFAULT_CHUNK_SIZE,
  DEFAULT_MAX_ATTEMPTS,
  nextAttemptDelay,
  planChunks,
  shouldRetry,
  uploadProgress,
  type ChunkPlanItem,
} from "@algorisys/zen-ui-core/chunk-upload";
import { Button } from "../button/button";
import { Progress } from "../progress/progress";
import { injectLocale } from "../locale/locale";

export interface ChunkMeta {
  index: number;
  /** Total number of chunks, so a server can recognise the last one. */
  total: number;
  start: number;
  end: number;
  /** 1-based; 1 on the first try. */
  attempt: number;
  file: File;
}

export type ChunkUploadStatus = "idle" | "uploading" | "paused" | "complete" | "error";

const formatBytes = (n: number): string => {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 10 ? 0 : 1)} ${units[i]}`;
};

/**
 * ChunkUploader — the Angular port of React's `<ChunkUploader>`: a large file
 * sent in pieces, with progress you can pause and resume.
 *
 *   <zen-chunk-uploader [file]="recording" [uploadChunk]="send" (complete)="finalise($event)" />
 *
 * **It does not know your endpoint.** `uploadChunk` is yours: it receives the
 * slice and its metadata and returns a promise. What zen-ui owns is the
 * arithmetic and the retry policy — `@algorisys/zen-ui-core/chunk-upload`,
 * shared with every binding: the chunks tile the file exactly, retries are
 * bounded, and the backoff doubles.
 *
 * React's three callbacks are outputs here. `onProgress(percent, done, total)`
 * and `onError(error, meta)` take more than one argument, so `(progress)` and
 * `(error)` emit one object with those names.
 */
@Component({
  selector: "zen-chunk-uploader",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Progress],
  // React renders a <p> with no file and a <div> with one, and `className`
  // lands on whichever it is: the host gets out of the way.
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @let f = file();
    @if (!f) {
      <p [class]="emptyClasses()">{{ locale.t("chunkUploader.noFileSelected") }}</p>
    } @else {
      <div [class]="rootClasses()">
        <div class="zen-flex zen-items-baseline zen-justify-between zen-gap-3">
          <span class="zen-min-w-0 zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground">{{ f.name }}</span>
          <span class="zen-shrink-0 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ progressText() }}</span>
        </div>

        @if (showProgress()) {
          <zen-progress [value]="percent()" [color]="status() === 'error' ? 'error' : status() === 'complete' ? 'success' : 'primary'" />
        }

        <div class="zen-flex zen-items-center zen-gap-2">
          <span [attr.data-status]="status()" [class]="status() === 'error' ? 'zen-text-xs zen-text-zen-error' : 'zen-text-xs zen-text-zen-muted-fg'">{{ statusText() }}</span>
          <span class="zen-ms-auto zen-flex zen-gap-2">
            @if (status() === "uploading") {
              <button zenButton size="sm" variant="outline" (click)="pause()">{{ locale.t("chunkUploader.pause") }}</button>
            }
            @if (status() === "paused" || status() === "error" || (status() === "idle" && !autoStart())) {
              <!-- Resume, not restart: the cursor sits on the chunk that failed. -->
              <button zenButton size="sm" (click)="start()">{{ actionText() }}</button>
            }
          </span>
        </div>

        <!-- Announced at the boundaries, not per chunk: a 400-chunk upload
             announcing every step is unusable with a screen reader. -->
        <span class="zen-sr-only" aria-live="polite">{{ announcement() }}</span>
      </div>
    }
  `,
})
export class ChunkUploader {
  /** Omit to render the idle state; set it to begin. */
  readonly file = input<File | null | undefined>(null);
  /** Send one slice. Reject to trigger the retry policy. */
  readonly uploadChunk = input.required<(blob: Blob, meta: ChunkMeta) => Promise<unknown>>();
  /** Bytes per chunk. Default 5 MB. */
  readonly chunkSize = input(DEFAULT_CHUNK_SIZE, { transform: numberAttribute });
  /** Tries per chunk before giving up. Default 3. */
  readonly maxAttempts = input(DEFAULT_MAX_ATTEMPTS, { transform: numberAttribute });
  /** Start as soon as a `file` arrives. Default `true`. */
  readonly autoStart = input(true, { transform: booleanAttribute });
  /** Hide the built-in bar and drive it from `(progress)` instead. */
  readonly showProgress = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** After each chunk lands. React's `onProgress(percent, done, total)`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name (onProgress); nothing inside this component fires a native `progress` event.
  readonly progress = output<{ percent: number; done: number; total: number }>();
  /** Every chunk landed. Call your finalise endpoint here. */
  readonly complete = output<File>();
  /** A chunk exhausted its attempts. The upload stops; Retry resumes it. React's `onError(error, meta)`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name (onError); nothing inside this component fires a native `error` event.
  readonly error = output<{ error: Error; meta: ChunkMeta }>();

  protected readonly locale = injectLocale();
  protected readonly status = signal<ChunkUploadStatus>("idle");
  private readonly done = signal(0);
  private readonly errorText = signal("");
  private readonly chunks = computed<ChunkPlanItem[]>(() => {
    const f = this.file();
    return f ? planChunks(f.size, this.chunkSize()) : [];
  });

  /* Plain fields, not signals: the loop reads these between awaits and must
     see the current value, not the one captured when the run started. */
  private paused = false;
  private running = false;
  private cursor = 0;
  private destroyed = false;

  protected readonly percent = computed(() => uploadProgress(this.done(), this.chunks().length));
  protected readonly progressText = computed(() => {
    const chunks = this.chunks();
    const done = this.done();
    const bytesDone = chunks.slice(0, done).reduce((sum, c) => sum + (c.end - c.start), 0);
    return this.locale.t("chunkUploader.progress", {
      done: formatBytes(bytesDone),
      size: formatBytes(this.file()?.size ?? 0),
      chunk: done,
      count: chunks.length,
    });
  });
  protected readonly statusText = computed(() => {
    switch (this.status()) {
      case "complete":
        return this.locale.t("chunkUploader.uploaded");
      case "error":
        return this.locale.t("chunkUploader.failed", { error: this.errorText() });
      case "paused":
        return this.locale.t("chunkUploader.paused");
      case "uploading":
        return `${this.percent()}%`;
      default:
        return this.locale.t("chunkUploader.ready");
    }
  });
  protected readonly actionText = computed(() =>
    this.status() === "error"
      ? this.locale.t("chunkUploader.retry")
      : this.status() === "paused"
        ? this.locale.t("chunkUploader.resume")
        : this.locale.t("chunkUploader.upload"),
  );
  protected readonly announcement = computed(() => {
    const name = this.file()?.name ?? "";
    if (this.status() === "complete") return this.locale.t("chunkUploader.fileUploaded", { name });
    if (this.status() === "error") return this.locale.t("chunkUploader.fileFailed", { name, error: this.errorText() });
    return "";
  });
  protected readonly emptyClasses = computed(() => cn("zen-m-0 zen-text-sm zen-text-zen-muted-fg", this.userClass()));
  protected readonly rootClasses = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-2", this.userClass()));

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.paused = true;
    });
    /* A new file is a new upload, from the beginning. */
    effect(() => {
      const file = this.file();
      const auto = this.autoStart();
      this.chunks();
      this.maxAttempts();
      untracked(() => {
        this.cursor = 0;
        this.paused = false;
        this.done.set(0);
        this.errorText.set("");
        this.status.set("idle");
        if (file && auto) void this.run();
      });
    });
  }

  protected pause(): void {
    this.paused = true;
  }

  protected start(): void {
    void this.run();
  }

  private async run(): Promise<void> {
    const file = this.file();
    const chunks = this.chunks();
    const maxAttempts = this.maxAttempts();
    /* One drain at a time. Two would send the same chunk twice, and a server
       that appends rather than assembles would corrupt the file. */
    if (this.running || !file || chunks.length === 0) return;
    this.running = true;
    this.paused = false;
    this.status.set("uploading");
    this.errorText.set("");

    try {
      while (this.cursor < chunks.length) {
        if (this.paused) {
          if (!this.destroyed) this.status.set("paused");
          return;
        }
        const chunk = chunks[this.cursor]!;
        const blob = file.slice(chunk.start, chunk.end);
        let attempt = 0;
        let sent = false;

        while (!sent) {
          attempt++;
          const meta: ChunkMeta = { index: chunk.index, total: chunks.length, start: chunk.start, end: chunk.end, attempt, file };
          try {
            await this.uploadChunk()(blob, meta);
            sent = true;
          } catch (e) {
            const err = e instanceof Error ? e : new Error(String(e));
            if (!shouldRetry(attempt, maxAttempts)) {
              /* Stopping ON the failed chunk, not past it: Retry then picks up
                 exactly where it stopped rather than skipping a hole into the
                 middle of the file. */
              this.status.set("error");
              this.errorText.set(err.message);
              this.error.emit({ error: err, meta });
              return;
            }
            await new Promise((r) => setTimeout(r, nextAttemptDelay(attempt)));
            if (this.paused) {
              if (!this.destroyed) this.status.set("paused");
              return;
            }
          }
        }

        this.cursor++;
        this.done.set(this.cursor);
        this.progress.emit({ percent: uploadProgress(this.cursor, chunks.length), done: this.cursor, total: chunks.length });
      }

      this.status.set("complete");
      this.complete.emit(file);
    } finally {
      this.running = false;
    }
  }
}

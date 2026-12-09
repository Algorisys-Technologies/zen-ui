import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterEveryRender,
  computed,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
  type OnInit,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  MIN_MEDIA_RANGE,
  clampBadgePct,
  dragClipEdge,
  formatMediaTime,
  moveClip,
  waveformPath,
  type WaveformClip,
} from "@algorisys/zen-ui-core/media";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

export type { WaveformClip };

type DragMode = "move" | "start" | "end";

/**
 * Waveform — the Angular port of React's audio lane: peaks drawn as a filled
 * envelope, with an optional draggable clip window (move to place, edge-drag
 * to trim).
 *
 *   <zen-waveform
 *     [peaks]="peaks"
 *     [duration]="video.duration"
 *     [audioDuration]="audio.duration"
 *     [clip]="clip()"
 *     (clipInput)="clip.set($event)"
 *     (clipCommit)="commitToHistory($event)"
 *     [currentTime]="playhead()" />
 *
 * The lane's axis is `duration`; the clip's `offset` lives on it, its
 * `start`/`end` trim within the audio (`audioDuration`, default `duration`).
 * The math is core's `dragClipEdge` / `moveClip` / `waveformPath`
 * (scripts/check-media.ts). Controlled-only, with MediaTimeline's
 * input/commit grammar: `(clipInput)` per move (falls back to `(clipChange)`),
 * `(clipCommit)` once on release, keyboard nudges on `(clipChange)`.
 */
@Component({
  selector: "zen-waveform",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `
    <div class="zen-w-full zen-overflow-x-auto zen-rounded-zen-md">
      <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -- click-to-seek is a pointer shortcut; the clip and its edges are focusable sliders, as React's -->
      <div
        #lane
        role="group"
        [attr.aria-label]="label() ?? locale.t('waveform.audioWaveform')"
        dir="ltr"
        class="zen-relative zen-h-12 zen-select-none zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-cursor-crosshair"
        [style.width.%]="zoom() * 100"
        style="min-width: 100%"
        (click)="onLaneClick($event)"
        (pointerdown)="resetClickSuppression()"
        (pointermove)="onLanePointerMove($event)"
        (pointerup)="onLanePointerUp()"
        (pointerleave)="hoverTime.set(null)"
      >
        @if (clip(); as c) {
          <div
            role="slider"
            tabindex="0"
            aria-orientation="horizontal"
            [attr.aria-label]="locale.t('waveform.clipPosition')"
            aria-valuemin="0"
            [attr.aria-valuemax]="duration() - (c.end - c.start)"
            [attr.aria-valuenow]="c.offset"
            [attr.aria-valuetext]="formatTime()(c.offset)"
            [class]="clipClasses()"
            [style.left.%]="toPct(c.offset)"
            [style.width.%]="toPct(c.end - c.start)"
            [style.background]="clipClass() ? null : tint"
            (click)="$event.stopPropagation()"
            (pointerdown)="startDrag('move', $event)"
            (keydown)="nudge('move', $event)"
          >
            <svg
              aria-hidden="true"
              class="zen-absolute zen-inset-0 zen-h-full zen-w-full zen-text-zen-primary zen-pointer-events-none"
              [attr.viewBox]="clipViewBox()"
              preserveAspectRatio="none"
            >
              <path [attr.d]="path()" fill="currentColor" fill-opacity="0.7" />
            </svg>
            @for (edge of edges; track edge) {
              <div
                role="slider"
                tabindex="0"
                aria-orientation="horizontal"
                [attr.aria-label]="locale.t(edge === 'start' ? 'waveform.trimStart' : 'waveform.trimEnd')"
                [attr.aria-valuemin]="edge === 'start' ? 0 : c.start + minClipDuration()"
                [attr.aria-valuemax]="edge === 'start' ? c.end - minClipDuration() : audioLength()"
                [attr.aria-valuenow]="c[edge]"
                [attr.aria-valuetext]="formatTime()(c[edge])"
                [class]="edge === 'start' ? handleStartClass : handleEndClass"
                (pointerdown)="startDrag(edge, $event)"
                (keydown)="nudge(edge, $event)"
              ></div>
            }
          </div>
        } @else {
          <svg
            aria-hidden="true"
            class="zen-absolute zen-inset-0 zen-h-full zen-w-full zen-text-zen-primary zen-pointer-events-none"
            [attr.viewBox]="'0 0 ' + wholeWidth() + ' 2'"
            preserveAspectRatio="none"
          >
            <path [attr.d]="path()" fill="currentColor" fill-opacity="0.7" />
          </svg>
        }

        @if (currentTime() !== undefined && duration() > 0) {
          <div
            class="zen-absolute zen-top-0 zen-h-full zen-w-px zen-bg-zen-foreground zen-pointer-events-none zen-z-10"
            [style.left.%]="toPct(currentTime()!)"
          ></div>
        }

        @if (hoverTime() !== null && !dragging()) {
          <div [class]="badgeClass" [style.left.%]="clampBadgePct(toPct(hoverTime()!))">{{ formatTime()(hoverTime()!) }}</div>
        }

        @if (dragTip(); as tip) {
          <div [class]="badgeClass" [style.left.%]="tip.pct">{{ tip.text }}</div>
        }
      </div>
    </div>
  `,
})
export class Waveform implements OnInit {
  protected readonly locale = injectLocale();

  /** Peak amplitudes, 0..1, evenly spread across `audioDuration`. */
  readonly peaks = input.required<number[]>();
  /** The lane's time axis, seconds — the video's length when composed. */
  readonly duration = input.required<number, unknown>({ transform: numberAttribute });
  /** Length of the audio behind `peaks`. Defaults to `duration`. */
  readonly audioDuration = input<number | undefined>(undefined);
  /** The clip window (controlled). Unset renders the whole lane as audio. */
  readonly clip = input<WaveformClip>();
  /** React's `onClipChange`: committed edits — keyboard nudges land here. */
  readonly clipChange = output<WaveformClip>();
  /** React's `onClipInput`: per pointermove during a drag. Falls back to `clipChange`. */
  readonly clipInput = output<WaveformClip>();
  /** React's `onClipCommit`: once, when a drag ends. */
  readonly clipCommit = output<WaveformClip>();
  /** React's `onSeek`: click-to-seek, in lane time. */
  readonly seek = output<number>();
  /** Playhead position in lane time. Unset hides it. */
  readonly currentTime = input<number | undefined>(undefined);
  /** Lane width multiplier, >= 1. Match the MediaTimeline's to align lanes. */
  readonly zoom = input(1, { transform: numberAttribute });
  /** Smallest span a trim can shrink the clip to. Default 0.1s. */
  readonly minClipDuration = input(MIN_MEDIA_RANGE, { transform: numberAttribute });
  /** Timestamp formatter for the badges and aria-valuetext. */
  readonly formatTime = input<(seconds: number) => string>(formatMediaTime);
  /** Colour treatment for the clip window. Replaces the default tint + ring. */
  readonly clipClass = input<string>();
  /** Names the lane for a screen reader. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly edges = ["start", "end"] as const;
  protected readonly clampBadgePct = clampBadgePct;
  protected readonly tint = "color-mix(in srgb, var(--zen-color-primary) 25%, transparent)";
  protected readonly badgeClass = cn(
    "zen-absolute zen-top-0.5 -zen-translate-x-1/2 zen-whitespace-nowrap zen-rounded-zen-sm",
    "zen-bg-zen-foreground zen-px-1.5 zen-text-xs zen-font-mono zen-text-zen-background",
    "zen-pointer-events-none zen-z-20",
  );
  private readonly handleBase =
    "zen-absolute zen-top-0 zen-h-full zen-w-2 zen-cursor-ew-resize zen-bg-zen-primary hover:zen-opacity-80 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";
  protected readonly handleStartClass = cn(this.handleBase, "zen-left-0");
  protected readonly handleEndClass = cn(this.handleBase, "zen-right-0");

  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col", this.userClass()));
  protected readonly audioLength = computed(() => this.audioDuration() ?? this.duration());
  /** One path over ALL peaks; the clip frames its slice by moving the viewBox, so a trim never rebuilds it. */
  protected readonly path = computed(() => waveformPath(this.peaks()));
  protected readonly wholeWidth = computed(() => Math.max(1, this.peaks().length));
  protected readonly clipViewBox = computed(() => {
    const c = this.clip();
    if (!c) return "";
    const n = this.peaks().length;
    const a = this.audioLength();
    return `${(c.start / a) * n} 0 ${((c.end - c.start) / a) * n} 2`;
  });

  protected readonly dragging = signal<DragMode | null>(null);
  protected readonly dragTip = signal<{ pct: number; text: string } | null>(null);
  protected readonly hoverTime = signal<number | null>(null);

  protected readonly clipClasses = computed(() =>
    cn(
      "zen-absolute zen-top-0 zen-h-full",
      this.dragging() === "move" ? "zen-cursor-grabbing" : "zen-cursor-grab",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.clipClass() ?? "zen-ring-1 zen-ring-zen-primary",
    ),
  );

  private draggedClip: WaveformClip | null = null;
  /** Lane-time distance from the grab point to the clip's left edge (body drags). */
  private grabDelta = 0;
  protected suppressClick = false;
  /**
   * A method, not `(pointerdown)="suppressClick = false"`: a DOM handler whose
   * expression evaluates to false makes Angular call preventDefault, which
   * cancelled every pointerdown on the lane.
   */
  protected resetClickSuppression(): void {
    this.suppressClick = false;
  }
  private inputListened = false;
  private lastKey: { from: WaveformClip | undefined; next: WaveformClip } | null = null;

  private readonly lane = viewChild.required<ElementRef<HTMLElement>>("lane");

  constructor() {
    afterEveryRender(() => (this.lastKey = null));
  }

  ngOnInit(): void {
    this.inputListened = isListened(this.clipInput);
  }

  protected toPct(time: number): number {
    return (time / this.duration()) * 100;
  }

  private toTime(clientX: number): number {
    const rect = this.lane().nativeElement.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * this.duration();
  }

  private opts() {
    return { audioDuration: this.audioLength(), laneDuration: this.duration(), minDuration: this.minClipDuration() };
  }

  protected startDrag(mode: DragMode, e: PointerEvent): void {
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic pointer has no capture to take; the drag still runs on the lane */
    }
    if (mode === "move") this.grabDelta = this.toTime(e.clientX) - this.clip()!.offset;
    this.dragging.set(mode);
    this.hoverTime.set(null);
    this.draggedClip = null;
  }

  protected onLanePointerMove(e: PointerEvent): void {
    const dragging = this.dragging();
    if (!dragging) {
      this.hoverTime.set(this.toTime(e.clientX));
      return;
    }
    e.preventDefault();
    const time = this.toTime(e.clientX);
    const c = this.clip()!;
    let next: WaveformClip;
    let tipTime: number;
    if (dragging === "move") {
      next = moveClip(c, time - this.grabDelta, this.duration());
      tipTime = next.offset;
    } else {
      next = dragClipEdge(c, dragging, time, this.opts());
      tipTime = dragging === "start" ? next.offset : next.offset + (next.end - next.start);
    }
    this.draggedClip = next;
    const fmt = this.formatTime();
    this.dragTip.set({ pct: clampBadgePct(this.toPct(tipTime)), text: `${fmt(tipTime)} · ${(next.end - next.start).toFixed(1)}s` });
    (this.inputListened ? this.clipInput : this.clipChange).emit(next);
  }

  protected onLanePointerUp(): void {
    if (!this.dragging()) return;
    if (this.draggedClip) {
      this.clipCommit.emit(this.draggedClip);
      this.suppressClick = true;
    }
    this.dragging.set(null);
    this.dragTip.set(null);
    this.draggedClip = null;
  }

  protected onLaneClick(e: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    this.seek.emit(this.toTime(e.clientX));
  }

  protected nudge(mode: DragMode, e: KeyboardEvent): void {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    // An edge's arrow trims; without this it would bubble to the clip and move it too.
    e.stopPropagation();
    const step = dir * (e.shiftKey ? 1 : this.minClipDuration());
    // A second arrow can land before the caller's new clip has rendered: until
    // the next render, the last emitted clip stands in (see MediaTimeline).
    const c = this.lastKey && this.lastKey.from === this.clip() ? this.lastKey.next : this.clip()!;
    const next =
      mode === "move"
        ? moveClip(c, c.offset + step, this.duration())
        : dragClipEdge(c, mode, (mode === "start" ? c.offset : c.offset + (c.end - c.start)) + step, this.opts());
    this.lastKey = { from: this.clip(), next };
    this.clipChange.emit(next);
  }
}

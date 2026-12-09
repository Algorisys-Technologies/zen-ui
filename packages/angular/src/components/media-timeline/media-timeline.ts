import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  TemplateRef,
  afterEveryRender,
  computed,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
  type OnInit,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  MIN_MEDIA_RANGE,
  clampBadgePct,
  dragRangeEdge,
  formatMediaTime,
  moveRange,
  type MediaRange,
  type MediaRangeMode,
} from "@algorisys/zen-ui-core/media";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

export type { MediaRange, MediaRangeMode };

/**
 * MediaTimeline — the Angular port of React's filmstrip trim track: draggable
 * ranges over optional thumbnails, with a playhead, hover scrubbing and zoom.
 *
 *   <zen-media-timeline
 *     [duration]="video.duration"
 *     [ranges]="ranges()"
 *     [activeIndex]="active()"
 *     (activeIndexChange)="active.set($event)"
 *     (rangesInput)="ranges.set($event)"
 *     (rangesCommit)="commitToHistory($event)"
 *     (seek)="video.currentTime = $event"
 *     [thumbnails]="thumbs"
 *     [currentTime]="playhead()" />
 *
 * Controlled-only, as React's: `ranges`, `activeIndex`, `zoom` and
 * `currentTime` are inputs and the component never changes them itself. Each
 * React callback is an output minus `on` (`onRangesInput` → `(rangesInput)`),
 * so `[(ranges)]` and `[(activeIndex)]` work as two-way sugar. `rangesInput`
 * falls back to `rangesChange` when nobody listens to it, as React's
 * `onRangesInput ?? onRangesChange`.
 *
 * The clamp math is core's `dragRangeEdge` / `moveRange` (scripts/check-media.ts),
 * shared with every binding; nothing here decodes media.
 */
@Component({
  selector: "zen-media-timeline",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NgTemplateOutlet],
  host: { "[class]": "classes()" },
  template: `
    <div class="zen-w-full zen-overflow-x-auto zen-rounded-zen-md">
      <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -- the track's click is a pointer shortcut (seek / deselect); every range edge is a focusable slider with arrow keys, as React's -->
      <div
        #track
        role="group"
        [attr.aria-label]="label() ?? locale.t('mediaTimeline.mediaTimeline')"
        dir="ltr"
        [class]="trackClasses()"
        [style.width.%]="zoom() * 100"
        style="min-width: 100%"
        (click)="onTrackClick($event)"
        (dblclick)="trackDblClick.emit(toTime($event.clientX))"
        (pointerdown)="resetClickSuppression()"
        (pointermove)="onTrackPointerMove($event)"
        (pointerup)="onTrackPointerUp()"
        (pointerleave)="hoverTime.set(null)"
      >
        @if (thumbnails()?.length) {
          <div aria-hidden="true" class="zen-absolute zen-inset-0 zen-flex zen-overflow-hidden zen-opacity-60 zen-pointer-events-none">
            @for (url of thumbnails(); track $index) {
              <img [src]="url" alt="" draggable="false" class="zen-h-full zen-shrink-0 zen-object-cover" [style.width.%]="100 / thumbnails()!.length" />
            }
          </div>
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

        @for (range of ranges(); track $index; let i = $index) {
          <div
            [attr.role]="independent() ? 'slider' : null"
            [attr.tabindex]="independent() ? 0 : null"
            [attr.aria-orientation]="independent() ? 'horizontal' : null"
            [attr.aria-label]="independent() ? locale.t('mediaTimeline.rangePosition', { n: i + 1 }) : null"
            [attr.aria-valuemin]="independent() ? 0 : null"
            [attr.aria-valuemax]="independent() ? duration() - (range.end - range.start) : null"
            [attr.aria-valuenow]="independent() ? range.start : null"
            [attr.aria-valuetext]="independent() ? formatTime()(range.start) : null"
            [class]="rangeClasses(i)"
            [style]="rangeStyle(range, i)"
            (click)="$event.stopPropagation(); activeIndexChange.emit(i)"
            (pointerdown)="onBodyDown(i, $event)"
            (keydown)="onBodyKeyDown(i, $event)"
          >
            @for (edge of edges; track edge) {
              <div
                role="slider"
                tabindex="0"
                aria-orientation="horizontal"
                [attr.aria-label]="locale.t(edge === 'start' ? 'mediaTimeline.rangeStart' : 'mediaTimeline.rangeEnd', { n: i + 1 })"
                aria-valuemin="0"
                [attr.aria-valuemax]="duration()"
                [attr.aria-valuenow]="range[edge]"
                [attr.aria-valuetext]="formatTime()(range[edge])"
                [class]="edge === 'start' ? handleStartClass : handleEndClass"
                [style.background]="colorOf(i) ?? null"
                (pointerdown)="onHandleDown(i, edge, $event)"
                (keydown)="onHandleKeyDown(i, edge, $event)"
              ></div>
            }
            @if (rangeLabel()) {
              <span class="zen-pointer-events-none zen-absolute zen-inset-0 zen-flex zen-items-center zen-px-3 zen-text-xs zen-text-zen-foreground">
                <span class="zen-truncate"><ng-container *ngTemplateOutlet="labelTemplate() ?? textLabel; context: { $implicit: i }" /></span>
              </span>
            }
            @if (i === activeIndex() && removable) {
              <button
                type="button"
                [attr.aria-label]="locale.t('mediaTimeline.removeRange', { n: i + 1 })"
                [class]="removeClass"
                (pointerdown)="$event.stopPropagation()"
                (click)="$event.stopPropagation(); rangeRemove.emit(i)"
              >
                <svg zenIcon name="x" [size]="10"></svg>
              </button>
            }
          </div>
        }
      </div>
    </div>
    <ng-template #textLabel let-i>{{ labelText(i) }}</ng-template>
  `,
})
export class MediaTimeline implements OnInit {
  protected readonly locale = injectLocale();

  /** Total media length, seconds. The track maps [0, duration] to its width. */
  readonly duration = input.required<number, unknown>({ transform: numberAttribute });
  /** The spans (controlled). Partition mode: sorted, non-overlapping; independent: free. */
  readonly ranges = input.required<MediaRange[]>();
  /** `"partition"` (a trim track) or `"independent"` (an overlay-element lane). */
  readonly rangeMode = input<MediaRangeMode>("partition");
  /** The highlighted range; -1 or unset = none. */
  readonly activeIndex = input<number | undefined>(undefined);
  /** React's `onActiveIndexChange`. Empty-track clicks emit -1 in independent mode. */
  readonly activeIndexChange = output<number>();
  /** React's `onRangesChange`: committed edits — keyboard nudges land here. */
  readonly rangesChange = output<MediaRange[]>();
  /** React's `onRangesInput`: per pointermove during a drag. Falls back to `rangesChange`. */
  readonly rangesInput = output<MediaRange[]>();
  /** React's `onRangesCommit`: once, when a drag ends. */
  readonly rangesCommit = output<MediaRange[]>();
  /** React's `onRangeRemove`: listening draws a remove button on the active range. */
  readonly rangeRemove = output<number>();
  /** React's `onSeek`: click-to-seek, and live-seek under a dragged edge. */
  readonly seek = output<number>();
  /** React's `onTrackDblClick`. */
  readonly trackDblClick = output<number>();
  /** Evenly-spread filmstrip images under the ranges. */
  readonly thumbnails = input<string[]>();
  /** Playhead position, seconds. Unset hides it. */
  readonly currentTime = input<number | undefined>(undefined);
  /** Track width multiplier, >= 1. */
  readonly zoom = input(1, { transform: numberAttribute });
  /** Smallest span a drag can shrink a range to. Default 0.1s. */
  readonly minRangeDuration = input(MIN_MEDIA_RANGE, { transform: numberAttribute });
  /** Timestamp formatter for the badges and aria-valuetext. */
  readonly formatTime = input<(seconds: number) => string>(formatMediaTime);
  /** Colour treatment for a range; replaces the default tint + ring. Wins over `rangeColor`. */
  readonly rangeClass = input<(index: number, active: boolean) => string>();
  /** A CSS colour per range: fill, ring and handles are derived from it. */
  readonly rangeColor = input<(index: number, active: boolean) => string>();
  /** The bar's text: a function of the index, or a template given the index as `$implicit`. */
  readonly rangeLabel = input<((index: number) => string) | TemplateRef<{ $implicit: number }>>();
  /** Names the timeline for a screen reader. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly edges = ["start", "end"] as const;
  protected readonly clampBadgePct = clampBadgePct;
  protected readonly badgeClass = cn(
    "zen-absolute zen-top-0.5 -zen-translate-x-1/2 zen-whitespace-nowrap zen-rounded-zen-sm",
    "zen-bg-zen-foreground zen-px-1.5 zen-text-xs zen-font-mono zen-text-zen-background",
    "zen-pointer-events-none zen-z-20",
  );
  private readonly handleBase =
    "zen-absolute zen-top-0 zen-h-full zen-w-3 zen-cursor-ew-resize zen-bg-zen-primary hover:zen-opacity-80 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";
  protected readonly handleStartClass = cn(this.handleBase, "zen-left-0");
  protected readonly handleEndClass = cn(this.handleBase, "zen-right-0");
  protected readonly removeClass = cn(
    "zen-absolute zen-top-1 zen-left-1/2 -zen-translate-x-1/2 zen-z-10",
    "zen-flex zen-h-4 zen-w-4 zen-cursor-pointer zen-items-center zen-justify-center",
    "zen-rounded-zen-full zen-border zen-border-zen-border zen-bg-zen-background zen-p-0",
    "zen-text-zen-muted-fg hover:zen-border-zen-error hover:zen-bg-zen-error hover:zen-text-zen-error-fg",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  );

  protected readonly independent = computed(() => this.rangeMode() === "independent");
  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col", this.userClass()));
  protected readonly trackClasses = computed(() =>
    cn(
      // Overlay lanes are shorter than filmstrip tracks — a per-mode default,
      // because the caller's class lands on the root, out of this one's reach.
      this.independent() ? "zen-h-10" : "zen-h-14",
      "zen-relative zen-select-none zen-overflow-hidden zen-rounded-zen-md",
      "zen-border zen-border-zen-border zen-bg-zen-muted zen-cursor-crosshair",
    ),
  );
  protected readonly labelTemplate = computed(() => {
    const l = this.rangeLabel();
    return l instanceof TemplateRef ? l : null;
  });

  protected readonly dragging = signal<{ index: number; edge: "start" | "end" | "move" } | null>(null);
  protected readonly dragTip = signal<{ pct: number; text: string } | null>(null);
  protected readonly hoverTime = signal<number | null>(null);

  /** The drag's own output, handed to `rangesCommit` on release. */
  private draggedRanges: MediaRange[] | null = null;
  /** A drag ends with a click on the track; without this it would also seek. */
  protected suppressClick = false;
  /**
   * A method, not `(pointerdown)="suppressClick = false"`: a DOM handler whose
   * expression evaluates to false makes Angular call preventDefault, which
   * cancelled every pointerdown on the lane.
   */
  protected resetClickSuppression(): void {
    this.suppressClick = false;
  }
  /** Lane-time distance from the grab point to the range's start (body drags). */
  private grabDelta = 0;
  /** Whether `(rangeRemove)` is bound: React draws the remove button only with `onRangeRemove`. */
  protected removable = false;
  private inputListened = false;
  private lastKey: { from: MediaRange[]; next: MediaRange[] } | null = null;

  private readonly track = viewChild.required<ElementRef<HTMLElement>>("track");

  constructor() {
    afterEveryRender(() => (this.lastKey = null));
  }

  ngOnInit(): void {
    this.removable = isListened(this.rangeRemove);
    this.inputListened = isListened(this.rangesInput);
  }

  protected toPct(time: number): number {
    return (time / this.duration()) * 100;
  }

  /** @internal */
  toTime(clientX: number): number {
    const rect = this.track().nativeElement.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * this.duration();
  }

  protected labelText(i: number): string {
    const l = this.rangeLabel();
    return typeof l === "function" ? l(i) : "";
  }

  protected colorOf(i: number): string | undefined {
    const active = i === this.activeIndex();
    // Precedence: rangeClass > rangeColor > default primary tint.
    return this.rangeClass()?.(i, active) ? undefined : this.rangeColor()?.(i, active);
  }

  protected rangeClasses(i: number): string {
    const active = i === this.activeIndex();
    const custom = this.rangeClass()?.(i, active);
    const color = custom ? undefined : this.rangeColor()?.(i, active);
    const d = this.dragging();
    const moving = d?.edge === "move" && d.index === i;
    return cn(
      "zen-absolute",
      this.independent()
        ? cn(
            "zen-top-1 zen-bottom-1 zen-rounded-zen-sm zen-overflow-hidden",
            moving ? "zen-cursor-grabbing" : "zen-cursor-grab",
            // Outline, not ring: the colour treatment owns the bar's inline
            // box-shadow, which would silently beat a box-shadow focus ring.
            "focus-visible:zen-outline focus-visible:zen-outline-2 focus-visible:zen-outline-zen-ring",
          )
        : "zen-top-0 zen-h-full",
      custom ?? (color ? "" : active ? "zen-ring-2 zen-ring-zen-primary" : "zen-ring-1 zen-ring-zen-primary"),
    );
  }

  protected rangeStyle(range: MediaRange, i: number): Record<string, string> {
    const active = i === this.activeIndex();
    const custom = this.rangeClass()?.(i, active);
    const color = custom ? undefined : this.rangeColor()?.(i, active);
    const style: Record<string, string> = {
      left: `${this.toPct(range.start)}%`,
      width: `${this.toPct(range.end - range.start)}%`,
    };
    // A sliver of a span must stay visible and grabbable.
    if (this.independent()) style["min-width"] = "4px";
    if (!custom) {
      if (color) {
        style["background"] = `color-mix(in srgb, ${color} ${active ? 40 : 25}%, transparent)`;
        style["box-shadow"] = `inset 0 0 0 ${active ? 2 : 1}px ${color}`;
      } else {
        // Inline color-mix, not utilities: token colours are opaque vars, so
        // there is no slash-opacity, and the filmstrip must read through.
        style["background"] = `color-mix(in srgb, var(--zen-color-primary) ${active ? 40 : 20}%, transparent)`;
      }
    }
    return style;
  }

  private emitInput(next: MediaRange[]): void {
    (this.inputListened ? this.rangesInput : this.rangesChange).emit(next);
  }

  private capture(e: PointerEvent, el: EventTarget | null): void {
    try {
      (el as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic pointer has no capture to take; the drag still runs on the track */
    }
  }

  protected onHandleDown(index: number, edge: "start" | "end", e: PointerEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.capture(e, e.target);
    this.dragging.set({ index, edge });
    this.hoverTime.set(null);
    this.draggedRanges = null;
    this.activeIndexChange.emit(index);
  }

  /** Body drags are independent-mode only: a partition range cannot move through its neighbours. */
  protected onBodyDown(index: number, e: PointerEvent): void {
    if (!this.independent()) return;
    e.preventDefault();
    e.stopPropagation();
    this.capture(e, e.currentTarget);
    this.grabDelta = this.toTime(e.clientX) - this.ranges()[index].start;
    this.dragging.set({ index, edge: "move" });
    this.hoverTime.set(null);
    this.draggedRanges = null;
    this.activeIndexChange.emit(index);
  }

  protected onTrackPointerMove(e: PointerEvent): void {
    const dragging = this.dragging();
    if (!dragging) {
      this.hoverTime.set(this.toTime(e.clientX));
      return;
    }
    e.preventDefault();
    const fmt = this.formatTime();
    if (dragging.edge === "move") {
      const { ranges: next, start } = moveRange(
        this.ranges(),
        dragging.index,
        this.toTime(e.clientX) - this.grabDelta,
        this.duration(),
      );
      this.draggedRanges = next;
      const r = next[dragging.index];
      this.dragTip.set({ pct: clampBadgePct(this.toPct(start)), text: `${fmt(start)} · ${(r.end - r.start).toFixed(1)}s` });
      this.emitInput(next);
      return;
    }
    const { ranges: next, edgeTime } = dragRangeEdge(
      this.ranges(),
      dragging.index,
      dragging.edge,
      this.toTime(e.clientX),
      this.duration(),
      this.minRangeDuration(),
      this.rangeMode(),
    );
    this.draggedRanges = next;
    const r = next[dragging.index];
    this.dragTip.set({ pct: clampBadgePct(this.toPct(edgeTime)), text: `${fmt(edgeTime)} · ${(r.end - r.start).toFixed(1)}s` });
    this.emitInput(next);
    this.seek.emit(edgeTime);
  }

  protected onTrackPointerUp(): void {
    // Nothing to do without a drag in flight (React re-rendered here and ate
    // the remove button's click; signals that do not change render nothing).
    if (!this.dragging()) return;
    if (this.draggedRanges) {
      this.rangesCommit.emit(this.draggedRanges);
      this.suppressClick = true;
    }
    this.dragging.set(null);
    this.dragTip.set(null);
    this.draggedRanges = null;
  }

  protected onTrackClick(e: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    // An overlay lane's empty track is the deselect surface, and still seeks.
    if (this.independent()) this.activeIndexChange.emit(-1);
    this.seek.emit(this.toTime(e.clientX));
  }

  protected onHandleKeyDown(index: number, edge: "start" | "end", e: KeyboardEvent): void {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    // The bar's own key handler moves the whole range; a handle's arrow is the handle's.
    e.stopPropagation();
    const ranges = this.keyBase();
    const range = ranges[index];
    const from = edge === "start" ? range.start : range.end;
    const { ranges: next } = dragRangeEdge(
      ranges,
      index,
      edge,
      from + dir * (e.shiftKey ? 1 : this.minRangeDuration()),
      this.duration(),
      this.minRangeDuration(),
      this.rangeMode(),
    );
    this.emitKey(next);
  }

  protected onBodyKeyDown(index: number, e: KeyboardEvent): void {
    if (!this.independent()) return;
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const ranges = this.keyBase();
    const { ranges: next } = moveRange(
      ranges,
      index,
      ranges[index].start + dir * (e.shiftKey ? 1 : this.minRangeDuration()),
      this.duration(),
    );
    this.emitKey(next);
  }

  /**
   * What a key nudges FROM. A second arrow can land before the caller's new
   * `ranges` has rendered (zoneless; measured beside React's demo: two quick
   * presses gave 9 where React gives 9.1), so until the next render the last
   * emitted value stands in for an input that has not caught up. A caller
   * that rejected the edit is honoured once its render lands.
   */
  private keyBase(): MediaRange[] {
    const k = this.lastKey;
    return k && k.from === this.ranges() ? k.next : this.ranges();
  }

  private emitKey(next: MediaRange[]): void {
    this.lastKey = { from: this.ranges(), next };
    this.rangesChange.emit(next);
  }
}

export { MIN_MEDIA_RANGE, formatMediaTime };

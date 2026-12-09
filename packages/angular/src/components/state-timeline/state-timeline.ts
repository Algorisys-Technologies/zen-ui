import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { machineStateMessageKey, type MachineStateTone } from "@algorisys/zen-ui-core/machine-state";
import {
  durationMessage,
  layoutStateTimeline,
  layoutTimelineEvents,
  stateTimelineTotals,
  timelineTicks,
  type StateSegment,
  type StateSegmentInput,
  type TimelineEventInput,
} from "@algorisys/zen-ui-core/state-timeline";
import { injectLocale } from "../locale/locale";
import { injectClock } from "../../lib/clock";
import { isListened } from "../../lib/listened";

/**
 * StateTimeline — the Angular port of React's one machine's states along a
 * window of time.
 *
 *   <zen-state-timeline label="Press 4" [from]="shiftStart" [to]="shiftEnd"
 *                       [segments]="record" (segmentClick)="openCausePicker($event)" />
 *
 * Every stretch is exactly as wide as its duration. A hole in the record is
 * hatched "no data"; nothing is drawn after `now`. Interactive only when
 * `(segmentClick)` is bound (React's "was onSegmentClick passed?"): segments
 * become buttons in one tab stop, walked with the arrow keys (Home / End for
 * the ends). Without it the strip is a picture, and the group's accessible name
 * carries the totals.
 *
 * `now` defaults to a clock that advances every 30 s.
 */

export type StateTimelineSize = "sm" | "md" | "lg";

const FILL: Record<MachineStateTone, string> = {
  running: "zen-bg-zen-state-running",
  down: "zen-bg-zen-state-down",
  setup: "zen-bg-zen-state-setup",
  planned: "zen-bg-zen-state-planned",
  idle: "zen-bg-zen-state-idle",
  unknown: "",
};

// Hatched, not filled: any solid colour would claim something about minutes
// nobody has information about.
const HATCH = "repeating-linear-gradient(135deg, var(--zen-state-unknown) 0 1px, transparent 1px 6px)";

const HEIGHT: Record<StateTimelineSize, string> = {
  sm: "zen-h-3",
  md: "zen-h-6",
  lg: "zen-h-10",
};

@Component({
  selector: "zen-state-timeline",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "group",
    "[attr.aria-label]": "summary()",
    "[class]": "classes()",
    // `label` is an input; Angular would also write a static label="…" onto the host.
    "[attr.label]": "null",
  },
  template: `
    @if (laidEvents().length > 0) {
      <div class="zen-relative zen-h-2" aria-hidden="true">
        @for (ev of laidEvents(); track ev.id) {
          <span
            class="zen-absolute zen-top-0 zen-h-2 zen-w-2 -zen-translate-x-1/2 zen-rotate-45 zen-rounded-zen-sm zen-bg-zen-foreground rtl:zen-translate-x-1/2"
            [style.inset-inline-start.%]="ev.left * 100"
            [attr.title]="clockText(ev.at) + ' ' + ev.label"
          ></span>
        }
      </div>
      <ul class="zen-sr-only" [attr.aria-label]="eventsLabel()">
        @for (ev of laidEvents(); track ev.id) {
          <li>{{ eventText(ev.at, ev.label) }}</li>
        }
      </ul>
    }

    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- the keys come from the segment buttons inside (one tab stop), bubbling here as React's onKeyDown on the strip -->
    <div #strip [class]="stripClasses()" (keydown)="onKeydown($event)">
      @for (s of view(); track s.seg.id) {
        @if (s.clickable) {
          <button
            type="button"
            [attr.data-segment-id]="s.seg.id"
            [attr.data-tone]="s.seg.tone"
            [attr.aria-label]="s.describe"
            [attr.aria-pressed]="s.pressed"
            [attr.title]="s.describe"
            [tabIndex]="stopId() === s.seg.id ? 0 : -1"
            [class]="s.classes"
            [style.inset-inline-start.%]="s.seg.left * 100"
            [style.width.%]="s.seg.width * 100"
            style="min-width: 2px"
            [style.background-image]="s.seg.tone === 'unknown' ? hatch : null"
            (focus)="active.set(s.seg.id)"
            (click)="segmentClick.emit(s.seg)"
          ></button>
        } @else {
          <div
            aria-hidden="true"
            [attr.data-tone]="s.seg.tone"
            [class]="s.classes"
            [style.inset-inline-start.%]="s.seg.left * 100"
            [style.width.%]="s.seg.width * 100"
            style="min-width: 2px"
            [style.background-image]="s.seg.tone === 'unknown' ? hatch : null"
            [attr.title]="s.describe"
          ></div>
        }
      }
      @if (nowLeft() !== null) {
        <span aria-hidden="true" class="zen-absolute zen-inset-y-0 zen-w-px zen-bg-zen-foreground" [style.inset-inline-start.%]="nowLeft()! * 100"></span>
      }
    </div>

    @if (!hideAxis()) {
      <div class="zen-relative zen-h-4 zen-text-xs zen-text-zen-muted-fg zen-tabular-nums" aria-hidden="true">
        @for (tick of tickView(); track tick.at) {
          <span [class]="tick.classes" [style.inset-inline-start.%]="tick.left * 100">{{ tick.text }}</span>
        }
      </div>
    }
  `,
})
export class StateTimeline implements OnInit {
  /** Names the strip — the machine, line or person it is the record of. */
  readonly label = input.required<string>();
  readonly segments = input.required<StateSegmentInput[]>();
  readonly from = input.required<Date | number>();
  readonly to = input.required<Date | number>();
  readonly now = input<Date | number>();
  /** Moments rather than stretches: a batch change, an issue raised. */
  readonly events = input<TimelineEventInput[]>();
  /** IANA zone the axis and times read in — the plant's. Defaults to the browser's. */
  readonly timeZone = input<string>();
  /** Which segments can be clicked. Defaults to every segment that is not a hole. */
  readonly isSegmentClickable = input<(segment: StateSegment) => boolean>();
  /** The selected segment's id, drawn raised. */
  readonly selectedId = input<string>();
  readonly hideAxis = input(false, { transform: booleanAttribute });
  readonly size = input<StateTimelineSize>();
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onSegmentClick`: binding it makes segments buttons. Emits the laid-out segment. */
  readonly segmentClick = output<StateSegment>();

  private readonly locale = injectLocale();
  private readonly clock = injectClock(30_000, () => this.now() === undefined);
  private readonly strip = viewChild.required<ElementRef<HTMLElement>>("strip");
  protected readonly hatch = HATCH;
  private readonly interactive = signal(false);
  protected readonly active = signal<string | undefined>(undefined);
  // About one label per 88px ("06:00 AM" in text-xs is ~60px, plus a gap).
  private readonly stripWidth = signal(576);

  private readonly fromMs = computed(() => +this.from());
  private readonly toMs = computed(() => +this.to());
  private readonly nowMs = computed(() => +(this.now() ?? this.clock()));
  private readonly laid = computed(() =>
    layoutStateTimeline(this.segments(), { from: this.fromMs(), to: this.toMs(), now: this.nowMs() }),
  );
  protected readonly laidEvents = computed(() =>
    layoutTimelineEvents(this.events() ?? [], { from: this.fromMs(), to: this.toMs(), now: this.nowMs() }),
  );
  private readonly ticks = computed(() =>
    timelineTicks(this.fromMs(), this.toMs(), {
      timeZone: this.timeZone(),
      maxTicks: Math.max(2, Math.floor(this.stripWidth() / 88)),
    }),
  );
  protected readonly nowLeft = computed(() => {
    const n = this.nowMs();
    const f = this.fromMs();
    const t = this.toMs();
    return n > f && n < t ? (n - f) / (t - f) : null;
  });

  protected clockText(t: number): string {
    return new Intl.DateTimeFormat(this.locale.locale(), { hour: "2-digit", minute: "2-digit", timeZone: this.timeZone() }).format(t);
  }
  private duration(ms: number): string {
    const d = durationMessage(ms);
    return this.locale.t(d.key, d.values);
  }
  private describe(s: StateSegment): string {
    const state = s.label ?? this.locale.t(machineStateMessageKey(s.state));
    return s.open
      ? this.locale.t("stateTimeline.ongoing", { state, from: this.clockText(s.start), duration: this.duration(s.durationMs) })
      : this.locale.t("stateTimeline.segment", {
          state,
          from: this.clockText(s.start),
          to: this.clockText(s.end),
          duration: this.duration(s.durationMs),
        });
  }
  protected eventText(at: number, label: string): string {
    return this.locale.t("stateTimeline.event", { time: this.clockText(at), label });
  }
  protected readonly eventsLabel = computed(() => this.locale.t("stateTimeline.events"));

  protected readonly summary = computed(() =>
    this.locale.t("stateTimeline.summary", {
      label: this.label(),
      from: this.clockText(this.fromMs()),
      to: this.clockText(this.toMs()),
      totals: stateTimelineTotals(this.laid())
        .map((x) =>
          this.locale.t("stateTimeline.total", { state: this.locale.t(machineStateMessageKey(x.state)), duration: this.duration(x.ms) }),
        )
        .join(", "),
    }),
  );

  private readonly clickable = computed(() => {
    const interactive = this.interactive();
    const pick = this.isSegmentClickable();
    return (s: StateSegment) => interactive && (pick ? pick(s) : !s.gap);
  });
  private readonly targets = computed(() => this.laid().filter(this.clickable()));
  // One tab stop for the whole strip: the focused one, else the selected, else the first.
  protected readonly stopId = computed(() => {
    const targets = this.targets();
    const want = this.active() ?? this.selectedId();
    return targets.find((s) => s.id === want)?.id ?? targets[0]?.id;
  });

  protected readonly view = computed(() => {
    const clickable = this.clickable();
    const selected = this.selectedId();
    return this.laid().map((seg) => {
      const c = clickable(seg);
      return {
        seg,
        clickable: c,
        describe: this.describe(seg),
        pressed: selected === undefined ? null : String(selected === seg.id),
        classes: c
          ? cn(
              "zen-absolute zen-inset-y-0 zen-m-0 zen-cursor-pointer zen-border-0 zen-p-0",
              "hover:zen-brightness-110 focus-visible:zen-z-10 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
              selected === seg.id && "zen-z-10 zen-ring-2 zen-ring-zen-foreground zen-ring-inset",
              FILL[seg.tone],
            )
          : cn("zen-absolute zen-inset-y-0", FILL[seg.tone]),
      };
    });
  });

  protected readonly tickView = computed(() => {
    const t = this.ticks();
    const width = this.stripWidth();
    const zone = this.timeZone();
    const f = new Intl.DateTimeFormat(
      this.locale.locale(),
      t.stepMs >= 24 * 3_600_000 ? { month: "short", day: "numeric", timeZone: zone } : { hour: "2-digit", minute: "2-digit", timeZone: zone },
    );
    return t.ticks.map((tick) => ({
      at: tick.at,
      left: tick.left,
      text: f.format(tick.at),
      // A label within half a label's width of either end is aligned to that end
      // instead of centred, so it never hangs past the strip. Measured in pixels.
      classes: cn(
        "zen-absolute zen-top-0 zen-whitespace-nowrap",
        tick.left * width < 32
          ? ""
          : (1 - tick.left) * width < 32
            ? "-zen-translate-x-full rtl:zen-translate-x-full"
            : "-zen-translate-x-1/2 rtl:zen-translate-x-1/2",
      ),
    }));
  });

  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-1", this.userClass()));
  protected readonly stripClasses = computed(() =>
    cn("zen-relative zen-w-full zen-overflow-hidden zen-rounded-zen-sm zen-bg-zen-muted", HEIGHT[this.size() ?? "md"]),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(([entry]) => this.stripWidth.set(entry.contentRect.width));
      ro.observe(this.strip().nativeElement);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  ngOnInit(): void {
    // React's "was onSegmentClick passed?": a template's (segmentClick) has subscribed by now.
    this.interactive.set(isListened(this.segmentClick));
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (!this.interactive()) return;
    const targets = this.targets();
    const i = targets.findIndex((s) => s.id === this.stopId());
    if (i < 0) return;
    // Arrow keys follow the visual direction: in RTL time runs leftwards.
    const strip = this.strip().nativeElement;
    const rtl = getComputedStyle(strip).direction === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const prev = rtl ? "ArrowRight" : "ArrowLeft";
    let target = -1;
    if (e.key === next) target = Math.min(targets.length - 1, i + 1);
    else if (e.key === prev) target = Math.max(0, i - 1);
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = targets.length - 1;
    else return;
    e.preventDefault();
    const id = targets[target].id;
    this.active.set(id);
    strip.querySelector<HTMLElement>(`[data-segment-id="${CSS.escape(id)}"]`)?.focus();
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  type Signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  DEFAULT_COUNTDOWN_THRESHOLDS,
  countdownLevel,
  crossedThresholds,
  formatCountdown,
  remainingMs,
  type CountdownLevel,
} from "@algorisys/zen-ui-core/countdown";
import { injectLocale } from "../locale/locale";

export type { CountdownLevel };

/** How often the display re-reads the clock. One second is what a countdown needs. */
const TICK_MS = 1000;

interface ClockOptions {
  deadline: () => number;
  thresholds: () => readonly number[] | undefined;
  paused: () => boolean;
  onExpire?: () => void;
  onThreshold?: (seconds: number) => void;
}

/**
 * The shared clock (React's `useCountdown`): one interval per component,
 * reading `deadline - now` each tick rather than accumulating, and re-reading
 * at once when a background tab wakes. Call in an injection context.
 */
function countdownClock(o: ClockOptions): { ms: Signal<number>; level: Signal<CountdownLevel>; text: Signal<string> } {
  const ms = signal(0);
  let fired = false;
  let previous = 0;
  let lastDeadline: number | undefined;

  effect((onCleanup) => {
    const deadline = o.deadline();
    const paused = o.paused();
    const marks = o.thresholds() ?? DEFAULT_COUNTDOWN_THRESHOLDS;
    untracked(() => {
      if (deadline !== lastDeadline) {
        // A new deadline is a new countdown, including one that has already run.
        lastDeadline = deadline;
        fired = false;
        previous = remainingMs(deadline, Date.now());
        ms.set(previous);
      }
      if (paused) return;
      const read = () => {
        const next = remainingMs(deadline, Date.now());
        const passed = crossedThresholds(previous, next, marks);
        previous = next;
        ms.set(next);
        for (const mark of passed) o.onThreshold?.(mark);
        if (next <= 0 && !fired) {
          fired = true;
          o.onExpire?.();
        }
      };
      read();
      const id = setInterval(read, TICK_MS);
      // A tab returning from the background is what a plain interval gets wrong.
      const onVisible = () => {
        if (!document.hidden) read();
      };
      document.addEventListener("visibilitychange", onVisible);
      onCleanup(() => {
        clearInterval(id);
        document.removeEventListener("visibilitychange", onVisible);
      });
    });
  });

  const level = computed(() => countdownLevel(ms(), o.thresholds() ?? DEFAULT_COUNTDOWN_THRESHOLDS));
  const text = computed(() => formatCountdown(ms()));
  return { ms, level, text };
}

const LEVEL_TEXT: Record<CountdownLevel, string> = {
  normal: "zen-text-zen-foreground",
  warning: "zen-text-zen-warning-text",
  critical: "zen-text-zen-error",
  expired: "zen-text-zen-muted-fg",
};

const LEVEL_SOFT: Record<CountdownLevel, string> = {
  normal: "zen-bg-zen-muted zen-text-zen-foreground",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg",
  critical: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg",
  expired: "zen-bg-zen-muted zen-text-zen-muted-fg",
};

/**
 * TimerBadge — the Angular port of React's `<TimerBadge>`: how long is left,
 * and what that means.
 *
 *   <zen-timer-badge [deadline]="endsAt" label="Time left" (expire)="submit()" />
 *
 * It takes a DEADLINE (epoch ms), not a duration: `deadline - now` cannot
 * drift in a throttled background tab, where a decrementing interval runs
 * slow. The maths is core's countdown module, shared by every binding.
 * `(expire)` fires once; `(threshold)` once per mark crossed going down (a
 * tick that jumps over a mark still reports it). Neither owns submission.
 *
 * The host is React's `<span role="timer">`; `aria-live` is off — the
 * per-second figure is for looking at, the thresholds are what get announced.
 * React's `label` is a ReactNode; here it is a string (it also names the timer).
 */
@Component({
  selector: "zen-timer-badge",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "timer",
    "aria-live": "off",
    "[attr.label]": "null",
    "[attr.variant]": "null",
    "[attr.size]": "null",
    "[attr.paused]": "null",
    "[attr.aria-label]": "ariaLabel()",
    "[attr.data-level]": "clock.level()",
    "[class]": "classes()",
  },
  template: `
    @if (label()) {
      <span class="zen-font-normal zen-opacity-80">{{ label() }}</span>
    }
    <span [class]="figureClass()">{{ clock.text() }}</span>
    @if (clock.level() === "critical" && clock.ms() > 0) {
      <span class="zen-sr-only">{{ loc.t("countdown.lessThanAMinuteRemaining") }}</span>
    }
    @if (clock.level() === "expired") {
      <span class="zen-sr-only">{{ loc.t("countdown.timeIsUp") }}</span>
    }
  `,
})
export class TimerBadge {
  /** Epoch milliseconds. */
  readonly deadline = input.required<number>();
  /** Seconds remaining at which to escalate, `[warning, critical]`. Default `[300, 60]`. */
  readonly thresholds = input<readonly number[]>();
  /** Stop the clock without unmounting — a paused or already-submitted test. */
  readonly paused = input(false, { transform: booleanAttribute });
  /** Shown before the figure — "Time left". Omit for the bare clock. */
  readonly label = input<string>();
  /** "soft" (default) is a tinted pill; "bare" is text only, for a toolbar. */
  readonly variant = input<"soft" | "bare">("soft");
  readonly size = input<"sm" | "md">("md");
  readonly userClass = input<string>("", { alias: "class" });
  /** Fires ONCE when the deadline passes. Submission is yours. */
  readonly expire = output<void>();
  /** Fires once per threshold crossed (its seconds), going down. */
  readonly threshold = output<number>();

  protected readonly loc = injectLocale();
  protected readonly clock = countdownClock({
    deadline: () => this.deadline(),
    thresholds: () => this.thresholds(),
    paused: () => this.paused(),
    onExpire: () => this.expire.emit(),
    onThreshold: (s) => this.threshold.emit(s),
  });

  protected readonly ariaLabel = computed(() => {
    const label = this.label();
    const time = this.clock.text();
    return label ? this.loc.t("countdown.labelRemaining", { label, time }) : this.loc.t("countdown.remaining", { time });
  });
  protected readonly classes = computed(() => {
    const level = this.clock.level();
    return cn(
      "zen-inline-flex zen-items-center zen-gap-2 zen-font-medium zen-tabular-nums",
      this.size() === "sm" ? "zen-text-xs" : "zen-text-sm",
      this.variant() === "soft" && cn("zen-rounded-zen-full zen-px-3 zen-py-1", LEVEL_SOFT[level]),
      this.variant() === "bare" && LEVEL_TEXT[level],
      // The last minute pulses: colour alone fails a colour-blind candidate.
      level === "critical" && "zen-animate-pulse motion-reduce:zen-animate-none",
      this.userClass(),
    );
  });
  protected readonly figureClass = computed(() => cn(this.size() === "sm" ? "zen-text-sm" : "zen-text-base", "zen-font-semibold"));
}

/**
 * TestCountdownBar — the Angular port of React's `<TestCountdownBar>`: the
 * header an assessment runs under. On the native `<header>` (a landmark, so
 * an attribute like Breadcrumb's `nav[zenBreadcrumb]`):
 *
 *   <header zenTestCountdownBar [deadline]="endsAt" title="Kata 3" (expire)="autoSubmit()">
 *     Question 4 of 10
 *     <button zenButton size="sm" actions>Submit</button>
 *   </header>
 *
 * Content is React's `children` (beside the title); `[actions]` go on the
 * right after the clock. Sticky by default, at Banner's z-layer. The inner
 * TimerBadge owns the callbacks, so they fire once. React's `title` is a
 * ReactNode; here it is a string (and never the header's tooltip).
 */
@Component({
  selector: "header[zenTestCountdownBar]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TimerBadge],
  host: {
    "[attr.data-level]": "clock.level()",
    "[attr.title]": "null",
    "[class]": "classes()",
  },
  template: `
    @if (title()) {
      <span class="zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground">{{ title() }}</span>
    }
    <div class="zen-flex zen-min-w-0 zen-items-center zen-gap-3 empty:zen-hidden"><ng-content /></div>
    <div class="zen-ms-auto zen-flex zen-items-center zen-gap-2">
      <zen-timer-badge
        [label]="loc.t('countdown.timeLeft')"
        [deadline]="deadline()"
        [thresholds]="thresholds()"
        [paused]="paused()"
        (expire)="expire.emit()"
        (threshold)="threshold.emit($event)"
      />
      <ng-content select="[actions]" />
    </div>
  `,
})
export class TestCountdownBar {
  /** Epoch milliseconds. */
  readonly deadline = input.required<number>();
  /** Seconds remaining at which to escalate, `[warning, critical]`. Default `[300, 60]`. */
  readonly thresholds = input<readonly number[]>();
  readonly paused = input(false, { transform: booleanAttribute });
  /** What is being timed — the test or question name. */
  readonly title = input<string>();
  /** Pin to the top of the scroll container. Default true. */
  readonly sticky = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  readonly expire = output<void>();
  readonly threshold = output<number>();

  protected readonly loc = injectLocale();
  protected readonly clock = countdownClock({
    deadline: () => this.deadline(),
    thresholds: () => this.thresholds(),
    paused: () => this.paused(),
  });
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-w-full zen-flex-wrap zen-items-center zen-gap-3 zen-border-b zen-px-4 zen-py-2",
      "zen-bg-zen-background",
      this.clock.level() === "critical" ? "zen-border-zen-error" : "zen-border-zen-border",
      // z-30 matches Banner's sticky layer, so two sticky bars stack predictably.
      this.sticky() && "zen-sticky zen-top-0 zen-z-30",
      this.userClass(),
    ),
  );
}

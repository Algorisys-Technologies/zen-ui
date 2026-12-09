import { ChangeDetectionStrategy, Component, computed, input, untracked } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { liveState, type LiveState } from "@algorisys/zen-ui-core/live";
import { durationMessage } from "@algorisys/zen-ui-core/state-timeline";
import { injectLocale } from "../locale/locale";
import { injectClock } from "../../lib/clock";

/**
 * LiveIndicator — the Angular port of React's "is what this screen shows
 * current?".
 *
 *   <zen-live-indicator [lastUpdated]="fetchedAt" [connected]="socketOpen" />
 *   ● Updated 12s ago   →   ● Not updated for 3m 10s   →   ● Offline
 *
 * Pass `lastUpdated` as the time of the last SUCCESSFUL update. `connected`
 * false says offline at once. The visible age ticks every second and is not a
 * live region; a separate, hidden `role=status` announces only a change of
 * state, with the age as it was at that moment.
 */

const DOT: Record<LiveState, string> = {
  live: "zen-bg-zen-success",
  stale: "zen-bg-zen-warning-soft-fg",
  offline: "zen-bg-zen-error",
  waiting: "zen-border zen-border-solid zen-border-zen-muted-fg",
};
const TEXT: Record<LiveState, string> = {
  live: "zen-text-zen-muted-fg",
  stale: "zen-font-medium zen-text-zen-warning-soft-fg",
  offline: "zen-font-medium zen-text-zen-error",
  waiting: "zen-text-zen-muted-fg",
};
const STATE_KEY = { live: "live.live", stale: "live.stale", offline: "live.offline", waiting: "live.waiting" } as const;

@Component({
  selector: "zen-live-indicator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-state]": "state()",
    "[class]": "classes()",
  },
  template: `<span aria-hidden="true" [class]="dotClasses()"></span><span>{{ text() }}</span><span class="zen-sr-only" role="status">{{ announcement() }}</span>`,
})
export class LiveIndicator {
  readonly lastUpdated = input<Date | number>();
  /** How old data may get before it is stale. Default 2 minutes. */
  readonly staleAfterMs = input<number>();
  /** false: the app knows the connection is down. */
  readonly connected = input<boolean>();
  /** Pins the clock, for tests and screenshots. */
  readonly now = input<Date | number>();
  readonly size = input<"sm" | "md">();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly clock = injectClock(1000);

  private readonly live = computed(() =>
    liveState({
      lastUpdated: this.lastUpdated(),
      now: this.now() ?? this.clock(),
      staleAfterMs: this.staleAfterMs(),
      connected: this.connected(),
    }),
  );
  protected readonly state = computed(() => this.live().state);

  private age(): string {
    const d = durationMessage(this.live().ageMs ?? 0);
    return this.locale.t(d.key, d.values);
  }

  protected readonly text = computed(() => {
    const s = this.live();
    const t = this.locale.t;
    if (s.state === "live") return s.ageMs !== null && s.ageMs < 5_000 ? t("live.justNow") : t("live.updated", { age: this.age() });
    if (s.state === "stale") return t("live.stale", { age: this.age() });
    if (s.state === "offline") return s.ageMs === null ? t("live.offline") : t("live.offlineFor", { age: this.age() });
    return t("live.waiting");
  });

  /* Recomputed when the STATE changes only (a string, so a tick that leaves it
     the same does not reach here), with the age as it was at that moment: a
     stale screen is announced once, not every second. */
  protected readonly announcement = computed(() => {
    const state = this.state();
    return untracked(() =>
      state === "stale" ? this.locale.t("live.stale", { age: this.age() }) : this.locale.t(STATE_KEY[state]),
    );
  });

  protected readonly classes = computed(() =>
    cn(
      "zen-inline-flex zen-items-center zen-gap-1.5 zen-tabular-nums",
      this.size() === "sm" ? "zen-text-xs" : "zen-text-sm",
      TEXT[this.state()],
      this.userClass(),
    ),
  );
  protected readonly dotClasses = computed(() => cn("zen-h-2 zen-w-2 zen-shrink-0 zen-rounded-zen-full", DOT[this.state()]));
}

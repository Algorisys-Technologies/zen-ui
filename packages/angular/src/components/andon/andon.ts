import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  machineStateMessageKey,
  machineStateTone,
  type MachineState,
  type MachineStateTone,
} from "@algorisys/zen-ui-core/machine-state";
import { andonShowsClock, boardFreshness, sortAndonTiles, DEFAULT_ANDON_STALE_MS } from "@algorisys/zen-ui-core/andon";
import { durationMessage } from "@algorisys/zen-ui-core/state-timeline";
import { injectLocale } from "../locale/locale";
import { injectClock } from "../../lib/clock";
import { isListened } from "../../lib/listened";

/**
 * AndonTile / AndonBoard — the Angular port of React's plant board, read from
 * across the room.
 *
 *   <zen-andon-board [lastUpdated]="fetchedAt" [items]="machines"
 *                    (tileClick)="open($event.id)" />
 *
 * A tile carries a colour, a state in words, a cause and a clock. The clock
 * measures trouble, not uptime: running and idle tiles have none. Past
 * `staleAfterMs` the board greys its tiles out and a banner says how old they
 * are. Tiles keep the order given unless `sort` puts trouble first.
 *
 * React's AndonTile picks its element from `onClick` (a `<button>` with it, a
 * `<div>` without). Here the CALLER picks it, as with StatCard and Button:
 * `<button zenAndonTile [item]="…" (click)="…">` or `<zen-andon-tile>`. The
 * board does the same for its tiles when `(tileClick)` is bound.
 */

export interface AndonItem {
  id: string;
  /** The machine or station. */
  name: string;
  /** Where it is — a line or cell — shown under the name. */
  line?: string;
  state: MachineState;
  /** Overrides the state's tone. */
  tone?: MachineStateTone;
  /** Why ("Jam at infeed"). Shown under the state. */
  cause?: string;
  /** When it entered this state. Drives the clock. */
  since?: Date | number;
}

const FRAME: Record<MachineStateTone, string> = {
  running: "zen-bg-zen-state-running-soft zen-border-zen-state-running",
  down: "zen-bg-zen-state-down-soft zen-border-zen-state-down",
  setup: "zen-bg-zen-state-setup-soft zen-border-zen-state-setup",
  planned: "zen-bg-zen-state-planned-soft zen-border-zen-state-planned",
  idle: "zen-bg-zen-state-idle-soft zen-border-zen-state-idle",
  unknown: "zen-bg-zen-state-unknown-soft zen-border-zen-state-unknown zen-border-dashed",
};

const TEXT: Record<MachineStateTone, string> = {
  running: "zen-text-zen-state-running-soft-fg",
  down: "zen-text-zen-state-down-soft-fg",
  setup: "zen-text-zen-state-setup-soft-fg",
  planned: "zen-text-zen-state-planned-soft-fg",
  idle: "zen-text-zen-state-idle-soft-fg",
  unknown: "zen-text-zen-state-unknown-soft-fg",
};

@Component({
  selector: "zen-andon-tile, button[zenAndonTile]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-tone]": "tone()",
    "[attr.type]": "isButton ? 'button' : null",
    "[class]": "classes()",
  },
  template: `
    <span class="zen-flex zen-flex-col">
      <span class="zen-text-lg zen-font-semibold zen-leading-tight zen-text-zen-foreground">{{ item().name }}</span>
      @if (item().line) {
        <!-- Foreground, not muted: muted-fg fell to 4.17:1 over the tinted tile in the blue theme. -->
        <span class="zen-text-xs zen-text-zen-foreground">{{ item().line }}</span>
      }
    </span>
    <span [class]="stateClasses()">{{ stateText() }}</span>
    @if (item().cause) {
      <span class="zen-text-sm zen-text-zen-foreground">{{ item().cause }}</span>
    }
    @if (elapsed(); as e) {
      <span [class]="clockClasses()">{{ e }}</span>
    }
  `,
})
export class AndonTile {
  readonly item = input.required<AndonItem>();
  /** The time the clock counts to. Defaults to a clock of the tile's own. */
  readonly now = input<Date | number>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  protected readonly isButton = this.host.tagName === "BUTTON";
  private readonly own = injectClock(1000, () => this.now() === undefined);

  protected readonly tone = computed(() => this.item().tone ?? machineStateTone(this.item().state));
  protected readonly stateText = computed(() => this.locale.t(machineStateMessageKey(this.item().state)));
  protected readonly elapsed = computed(() => {
    const item = this.item();
    if (item.since === undefined || !andonShowsClock(item.state)) return null;
    const d = durationMessage(Math.max(0, +(this.now() ?? this.own()) - +item.since));
    return this.locale.t(d.key, d.values);
  });
  protected readonly stateClasses = computed(() =>
    cn("zen-text-xl zen-font-bold zen-uppercase zen-tracking-wide zen-leading-tight", TEXT[this.tone()]),
  );
  protected readonly clockClasses = computed(() =>
    cn("zen-mt-auto zen-text-3xl zen-font-bold zen-tabular-nums zen-leading-none", TEXT[this.tone()]),
  );
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-h-full zen-w-full zen-min-h-36 zen-flex-col zen-items-start zen-gap-1.5 zen-rounded-zen-md zen-p-4 zen-text-start",
      // The whole frame in the state's colour, over a wash of it.
      "zen-border-2 zen-border-solid",
      FRAME[this.tone()],
      this.userClass(),
      this.isButton &&
        "zen-cursor-pointer hover:zen-brightness-95 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
    ),
  );
}

@Component({
  selector: "zen-andon-board",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AndonTile],
  host: {
    "[attr.aria-label]": "resolvedLabel()",
    role: "region",
    "[attr.data-stale]": "fresh().stale ? '' : null",
    "[class]": "classes()",
    // `label` is an input; Angular would also write a static label="…" onto the host.
    "[attr.label]": "null",
  },
  template: `
    @if (fresh().stale) {
      <p
        role="status"
        class="zen-m-0 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-warning zen-bg-zen-warning-soft zen-px-4 zen-py-3 zen-text-base zen-font-semibold zen-text-zen-warning-soft-fg"
      >{{ staleText() }}</p>
    }
    <!-- Greyscale, not faded: the last known state is still worth reading while the banner says how old it is. -->
    <ul
      [class]="fresh().stale ? 'zen-m-0 zen-grid zen-list-none zen-gap-3 zen-p-0 zen-grayscale' : 'zen-m-0 zen-grid zen-list-none zen-gap-3 zen-p-0'"
      style="grid-template-columns: repeat(auto-fill, minmax(min(var(--zen-andon-tile-min-width), 100%), 1fr))"
    >
      @for (item of ordered(); track item.id) {
        <li class="zen-m-0">
          @if (clickable()) {
            <button zenAndonTile [item]="item" [now]="nowMs()" (click)="tileClick.emit(item)"></button>
          } @else {
            <zen-andon-tile [item]="item" [now]="nowMs()" />
          }
        </li>
      }
    </ul>
    @if (updatedText(); as u) {
      <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg zen-tabular-nums">{{ u }}</p>
    }
  `,
})
export class AndonBoard implements OnInit {
  readonly items = input.required<AndonItem[]>();
  /** Time of the last SUCCESSFUL refresh. Without it the board cannot tell it is stale. */
  readonly lastUpdated = input<Date | number>();
  /** How old data may get before the board says so. Default 2 minutes. */
  readonly staleAfterMs = input<number>();
  /** Trouble first (down, no data, setup, planned, idle, running; longest first). Default: the order given. */
  readonly sort = input(false, { transform: booleanAttribute });
  /** Pins the clock, for tests and screenshots. */
  readonly now = input<Date | number>();
  /** Names the board. Defaults to "Plant status". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onTileClick`: binding it makes every tile a button. */
  readonly tileClick = output<AndonItem>();

  private readonly locale = injectLocale();
  private readonly clock = injectClock(1000, () => this.now() === undefined);
  protected readonly nowMs = computed(() => +(this.now() ?? this.clock()));
  protected readonly clickable = signal(false);

  protected readonly ordered = computed(() => (this.sort() ? sortAndonTiles(this.items()) : this.items()));
  protected readonly fresh = computed(() =>
    boardFreshness(this.lastUpdated(), this.nowMs(), this.staleAfterMs() ?? DEFAULT_ANDON_STALE_MS),
  );
  protected readonly resolvedLabel = computed(() => this.label() ?? this.locale.t("andon.board"));

  private age(msOld: number): string {
    const d = durationMessage(msOld);
    return this.locale.t(d.key, d.values);
  }
  protected readonly staleText = computed(() => this.locale.t("andon.stale", { age: this.age(this.fresh().ageMs ?? 0) }));
  protected readonly updatedText = computed(() => {
    const f = this.fresh();
    if (f.stale || f.ageMs === null) return null;
    return f.ageMs < 5_000 ? this.locale.t("andon.justNow") : this.locale.t("andon.updated", { age: this.age(f.ageMs) });
  });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-3", this.userClass()));

  ngOnInit(): void {
    // React's "was onTileClick passed?": a template's (tileClick) has subscribed by now.
    this.clickable.set(isListened(this.tileClick));
  }
}

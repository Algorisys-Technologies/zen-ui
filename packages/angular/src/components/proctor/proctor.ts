import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  type OnInit,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Badge } from "../badge/badge";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

/** Severity of a raised flag. Mirrors the library's semantic colours. */
export type ProctorFlagLevel = "info" | "warning" | "error";

/** React's ReactNode fields are a string or a template here (PORTING.md: a ReactNode in DATA). */
type Content = string | TemplateRef<unknown>;

export interface ProctorFlag {
  id: string;
  /** Short — it renders as a chip. "Multiple faces", "Tab switch". */
  label: Content;
  level?: ProctorFlagLevel;
  /** Display string — formatting is yours. */
  at?: string;
}

export interface ProctorParticipant {
  id: string;
  name: Content;
  /** Under the name — an email, a candidate number. */
  detail?: Content;
  /** Live video. Omit for someone who has not connected yet. */
  stream?: MediaStream | null;
  /** Poster/thumbnail when there is no stream. */
  poster?: string;
  status?: "live" | "left" | "connecting";
  /** Newest first is the caller's job; the overlay shows the first few. */
  flags?: ProctorFlag[];
  muted?: boolean;
}

const asTemplate = (c: Content | undefined): TemplateRef<unknown> | null => (c instanceof TemplateRef ? c : null);

/**
 * Attaches a MediaStream to its `<video>` by `srcObject` — never a blob URL
 * (createObjectURL(MediaStream) is long removed), and never twice: assigning
 * the same stream again restarts playback. Internal to the grid.
 */
@Directive({ selector: "video[zenProctorStream]" })
export class ProctorStreamVideo {
  readonly stream = input<MediaStream | null | undefined>(undefined, { alias: "zenProctorStream" });
  private readonly el = inject<ElementRef<HTMLVideoElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => {
      const s = this.stream() ?? null;
      if (this.el.srcObject !== s) this.el.srcObject = s;
    });
  }
}

/**
 * ProctorFlagOverlay — the flags over a tile: the first `max` as chips, then
 * "+n more". A gradient rather than a flat translucent bar, so a white shirt
 * behind it does not make the text unreadable. Renders nothing (hidden) with
 * no flags, as React's returns null.
 */
@Component({
  selector: "zen-proctor-flag-overlay",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Badge, NgTemplateOutlet],
  host: { "[class]": "classes()" },
  template: `
    @for (flag of shown(); track flag.id) {
      <zen-badge variant="solid" [color]="flag.level ?? 'warning'"><ng-container *ngTemplateOutlet="template(flag.label) ?? text; context: { $implicit: flag.label }" /></zen-badge>
    }
    @if (rest() > 0) {
      <zen-badge variant="soft" color="neutral">{{ locale.t("proctor.more", { count: rest() }) }}</zen-badge>
    }
    <ng-template #text let-t>{{ t }}</ng-template>
  `,
})
export class ProctorFlagOverlay {
  protected readonly locale = injectLocale();
  readonly flags = input.required<ProctorFlag[]>();
  /** How many chips before "+n more". Default 2 — a tile is small. */
  readonly max = input(2, { transform: numberAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly shown = computed(() => this.flags().slice(0, this.max()));
  protected readonly rest = computed(() => this.flags().length - this.shown().length);
  protected readonly template = asTemplate;
  protected readonly classes = computed(() =>
    this.flags().length === 0
      ? "zen-hidden"
      : cn(
          "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-bottom-0 zen-flex zen-flex-wrap zen-items-center zen-gap-1 zen-p-1.5",
          "zen-bg-gradient-to-t zen-from-black/70 zen-to-transparent",
          this.userClass(),
        ),
  );
}

/**
 * ProctorStreamGrid — the Angular port of React's grid of live candidates.
 *
 *   <zen-proctor-stream-grid [participants]="people" (select)="open($event.id)" />
 *
 * **It displays; it does not detect.** No webcam is opened, no face found, no
 * tab switch noticed: it takes the `MediaStream`s and flags you already have.
 * A real responsive grid (`minTileWidth`), capped by `max` — and the remainder
 * is reported, never silently dropped.
 *
 * React's `onSelect` is `(select)`; listening to it makes each tile a button.
 * `renderActions` is a template given the participant as `$implicit`;
 * `emptyMessage` is a string input or an `[emptyMessage]` content slot.
 */
@Component({
  selector: "zen-proctor-stream-grid",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Badge, ProctorFlagOverlay, ProctorStreamVideo, NgTemplateOutlet],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @if (participants().length === 0) {
      <p class="zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg"><ng-content select="[emptyMessage]">{{ emptyMessage() ?? locale.t("proctor.nobodyIsConnected") }}</ng-content></p>
    } @else {
      <div [class]="classes()">
        <ul class="zen-m-0 zen-grid zen-list-none zen-gap-3 zen-p-0" [style.grid-template-columns]="'repeat(auto-fill, minmax(' + minTileWidth() + ', 1fr))'">
          @for (p of shown(); track p.id) {
            <li>
              @if (selectable) {
                <button type="button" [class]="tileClass(p)" (click)="select.emit(p)">
                  <ng-container *ngTemplateOutlet="tile; context: { $implicit: p }" />
                </button>
              } @else {
                <div [class]="tileClass(p)">
                  <ng-container *ngTemplateOutlet="tile; context: { $implicit: p }" />
                </div>
              }
            </li>
          }
        </ul>
        @if (hidden() > 0) {
          <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">{{ locale.t("proctor.showing", { shown: shown().length, total: participants().length, hidden: hidden() }) }}</p>
        }
      </div>
    }

    <ng-template #tile let-p>
      <div class="zen-relative zen-aspect-video zen-w-full">
        @if (p.stream) {
          <!-- Muted unless the caller says otherwise: thirty unmuted candidate streams is a wall of noise. -->
          <video
            [zenProctorStream]="p.stream"
            autoplay
            playsinline
            [muted]="p.muted ?? true"
            [attr.aria-label]="videoLabel(p)"
            class="zen-h-full zen-w-full zen-bg-black zen-object-cover"
          ></video>
        } @else {
          <div class="zen-flex zen-h-full zen-w-full zen-items-center zen-justify-center zen-bg-zen-muted">
            @if (p.poster) {
              <img [src]="p.poster" alt="" class="zen-h-full zen-w-full zen-object-cover" />
            } @else {
              <span class="zen-text-xs zen-text-zen-muted-fg">{{ locale.t("proctor.noVideo") }}</span>
            }
          </div>
        }
        <span class="zen-absolute zen-start-1 zen-top-1">
          <zen-badge variant="solid" [color]="statusColor(p)">{{ statusText(p) }}</zen-badge>
        </span>
        <zen-proctor-flag-overlay [flags]="p.flags ?? []" />
      </div>
      <div class="zen-flex zen-items-center zen-gap-2 zen-px-2 zen-py-1.5">
        <span class="zen-min-w-0 zen-flex-1">
          <span class="zen-block zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground"><ng-container *ngTemplateOutlet="template(p.name) ?? text; context: { $implicit: p.name }" /></span>
          @if (p.detail) {
            <span class="zen-block zen-truncate zen-text-xs zen-text-zen-muted-fg"><ng-container *ngTemplateOutlet="template(p.detail) ?? text; context: { $implicit: p.detail }" /></span>
          }
        </span>
        @if (p.flags?.length) {
          <span class="zen-shrink-0 zen-text-xs zen-tabular-nums zen-text-zen-error">{{ p.flags.length }}<span class="zen-sr-only">{{ locale.t("proctor.flagsRaised") }}</span></span>
        }
        @if (renderActions(); as actions) {
          <span class="zen-shrink-0"><ng-container *ngTemplateOutlet="actions; context: { $implicit: p }" /></span>
        }
      </div>
    </ng-template>
    <ng-template #text let-t>{{ t }}</ng-template>
  `,
})
export class ProctorStreamGrid implements OnInit {
  protected readonly locale = injectLocale();
  readonly participants = input.required<ProctorParticipant[]>();
  /** Minimum tile width; the grid fits as many as will go. Default `"14rem"`. */
  readonly minTileWidth = input("14rem");
  /** Render at most this many tiles; the remainder is reported. */
  readonly max = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === "" ? undefined : numberAttribute(v)),
  });
  /** React's `onSelect`: listening makes each tile a button. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name (onSelect); nothing in the template fires a native `select` (no text fields).
  readonly select = output<ProctorParticipant>();
  /** Per-tile actions — mute, chat, open the log. Given the participant as `$implicit`. */
  readonly renderActions = input<TemplateRef<{ $implicit: ProctorParticipant }>>();
  /** The words when nobody is connected (or project `[emptyMessage]`). */
  readonly emptyMessage = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected selectable = false;
  protected readonly template = asTemplate;
  protected readonly shown = computed(() => {
    const max = this.max();
    return max ? this.participants().slice(0, max) : this.participants();
  });
  protected readonly hidden = computed(() => this.participants().length - this.shown().length);
  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-2", this.userClass()));

  ngOnInit(): void {
    this.selectable = isListened(this.select);
  }

  protected tileClass(p: ProctorParticipant): string {
    return cn(
      "zen-w-full zen-overflow-hidden zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-text-start",
      this.selectable &&
        "zen-cursor-pointer hover:zen-border-zen-primary focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      // A tile with an error flag gets a border, not just a chip — findable while scanning thirty.
      (p.flags ?? []).some((f) => f.level === "error") && "zen-border-zen-error",
    );
  }

  protected statusColor(p: ProctorParticipant): "success" | "neutral" | "warning" {
    const s = p.status ?? "live";
    return s === "live" ? "success" : s === "left" ? "neutral" : "warning";
  }

  protected statusText(p: ProctorParticipant): string {
    const s = p.status ?? "live";
    return this.locale.t(s === "live" ? "proctor.status.live" : s === "left" ? "proctor.status.left" : "proctor.status.connecting");
  }

  protected videoLabel(p: ProctorParticipant): string {
    return typeof p.name === "string"
      ? this.locale.t("proctor.nameVideo", { name: p.name })
      : this.locale.t("proctor.candidateVideo");
  }
}

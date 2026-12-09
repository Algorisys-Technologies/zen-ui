import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { observeDocumentDirection } from "../direction/direction";
import { canAddLink, effectiveLinks, routingLayout, type RoutingLink } from "@algorisys/zen-ui-core/routing";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { injectLocale } from "../locale/locale";
import { NativeSelect } from "../native-select/native-select";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { isListened } from "../../lib/listened";
import { uniqueId } from "../../lib/id";

/**
 * RoutingGraph — the Angular port of React's process steps and the links
 * between them: "this step may start once that one is done". Read-only with
 * step status for the operator; editable for the engineer.
 *
 *   <zen-routing-graph [steps]="template.steps" [(links)]="links" />
 *
 * Laid out left to right by longest path (core's `routingLayout()`). With no
 * links the steps run in order (the implicit chain, drawn dashed).
 *
 * Editing is done on the selected step, not by dragging: its panel lists what
 * it runs after, each with a remove button, and a picker offers only steps
 * that would not close a loop (core's `canAddLink()`). While the routing is
 * still the implicit chain, the first edit writes the chain out as real links
 * before applying itself.
 *
 * React's "was `onLinksChange` passed?" (editable) is whether `(linksChange)`
 * is listened to; `[(links)]` listens.
 */

export type RoutingStepStatus = "done" | "active" | "pending" | "blocked" | "skipped";

export interface RoutingStep {
  id: string;
  label: string;
  /** A second line: a workstation, a time. */
  detail?: string;
  status?: RoutingStepStatus;
}

const STATUS_KEY: Record<RoutingStepStatus, MessageKey> = {
  done: "routing.status.done",
  active: "routing.status.active",
  pending: "routing.status.pending",
  blocked: "routing.status.blocked",
  skipped: "routing.status.skipped",
};

const STATUS: Record<RoutingStepStatus, string> = {
  done: "zen-border-zen-success zen-bg-zen-success-soft",
  active: "zen-border-zen-primary zen-bg-zen-primary-soft",
  pending: "zen-border-zen-border zen-bg-zen-background",
  blocked: "zen-border-zen-error zen-bg-zen-error-soft",
  skipped: "zen-border-dashed zen-border-zen-border zen-bg-zen-muted",
};

const CARD =
  "zen-relative zen-z-10 zen-flex zen-min-h-12 zen-w-full zen-flex-col zen-items-start zen-gap-0.5 zen-rounded-zen-md zen-border zen-border-solid zen-px-3 zen-py-2 zen-text-start zen-text-zen-foreground zen-cursor-pointer focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2";

@Component({
  selector: "zen-routing-graph",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NativeSelect, Button, Icon],
  host: { "[class]": "classes()", "[attr.label]": "null", "[attr.selected]": "null" },
  template: `
    @if (layout().implicit) {
      <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ locale.t("routing.implicit") }}</p>
    }
    <div class="zen-w-full zen-overflow-x-auto">
      <div #canvas role="group" [attr.aria-label]="label() ?? locale.t('routing.label')" [class]="canvasClass()">
        <svg class="zen-pointer-events-none zen-absolute zen-left-0 zen-top-0" [attr.width]="size().w" [attr.height]="size().h" aria-hidden="true">
          <defs>
            <marker [attr.id]="arrowId" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="var(--zen-color-muted-fg)" />
            </marker>
          </defs>
          @for (p of paths(); track p.key) {
            <path
              [attr.d]="p.d"
              fill="none"
              stroke="var(--zen-color-muted-fg)"
              stroke-width="1.5"
              [attr.stroke-dasharray]="layout().implicit ? '5 4' : null"
              [attr.marker-end]="markerUrl"
            />
          }
        </svg>
        @for (layer of cards(); track $index) {
          <div class="zen-relative zen-flex zen-w-44 zen-shrink-0 zen-flex-col zen-justify-center zen-gap-3">
            @for (s of layer; track s.id) {
              <button
                type="button"
                [attr.data-step]="s.id"
                [attr.aria-pressed]="s.pressed"
                [attr.aria-label]="s.name"
                [class]="s.classes"
                (click)="choose(s.pressed ? undefined : s.id)"
              >
                <span class="zen-text-sm zen-font-semibold">{{ s.label }}</span>
                <span class="zen-flex zen-items-center zen-gap-1 zen-text-xs">
                  @if (s.status === "done") {
                    <svg zenIcon name="check" [size]="12"></svg>
                  }
                  @if (s.status === "blocked") {
                    <svg zenIcon name="warn" [size]="12"></svg>
                  }{{ s.second }}</span>
              </button>
            }
          </div>
        }
      </div>
    </div>

    @if (panel(); as p) {
      <section
        class="zen-flex zen-flex-col zen-gap-3 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-p-zen-card"
        [attr.aria-label]="name(p)"
      >
        <h4 class="zen-m-0 zen-text-base zen-font-semibold zen-text-zen-foreground">{{ name(p) }}</h4>
        <div class="zen-flex zen-flex-col zen-gap-1.5">
          <span class="zen-text-xs zen-font-medium zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ locale.t("routing.runsAfter") }}</span>
          @if (before(p).length) {
            <ul class="zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-gap-2 zen-p-0">
              @for (from of before(p); track from) {
                <li
                  class="zen-inline-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-border-solid zen-border-zen-border zen-py-0.5 zen-ps-3 zen-pe-1 zen-text-sm"
                >{{ name(from) }}@if (editable) {
                    <button
                      type="button"
                      [attr.aria-label]="locale.t('routing.remove', { step: name(p), after: name(from) })"
                      class="zen-inline-flex zen-h-7 zen-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-border-0 zen-bg-transparent zen-text-zen-muted-fg zen-cursor-pointer hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                      (click)="remove(from, p)"
                    >
                      <svg zenIcon name="x" [size]="14"></svg>
                    </button>
                  }
                </li>
              }
            </ul>
          } @else {
            <span class="zen-text-sm">{{ locale.t("routing.start") }}</span>
          }
        </div>
        @if (editable) {
          <div class="zen-flex zen-flex-wrap zen-items-end zen-gap-2">
            <label class="zen-flex zen-flex-col zen-gap-1 zen-text-xs zen-font-medium zen-text-zen-muted-fg"
              >{{ locale.t("routing.addAfter") }}<select zenNativeSelect class="zen-min-w-48" [disabled]="candidates().length === 0" (change)="onPick($event)">
                <option value="" [selected]="pick() === ''">{{ candidates().length ? locale.t("routing.choose") : locale.t("routing.noCandidates") }}</option>
                @for (s of candidates(); track s.id) {
                  <option [value]="s.id" [selected]="pick() === s.id">{{ s.label }}</option>
                }
              </select>
            </label>
            <button zenButton variant="outline" [disabled]="!pick()" (click)="add()">{{ locale.t("routing.add") }}</button>
          </div>
        }
        <div class="zen-flex zen-flex-col zen-gap-1.5">
          <span class="zen-text-xs zen-font-medium zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ locale.t("routing.then") }}</span>
          <span class="zen-text-sm zen-text-zen-foreground">{{ afterNames(p) || locale.t("routing.end") }}</span>
        </div>
      </section>
    }
  `,
})
export class RoutingGraph implements OnInit {
  readonly steps = input.required<RoutingStep[]>();
  readonly links = input.required<RoutingLink[]>();
  readonly selected = input<string>();
  /** Names the graph. Defaults to "Routing". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Makes the routing editable when listened to. */
  readonly linksChange = output<RoutingLink[]>();
  /** React's `onSelect`: the selected step's id, or undefined when deselected. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; nothing in the template fires a native select event (no text inputs).
  readonly select = output<string | undefined>();

  protected readonly locale = injectLocale();
  protected editable = false;
  protected readonly arrowId = uniqueId("routing").concat("-arrow");
  protected readonly markerUrl = ["url(#", this.arrowId, ")"].join("");
  private readonly canvas = viewChild.required<ElementRef<HTMLDivElement>>("canvas");

  protected readonly layout = computed(() => routingLayout(this.steps(), this.links()));
  private readonly own = signal<string | undefined>(undefined);
  protected readonly current = computed(() => this.selected() ?? this.own());
  protected readonly pick = signal("");

  protected name(id: string): string {
    return this.steps().find((s) => s.id === id)?.label ?? id;
  }
  protected before(id: string): string[] {
    return this.layout()
      .links.filter((l) => l.to === id)
      .map((l) => l.from);
  }
  private after(id: string): string[] {
    return this.layout()
      .links.filter((l) => l.from === id)
      .map((l) => l.to);
  }
  protected afterNames(id: string): string {
    return this.after(id).map((x) => this.name(x)).join(", ");
  }
  private statusText(s: RoutingStep): string {
    return this.locale.t(STATUS_KEY[s.status ?? "pending"]);
  }

  protected readonly cards = computed(() => {
    const sel = this.current();
    return this.layout().layers.map((layer) =>
      layer.map((x) => {
        const step = this.steps().find((s) => s.id === x.id) as RoutingStep;
        const pressed = sel === x.id;
        return {
          id: x.id,
          label: step.label,
          status: step.status,
          pressed,
          second: step.detail ?? this.statusText(step),
          name: this.locale.t("routing.step", {
            name: step.label,
            status: this.statusText(step),
            after: this.before(x.id).map((b) => this.name(b)).join(", ") || this.locale.t("routing.none"),
            then: this.afterNames(x.id) || this.locale.t("routing.none"),
          }),
          classes: cn(CARD, STATUS[step.status ?? "pending"], pressed && "zen-ring-2 zen-ring-zen-foreground"),
        };
      }),
    );
  });

  protected readonly panel = computed(() => {
    const sel = this.current();
    return sel !== undefined && this.steps().some((s) => s.id === sel) ? sel : undefined;
  });

  // Edits start from the links in force: the implicit chain is written out first.
  private base(): RoutingLink[] {
    return effectiveLinks(this.steps(), this.links()).links;
  }
  protected readonly candidates = computed(() => {
    const sel = this.current();
    if (!sel) return [];
    const base = this.base();
    return this.steps().filter((s) => canAddLink(this.steps(), base, s.id, sel).ok);
  });

  protected choose(id: string | undefined): void {
    this.own.set(id);
    this.select.emit(id);
  }
  protected remove(from: string, to: string): void {
    this.linksChange.emit(this.base().filter((l) => !(l.from === from && l.to === to)));
  }
  protected onPick(e: Event): void {
    this.pick.set((e.target as HTMLSelectElement).value);
  }
  protected add(): void {
    const sel = this.current();
    const pick = this.pick();
    if (!sel || !pick || !canAddLink(this.steps(), this.base(), pick, sel).ok) return;
    this.linksChange.emit([...this.base(), { from: pick, to: sel }]);
    this.pick.set("");
  }

  // Links that skip a column run over the top; leave them headroom.
  private readonly longLinks = computed(() => {
    const layout = this.layout();
    const at = new Map<string, number>();
    layout.layers.forEach((layer, i) => layer.forEach((x) => at.set(x.id, i)));
    return layout.links.filter((l) => Math.abs((at.get(l.to) ?? 0) - (at.get(l.from) ?? 0)) > 1).length;
  });
  protected readonly canvasClass = computed(() =>
    cn("zen-relative zen-flex zen-w-max zen-min-w-full zen-items-stretch zen-gap-14 zen-p-1", this.longLinks() > 0 && "zen-pt-10"),
  );

  // Curves with arrowheads between the measured cards.
  protected readonly paths = signal<{ key: string; d: string }[]>([]);
  protected readonly size = signal({ w: 0, h: 0 });

  private measure(): void {
    const el = this.canvas().nativeElement;
    const current = untracked(this.layout);
    const box = el.getBoundingClientRect();
    const rectOf = (id: string) => el.querySelector<HTMLElement>(`[data-step="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    const out: { key: string; d: string }[] = [];
    const layerOf = new Map<string, number>();
    current.layers.forEach((layer, i) => layer.forEach((s) => layerOf.set(s.id, i)));
    let lane = 0;
    for (const l of current.links) {
      const a = rectOf(l.from);
      const b = rectOf(l.to);
      if (!a || !b) continue;
      const ltr = a.left < b.left;
      const dir = ltr ? 1 : -1;
      const x1 = (ltr ? a.right : a.left) - box.left;
      const x2 = (ltr ? b.left - 6 : b.right + 6) - box.left; // room for the arrowhead
      const y1 = a.top + a.height / 2 - box.top;
      const y2 = b.top + b.height / 2 - box.top;
      const span = Math.abs((layerOf.get(l.to) ?? 0) - (layerOf.get(l.from) ?? 0));
      if (span <= 1) {
        const mid = (x1 + x2) / 2;
        out.push({ key: [l.from, l.to].join(">"), d: ["M", x1, y1, "C", mid, y1, mid, y2, x2, y2].join(" ") });
        continue;
      }
      // A link that skips a column would pass behind the cards in it, and seem
      // to end there. It goes over the top instead, each in its own lane.
      const y = 6 + 6 * lane++;
      const r = 18 * dir;
      out.push({
        key: [l.from, l.to].join(">"),
        d: ["M", x1, y1, "C", x1 + r, y1, x1 + r, y, x1 + 2 * r, y, "L", x2 - 2 * r, y, "C", x2 - r, y, x2 - r, y2, x2, y2].join(" "),
      });
    }
    this.size.set({ w: el.scrollWidth, h: el.scrollHeight });
    this.paths.set(out);
  }

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      let frame = 0;
      const later = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => this.measure());
      };
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => this.measure());
      ro?.observe(this.canvas().nativeElement);
      // Switching direction mirrors the layout without resizing it, so the
      // ResizeObserver never fires; the lines would stay where LTR put them.
      const stopDir = observeDocumentDirection(later);
      destroyRef.onDestroy(() => {
        ro?.disconnect();
        stopDir();
        cancelAnimationFrame(frame);
      });
    });
    afterRenderEffect((onCleanup) => {
      this.cards();
      const frame = requestAnimationFrame(() => this.measure());
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  ngOnInit(): void {
    this.editable = isListened(this.linksChange);
    this.own.set(this.selected());
  }

  protected readonly classes = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));
}

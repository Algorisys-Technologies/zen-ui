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
  model,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { observeDocumentDirection } from "../direction/direction";
import { traceGenealogy, type GenealogyEdge } from "@algorisys/zen-ui-core/genealogy";
import { injectLocale } from "../locale/locale";
import { seedModel } from "../../lib/seed-model";

/**
 * GenealogyGraph — the Angular port of React's two-way trace of a lot, order
 * or unit: where it came from (left) and where it went (right).
 *
 *   <zen-genealogy-graph
 *     [nodes]="[{ id: 'LOT-77', label: 'LOT-77', kind: 'Material lot' }, …]"
 *     [edges]="[{ from: 'LOT-77', to: 'WO-10042' }, …]"
 *     [(focus)]="traced"
 *   />
 *
 * Each node sits at its shortest distance from the traced item (core's
 * `traceGenealogy()`). Clicking a node traces from it. Past `maxDepth` (3) the
 * trace is cut, and the cut is SAID.
 *
 * The lines are drawn over the laid-out cards from their measured positions,
 * so wrapping, resizing and right-to-left all follow; they are hidden from
 * assistive tech, and every card's accessible name says what it was made from
 * and what it went into.
 */

export interface GenealogyNode {
  id: string;
  label: string;
  /** What it is: "Material lot", "Work order", "Pallet". */
  kind?: string;
  /** A second line: a quantity, a date, a status. */
  detail?: string;
}

const CARD =
  "zen-relative zen-z-10 zen-flex zen-min-h-12 zen-w-full zen-flex-col zen-items-start zen-gap-0.5 zen-rounded-zen-md zen-border zen-border-solid zen-px-3 zen-py-2 zen-text-start zen-cursor-pointer focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2";
const FOCUSED = "zen-border-2 zen-border-zen-primary zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg";
const PLAIN = "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted";

@Component({
  selector: "zen-genealogy-graph",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()", "[attr.focus]": "null", "[attr.defaultFocus]": "null" },
  template: `
    <div
      #canvas
      class="zen-relative zen-flex zen-w-max zen-min-w-full zen-items-stretch zen-gap-12 zen-p-1"
      role="group"
      [attr.aria-label]="groupLabel()"
    >
      <svg class="zen-pointer-events-none zen-absolute zen-left-0 zen-top-0" [attr.width]="size().w" [attr.height]="size().h" aria-hidden="true">
        @for (p of paths(); track p.key) {
          <path [attr.d]="p.d" fill="none" stroke="var(--zen-color-border)" stroke-width="1.5" />
        }
      </svg>
      @for (col of columns(); track col.level) {
        <section class="zen-relative zen-flex zen-w-48 zen-shrink-0 zen-flex-col zen-gap-2" [attr.aria-label]="col.heading">
          <h4 class="zen-m-0 zen-text-xs zen-font-medium zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ col.heading }}</h4>
          @if (col.cutUp) {
            <p class="zen-m-0 zen-text-xs zen-font-medium zen-text-zen-warning-soft-fg">{{ col.cutUp }}</p>
          }
          <div class="zen-flex zen-flex-1 zen-flex-col zen-justify-center zen-gap-3">
            @for (n of col.nodes; track n.id) {
              <button
                type="button"
                [attr.data-node]="n.id"
                [attr.aria-current]="n.focused ? 'true' : null"
                [attr.aria-label]="n.name"
                [class]="n.classes"
                (click)="choose(n.id)"
              >
                @if (n.kind) {
                  <span class="zen-text-xs zen-opacity-80">{{ n.kind }}</span>
                }
                <span class="zen-font-mono zen-text-sm zen-font-semibold">{{ n.label }}</span>
                @if (n.detail) {
                  <span class="zen-text-xs">{{ n.detail }}</span>
                }
              </button>
            }
          </div>
          @if (col.cutDown) {
            <p class="zen-m-0 zen-text-xs zen-font-medium zen-text-zen-warning-soft-fg">{{ col.cutDown }}</p>
          }
        </section>
      }
    </div>
  `,
})
export class GenealogyGraph implements OnInit {
  readonly nodes = input.required<GenealogyNode[]>();
  readonly edges = input.required<GenealogyEdge[]>();
  /** The traced item; `[(focus)]` two-way. */
  readonly focus = model<string | undefined>(undefined);
  readonly defaultFocus = input<string>();
  /** Levels each way. Default 3. */
  readonly maxDepth = input<number>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly canvas = viewChild.required<ElementRef<HTMLDivElement>>("canvas");

  protected readonly current = computed(() => this.focus() ?? this.nodes()[0]?.id ?? "");
  private readonly trace = computed(() =>
    traceGenealogy(this.nodes(), this.edges(), this.current(), { maxDepth: this.maxDepth() ?? 3 }),
  );
  protected readonly groupLabel = computed(() => this.locale.t("genealogy.label", { name: this.name(this.current()) }));
  private readonly byId = computed(() => new Map(this.nodes().map((n) => [n.id, n])));

  protected name(id: string): string {
    return this.byId().get(id)?.label ?? id;
  }
  private heading(level: number): string {
    const t = (k: Parameters<typeof this.locale.t>[0], v?: Record<string, number>) => this.locale.t(k, v);
    return level === 0
      ? t("genealogy.focus")
      : level < 0
        ? [t("genealogy.upstream"), t("genealogy.levelUp", { count: -level })].join(" · ")
        : [t("genealogy.downstream"), t("genealogy.levelDown", { count: level })].join(" · ");
  }
  private describe(id: string): string {
    const edges = this.edges();
    const from = edges.filter((e) => e.to === id).map((e) => this.name(e.from));
    const into = edges.filter((e) => e.from === id).map((e) => this.name(e.to));
    const n = this.byId().get(id);
    return this.locale.t("genealogy.node", {
      name: [n?.kind, n?.label ?? id].filter(Boolean).join(" "),
      from: from.length ? from.join(", ") : this.locale.t("genealogy.none"),
      into: into.length ? into.join(", ") : this.locale.t("genealogy.none"),
    });
  }

  protected readonly columns = computed(() => {
    const trace = this.trace();
    const focus = this.current();
    const first = trace.columns[0];
    const last = trace.columns[trace.columns.length - 1];
    return trace.columns.map((col) => ({
      level: col.level,
      heading: this.heading(col.level),
      cutUp:
        col.level < 0 && col.level === first.level && trace.cut.upstream > 0
          ? this.locale.t("genealogy.cutUp", { count: trace.cut.upstream })
          : null,
      cutDown:
        col.level > 0 && col.level === last.level && trace.cut.downstream > 0
          ? this.locale.t("genealogy.cutDown", { count: trace.cut.downstream })
          : null,
      nodes: col.nodes.map((x) => {
        const node = this.byId().get(x.id);
        const focused = x.id === focus;
        return {
          id: x.id,
          focused,
          name: this.describe(x.id),
          kind: node?.kind,
          label: node?.label ?? x.id,
          detail: node?.detail,
          classes: cn(CARD, focused ? FOCUSED : PLAIN),
        };
      }),
    }));
  });

  // Lines between the cards, from their measured boxes. Coordinates are
  // physical (left-based), so the overlay is anchored left, not at "start".
  protected readonly paths = signal<{ key: string; d: string }[]>([]);
  protected readonly size = signal({ w: 0, h: 0 });

  private measure(): void {
    const el = this.canvas().nativeElement;
    const box = el.getBoundingClientRect();
    const rectOf = (id: string) => el.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    const out: { key: string; d: string }[] = [];
    for (const e of untracked(this.trace).edges) {
      const a = rectOf(e.from);
      const b = rectOf(e.to);
      if (!a || !b) continue;
      // Leave from the side facing the other card: right in LTR, left in RTL.
      const ltr = a.left < b.left;
      const x1 = (ltr ? a.right : a.left) - box.left;
      const x2 = (ltr ? b.left : b.right) - box.left;
      const y1 = a.top + a.height / 2 - box.top;
      const y2 = b.top + b.height / 2 - box.top;
      const mid = (x1 + x2) / 2;
      out.push({ key: [e.from, e.to].join(">"), d: ["M", x1, y1, "C", mid, y1, mid, y2, x2, y2].join(" ") });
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
    // After the cards for a new trace are in the DOM, measure them (a frame
    // later, as React's effect does).
    afterRenderEffect((onCleanup) => {
      this.columns();
      const frame = requestAnimationFrame(() => this.measure());
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  ngOnInit(): void {
    if (this.focus() === undefined) {
      const d = this.defaultFocus() ?? this.nodes()[0]?.id;
      if (d !== undefined) seedModel(this.focus, d);
    }
  }

  protected choose(id: string): void {
    this.focus.set(id);
  }

  protected readonly classes = computed(() => cn("zen-block zen-w-full zen-overflow-x-auto", this.userClass()));
}

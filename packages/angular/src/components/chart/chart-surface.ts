import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { readChartTheme, type ChartTheme } from "@algorisys/zen-ui-core/analytic-chart-model";
import type { ChartScene, SceneMark, ScenePoint, SceneTooltip, TextMeasure } from "@algorisys/zen-ui-core/chart-scene";
import { uniqueId } from "../../lib/id";

/** What a surface hands its scene builder: its size, the page's theme and direction, and the reader's view. */
export interface SurfaceView {
  width: number;
  height: number;
  rtl: boolean;
  theme: ChartTheme;
  measure: TextMeasure;
  hidden: ReadonlySet<string>;
  window: readonly [number, number];
}

/** A mark with every field optional, so the template can read any kind's. */
interface LooseMark {
  kind: SceneMark["kind"];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  dash?: string;
  cap?: string;
  point?: number;
  text?: string;
  anchor?: string;
  baseline?: string;
  size?: number;
  weight?: number;
  from?: string;
  to?: string;
}

const BASELINE: Record<string, string> = { middle: "central", hanging: "hanging", alphabetic: "alphabetic" };

/**
 * ChartSurface — draws a core `ChartScene` as SVG and owns everything a reader
 * does to it: hover (the axis slot or the mark under the pointer), keyboard
 * (one tab stop; arrows walk the points, Enter selects, Esc lets go), click,
 * the legend's switches and the zoom slider. Internal: Chart and AnalyticChart
 * hand it a `build` function and render the shell around it.
 *
 * It measures itself (ResizeObserver), reads the theme's colours and the
 * reading direction from the element (re-read when `data-theme`, `dir`,
 * `class` or `style` changes on it or an ancestor, as the ECharts controller
 * does), and measures label text with a canvas in the theme's font, so the
 * scene's layout is the browser's, not a guess.
 */
@Component({
  selector: "zen-chart-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "zen-relative zen-block zen-h-full zen-w-full" },
  template: `
    @if (scene(); as sc) {
      @if (sc.legend && sc.legend.placement !== "bottom") {
        <div
          role="group"
          [attr.aria-label]="legendLabel() || null"
          [class]="
            'zen-absolute zen-top-0 zen-z-[1] zen-flex zen-max-w-full zen-items-center zen-gap-2 zen-p-[5px] ' +
            (sc.legend.scroll ? 'zen-flex-nowrap zen-overflow-x-auto' : 'zen-flex-wrap')
          "
          [style.inset-inline-start.px]="0"
        >
          @for (item of sc.legend.items; track item.key) {
            <button
              type="button"
              class="zen-inline-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-gap-[5px] zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-p-0 zen-text-xs zen-leading-[14px] zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
              [class.zen-opacity-40]="item.hidden"
              [attr.aria-pressed]="!item.hidden"
              (click)="toggle(item.key)"
            >
              <span aria-hidden="true" class="zen-inline-block zen-h-3 zen-w-3 zen-rounded-[3px]" [style.background-color]="item.color"></span
              >{{ item.label }}
            </button>
          }
        </div>
      }
      <svg
        #svg
        xmlns="http://www.w3.org/2000/svg"
        [attr.width]="size().width"
        [attr.height]="plotHeight()"
        [attr.viewBox]="'0 0 ' + size().width + ' ' + plotHeight()"
        class="zen-block zen-select-none zen-overflow-visible zen-outline-none"
        role="img"
        [attr.aria-label]="label() || null"
        [attr.tabindex]="sc.points.length ? 0 : null"
        [attr.aria-keyshortcuts]="sc.points.length ? 'ArrowLeft ArrowRight ArrowUp ArrowDown Home End Enter Escape' : null"
        [style.font-family]="theme().fontFamily"
        [style.cursor]="cursor()"
        (pointermove)="onPointerMove($event)"
        (pointerleave)="onPointerLeave()"
        (pointerdown)="onPointerDown($event)"
        (pointerup)="onPointerUp($event)"
        (click)="onClick($event)"
        (wheel)="onWheel($event)"
        (keydown)="onKey($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
      >
        <defs>
          @for (m of ramps(); track $index) {
            <linearGradient [attr.id]="uid + '-ramp-' + $index" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" [attr.stop-color]="m.from" />
              <stop offset="1" [attr.stop-color]="m.to" />
            </linearGradient>
          }
        </defs>
        @if (slot(); as s) {
          @if (sc.slots?.cursor === "line") {
            <line
              [attr.x1]="s.at" [attr.x2]="s.at" [attr.y1]="s.shadow.y" [attr.y2]="s.shadow.y + s.shadow.height"
              stroke="#ccc" stroke-width="1" pointer-events="none"
            />
          } @else {
            <rect
              [attr.x]="s.shadow.x" [attr.y]="s.shadow.y" [attr.width]="s.shadow.width" [attr.height]="s.shadow.height"
              fill="rgba(150,150,150,0.15)" pointer-events="none"
            />
          }
        }
        @for (m of marks(); track $index) {
          @switch (m.kind) {
            @case ("rect") {
              <rect
                [attr.x]="m.x" [attr.y]="m.y" [attr.width]="m.width" [attr.height]="m.height"
                [attr.fill]="m.fill" [attr.stroke]="m.stroke ?? null" [attr.stroke-width]="m.strokeWidth ?? null"
                [attr.opacity]="m.opacity ?? null" [attr.data-point]="m.point ?? null"
              />
            }
            @case ("path") {
              <path
                [attr.d]="m.d" [attr.fill]="m.fill" [attr.stroke]="m.stroke ?? null" [attr.stroke-width]="m.strokeWidth ?? null"
                [attr.opacity]="m.opacity ?? null" [attr.stroke-dasharray]="m.dash ?? null" [attr.stroke-linecap]="m.cap ?? null"
                [attr.stroke-linejoin]="m.stroke && m.fill === 'none' ? 'round' : null" [attr.data-point]="m.point ?? null"
              />
            }
            @case ("circle") {
              <circle
                [attr.cx]="m.cx" [attr.cy]="m.cy" [attr.r]="m.r" [attr.fill]="m.fill" [attr.stroke]="m.stroke ?? null"
                [attr.stroke-width]="m.strokeWidth ?? null" [attr.opacity]="m.opacity ?? null" [attr.data-point]="m.point ?? null"
              />
            }
            @case ("line") {
              <line
                [attr.x1]="m.x1" [attr.y1]="m.y1" [attr.x2]="m.x2" [attr.y2]="m.y2" [attr.stroke]="m.stroke"
                [attr.stroke-width]="m.strokeWidth ?? 1" [attr.stroke-dasharray]="m.dash ?? null" shape-rendering="crispEdges"
                pointer-events="none"
              />
            }
            @case ("text") {
              <text
                [attr.x]="m.x" [attr.y]="m.y" [attr.text-anchor]="m.anchor" [attr.dominant-baseline]="baseline(m.baseline)"
                [attr.fill]="m.fill" [attr.font-size]="m.size" [attr.font-weight]="m.weight ?? null" pointer-events="none"
              >{{ m.text }}</text>
            }
            @case ("ramp") {
              <rect
                [attr.x]="m.x" [attr.y]="m.y" [attr.width]="m.width" [attr.height]="m.height"
                [attr.fill]="'url(#' + uid + '-ramp-' + rampIndex(m) + ')'" pointer-events="none"
              />
            }
          }
        }
        @if (activePoint()?.emphasis; as e) {
          @switch (e.kind) {
            @case ("path") {
              <path
                [attr.d]="asLoose(e).d" [attr.fill]="asLoose(e).fill" [attr.stroke]="asLoose(e).stroke ?? null"
                [attr.stroke-width]="asLoose(e).strokeWidth ?? null" [attr.data-point]="active()"
              />
            }
            @case ("circle") {
              <circle
                [attr.cx]="asLoose(e).cx" [attr.cy]="asLoose(e).cy" [attr.r]="asLoose(e).r" [attr.fill]="asLoose(e).fill"
                [attr.stroke]="asLoose(e).stroke ?? null" [attr.stroke-width]="asLoose(e).strokeWidth ?? null" [attr.data-point]="active()"
              />
            }
            @case ("rect") {
              <rect
                [attr.x]="asLoose(e).x" [attr.y]="asLoose(e).y" [attr.width]="asLoose(e).width" [attr.height]="asLoose(e).height"
                [attr.fill]="asLoose(e).fill" [attr.stroke]="asLoose(e).stroke ?? null" [attr.stroke-width]="asLoose(e).strokeWidth ?? null"
                pointer-events="none"
              />
            }
          }
        }
        @if (keyboard() && activePoint(); as p) {
          <rect
            data-focus-ring=""
            [attr.x]="p.ring.x - 3" [attr.y]="p.ring.y - 3" [attr.width]="p.ring.width + 6" [attr.height]="p.ring.height + 6"
            rx="3" fill="none" stroke="var(--zen-color-ring)" stroke-width="2" pointer-events="none"
          />
        }
        @if (sc.zoom; as z) {
          <g data-zoom="">
            <rect [attr.x]="z.x" [attr.y]="z.y" [attr.width]="z.width" [attr.height]="z.height" fill="none" [attr.stroke]="theme().border" />
            <path [attr.d]="z.shadow" fill="none" [attr.stroke]="theme().muted" stroke-opacity="0.45" pointer-events="none" />
            <rect
              data-zoom-window=""
              [attr.x]="zoomX(z, rtl() ? z.end : z.start)" [attr.y]="z.y"
              [attr.width]="Math.abs(zoomX(z, z.end) - zoomX(z, z.start))" [attr.height]="z.height"
              fill="rgba(127,127,127,0.15)" style="cursor: grab"
            />
            @for (edge of edges; track edge) {
              <rect
                [attr.data-zoom-handle]="edge"
                [attr.x]="zoomX(z, edge === 'start' ? z.start : z.end) - 4" [attr.y]="z.y - 1" width="8" [attr.height]="z.height + 2"
                rx="2" [attr.fill]="theme().background" [attr.stroke]="theme().muted" style="cursor: ew-resize"
                tabindex="0" role="slider"
                [attr.aria-label]="handleLabel(edge)"
                aria-valuemin="0" [attr.aria-valuemax]="z.count - 1"
                [attr.aria-valuenow]="zoomIndex(z, edge)"
                [attr.aria-valuetext]="handleText(z, edge)"
                (keydown)="onZoomKey($event, z, edge)"
              />
            }
          </g>
        }
      </svg>
      @if (sc.legend && sc.legend.placement === "bottom") {
        <ul class="zen-m-0 zen-flex zen-list-none zen-flex-wrap zen-items-center zen-justify-center zen-p-0 zen-text-sm" [style.height.px]="21">
          @for (item of sc.legend.items; track item.key) {
            <li class="zen-me-2.5 zen-inline-flex zen-items-center zen-gap-1" [style.color]="item.color">
              @if (sc.legend.icon === "line") {
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 32 32">
                  <path [attr.stroke]="item.color" stroke-width="4" fill="none" d="M0,16h10.67A5.33,5.33,0,1,1,21.33,16H32M21.33,16A5.33,5.33,0,1,1,10.67,16" />
                </svg>
              } @else {
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 32 32"><path [attr.fill]="item.color" d="M0,4h32v24h-32z" /></svg>
              }
              <span>{{ item.label }}</span>
            </li>
          }
        </ul>
      }
      @if (tooltip(); as tip) {
        <div
          aria-hidden="true"
          data-chart-tooltip=""
          class="zen-pointer-events-none zen-absolute zen-z-10 zen-min-w-24 zen-max-w-[280px] zen-whitespace-nowrap zen-rounded-zen-sm zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-px-2.5 zen-py-2 zen-text-sm zen-text-zen-foreground zen-shadow-md zen-transition-[left,top,right] zen-duration-100 motion-reduce:zen-transition-none"
          [style.left]="tipBox().left"
          [style.right]="tipBox().right"
          [style.top.px]="tipBox().top"
        >
          @if (tip.title) {
            <div class="zen-mb-1 zen-font-medium">{{ tip.title }}</div>
          }
          @for (row of tip.rows; track $index) {
            @if (row.sep !== undefined) {
              <div [style.color]="row.tint ? row.color : null">{{ row.label }}{{ row.sep }}<b>{{ row.value }}</b>{{ row.note ? " " + row.note : "" }}</div>
            } @else {
              <div class="zen-flex zen-items-center zen-gap-2">
                <span aria-hidden="true" class="zen-inline-block zen-h-2.5 zen-w-2.5 zen-shrink-0 zen-rounded-full" [style.background-color]="row.color ?? null"></span>
                <span class="zen-text-zen-muted-fg">{{ row.label }}</span>
                <b class="zen-ms-auto zen-ps-4 zen-tabular-nums">{{ row.value }}</b>
              </div>
            }
          }
        </div>
      }
      <div class="zen-sr-only" aria-live="polite" [attr.id]="uid + '-live'">{{ announcement() }}</div>
    }
  `,
})
export class ChartSurface {
  /** The scene for a size, theme, direction and view. Re-run whenever any of them, or a signal it reads, changes. */
  readonly build = input.required<(view: SurfaceView) => ChartScene | null>();
  /** The chart's accessible name. */
  readonly label = input<string>("");
  /** Marks are clickable (`pick` fires). */
  readonly selectable = input(false, { transform: booleanAttribute });
  /** The legend group's accessible name, and the zoom handles'. */
  readonly legendLabel = input<string>("");
  readonly zoomStartLabel = input<string>("");
  readonly zoomEndLabel = input<string>("");
  /** Room the bottom legend takes out of the height (recharts': 21px). */
  readonly bottomLegend = input(0);

  /** A selectable point was clicked, or chosen with Enter / Space. */
  readonly pick = output<ScenePoint>();

  protected readonly Math = Math;
  protected readonly edges = ["start", "end"] as const;
  protected readonly uid = uniqueId("zen-chart");
  private readonly host: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly svg = viewChild<ElementRef<SVGSVGElement>>("svg");

  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly theme = signal<ChartTheme>({
    palette: [],
    foreground: "currentColor",
    muted: "currentColor",
    border: "currentColor",
    background: "transparent",
    surface: "transparent",
    positive: "currentColor",
    negative: "currentColor",
    fontFamily: "inherit",
  });
  protected readonly rtl = signal(false);
  private readonly hidden = signal<ReadonlySet<string>>(new Set());
  private readonly zoomWindow = signal<readonly [number, number]>([0, 1]);

  /** The hovered category slot (col), the hovered point, and the keyboard's point. */
  private readonly hoverCol = signal<number | null>(null);
  private readonly hoverPoint = signal<number | null>(null);
  private readonly pointer = signal<{ x: number; y: number } | null>(null);
  protected readonly active = signal<number | null>(null);
  protected readonly keyboard = signal(false);
  protected readonly announcement = signal("");
  private drag: { mode: "start" | "end" | "window"; x0: number; w0: readonly [number, number]; id: number } | null = null;

  private ctx2d: CanvasRenderingContext2D | null | undefined;
  private readonly widths = new Map<string, number>();
  private readonly measure: TextMeasure = (text, size, weight) => {
    const font = `${weight ?? 400} ${size}px ${this.theme().fontFamily || "sans-serif"}`;
    const key = `${font}|${text}`;
    const hit = this.widths.get(key);
    if (hit !== undefined) return hit;
    if (this.ctx2d === undefined) this.ctx2d = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
    let w = text.length * size * 0.55;
    if (this.ctx2d) {
      this.ctx2d.font = font;
      w = this.ctx2d.measureText(text).width;
    }
    if (this.widths.size > 2000) this.widths.clear();
    this.widths.set(key, w);
    return w;
  };

  protected readonly plotHeight = computed(() => Math.max(0, this.size().height - this.bottomLegend()));

  protected readonly scene = computed<ChartScene | null>(() => {
    const { width, height } = this.size();
    if (width <= 0 || height <= 0) return null;
    const theme = this.theme();
    return this.build()({
      width,
      height: Math.max(0, height - this.bottomLegend()),
      rtl: this.rtl(),
      theme,
      measure: this.measure,
      hidden: this.hidden(),
      window: this.zoomWindow(),
    });
  });

  protected readonly marks = computed(() => (this.scene()?.marks ?? []) as LooseMark[]);
  protected readonly ramps = computed(() => this.marks().filter((m) => m.kind === "ramp"));

  protected readonly activePoint = computed<ScenePoint | null>(() => {
    const sc = this.scene();
    const i = this.active() ?? this.hoverPoint();
    return sc && i !== null ? (sc.points[i] ?? null) : null;
  });

  protected readonly slot = computed(() => {
    const sc = this.scene();
    if (!sc?.slots) return null;
    const col = this.activePoint()?.col ?? this.hoverCol();
    return col === null ? null : (sc.slots.items.find((s) => s.col === col) ?? null);
  });

  protected readonly tooltip = computed<SceneTooltip | null>(() => {
    const slot = this.slot();
    if (slot) return slot.tooltip;
    return this.activePoint()?.tooltip ?? null;
  });

  /** The tooltip beside its anchor, on whichever side has room. */
  protected readonly tipBox = computed(() => {
    const { width } = this.size();
    const p = this.activePoint();
    const ptr = this.keyboard() ? null : this.pointer();
    const slot = this.slot();
    const x = ptr?.x ?? p?.x ?? slot?.at ?? 0;
    const y = ptr?.y ?? p?.y ?? (slot ? slot.shadow.y + slot.shadow.height / 3 : 0);
    const flip = x > width / 2;
    return {
      left: flip ? "auto" : `${Math.round(x + 16)}px`,
      right: flip ? `${Math.round(width - x + 16)}px` : "auto",
      top: Math.max(0, Math.round(y - 20)),
    };
  });

  protected readonly cursor = computed(() => {
    if (this.drag) return "grabbing";
    const p = this.hoverPoint();
    const sc = this.scene();
    return this.selectable() && p !== null && sc?.points[p]?.selectable ? "pointer" : "default";
  });

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const read = () => {
        this.theme.set(readChartTheme(this.host));
        this.rtl.set(getComputedStyle(this.host).direction === "rtl");
        this.widths.clear();
      };
      read();
      const measureSize = () => {
        const r = this.host.getBoundingClientRect();
        this.size.set({ width: Math.floor(r.width), height: Math.floor(r.height) });
      };
      measureSize();
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measureSize());
      ro?.observe(this.host);
      // Themes and direction can be set on any ancestor: watch the chain (a
      // handful of nodes), not the whole document's subtree.
      const mo = new MutationObserver(() => read());
      for (let n: Element | null = this.host.parentElement; n; n = n.parentElement) {
        mo.observe(n, { attributes: true, attributeFilter: ["data-theme", "dir", "class", "style"] });
      }
      destroy.onDestroy(() => {
        ro?.disconnect();
        mo.disconnect();
      });
    });
  }

  protected baseline(b: string | undefined): string {
    return BASELINE[b ?? "middle"] ?? "central";
  }

  protected asLoose(m: SceneMark): LooseMark {
    return m as LooseMark;
  }

  protected rampIndex(m: LooseMark): number {
    return this.ramps().indexOf(m);
  }

  protected toggle(key: string): void {
    const next = new Set(this.hidden());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.hidden.set(next);
    this.active.set(null);
    this.hoverPoint.set(null);
  }

  // -- pointer ---------------------------------------------------------------

  private local(e: MouseEvent): { x: number; y: number } {
    const r = this.svg()!.nativeElement.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private pointOf(target: EventTarget | null): number | null {
    const el = target instanceof Element ? target.closest("[data-point]") : null;
    const v = el?.getAttribute("data-point");
    return v === null || v === undefined ? null : Number(v);
  }

  protected onPointerMove(e: PointerEvent): void {
    const at = this.local(e);
    if (this.drag) {
      this.dragTo(at.x);
      return;
    }
    this.keyboard.set(false);
    this.active.set(null);
    this.pointer.set(at);
    this.hoverPoint.set(this.pointOf(e.target));
    const slots = this.scene()?.slots;
    if (slots) {
      const along = slots.axis === "x" ? at.x : at.y;
      const z = this.scene()?.zoom;
      const inSlider = z && at.y >= z.y - 2;
      const hit = inSlider ? undefined : slots.items.find((s) => along >= s.from && along < s.to);
      this.hoverCol.set(hit ? hit.col : null);
    }
  }

  protected onPointerLeave(): void {
    if (this.drag) return;
    this.pointer.set(null);
    this.hoverPoint.set(null);
    this.hoverCol.set(null);
  }

  protected onClick(e: MouseEvent): void {
    const i = this.pointOf(e.target);
    if (i === null) return;
    this.choose(i);
  }

  private choose(i: number): void {
    const p = this.scene()?.points[i];
    if (p && p.selectable && this.selectable()) this.pick.emit(p);
  }

  // -- keyboard --------------------------------------------------------------

  protected onFocus(): void {
    const svg = this.svg()?.nativeElement;
    if (!svg?.matches(":focus-visible")) return;
    this.keyboard.set(true);
    if (this.active() === null && this.scene()?.points.length) this.moveTo(0);
  }

  protected onBlur(): void {
    this.keyboard.set(false);
    this.active.set(null);
  }

  private moveTo(i: number): void {
    const p = this.scene()?.points[i];
    if (!p) return;
    this.active.set(i);
    this.keyboard.set(true);
    this.announcement.set(p.label);
  }

  /** The next point along (`col` ± 1, the row kept if it can be) or across (`row` ± 1 in this col). */
  private step(dir: 1 | -1, across: boolean): number | null {
    const sc = this.scene();
    const cur = this.active();
    if (!sc || !sc.points.length) return null;
    if (cur === null) return 0;
    const here = sc.points[cur]!;
    if (across) {
      const same = sc.points
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.col === here.col && (dir > 0 ? p.row > here.row : p.row < here.row))
        .sort((a, b) => (a.p.row - b.p.row) * dir);
      if (same.length) return same[0]!.i;
      // Nothing across (one series, a pie): walk along instead.
    }
    const next = sc.points
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => (dir > 0 ? p.col > here.col : p.col < here.col));
    if (!next.length) return cur;
    const target = dir > 0 ? Math.min(...next.map((n) => n.p.col)) : Math.max(...next.map((n) => n.p.col));
    const inCol = next.filter((n) => n.p.col === target);
    inCol.sort((a, b) => Math.abs(a.p.row - here.row) - Math.abs(b.p.row - here.row));
    return inCol[0]!.i;
  }

  protected onKey(e: KeyboardEvent): void {
    const sc = this.scene();
    if (!sc || !sc.points.length || e.target !== this.svg()?.nativeElement) return;
    const flip = this.rtl() ? -1 : 1;
    const alongX = sc.navAxis === "x";
    let to: number | null | undefined;
    switch (e.key) {
      case "ArrowRight":
        to = alongX ? this.step(flip > 0 ? 1 : -1, false) : this.step(1, true);
        break;
      case "ArrowLeft":
        to = alongX ? this.step(flip > 0 ? -1 : 1, false) : this.step(-1, true);
        break;
      case "ArrowDown":
        to = alongX ? this.step(1, true) : this.step(1, false);
        break;
      case "ArrowUp":
        to = alongX ? this.step(-1, true) : this.step(-1, false);
        break;
      case "Home":
        to = 0;
        break;
      case "End":
        to = sc.points.length - 1;
        break;
      case "Enter":
      case " ": {
        const i = this.active();
        if (i !== null) {
          e.preventDefault();
          this.choose(i);
        }
        return;
      }
      case "Escape":
        if (this.active() !== null) {
          e.preventDefault();
          this.active.set(null);
          this.announcement.set("");
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    if (to !== null && to !== undefined) this.moveTo(to);
  }

  // -- zoom ------------------------------------------------------------------

  protected zoomX(z: { x: number; width: number }, f: number): number {
    return this.rtl() ? z.x + z.width * (1 - f) : z.x + z.width * f;
  }

  protected handleLabel(edge: "start" | "end"): string {
    return edge === "start" ? this.zoomStartLabel() : this.zoomEndLabel();
  }

  protected handleText(z: { startLabel: string; endLabel: string }, edge: "start" | "end"): string {
    return edge === "start" ? z.startLabel : z.endLabel;
  }

  protected zoomIndex(z: { count: number }, edge: "start" | "end"): number {
    const w = this.zoomWindow();
    return Math.round((edge === "start" ? w[0] : w[1]) * Math.max(0, z.count - 1));
  }

  private setWindow(a: number, b: number): void {
    const z = this.scene()?.zoom;
    const min = z && z.count > 1 ? 1 / (z.count - 1) : 0.01;
    let lo = Math.max(0, Math.min(1, a));
    let hi = Math.max(0, Math.min(1, b));
    if (hi - lo < min) {
      if (lo + min <= 1) hi = lo + min;
      else lo = hi - min;
    }
    this.zoomWindow.set([lo, hi]);
  }

  protected onZoomKey(e: KeyboardEvent, z: { count: number }, edge: "start" | "end"): void {
    const unit = z.count > 1 ? 1 / (z.count - 1) : 0.1;
    const flip = this.rtl() ? -1 : 1;
    const delta =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? unit * (e.key === "ArrowRight" ? flip : 1)
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -unit * (e.key === "ArrowLeft" ? flip : 1)
          : e.key === "PageUp"
            ? unit * 10
            : e.key === "PageDown"
              ? -unit * 10
              : null;
    const [a, b] = this.zoomWindow();
    e.stopPropagation();
    if (e.key === "Home") {
      e.preventDefault();
      if (edge === "start") this.setWindow(0, b);
      else this.setWindow(a, a);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      if (edge === "start") this.setWindow(b, b);
      else this.setWindow(a, 1);
      return;
    }
    if (delta === null) return;
    e.preventDefault();
    if (edge === "start") this.setWindow(Math.min(a + delta, b), b);
    else this.setWindow(a, Math.max(b + delta, a));
  }

  protected onPointerDown(e: PointerEvent): void {
    const el = e.target instanceof Element ? e.target : null;
    const handle = el?.getAttribute("data-zoom-handle") as "start" | "end" | null | undefined;
    const isWindow = el?.hasAttribute("data-zoom-window");
    if (!handle && !isWindow) return;
    e.preventDefault();
    this.drag = { mode: handle ?? "window", x0: this.local(e).x, w0: this.zoomWindow(), id: e.pointerId };
    this.svg()?.nativeElement.setPointerCapture?.(e.pointerId);
  }

  protected onPointerUp(e: PointerEvent): void {
    if (!this.drag) return;
    this.svg()?.nativeElement.releasePointerCapture?.(e.pointerId);
    this.drag = null;
  }

  private dragTo(x: number): void {
    const z = untracked(() => this.scene()?.zoom);
    if (!z || !this.drag) return;
    const f = ((x - this.drag.x0) / Math.max(1, z.width)) * (this.rtl() ? -1 : 1);
    const [a, b] = this.drag.w0;
    if (this.drag.mode === "window") {
      const shift = Math.max(-a, Math.min(1 - b, f));
      this.zoomWindow.set([a + shift, b + shift]);
    } else if (this.drag.mode === "start") this.setWindow(Math.min(a + f, b), b);
    else this.setWindow(a, Math.max(b + f, a));
  }

  protected onWheel(e: WheelEvent): void {
    const z = this.scene()?.zoom;
    if (!z || e.deltaY === 0) return;
    e.preventDefault();
    const [a, b] = this.zoomWindow();
    const at = this.local(e).x;
    const f = Math.max(0, Math.min(1, (at - z.x) / Math.max(1, z.width)));
    const centre = a + (this.rtl() ? 1 - f : f) * (b - a);
    const span = Math.max(0, Math.min(1, (b - a) * (e.deltaY > 0 ? 1.15 : 1 / 1.15)));
    const lo = Math.max(0, Math.min(1 - span, centre - (centre - a) * (span / Math.max(1e-9, b - a))));
    this.setWindow(lo, lo + span);
  }

  // -- export ----------------------------------------------------------------

  /** The drawing (legend included) as a PNG data URL at 2x, on the theme's background. */
  async toPng(background = this.theme().background || "#ffffff"): Promise<string> {
    const svg = this.svg()?.nativeElement;
    if (!svg) throw new Error("AnalyticChart: nothing drawn yet");
    const { width, height } = this.size();
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));
    clone.setAttribute("viewBox", `0 0 ${width} ${height}`);
    // Colours written as var(--zen-…) resolve only in the page: inline them.
    const live = svg.querySelectorAll("*");
    clone.querySelectorAll("*").forEach((el, i) => {
      const src = live[i];
      if (!src) return;
      const cs = getComputedStyle(src);
      if (el.getAttribute("fill")?.includes("var(")) el.setAttribute("fill", cs.fill);
      if (el.getAttribute("stroke")?.includes("var(")) el.setAttribute("stroke", cs.stroke);
    });
    clone.querySelector("[data-focus-ring]")?.remove();
    clone.querySelector("[data-zoom]")?.remove();
    clone.setAttribute("font-family", this.theme().fontFamily);
    // The legend is HTML (real buttons): redraw it into the picture where it sits.
    const ns = "http://www.w3.org/2000/svg";
    const top = svg.getBoundingClientRect();
    this.host.querySelectorAll<HTMLElement>("button[aria-pressed], li").forEach((item) => {
      const swatch = item.querySelector<HTMLElement>("span[aria-hidden], svg");
      const text = item.textContent?.trim() ?? "";
      const r = item.getBoundingClientRect();
      const sr = swatch?.getBoundingClientRect();
      if (sr) {
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("x", String(sr.left - top.left));
        rect.setAttribute("y", String(sr.top - top.top));
        rect.setAttribute("width", String(sr.width));
        rect.setAttribute("height", String(sr.height));
        rect.setAttribute("rx", "3");
        rect.setAttribute("fill", getComputedStyle(swatch!).backgroundColor || getComputedStyle(item).color);
        clone.appendChild(rect);
      }
      const t = document.createElementNS(ns, "text");
      t.setAttribute("x", String((sr ? sr.right : r.left) - top.left + 5));
      t.setAttribute("y", String(r.top - top.top + r.height / 2));
      t.setAttribute("dominant-baseline", "central");
      t.setAttribute("font-size", "12");
      t.setAttribute("fill", getComputedStyle(item).color);
      t.textContent = text;
      clone.appendChild(t);
    });
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("AnalyticChart: no 2D canvas to export with");
    g.scale(2, 2);
    g.fillStyle = background;
    g.fillRect(0, 0, width, height);
    g.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/png");
  }
}

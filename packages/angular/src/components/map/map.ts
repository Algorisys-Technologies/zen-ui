import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import {
  clampMapZoom,
  latLngToContainer,
  mapTiles,
  panMapBy,
  wheelPixels,
  wheelZoomDelta,
  zoomMapAround,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  type MapLatLng,
  type MapSize,
} from "@algorisys/zen-ui-core/map-tiles";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

export interface MapMarker {
  position: [number, number];
  /** The popup's content: text, or an `<ng-template>` for anything richer. No label, no popup. */
  label?: string | TemplateRef<unknown>;
}

const DEFAULT_TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const DEFAULT_ATTR = "&copy; OpenStreetMap contributors";

/** One keyboard press pans this far, as Leaflet's keyboard handler does. */
const PAN_STEP = 80;
/** Wheel events closer together than this are one gesture. */
const WHEEL_DEBOUNCE_MS = 40;
/** A press that moves further than this is a drag, not a click. */
const CLICK_SLOP = 3;
/** The marker icon's tip, from its top-left: the pin is 25x41 and points at (12, 41). */
const ICON_ANCHOR = { x: 12, y: 41 };
/** The popup's arrow tip sits this far above the marker's point (Leaflet's popupAnchor + offset). */
const POPUP_LIFT = 27;
/** Popups pan the map to stay this far inside its edges. */
const AUTO_PAN_PADDING = 5;

/** A press on a marker, the popup or a control is theirs: it neither pans, zooms nor closes the popup. */
const onControl = (e: Event): boolean =>
  !!(e.target as Element | null)?.closest?.("[data-map-marker], [data-map-popup], [data-map-zoom], [data-map-attribution]");

interface Drag {
  pointer: number;
  x: number;
  y: number;
  center: MapLatLng;
  moved: boolean;
}

/**
 * Map — the Angular port of React's `<Map>`: a raster tile map with markers.
 *
 *   <zen-map [center]="[19.07, 72.87]" [zoom]="12" [markers]="[{ position: [19.07, 72.87], label: 'Office' }]" />
 *
 * React's wraps react-leaflet (an optional peer dependency, lazy-loaded). This
 * one depends on nothing: the tile maths is core's `map-tiles` (Web Mercator,
 * 256-pixel `{z}/{x}/{y}` tiles, pinned by scripts/check-map-tiles.ts against
 * React's demo), and the component draws the tiles as `<img>`s, so there is no
 * stylesheet to import and nothing to load before the first frame.
 *
 * What it does, matching React's demo: tiles from the same `tileUrl` template
 * (`{s}` subdomains included) at the same pixels for the same centre, zoom and
 * size; pan by dragging and by the arrow keys (80 px); zoom by the wheel toward
 * the pointer (Leaflet's curve, so one notch is the same number of levels),
 * double-click (Shift for out), the +/− buttons and the +/− keys (Shift for
 * three levels); markers that are focusable buttons and open a popup on click
 * or Enter; a popup that pans the map to fit and closes on its button, a
 * click on the map, or Esc; and the attribution in the corner.
 *
 * The host is React's container (`class` merges onto it). React's `center` and
 * `zoom` are read once by react-leaflet; here a NEW value from the caller
 * moves the view, which is what an Angular binding promises.
 */
@Component({
  selector: "zen-map",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    "data-zen-map": "",
    tabindex: "0",
    "[class]": "classes()",
    "[style.height]": "heightCss()",
    "[style.width]": "'100%'",
    "[attr.height]": "null",
    "(pointerdown)": "onPointerDown($event)",
    "(pointermove)": "onPointerMove($event)",
    "(pointerup)": "onPointerUp($event)",
    "(pointercancel)": "onPointerUp($event)",
    "(click)": "onMapClick($event)",
    "(dblclick)": "onDoubleClick($event)",
    "(keydown)": "onKeyDown($event)",
  },
  template: `
    <div class="zen-pointer-events-none zen-absolute zen-inset-0" aria-hidden="true">
      @for (t of tiles(); track t.key) {
        <img data-tile [src]="t.url" alt="" role="presentation" draggable="false" width="256" height="256" class="zen-absolute zen-max-w-none zen-select-none" [style.left.px]="t.left" [style.top.px]="t.top" />
      }
    </div>

    @for (m of placed(); track $index) {
      <svg
        data-map-marker
        role="button"
        tabindex="0"
        [attr.aria-label]="locale.t('map.marker')"
        [attr.aria-expanded]="m.hasPopup ? openMarker() === $index : null"
        width="25"
        height="41"
        viewBox="0 0 25 41"
        class="zen-absolute zen-cursor-pointer zen-text-zen-primary focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
        [style.left.px]="m.x - anchor.x"
        [style.top.px]="m.y - anchor.y"
        (click)="toggle($index)"
        (keydown)="onMarkerKey($index, $event)"
      >
        <path d="M12.5 0.5C5.9 0.5 0.5 5.8 0.5 12.4c0 8.9 12 28.1 12 28.1s12-19.2 12-28.1C24.5 5.8 19.1 0.5 12.5 0.5z" fill="currentColor" stroke="var(--zen-color-background)" />
        <circle cx="12.5" cy="12.5" r="4.5" fill="var(--zen-color-background)" />
      </svg>
    }

    @if (popup(); as p) {
      <div
        #popupEl
        data-map-popup
        class="zen-absolute zen-z-[1] zen-pb-5 zen-text-zen-foreground"
        [style.left.px]="p.x + 1"
        [style.top.px]="p.y - liftPx"
        style="transform: translate(-50%, -100%)"
      >
        <div class="zen-relative zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-shadow-md">
          <div class="zen-ms-5 zen-me-6 zen-my-[13px] zen-min-w-[50px] zen-text-[13px] zen-leading-[1.3]">
            @if (isText(p.label)) {<ng-container>{{ p.label }}</ng-container>} @else {<ng-container [ngTemplateOutlet]="p.label" />}
          </div>
          <button
            type="button"
            class="zen-absolute zen-end-0 zen-top-0 zen-flex zen-h-6 zen-w-6 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border-0 zen-bg-transparent zen-p-0 zen-text-base zen-text-zen-muted-fg hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
            [attr.aria-label]="locale.t('map.closePopup')"
            (click)="close(true)"
          ><span aria-hidden="true">×</span></button>
        </div>
        <span aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-bottom-0 zen-left-1/2 zen-h-5 zen-w-10 -zen-translate-x-1/2 zen-overflow-hidden">
          <span class="zen-absolute zen-left-1/2 zen-top-0 zen-h-[17px] zen-w-[17px] -zen-translate-x-1/2 -zen-translate-y-1/2 zen-rotate-45 zen-border zen-border-zen-border zen-bg-zen-background"></span>
        </span>
      </div>
    }

    <div data-map-zoom class="zen-absolute zen-left-[10px] zen-top-[10px] zen-z-[2] zen-flex zen-flex-col zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-zen-border">
      <button type="button" [class]="zoomButton" [attr.aria-label]="locale.t('map.zoomIn')" [attr.title]="locale.t('map.zoomIn')" [attr.aria-disabled]="zoomNow() >= maxZoom" (click)="zoomBy(1)"><span aria-hidden="true">+</span></button>
      <button type="button" [class]="zoomButton" class="zen-border-t zen-border-zen-border" [attr.aria-label]="locale.t('map.zoomOut')" [attr.title]="locale.t('map.zoomOut')" [attr.aria-disabled]="zoomNow() <= minZoom" (click)="zoomBy(-1)"><span aria-hidden="true">−</span></button>
    </div>

    <div data-map-attribution class="zen-absolute zen-bottom-0 zen-right-0 zen-z-[2] zen-bg-zen-background zen-px-[5px] zen-text-xs zen-leading-[1.4] zen-text-zen-muted-fg" [innerHTML]="attribution()"></div>
  `,
})
export class Map {
  readonly center = input.required<[number, number]>();
  readonly zoom = input<number>(13);
  readonly markers = input<MapMarker[]>([]);
  /** CSS height; a number is pixels. Default 320. */
  readonly height = input<number | string>(320);
  /** A `{s}`/`{z}`/`{x}`/`{y}` raster tile template. Default OpenStreetMap's. */
  readonly tileUrl = input<string>(DEFAULT_TILES);
  /** HTML shown in the corner, as Leaflet's attribution is (sanitised by Angular). */
  readonly attribution = input<string>(DEFAULT_ATTR);
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly popupEl = viewChild<ElementRef<HTMLElement>>("popupEl");

  protected readonly minZoom = MAP_MIN_ZOOM;
  protected readonly maxZoom = MAP_MAX_ZOOM;
  protected readonly liftPx = POPUP_LIFT;
  protected readonly anchor = ICON_ANCHOR;
  protected readonly zoomButton =
    "zen-flex zen-h-[30px] zen-w-[30px] zen-items-center zen-justify-center zen-border-0 zen-bg-zen-background zen-p-0 zen-text-[22px] zen-font-bold zen-leading-none zen-text-zen-foreground hover:zen-bg-zen-muted aria-disabled:zen-cursor-default aria-disabled:zen-text-zen-muted-fg aria-disabled:hover:zen-bg-zen-background focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring";

  /** The view. A new `center`/`zoom` from the caller resets it; the user's gestures move it. */
  private readonly view = linkedSignal<{ center: MapLatLng; zoom: number }>(() => ({
    center: [this.center()[0], this.center()[1]],
    zoom: clampMapZoom(this.zoom()),
  }));
  protected readonly zoomNow = computed(() => this.view().zoom);

  private readonly size = signal<MapSize>({ width: 0, height: 0 });
  protected readonly openMarker = signal<number | null>(null);

  protected readonly classes = computed(() =>
    cn(
      "zen-relative zen-block zen-overflow-hidden zen-rounded-zen-md zen-bg-zen-muted zen-touch-none zen-select-none zen-cursor-grab focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.drag() ? "zen-cursor-grabbing" : "",
      this.userClass(),
    ),
  );
  protected readonly heightCss = computed(() => {
    const h = this.height();
    return typeof h === "number" ? `${h}px` : h;
  });

  protected readonly tiles = computed(() => {
    const { center, zoom } = this.view();
    return mapTiles(center, zoom, this.size(), this.tileUrl());
  });

  protected readonly placed = computed(() => {
    const { center, zoom } = this.view();
    const size = this.size();
    return this.markers().map((m) => {
      const p = latLngToContainer(m.position, center, zoom, size);
      return { x: p.x, y: p.y, hasPopup: m.label !== undefined && m.label !== null && m.label !== "", label: m.label };
    });
  });

  protected readonly popup = computed(() => {
    const i = this.openMarker();
    if (i === null) return null;
    const m = this.placed()[i];
    return m?.hasPopup ? m : null;
  });

  private readonly drag = signal<Drag | null>(null);
  private wheelPx = 0;
  private wheelPoint = { x: 0, y: 0 };
  private wheelTimer: ReturnType<typeof setTimeout> | undefined;
  /** Set when a popup opens; the auto-pan runs once, after it has a size. */
  private panPending = false;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const measure = () => this.size.set({ width: el.clientWidth, height: el.clientHeight });
      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      // The wheel listener must not be passive: the page must not scroll while the map zooms.
      const wheel = (e: WheelEvent) => this.onWheel(e);
      el.addEventListener("wheel", wheel, { passive: false });
      destroy.onDestroy(() => {
        ro.disconnect();
        el.removeEventListener("wheel", wheel);
      });
    });
    destroy.onDestroy(() => clearTimeout(this.wheelTimer));

    // A popup that opens past an edge pans the map until it fits, once.
    afterRenderEffect(() => {
      const el = this.popupEl()?.nativeElement;
      this.popup();
      if (!el || !this.panPending) return;
      untracked(() => {
        this.panPending = false;
        const box = this.host.nativeElement.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const { width, height } = this.size();
        const left = r.left - box.left;
        const top = r.top - box.top;
        let dx = 0;
        let dy = 0;
        if (left + r.width + AUTO_PAN_PADDING > width) dx = left + r.width - width + AUTO_PAN_PADDING;
        if (left - dx - AUTO_PAN_PADDING < 0) dx = left - AUTO_PAN_PADDING;
        if (top + r.height + AUTO_PAN_PADDING > height) dy = top + r.height - height + AUTO_PAN_PADDING;
        if (top - dy - AUTO_PAN_PADDING < 0) dy = top - AUTO_PAN_PADDING;
        if (dx || dy) this.panBy(dx, dy);
      });
    });
  }

  protected isText(label: unknown): label is string {
    return typeof label === "string";
  }

  private panBy(dx: number, dy: number): void {
    this.view.update((v) => ({ ...v, center: panMapBy(v.center, v.zoom, dx, dy) }));
  }

  /** Zoom to `next`, keeping the place under `point` (the view's middle by default) where it is. */
  private zoomTo(next: number, point?: { x: number; y: number }): void {
    const target = clampMapZoom(next, this.minZoom, this.maxZoom);
    const { width, height } = this.size();
    this.view.update((v) => {
      if (target === v.zoom) return v;
      const at = point ?? { x: width / 2, y: height / 2 };
      return { center: zoomMapAround(v.center, v.zoom, target, at, { width, height }), zoom: target };
    });
  }

  protected zoomBy(levels: number): void {
    this.zoomTo(this.view().zoom + levels);
  }

  private local(e: MouseEvent): { x: number; y: number } {
    const box = this.host.nativeElement.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  protected onPointerDown(e: PointerEvent): void {
    if (e.button !== 0 || onControl(e)) return;
    this.drag.set({ pointer: e.pointerId, x: e.clientX, y: e.clientY, center: this.view().center, moved: false });
    try {
      this.host.nativeElement.setPointerCapture(e.pointerId);
    } catch {
      // A synthetic pointer (a test, an automation tool) has no capture to take.
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    const d = this.drag();
    if (!d || d.pointer !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) <= CLICK_SLOP) return;
    if (!d.moved) this.drag.set({ ...d, moved: true });
    this.view.update((v) => ({ ...v, center: panMapBy(d.center, v.zoom, -dx, -dy) }));
  }

  private dragged = false;
  protected onPointerUp(e: PointerEvent): void {
    const d = this.drag();
    if (!d || d.pointer !== e.pointerId) return;
    this.dragged = d.moved;
    this.drag.set(null);
  }

  /** A click on the map itself (not a drag) closes the popup. */
  protected onMapClick(e: MouseEvent): void {
    if (onControl(e)) return;
    if (this.dragged) {
      this.dragged = false;
      return;
    }
    this.close(false);
  }

  protected onDoubleClick(e: MouseEvent): void {
    if (onControl(e)) return;
    e.preventDefault();
    this.zoomTo(this.view().zoom + (e.shiftKey ? -1 : 1), this.local(e));
  }

  private onWheel(e: WheelEvent): void {
    // The popup scrolls its own content; everything else on the map zooms it.
    if ((e.target as Element | null)?.closest?.("[data-map-popup]")) return;
    e.preventDefault();
    this.wheelPx += wheelPixels(e.deltaY, e.deltaMode);
    this.wheelPoint = this.local(e);
    if (this.wheelTimer !== undefined) return;
    this.wheelTimer = setTimeout(() => {
      this.wheelTimer = undefined;
      const levels = wheelZoomDelta(this.wheelPx);
      this.wheelPx = 0;
      if (levels) this.zoomTo(this.view().zoom + levels, this.wheelPoint);
    }, WHEEL_DEBOUNCE_MS);
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape" && this.openMarker() !== null) {
      e.preventDefault();
      this.close(true);
      return;
    }
    // Keys pan and zoom the map only while the MAP has focus, not a marker or a button in it.
    if (e.target !== this.host.nativeElement || e.altKey || e.ctrlKey || e.metaKey) return;
    const pan: Record<string, [number, number]> = {
      ArrowLeft: [-PAN_STEP, 0],
      ArrowRight: [PAN_STEP, 0],
      ArrowUp: [0, -PAN_STEP],
      ArrowDown: [0, PAN_STEP],
    };
    const step = pan[e.key];
    if (step) {
      e.preventDefault();
      this.panBy(step[0], step[1]);
      return;
    }
    const levels = e.shiftKey ? 3 : 1;
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      this.zoomBy(levels);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      this.zoomBy(-levels);
    }
  }

  protected toggle(i: number): void {
    if (!this.placed()[i]?.hasPopup) return;
    if (this.openMarker() === i) {
      this.openMarker.set(null);
      return;
    }
    this.panPending = true;
    this.openMarker.set(i);
  }

  protected onMarkerKey(i: number, e: KeyboardEvent): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.toggle(i);
    }
  }

  /** Close the popup; from the keyboard or its button, focus returns to the marker that opened it. */
  protected close(refocus: boolean): void {
    const i = this.openMarker();
    if (i === null) return;
    this.openMarker.set(null);
    if (refocus) {
      const marker = this.host.nativeElement.querySelectorAll<SVGElement>("[data-map-marker]")[i];
      marker?.focus();
    }
  }
}

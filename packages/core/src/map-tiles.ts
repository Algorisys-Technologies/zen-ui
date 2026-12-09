/**
 * Slippy-map maths — the pure half of a raster tile map.
 *
 * Web Mercator (EPSG:3857), 256-pixel tiles, the `{z}/{x}/{y}` scheme every
 * OpenStreetMap-style tile server speaks. It lives in core so a binding can
 * draw a map with no mapping library; the behaviour is pinned by
 * scripts/check-map-tiles.ts.
 *
 * The arithmetic is written to land on the same pixels as Leaflet, which is
 * what React's Map renders through, so the two bindings show the same tiles at
 * the same offsets for the same centre and zoom. Leaflet is not a dependency
 * and none of its source is copied: the projection is the published spherical
 * Mercator formula, and the rounding rules (which pixel is the view's origin,
 * which tiles cover it, how a wheel burst becomes a zoom step) were measured
 * against React's demo and written out here.
 *
 * Every function takes and returns plain numbers. A "point" is in pixels at a
 * zoom level, with (0, 0) at the north-west corner of the world.
 */

/** `[latitude, longitude]` in degrees — the order React's `center` uses. */
export type MapLatLng = [number, number];

export interface MapPoint {
  x: number;
  y: number;
}

export interface MapSize {
  width: number;
  height: number;
}

export const MAP_TILE_SIZE = 256;

/** Where spherical Mercator stops: the latitude at which the world is square. */
export const MAP_MAX_LATITUDE = 85.0511287798;

/** The zoom range of a standard OpenStreetMap tile layer. */
export const MAP_MIN_ZOOM = 0;
export const MAP_MAX_ZOOM = 18;

/** The earth's radius the projection uses (WGS 84 semi-major axis), in metres. */
const R = 6378137;
const DEG = Math.PI / 180;

/** The world's width in pixels at `zoom`. */
export const worldSize = (zoom: number): number => MAP_TILE_SIZE * Math.pow(2, zoom);

/**
 * A latitude/longitude to world pixels at `zoom`.
 *
 * Latitude is clamped to ±MAP_MAX_LATITUDE first: the projection runs to
 * infinity at the poles, and an infinite pixel reaching a CSS transform
 * blanks the map rather than erroring.
 */
export const projectLatLng = ([lat, lng]: MapLatLng, zoom: number): MapPoint => {
  const clamped = Math.max(Math.min(MAP_MAX_LATITUDE, lat), -MAP_MAX_LATITUDE);
  const sin = Math.sin(clamped * DEG);
  const mx = R * lng * DEG;
  const my = (R * Math.log((1 + sin) / (1 - sin))) / 2;
  const k = 0.5 / (Math.PI * R);
  const scale = worldSize(zoom);
  return { x: scale * (k * mx + 0.5), y: scale * (-k * my + 0.5) };
};

/** World pixels at `zoom` back to latitude/longitude. The inverse of `projectLatLng`. */
export const unprojectPoint = (p: MapPoint, zoom: number): MapLatLng => {
  const scale = worldSize(zoom);
  const k = 0.5 / (Math.PI * R);
  const mx = (p.x / scale - 0.5) / k;
  const my = (p.y / scale - 0.5) / -k;
  return [(2 * Math.atan(Math.exp(my / R)) - Math.PI / 2) / DEG, mx / R / DEG];
};

/**
 * The world pixel at the view's top-left corner: the centre minus half the
 * view, ROUNDED. Every tile and marker is placed relative to this one integer
 * point, so nothing sits on a half pixel and blurs.
 */
export const mapPixelOrigin = (center: MapLatLng, zoom: number, size: MapSize): MapPoint => {
  const c = projectLatLng(center, zoom);
  return { x: Math.round(c.x - size.width / 2), y: Math.round(c.y - size.height / 2) };
};

/** Where a latitude/longitude lands inside the view, in whole pixels from its top-left. */
export const latLngToContainer = (
  latlng: MapLatLng,
  center: MapLatLng,
  zoom: number,
  size: MapSize,
): MapPoint => {
  const p = projectLatLng(latlng, zoom);
  const o = mapPixelOrigin(center, zoom, size);
  return { x: Math.round(p.x) - o.x, y: Math.round(p.y) - o.y };
};

/** A point inside the view (pixels from its top-left) to latitude/longitude. */
export const containerToLatLng = (
  point: MapPoint,
  center: MapLatLng,
  zoom: number,
  size: MapSize,
): MapLatLng => {
  const o = mapPixelOrigin(center, zoom, size);
  return unprojectPoint({ x: point.x + o.x, y: point.y + o.y }, zoom);
};

export interface MapTile {
  /** The tile's column and row at this zoom, unwrapped (may be outside 0…2^z−1 on x). */
  x: number;
  y: number;
  z: number;
  /** `x` wrapped into the world: what goes into the URL. */
  wrappedX: number;
  /** Offset of the tile's top-left from the view's top-left, in pixels. */
  left: number;
  top: number;
  /** Stable across renders while the tile stays in view. */
  key: string;
  url: string;
}

const wrap = (x: number, n: number) => ((x % n) + n) % n;

/**
 * A tile URL from a `{s}`/`{z}`/`{x}`/`{y}`/`{r}` template.
 *
 * `{s}` cycles through `subdomains` by `|x + y|` so neighbouring tiles load
 * from different hosts (the reason the template has one), and the same tile
 * always comes from the same host, so the browser's cache keeps working.
 * `{r}` is the retina suffix; this map loads standard tiles, so it is empty.
 * An unknown `{key}` is left as written rather than blanked, so a template
 * typo shows in the network panel instead of as a silent 404 on `//`.
 */
export const mapTileUrl = (
  template: string,
  x: number,
  y: number,
  z: number,
  subdomains = "abc",
): string => {
  const values: Record<string, string> = {
    s: subdomains ? subdomains[Math.abs(x + y) % subdomains.length]! : "",
    z: String(z),
    x: String(x),
    y: String(y),
    r: "",
  };
  return template.replace(/\{ *([\w_-]+) *\}/g, (whole, key: string) => values[key] ?? whole);
};

/**
 * The tiles that cover a view, nearest the centre first.
 *
 * Coverage is computed from the centre's FLOORED world pixel plus or minus half
 * the view, as Leaflet does; that is what decides whether an edge tile one
 * pixel into the view is loaded, so it is pinned rather than left to taste.
 * Columns wrap round the antimeridian (the map repeats east and west); rows
 * above the north pole or below the south one do not exist and are skipped.
 */
export const mapTiles = (
  center: MapLatLng,
  zoom: number,
  size: MapSize,
  template: string,
  subdomains = "abc",
): MapTile[] => {
  if (size.width <= 0 || size.height <= 0) return [];
  const z = Math.round(zoom);
  const c = projectLatLng(center, z);
  const cx = Math.floor(c.x);
  const cy = Math.floor(c.y);
  const half = { x: size.width / 2, y: size.height / 2 };
  const minX = Math.floor((cx - half.x) / MAP_TILE_SIZE);
  const minY = Math.floor((cy - half.y) / MAP_TILE_SIZE);
  const maxX = Math.ceil((cx + half.x) / MAP_TILE_SIZE) - 1;
  const maxY = Math.ceil((cy + half.y) / MAP_TILE_SIZE) - 1;
  const origin = mapPixelOrigin(center, z, size);
  const n = Math.pow(2, z);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const out: (MapTile & { d: number })[] = [];
  for (let y = minY; y <= maxY; y++) {
    if (y < 0 || y >= n) continue;
    for (let x = minX; x <= maxX; x++) {
      const wrappedX = wrap(x, n);
      out.push({
        x,
        y,
        z,
        wrappedX,
        left: x * MAP_TILE_SIZE - origin.x,
        top: y * MAP_TILE_SIZE - origin.y,
        key: `${x}:${y}:${z}`,
        url: mapTileUrl(template, wrappedX, y, z, subdomains),
        d: (x - midX) ** 2 + (y - midY) ** 2,
      });
    }
  }
  out.sort((a, b) => a.d - b.d);
  return out.map(({ d: _d, ...tile }) => tile);
};

/** Hold a zoom inside the layer's range, snapped to a whole level (raster tiles exist only there). */
export const clampMapZoom = (zoom: number, min = MAP_MIN_ZOOM, max = MAP_MAX_ZOOM): number => {
  if (!Number.isFinite(zoom)) return min;
  return Math.max(min, Math.min(max, Math.round(zoom)));
};

/** The centre after moving the view by `dx`/`dy` pixels (positive is east / south). */
export const panMapBy = (center: MapLatLng, zoom: number, dx: number, dy: number): MapLatLng => {
  const c = projectLatLng(center, zoom);
  return unprojectPoint({ x: c.x + dx, y: c.y + dy }, zoom);
};

/**
 * The centre after zooming from `zoom` to `next` so that the place under
 * `point` (pixels from the view's top-left) stays under it — the wheel and
 * double-click behaviour, where the map grows toward the pointer rather than
 * toward its middle.
 */
export const zoomMapAround = (
  center: MapLatLng,
  zoom: number,
  next: number,
  point: MapPoint,
  size: MapSize,
): MapLatLng => {
  const scale = Math.pow(2, next - zoom);
  const half = { x: size.width / 2, y: size.height / 2 };
  const target = {
    x: half.x + (point.x - half.x) * (1 - 1 / scale),
    y: half.y + (point.y - half.y) * (1 - 1 / scale),
  };
  return containerToLatLng(target, center, zoom, size);
};

/**
 * How many whole zoom levels a burst of wheel movement is worth.
 *
 * `pixels` is the burst's summed `deltaY` in CSS pixels, negative for "away
 * from the user" (zoom in). The curve is logarithmic, so one notch of a mouse
 * wheel moves one or two levels and a long trackpad swipe does not fly to the
 * end of the range; it is the curve Leaflet's scroll-wheel zoom uses (60 px a
 * level), rounded AWAY from zero so the smallest movement still does something.
 */
export const wheelZoomDelta = (pixels: number): number => {
  if (!pixels || !Number.isFinite(pixels)) return 0;
  const d = Math.abs(pixels) / (60 * 4);
  const levels = Math.ceil((4 * Math.log(2 / (1 + Math.exp(-d)))) / Math.LN2);
  return pixels < 0 ? levels : -levels;
};

/** One wheel event's movement in CSS pixels, whatever unit the device reported it in. */
export const wheelPixels = (deltaY: number, deltaMode: number): number =>
  deltaMode === 1 ? deltaY * 20 : deltaMode === 2 ? deltaY * 60 : deltaY;

/**
 * The centre and whole zoom that show a box of latitude/longitudes with
 * `padding` pixels to spare on every side: the deepest zoom at which it fits,
 * centred on the box.
 */
export const fitMapBounds = (
  bounds: [MapLatLng, MapLatLng],
  size: MapSize,
  { padding = 0, minZoom = MAP_MIN_ZOOM, maxZoom = MAP_MAX_ZOOM }: { padding?: number; minZoom?: number; maxZoom?: number } = {},
): { center: MapLatLng; zoom: number } => {
  const [a, b] = bounds;
  const south = Math.min(a[0], b[0]);
  const north = Math.max(a[0], b[0]);
  const west = Math.min(a[1], b[1]);
  const east = Math.max(a[1], b[1]);
  const nw = projectLatLng([north, west], 0);
  const se = projectLatLng([south, east], 0);
  const bw = se.x - nw.x;
  const bh = se.y - nw.y;
  const avail = { x: size.width - padding * 2, y: size.height - padding * 2 };
  let zoom = maxZoom;
  if (bw > 0 || bh > 0) {
    const scale = Math.min(bw > 0 ? avail.x / bw : Infinity, bh > 0 ? avail.y / bh : Infinity);
    // log2 of the scale at zoom 0 is the zoom; rounded to 1/100 first so float
    // dust (6.9999999) does not floor a level away.
    zoom = Math.floor(Math.round(Math.log2(scale) * 100) / 100);
  }
  zoom = Math.max(minZoom, Math.min(maxZoom, zoom));
  const p = projectLatLng([north, west], zoom);
  const q = projectLatLng([south, east], zoom);
  return { center: unprojectPoint({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, zoom), zoom };
};

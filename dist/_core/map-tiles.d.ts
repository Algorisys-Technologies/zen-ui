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
export declare const MAP_TILE_SIZE = 256;
/** Where spherical Mercator stops: the latitude at which the world is square. */
export declare const MAP_MAX_LATITUDE = 85.0511287798;
/** The zoom range of a standard OpenStreetMap tile layer. */
export declare const MAP_MIN_ZOOM = 0;
export declare const MAP_MAX_ZOOM = 18;
/** The world's width in pixels at `zoom`. */
export declare const worldSize: (zoom: number) => number;
/**
 * A latitude/longitude to world pixels at `zoom`.
 *
 * Latitude is clamped to ±MAP_MAX_LATITUDE first: the projection runs to
 * infinity at the poles, and an infinite pixel reaching a CSS transform
 * blanks the map rather than erroring.
 */
export declare const projectLatLng: ([lat, lng]: MapLatLng, zoom: number) => MapPoint;
/** World pixels at `zoom` back to latitude/longitude. The inverse of `projectLatLng`. */
export declare const unprojectPoint: (p: MapPoint, zoom: number) => MapLatLng;
/**
 * The world pixel at the view's top-left corner: the centre minus half the
 * view, ROUNDED. Every tile and marker is placed relative to this one integer
 * point, so nothing sits on a half pixel and blurs.
 */
export declare const mapPixelOrigin: (center: MapLatLng, zoom: number, size: MapSize) => MapPoint;
/** Where a latitude/longitude lands inside the view, in whole pixels from its top-left. */
export declare const latLngToContainer: (latlng: MapLatLng, center: MapLatLng, zoom: number, size: MapSize) => MapPoint;
/** A point inside the view (pixels from its top-left) to latitude/longitude. */
export declare const containerToLatLng: (point: MapPoint, center: MapLatLng, zoom: number, size: MapSize) => MapLatLng;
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
export declare const mapTileUrl: (template: string, x: number, y: number, z: number, subdomains?: string) => string;
/**
 * The tiles that cover a view, nearest the centre first.
 *
 * Coverage is computed from the centre's FLOORED world pixel plus or minus half
 * the view, as Leaflet does; that is what decides whether an edge tile one
 * pixel into the view is loaded, so it is pinned rather than left to taste.
 * Columns wrap round the antimeridian (the map repeats east and west); rows
 * above the north pole or below the south one do not exist and are skipped.
 */
export declare const mapTiles: (center: MapLatLng, zoom: number, size: MapSize, template: string, subdomains?: string) => MapTile[];
/** Hold a zoom inside the layer's range, snapped to a whole level (raster tiles exist only there). */
export declare const clampMapZoom: (zoom: number, min?: number, max?: number) => number;
/** The centre after moving the view by `dx`/`dy` pixels (positive is east / south). */
export declare const panMapBy: (center: MapLatLng, zoom: number, dx: number, dy: number) => MapLatLng;
/**
 * The centre after zooming from `zoom` to `next` so that the place under
 * `point` (pixels from the view's top-left) stays under it — the wheel and
 * double-click behaviour, where the map grows toward the pointer rather than
 * toward its middle.
 */
export declare const zoomMapAround: (center: MapLatLng, zoom: number, next: number, point: MapPoint, size: MapSize) => MapLatLng;
/**
 * How many whole zoom levels a burst of wheel movement is worth.
 *
 * `pixels` is the burst's summed `deltaY` in CSS pixels, negative for "away
 * from the user" (zoom in). The curve is logarithmic, so one notch of a mouse
 * wheel moves one or two levels and a long trackpad swipe does not fly to the
 * end of the range; it is the curve Leaflet's scroll-wheel zoom uses (60 px a
 * level), rounded AWAY from zero so the smallest movement still does something.
 */
export declare const wheelZoomDelta: (pixels: number) => number;
/** One wheel event's movement in CSS pixels, whatever unit the device reported it in. */
export declare const wheelPixels: (deltaY: number, deltaMode: number) => number;
/**
 * The centre and whole zoom that show a box of latitude/longitudes with
 * `padding` pixels to spare on every side: the deepest zoom at which it fits,
 * centred on the box.
 */
export declare const fitMapBounds: (bounds: [MapLatLng, MapLatLng], size: MapSize, { padding, minZoom, maxZoom }?: {
    padding?: number;
    minZoom?: number;
    maxZoom?: number;
}) => {
    center: MapLatLng;
    zoom: number;
};

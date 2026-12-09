/**
 * Slippy-map contract.
 *
 *   bun run check:map-tiles
 *
 * The pure half of a raster tile map with no mapping library: Web Mercator
 * projection, which tiles cover a view and where each one sits, pan, zoom
 * around a point, the wheel curve, and fitting a box. Each has a plausible
 * wrong answer that renders a map that looks almost right — tiles a pixel
 * apart, an edge tile missing, the map zooming toward its middle instead of
 * the pointer — so the numbers are pinned.
 *
 * Expected values come from the projection's published definition (the OSM
 * "slippy map tilenames" formula for tile indices) and from React's Map demo
 * (Leaflet) measured in a browser: centre [18.9, 73.2], zoom 7, a 1010x320
 * view — every tile URL and offset and both marker icons, pinned below.
 */
import {
  projectLatLng,
  unprojectPoint,
  mapPixelOrigin,
  latLngToContainer,
  containerToLatLng,
  mapTiles,
  mapTileUrl,
  clampMapZoom,
  panMapBy,
  zoomMapAround,
  wheelZoomDelta,
  wheelPixels,
  fitMapBounds,
  worldSize,
  MAP_MAX_LATITUDE,
  type MapLatLng,
} from "../packages/core/src/map-tiles";

let failed = 0;
let checked = 0;
const t = (got: unknown, want: unknown, name: string) => {
  checked++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(64)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const near = (got: number, want: number, eps: number, name: string) => {
  checked++;
  const ok = Math.abs(got - want) <= eps;
  if (!ok) failed++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(64)} ${ok ? "" : `got=${got} want=${want}±${eps}`}`);
};

/** The OSM wiki's tile-index formula, written independently of the module's. */
const osmTile = ([lat, lng]: MapLatLng, z: number) => {
  const n = 2 ** z;
  const r = (lat * Math.PI) / 180;
  return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n)];
};

console.log("\nprojection");
t(projectLatLng([0, 0], 0), { x: 128, y: 128 }, "(0, 0) is the middle of the zoom-0 tile");
t(worldSize(3), 2048, "the world is 256·2^z pixels wide");
near(projectLatLng([0, -180], 2).x, 0, 1e-9, "the antimeridian west is x = 0");
near(projectLatLng([0, 180], 2).x, 1024, 1e-9, "…and east is the world's width");
near(projectLatLng([MAP_MAX_LATITUDE, 0], 0).y, 0, 1e-6, "the max latitude is the top edge");
near(projectLatLng([90, 0], 0).y, 0, 1e-6, "the pole clamps to the top edge, not -Infinity");
t(Number.isFinite(projectLatLng([-90, 0], 4).y), true, "the south pole is finite too");
for (const [ll, z] of [[[51.5074, -0.1278], 10], [[18.9, 73.2], 7], [[-33.8688, 151.2093], 12], [[40.7128, -74.006], 15]] as [MapLatLng, number][]) {
  const p = projectLatLng(ll, z);
  t([Math.floor(p.x / 256), Math.floor(p.y / 256)], osmTile(ll, z), `tile index of ${ll} at z${z} matches the OSM formula`);
  const back = unprojectPoint(p, z);
  near(back[0], ll[0], 1e-9, `unproject(project(${ll})) latitude`);
  near(back[1], ll[1], 1e-9, `unproject(project(${ll})) longitude`);
}
t(osmTile([51.5074, -0.1278], 10), [511, 340], "London at z10 is tile 511/340 (the OSM wiki's worked value)");

console.log("\nview origin and placement");
const C: MapLatLng = [18.9, 73.2];
const SIZE = { width: 1000, height: 320 };
const o = mapPixelOrigin(C, 7, SIZE);
t([Number.isInteger(o.x), Number.isInteger(o.y)], [true, true], "the origin is a whole pixel");
const pc = projectLatLng(C, 7);
t(o, { x: Math.round(pc.x - 500), y: Math.round(pc.y - 160) }, "origin = round(centre − half the view)");
t(latLngToContainer(C, C, 7, SIZE), { x: 500, y: 160 }, "the centre lands in the middle of the view");
const odd = { width: 999, height: 321 };
const mid = latLngToContainer(C, C, 7, odd);
t([Math.abs(mid.x - 499.5) <= 1, Math.abs(mid.y - 160.5) <= 1], [true, true], "an odd-sized view puts the centre within a pixel of its middle");
const back = containerToLatLng({ x: 500, y: 160 }, C, 7, SIZE);
near(back[0], C[0], 0.01, "the middle of the view is the centre (latitude, within a pixel)");
near(back[1], C[1], 0.01, "…and longitude");

console.log("\ntile coverage");
// React's demo (Leaflet), measured in Chromium: the map is 1010x320 at centre
// [18.9, 73.2], zoom 7. Every tile's URL and its offset from the map's corner:
const DEMO = { width: 1010, height: 320 };
const REACT_TILES = [
  "https://a.tile.openstreetmap.org/7/88/56.png -14,-136",
  "https://a.tile.openstreetmap.org/7/90/57.png 498,120",
  "https://a.tile.openstreetmap.org/7/91/56.png 754,-136",
  "https://b.tile.openstreetmap.org/7/88/57.png -14,120",
  "https://b.tile.openstreetmap.org/7/89/56.png 242,-136",
  "https://b.tile.openstreetmap.org/7/91/57.png 754,120",
  "https://c.tile.openstreetmap.org/7/89/57.png 242,120",
  "https://c.tile.openstreetmap.org/7/90/56.png 498,-136",
];
const demoTiles = mapTiles(C, 7, DEMO, "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
t(demoTiles.map((x) => `${x.url} ${x.left},${x.top}`).sort(), REACT_TILES, "React's demo: the same 8 tiles at the same offsets");
// …and its two marker icons (25x41, anchored at 12,41) at these top-left corners.
const icon = (ll: MapLatLng) => { const p = latLngToContainer(ll, C, 7, DEMO); return [p.x - 12, p.y - 41]; };
t([icon([19.076, 72.8777]), icon([18.5204, 73.8567])], [[463, 102], [553, 155]], "React's demo: Mumbai and Pune markers at the same pixels");

const tiles = mapTiles(C, 7, SIZE, "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
const cols = [...new Set(tiles.map((x) => x.x))].sort((a, b) => a - b);
const rows = [...new Set(tiles.map((x) => x.y))].sort((a, b) => a - b);
t({ cols, rows }, { cols: [88, 89, 90, 91], rows: [56, 57] }, "1000x320: columns 88-91, rows 56-57");
t(tiles.length, 8, "…8 tiles, a full grid");
const first = tiles.find((x) => x.x === 88 && x.y === 56)!;
t({ left: first.left, top: first.top }, { left: 88 * 256 - o.x, top: 56 * 256 - o.y }, "a tile sits at its world pixel minus the origin");
t(tiles.every((a) => tiles.every((b) => a === b || Math.abs(a.left - b.left) % 256 === 0)), true, "tiles abut on a 256-pixel grid, no gaps");
const cover = (ts: typeof tiles, s: { width: number; height: number }) =>
  Math.min(...ts.map((x) => x.left)) <= 0 && Math.min(...ts.map((x) => x.top)) <= 0 &&
  Math.max(...ts.map((x) => x.left + 256)) >= s.width && Math.max(...ts.map((x) => x.top + 256)) >= s.height;
t(cover(tiles, SIZE), true, "the tiles cover the whole view");
t([89, 90].includes(tiles[0]!.x) && [56, 57].includes(tiles[0]!.y), true, "the first tile is a middle one (loaded nearest the centre first)");
t(new Set(tiles.map((x) => x.key)).size, tiles.length, "keys are unique");
t(mapTiles(C, 7, { width: 0, height: 320 }, "{z}"), [], "an unmeasured view has no tiles");

const world = mapTiles([0, 0], 0, { width: 800, height: 600 }, "{z}/{x}/{y}");
t(world.map((x) => x.url), ["0/0/0", "0/0/0", "0/0/0", "0/0/0", "0/0/0"], "zoom 0 in an 800px view: the one world tile, repeated east and west");
t(world.every((x) => x.y === 0), true, "…and no rows past the poles");
const anti = mapTiles([0, 179.9], 2, { width: 600, height: 200 }, "{x}");
t(anti.some((x) => x.x === 4 && x.url === "0"), true, "past the antimeridian the column wraps to 0 in the URL");

console.log("\ntile URLs");
t(mapTileUrl("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", 90, 57, 7), "https://a.tile.openstreetmap.org/7/90/57.png", "subdomain by |x+y| mod 3: 147 → a");
t(mapTileUrl("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", 91, 57, 7), "https://b.tile.openstreetmap.org/7/91/57.png", "148 → b");
t(mapTileUrl("{s}/{z}/{x}/{y}{r}", 1, 1, 1, "xy"), "x/1/1/1", "custom subdomains; {r} is empty");
t(mapTileUrl("/t/{ z }/{x}/{y}?k={key}", 1, 2, 3), "/t/3/1/2?k={key}", "spaces inside braces; an unknown key is left as written");
t(mapTileUrl("{s}/{x}", 0, 0, 0, ""), "/0", "no subdomains: {s} is empty");

console.log("\nzoom, pan");
t([clampMapZoom(-1), clampMapZoom(25), clampMapZoom(7.4), clampMapZoom(NaN)], [0, 18, 7, 0], "zoom clamps to 0-18 and snaps to a whole level");
t(clampMapZoom(3, 5, 10), 5, "a caller's minimum");
const moved = panMapBy(C, 7, 80, 0);
near(projectLatLng(moved, 7).x - pc.x, 80, 1e-6, "panning 80px east moves the centre 80 world pixels");
near(moved[0], C[0], 1e-9, "…and leaves the latitude alone");
const zc = zoomMapAround(C, 7, 8, { x: 500, y: 160 }, SIZE);
near(zc[0], containerToLatLng({ x: 500, y: 160 }, C, 7, SIZE)[0], 1e-9, "zooming around the middle keeps the centre");
const P = { x: 800, y: 60 };
const under = containerToLatLng(P, C, 7, SIZE);
const after = zoomMapAround(C, 7, 8, P, SIZE);
const landed = latLngToContainer(under, after, 8, SIZE);
t([Math.abs(landed.x - P.x) <= 1, Math.abs(landed.y - P.y) <= 1], [true, true], "zooming around a point keeps that place under it (within a pixel)");
const out = latLngToContainer(under, zoomMapAround(C, 7, 6, P, SIZE), 6, SIZE);
t([Math.abs(out.x - P.x) <= 1, Math.abs(out.y - P.y) <= 1], [true, true], "…zooming out too");

console.log("\nwheel");
t(wheelZoomDelta(0), 0, "no movement, no zoom");
t(wheelZoomDelta(-100), 2, "one 100px notch toward the screen: two levels in (Leaflet's curve, measured on React's demo)");
t(wheelZoomDelta(100), -2, "…away: two levels out");
t(wheelZoomDelta(-53), 1, "a 53px notch (Firefox on Linux): one level");
t(wheelZoomDelta(-4), 1, "the smallest movement still zooms one level");
t(wheelZoomDelta(-3000), 4, "a long swipe is capped by the curve, not a fly to the end");
t([wheelPixels(3, 1), wheelPixels(1, 2), wheelPixels(40, 0)], [60, 60, 40], "line and page deltas become pixels");

console.log("\nfitting a box");
const MUMBAI: MapLatLng = [19.076, 72.8777];
const PUNE: MapLatLng = [18.5204, 73.8567];
const fit = fitMapBounds([MUMBAI, PUNE], SIZE);
t(fit.zoom, 9, "Mumbai–Pune in 1000x320 fits at zoom 9");
const fa = latLngToContainer(MUMBAI, fit.center, fit.zoom, SIZE);
const fb = latLngToContainer(PUNE, fit.center, fit.zoom, SIZE);
t([fa, fb].every((p) => p.x >= 0 && p.x <= 1000 && p.y >= 0 && p.y <= 320), true, "both corners are inside the view");
const tight = fitMapBounds([MUMBAI, PUNE], SIZE, { padding: 140 });
t(tight.zoom, 6, "140px of padding leaves 40px of height: three levels out");
t(fitMapBounds([C, C], SIZE).zoom, 18, "a single point fits at the maximum zoom");
t(fitMapBounds([C, C], SIZE, { maxZoom: 12 }).zoom, 12, "…or the caller's maximum");
near(fit.center[1], (MUMBAI[1] + PUNE[1]) / 2, 1e-9, "the centre is the box's middle (longitude is linear)");

console.log(`\n${failed ? "FAILED" : "ok"}: ${checked - failed}/${checked} map-tile assertions`);
if (failed) process.exit(1);
if (checked === 0) process.exit(1);

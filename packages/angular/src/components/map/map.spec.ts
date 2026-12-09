import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { mapTiles, containerToLatLng, projectLatLng } from "@algorisys/zen-ui-core/map-tiles";
import { Map, type MapMarker } from "./map";

const imports = [Map];
const TILES = "/test-tiles/{s}/{z}/{x}/{y}.png";
const MARKERS: MapMarker[] = [
  { position: [19.076, 72.8777], label: "Mumbai" },
  { position: [18.5204, 73.8567], label: "Pune" },
];
// React's demo, measured in Chromium: a 1010x320 map at [18.9, 73.2], zoom 7.
const DEMO = `<div style="width: 1010px"><zen-map [center]="[18.9, 73.2]" [zoom]="7" [markers]="markers" [height]="320" [tileUrl]="tiles" /></div>`;

const host = () => document.querySelector("zen-map") as HTMLElement;
const tiles = () =>
  [...host().querySelectorAll("img[data-tile]")].map((i) => {
    const el = i as HTMLImageElement;
    return `${el.getAttribute("src")} ${parseInt(el.style.left)},${parseInt(el.style.top)}`;
  });
const tileZooms = () => [...new Set([...host().querySelectorAll("img[data-tile]")].map((i) => i.getAttribute("src")!.split("/")[3]))];
const markers = () => [...host().querySelectorAll<SVGElement>("[data-map-marker]")];
const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

describe("Map", () => {
  beforeEach(async () => {
    await realUser.unhover(document.body);
  });

  it("draws React's demo tile grid: the same 8 tiles at the same offsets, nearest the centre first", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    const want = mapTiles([18.9, 73.2], 7, { width: 1010, height: 320 }, TILES).map((t) => `${t.url} ${t.left},${t.top}`);
    expect(tiles()).toEqual(want);
    expect(tiles().sort()).toEqual([
      "/test-tiles/a/7/88/56.png -14,-136",
      "/test-tiles/a/7/90/57.png 498,120",
      "/test-tiles/a/7/91/56.png 754,-136",
      "/test-tiles/b/7/88/57.png -14,120",
      "/test-tiles/b/7/89/56.png 242,-136",
      "/test-tiles/b/7/91/57.png 754,120",
      "/test-tiles/c/7/89/57.png 242,120",
      "/test-tiles/c/7/90/56.png 498,-136",
    ]);
    const img = host().querySelector("img[data-tile]")!;
    expect(img).toHaveAttribute("alt", "");
    expect(img.getBoundingClientRect().width).toBe(256);
  });

  it("the container: React's height, full width, focusable, rounded; class merges onto it", async () => {
    await render(`<div style="width: 600px"><zen-map [center]="[0, 0]" height="12rem" class="zen-mt-2" [tileUrl]="tiles" /></div>`, {
      imports,
      componentProperties: { tiles: TILES },
    });
    const h = host();
    expect(h.getBoundingClientRect().width).toBe(600);
    expect(h.style.height).toBe("12rem");
    expect(h).toHaveAttribute("tabindex", "0");
    expect(h).toHaveClass("zen-rounded-zen-md", "zen-mt-2", "zen-overflow-hidden");
    expect(getComputedStyle(h).position).toBe("relative");
  });

  it("markers: focusable buttons named 'Marker' at React's pixels, anchored at the pin's tip", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    const box = host().getBoundingClientRect();
    const at = markers().map((m) => {
      const r = m.getBoundingClientRect();
      return [Math.round(r.left - box.left), Math.round(r.top - box.top), r.width, r.height];
    });
    expect(at).toEqual([
      [463, 102, 25, 41],
      [553, 155, 25, 41],
    ]);
    expect(screen.getAllByRole("button", { name: "Marker" })).toHaveLength(2);
    expect(markers()[0]).toHaveAttribute("tabindex", "0");
  });

  it("a marker click opens its popup above the pin; the close button, Esc and a map click close it", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    await realUser.click(markers()[0]);
    await expect.poll(() => host().querySelector("[data-map-popup]")).not.toBeNull();
    const popup = host().querySelector("[data-map-popup]")!;
    expect(popup.textContent).toContain("Mumbai");
    const m = markers()[0].getBoundingClientRect();
    const card = popup.firstElementChild!.getBoundingClientRect();
    expect(Math.round(m.top - card.bottom)).toBe(6); // React's demo: the card ends 6px above the pin
    expect(Math.abs(card.left + card.width / 2 - (m.left + m.width / 2))).toBeLessThanOrEqual(1);
    expect(markers()[0]).toHaveAttribute("aria-expanded", "true");

    await realUser.click(screen.getByRole("button", { name: "Close popup" }));
    await expect.poll(() => host().querySelector("[data-map-popup]")).toBeNull();
    expect(document.activeElement).toBe(markers()[0]);

    await realUser.keyboard("{Enter}");
    await expect.poll(() => host().querySelector("[data-map-popup]")).not.toBeNull();
    await realUser.keyboard("{Escape}");
    await expect.poll(() => host().querySelector("[data-map-popup]")).toBeNull();
    expect(document.activeElement).toBe(markers()[0]);

    await realUser.click(markers()[1]);
    await expect.poll(() => screen.queryByText("Pune")).not.toBeNull();
    host().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await expect.poll(() => screen.queryByText("Pune")).toBeNull();
  });

  it("a template label renders as the popup's content; a marker without a label opens nothing", async () => {
    await render(
      `<ng-template #rich><b data-rich>Plant 4</b></ng-template>
       <div style="width: 600px"><zen-map [center]="[19, 73]" [zoom]="7" [markers]="[{ position: [19, 73], label: rich }, { position: [18.6, 73.4] }]" [tileUrl]="tiles" /></div>`,
      { imports, componentProperties: { tiles: TILES } },
    );
    await realUser.click(markers()[1]);
    await settle();
    expect(host().querySelector("[data-map-popup]")).toBeNull();
    expect(markers()[1]).not.toHaveAttribute("aria-expanded");
    await realUser.click(markers()[0]);
    await expect.poll(() => host().querySelector("[data-rich]")?.textContent).toBe("Plant 4");
  });

  it("a popup opened past the edge pans the map until it fits", async () => {
    await render(
      `<div style="width: 400px"><zen-map [center]="[19, 73]" [zoom]="7" [height]="200" [markers]="[{ position: [19.9, 73], label: 'Near the top edge' }]" [tileUrl]="tiles" /></div>`,
      { imports, componentProperties: { tiles: TILES } },
    );
    const before = markers()[0].getBoundingClientRect().top;
    await realUser.click(markers()[0]);
    await expect.poll(() => markers()[0].getBoundingClientRect().top).toBeGreaterThan(before);
    const card = host().querySelector("[data-map-popup]")!.getBoundingClientRect();
    expect(card.top - host().getBoundingClientRect().top).toBeGreaterThanOrEqual(4);
  });

  it("keys on the focused map: arrows pan 80px; + and − zoom one level, Shift three", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    host().focus();
    await realUser.keyboard("{ArrowRight}");
    await expect.poll(() => tiles().find((t) => t.includes("/7/88/56"))).toBe("/test-tiles/a/7/88/56.png -94,-136");
    await realUser.keyboard("{ArrowDown}");
    await expect.poll(() => tiles().find((t) => t.includes("/7/88/56"))).toBe("/test-tiles/a/7/88/56.png -94,-216");
    await realUser.keyboard("+");
    await expect.poll(tileZooms).toEqual(["8"]);
    await realUser.keyboard("-");
    await expect.poll(tileZooms).toEqual(["7"]);
    await realUser.keyboard("{Shift>}+{/Shift}");
    await expect.poll(tileZooms).toEqual(["10"]);
  });

  it("keys on a marker do not pan the map", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    const before = tiles();
    markers()[0].focus();
    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(tiles()).toEqual(before);
  });

  it("zoom buttons: named, they zoom around the centre, and say aria-disabled at the ends of the range", async () => {
    await render(`<div style="width: 600px"><zen-map [center]="[19, 73]" [zoom]="17" [tileUrl]="tiles" /></div>`, {
      imports,
      componentProperties: { tiles: TILES },
    });
    const zin = screen.getByRole("button", { name: "Zoom in" });
    const zout = screen.getByRole("button", { name: "Zoom out" });
    expect(zin).toHaveAttribute("aria-disabled", "false");
    await realUser.click(zin);
    await expect.poll(tileZooms).toEqual(["18"]);
    expect(zin).toHaveAttribute("aria-disabled", "true");
    zin.click(); // Playwright refuses to click an aria-disabled control; a real pointer can

    await settle();
    expect(tileZooms()).toEqual(["18"]);
    await realUser.click(zout);
    await expect.poll(tileZooms).toEqual(["17"]);
    const r = zin.getBoundingClientRect();
    expect([r.width, r.height]).toEqual([30, 30]);
  });

  it("the wheel zooms toward the pointer: one 100px notch is two levels (Leaflet's curve), the place under it stays", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    const box = host().getBoundingClientRect();
    const P = { x: 808, y: 60 };
    const place = containerToLatLng(P, [18.9, 73.2], 7, { width: 1010, height: 320 });
    const ev = new WheelEvent("wheel", { deltaY: -100, deltaMode: 0, clientX: box.left + P.x, clientY: box.top + P.y, bubbles: true, cancelable: true });
    host().dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    await expect.poll(tileZooms).toEqual(["9"]);
    // Where the place now sits, from the tiles' own offsets: the 9/x/y tile containing it.
    const t = [...host().querySelectorAll<HTMLImageElement>("img[data-tile]")];
    const any = t[0];
    const [, , , , xs, ys] = any.getAttribute("src")!.split("/");
    const x0 = Number(xs) * 256 - parseInt(any.style.left);
    const y0 = Number(ys.split(".")[0]) * 256 - parseInt(any.style.top);
    const at = projectLatLng(place, 9); // world pixels at z9
    expect(Math.abs(at.x - x0 - P.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.y - y0 - P.y)).toBeLessThanOrEqual(1);
  });

  it("dragging pans by the pointer's movement; a drag does not close an open popup", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    await realUser.click(markers()[0]);
    await expect.poll(() => screen.queryByText("Mumbai")).not.toBeNull();
    const box = host().getBoundingClientRect();
    const opts = (x: number, y: number) => ({ pointerId: 7, button: 0, clientX: box.left + x, clientY: box.top + y, bubbles: true });
    host().dispatchEvent(new PointerEvent("pointerdown", opts(300, 200)));
    host().dispatchEvent(new PointerEvent("pointermove", opts(250, 230)));
    host().dispatchEvent(new PointerEvent("pointerup", opts(250, 230)));
    host().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await expect.poll(() => tiles().find((t) => t.includes("/7/88/56"))).toBe("/test-tiles/a/7/88/56.png -64,-106");
    expect(screen.queryByText("Mumbai")).not.toBeNull();
  });

  it("double-click zooms in around the point; Shift+double-click zooms out", async () => {
    await render(DEMO, { imports, componentProperties: { markers: MARKERS, tiles: TILES } });
    await expect.poll(() => tiles().length).toBe(8);
    const box = host().getBoundingClientRect();
    host().dispatchEvent(new MouseEvent("dblclick", { clientX: box.left + 100, clientY: box.top + 100, bubbles: true }));
    await expect.poll(tileZooms).toEqual(["8"]);
    host().dispatchEvent(new MouseEvent("dblclick", { clientX: box.left + 100, clientY: box.top + 100, shiftKey: true, bubbles: true }));
    await expect.poll(tileZooms).toEqual(["7"]);
    expect(tiles().find((t) => t.includes("/7/88/56"))).toBe("/test-tiles/a/7/88/56.png -14,-136");
  });

  it("a new centre from the caller moves the view; the attribution is the caller's HTML", async () => {
    const { fixture } = await render(
      `<div style="width: 1010px"><zen-map [center]="center" [zoom]="7" [height]="320" [tileUrl]="tiles" attribution="&copy; <a href='https://example.test'>Example</a>" /></div>`,
      { imports, componentProperties: { center: [18.9, 73.2] as [number, number], tiles: TILES } },
    );
    await expect.poll(() => tiles().length).toBe(8);
    fixture.componentInstance.center = [0, 0];
    fixture.detectChanges();
    await expect.poll(() => tiles().some((t) => t.includes("/7/64/64"))).toBe(true);
    const attr = host().querySelector("[data-map-attribution]")!;
    expect(attr.textContent).toBe("© Example");
    expect(attr.querySelector("a")).toHaveAttribute("href", "https://example.test");
  });

  it("the default attribution is OpenStreetMap's, in the bottom corner", async () => {
    await render(`<div style="width: 600px"><zen-map [center]="[0, 0]" [tileUrl]="tiles" /></div>`, { imports, componentProperties: { tiles: TILES } });
    const attr = host().querySelector("[data-map-attribution]")!;
    expect(attr.textContent).toBe("© OpenStreetMap contributors");
    const a = attr.getBoundingClientRect();
    const b = host().getBoundingClientRect();
    expect([Math.round(b.right - a.right), Math.round(b.bottom - a.bottom)]).toEqual([0, 0]);
  });
});

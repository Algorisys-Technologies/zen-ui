import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Map, type MapMarker } from "../components/map/map";
import { CodeExample } from "./demo-helpers";

const MARKERS: MapMarker[] = [
  { position: [19.076, 72.8777], label: "Mumbai" },
  { position: [18.5204, 73.8567], label: "Pune" },
];

const CODE = {
  basic: `<zen-map
  [center]="[19.076, 72.8777]"
  [zoom]="7"
  [markers]="[
    { position: [19.076, 72.8777], label: 'Mumbai' },
    { position: [18.5204, 73.8567], label: 'Pune' },
  ]"
/>`,
};

/** Map demo — the same section and example as React's demos/map.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Map, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Map</h1>
      <p class="lede">
        A raster tile map with markers, drawn by the component itself: no leaflet, no peer dependency, no stylesheet to
        import. Drag or use the arrow keys to pan; the wheel, double-click, the +/− buttons or the +/− keys to zoom.
        Tiles come from the same OpenStreetMap template React's demo uses.
      </p>

      <section class="demo-section">
        <h2>1. Map with markers</h2>
        <zen-code-example title="center / zoom / markers" [code]="code.basic">
          <div style="width: 100%">
            <zen-map [center]="[18.9, 73.2]" [zoom]="7" [markers]="markers" [height]="320" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class MapDemo {
  protected readonly code = CODE;
  protected readonly markers = MARKERS;
}
